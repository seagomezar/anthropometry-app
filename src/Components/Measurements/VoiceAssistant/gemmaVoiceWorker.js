/**
 * Dedicated ES Module Web Worker for client-side Gemma 4 E2B multimodal audio inference
 * powered by @huggingface/transformers (ONNX Runtime WebGPU).
 *
 * Kept strictly isolated from the main thread so model loading and tensor operations
 * never freeze the React-Admin UI, and dynamically bundled only when activated.
 */

import {
  AutoProcessor,
  Gemma4ForConditionalGeneration,
  env,
} from '@huggingface/transformers';

let processor = null;
let model = null;
let loadedModelId = null;
let loadedDtype = null;
let isBusy = false;

const fileProgressMap = new Map();

let currentLoadStage = 'processor';

function emitAggregateProgress(info) {
  if (!info) return;
  const fileKey = info.file || info.name || 'model';

  if (info.status === 'progress' || info.status === 'download' || info.status === 'initiate') {
    const loaded = typeof info.loaded === 'number' ? info.loaded : 0;
    const total = typeof info.total === 'number' ? info.total : 0;
    const pct = typeof info.progress === 'number' ? info.progress : total > 0 ? (loaded / total) * 100 : 0;
    fileProgressMap.set(fileKey, { loaded, total, progress: pct, status: info.status });
  } else if (info.status === 'done') {
    const prev = fileProgressMap.get(fileKey) || { loaded: 1, total: 1 };
    fileProgressMap.set(fileKey, {
      loaded: prev.total || prev.loaded || 1,
      total: prev.total || prev.loaded || 1,
      progress: 100,
      status: 'done',
    });
  }

  let totalLoaded = 0;
  let totalBytes = 0;
  let pctSum = 0;
  let count = 0;

  for (const entry of fileProgressMap.values()) {
    if (entry.total > 0) {
      totalLoaded += entry.loaded;
      totalBytes += entry.total;
    }
    pctSum += entry.progress || 0;
    count += 1;
  }

  const rawProgress =
    totalBytes > 0
      ? Math.min(100, Math.round((totalLoaded / totalBytes) * 100))
      : count > 0
        ? Math.min(100, Math.round(pctSum / count))
        : 0;

  // Keep processor metadata files in 0..5% so progress does not falsely hit 100% before ONNX weights begin
  const overallProgress =
    currentLoadStage === 'processor' ? Math.min(5, Math.round(rawProgress * 0.05)) : rawProgress;

  self.postMessage({
    type: 'LOAD_PROGRESS',
    payload: {
      stage: currentLoadStage,
      status: info.status,
      file: fileKey,
      progress: overallProgress,
      loadedBytes: totalLoaded,
      totalBytes,
    },
  });
}

async function loadGemmaModel({ modelId, dtype = 'q4f16' }) {
  if (model && processor && loadedModelId === modelId && loadedDtype === dtype) {
    self.postMessage({ type: 'MODEL_READY', payload: { modelId, dtype } });
    return;
  }

  fileProgressMap.clear();

  // Configure browser Cache API & GitHub Pages compatibility (no SharedArrayBuffer required)
  env.allowLocalModels = false;
  env.useBrowserCache = true;
  if (env.backends?.onnx?.wasm && !self.crossOriginIsolated) {
    env.backends.onnx.wasm.numThreads = 1;
  }

  currentLoadStage = 'processor';
  processor = await AutoProcessor.from_pretrained(modelId, {
    progress_callback: emitAggregateProgress,
  });

  currentLoadStage = 'model';
  fileProgressMap.clear();
  model = await Gemma4ForConditionalGeneration.from_pretrained(modelId, {
    dtype,
    device: 'webgpu',
    progress_callback: emitAggregateProgress,
  });

  loadedModelId = modelId;
  loadedDtype = dtype;

  self.postMessage({
    type: 'MODEL_READY',
    payload: { modelId, dtype },
  });
}

