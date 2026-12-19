import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import worker, {
  hashPassword as workerHashPassword,
  verifyPassword as workerVerifyPassword,
  signJwtHs256,
  verifyJwtHs256,
  resetRateLimiter,
} from './src/index.js';
import {
  hashPassword as clientHashPassword,
  verifyPassword as clientVerifyPassword,
} from '../../src/Utils/cryptoUtils.js';

const TEST_JWT_SECRET = 'atelier-super-secret-jwt-key-2026-hs256-test';
const TEST_HASURA_SECRET = 'hasura-server-only-secret';

describe('Cloudflare Worker Auth Micro-Gateway (workers/auth-gateway)', () => {
  let originalFetch;
  let dbNutritionists;
  let env;

  beforeEach(async () => {
    resetRateLimiter();
    originalFetch = global.fetch;

    const seededHash = await clientHashPassword('WilsonRave2026!');
    dbNutritionists = [
      {
        id: 1,
        firstname: 'Wilson',
        lastname: 'Rave',
        email: 'wilravec18@gmail.com',
        phone: '+57 300 111 2222',
        address: 'Consultorio 101',
        clinic_name: 'Centro Cineantropometría Medellín',
        professional_license: 'TP-10293',
        isak_certification: 'ISAK Nivel 2',
        specialty_tagline: 'Nutrición Deportiva',
        password: seededHash,
      },
    ];

    env = {
      HASURA_GRAPHQL_URL: 'https://nutrition-app.hasura.app/v1/graphql',
      HASURA_ADMIN_SECRET: TEST_HASURA_SECRET,
      JWT_SECRET: TEST_JWT_SECRET,
      ALLOWED_ORIGINS: 'https://anthropometry.sebastian-gomez.com,http://localhost:3000',
      ADMIN_EMAIL: 'admin@anthropometry.com',
      ADMIN_PASSWORD: 'SuperAdminWorker2026!',
    };

    global.fetch = vi.fn(async (_url, options) => {
      expect(options.headers['x-hasura-admin-secret']).toBe(TEST_HASURA_SECRET);
      const { query, variables } = JSON.parse(options.body);

      if (query.includes('CheckExistingNutritionist') || query.includes('FindNutritionistForLogin')) {
        const needle = String(variables.email || '').toLowerCase();
        const found = dbNutritionists.filter((n) => n.email.toLowerCase() === needle);
        return new Response(JSON.stringify({ data: { nutritionist: found } }), { status: 200 });
      }

      if (query.includes('RegisterNutritionist')) {
        const created = {
          id: dbNutritionists.length + 1,
          ...variables.object,
        };
        dbNutritionists.push(created);
        const { password: _pwd, ...publicCreated } = created;
        return new Response(
          JSON.stringify({ data: { insert_nutritionist_one: publicCreated } }),
          { status: 200 }
        );
      }

      if (query.includes('GetAuthenticatedProfile')) {
        const found = dbNutritionists.find((n) => n.id === Number(variables.id));
        if (!found) {
          return new Response(JSON.stringify({ data: { nutritionist_by_pk: null } }), {
            status: 200,
          });
        }
        const { password: _pwd, ...publicRecord } = found;
        return new Response(
          JSON.stringify({
            data: {
              nutritionist_by_pk: {
                ...publicRecord,
                users_aggregate: { aggregate: { count: 4 } },
              },
            },
          }),
          { status: 200 }
        );
      }

      if (query.includes('GetNutritionistForUpdate')) {
        const found = dbNutritionists.find((n) => n.id === Number(variables.id)) || null;
        return new Response(JSON.stringify({ data: { nutritionist_by_pk: found } }), {
          status: 200,
        });
      }

      if (query.includes('UpdateAuthenticatedProfile')) {
        const idx = dbNutritionists.findIndex((n) => n.id === Number(variables.id));
        dbNutritionists[idx] = { ...dbNutritionists[idx], ...variables.changes };
        const { password: _pwd, ...publicUpdated } = dbNutritionists[idx];
        return new Response(
          JSON.stringify({
            data: {
              update_nutritionist_by_pk: {
                ...publicUpdated,
                users_aggregate: { aggregate: { count: 4 } },
              },
            },
          }),
          { status: 200 }
        );
      }

      return new Response(JSON.stringify({ data: {} }), { status: 200 });
    });
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it('guarantees 100% PBKDF2-HMAC-SHA256 cross-compatibility with src/Utils/cryptoUtils.js (including pbkdf2_sha256$ alias)', async () => {
    const workerHash = await workerHashPassword('AtelierClave2026!');
    expect(workerHash).toMatch(/^pbkdf2\$100000\$[0-9a-f]{32}\$[0-9a-f]{64}$/);
    expect(await clientVerifyPassword('AtelierClave2026!', workerHash)).toBe(true);
    expect(await workerVerifyPassword('AtelierClave2026!', workerHash)).toBe(true);

    const clientHash = await clientHashPassword('ClienteClave2026!');
    expect(await workerVerifyPassword('ClienteClave2026!', clientHash)).toBe(true);

    const aliasedHash = clientHash.replace(/^pbkdf2\$/, 'pbkdf2_sha256$');
    expect(await workerVerifyPassword('ClienteClave2026!', aliasedHash)).toBe(true);
    expect(await workerVerifyPassword('WrongPass', aliasedHash)).toBe(false);
  });

  it('signs and verifies HS256 JWTs and rejects tampered or expired tokens', async () => {
    const token = await signJwtHs256(
      {
        sub: '7',
        'https://hasura.io/jwt/claims': {
          'x-hasura-default-role': 'nutritionist',
          'x-hasura-allowed-roles': ['nutritionist'],
          'x-hasura-nutritionist-id': '7',
        },
      },
      TEST_JWT_SECRET,
      3600
    );

    const verified = await verifyJwtHs256(token, TEST_JWT_SECRET);
    expect(verified.sub).toBe('7');
    expect(verified['https://hasura.io/jwt/claims']['x-hasura-nutritionist-id']).toBe('7');

    // Tampered payload
    const parts = token.split('.');
    const tampered = `${parts[0]}.${parts[1]}x.${parts[2]}`;
    expect(await verifyJwtHs256(tampered, TEST_JWT_SECRET)).toBeNull();

    // Expired token
    const expired = await signJwtHs256({ sub: '7' }, TEST_JWT_SECRET, -10);
    expect(await verifyJwtHs256(expired, TEST_JWT_SECRET)).toBeNull();
  });

  it('handles CORS preflight OPTIONS and registers a new specialist with 12h Hasura JWT claims', async () => {
    const preflight = await worker.fetch(
      new Request('https://auth.atelier.test/auth/register', {
        method: 'OPTIONS',
        headers: { Origin: 'https://anthropometry.sebastian-gomez.com' },
      }),
      env
    );
    expect(preflight.status).toBe(204);
    expect(preflight.headers.get('Access-Control-Allow-Origin')).toBe(
      'https://anthropometry.sebastian-gomez.com'
    );

    const regRes = await worker.fetch(
      new Request('https://auth.atelier.test/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: 'https://anthropometry.sebastian-gomez.com',
        },
        body: JSON.stringify({
          firstname: 'Valeria',
          lastname: 'Mendoza',
          email: 'Valeria.Mendoza@Clinica.com',
          phone: '+57 314 222 3344',
          clinic_name: 'Instituto Deportivo Andino',
          isak_certification: 'ISAK Nivel 2',
          professional_license: 'MN-99812',
          password: 'ValeriaStrong2026!',
        }),
      }),
      env
    );

    expect(regRes.status).toBe(201);
    const regBody = await regRes.json();
    expect(regBody.token).toBeTruthy();
    expect(regBody.user).toMatchObject({
      id: 2,
      firstname: 'Valeria',
      lastname: 'Mendoza',
      email: 'valeria.mendoza@clinica.com',
      address: '',
      clinic_name: 'Instituto Deportivo Andino',
      isak_certification: 'ISAK Nivel 2',
      professional_license: 'MN-99812',
      role: 'nutritionist',
      nutritionistId: 2,
    });
    expect(regBody.user).not.toHaveProperty('password');
    // BUG-005: Postgres NOT NULL safety when address is omitted during registration
    expect(dbNutritionists[1].address).toBe('');

    const decoded = await verifyJwtHs256(regBody.token, TEST_JWT_SECRET);
    expect(decoded['https://hasura.io/jwt/claims']).toEqual({
      'x-hasura-default-role': 'nutritionist',
      'x-hasura-allowed-roles': ['nutritionist'],
      'x-hasura-nutritionist-id': '2',
    });
    expect(decoded.exp - decoded.iat).toBe(12 * 3600);

    // Duplicate registration returns 409
    const dupRes = await worker.fetch(
      new Request('https://auth.atelier.test/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstname: 'Valeria',
          lastname: 'Mendoza',
          email: 'valeria.mendoza@clinica.com',
          password: 'ValeriaStrong2026!',
        }),
      }),
      env
    );
    expect(dupRes.status).toBe(409);
    expect((await dupRes.json()).error).toBe('auth.email_already_registered');
  });

  it('authenticates existing specialists and Super Admin via /auth/login without leaking password hashes', async () => {
    const loginRes = await worker.fetch(
      new Request('https://auth.atelier.test/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: 'WILRAVEC18@GMAIL.COM',
          password: 'WilsonRave2026!',
        }),
      }),
      env
    );
    expect(loginRes.status).toBe(200);
    const loginData = await loginRes.json();
    expect(loginData.user.nutritionistId).toBe(1);
    expect(loginData.user).not.toHaveProperty('password');

    // Wrong password -> 401
    const badRes = await worker.fetch(
      new Request('https://auth.atelier.test/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: 'wilravec18@gmail.com',
          password: 'WrongPassword!',
        }),
      }),
      env
    );
    expect(badRes.status).toBe(401);

    // Super Admin login
    const adminRes = await worker.fetch(
      new Request('https://auth.atelier.test/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: 'admin@anthropometry.com',
          password: 'SuperAdminWorker2026!',
        }),
      }),
      env
    );
    expect(adminRes.status).toBe(200);
    const adminData = await adminRes.json();
    expect(adminData.user.role).toBe('admin');
    const adminClaims = (await verifyJwtHs256(adminData.token, TEST_JWT_SECRET))[
      'https://hasura.io/jwt/claims'
    ];
    expect(adminClaims['x-hasura-default-role']).toBe('admin');
  });

  it('reads and updates specialist profile & password via GET/PUT /auth/profile using Bearer JWT', async () => {
    const loginRes = await worker.fetch(
      new Request('https://auth.atelier.test/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'wilravec18@gmail.com',
          password: 'WilsonRave2026!',
        }),
      }),
      env
    );
    const { token } = await loginRes.json();

    const getRes = await worker.fetch(
      new Request('https://auth.atelier.test/auth/profile', {
        method: 'GET',
        headers: { Authorization: `Bearer ${token}` },
      }),
      env
    );
    expect(getRes.status).toBe(200);
    const { profile } = await getRes.json();
    expect(profile.clinic_name).toBe('Centro Cineantropometría Medellín');
    expect(profile).not.toHaveProperty('password');

    // Update letterhead + password with valid currentPassword
    const putRes = await worker.fetch(
      new Request('https://auth.atelier.test/auth/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          clinic_name: 'Laboratorio Olímpico Antioquia',
          professional_license: 'TP-88776',
          currentPassword: 'WilsonRave2026!',
          newPassword: 'UpdatedWilson2026!',
        }),
      }),
      env
    );
    expect(putRes.status).toBe(200);
    const updatedBody = await putRes.json();
    expect(updatedBody.profile.clinic_name).toBe('Laboratorio Olímpico Antioquia');
    expect(updatedBody.profile.professional_license).toBe('TP-88776');
    expect(await clientVerifyPassword('UpdatedWilson2026!', dbNutritionists[0].password)).toBe(true);
  });

  it('enforces per-IP rate limiting (429 Too Many Requests)', async () => {
    const strictEnv = { ...env, RATE_LIMIT_MAX: '2' };
    const makeReq = () =>
      worker.fetch(
        new Request('https://auth.atelier.test/auth/login', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'CF-Connecting-IP': '203.0.113.42',
          },
          body: JSON.stringify({ email: 'nobody@test.com', password: ' Wrong' }),
        }),
        strictEnv
      );

    expect((await makeReq()).status).toBe(401);
    expect((await makeReq()).status).toBe(401);
    const limited = await makeReq();
    expect(limited.status).toBe(429);
    expect(limited.headers.get('Retry-After')).toBeTruthy();
  });
});
