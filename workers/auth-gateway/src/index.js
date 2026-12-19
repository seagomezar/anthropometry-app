/**
 * Atelier Antropometría v1.0 - Serverless JWT Auth Micro-Gateway (Cloudflare Workers)
 * - Zero npm dependencies: pure WebCrypto (`crypto.subtle`) ES module
 * - PBKDF2-HMAC-SHA256 (100,000 iterations), 100% compatible with `src/Utils/cryptoUtils.js`
 * - HS256 JWT signing & verification with Hasura GraphQL Engine claims (`https://hasura.io/jwt/claims`)
 * - Configurable CORS + lightweight in-memory per-IP rate limiting
 */

export const PBKDF2_ITERATIONS = 100000;
const SALT_BYTE_LENGTH = 16;
const KEY_BYTE_LENGTH = 32;
const DEFAULT_JWT_TTL_SECONDS = 12 * 3600; // 12 hours
const RATE_WINDOW_MS = 60_000;

const rateLimitStore = new Map();

export function resetRateLimiter() {
  rateLimitStore.clear();
}

const bytesToHex = (bytes) => {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let hex = '';
  for (let i = 0; i < arr.length; i++) {
    hex += arr[i].toString(16).padStart(2, '0');
  }
  return hex;
};

const hexToBytes = (hex) => {
  if (
    typeof hex !== 'string' ||
    hex.length === 0 ||
    hex.length % 2 !== 0 ||
    !/^[0-9a-fA-F]+$/.test(hex)
  ) {
    return null;
  }
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
};

export const constantTimeEqual = (a, b) => {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
};

const base64UrlEncodeBytes = (bytes) => {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let binary = '';
  for (let i = 0; i < arr.length; i++) {
    binary += String.fromCharCode(arr[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

const base64UrlEncodeJson = (obj) => {
  const bytes = new TextEncoder().encode(JSON.stringify(obj));
  return base64UrlEncodeBytes(bytes);
};

const base64UrlDecodeBytes = (str) => {
  if (typeof str !== 'string' || !/^[A-Za-z0-9_-]+$/.test(str)) {
    return null;
  }
  const padLength = (4 - (str.length % 4)) % 4;
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat(padLength);
  try {
    const binary = atob(padded);
    const out = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      out[i] = binary.charCodeAt(i);
    }
    return out;
  } catch {
    return null;
  }
};

export const escapeLikePattern = (value = '') =>
  String(value)
    .trim()
    .toLowerCase()
    .replace(/\\/g, '\\\\')
    .replace(/%/g, '\\%')
    .replace(/_/g, '\\_');

const sha256HexFromBytes = async (bytes) => {
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return bytesToHex(new Uint8Array(digest));
};

const sha256Hex = async (text) => sha256HexFromBytes(new TextEncoder().encode(text));

const derivePbkdf2Hex = async (
  password,
  saltBytes,
  iterations = PBKDF2_ITERATIONS,
  byteLength = KEY_BYTE_LENGTH
) => {
  const passwordBytes = new TextEncoder().encode(password);
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    passwordBytes,
    { name: 'PBKDF2' },
    false,
    ['deriveBits']
  );
  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltBytes,
      iterations,
      hash: 'SHA-256',
    },
    keyMaterial,
    byteLength * 8
  );
  return bytesToHex(new Uint8Array(derivedBits));
};

/**
 * Hashes a password with PBKDF2-HMAC-SHA256 (100,000 iterations).
 * Emits `pbkdf2$100000$<saltHex>$<hashHex>` matching `src/Utils/cryptoUtils.js`.
 */
export async function hashPassword(password, iterations = PBKDF2_ITERATIONS) {
  if (typeof password !== 'string' || password.length === 0) {
    throw new Error('Password must be a non-empty string.');
  }
  const saltBytes = new Uint8Array(SALT_BYTE_LENGTH);
  crypto.getRandomValues(saltBytes);
  const saltHex = bytesToHex(saltBytes);
  const hashHex = await derivePbkdf2Hex(password, saltBytes, iterations, KEY_BYTE_LENGTH);
  return `pbkdf2$${iterations}$${saltHex}$${hashHex}`;
}

/**
 * Verifies PBKDF2-HMAC-SHA256 (`pbkdf2$...` and `pbkdf2_sha256$...`) as well as legacy formats.
 */
