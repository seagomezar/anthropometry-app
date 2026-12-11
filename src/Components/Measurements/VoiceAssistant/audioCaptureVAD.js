/**
 * Microphone PCM capture + adaptive RMS Voice Activity Detection (VAD)
 * producing mono 16 kHz Float32Array clips suitable for Gemma 4's native audio encoder.
 *
 * Includes a 350 ms pre-roll ring buffer, automatic silence cut-off (~1.4 s),
 * a 24 s maximum segment cap (respecting Gemma 4's 30 s audio encoder limit),
 * and TTS anti-echo gating with a 250 ms post-speech cooldown.
 */

export const TARGET_SAMPLE_RATE = 16000;
const DEFAULT_SILENCE_MS = 1400;
const DEFAULT_MIN_SPEECH_MS = 280;
const DEFAULT_MAX_CLIP_MS = 24000;
const PRE_ROLL_MS = 350;
const TTS_COOLDOWN_MS = 250;
const BASE_SPEECH_THRESHOLD = 0.018;

/**
 * Downsamples or upsamples a mono Float32Array to targetSampleRate via linear interpolation.
 */
export function resampleTo16kHz(samples, sourceSampleRate) {
  if (!samples || samples.length === 0) return new Float32Array(0);
  if (!sourceSampleRate || sourceSampleRate === TARGET_SAMPLE_RATE) {
    return samples instanceof Float32Array ? samples : new Float32Array(samples);
  }

  const ratio = sourceSampleRate / TARGET_SAMPLE_RATE;
  const newLength = Math.max(1, Math.round(samples.length / ratio));
  const output = new Float32Array(newLength);

  for (let i = 0; i < newLength; i++) {
    const srcIdx = i * ratio;
    const idx0 = Math.floor(srcIdx);
    const idx1 = Math.min(idx0 + 1, samples.length - 1);
    const frac = srcIdx - idx0;
    output[i] = samples[idx0] * (1 - frac) + samples[idx1] * frac;
  }

  return output;
}

function concatFloat32Arrays(chunks) {
  let total = 0;
  for (const c of chunks) total += c.length;
  const merged = new Float32Array(total);
  let offset = 0;
  for (const c of chunks) {
    merged.set(c, offset);
    offset += c.length;
  }
  return merged;
}

function computeRMS(samples) {
  if (!samples || samples.length === 0) return 0;
  let sum = 0;
  for (let i = 0; i < samples.length; i++) {
    const v = samples[i];
    sum += v * v;
  }
  return Math.sqrt(sum / samples.length);
}

/**
 * Creates a continuous VAD microphone capture controller.
 *
 * @param {object} callbacks
 * @param {(pcm16k: Float32Array) => void} callbacks.onUtterance
 * @param {(level: number) => void} [callbacks.onLevel] - normalized [0, 1] RMS level
 * @param {(speaking: boolean) => void} [callbacks.onSpeechStateChange]
 * @param {(err: Error) => void} [callbacks.onError]
 * @param {object} [options]
 */
