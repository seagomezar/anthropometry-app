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

let cachedAdapterProbePromise = null;

/**
 * Lightweight synchronous check used on mount so idle pages never trigger
 * WebGPU adapter console warnings ("No available adapters.") before the user
 * actually interacts with voice dictation or voice settings.
 */
export function getInitialVoiceEngineGuess() {
  const hasNavigator = typeof navigator !== 'undefined';
  const hasWebSpeech = Boolean(getSpeechRecognitionCtor());
  const hasMediaDevices = Boolean(
    hasNavigator && navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === 'function'
  );
  const hasWorker = typeof Worker !== 'undefined';
  const deviceMemoryGB =
    hasNavigator && typeof navigator.deviceMemory === 'number' ? navigator.deviceMemory : null;
  const hasEnoughMemory = deviceMemoryGB === null || deviceMemoryGB >= MIN_DEVICE_MEMORY_GB;
  const hasWebGPUApi = Boolean(
    hasNavigator && navigator.gpu && typeof navigator.gpu.requestAdapter === 'function'
  );

  if (hasWebGPUApi && hasMediaDevices && hasWorker && hasEnoughMemory) {
    return 'gemma4';
  }
  if (hasWebSpeech) {
    return 'webspeech';
  }
  return 'unsupported';
}

function probeWebGPUAdapterOnce() {
  if (cachedAdapterProbePromise) {
    return cachedAdapterProbePromise;
  }
  cachedAdapterProbePromise = navigator.gpu
    .requestAdapter()
    .then((adapter) => {
      if (!adapter) {
        return { hasWebGPU: false, hasShaderF16: false, maxBufferSize: 0, webgpuReason: 'no_adapter' };
      }
      return {
        hasWebGPU: true,
        hasShaderF16: Boolean(adapter.features && adapter.features.has('shader-f16')),
        maxBufferSize: Number(adapter.limits?.maxBufferSize || 0),
        webgpuReason: null,
      };
    })
    .catch(() => ({
      hasWebGPU: false,
      hasShaderF16: false,
      maxBufferSize: 0,
      webgpuReason: 'adapter_error',
    }));
  return cachedAdapterProbePromise;
}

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

  const hasEnoughMemory = deviceMemoryGB === null || deviceMemoryGB >= MIN_DEVICE_MEMORY_GB;

  let hasWebGPU = false;
  let hasShaderF16 = false;
  let maxBufferSize = 0;
  let webgpuReason = null;

  if (
    hasNavigator &&
    navigator.gpu &&
    typeof navigator.gpu.requestAdapter === 'function' &&
    hasMediaDevices &&
    hasWorker &&
    hasEnoughMemory
  ) {
    const adapterInfo = await probeWebGPUAdapterOnce();
    hasWebGPU = adapterInfo.hasWebGPU;
    hasShaderF16 = adapterInfo.hasShaderF16;
    maxBufferSize = adapterInfo.maxBufferSize;
    webgpuReason = adapterInfo.webgpuReason;
  } else if (!hasEnoughMemory) {
    webgpuReason = 'low_memory';
  } else {
    webgpuReason = 'no_webgpu';
  }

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