export async function verifyPassword(password, storedHash) {
  if (!password || !storedHash || typeof password !== 'string' || typeof storedHash !== 'string') {
    return false;
  }
  const trimmedStored = storedHash.trim();
  if (!trimmedStored) return false;

  if (trimmedStored.startsWith('pbkdf2$') || trimmedStored.startsWith('pbkdf2_sha256$')) {
    const parts = trimmedStored.split('$');
    if (parts.length !== 4) return false;

    const iterations = Number(parts[1]);
    const saltBytes = hexToBytes(parts[2]);
    const expectedHex = parts[3].toLowerCase();

    if (
      !Number.isInteger(iterations) ||
      iterations <= 0 ||
      iterations > 10_000_000 ||
      !saltBytes ||
      expectedHex.length < 32 ||
      expectedHex.length % 2 !== 0 ||
      !/^[0-9a-f]+$/.test(expectedHex)
    ) {
      return false;
    }

    const derivedHex = await derivePbkdf2Hex(
      password,
      saltBytes,
      iterations,
      expectedHex.length / 2
    );
    if (constantTimeEqual(derivedHex, expectedHex)) return true;

    const trimmedCandidate = password.trim();
    if (trimmedCandidate !== password && trimmedCandidate.length > 0) {
      const trimmedDerived = await derivePbkdf2Hex(
        trimmedCandidate,
        saltBytes,
        iterations,
        expectedHex.length / 2
      );
      return constantTimeEqual(trimmedDerived, expectedHex);
    }
    return false;
  }

  if (trimmedStored.startsWith('sha256:')) {
    const parts = trimmedStored.split(':');
    if (parts.length !== 3 || !parts[1] || !/^[0-9a-fA-F]{64}$/.test(parts[2])) {
      return false;
    }
    const computed = await sha256Hex(`${parts[1]}:${password.trim()}`);
    return constantTimeEqual(computed, parts[2].toLowerCase());
  }

  if (/^[^$]+\$[0-9a-fA-F]{64}$/.test(trimmedStored)) {
    const [salt, expectedHex] = trimmedStored.split('$');
    const expectedLower = expectedHex.toLowerCase();
    const trimmedCandidate = password.trim();

    if (constantTimeEqual(await sha256Hex(`${salt}${trimmedCandidate}`), expectedLower)) {
      return true;
    }
    if (constantTimeEqual(await sha256Hex(`${salt}:${trimmedCandidate}`), expectedLower)) {
      return true;
    }
    const saltBytes = hexToBytes(salt);
    if (saltBytes) {
      const pwdBytes = new TextEncoder().encode(trimmedCandidate);
      const combined = new Uint8Array(saltBytes.length + pwdBytes.length);
      combined.set(saltBytes, 0);
      combined.set(pwdBytes, saltBytes.length);
      if (constantTimeEqual(await sha256HexFromBytes(combined), expectedLower)) {
        return true;
      }
    }
    return false;
  }

  return constantTimeEqual(password.trim(), trimmedStored);
}

