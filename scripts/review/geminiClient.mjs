import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_REPO_ROOT = path.resolve(__dirname, '..', '..');

export const GEMINI_INTERACTIONS_URL = 'https://generativelanguage.googleapis.com/v1beta/interactions';
export const DEFAULT_TEXT_MODELS = Object.freeze(['gemini-4-hydrogen', 'gemini-2.5-flash']);
export const DEFAULT_VISION_MODELS = Object.freeze(['gemini-4-hydrogen', 'gemini-2.5-flash']);
export const DEFAULT_TTS_MODELS = Object.freeze(['gemini-3.8-flash-tts', 'gemini-3.8-flash-lite-tts']);

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Loads GEMINI_API_KEY* / GOOGLE_API_KEY* from process.env and (optionally) .env
 * without logging or leaking raw secrets.
 */
export function loadGeminiApiKeyPool({ repoRoot = DEFAULT_REPO_ROOT, env = process.env } = {}) {
  const seen = new Set();
  const pool = [];

  const pushKey = (name, rawVal) => {
    if (!rawVal) return;
    let val = String(rawVal).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1).trim();
    }
    if (val.length < 30 || seen.has(val)) return;
    seen.add(val);
    pool.push({
      envName: name,
      apiKey: val,
      fingerprint: crypto.createHash('sha256').update(val).digest('hex').slice(0, 8),
    });
  };

  for (const [k, v] of Object.entries(env)) {
    if (/^(?:GEMINI_API_KEY|GOOGLE_API_KEY)[A-Za-z0-9_]*$/i.test(k)) {
      pushKey(k, v);
    }
  }

  const envPath = path.join(repoRoot, '.env');
  if (fs.existsSync(envPath)) {
    const rawEnv = fs.readFileSync(envPath, 'utf8');
    for (const line of rawEnv.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const match = trimmed.match(/^((?:GEMINI_API_KEY|GOOGLE_API_KEY)[A-Za-z0-9_]*)\s*=\s*(.+)$/i);
      if (match) {
        pushKey(match[1].trim(), match[2]);
      }
    }
  }

  return pool;
}

export function extractTextFromInteraction(json) {
  const chunks = [];
  if (Array.isArray(json?.steps)) {
    for (const step of json.steps) {
      if (step?.type === 'model_output' && Array.isArray(step.content)) {
        for (const item of step.content) {
          if (item?.type === 'text' && typeof item.text === 'string') {
            chunks.push(item.text);
          }
        }
      }
    }
  }
  if (chunks.length === 0 && Array.isArray(json?.outputs)) {
    for (const item of json.outputs) {
      if (item?.type === 'text' && typeof item.text === 'string') {
        chunks.push(item.text);
      }
    }
  }
  return chunks.join('').trim();
}

export function extractAudioBase64FromInteraction(json) {
  let lastAudio = null;
  if (Array.isArray(json?.steps)) {
    for (const step of json.steps) {
      if (step?.type === 'model_output' && Array.isArray(step.content)) {
        for (const item of step.content) {
          if (item?.type === 'audio' && typeof item.data === 'string' && item.data.length > 0) {
            lastAudio = item.data;
          }
        }
      }
    }
  }
  if (!lastAudio && Array.isArray(json?.outputs)) {
    for (const item of json.outputs) {
      if (item?.type === 'audio' && typeof item.data === 'string' && item.data.length > 0) {
        lastAudio = item.data;
      }
    }
  }
  return lastAudio;
}

