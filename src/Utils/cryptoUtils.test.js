import { describe, it, expect, vi } from 'vitest';
import {
  PBKDF2_ITERATIONS,
  generateSalt,
  hashPassword,
  verifyPassword,
  evaluatePasswordStrength,
  sha256Bytes,
} from './cryptoUtils';

const toHex = (bytes) =>
  Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');

describe('cryptoUtils', () => {
  it('generates a random 16-byte (32 hex char) salt via crypto.getRandomValues', () => {
    const salt1 = generateSalt();
    const salt2 = generateSalt();
    expect(salt1).toMatch(/^[0-9a-f]{32}$/);
    expect(salt2).toMatch(/^[0-9a-f]{32}$/);
    expect(salt1).not.toEqual(salt2);
  });

  it('hashes password in PBKDF2-HMAC-SHA256 format pbkdf2$<iter>$<saltHex>$<hashHex> with >= 100000 iterations', async () => {
    const password = 'TestPassword123!';
    const hashed = await hashPassword(password);
    expect(hashed.startsWith('pbkdf2$')).toBe(true);

    const parts = hashed.split('$');
    expect(parts).toHaveLength(4);
    expect(parts[0]).toBe('pbkdf2');
    expect(Number(parts[1])).toBeGreaterThanOrEqual(100000);
    expect(Number(parts[1])).toBe(PBKDF2_ITERATIONS);
    expect(parts[2]).toMatch(/^[0-9a-f]{32}$/);
    expect(parts[3]).toMatch(/^[0-9a-f]{64}$/);
  });

  it('verifies correct password and rejects wrong or malformed pbkdf2 hashes', async () => {
    const password = 'SecretPassword2026!';
    const hashed = await hashPassword(password);

    expect(await verifyPassword(password, hashed)).toBe(true);
    expect(await verifyPassword('WrongPassword', hashed)).toBe(false);
    expect(await verifyPassword(password, 'pbkdf2$invalid$bad$hash')).toBe(false);
    expect(await verifyPassword('', hashed)).toBe(false);
    expect(await verifyPassword(password, '')).toBe(false);
  });

  it('produces identical verifiable PBKDF2 hashes when crypto.subtle is unavailable (HTTP LAN <-> HTTPS parity)', async () => {
    const password = 'LanClinicPassword2026!';
    const httpsHash = await hashPassword(password);

    const originalSubtle = globalThis.crypto.subtle;
    vi.spyOn(globalThis.crypto, 'subtle', 'get').mockReturnValue(undefined);

    let httpHash;
    try {
      // HTTP fallback must verify hash created under Web Crypto (HTTPS)
      expect(await verifyPassword(password, httpsHash)).toBe(true);
      expect(await verifyPassword('IncorrectLanPass!', httpsHash)).toBe(false);

      // Hash created on HTTP (without crypto.subtle)
      httpHash = await hashPassword(password);
      expect(httpHash).toMatch(/^pbkdf2\$100000\$[0-9a-f]{32}\$[0-9a-f]{64}$/);
    } finally {
      vi.restoreAllMocks();
      expect(globalThis.crypto.subtle).toBe(originalSubtle);
    }

    // Web Crypto (HTTPS) must verify hash created on HTTP fallback
    expect(await verifyPassword(password, httpHash)).toBe(true);
    expect(await verifyPassword('IncorrectLanPass!', httpHash)).toBe(false);
  });

  it('verifies legacy sha256:<salt>:<hash>, legacy <salt>$<sha256hex>, and legacy plaintext passwords', async () => {
    const candidate = 'WilsonRave2026!';
    const salt = '0123456789abcdef0123456789abcdef';

    // Legacy sha256:<salt>:<hashHex>
    const legacyColonDigest = toHex(sha256Bytes(new TextEncoder().encode(`${salt}:${candidate}`)));
    const legacyColonRecord = `sha256:${salt}:${legacyColonDigest}`;
    expect(await verifyPassword(candidate, legacyColonRecord)).toBe(true);
    expect(await verifyPassword('WrongPass', legacyColonRecord)).toBe(false);

    // Legacy <salt>$<sha256hex>
    const legacyDollarDigest = toHex(sha256Bytes(new TextEncoder().encode(`${salt}${candidate}`)));
    const legacyDollarRecord = `${salt}$${legacyDollarDigest}`;
    expect(await verifyPassword(candidate, legacyDollarRecord)).toBe(true);
    expect(await verifyPassword('WrongPass', legacyDollarRecord)).toBe(false);

    // Legacy plaintext
    expect(await verifyPassword(candidate, candidate)).toBe(true);
    expect(await verifyPassword('WrongPlaintext', candidate)).toBe(false);
  });

  it('evaluates password strength accurately', () => {
    const weak = evaluatePasswordStrength('short');
    expect(weak.score).toBeLessThan(50);

    const medium = evaluatePasswordStrength('Password123');
    expect(medium.score).toBeGreaterThanOrEqual(40);

    const strong = evaluatePasswordStrength('Anthropometry2026!#$');
    expect(strong.score).toBeGreaterThanOrEqual(80);
    expect(strong.label).toBe('Excelente');
  });
});