const importHmacKey = async (jwtSecret) => {
  if (!jwtSecret || typeof jwtSecret !== 'string' || jwtSecret.trim().length < 16) {
    throw new Error('JWT_SECRET must be configured with at least 16 characters.');
  }
  return crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(jwtSecret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
};

export async function signJwtHs256(payload, jwtSecret, ttlSeconds = DEFAULT_JWT_TTL_SECONDS) {
  const nowSeconds = Math.floor(Date.now() / 1000);
  const fullPayload = {
    iat: nowSeconds,
    exp: nowSeconds + ttlSeconds,
    ...payload,
  };

  const encodedHeader = base64UrlEncodeJson({ alg: 'HS256', typ: 'JWT' });
  const encodedPayload = base64UrlEncodeJson(fullPayload);
  const signingInput = `${encodedHeader}.${encodedPayload}`;

  const key = await importHmacKey(jwtSecret);
  const sigBuffer = await crypto.subtle.sign(
    'HMAC',
    key,
    new TextEncoder().encode(signingInput)
  );

  return `${signingInput}.${base64UrlEncodeBytes(new Uint8Array(sigBuffer))}`;
}

export async function verifyJwtHs256(token, jwtSecret) {
  if (!token || typeof token !== 'string') return null;
  const trimmed = token.startsWith('Bearer ') ? token.slice(7).trim() : token.trim();
  const parts = trimmed.split('.');
  if (parts.length !== 3) return null;

  const [encodedHeader, encodedPayload, encodedSig] = parts;
  const headerBytes = base64UrlDecodeBytes(encodedHeader);
  const payloadBytes = base64UrlDecodeBytes(encodedPayload);
  const sigBytes = base64UrlDecodeBytes(encodedSig);
  if (!headerBytes || !payloadBytes || !sigBytes) return null;

  let header;
  let payload;
  try {
    header = JSON.parse(new TextDecoder().decode(headerBytes));
    payload = JSON.parse(new TextDecoder().decode(payloadBytes));
  } catch {
    return null;
  }

  if (!header || header.alg !== 'HS256') return null;

  const key = await importHmacKey(jwtSecret);
  const isValid = await crypto.subtle.verify(
    'HMAC',
    key,
    sigBytes,
    new TextEncoder().encode(`${encodedHeader}.${encodedPayload}`)
  );
  if (!isValid) return null;

  const nowSeconds = Math.floor(Date.now() / 1000);
  if (typeof payload.exp !== 'number' || nowSeconds >= payload.exp) {
    return null;
  }

  return payload;
}

const buildNutritionistJwtClaims = (user) => ({
  sub: String(user.id),
  email: user.email,
  name: `${user.firstname || ''} ${user.lastname || ''}`.trim() || 'Especialista',
  role: 'nutritionist',
  'https://hasura.io/jwt/claims': {
    'x-hasura-default-role': 'nutritionist',
    'x-hasura-allowed-roles': ['nutritionist'],
    'x-hasura-nutritionist-id': String(user.id),
  },
});

const buildAdminJwtClaims = (adminEmail) => ({
  sub: 'super-admin',
  email: adminEmail,
  name: 'Super Administrador',
  role: 'admin',
  'https://hasura.io/jwt/claims': {
    'x-hasura-default-role': 'admin',
    'x-hasura-allowed-roles': ['admin', 'nutritionist'],
  },
});

const sanitizeNutritionist = (record) => ({
  id: record.id,
  firstname: record.firstname || '',
  lastname: record.lastname || '',
  fullName: `${record.firstname || ''} ${record.lastname || ''}`.trim() || 'Especialista',
  email: record.email || '',
  phone: record.phone || '',
  address: record.address || '',
  clinic_name: record.clinic_name || '',
  professional_license: record.professional_license || '',
  isak_certification: record.isak_certification || '',
  specialty_tagline: record.specialty_tagline || '',
  role: 'nutritionist',
  nutritionistId: record.id,
  ...(record.users_aggregate ? { users_aggregate: record.users_aggregate } : {}),
});

const resolveCorsHeaders = (request, env) => {
  const origin = request.headers.get('Origin') || '';
  const rawAllowed = (env?.ALLOWED_ORIGINS || '').trim();
  let allowOrigin = '*';

  if (rawAllowed && rawAllowed !== '*') {
    const allowedList = rawAllowed
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    allowOrigin = allowedList.includes(origin) ? origin : allowedList[0] || '*';
  }

  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'GET, POST, PUT, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
};

const jsonResponse = (data, status, corsHeaders, extraHeaders = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...corsHeaders,
      ...extraHeaders,
    },
  });

const checkRateLimit = (request, env, bucket, defaultMax) => {
  const clientIp =
    request.headers.get('CF-Connecting-IP') ||
    (request.headers.get('X-Forwarded-For') || '').split(',')[0].trim() ||
    'local';
  const configuredMax = Number(env?.RATE_LIMIT_MAX);
  const maxRequests = Number.isFinite(configuredMax) && configuredMax > 0 ? configuredMax : defaultMax;
  const now = Date.now();

  // Opportunistic cleanup of expired windows
  if (rateLimitStore.size > 2000) {
    for (const [k, entry] of rateLimitStore.entries()) {
      if (now >= entry.resetAt) rateLimitStore.delete(k);
    }
  }

  const key = `${bucket}:${clientIp}`;
  const existing = rateLimitStore.get(key);

  if (!existing || now >= existing.resetAt) {
    rateLimitStore.set(key, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return { allowed: true, retryAfterSeconds: 0 };
  }

  if (existing.count >= maxRequests) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }

  existing.count += 1;
  return { allowed: true, retryAfterSeconds: 0 };
};

