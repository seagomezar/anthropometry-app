/**
 * Runtime detection of WebGPU, shader-f16, device memory, Web Speech API,
 * microphone capture, speech synthesis, and existing Gemma 4 cache status.
 */

export const DEFAULT_GEMMA4_MODEL_ID =
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_GEMMA4_MODEL_ID) ||
  'onnx-community/gemma-4-E2B-it-ONNX';

export const GEMMA_CACHE_NAME = 'transformers-cache';

const MIN_BUFFER_BYTES_FOR_E2B = 256 * 1024 * 1024; // 256 MB single-buffer minimum
const MIN_DEVICE_MEMORY_GB = 4;

export function getSpeechRecognitionCtor() {
  if (typeof window === 'undefined') return null;
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

export async function isGemmaModelCached(modelId = DEFAULT_GEMMA4_MODEL_ID) {
  if (typeof window === 'undefined' || !('caches' in window)) {
    return false;
  }
  try {
    const cache = await window.caches.open(GEMMA_CACHE_NAME);
    const keys = await cache.keys();
    const token = modelId.toLowerCase();
    return keys.some((req) => req.url.toLowerCase().includes(token) && req.url.endsWith('.onnx'));
  } catch {
    return false;
  }
}

export async function clearGemmaModelCache() {
  if (typeof window === 'undefined' || !('caches' in window)) {
    return false;
  }
  try {
    return await window.caches.delete(GEMMA_CACHE_NAME);
  } catch {
    return false;
  }
}

/**
 * Probes browser hardware capabilities and recommends the safest engine:
 * - 'gemma4': WebGPU adapter present + adequate buffer/memory headroom + microphone + Worker
 * - 'webspeech': Automatic fallback on mobile/tablet/Safari/low-VRAM devices
 * - 'unsupported': Neither WebGPU audio nor Web Speech API available
 */
export async function detectVoiceCapabilities(modelId = DEFAULT_GEMMA4_MODEL_ID) {
  const hasWindow = typeof window !== 'undefined';
  const hasNavigator = typeof navigator !== 'undefined';

  const hasWebSpeech = Boolean(getSpeechRecognitionCtor());
  const hasMediaDevices = Boolean(
    hasNavigator && navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === 'function'
  );
  const hasWorker = typeof Worker !== 'undefined';
  const hasSpeechSynthesis = Boolean(hasWindow && 'speechSynthesis' in window);
  const deviceMemoryGB =
    hasNavigator && typeof navigator.deviceMemory === 'number' ? navigator.deviceMemory : null;

  let hasWebGPU = false;
  let hasShaderF16 = false;
  let maxBufferSize = 0;
  let webgpuReason = null;

  if (hasNavigator && navigator.gpu && typeof navigator.gpu.requestAdapter === 'function') {
    try {
      const adapter = await navigator.gpu.requestAdapter();
      if (adapter) {
        hasWebGPU = true;
        hasShaderF16 = Boolean(adapter.features && adapter.features.has('shader-f16'));
        maxBufferSize = Number(adapter.limits?.maxBufferSize || 0);
      } else {
        webgpuReason = 'no_adapter';
      }
    } catch {
      webgpuReason = 'adapter_error';
    }
  } else {
    webgpuReason = 'no_webgpu';
  }

  const hasEnoughMemory = deviceMemoryGB === null || deviceMemoryGB >= MIN_DEVICE_MEMORY_GB;
  const hasEnoughBuffer = maxBufferSize === 0 || maxBufferSize >= MIN_BUFFER_BYTES_FOR_E2B;
  const canUseGemma4 = hasWebGPU && hasMediaDevices && hasWorker && hasEnoughMemory && hasEnoughBuffer;

  if (!canUseGemma4 && hasWebGPU && (!hasEnoughMemory || !hasEnoughBuffer)) {
    webgpuReason = 'low_memory';
  }

  const recommendedDtype = hasShaderF16 ? 'q4f16' : 'q4';
  const modelCached = canUseGemma4 ? await isGemmaModelCached(modelId) : false;

  let recommendedEngine = 'unsupported';
  if (canUseGemma4) {
    recommendedEngine = 'gemma4';
  } else if (hasWebSpeech) {
    recommendedEngine = 'webspeech';
  }

  return {
    hasWebGPU,
    hasShaderF16,
    maxBufferSize,
    deviceMemoryGB,
    canUseGemma4,
    webgpuReason,
    recommendedDtype,
    modelCached,
    hasWebSpeech,
    hasMediaDevices,
    hasSpeechSynthesis,
    recommendedEngine,
  };
}
