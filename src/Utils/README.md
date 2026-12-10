# Utils

## Overview
Browser-compatible cryptographic and credential validation utilities (`cryptoUtils.js`) providing Web Crypto PBKDF2-HMAC-SHA256 password hashing (with an identical RFC 8018 / RFC 6234 pure-JS fallback for non-HTTPS LAN origins), synchronous HMAC-SHA256 digests for session integrity, constant-time backward-compatible password verification across PBKDF2 and legacy formats, and Spanish-localized password strength scoring.

## Interface
- `[cryptoUtils.js:PBKDF2_ITERATIONS]`: Exported numeric constant `100000` specifying the default PBKDF2-HMAC-SHA256 iteration count.
- `[cryptoUtils.js:constantTimeEqual]`: `(a, b) => boolean` constant-time string equality comparison returning `false` for non-strings or unequal lengths.
- `[cryptoUtils.js:sha256Bytes]`: `(data: Uint8Array) => Uint8Array` pure-JS RFC 6234 SHA-256 digest returning 32 bytes.
- `[cryptoUtils.js:hmacSha256Bytes]`: `(keyBytes: Uint8Array, messageBytes: Uint8Array) => Uint8Array` pure-JS RFC 2104 HMAC-SHA256 returning 32 bytes.
- `[cryptoUtils.js:computeHmacSha256Hex]`: `(keyString, messageString) => string` synchronous UTF-8 HMAC-SHA256 helper returning a 64-character lowercase hex digest.
- `[cryptoUtils.js:pbkdf2HmacSha256PureJs]`: `(passwordBytes, saltBytes, iterations, dkLen = 32) => Uint8Array` pure-JS RFC 8018 PBKDF2-HMAC-SHA256 key derivation matching Web Crypto `subtle.deriveBits`.
- `[cryptoUtils.js:generateSalt]`: `() => string` generating a 16-byte cryptographically random salt via `crypto.getRandomValues` encoded as 32 lowercase hex characters.
- `[cryptoUtils.js:hashPassword]`: `async (password) => Promise<string>` computing a PBKDF2-HMAC-SHA256 password hash formatted as `pbkdf2$100000$<saltHex>$<hashHex>`.
- `[cryptoUtils.js:verifyPassword]`: `async (password, storedHash) => Promise<boolean>` verifying a candidate password against `pbkdf2$<iter>$<saltHex>$<hashHex>`, legacy `sha256:<salt>:<hashHex>`, legacy `<salt>$<sha256hex>`, or legacy plaintext records.
- `[cryptoUtils.js:evaluatePasswordStrength]`: `(password = '') => { score: number, label: string, color: string, feedback: string[] }` scoring password strength on a `0`–`100` scale with Spanish UI labels and actionable feedback.

## Invariants
- `[cryptoUtils.js:generateSalt]` / `[cryptoUtils.js:hashPassword]`: Require `crypto.getRandomValues` (`globalThis.crypto` or `window.crypto`), throwing an `Error` if CSPRNG is unavailable (`Math.random()` is never used); `hashPassword` throws `Error('Password must be a non-empty string.')` when `password` is not a non-empty string.
- `[cryptoUtils.js:hashPassword]` / `[cryptoUtils.js:pbkdf2HmacSha256PureJs]`: Uses Web Crypto `crypto.subtle` (`PBKDF2` / `SHA-256`, `100000` iterations, 16-byte salt, 32-byte key) when available and falls back to `pbkdf2HmacSha256PureJs` when `crypto.subtle` is absent, producing bit-identical `pbkdf2$100000$<saltHex>$<hashHex>` digests across HTTP and HTTPS.
- `[cryptoUtils.js:verifyPassword]`: Returns `false` if either argument is falsy or non-string; validates PBKDF2 iteration bounds (`1..10_000_000`), valid hex salt, and even-length `>= 32`-char hex digest on `pbkdf2$...` records (retrying trimmed candidate when untrimmed mismatches), and uses `constantTimeEqual` across all PBKDF2, `sha256:<salt>:<hash>`, `<salt>$<sha256hex>`, and legacy plaintext comparisons.
- `[cryptoUtils.js:evaluatePasswordStrength]`: Trims input and returns `{ score: 0, label: 'Vacía', color: '#9e9e9e', feedback: ['Ingrese una contraseña.'] }` when empty; otherwise accumulates points (`>=8` chars `+30`, `>=12` chars `+15`, mixed case `+25`, digit `+15`, non-alphanumeric symbol `+15`) capped at `100` with thresholds `>=80` `'Excelente'`, `>=60` `'Fuerte'`, `>=40` `'Aceptable'`, and `<40` `'Débil'`.

## Side Effects
- `[cryptoUtils.js:generateSalt]` / `[cryptoUtils.js:hashPassword]`: Reads entropy from Web Crypto `crypto.getRandomValues` (and `crypto.subtle` when available); performs no storage, DOM, or network I/O.

## Verification
- Run: `npm run lint && npm test`
