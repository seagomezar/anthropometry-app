import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import authProvider, {
  escapeLikePattern,
  getHasuraHeaders,
  SESSION_STORAGE_KEY,
} from './authProvider';
import { hashPassword, verifyPassword } from '../Utils/cryptoUtils';

describe('authProvider RBAC, Session Integrity, and Credentials', () => {
  let originalFetch;
  const savedEnv = {};
  const envKeys = [
    'REACT_APP_ADMIN_EMAIL',
    'REACT_APP_ADMIN_PASSWORD',
    'REACT_APP_HASURA_ADMIN_SECRET',
    'REACT_APP_HASURA_API_KEY',
    'REACT_APP_HASURA_JWT',
    'VITE_HASURA_JWT',
  ];

  let wilsonHash;
  let carolinaHash;

  beforeEach(async () => {
    envKeys.forEach((key) => {
      savedEnv[key] = process.env[key];
      delete process.env[key];
    });

    localStorage.clear();
    sessionStorage.clear();
    originalFetch = global.fetch;

    wilsonHash = await hashPassword('WilsonRave2026!');
    carolinaHash = await hashPassword('Carolina2026!');

    global.fetch = vi.fn(async (_url, options) => {
      const body = JSON.parse(options?.body || '{}');
      const query = body?.query || '';

      if (query.includes('GetNutritionistDetails')) {
        const id = body?.variables?.id;
        if (id === 1) {
          return {
            ok: true,
            json: async () => ({
              data: {
                nutritionist_by_pk: {
                  id: 1,
                  firstname: 'Wilson',
                  lastname: 'Rave',
                  email: 'wilravec18@gmail.com',
                  phone: '+57 300 111 2222',
                  address: 'Consultorio 101',
                  password: wilsonHash,
                  users_aggregate: { aggregate: { count: 4 } },
                },
              },
            }),
          };
        }
        return { ok: true, json: async () => ({ data: { nutritionist_by_pk: null } }) };
      }

      if (query.includes('UpdateNutritionist')) {
        const { id, changes } = body.variables;
        return {
          ok: true,
          json: async () => ({
            data: {
              update_nutritionist_by_pk: {
                id,
                email: 'wilravec18@gmail.com',
                ...changes,
              },
            },
          }),
        };
      }

      // Exact case-insensitive match without surrounding % wildcards
      const emailVar = body?.variables?.email || '';
      if (emailVar === 'wilravec18@gmail.com') {
        return {
          ok: true,
          json: async () => ({
            data: {
              nutritionist: [
                {
                  id: 1,
                  firstname: 'Wilson',
                  lastname: 'Rave',
                  email: 'wilravec18@gmail.com',
                  password: wilsonHash,
                },
              ],
            },
          }),
        };
      }

      if (emailVar === 'carolina.gomez@anthropometry.com') {
        return {
          ok: true,
          json: async () => ({
            data: {
              nutritionist: [
                {
                  id: 2,
                  firstname: 'Carolina',
                  lastname: 'Gomez',
                  email: 'carolina.gomez@anthropometry.com',
                  password: carolinaHash,
                },
              ],
            },
          }),
        };
      }

      return {
        ok: true,
        json: async () => ({ data: { nutritionist: [] } }),
      };
    });
  });

  afterEach(() => {
    global.fetch = originalFetch;
    envKeys.forEach((key) => {
      if (savedEnv[key] === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = savedEnv[key];
      }
    });
  });

  it('rejects Super Admin login when REACT_APP_ADMIN_PASSWORD is unset (no hardcoded Admin2026! backdoor)', async () => {
    await expect(
      authProvider.login({
        username: 'admin@anthropometry.com',
        password: 'Admin2026!',
      })
    ).rejects.toThrow('auth.invalid_credentials');

    await expect(
      authProvider.login({
        username: 'admin',
        password: 'Admin2026!',
      })
    ).rejects.toThrow('auth.invalid_credentials');
  });

  it('authenticates Super Admin when REACT_APP_ADMIN_PASSWORD and REACT_APP_ADMIN_EMAIL are explicitly configured', async () => {
    process.env.REACT_APP_ADMIN_EMAIL = 'admin@anthropometry.com';
    process.env.REACT_APP_ADMIN_PASSWORD = 'ExplicitEnvAdminPass!2026';

    await expect(authProvider.checkAuth()).rejects.toBeUndefined();

    const loginResult = await authProvider.login({
      username: 'admin@anthropometry.com',
      password: 'ExplicitEnvAdminPass!2026',
    });
    expect(loginResult).toEqual({ redirectTo: '/' });

    await expect(authProvider.checkAuth()).resolves.toBeUndefined();

    const permissions = await authProvider.getPermissions();
    expect(permissions).toEqual({
      role: 'admin',
      nutritionistId: undefined,
    });

    const identity = await authProvider.getIdentity();
    expect(identity).toEqual({
      id: 'super-admin',
      fullName: 'Super Administrador',
      role: 'admin',
    });
  });

  it('authenticates Nutritionist (Wilson Rave) with exact email query and scopes permissions to nutritionistId', async () => {
    const loginResult = await authProvider.login({
      username: '  WILRAVEC18@GMAIL.COM  ',
      password: 'WilsonRave2026!',
    });
    expect(loginResult).toEqual({ redirectTo: '/' });

    // Verify exact _ilike email variable without %...% wildcards
    const fetchCallBody = JSON.parse(global.fetch.mock.calls[0][1].body);
    expect(fetchCallBody.variables.email).toBe('wilravec18@gmail.com');

    await expect(authProvider.checkAuth()).resolves.toBeUndefined();

    const permissions = await authProvider.getPermissions();
    expect(permissions).toEqual({
      role: 'nutritionist',
      nutritionistId: 1,
    });

    const identity = await authProvider.getIdentity();
    expect(identity.fullName).toContain('Wilson');
    expect(identity.role).toBe('nutritionist');
  });

  it('authenticates second Nutritionist (Carolina Gomez) and scopes permissions to her nutritionistId', async () => {
    const loginResult = await authProvider.login({
      username: 'carolina.gomez@anthropometry.com',
      password: 'Carolina2026!',
    });
    expect(loginResult).toEqual({ redirectTo: '/' });

    const permissions = await authProvider.getPermissions();
    expect(permissions).toEqual({
      role: 'nutritionist',
      nutritionistId: 2,
    });
  });

  it('escapes SQL LIKE wildcards (%, _, \\) and prevents substring/wildcard login injection', async () => {
    expect(escapeLikePattern('  User_Name%Test\\1@Clinic.COM ')).toBe(
      'user\\_name\\%test\\\\1@clinic.com'
    );

    for (const maliciousUsername of ['@', '.com', '%', '_', '%@gmail.com']) {
      await expect(
        authProvider.login({
          username: maliciousUsername,
          password: 'WilsonRave2026!',
        })
      ).rejects.toThrow('auth.invalid_credentials');
    }
  });

  it('rejects unsigned or tampered localStorage anthropometry_session (role escalation & tenant spoofing)', async () => {
    // 1. Direct unsigned injection of role: 'admin'
    localStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify({ id: 'super-admin', fullName: 'Fake Admin', role: 'admin' })
    );
    await expect(authProvider.checkAuth()).rejects.toBeUndefined();
    expect(await authProvider.getPermissions()).toBeNull();
    expect(localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();

    // 2. Tampering a valid signed specialist session to escalate role -> 'admin'
    await authProvider.login({
      username: 'wilravec18@gmail.com',
      password: 'WilsonRave2026!',
    });
    await expect(authProvider.checkAuth()).resolves.toBeUndefined();

    const validRaw = JSON.parse(localStorage.getItem(SESSION_STORAGE_KEY));
    localStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify({ ...validRaw, role: 'admin' })
    );

    await expect(authProvider.checkAuth()).rejects.toBeUndefined();
    expect(await authProvider.getPermissions()).toBeNull();
    expect(localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
  });

  it('prefers Authorization: Bearer <jwt> over x-hasura-admin-secret when JWT is present', async () => {
    process.env.REACT_APP_HASURA_ADMIN_SECRET = 'configured-secret';
    expect(getHasuraHeaders()).toEqual({
      'x-hasura-admin-secret': 'configured-secret',
    });

    await authProvider.login({
      username: 'wilravec18@gmail.com',
      password: 'WilsonRave2026!',
      jwt: 'eyJhbGciOiJIUzI1NiJ9.test.sig',
    });

    expect(getHasuraHeaders()).toEqual({
      Authorization: 'Bearer eyJhbGciOiJIUzI1NiJ9.test.sig',
    });
  });

  it('allows updating phone and address without currentPassword, and requires currentPassword only when changing password', async () => {
    const updatedContact = await authProvider.updateNutritionistProfile({
      id: 1,
      phone: '+57 311 999 8888',
      address: 'Nueva Sede Poblado',
    });
    expect(updatedContact.phone).toBe('+57 311 999 8888');
    expect(updatedContact.address).toBe('Nueva Sede Poblado');

    // Missing currentPassword when newPassword is provided must fail
    await expect(
      authProvider.updateNutritionistProfile({
        id: 1,
        newPassword: 'UpdatedPass2026!',
      })
    ).rejects.toThrow('profile.current_password_required');

    // Wrong currentPassword when newPassword is provided must fail
    await expect(
      authProvider.updateNutritionistProfile({
        id: 1,
        currentPassword: 'WrongCurrentPassword',
        newPassword: 'UpdatedPass2026!',
      })
    ).rejects.toThrow('profile.current_password_invalid');

    // Valid currentPassword hashes newPassword with PBKDF2
    await authProvider.updateNutritionistProfile({
      id: 1,
      currentPassword: 'WilsonRave2026!',
      newPassword: 'UpdatedPass2026!',
    });

    const mutationCall = global.fetch.mock.calls.find(([_, opts]) =>
      opts.body.includes('UpdateNutritionist') && opts.body.includes('pbkdf2$')
    );
    expect(mutationCall).toBeDefined();
    const sentVars = JSON.parse(mutationCall[1].body).variables;
    expect(sentVars.changes.password).toMatch(/^pbkdf2\$100000\$/);
    expect(await verifyPassword('UpdatedPass2026!', sentVars.changes.password)).toBe(true);
  });

  it('does not enumerate accounts or query Hasura in requestPasswordAssistance', async () => {
    global.fetch.mockClear();
    const res = await authProvider.requestPasswordAssistance('unknown@clinic.com');
    expect(global.fetch).not.toHaveBeenCalled();
    expect(res).not.toHaveProperty('recognized');
    expect(res).toEqual({
      status: 'manual_assistance_required',
      email: 'unknown@clinic.com',
    });
  });

  it('clears session on logout', async () => {
    process.env.REACT_APP_ADMIN_PASSWORD = 'ExplicitEnvAdminPass!2026';
    await authProvider.login({
      username: 'admin',
      password: 'ExplicitEnvAdminPass!2026',
    });
    await expect(authProvider.checkAuth()).resolves.toBeUndefined();

    await authProvider.logout();
    await expect(authProvider.checkAuth()).rejects.toBeUndefined();
    expect(localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
  });
});
