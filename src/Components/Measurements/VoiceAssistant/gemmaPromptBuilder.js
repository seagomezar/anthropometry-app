import {
  FIELD_MAP,
  getVisibleFields,
  resolveAmbiguousTerm,
  stripAccents,
} from './measurementFieldSchema';
import { parseDeterministicTranscript } from './deterministicVoiceParser';

/**
 * Builds a compact, deterministic extraction prompt for Gemma 4 E2B's audio-native input.
 * Keeps token count small for low-latency browser WebGPU inference while covering all 45 fields.
 */
export function buildGemmaAudioPrompt({
  locale = 'es',
  activeSection = null,
  suggestedNextKey = null,
  isNutritionist = false,
} = {}) {
  const visibleFields = getVisibleFields(isNutritionist);
  const fieldList = visibleFields
    .map((f) => {
      const label = locale.startsWith('en') ? f.labelEn : f.labelEs;
      const unit = f.unit ? ` (${f.unit})` : '';
      return `${f.key}: ${label}${unit}`;
    })
    .join('; ');

  const sectionHint = activeSection
    ? `Active section: ${activeSection}.`
    : 'Active section: none.';
  const nextHint = suggestedNextKey ? `Suggested next field: ${suggestedNextKey}.` : '';
  const langName = locale.startsWith('en') ? 'English' : 'Spanish';

  return [
    `You are an ISAK anthropometry voice form-filler. Listen to the ${langName} audio clip.`,
    `Return ONLY valid minified JSON with no markdown fences and no extra text:`,
    `{"transcript":"...","updates":[{"field":"<key>","value":<number_or_string>}],"lookups":{"user_query":null,"sport_query":null,"nutritionist_query":null},"command":null,"target_field":null,"ambiguous_term":null,"ambiguous_value":null}`,
    `Rules:`,
    `- Transcribe what was spoken in "transcript".`,
    `- Put every dictated measurement in "updates" using ONLY valid keys from the schema below.`,
    `- Convert decimal commas to dots (e.g. 12.4). Keep blood_pressure as "SYS/DIA" (e.g. "120/80").`,
    `- For spoken patient name, put it in lookups.user_query; for sport/somatotype put it in lookups.sport_query${isNutritionist ? '' : '; for nutritionist put it in lookups.nutritionist_query'}.`,
    `- Supported commands: "undo", "pause", "status", "repeat", or "clear_field" (with target_field).`,
    `- If speaker says only "muslo", "pantorrilla", "pecho", or "muñeca" without skinfold/perimeter/diameter and context is unclear, use active section (${activeSection || 'none'}) or set ambiguous_term and ambiguous_value.`,
    sectionHint,
    nextHint,
    `Schema: ${fieldList}`,
  ]
    .filter(Boolean)
    .join('\n');
}

function extractJsonObject(rawText) {
  if (!rawText || typeof rawText !== 'string') return null;

  // Strip optional markdown code fences or Gemma thought blocks
  let cleaned = rawText
    .replace(/<\|thought\|>[\s\S]*?<\|\/thought\|>/g, '')
    .replace(/```(?:json)?/gi, '')
    .replace(/```/g, '')
    .trim();

  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');
  if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
    return null;
  }

  const candidate = cleaned.slice(firstBrace, lastBrace + 1);
  try {
    return JSON.parse(candidate);
  } catch {
    return null;
  }
}

const VALID_COMMANDS = new Set(['undo', 'pause', 'status', 'repeat', 'clear_field']);

/**
 * Parses raw text output from Gemma 4 E2B into our canonical turn result.
 * Automatically falls back to parseDeterministicTranscript when JSON is malformed
 * or when Gemma 4 only returned a clean transcript without populated updates.
 */
export function parseGemmaResponse(rawText, context = {}) {
  const parsed = extractJsonObject(rawText);

  if (!parsed || typeof parsed !== 'object') {
    const plain = String(rawText || '')
      .replace(/```(?:json)?|```/gi, '')
      .trim();
    return parseDeterministicTranscript(plain, context);
  }

  const transcript = typeof parsed.transcript === 'string' ? parsed.transcript.trim() : '';
  const updates = [];
  const lookups = {};
  const disambiguations = [];

  if (Array.isArray(parsed.updates)) {
    for (const item of parsed.updates) {
      if (!item || typeof item !== 'object') continue;
      const key = typeof item.field === 'string' ? item.field.trim() : '';
      if (!key || !Object.hasOwn(FIELD_MAP, key)) continue;
      if (context.isNutritionist && FIELD_MAP[key].adminOnly) continue;
      if (item.value === null || item.value === undefined || item.value === '') continue;

      if (FIELD_MAP[key].type === 'reference') {
        if (key === 'user_id') lookups.user_query = String(item.value).trim();
        if (key === 'referenced_somatotype_id') lookups.sport_query = String(item.value).trim();
        if (key === 'nutritionist_id') lookups.nutritionist_query = String(item.value).trim();
        continue;
      }

      updates.push({ field: key, value: item.value });
    }
  }

  if (parsed.lookups && typeof parsed.lookups === 'object') {
    if (typeof parsed.lookups.user_query === 'string' && parsed.lookups.user_query.trim()) {
      lookups.user_query = parsed.lookups.user_query.trim();
    }
    if (typeof parsed.lookups.sport_query === 'string' && parsed.lookups.sport_query.trim()) {
      lookups.sport_query = parsed.lookups.sport_query.trim();
    }
    if (
      !context.isNutritionist &&
      typeof parsed.lookups.nutritionist_query === 'string' &&
      parsed.lookups.nutritionist_query.trim()
    ) {
      lookups.nutritionist_query = parsed.lookups.nutritionist_query.trim();
    }
  }

  if (typeof parsed.ambiguous_term === 'string' && parsed.ambiguous_term.trim()) {
    const val = Number(parsed.ambiguous_value);
    const resolved = resolveAmbiguousTerm(
      parsed.ambiguous_term,
      Number.isFinite(val) ? val : null,
      context.activeSection || null
    );
    if (resolved?.ambiguous && Number.isFinite(val)) {
      disambiguations.push({
        term: parsed.ambiguous_term,
        rawValue: val,
        candidates: resolved.candidates,
      });
    } else if (resolved?.resolvedKey && Number.isFinite(val)) {
      updates.push({ field: resolved.resolvedKey, value: val });
    }
  }

  const rawCommand =
    typeof parsed.command === 'string' ? stripAccents(parsed.command).replace(/\s+/g, '_') : null;
  const command = rawCommand && VALID_COMMANDS.has(rawCommand) ? rawCommand : null;
  const targetField =
    typeof parsed.target_field === 'string' && Object.hasOwn(FIELD_MAP, parsed.target_field)
      ? parsed.target_field
      : null;

  // Resilience layer: if Gemma produced a transcript but left updates/lookups/command empty,
  // run the deterministic parser over the transcript so the dictation is never lost.
  const hasAnyAction =
    updates.length > 0 ||
    Object.keys(lookups).length > 0 ||
    disambiguations.length > 0 ||
    Boolean(command);

  if (!hasAnyAction && transcript) {
    return parseDeterministicTranscript(transcript, context);
  }

  return {
    transcript,
    updates,
    lookups,
    disambiguations,
    command,
    targetField,
  };
}