async function runAudioInference({ requestId, audio, promptText, maxNewTokens = 256 }) {
  if (!model || !processor) {
    throw new Error('Gemma 4 model is not loaded.');
  }

  const startedAt = performance.now();
  const audioArray = audio instanceof Float32Array ? audio : new Float32Array(audio);

  const messages = [
    {
      role: 'user',
      content: [
        { type: 'audio' },
        { type: 'text', text: promptText },
      ],
    },
  ];

  const prompt = processor.apply_chat_template(messages, {
    enable_thinking: false,
    add_generation_prompt: true,
  });

  // Verified Gemma4Processor._call positional signature: (text, images = null, audio = Float32Array, options)
  const inputs = await processor(prompt, null, audioArray, {
    add_special_tokens: false,
  });

  const outputs = await model.generate({
    ...inputs,
    max_new_tokens: maxNewTokens,
    do_sample: false,
  });

  const promptTokenCount = inputs.input_ids?.dims?.at(-1) ?? 0;
  const generatedIds =
    promptTokenCount > 0 ? outputs.slice(null, [promptTokenCount, null]) : outputs;

  const decoded = processor.batch_decode(generatedIds, {
    skip_special_tokens: true,
  });

  const rawText = Array.isArray(decoded) ? (decoded[0] || '') : String(decoded || '');
  const latencyMs = Math.round(performance.now() - startedAt);

  self.postMessage({
    type: 'INFER_RESULT',
    payload: {
      requestId,
      rawText,
      latencyMs,
    },
  });
}

async function disposeResources() {
  try {
    if (model && typeof model.dispose === 'function') {
      await model.dispose();
    }
  } catch {
    // Ignore disposal errors
  } finally {
    model = null;
    processor = null;
    loadedModelId = null;
    loadedDtype = null;
    fileProgressMap.clear();
  }
}

self.addEventListener('message', async (event) => {
  const { type, payload = {} } = event.data || {};

  if (type === 'LOAD_MODEL') {
    if (isBusy) return;
    isBusy = true;
    try {
      await loadGemmaModel(payload);
    } catch (err) {
      self.postMessage({
        type: 'ERROR',
        payload: {
          stage: 'load',
          message: err?.message || String(err),
        },
      });
    } finally {
      isBusy = false;
    }
    return;
  }

  if (type === 'INFER_AUDIO') {
    if (isBusy) {
      self.postMessage({
        type: 'INFER_SKIPPED',
        payload: { requestId: payload.requestId, reason: 'busy' },
      });
      return;
    }
    isBusy = true;
    try {
      await runAudioInference(payload);
    } catch (err) {
      const msg = err?.message || String(err);
      const isDeviceLost = /device\s*lost|gpu|webgpu|out of memory|oom/i.test(msg);
      if (isDeviceLost) {
        await disposeResources();
      }
      self.postMessage({
        type: 'ERROR',
        payload: {
          stage: 'infer',
          requestId: payload.requestId,
          isDeviceLost,
          message: msg,
        },
      });
    } finally {
      isBusy = false;
    }
    return;
  }

  if (type === 'CLEAR_CACHE') {
    if (isBusy) {
      self.postMessage({
        type: 'ERROR',
        payload: { stage: 'cache', message: 'Worker busy during cache clear.' },
      });
      return;
    }
    isBusy = true;
    try {
      await disposeResources();
      if ('caches' in self) {
        await self.caches.delete('transformers-cache');
      }
      self.postMessage({ type: 'CACHE_CLEARED' });
    } catch (err) {
      self.postMessage({
        type: 'ERROR',
        payload: { stage: 'cache', message: err?.message || String(err) },
      });
    } finally {
      isBusy = false;
    }
    return;
  }

  if (type === 'DISPOSE') {
    await disposeResources();
    self.postMessage({ type: 'DISPOSED' });
  }
});
