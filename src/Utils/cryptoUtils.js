/**
 * Cryptographic utilities using Web Crypto PBKDF2-HMAC-SHA256 with a standards-compliant
 * pure-JS RFC 8018 / RFC 6234 fallback strictly for non-HTTPS LAN contexts where
 * `crypto.subtle` is unavailable, ensuring identical hashes across HTTP and HTTPS.
 */

export const PBKDF2_ITERATIONS = 100000;
const SALT_BYTE_LENGTH = 16;
const KEY_BYTE_LENGTH = 32;

const SHA256_H_INIT = new Int32Array([
  0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
  0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
]);

const SHA256_K = new Int32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

const bytesToHex = (bytes) => {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let hex = '';
  for (let i = 0; i < arr.length; i++) {
    hex += arr[i].toString(16).padStart(2, '0');
  }
  return hex;
};

const hexToBytes = (hex) => {
  if (typeof hex !== 'string' || hex.length === 0 || hex.length % 2 !== 0 || !/^[0-9a-fA-F]+$/.test(hex)) {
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

const getRandomBytes = (length) => {
  const cryptoObj =
    (typeof globalThis !== 'undefined' && globalThis.crypto) ||
    (typeof window !== 'undefined' && window.crypto);

  if (!cryptoObj || typeof cryptoObj.getRandomValues !== 'function') {
    throw new Error('Cryptographically secure random generator (crypto.getRandomValues) is unavailable.');
  }

  const bytes = new Uint8Array(length);
  cryptoObj.getRandomValues(bytes);
  return bytes;
};

/**
 * Compresses a single 16-word (64-byte) big-endian block into `state` (Int32Array(8)).
 */
const sha256CompressWords = (state, blockWords, schedule) => {
  for (let i = 0; i < 16; i++) {
    schedule[i] = blockWords[i];
  }
  for (let i = 16; i < 64; i++) {
    const w15 = schedule[i - 15];
    const w2 = schedule[i - 2];
    const s0 = ((w15 >>> 7) | (w15 << 25)) ^ ((w15 >>> 18) | (w15 << 14)) ^ (w15 >>> 3);
    const s1 = ((w2 >>> 17) | (w2 << 15)) ^ ((w2 >>> 19) | (w2 << 13)) ^ (w2 >>> 10);
    schedule[i] = (schedule[i - 16] + s0 + schedule[i - 7] + s1) | 0;
  }

  let a = state[0];
  let b = state[1];
  let c = state[2];
  let d = state[3];
  let e = state[4];
  let f = state[5];
  let g = state[6];
  let h = state[7];

  for (let i = 0; i < 64; i++) {
    const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
    const ch = (e & f) ^ (~e & g);
    const temp1 = (h + S1 + ch + SHA256_K[i] + schedule[i]) | 0;
    const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
    const maj = (a & b) ^ (a & c) ^ (b & c);
    const temp2 = (S0 + maj) | 0;

    h = g;
    g = f;
    f = e;
    e = (d + temp1) | 0;
    d = c;
    c = b;
    b = a;
    a = (temp1 + temp2) | 0;
  }

  state[0] = (state[0] + a) | 0;
  state[1] = (state[1] + b) | 0;
  state[2] = (state[2] + c) | 0;
  state[3] = (state[3] + d) | 0;
  state[4] = (state[4] + e) | 0;
  state[5] = (state[5] + f) | 0;
  state[6] = (state[6] + g) | 0;
  state[7] = (state[7] + h) | 0;
};

/**
 * Pure-JS RFC 6234 SHA-256 over arbitrary Uint8Array.
 */
export const sha256Bytes = (data) => {
  const len = data.length;
  const totalLen = (((len + 9 + 63) >> 6) << 6);
  const padded = new Uint8Array(totalLen);
  padded.set(data);
  padded[len] = 0x80;

  const view = new DataView(padded.buffer);
  const bitLenHi = Math.floor((len * 8) / 0x100000000);
  const bitLenLo = (len * 8) >>> 0;
  view.setUint32(totalLen - 8, bitLenHi, false);
  view.setUint32(totalLen - 4, bitLenLo, false);

  const state = new Int32Array(SHA256_H_INIT);
  const blockWords = new Int32Array(16);
  const schedule = new Int32Array(64);

  for (let offset = 0; offset < totalLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      blockWords[i] = view.getInt32(offset + i * 4, false);
    }
    sha256CompressWords(state, blockWords, schedule);
  }

  const out = new Uint8Array(32);
  const outView = new DataView(out.buffer);
  for (let i = 0; i < 8; i++) {
    outView.setInt32(i * 4, state[i], false);
  }
  return out;
};

/**
 * Pure-JS RFC 2104 HMAC-SHA256 returning Uint8Array(32).
 */
export const hmacSha256Bytes = (keyBytes, messageBytes) => {
  const normalizedKey = keyBytes.length > 64 ? sha256Bytes(keyBytes) : keyBytes;
  const ipad = new Uint8Array(64);
  const opad = new Uint8Array(64);
  for (let i = 0; i < 64; i++) {
    const k = i < normalizedKey.length ? normalizedKey[i] : 0;
    ipad[i] = k ^ 0x36;
    opad[i] = k ^ 0x5c;
  }

  const innerInput = new Uint8Array(64 + messageBytes.length);
  innerInput.set(ipad, 0);
  innerInput.set(messageBytes, 64);
  const innerHash = sha256Bytes(innerInput);

  const outerInput = new Uint8Array(64 + 32);
  outerInput.set(opad, 0);
  outerInput.set(innerHash, 64);
  return sha256Bytes(outerInput);
};

/**
 * Synchronous HMAC-SHA256 hex helper (used for session integrity digests).
 */
export const computeHmacSha256Hex = (keyString, messageString) => {
  const encoder = new TextEncoder();
  return bytesToHex(hmacSha256Bytes(encoder.encode(String(keyString)), encoder.encode(String(messageString))));
};

/**
 * Pure-JS RFC 8018 PBKDF2-HMAC-SHA256 producing identical output to Web Crypto `deriveBits`.
 * Uses precomputed HMAC ipad/opad SHA-256 midstates for fast, allocation-free iteration.
 */
export const pbkdf2HmacSha256PureJs = (passwordBytes, saltBytes, iterations, dkLen = KEY_BYTE_LENGTH) => {
  const normalizedKey = passwordBytes.length > 64 ? sha256Bytes(passwordBytes) : passwordBytes;
  const ipadBytes = new Uint8Array(64);
  const opadBytes = new Uint8Array(64);
  for (let i = 0; i < 64; i++) {
    const k = i < normalizedKey.length ? normalizedKey[i] : 0;
    ipadBytes[i] = k ^ 0x36;
    opadBytes[i] = k ^ 0x5c;
  }

  const schedule = new Int32Array(64);
  const padWords = new Int32Array(16);
  const ipadView = new DataView(ipadBytes.buffer);
  const opadView = new DataView(opadBytes.buffer);

  const ipadMidstate = new Int32Array(SHA256_H_INIT);
  for (let i = 0; i < 16; i++) padWords[i] = ipadView.getInt32(i * 4, false);
  sha256CompressWords(ipadMidstate, padWords, schedule);

  const opadMidstate = new Int32Array(SHA256_H_INIT);
  for (let i = 0; i < 16; i++) padWords[i] = opadView.getInt32(i * 4, false);
  sha256CompressWords(opadMidstate, padWords, schedule);

  const blocks = Math.ceil(dkLen / 32);
  const derived = new Uint8Array(blocks * 32);
  const saltWithIndex = new Uint8Array(saltBytes.length + 4);
  saltWithIndex.set(saltBytes, 0);
  const saltIndexView = new DataView(saltWithIndex.buffer);

  const state = new Int32Array(8);
  const workBlock = new Int32Array(16);
  const uWords = new Int32Array(8);
  const tWords = new Int32Array(8);

  for (let blockIdx = 1; blockIdx <= blocks; blockIdx++) {
    saltIndexView.setUint32(saltBytes.length, blockIdx, false);
    const u1 = hmacSha256Bytes(passwordBytes, saltWithIndex);
    const u1View = new DataView(u1.buffer);
    for (let j = 0; j < 8; j++) {
      uWords[j] = u1View.getInt32(j * 4, false);
      tWords[j] = uWords[j];
    }

    for (let iter = 2; iter <= iterations; iter++) {
      // Inner hash: SHA-256(ipad || U_{iter-1}), total length 96 bytes = 768 bits
      state.set(ipadMidstate);
      for (let j = 0; j < 8; j++) workBlock[j] = uWords[j];
      workBlock[8] = 0x80000000 | 0;
      workBlock[9] = 0;
      workBlock[10] = 0;
      workBlock[11] = 0;
      workBlock[12] = 0;
      workBlock[13] = 0;
      workBlock[14] = 0;
      workBlock[15] = 768;
      sha256CompressWords(state, workBlock, schedule);

      // Outer hash: SHA-256(opad || innerDigest), total length 96 bytes = 768 bits
      for (let j = 0; j < 8; j++) workBlock[j] = state[j];
      state.set(opadMidstate);
      // workBlock[8..15] are already [0x80000000, 0, ..., 768]
      sha256CompressWords(state, workBlock, schedule);

      for (let j = 0; j < 8; j++) {
        uWords[j] = state[j];
        tWords[j] ^= state[j];
      }
    }

    const blockOut = new DataView(derived.buffer, (blockIdx - 1) * 32, 32);
    for (let j = 0; j < 8; j++) {
      blockOut.setInt32(j * 4, tWords[j], false);
    }
  }

  return derived.subarray(0, dkLen);
};

const getSubtleCrypto = () => {
  const cryptoObj =
    (typeof globalThis !== 'undefined' && globalThis.crypto) ||
    (typeof window !== 'undefined' && window.crypto);
  return cryptoObj && cryptoObj.subtle ? cryptoObj.subtle : null;
};

const sha256HexFromBytes = async (bytes) => {
  const subtle = getSubtleCrypto();
  if (subtle) {
    const buf = await subtle.digest('SHA-256', bytes);
    return bytesToHex(new Uint8Array(buf));
  }
  return bytesToHex(sha256Bytes(bytes));
};

const sha256Hex = async (text) => {
  const encoder = new TextEncoder();
  return sha256HexFromBytes(encoder.encode(text));
};

const derivePbkdf2Hex = async (password, saltBytes, iterations = PBKDF2_ITERATIONS, byteLength = KEY_BYTE_LENGTH) => {
  const encoder = new TextEncoder();
  const passwordBytes = encoder.encode(password);
  const subtle = getSubtleCrypto();

  if (subtle) {
    const keyMaterial = await subtle.importKey(
      'raw',
      passwordBytes,
      { name: 'PBKDF2' },
      false,
      ['deriveBits']
    );
    const derivedBits = await subtle.deriveBits(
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
  }

  // Non-HTTPS LAN fallback: identical RFC 8018 PBKDF2-HMAC-SHA256 derivation
  return bytesToHex(pbkdf2HmacSha256PureJs(passwordBytes, saltBytes, iterations, byteLength));
};

/**
 * Generates a cryptographically random 16-byte salt encoded as 32 lowercase hex characters.
 * @returns {string}
 */
export const generateSalt = () => {
  return bytesToHex(getRandomBytes(SALT_BYTE_LENGTH));
};

/**
 * Hashes a password using PBKDF2-HMAC-SHA256 (`pbkdf2$<iter>$<saltHex>$<hashHex>`).
 * @param {string} password
 * @returns {Promise<string>}
 */
export const hashPassword = async (password) => {
  if (typeof password !== 'string' || password.length === 0) {
    throw new Error('Password must be a non-empty string.');
  }

  const saltBytes = getRandomBytes(SALT_BYTE_LENGTH);
  const saltHex = bytesToHex(saltBytes);
  const hashHex = await derivePbkdf2Hex(password, saltBytes, PBKDF2_ITERATIONS, KEY_BYTE_LENGTH);

  return `pbkdf2$${PBKDF2_ITERATIONS}$${saltHex}$${hashHex}`;
};

/**
 * Verifies a plaintext candidate password against a stored password record.
 * Supports:
 * 1. Current `pbkdf2$<iter>$<saltHex>$<hashHex>` format
 * 2. Legacy `sha256:<salt>:<hashHex>` format
 * 3. Legacy `<salt>$<sha256hex>` format
 * 4. Legacy plaintext records during migration
 *
 * @param {string} password
 * @param {string} storedHash
 * @returns {Promise<boolean>}
 */
export const verifyPassword = async (password, storedHash) => {
  if (!password || !storedHash || typeof password !== 'string' || typeof storedHash !== 'string') {
    return false;
  }

  const trimmedStored = storedHash.trim();
  if (!trimmedStored) return false;

  // 1. Current PBKDF2-HMAC-SHA256 format: pbkdf2$<iter>$<saltHex>$<hashHex>
  if (trimmedStored.startsWith('pbkdf2$')) {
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

    const derivedHex = await derivePbkdf2Hex(password, saltBytes, iterations, expectedHex.length / 2);
    if (constantTimeEqual(derivedHex, expectedHex)) {
      return true;
    }
    const trimmedCandidate = password.trim();
    if (trimmedCandidate !== password && trimmedCandidate.length > 0) {
      const trimmedDerivedHex = await derivePbkdf2Hex(
        trimmedCandidate,
        saltBytes,
        iterations,
        expectedHex.length / 2
      );
      return constantTimeEqual(trimmedDerivedHex, expectedHex);
    }
    return false;
  }

  // 2. Legacy `sha256:<salt>:<hashHex>` format
  if (trimmedStored.startsWith('sha256:')) {
    const parts = trimmedStored.split(':');
    if (parts.length !== 3 || !parts[1] || !/^[0-9a-fA-F]{64}$/.test(parts[2])) {
      return false;
    }
    const salt = parts[1];
    const expectedLower = parts[2].toLowerCase();
    const trimmedCandidate = password.trim();
    const computed = await sha256Hex(`${salt}:${trimmedCandidate}`);
    return constantTimeEqual(computed, expectedLower);
  }

  // 3. Legacy `<salt>$<sha256hex>` format
  if (/^[^$]+\$[0-9a-fA-F]{64}$/.test(trimmedStored)) {
    const [salt, expectedHex] = trimmedStored.split('$');
    const expectedLower = expectedHex.toLowerCase();
    const trimmedCandidate = password.trim();

    const concatHash = await sha256Hex(`${salt}${trimmedCandidate}`);
    if (constantTimeEqual(concatHash, expectedLower)) return true;

    const colonHash = await sha256Hex(`${salt}:${trimmedCandidate}`);
    if (constantTimeEqual(colonHash, expectedLower)) return true;

    const saltBytes = hexToBytes(salt);
    if (saltBytes) {
      const pwdBytes = new TextEncoder().encode(trimmedCandidate);
      const combined = new Uint8Array(saltBytes.length + pwdBytes.length);
      combined.set(saltBytes, 0);
      combined.set(pwdBytes, saltBytes.length);
      const rawSaltHash = await sha256HexFromBytes(combined);
      if (constantTimeEqual(rawSaltHash, expectedLower)) return true;
    }
    return false;
  }

  // 4. Legacy plaintext fallback during migration
  return constantTimeEqual(password.trim(), trimmedStored);
};

/**
 * Evaluates password strength on a 0 - 100 scale.
 * @param {string} password
 * @returns {{ score: number, label: string, color: string, feedback: string[] }}
 */
export const evaluatePasswordStrength = (password = '') => {
  const pwd = password.trim();
  const feedback = [];
  let score = 0;

  if (pwd.length === 0) {
    return { score: 0, label: 'Vacía', color: '#9e9e9e', feedback: ['Ingrese una contraseña.'] };
  }

  if (pwd.length >= 8) score += 30;
  else feedback.push('Debe contener al menos 8 caracteres.');

  if (pwd.length >= 12) score += 15;

  if (/[a-z]/.test(pwd) && /[A-Z]/.test(pwd)) {
    score += 25;
  } else {
    feedback.push('Incluya letras mayúsculas y minúsculas.');
  }

  if (/[0-9]/.test(pwd)) {
    score += 15;
  } else {
    feedback.push('Incluya al menos un número (0-9).');
  }

  if (/[^a-zA-Z0-9]/.test(pwd)) {
    score += 15;
  } else {
    feedback.push('Incluya al menos un símbolo especial (!@#$%...).');
  }

  score = Math.min(score, 100);

  let label = 'Débil';
  let color = '#d32f2f';

  if (score >= 80) {
    label = 'Excelente';
    color = '#2e7d32';
  } else if (score >= 60) {
    label = 'Fuerte';
    color = '#1b5e20';
  } else if (score >= 40) {
    label = 'Aceptable';
    color = '#ed6c02';
  }

  return { score, label, color, feedback };
};
