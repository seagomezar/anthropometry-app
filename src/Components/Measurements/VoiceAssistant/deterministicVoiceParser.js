import {
  MEASUREMENT_FIELDS,
  AMBIGUOUS_ANATOMICAL_TERMS,
  resolveAmbiguousTerm,
  stripAccents,
} from './measurementFieldSchema';
import { parseSpokenNumber, parseBloodPressure, parseSpokenDate } from './voiceNormalization';

/**
 * Builds a sorted alias index (longest phrase first) so multi-word phrases like
 * "pliegue muslo" or "perímetro brazo contraído" always match before shorter substrings.
 */
function buildAliasEntries() {
  const entries = [];

  for (const field of MEASUREMENT_FIELDS) {
    const allAliases = [...(field.aliasesEs || []), ...(field.aliasesEn || [])];
    for (const alias of allAliases) {
      entries.push({
        alias: stripAccents(alias),
        fieldKey: field.key,
        type: field.type,
        section: field.section,
        ambiguousTerm: null,
      });
    }
  }

  for (const amb of AMBIGUOUS_ANATOMICAL_TERMS) {
    for (const term of amb.terms) {
      entries.push({
        alias: stripAccents(term),
        fieldKey: null,
        type: 'number',
        section: null,
        ambiguousTerm: term,
      });
    }
  }

  // Deduplicate keeping explicit field keys ahead of ambiguous terms when identical,
  // and sort longest alias first so compound aliases win.
  const uniqueMap = new Map();
  for (const entry of entries) {
    const existing = uniqueMap.get(entry.alias);
    if (!existing || (!existing.fieldKey && entry.fieldKey)) {
      uniqueMap.set(entry.alias, entry);
    }
  }

  return [...uniqueMap.values()].sort((a, b) => b.alias.length - a.alias.length);
}

const ALIAS_ENTRIES = buildAliasEntries();

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const ALIAS_PATTERN = new RegExp(
  `(?<![a-z0-9])(${ALIAS_ENTRIES.map((e) => escapeRegex(e.alias)).join('|')})(?![a-z0-9])`,
  'g'
);

const ALIAS_LOOKUP = Object.fromEntries(ALIAS_ENTRIES.map((e) => [e.alias, e]));

/**
 * Detects control voice commands (undo, pause, status, repeat, clear_field).
 */
function detectCommand(normText) {
  const trimmed = normText.replace(/[.,;!?]+$/g, '').trim();

  if (/^(deshacer|deshaz|borra lo ultimo|borrar lo ultimo|revertir|undo|cancel last)$/.test(trimmed)) {
    return { command: 'undo' };
  }

  if (/^(pausar|pausa|pausar dictado|espera|detener dictado|pause|pause dictation|stop listening)$/.test(trimmed)) {
    return { command: 'pause' };
  }

  if (/^(que falta|que me falta|resumen|progreso|estado|what is missing|what s missing|status|progress|summary)$/.test(trimmed)) {
    return { command: 'status' };
  }

  if (/^(repetir|repite|repeat)$/.test(trimmed)) {
    return { command: 'repeat' };
  }

  const clearMatch = trimmed.match(/^(?:borrar|borra|limpiar|limpia|eliminar|clear|reset)\s+(.+)$/);
  if (clearMatch) {
    const targetPhrase = clearMatch[1].replace(/^(?:el|la|campo|field)\s+/, '').trim();
    const matched = ALIAS_LOOKUP[targetPhrase];
    if (matched?.fieldKey) {
      return { command: 'clear_field', targetField: matched.fieldKey };
    }
  }

  return null;
}

/**
 * Cleans trailing/leading filler words around an extracted segment value.
 */
function cleanValueSegment(segment, fieldType) {
  let cleaned = segment
    .replace(/^[\s:,;=-]+/, '')
    .replace(/^(?:es|son|de|en|igual a|a|is|are|of|equals)\s+/i, '')
    .replace(/[\s,;.-]+$/, '')
    .trim();

  // Strip trailing conjunctions ("y", "and") that connect to the next measurement
  cleaned = cleaned.replace(/\s+(?:y|e|and)$/i, '').trim();

  if (fieldType === 'reference' || fieldType === 'text') {
    cleaned = cleaned.replace(/^(?:se llama|llamado|llamada|es)\s+/i, '').trim();
  }

  return cleaned;
}

/**
 * Deterministic multi-field Spanish/English voice parser.
 * Parses free-form dictation strings into structured updates, reference lookups,
 * disambiguations, and voice commands.
 *
 * @param {string} transcript - Raw transcript text
 * @param {{ activeSection?: string|null, isNutritionist?: boolean, now?: Date }} [context]
 */