const hasuraAdminGraphql = async (env, query, variables = {}) => {
  const hasuraUrl = (
    env?.HASURA_GRAPHQL_URL || 'https://nutrition-app.hasura.app/v1/graphql'
  ).trim();
  const adminSecret = (env?.HASURA_ADMIN_SECRET || '').trim();
  if (!adminSecret) {
    throw new Error('Server misconfiguration: HASURA_ADMIN_SECRET is missing.');
  }

  const response = await fetch(hasuraUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-hasura-admin-secret': adminSecret,
    },
    body: JSON.stringify({ query, variables }),
  });

  const payload = await response.json();
  if (!response.ok || payload?.errors?.length) {
    const firstMsg = payload?.errors?.[0]?.message || `Hasura status ${response.status}`;
    throw new Error(firstMsg);
  }
  return payload.data;
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

async function handleRegister(request, env, corsHeaders) {
  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: 'auth.invalid_payload' }, 400, corsHeaders);
  }

  const firstname = String(body?.firstname || '').trim();
  const lastname = String(body?.lastname || '').trim();
  const email = String(body?.email || '').toLowerCase().trim();
  const password = String(body?.password || '');

  if (!firstname || !lastname || !email || !EMAIL_RE.test(email)) {
    return jsonResponse({ error: 'register.invalid_fields' }, 400, corsHeaders);
  }
  if (password.trim().length < 8) {
    return jsonResponse({ error: 'profile.password_weak' }, 400, corsHeaders);
  }

  const escapedEmail = escapeLikePattern(email);
  const existingData = await hasuraAdminGraphql(
    env,
    `
      query CheckExistingNutritionist($email: String!) {
        nutritionist(where: { email: { _ilike: $email } }, limit: 1) {
          id
        }
      }
    `,
    { email: escapedEmail }
  );

  if (existingData?.nutritionist?.length > 0) {
    return jsonResponse({ error: 'auth.email_already_registered' }, 409, corsHeaders);
  }

  const passwordHash = await hashPassword(password.trim());
  const objectToInsert = {
    firstname,
    lastname,
    email,
    password: passwordHash,
    phone: body?.phone ? String(body.phone).trim() : '',
    address: body?.address ? String(body.address).trim() : '',
    clinic_name: body?.clinic_name ? String(body.clinic_name).trim() : null,
    professional_license: body?.professional_license
      ? String(body.professional_license).trim()
      : null,
    isak_certification: body?.isak_certification ? String(body.isak_certification).trim() : null,
    specialty_tagline: body?.specialty_tagline ? String(body.specialty_tagline).trim() : null,
  };

  const insertedData = await hasuraAdminGraphql(
    env,
    `
      mutation RegisterNutritionist($object: nutritionist_insert_input!) {
        insert_nutritionist_one(object: $object) {
          id
          firstname
          lastname
          email
          phone
          address
          clinic_name
          professional_license
          isak_certification
          specialty_tagline
        }
      }
    `,
    { object: objectToInsert }
  );

  const created = insertedData?.insert_nutritionist_one;
  if (!created) {
    return jsonResponse({ error: 'auth.registration_failed' }, 500, corsHeaders);
  }

  const token = await signJwtHs256(buildNutritionistJwtClaims(created), env.JWT_SECRET);
  return jsonResponse(
    {
      token,
      user: sanitizeNutritionist(created),
    },
    201,
    corsHeaders
  );
}

async function handleLogin(request, env, corsHeaders) {
  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: 'auth.invalid_payload' }, 400, corsHeaders);
  }

  const identifier = String(body?.email || body?.username || '').toLowerCase().trim();
  const password = String(body?.password || '').trim();

  if (!identifier || !password) {
    return jsonResponse({ error: 'auth.invalid_credentials' }, 401, corsHeaders);
  }

  // 1. Optional Super Admin check via Worker env secrets
  const adminPassword = String(env?.ADMIN_PASSWORD || '').trim();
  if (adminPassword) {
    const adminEmail = String(env?.ADMIN_EMAIL || 'admin@anthropometry.com')
      .toLowerCase()
      .trim();
    if (
      (identifier === adminEmail || identifier === 'admin') &&
      constantTimeEqual(password, adminPassword)
    ) {
      const token = await signJwtHs256(buildAdminJwtClaims(adminEmail), env.JWT_SECRET);
      return jsonResponse(
        {
          token,
          user: {
            id: 'super-admin',
            fullName: 'Super Administrador',
            email: adminEmail,
            role: 'admin',
          },
        },
        200,
        corsHeaders
      );
    }
  }

  // 2. Specialist lookup in Hasura + WebCrypto PBKDF2 verification inside Worker
  const escapedEmail = escapeLikePattern(identifier);
  const data = await hasuraAdminGraphql(
    env,
    `
      query FindNutritionistForLogin($email: String!) {
        nutritionist(where: { email: { _ilike: $email } }, limit: 1) {
          id
          firstname
          lastname
          email
          phone
          address
          clinic_name
          professional_license
          isak_certification
          specialty_tagline
          password
        }
      }
    `,
    { email: escapedEmail }
  );

  const specialist = data?.nutritionist?.[0];
  if (!specialist) {
    return jsonResponse({ error: 'auth.invalid_credentials' }, 401, corsHeaders);
  }

  const valid = await verifyPassword(password, String(specialist.password || ''));
  if (!valid) {
    return jsonResponse({ error: 'auth.invalid_credentials' }, 401, corsHeaders);
  }

  const token = await signJwtHs256(buildNutritionistJwtClaims(specialist), env.JWT_SECRET);
  return jsonResponse(
    {
      token,
      user: sanitizeNutritionist(specialist),
    },
    200,
    corsHeaders
  );
}

