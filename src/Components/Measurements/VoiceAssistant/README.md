# VoiceAssistant

## Overview

Client-side hands-free anthropometric dictation module for **Atelier Antropometría**, mounted inside `MeasurementFormFields` (covering both `MeasurementCreate` and `MeasurementEdit`) when the `voice_assistant` feature flag is enabled.

The primary inference engine executes **Gemma 4 E2B** (`onnx-community/gemma-4-E2B-it-ONNX`) natively on-device using `@huggingface/transformers` over **WebGPU** inside a dedicated ES Module Web Worker, feeding mono 16 kHz PCM microphone clips directly into Gemma 4's audio encoder without transmitting any audio to external servers. On tablets, mobile devices, or browsers without WebGPU / sufficient GPU memory, the module degrades automatically to **Web Speech API** paired with a deterministic multi-field Spanish/English clinical parser.

## Architecture & Files

- `measurementFieldSchema.js`: Canonical 45-field catalog (Sections A–F), spoken Spanish/English aliases, ISAK suggestion order, section progress calculator, and contextual disambiguation for repeated anatomical sites (`muslo`, `pantorrilla`, `pecho`, `muñeca`).
- `voiceNormalization.js`: Spoken number-word parser (ES/EN), automatic meter-to-centimeter conversion for `height` (`0.50–2.60 m` -> `50–260 cm`), blood pressure formatter (`120/80`), relative/calendar date parser (`YYYY-MM-DD`), and strict enforcement of `createMeasurementValidators`.
- `deterministicVoiceParser.js`: Multi-field free-dictation parser and command recognizer (`undo`, `pause`, `status`, `repeat`, `clear_field`). Drives the Web Speech fallback and acts as a resilience layer when Gemma 4 returns plain transcripts or partial JSON.
- `referenceResolver.js`: Accent-insensitive fuzzy lookup against React-Admin `dataProvider` for `user_id` (scoped by `nutritionist_id` for nutritionist role), `referenced_somatotype_id` (with spoken gender filtering), and admin-only `nutritionist_id`.
- `hardwareCapabilities.js`: Detects WebGPU adapter, `shader-f16` (`q4f16` vs `q4`), memory/buffer headroom, Web Speech API availability, and existing `transformers-cache` weights.
- `audioCaptureVAD.js`: Continuous microphone capture with adaptive RMS Voice Activity Detection (350 ms pre-roll, ~1.4 s silence cutoff, 24 s max clip cap, linear 16 kHz resampling, and TTS anti-echo gating with 250 ms cooldown).
- `voiceFeedback.js`: Bilingual `speechSynthesis` confirmations and optional Web Audio API micro-chimes.
- `gemmaPromptBuilder.js`: Compact JSON-extraction prompt generator and tolerant response parser.
- `gemmaVoiceWorker.js`: Dedicated ES Module Web Worker loading `AutoProcessor` and `Gemma4ForConditionalGeneration` lazily on user confirmation, forcing `wasm.numThreads = 1` when `!self.crossOriginIsolated` (GitHub Pages compatible).
- `useVoiceMeasurementAssistant.js`: Central React hook bridging engines, VAD, TTS, `react-hook-form` (`setValue`), undo stack, field highlight/auto-scroll, and `Alt+M` shortcut.
- `VoiceAssistantDock.jsx` & `AudioLevelMeter.jsx`: Atelier-styled responsive dock (sticky top bar on desktop, thumb-friendly bottom dock with `>= 48x48px` targets on mobile/tablet) and real-time `<canvas>` acoustic meter.

## Worker Message Protocol

- Main -> Worker:
  - `LOAD_MODEL`: `{ modelId, dtype }`
  - `INFER_AUDIO`: `{ requestId, audio: Float32Array, promptText, maxNewTokens }` (transferred zero-copy)
  - `CLEAR_CACHE`
  - `DISPOSE`
- Worker -> Main:
  - `LOAD_PROGRESS`: `{ status, file, progress, loadedBytes, totalBytes }`
  - `MODEL_READY`: `{ modelId, dtype }`
  - `INFER_RESULT`: `{ requestId, rawText, latencyMs }`
  - `INFER_SKIPPED`: `{ requestId, reason }`
  - `CACHE_CLEARED` / `DISPOSED` / `ERROR`

## Privacy & Safety Invariants

- Model weights are downloaded on demand only after explicit user consent and cached locally in the browser (`transformers-cache`).
- Audio clips processed by Gemma 4 never leave the browser.
- Out-of-range physiological values are rejected via `createMeasurementValidators` and announced via TTS + `role="alert"` without overwriting form fields.
- The assistant never submits or saves records automatically; final persistence remains strictly manual.

## Verification

- Run: `npm run lint && npm test && npm run build`