export function parseDeterministicTranscript(transcript, context = {}) {
  const rawTranscript = String(transcript ?? '').trim();
  if (!rawTranscript) {
    return {
      transcript: '',
      updates: [],
      lookups: {},
      disambiguations: [],
      command: null,
      targetField: null,
    };
  }

  const normText = stripAccents(rawTranscript);

  // 1. Check standalone commands first
  const cmd = detectCommand(normText);
  if (cmd) {
    return {
      transcript: rawTranscript,
      updates: [],
      lookups: {},
      disambiguations: [],
      command: cmd.command,
      targetField: cmd.targetField || null,
    };
  }

  // 2. Find all alias matches in order of appearance (non-overlapping)
  const matches = [];
  ALIAS_PATTERN.lastIndex = 0;
  let m;
  while ((m = ALIAS_PATTERN.exec(normText)) !== null) {
    const entry = ALIAS_LOOKUP[m[1]];
    if (!entry) continue;
    // Skip admin-only nutritionist_id field if current user is a nutritionist
    if (context.isNutritionist && entry.fieldKey === 'nutritionist_id') {
      continue;
    }
    matches.push({
      start: m.index,
      end: m.index + m[0].length,
      matchedText: m[0],
      entry,
    });
  }

  if (matches.length === 0) {
    return {
      transcript: rawTranscript,
      updates: [],
      lookups: {},
      disambiguations: [],
      command: null,
      targetField: null,
    };
  }

  // 3. Slice text between consecutive alias anchors and extract values
  const updates = [];
  const lookups = {};
  const disambiguations = [];
  let currentSection = context.activeSection || null;

  // Map normalized indices back to original transcript safely for text/notes fields
  const originalChars = [...rawTranscript];
  const normToOrigIdx = [];
  for (let i = 0; i < originalChars.length; i++) {
    const stripped = originalChars[i]
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
    for (let k = 0; k < stripped.length; k++) {
      normToOrigIdx.push(i);
    }
  }

  for (let i = 0; i < matches.length; i++) {
    const curr = matches[i];
    const isMultiline = curr.entry.type === 'multiline';
    // Multiline notes consume the rest of the utterance so words like "muslo" inside a clinical note
    // are preserved as prose rather than split into spurious numeric fields.
    const next = isMultiline
      ? matches.slice(i + 1).find((mItem) => mItem.entry.type === 'multiline')
      : matches[i + 1];

    const sliceEndNorm = next ? next.start : normText.length;
    const rawSegmentNorm = normText.slice(curr.end, sliceEndNorm);

    const origStart = normToOrigIdx[curr.end] ?? rawTranscript.length;
    const origEnd = next ? (normToOrigIdx[next.start] ?? rawTranscript.length) : rawTranscript.length;
    const rawSegmentOrig = rawTranscript.slice(origStart, origEnd);

    const cleanedNorm = cleanValueSegment(rawSegmentNorm, curr.entry.type);
    const cleanedOrig = cleanValueSegment(rawSegmentOrig, curr.entry.type);

    if (isMultiline) {
      if (cleanedOrig) {
        updates.push({ field: curr.entry.fieldKey, value: cleanedOrig });
        currentSection = curr.entry.section;
      }
      if (!next) break;
      i = matches.indexOf(next) - 1;
      continue;
    }

    if (!cleanedNorm) continue;

    // Handle ambiguous anatomical term (muslo, pantorrilla, pecho, muñeca)
    if (curr.entry.ambiguousTerm) {
      const parsedNum = parseSpokenNumber(cleanedNorm);
      if (parsedNum === null) continue;
      const resolution = resolveAmbiguousTerm(curr.entry.ambiguousTerm, parsedNum, currentSection);
      if (!resolution) continue;

      if (resolution.ambiguous) {
        disambiguations.push({
          term: curr.entry.ambiguousTerm,
          rawValue: parsedNum,
          candidates: resolution.candidates,
        });
      } else {
        updates.push({ field: resolution.resolvedKey, value: parsedNum });
        const resolvedDef = MEASUREMENT_FIELDS.find((f) => f.key === resolution.resolvedKey);
        if (resolvedDef) currentSection = resolvedDef.section;
      }
      continue;
    }

    const { fieldKey, type, section } = curr.entry;

    if (type === 'reference') {
      if (fieldKey === 'user_id') lookups.user_query = cleanedOrig;
      if (fieldKey === 'referenced_somatotype_id') lookups.sport_query = cleanedOrig;
      if (fieldKey === 'nutritionist_id') lookups.nutritionist_query = cleanedOrig;
      currentSection = section;
      continue;
    }

    if (type === 'blood_pressure') {
      const bp = parseBloodPressure(cleanedNorm);
      if (bp) {
        updates.push({ field: fieldKey, value: bp });
        currentSection = section;
      }
      continue;
    }

    if (type === 'date') {
      const iso = parseSpokenDate(cleanedNorm, context.now);
      if (iso) {
        updates.push({ field: fieldKey, value: iso });
        currentSection = section;
      }
      continue;
    }

    if (type === 'text' || type === 'multiline') {
      if (cleanedOrig) {
        updates.push({ field: fieldKey, value: cleanedOrig });
        currentSection = section;
      }
      continue;
    }

    if (type === 'number' || type === 'integer' || type === 'decimal_text') {
      const num = parseSpokenNumber(cleanedNorm);
      if (num !== null) {
        updates.push({ field: fieldKey, value: num });
        currentSection = section;
      }
    }
  }

  return {
    transcript: rawTranscript,
    updates,
    lookups,
    disambiguations,
    command: null,
    targetField: null,
  };
}