export function createAudioCaptureVAD(
  { onUtterance, onLevel, onSpeechStateChange, onError },
  options = {}
) {
  const silenceMs = options.silenceMs ?? DEFAULT_SILENCE_MS;
  const minSpeechMs = options.minSpeechMs ?? DEFAULT_MIN_SPEECH_MS;
  const maxClipMs = options.maxClipMs ?? DEFAULT_MAX_CLIP_MS;

  let mediaStream = null;
  let audioCtx = null;
  let sourceNode = null;
  let processorNode = null;
  let silentGainNode = null;

  let isRunning = false;
  let isPaused = false;
  let isMutedForTTS = false;
  let ttsCooldownUntil = 0;

  let inSpeech = false;
  let speechStartAt = 0;
  let lastVoiceAt = 0;
  let noiseFloor = 0.008;

  let preRollChunks = [];
  let preRollSamples = 0;
  let utteranceChunks = [];

  const resetUtteranceState = () => {
    if (inSpeech) {
      inSpeech = false;
      onSpeechStateChange?.(false);
    }
    utteranceChunks = [];
    preRollChunks = [];
    preRollSamples = 0;
    speechStartAt = 0;
    lastVoiceAt = 0;
  };

  const emitCurrentUtterance = (sampleRate) => {
    if (utteranceChunks.length === 0) {
      resetUtteranceState();
      return;
    }
    const merged = concatFloat32Arrays(utteranceChunks);
    const durationMs = (merged.length / sampleRate) * 1000;
    resetUtteranceState();

    if (durationMs < minSpeechMs) {
      return;
    }
    const pcm16k = resampleTo16kHz(merged, sampleRate);
    onUtterance?.(pcm16k);
  };

  const handleAudioFrame = (inputData, sampleRate) => {
    if (!isRunning) return;

    const now = performance.now();
    if (isPaused || isMutedForTTS || now < ttsCooldownUntil) {
      onLevel?.(0);
      return;
    }

    const frame = new Float32Array(inputData);
    const rms = computeRMS(frame);
    const normalizedLevel = Math.min(1, rms * 8);
    onLevel?.(normalizedLevel);

    // Adaptive threshold gently tracks ambient office noise when idle
    const threshold = Math.max(BASE_SPEECH_THRESHOLD, noiseFloor * 2.4);
    const isVoice = rms >= threshold;

    if (!inSpeech) {
      noiseFloor = noiseFloor * 0.96 + rms * 0.04;
      const maxPreRollSamples = Math.round((sampleRate * PRE_ROLL_MS) / 1000);
      preRollChunks.push(frame);
      preRollSamples += frame.length;
      while (preRollSamples > maxPreRollSamples && preRollChunks.length > 1) {
        const dropped = preRollChunks.shift();
        preRollSamples -= dropped.length;
      }

      if (isVoice) {
        inSpeech = true;
        speechStartAt = now;
        lastVoiceAt = now;
        utteranceChunks = [...preRollChunks];
        preRollChunks = [];
        preRollSamples = 0;
        onSpeechStateChange?.(true);
      }
      return;
    }

    utteranceChunks.push(frame);
    if (isVoice) {
      lastVoiceAt = now;
    }

    const elapsedSpeech = now - speechStartAt;
    const elapsedSilence = now - lastVoiceAt;

    if (elapsedSilence >= silenceMs || elapsedSpeech >= maxClipMs) {
      emitCurrentUtterance(sampleRate);
    }
  };

  return {
    async start() {
      if (isRunning) return;
      try {
        mediaStream = await navigator.mediaDevices.getUserMedia({
          audio: {
            channelCount: 1,
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
          video: false,
        });

        const AudioCtxCtor = window.AudioContext || window.webkitAudioContext;
        audioCtx = new AudioCtxCtor();
        if (audioCtx.state === 'suspended') {
          await audioCtx.resume();
        }

        sourceNode = audioCtx.createMediaStreamSource(mediaStream);
        // ScriptProcessorNode provides broad Chromium/WebView compatibility without needing
        // separate cross-origin AudioWorklet script loading on GitHub Pages.
        processorNode = audioCtx.createScriptProcessor(2048, 1, 1);
        silentGainNode = audioCtx.createGain();
        silentGainNode.gain.value = 0;

        processorNode.onaudioprocess = (event) => {
          const channelData = event.inputBuffer.getChannelData(0);
          handleAudioFrame(channelData, audioCtx.sampleRate);
        };

        sourceNode.connect(processorNode);
        processorNode.connect(silentGainNode);
        silentGainNode.connect(audioCtx.destination);

        isRunning = true;
        isPaused = false;
      } catch (err) {
        this.stop();
        onError?.(err);
        throw err;
      }
    },

    pause() {
      isPaused = true;
      resetUtteranceState();
      onLevel?.(0);
    },

    resume() {
      isPaused = false;
    },

    setMutedForTTS(muted) {
      isMutedForTTS = Boolean(muted);
      if (muted) {
        resetUtteranceState();
        onLevel?.(0);
      } else {
        ttsCooldownUntil = performance.now() + TTS_COOLDOWN_MS;
      }
    },

    flush() {
      if (!isRunning || !audioCtx) return;
      emitCurrentUtterance(audioCtx.sampleRate);
    },

    stop() {
      isRunning = false;
      isPaused = false;
      resetUtteranceState();
      onLevel?.(0);

      try {
        if (processorNode) {
          processorNode.onaudioprocess = null;
          processorNode.disconnect();
        }
        if (sourceNode) sourceNode.disconnect();
        if (silentGainNode) silentGainNode.disconnect();
        if (audioCtx && audioCtx.state !== 'closed') {
          audioCtx.close().catch(() => {});
        }
        if (mediaStream) {
          mediaStream.getTracks().forEach((track) => track.stop());
        }
      } catch {
        // Ignore teardown errors
      } finally {
        processorNode = null;
        sourceNode = null;
        silentGainNode = null;
        audioCtx = null;
        mediaStream = null;
      }
    },
  };
}
