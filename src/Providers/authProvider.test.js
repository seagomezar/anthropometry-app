import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import authProvider, {
  escapeLikePattern,
  getHasuraHeaders,
  SESSION_STORAGE_KEY,
  OPEN_REGISTER_FLAG_KEY,
  startDemoSession,
  isDemoSession,
  exitDemoSession,
} from './authProvider';
import { hashPassword, verifyPassword } from '../Utils/cryptoUtils';

describe('authProvider RBAC, Session Integrity, Demo Mode, Auto-Registration, and Gateway JWT', () => {
  let originalFetch;
  const savedEnv = {};
  const envKeys = [
    'REACT_APP_ADMIN_EMAIL',
    'REACT_APP_ADMIN_PASSWORD',
    'REACT_APP_HASURA_ADMIN_SECRET',
    'REACT_APP_HASURA_API_KEY',
    'REACT_APP_HASURA_JWT',
    'VITE_HASURA_JWT',
    'REACT_APP_AUTH_GATEWAY_URL',
    'VITE_AUTH_GATEWAY_URL',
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

      if (query.includes('VerifyNutritionistCurrentCredential')) {
        const id = body?.variables?.id;
        if (id === 1) {
          return {
            ok: true,
            json: async () => ({
              data: {
                nutritionist_by_pk: {
                  id: 1,
                  password: wilsonHash,
                },
              },
            }),
          };
        }
        return { ok: true, json: async () => ({ data: { nutritionist_by_pk: null } }) };
      }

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
                  clinic_name: 'Atelier Central',
                  professional_license: 'TP-1001',
                  isak_certification: 'ISAK Nivel 2',
                  specialty_tagline: 'Nutrición Deportiva',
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

      if (query.includes('RegisterNutritionist')) {
        const obj = body?.variables?.object || {};
        return {
          ok: true,
          json: async () => ({
            data: {
              insert_nutritionist: {
                returning: [
                  {
                    id: 9,
                    firstname: obj.firstname,
                    lastname: obj.lastname,
                    email: obj.email,
                    phone: obj.phone || null,
                    address: obj.address || null,
                    clinic_name: obj.clinic_name || null,
                    professional_license: obj.professional_license || null,
                    isak_certification: obj.isak_certification || null,
                    specialty_tagline: obj.specialty_tagline || null,
                  },
                ],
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
    localStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify({ id: 'super-admin', fullName: 'Fake Admin', role: 'admin' })
    );
    await expect(authProvider.checkAuth()).rejects.toBeUndefined();
    expect(await authProvider.getPermissions()).toBeNull();
    expect(localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();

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

  it('never requests or returns password material in getNutritionistProfile (BUG-003)', async () => {
    global.fetch.mockClear();
    const profile = await authProvider.getNutritionistProfile(1);

    expect(profile).not.toBeNull();
    expect(profile.email).toBe('wilravec18@gmail.com');
    expect(profile).not.toHaveProperty('password');

    const detailsCall = global.fetch.mock.calls.find(([_, opts]) =>
      opts?.body?.includes('GetNutritionistDetails')
    );
    expect(detailsCall).toBeDefined();
    expect(detailsCall[1].body).not.toContain('password');
  });

  it('never attaches x-hasura-admin-secret or Bearer JWT in getHasuraHeaders while in Demo Mode (BUG-001)', () => {
    process.env.REACT_APP_HASURA_ADMIN_SECRET = 'live-secret-must-not-leak';
    localStorage.setItem('anthropometry_jwt', 'live-jwt-must-not-leak');

    startDemoSession();
    expect(getHasuraHeaders()).toEqual({});
    expect(getHasuraHeaders({ includeContentType: true })).toEqual({
      'Content-Type': 'application/json',
    });

    exitDemoSession();
  });

  it('allows updating phone, address, and letterhead without currentPassword, and requires currentPassword only when changing password', async () => {
    const updatedContact = await authProvider.updateNutritionistProfile({
      id: 1,
      phone: '+57 311 999 8888',
      address: 'Nueva Sede Poblado',
      clinic_name: 'Clínica Élite Medellín',
      professional_license: 'TP-99112',
    });
    expect(updatedContact.phone).toBe('+57 311 999 8888');
    expect(updatedContact.address).toBe('Nueva Sede Poblado');
    expect(updatedContact.clinic_name).toBe('Clínica Élite Medellín');
    expect(updatedContact.professional_license).toBe('TP-99112');

    await expect(
      authProvider.updateNutritionistProfile({
        id: 1,
        newPassword: 'UpdatedPass2026!',
      })
    ).rejects.toThrow('profile.current_password_required');

    await expect(
      authProvider.updateNutritionistProfile({
        id: 1,
        currentPassword: 'WrongCurrentPassword',
        newPassword: 'UpdatedPass2026!',
      })
    ).rejects.toThrow('profile.current_password_invalid');

    await authProvider.updateNutritionistProfile({
      id: 1,
      currentPassword: 'WilsonRave2026!',
      newPassword: 'UpdatedPass2026!',
    });

    const mutationCall = global.fetch.mock.calls.find(
      ([_, opts]) => opts.body.includes('UpdateNutritionist') && opts.body.includes('pbkdf2$')
    );
    expect(mutationCall).toBeDefined();
    const sentVars = JSON.parse(mutationCall[1].body).variables;
    expect(sentVars.changes.password).toMatch(/^pbkdf2\$100000\$/);
    expect(await verifyPassword('UpdatedPass2026!', sentVars.changes.password)).toBe(true);
  });

  it('supports startDemoSession, isDemoSession, local profile updates without network calls, and exitDemoSession', async () => {
    global.fetch.mockClear();
    expect(isDemoSession()).toBe(false);

    startDemoSession();
    expect(isDemoSession()).toBe(true);
    await expect(authProvider.checkAuth()).resolves.toBeUndefined();
    expect(await authProvider.getPermissions()).toEqual({
      role: 'nutritionist',
      nutritionistId: 1,
      mode: 'demo',
    });

    const demoProfile = await authProvider.getNutritionistProfile(1);
    expect(demoProfile.clinic_name).toContain('Atelier');
    expect(global.fetch).not.toHaveBeenCalled();

    const updatedDemo = await authProvider.updateNutritionistProfile({
      id: 1,
      clinic_name: 'Consultorio Demo Actualizado',
    });
    expect(updatedDemo.clinic_name).toBe('Consultorio Demo Actualizado');
    expect(global.fetch).not.toHaveBeenCalled();

    exitDemoSession({ openRegister: true });
    expect(isDemoSession()).toBe(false);
    expect(sessionStorage.getItem(OPEN_REGISTER_FLAG_KEY)).toBe('1');
    await expect(authProvider.checkAuth()).rejects.toBeUndefined();
  });

  it('registers new specialist directly against Hasura (with PBKDF2 hash & duplicate check) when REACT_APP_AUTH_GATEWAY_URL is unset', async () => {
    await expect(
      authProvider.registerNutritionist({
        firstname: 'Wilson',
        lastname: 'Dup',
        email: 'wilravec18@gmail.com',
        password: 'DuplicatePass2026!',
      })
    ).rejects.toThrow('auth.email_already_registered');

    const regRes = await authProvider.registerNutritionist({
      firstname: 'Santiago',
      lastname: 'Restrepo',
      email: 'Santiago.Restrepo@Clinica.co',
      phone: '+57 301 555 9999',
      clinic_name: 'Performance Lab Bogotá',
      isak_certification: 'ISAK Nivel 1',
      password: 'SantiagoStrong2026!',
    });

    expect(regRes.user.id).toBe(9);
    expect(regRes.user.email).toBe('santiago.restrepo@clinica.co');

    const insertCall = global.fetch.mock.calls.find(([_, opts]) =>
      opts.body.includes('RegisterNutritionist')
    );
    const insertedObj = JSON.parse(insertCall[1].body).variables.object;
    expect(insertedObj.password).toMatch(/^pbkdf2\$100000\$/);
    expect(insertedObj.address).toBe('');
    expect(await verifyPassword('SantiagoStrong2026!', insertedObj.password)).toBe(true);

    // Automatically signed into live session
    await expect(authProvider.checkAuth()).resolves.toBeUndefined();
    expect(await authProvider.getPermissions()).toEqual({
      role: 'nutritionist',
      nutritionistId: 9,
    });
  });

  it('operates 100% via JWT Auth Gateway when REACT_APP_AUTH_GATEWAY_URL is defined (zero Hasura Admin Secret needed)', async () => {
    process.env.REACT_APP_AUTH_GATEWAY_URL = 'https://auth-gateway.atelier.workers.dev';

    global.fetch = vi.fn(async (url, options) => {
      if (url.endsWith('/auth/register')) {
        const payload = JSON.parse(options.body);
        return {
          ok: true,
          status: 201,
          json: async () => ({
            token: 'eyJhbGciOiJIUzI1NiJ9.gateway_register.sig',
            user: {
              id: 42,
              firstname: payload.firstname,
              lastname: payload.lastname,
              fullName: `${payload.firstname} ${payload.lastname}`,
              email: payload.email,
              clinic_name: payload.clinic_name,
              role: 'nutritionist',
              nutritionistId: 42,
            },
          }),
        };
      }
      if (url.endsWith('/auth/profile') && options.method === 'GET') {
        expect(options.headers.Authorization).toBe(
          'Bearer eyJhbGciOiJIUzI1NiJ9.gateway_register.sig'
        );
        return {
          ok: true,
          status: 200,
          json: async () => ({
            profile: {
              id: 42,
              firstname: 'Laura',
              lastname: 'Vélez',
              email: 'laura@clinica.co',
              clinic_name: 'Clínica JWT',
            },
          }),
        };
      }
      if (url.endsWith('/auth/profile') && options.method === 'PUT') {
        const body = JSON.parse(options.body);
        return {
          ok: true,
          status: 200,
          json: async () => ({
            profile: {
              id: 42,
              firstname: 'Laura',
              lastname: 'Vélez',
              email: 'laura@clinica.co',
              clinic_name: body.clinic_name,
            },
          }),
        };
      }
      throw new Error(`Unexpected URL: ${url}`);
    });

    await authProvider.registerNutritionist({
      firstname: 'Laura',
      lastname: 'Vélez',
      email: 'laura@clinica.co',
      clinic_name: 'Clínica JWT',
      password: 'LauraGateway2026!',
    });

    expect(getHasuraHeaders()).toEqual({
      Authorization: 'Bearer eyJhbGciOiJIUzI1NiJ9.gateway_register.sig',
    });

    const profile = await authProvider.getNutritionistProfile(42);
    expect(profile.clinic_name).toBe('Clínica JWT');

    const updated = await authProvider.updateNutritionistProfile({
      id: 42,
      clinic_name: 'Clínica JWT v2',
    });
    expect(updated.clinic_name).toBe('Clínica JWT v2');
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

  it('does not guard process.env behind typeof process so Vite production defines work in browsers', async () => {
    const fs = await import('node:fs');
    const path = await import('node:path');
    const source = fs.readFileSync(path.resolve(__dirname, 'authProvider.js'), 'utf8');
    expect(source).not.toMatch(/typeof\s+process/);
  });
});
