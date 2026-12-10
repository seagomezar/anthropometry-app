import {
  verifyPassword,
  hashPassword,
  computeHmacSha256Hex,
  constantTimeEqual,
  generateSalt,
} from '../Utils/cryptoUtils';

export const SESSION_STORAGE_KEY = 'anthropometry_session';
const SESSION_SECRET_KEY = 'anthropometry_session_secret';
const JWT_STORAGE_KEY = 'anthropometry_jwt';

let fallbackRuntimeSecret = null;

const getRuntimeEnv = () =>
  typeof process !== 'undefined' && process && process.env ? process.env : {};

const getHasuraUri = () => {
  const env = getRuntimeEnv();
  return env.REACT_APP_HASURA_GRAPHQL_URL || 'https://nutrition-app.hasura.app/v1/graphql';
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
  }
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

export const getAuthToken = () => {
  const verified = readVerifiedSession();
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

const authProvider = {
  login: async ({ username, password, jwt, token } = {}) => {
    const rawUsername = (username || '').toLowerCase().trim();
    const rawPassword = (password || '').trim();
    const providedJwt = (jwt || token || '').trim() || undefined;

    if (!rawUsername || !rawPassword) {
      return Promise.reject(new Error('auth.invalid_credentials'));
    }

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

  logout: () => {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(SESSION_STORAGE_KEY);
      window.localStorage.removeItem(JWT_STORAGE_KEY);
    }
    clearSessionSecret();
    return Promise.resolve();
  },

  checkError: ({ status } = {}) => {
    if (status === 401 || status === 403) {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.removeItem(SESSION_STORAGE_KEY);
        window.localStorage.removeItem(JWT_STORAGE_KEY);
      }
      clearSessionSecret();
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
      });
    }
    return Promise.resolve(null);
  },

  getNutritionistProfile: async (id) => {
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
                password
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
      return result?.data?.nutritionist_by_pk || null;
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
    currentPassword,
    newPassword,
  }) => {
    const current = await authProvider.getNutritionistProfile(id);
    if (!current) throw new Error('profile.not_found');

    const trimmedNewPassword = (newPassword || '').trim();
    if (trimmedNewPassword) {
      if (!currentPassword || !currentPassword.trim()) {
        throw new Error('profile.current_password_required');
      }
      const storedPassword = (current.password || '').trim();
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

    return updated;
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