async function handleGetProfile(request, env, corsHeaders) {
  const authHeader = request.headers.get('Authorization') || '';
  const payload = await verifyJwtHs256(authHeader, env.JWT_SECRET);
  if (!payload) {
    return jsonResponse({ error: 'auth.unauthorized' }, 401, corsHeaders);
  }

  const claims = payload['https://hasura.io/jwt/claims'] || {};
  const role = claims['x-hasura-default-role'] || payload.role;

  if (role === 'admin') {
    return jsonResponse(
      {
        profile: {
          id: 'super-admin',
          firstname: 'Super',
          lastname: 'Administrador',
          email: payload.email || 'admin@anthropometry.com',
          phone: '',
          address: 'Sede Central Laboratorio',
          clinic_name: 'Atelier Antropometría',
          professional_license: '',
          isak_certification: '',
          specialty_tagline: '',
          role: 'admin',
        },
      },
      200,
      corsHeaders
    );
  }

  const nutritionistId = Number(claims['x-hasura-nutritionist-id'] || payload.sub);
  if (!Number.isInteger(nutritionistId) || nutritionistId <= 0) {
    return jsonResponse({ error: 'auth.unauthorized' }, 401, corsHeaders);
  }

  const data = await hasuraAdminGraphql(
    env,
    `
      query GetAuthenticatedProfile($id: Int!) {
        nutritionist_by_pk(id: $id) {
          id
          firstname
          lastname
          email
          phone
          address
          clinic_name
          professional_license
          isak_certification
          specialty_tagline
          users_aggregate {
            aggregate {
              count
            }
          }
        }
      }
    `,
    { id: nutritionistId }
  );

  const record = data?.nutritionist_by_pk;
  if (!record) {
    return jsonResponse({ error: 'profile.not_found' }, 404, corsHeaders);
  }

  return jsonResponse({ profile: sanitizeNutritionist(record) }, 200, corsHeaders);
}

