import {
  verifyPassword,
  hashPassword,
  computeHmacSha256Hex,
  constantTimeEqual,
  generateSalt,
} from '../Utils/cryptoUtils';
import {
  ensureDemoDatabase,
  getDemoNutritionistProfile,
  updateDemoNutritionistProfile,
} from './demoDataProvider';

export const SESSION_STORAGE_KEY = 'anthropometry_session';
export const ATELIER_SESSION_EVENT = 'atelier-session-change';
export const OPEN_REGISTER_FLAG_KEY = 'atelier_open_register';
export const JWT_STORAGE_KEY = 'anthropometry_jwt';
export const LOGOUT_BROADCAST_KEY = 'atelier_logout_at';
export const AUTH_SYNC_CHANNEL = 'atelier-auth-sync';
const SESSION_SECRET_KEY = 'anthropometry_session_secret';
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

let fallbackRuntimeSecret = null;
let pendingRegisterUntil = 0;

export const hasPendingRegisterIntent = () => pendingRegisterUntil > Date.now();
export const clearPendingRegisterIntent = () => {
  pendingRegisterUntil = 0;
};

const getRuntimeEnv = () => {
  try {
    return process.env || {};
  } catch {
    return {};
  }
};

const getHasuraUri = () => {
  const env = getRuntimeEnv();
  return env.REACT_APP_HASURA_GRAPHQL_URL || 'https://nutrition-app.hasura.app/v1/graphql';
};

export const getAuthGatewayUrl = () => {
  const env = getRuntimeEnv();
  const raw = (env.REACT_APP_AUTH_GATEWAY_URL || env.VITE_AUTH_GATEWAY_URL || '').trim();
  return raw ? raw.replace(/\/+$/, '') : '';
};

const notifySessionChanged = () => {
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    window.dispatchEvent(new CustomEvent(ATELIER_SESSION_EVENT));
  }
};

export const broadcastCrossTabLogout = () => {
  if (typeof window === 'undefined') return;
  const ts = String(Date.now());
  try {
    if (window.localStorage) {
      window.localStorage.setItem(LOGOUT_BROADCAST_KEY, ts);
    }
  } catch {
    // ignore storage quota / private mode restrictions
  }
  try {
    if (typeof window.BroadcastChannel === 'function') {
      const channel = new window.BroadcastChannel(AUTH_SYNC_CHANNEL);
      channel.postMessage({ type: 'logout', ts });
      channel.close();
    }
  } catch {
    // ignore environments without BroadcastChannel
  }
};

export const clearLocalSessionOnly = () => {
  if (typeof window !== 'undefined' && window.localStorage) {
    window.localStorage.removeItem(SESSION_STORAGE_KEY);
    window.localStorage.removeItem(JWT_STORAGE_KEY);
  }
  clearSessionSecret();
  notifySessionChanged();
};

const getAdminCredentials = () => {
  const env = getRuntimeEnv();
  const password = (env.REACT_APP_ADMIN_PASSWORD || '').trim();
  if (!password) {
    return null;
  }
  const email = (env.REACT_APP_ADMIN_EMAIL || 'admin@anthropometry.com')
    .toLowerCase()
    .trim();
  return { email, password };
};

const getOrCreateSessionSecret = () => {
  const env = getRuntimeEnv();
  const envSecret = (
    env.REACT_APP_SESSION_SECRET ||
    env.VITE_SESSION_SECRET ||
    ''
  ).trim();

  if (typeof window !== 'undefined' && window.sessionStorage) {
    try {
      let secret = window.sessionStorage.getItem(SESSION_SECRET_KEY);
      if (!secret) {
        secret = generateSalt();
        window.sessionStorage.setItem(SESSION_SECRET_KEY, secret);
      }
      return `${secret}:${envSecret}`;
    } catch {
      // Fall through to in-memory secret
    }
  }

  if (!fallbackRuntimeSecret) {
    fallbackRuntimeSecret = generateSalt();
  }
  return `${fallbackRuntimeSecret}:${envSecret}`;
};

