import { Buffer } from 'buffer';

/**
 * Ensures `globalThis.Buffer` is available in Vite browser builds before
 * `@react-pdf/renderer` processes embedded raster images or font streams (BUG-023 / MED-13).
 */
export function ensureBufferPolyfill() {
  if (typeof globalThis !== 'undefined' && typeof globalThis.Buffer === 'undefined') {
    globalThis.Buffer = Buffer;
  }
}

ensureBufferPolyfill();