function buildGenerateContentUrl(model) {
  return `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
}

function extractTextFromGenerateContent(json) {
  const parts = json?.candidates?.[0]?.content?.parts || [];
  return parts
    .filter((p) => typeof p?.text === 'string')
    .map((p) => p.text)
    .join('')
    .trim();
}

/**
 * Generates text or multimodal analysis via Gemini HTTP REST API (Node fetch).
 * Tries the Interactions API first and transparently falls back to generateContent across model/key pairs.
 */
export async function generateMultimodalText({
  prompt,
  systemInstruction = '',
  images = [],
  models = DEFAULT_TEXT_MODELS,
  repoRoot = DEFAULT_REPO_ROOT,
  fetchImpl = globalThis.fetch,
}) {
  const keyPool = loadGeminiApiKeyPool({ repoRoot });
  if (keyPool.length === 0) {
    throw new Error('No GEMINI_API_KEY or GOOGLE_API_KEY found in environment or .env');
  }

  const errors = [];

  for (const model of models) {
    for (const keyEntry of keyPool) {
      // 1) Try Interactions API
      const interactionContent = [{ type: 'text', text: prompt }];
      for (const img of images) {
        interactionContent.push({
          type: 'image',
          mime_type: img.mimeType || 'image/png',
          data: img.base64,
        });
      }

      const interactionPayload = {
        model,
        store: false,
        ...(systemInstruction ? { system_instruction: systemInstruction } : {}),
        input: [{ type: 'user_input', content: interactionContent }],
      };

      try {
        const res = await fetchImpl(GEMINI_INTERACTIONS_URL, {
          method: 'POST',
          headers: {
            'x-goog-api-key': keyEntry.apiKey,
            'Content-Type': 'application/json; charset=utf-8',
          },
          body: JSON.stringify(interactionPayload),
        });

        if (res.ok) {
          const json = await res.json();
          const text = extractTextFromInteraction(json);
          if (text) {
            return { text, model, endpoint: 'interactions', keyEnvName: keyEntry.envName };
          }
        } else {
          const errBody = await res.text();
          errors.push(`interactions/${model}/${keyEntry.envName}: HTTP ${res.status} ${errBody.slice(0, 140)}`);
          if (res.status === 429) {
            await sleep(1200);
            continue;
          }
        }
      } catch (err) {
        errors.push(`interactions/${model}/${keyEntry.envName}: ${err.message}`);
      }

      // 2) Fallback to generateContent API
      const parts = [{ text: prompt }];
      for (const img of images) {
        parts.push({
          inline_data: {
            mime_type: img.mimeType || 'image/png',
            data: img.base64,
          },
        });
      }

      const gcPayload = {
        ...(systemInstruction
          ? { system_instruction: { parts: [{ text: systemInstruction }] } }
          : {}),
        contents: [{ role: 'user', parts }],
      };

      try {
        const res = await fetchImpl(buildGenerateContentUrl(model), {
          method: 'POST',
          headers: {
            'x-goog-api-key': keyEntry.apiKey,
            'Content-Type': 'application/json; charset=utf-8',
          },
          body: JSON.stringify(gcPayload),
        });

        if (res.ok) {
          const json = await res.json();
          const text = extractTextFromGenerateContent(json);
          if (text) {
            return { text, model, endpoint: 'generateContent', keyEnvName: keyEntry.envName };
          }
        } else {
          const errBody = await res.text();
          errors.push(`generateContent/${model}/${keyEntry.envName}: HTTP ${res.status} ${errBody.slice(0, 140)}`);
        }
      } catch (err) {
        errors.push(`generateContent/${model}/${keyEntry.envName}: ${err.message}`);
      }
    }
  }

  throw new Error(`Gemini multimodal call failed across all models/keys:\n${errors.slice(0, 6).join('\n')}`);
}

/**
 * Synthesizes Spanish speech WAV audio via Gemini Interactions TTS API with local SHA-256 caching.
 */
export async function synthesizeReviewAudio({
  text,
  voice = 'Kore',
  style = 'Clear, calm, executive Latin American Spanish engineering lead presenting a code review briefing with crisp diction and natural pauses',
  models = DEFAULT_TTS_MODELS,
  cacheDir = null,
  repoRoot = DEFAULT_REPO_ROOT,
  fetchImpl = globalThis.fetch,
}) {
  const cleanText = String(text || '')
    .replace(/\*\*/g, '')
    .replace(/`/g, '')
    .replace(/^#+\s*/gm, '')
    .trim();

  if (!cleanText) {
    throw new Error('Cannot synthesize empty audio review script.');
  }

  const hash = crypto
    .createHash('sha256')
    .update(`${voice}|${style}|${cleanText}`, 'utf8')
    .digest('hex')
    .slice(0, 16);

  if (cacheDir) {
    const cachedWav = path.join(cacheDir, `${hash}.wav`);
    if (fs.existsSync(cachedWav)) {
      return {
        wavBuffer: fs.readFileSync(cachedWav),
        cached: true,
        cachePath: cachedWav,
        model: 'cache',
      };
    }
  }

  const keyPool = loadGeminiApiKeyPool({ repoRoot });
  if (keyPool.length === 0) {
    throw new Error('No GEMINI_API_KEY or GOOGLE_API_KEY found in environment or .env');
  }

  const errors = [];

  for (const model of models) {
    for (const keyEntry of keyPool) {
      const payload = {
        model,
        store: false,
        input: [
          {
            type: 'user_input',
            content: [
              {
                type: 'text',
                text: cleanText,
                annotations: [{ type: 'speech_metadata', style }],
              },
            ],
          },
        ],
        response_format: { type: 'audio' },
        generation_config: {
          speech_config: [{ voice }],
        },
      };

      try {
        const res = await fetchImpl(GEMINI_INTERACTIONS_URL, {
          method: 'POST',
          headers: {
            'x-goog-api-key': keyEntry.apiKey,
            'Content-Type': 'application/json; charset=utf-8',
          },
          body: JSON.stringify(payload),
        });

        if (res.ok) {
          const json = await res.json();
          const audioBase64 = extractAudioBase64FromInteraction(json);
          if (audioBase64) {
            const wavBuffer = Buffer.from(audioBase64, 'base64');
            let cachePath = null;
            if (cacheDir) {
              fs.mkdirSync(cacheDir, { recursive: true });
              cachePath = path.join(cacheDir, `${hash}.wav`);
              fs.writeFileSync(cachePath, wavBuffer);
            }
            return {
              wavBuffer,
              cached: false,
              cachePath,
              model,
              keyEnvName: keyEntry.envName,
            };
          }
          errors.push(`tts/${model}/${keyEntry.envName}: HTTP 200 missing audio payload`);
        } else {
          const errBody = await res.text();
          errors.push(`tts/${model}/${keyEntry.envName}: HTTP ${res.status} ${errBody.slice(0, 140)}`);
          if (res.status === 429) await sleep(1500);
        }
      } catch (err) {
        errors.push(`tts/${model}/${keyEntry.envName}: ${err.message}`);
      }
    }
  }

  throw new Error(`Gemini TTS failed across all models/keys:\n${errors.slice(0, 6).join('\n')}`);
}