const clearSessionSecret = () => {
  fallbackRuntimeSecret = null;
  if (typeof window !== 'undefined' && window.sessionStorage) {
    try {
      window.sessionStorage.removeItem(SESSION_SECRET_KEY);
    } catch {
      // ignore
    }
  }
};

const serializeCanonicalSession = (payload) =>
  JSON.stringify([
    1,
    String(payload.id ?? ''),
    String(payload.email ?? ''),
    String(payload.fullName ?? ''),
    String(payload.role ?? ''),
    payload.nutritionistId !== undefined && payload.nutritionistId !== null
      ? String(payload.nutritionistId)
      : '',
    String(payload.jwt ?? ''),
    Number(payload.iat ?? 0),
    String(payload.mode ?? ''),
  ]);

export const signSession = (sessionPayload) => {
  const payload = {
    ...sessionPayload,
    iat: Number.isFinite(sessionPayload.iat) ? sessionPayload.iat : Date.now(),
  };
  const secret = getOrCreateSessionSecret();
  const sig = computeHmacSha256Hex(secret, serializeCanonicalSession(payload));
  return { ...payload, sig };
};

export const writeVerifiedSession = (sessionPayload) => {
  const signed = signSession(sessionPayload);
  if (typeof window !== 'undefined' && window.localStorage) {
    window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(signed));
    if (signed.jwt) {
      window.localStorage.setItem(JWT_STORAGE_KEY, signed.jwt);
    } else {
      window.localStorage.removeItem(JWT_STORAGE_KEY);
    }
  }
  notifySessionChanged();
  return signed;
};

export const readVerifiedSession = () => {
  if (typeof window === 'undefined' || !window.localStorage) {
    return null;
  }

  const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') {
      window.localStorage.removeItem(SESSION_STORAGE_KEY);
      return null;
    }

    const validRole = parsed.role === 'admin' || parsed.role === 'nutritionist';
    if (!validRole || typeof parsed.sig !== 'string' || parsed.sig.length !== 64) {
      window.localStorage.removeItem(SESSION_STORAGE_KEY);
      return null;
    }

    if (
      parsed.role === 'nutritionist' &&
      (parsed.nutritionistId === undefined || parsed.nutritionistId === null)
    ) {
      window.localStorage.removeItem(SESSION_STORAGE_KEY);
      return null;
    }

    const secret = getOrCreateSessionSecret();
    const expectedSig = computeHmacSha256Hex(secret, serializeCanonicalSession(parsed));
    if (!constantTimeEqual(parsed.sig, expectedSig)) {
      window.localStorage.removeItem(SESSION_STORAGE_KEY);
      return null;
    }

    return parsed;
  } catch {
    window.localStorage.removeItem(SESSION_STORAGE_KEY);
    return null;
  }
};

export const startDemoSession = () => {
  pendingRegisterUntil = 0;
  ensureDemoDatabase();
  const demoProfile = getDemoNutritionistProfile(1);
  const fullName = demoProfile
    ? `Dra. ${demoProfile.firstname} ${demoProfile.lastname} (Demo)`
    : 'Dra. Elena Montoya (Demo)';

  return writeVerifiedSession({
    id: 1,
    fullName,
    email: demoProfile?.email || 'demo@atelier-antropometria.org',
    role: 'nutritionist',
    nutritionistId: 1,
    mode: 'demo',
  });
};

export const isDemoSession = () => {
  const verified = readVerifiedSession();
  return Boolean(verified && verified.mode === 'demo');
};

export const exitDemoSession = ({ openRegister = false } = {}) => {
  pendingRegisterUntil = openRegister ? Date.now() + 5000 : 0;
  if (typeof window !== 'undefined') {
    if (window.localStorage) {
      window.localStorage.removeItem(SESSION_STORAGE_KEY);
      window.localStorage.removeItem(JWT_STORAGE_KEY);
    }
    if (openRegister && window.sessionStorage) {
      try {
        window.sessionStorage.setItem(OPEN_REGISTER_FLAG_KEY, '1');
      } catch {
        // ignore
      }
    }
  }
  clearSessionSecret();
  broadcastCrossTabLogout();
  notifySessionChanged();
};