async function handleUpdateProfile(request, env, corsHeaders) {
  const authHeader = request.headers.get('Authorization') || '';
  const payload = await verifyJwtHs256(authHeader, env.JWT_SECRET);
  if (!payload) {
    return jsonResponse({ error: 'auth.unauthorized' }, 401, corsHeaders);
  }

  const claims = payload['https://hasura.io/jwt/claims'] || {};
  const role = claims['x-hasura-default-role'] || payload.role;
  if (role === 'admin') {
    return jsonResponse({ error: 'profile.super_admin_readonly' }, 403, corsHeaders);
  }

  const nutritionistId = Number(claims['x-hasura-nutritionist-id'] || payload.sub);
  if (!Number.isInteger(nutritionistId) || nutritionistId <= 0) {
    return jsonResponse({ error: 'auth.unauthorized' }, 401, corsHeaders);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: 'auth.invalid_payload' }, 400, corsHeaders);
  }

  const existingData = await hasuraAdminGraphql(
    env,
    `
      query GetNutritionistForUpdate($id: Int!) {
        nutritionist_by_pk(id: $id) {
          id
          firstname
          lastname
          email
          phone
          address
          clinic_name
          professional_license
          isak_certification
          specialty_tagline
          password
        }
      }
    `,
    { id: nutritionistId }
  );

  const current = existingData?.nutritionist_by_pk;
  if (!current) {
    return jsonResponse({ error: 'profile.not_found' }, 404, corsHeaders);
  }

  const trimmedNewPassword = String(body?.newPassword || '').trim();
  const currentPassword = String(body?.currentPassword || '');

  if (trimmedNewPassword) {
    if (!currentPassword.trim()) {
      return jsonResponse({ error: 'profile.current_password_required' }, 400, corsHeaders);
    }
    const validCurrent = await verifyPassword(currentPassword, String(current.password || ''));
    if (!validCurrent) {
      return jsonResponse({ error: 'profile.current_password_invalid' }, 403, corsHeaders);
    }
    if (trimmedNewPassword.length < 8) {
      return jsonResponse({ error: 'profile.password_weak' }, 400, corsHeaders);
    }
  }

  const pickField = (key) =>
    body[key] !== undefined
      ? body[key] === null
        ? null
        : String(body[key]).trim()
      : current[key];

  const changes = {
    firstname: pickField('firstname'),
    lastname: pickField('lastname'),
    phone: pickField('phone') ?? '',
    address: pickField('address') ?? '',
    clinic_name: pickField('clinic_name'),
    professional_license: pickField('professional_license'),
    isak_certification: pickField('isak_certification'),
    specialty_tagline: pickField('specialty_tagline'),
  };

  if (trimmedNewPassword) {
    changes.password = await hashPassword(trimmedNewPassword);
  }

  const updatedData = await hasuraAdminGraphql(
    env,
    `
      mutation UpdateAuthenticatedProfile($id: Int!, $changes: nutritionist_set_input!) {
        update_nutritionist_by_pk(pk_columns: { id: $id }, _set: $changes) {
          id
          firstname
          lastname
          email
          phone
          address
          clinic_name
          professional_license
          isak_certification
          specialty_tagline
          users_aggregate {
            aggregate {
              count
            }
          }
        }
      }
    `,
    { id: nutritionistId, changes }
  );

  const updated = updatedData?.update_nutritionist_by_pk;
  if (!updated) {
    return jsonResponse({ error: 'profile.update_failed' }, 500, corsHeaders);
  }

  return jsonResponse({ profile: sanitizeNutritionist(updated) }, 200, corsHeaders);
}

export default {
  async fetch(request, env) {
    const corsHeaders = resolveCorsHeaders(request, env);

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    const url = new URL(request.url);
    const pathname = url.pathname.replace(/\/+$/, '') || '/';

    try {
      if (request.method === 'GET' && (pathname === '/' || pathname === '/health')) {
        return jsonResponse({ ok: true, service: 'atelier-auth-gateway' }, 200, corsHeaders);
      }

      if (request.method === 'POST' && pathname === '/auth/register') {
        const rl = checkRateLimit(request, env, 'auth_write', 20);
        if (!rl.allowed) {
          return jsonResponse({ error: 'auth.rate_limited' }, 429, corsHeaders, {
            'Retry-After': String(rl.retryAfterSeconds),
          });
        }
        return await handleRegister(request, env, corsHeaders);
      }

      if (request.method === 'POST' && pathname === '/auth/login') {
        const rl = checkRateLimit(request, env, 'auth_write', 20);
        if (!rl.allowed) {
          return jsonResponse({ error: 'auth.rate_limited' }, 429, corsHeaders, {
            'Retry-After': String(rl.retryAfterSeconds),
          });
        }
        return await handleLogin(request, env, corsHeaders);
      }

      if (request.method === 'GET' && pathname === '/auth/profile') {
        const rl = checkRateLimit(request, env, 'auth_profile', 60);
        if (!rl.allowed) {
          return jsonResponse({ error: 'auth.rate_limited' }, 429, corsHeaders, {
            'Retry-After': String(rl.retryAfterSeconds),
          });
        }
        return await handleGetProfile(request, env, corsHeaders);
      }

      if (request.method === 'PUT' && pathname === '/auth/profile') {
        const rl = checkRateLimit(request, env, 'auth_profile', 60);
        if (!rl.allowed) {
          return jsonResponse({ error: 'auth.rate_limited' }, 429, corsHeaders, {
            'Retry-After': String(rl.retryAfterSeconds),
          });
        }
        return await handleUpdateProfile(request, env, corsHeaders);
      }

      return jsonResponse({ error: 'not_found' }, 404, corsHeaders);
    } catch (err) {
      console.error('[atelier-auth-gateway]', err.message);
      return jsonResponse({ error: 'internal_error' }, 500, corsHeaders);
    }
  },
};