export const getAuthToken = () => {
  const verified = readVerifiedSession();
  if (verified?.mode === 'demo') {
    return null;
  }
  if (verified?.jwt || verified?.token) {
    const sessionJwt = String(verified.jwt || verified.token).trim();
    if (sessionJwt) return sessionJwt;
  }

  if (typeof window !== 'undefined' && window.localStorage) {
    const storedJwt = (window.localStorage.getItem(JWT_STORAGE_KEY) || '').trim();
    if (storedJwt) return storedJwt;
  }

  const env = getRuntimeEnv();
  const envJwt = (
    env.REACT_APP_HASURA_JWT ||
    env.VITE_HASURA_JWT ||
    ''
  ).trim();

  return envJwt || null;
};

export const getHasuraHeaders = ({ includeContentType = false } = {}) => {
  const headers = {};
  if (includeContentType) {
    headers['Content-Type'] = 'application/json';
  }

  // Defense-in-depth: Demo sessions must remain 100% local and never attach
  // live Hasura credentials or admin secrets to outgoing requests.
  if (isDemoSession()) {
    return headers;
  }

  const jwt = getAuthToken();
  if (jwt) {
    headers.Authorization = jwt.startsWith('Bearer ') ? jwt : `Bearer ${jwt}`;
    return headers;
  }

  const env = getRuntimeEnv();
  const adminSecret = (
    env.REACT_APP_HASURA_ADMIN_SECRET ||
    env.REACT_APP_HASURA_API_KEY ||
    ''
  ).trim();

  if (adminSecret) {
    headers['x-hasura-admin-secret'] = adminSecret;
  }
  return headers;
};

const stripSensitiveProfileFields = (profile) => {
  if (!profile || typeof profile !== 'object') return profile;
  const { password: _password, ...safeProfile } = profile;
  return safeProfile;
};

const fetchNutritionistPasswordHash = async (id) => {
  try {
    const response = await fetch(getHasuraUri(), {
      method: 'POST',
      headers: getHasuraHeaders({ includeContentType: true }),
      body: JSON.stringify({
        query: `
          query VerifyNutritionistCurrentCredential($id: Int!) {
            nutritionist_by_pk(id: $id) {
              id
              password
            }
          }
        `,
        variables: { id: Number(id) },
      }),
    });
    const result = await response.json();
    return (result?.data?.nutritionist_by_pk?.password || '').trim();
  } catch (err) {
    console.warn('Could not verify nutritionist current credential:', err);
    return '';
  }
};

export const escapeLikePattern = (value = '') =>
  String(value)
    .trim()
    .toLowerCase()
    .replace(/\\/g, '\\\\')
    .replace(/%/g, '\\%')
    .replace(/_/g, '\\_');

const queryNutritionist = async (email) => {
  const normalizedEmail = escapeLikePattern(email);
  if (!normalizedEmail) {
    return null;
  }

  try {
    const response = await fetch(getHasuraUri(), {
      method: 'POST',
      headers: getHasuraHeaders({ includeContentType: true }),
      body: JSON.stringify({
        query: `
          query FindNutritionist($email: String!) {
            nutritionist(where: { email: { _ilike: $email } }, limit: 1) {
              id
              firstname
              lastname
              email
              password
            }
          }
        `,
        variables: { email: normalizedEmail },
      }),
    });
    const result = await response.json();
    return result?.data?.nutritionist?.[0] || null;
  } catch (err) {
    console.warn('Could not query nutritionist credentials from Hasura:', err);
    return null;
  }
};

const establishSessionFromGatewayResponse = (user, token, fallbackEmail = '') => {
  const isAdmin = user?.role === 'admin';
  const resolvedId = isAdmin ? 'super-admin' : user?.id;
  const fullName =
    user?.fullName ||
    `${user?.firstname || ''} ${user?.lastname || ''}`.trim() ||
    (isAdmin ? 'Super Administrador' : 'Especialista');

  return writeVerifiedSession({
    id: resolvedId,
    fullName,
    email: (user?.email || fallbackEmail).trim(),
    role: isAdmin ? 'admin' : 'nutritionist',
    ...(isAdmin ? {} : { nutritionistId: user?.nutritionistId ?? user?.id }),
    ...(token ? { jwt: token } : {}),
  });
};

const authProvider = {
  startDemoSession,
  isDemoSession,
  exitDemoSession,

  login: async ({ username, password, jwt, token, demo, sessionEstablished } = {}) => {
    if (demo === true) {
      startDemoSession();
      return Promise.resolve({ redirectTo: '/' });
    }

    if (sessionEstablished === true && readVerifiedSession()?.role) {
      return Promise.resolve({ redirectTo: '/' });
    }

    const rawUsername = (username || '').toLowerCase().trim();
    const rawPassword = (password || '').trim();
    const providedJwt = (jwt || token || '').trim() || undefined;

    if (!rawUsername || !rawPassword) {
      return Promise.reject(new Error('auth.invalid_credentials'));
    }

    // Mode A: Serverless JWT Auth Gateway (zero HASURA_ADMIN_SECRET in client)
    const gatewayUrl = getAuthGatewayUrl();
    if (gatewayUrl) {
      const response = await fetch(`${gatewayUrl}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: rawUsername,
          email: rawUsername,
          password: rawPassword,
        }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok || !body?.token || !body?.user) {
        throw new Error(body?.error || 'auth.invalid_credentials');
      }
      establishSessionFromGatewayResponse(body.user, body.token, rawUsername);
      return { redirectTo: '/' };
    }

    // Mode B: Direct Hasura compatibility mode
    // 1. Check Super Admin credentials ONLY when REACT_APP_ADMIN_PASSWORD is explicitly set in env
    const adminCreds = getAdminCredentials();
    if (
      adminCreds &&
      (rawUsername === adminCreds.email || rawUsername === 'admin') &&
      constantTimeEqual(rawPassword, adminCreds.password)
    ) {
      writeVerifiedSession({
        id: 'super-admin',
        fullName: 'Super Administrador',
        email: adminCreds.email,
        role: 'admin',
        ...(providedJwt ? { jwt: providedJwt } : {}),
      });
      return Promise.resolve({ redirectTo: '/' });
    }

    // 2. Check Nutritionist credentials via Hasura DB (PBKDF2, legacy SHA-256, or legacy plaintext)
    const nutritionist = await queryNutritionist(rawUsername);
    if (nutritionist) {
      const storedPassword = (nutritionist.password || '').trim();
      const isValid = await verifyPassword(rawPassword, storedPassword);

      if (isValid) {
        const resolvedJwt =
          providedJwt ||
          (nutritionist.jwt || nutritionist.token || '').trim() ||
          undefined;

        writeVerifiedSession({
          id: nutritionist.id,
          fullName:
            `${nutritionist.firstname || ''} ${nutritionist.lastname || ''}`.trim() ||
            'Especialista',
          email: (nutritionist.email || rawUsername).trim(),
          role: 'nutritionist',
          nutritionistId: nutritionist.id,
          ...(resolvedJwt ? { jwt: resolvedJwt } : {}),
        });
        return Promise.resolve({ redirectTo: '/' });
      }
    }

    return Promise.reject(new Error('auth.invalid_credentials'));
  },

  registerNutritionist: async ({
    firstname,
    lastname,
    email,
    phone,
    address,
    clinic_name,
    professional_license,
    isak_certification,
    specialty_tagline,
    password,
  } = {}) => {
    const cleanFirstname = String(firstname || '').trim();
    const cleanLastname = String(lastname || '').trim();
    const cleanEmail = String(email || '').toLowerCase().trim();
    const cleanPassword = String(password || '').trim();

    if (!cleanFirstname || !cleanLastname || !cleanEmail || !EMAIL_RE.test(cleanEmail)) {
      throw new Error('register.invalid_fields');
    }
    if (cleanPassword.length < 8) {
      throw new Error('profile.password_weak');
    }

    const cleanPhone = String(phone || '').trim();
    const cleanAddress = String(address || '').trim();

    const gatewayUrl = getAuthGatewayUrl();
    if (gatewayUrl) {
      const response = await fetch(`${gatewayUrl}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstname: cleanFirstname,
          lastname: cleanLastname,
          email: cleanEmail,
          phone: cleanPhone,
          address: cleanAddress,
          clinic_name: clinic_name ? String(clinic_name).trim() : undefined,
          professional_license: professional_license
            ? String(professional_license).trim()
            : undefined,
          isak_certification: isak_certification ? String(isak_certification).trim() : undefined,
          specialty_tagline: specialty_tagline ? String(specialty_tagline).trim() : undefined,
          password: cleanPassword,
        }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok || !body?.user) {
        throw new Error(body?.error || 'auth.registration_failed');
      }
      establishSessionFromGatewayResponse(body.user, body.token, cleanEmail);
      return body;
    }

    // Direct Hasura fallback mode: verify email uniqueness & hash password in client with PBKDF2
    const existing = await queryNutritionist(cleanEmail);
    if (existing) {
      throw new Error('auth.email_already_registered');
    }

    const hashedPassword = await hashPassword(cleanPassword);
    const objectToInsert = {
      firstname: cleanFirstname,
      lastname: cleanLastname,
      email: cleanEmail,
      password: hashedPassword,
      phone: cleanPhone,
      address: cleanAddress,
      ...(clinic_name ? { clinic_name: String(clinic_name).trim() } : {}),
      ...(professional_license
        ? { professional_license: String(professional_license).trim() }
        : {}),
      ...(isak_certification ? { isak_certification: String(isak_certification).trim() } : {}),
      ...(specialty_tagline ? { specialty_tagline: String(specialty_tagline).trim() } : {}),
    };

    const response = await fetch(getHasuraUri(), {
      method: 'POST',
      headers: getHasuraHeaders({ includeContentType: true }),
      body: JSON.stringify({
        query: `
          mutation RegisterNutritionist($object: nutritionist_insert_input!) {
            insert_nutritionist(objects: [$object]) {
              returning {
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
          }
        `,
        variables: { object: objectToInsert },
      }),
    });

    const result = await response.json();
    if (result?.errors?.length) {
      const msg = String(result.errors[0]?.message || '').toLowerCase();
      if (msg.includes('unique') || msg.includes('duplicate')) {
        throw new Error('auth.email_already_registered');
      }
      throw new Error('auth.registration_failed');
    }

    const created =
      result?.data?.insert_nutritionist?.returning?.[0] ||
      result?.data?.insert_nutritionist_one;

    if (!created) {
      throw new Error('auth.registration_failed');
    }

    writeVerifiedSession({
      id: created.id,
      fullName: `${created.firstname || ''} ${created.lastname || ''}`.trim() || 'Especialista',
      email: created.email || cleanEmail,
      role: 'nutritionist',
      nutritionistId: created.id,
    });

    return { user: created };
  },

  logout: (params = {}) => {
    const openRegister = Boolean(params && typeof params === 'object' && params.openRegister);
    const silent = Boolean(params && typeof params === 'object' && params.silent);
    pendingRegisterUntil = openRegister ? Date.now() + 5000 : 0;
    if (typeof window !== 'undefined') {
      if (window.localStorage) {
        window.localStorage.removeItem(SESSION_STORAGE_KEY);
        window.localStorage.removeItem(JWT_STORAGE_KEY);
      }
      if (openRegister && window.sessionStorage) {
        try {
          window.sessionStorage.setItem(OPEN_REGISTER_FLAG_KEY, '1');
        } catch {
          // ignore
        }
      }
    }
    clearSessionSecret();
    if (!silent) {
      broadcastCrossTabLogout();
    }
    notifySessionChanged();
    return Promise.resolve();
  },

  checkError: ({ status } = {}) => {
    if (status === 401 || status === 403) {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.removeItem(SESSION_STORAGE_KEY);
        window.localStorage.removeItem(JWT_STORAGE_KEY);
      }
      clearSessionSecret();
      broadcastCrossTabLogout();
      notifySessionChanged();
      return Promise.reject();
    }
    return Promise.resolve();
  },

  checkAuth: () => {
    const verified = readVerifiedSession();
    if (verified?.role) {
      return Promise.resolve();
    }
    return Promise.reject();
  },

  getIdentity: () => {
    const verified = readVerifiedSession();
    if (verified) {
      return Promise.resolve({
        id: verified.id,
        fullName: verified.fullName || 'Usuario',
        role: verified.role,
        ...(verified.mode === 'demo' ? { mode: 'demo' } : {}),
      });
    }
    return Promise.resolve({ id: 'guest', fullName: 'Invitado', role: 'guest' });
  },

  getPermissions: () => {
    const verified = readVerifiedSession();
    if (verified?.role) {
      return Promise.resolve({
        role: verified.role,
        nutritionistId: verified.nutritionistId,
        ...(verified.mode === 'demo' ? { mode: 'demo' } : {}),
      });
    }
    return Promise.resolve(null);
  },

  getNutritionistProfile: async (id) => {
    if (isDemoSession()) {
      return getDemoNutritionistProfile(id);
    }

    const gatewayUrl = getAuthGatewayUrl();
    if (gatewayUrl) {
      const token = getAuthToken();
      if (!token) return null;
      try {
        const response = await fetch(`${gatewayUrl}/auth/profile`, {
          method: 'GET',
          headers: {
            Authorization: token.startsWith('Bearer ') ? token : `Bearer ${token}`,
          },
        });
        if (!response.ok) return null;
        const body = await response.json();
        return stripSensitiveProfileFields(body?.profile || null);
      } catch (err) {
        console.warn('Could not fetch nutritionist profile from Auth Gateway:', err);
        return null;
      }
    }

    try {
      const response = await fetch(getHasuraUri(), {
        method: 'POST',
        headers: getHasuraHeaders({ includeContentType: true }),
        body: JSON.stringify({
          query: `
            query GetNutritionistDetails($id: Int!) {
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
          variables: { id: Number(id) },
        }),
      });
      const result = await response.json();
      return stripSensitiveProfileFields(result?.data?.nutritionist_by_pk || null);
    } catch (err) {
      console.warn('Could not fetch nutritionist details:', err);
      return null;
    }
  },

  updateNutritionistProfile: async ({
    id,
    firstname,
    lastname,
    phone,
    address,
    clinic_name,
    professional_license,
    isak_certification,
    specialty_tagline,
    currentPassword,
    newPassword,
  }) => {
    if (isDemoSession()) {
      const updatedDemo = updateDemoNutritionistProfile({
        id,
        firstname,
        lastname,
        phone,
        address,
        clinic_name,
        professional_license,
        isak_certification,
        specialty_tagline,
      });
      const verifiedSession = readVerifiedSession();
      if (verifiedSession && verifiedSession.mode === 'demo') {
        const updatedFullName =
          `${updatedDemo.firstname || ''} ${updatedDemo.lastname || ''}`.trim();
        writeVerifiedSession({
          ...verifiedSession,
          fullName: updatedFullName ? `${updatedFullName} (Demo)` : verifiedSession.fullName,
        });
      }
      return updatedDemo;
    }

    const gatewayUrl = getAuthGatewayUrl();
    if (gatewayUrl) {
      const token = getAuthToken();
      if (!token) throw new Error('auth.unauthorized');

      const trimmedNewPassword = (newPassword || '').trim();
      if (trimmedNewPassword && (!currentPassword || !currentPassword.trim())) {
        throw new Error('profile.current_password_required');
      }

      const response = await fetch(`${gatewayUrl}/auth/profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: token.startsWith('Bearer ') ? token : `Bearer ${token}`,
        },
        body: JSON.stringify({
          firstname,
          lastname,
          phone,
          address,
          clinic_name,
          professional_license,
          isak_certification,
          specialty_tagline,
          currentPassword: trimmedNewPassword ? currentPassword : undefined,
          newPassword: trimmedNewPassword || undefined,
        }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok || !body?.profile) {
        throw new Error(body?.error || 'profile.update_failed');
      }

      const updated = body.profile;
      const verifiedSession = readVerifiedSession();
      if (verifiedSession && Number(verifiedSession.id) === Number(updated.id)) {
        const updatedFullName =
          `${updated.firstname || ''} ${updated.lastname || ''}`.trim() ||
          verifiedSession.fullName;
        writeVerifiedSession({
          ...verifiedSession,
          fullName: updatedFullName,
        });
      }
      return stripSensitiveProfileFields(updated);
    }

    const current = await authProvider.getNutritionistProfile(id);
    if (!current) throw new Error('profile.not_found');

    const trimmedNewPassword = (newPassword || '').trim();
    if (trimmedNewPassword) {
      if (!currentPassword || !currentPassword.trim()) {
        throw new Error('profile.current_password_required');
      }
      const storedPassword = await fetchNutritionistPasswordHash(id);
      const isCurrentValid = await verifyPassword(currentPassword, storedPassword);
      if (!isCurrentValid) {
        throw new Error('profile.current_password_invalid');
      }
    }

    const changes = {
      firstname: firstname !== undefined ? firstname : current.firstname,
      lastname: lastname !== undefined ? lastname : current.lastname,
      phone: phone !== undefined ? phone : current.phone,
      address: address !== undefined ? address : current.address,
    };

    const optionalLetterheadFields = {
      clinic_name,
      professional_license,
      isak_certification,
      specialty_tagline,
    };

    for (const [field, val] of Object.entries(optionalLetterheadFields)) {
      if (val !== undefined) {
        changes[field] = val;
      } else if (current[field] !== undefined) {
        changes[field] = current[field];
      }
    }

    if (trimmedNewPassword) {
      changes.password = await hashPassword(trimmedNewPassword);
    }

    const response = await fetch(getHasuraUri(), {
      method: 'POST',
      headers: getHasuraHeaders({ includeContentType: true }),
      body: JSON.stringify({
        query: `
          mutation UpdateNutritionist($id: Int!, $changes: nutritionist_set_input!) {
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
            }
          }
        `,
        variables: {
          id: Number(id),
          changes,
        },
      }),
    });

    const result = await response.json();
    const updated = result?.data?.update_nutritionist_by_pk;
    if (!updated) throw new Error('profile.update_failed');

    // Re-sign local session identity if active specialist updated their name
    const verifiedSession = readVerifiedSession();
    if (verifiedSession && Number(verifiedSession.id) === Number(id)) {
      const updatedFullName =
        `${updated.firstname || ''} ${updated.lastname || ''}`.trim() ||
        verifiedSession.fullName;
      writeVerifiedSession({
        ...verifiedSession,
        fullName: updatedFullName,
      });
    }

    return stripSensitiveProfileFields(updated);
  },

  requestPasswordAssistance: async (email) => {
    const rawEmail = (email || '').toLowerCase().trim();
    if (!rawEmail) throw new Error('forgot_password.empty_email');
    // Uniform response without querying Hasura to prevent account enumeration
    return {
      status: 'manual_assistance_required',
      email: rawEmail,
    };
  },
};

export default authProvider;
