import { createMeasurementValidators } from '../MeasurementFormFields';
import { FIELD_MAP, stripAccents } from './measurementFieldSchema';

const SPANISH_NUMBERS = {
  cero: 0,
  uno: 1,
  un: 1,
  una: 1,
  dos: 2,
  tres: 3,
  cuatro: 4,
  cinco: 5,
  seis: 6,
  siete: 7,
  ocho: 8,
  nueve: 9,
  diez: 10,
  once: 11,
  doce: 12,
  trece: 13,
  catorce: 14,
  quince: 15,
  dieciseis: 16,
  diecisiete: 17,
  dieciocho: 18,
  diecinueve: 19,
  veinte: 20,
  veintiuno: 21,
  veintidos: 22,
  veintitres: 23,
  veinticuatro: 24,
  veinticinco: 25,
  veintiseis: 26,
  veintisiete: 27,
  veintiocho: 28,
  veintinueve: 29,
  treinta: 30,
  cuarenta: 40,
  cincuenta: 50,
  sesenta: 60,
  setenta: 70,
  ochenta: 80,
  noventa: 90,
  cien: 100,
  ciento: 100,
  doscientos: 200,
  trescientos: 300,
};

const ENGLISH_NUMBERS = {
  zero: 0,
  oh: 0,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
  thirteen: 13,
  fourteen: 14,
  fifteen: 15,
  sixteen: 16,
  seventeen: 17,
  eighteen: 18,
  nineteen: 19,
  twenty: 20,
  thirty: 30,
  forty: 40,
  fifty: 50,
  sixty: 60,
  seventy: 70,
  eighty: 80,
  ninety: 90,
  hundred: 100,
};

const SPANISH_MONTHS = {
  enero: 1,
  febrero: 2,
  marzo: 3,
  abril: 4,
  mayo: 5,
  junio: 6,
  julio: 7,
  agosto: 8,
  septiembre: 9,
  setiembre: 9,
  octubre: 10,
  noviembre: 11,
  diciembre: 12,
};

const ENGLISH_MONTHS = {
  january: 1,
  february: 2,
  march: 3,
  april: 4,
  may: 5,
  june: 6,
  july: 7,
  august: 8,
  september: 9,
  october: 10,
  november: 11,
  december: 12,
};

function parseIntegerWords(tokens) {
  if (!tokens.length) return null;
  let total = 0;
  let current = 0;
  let matchedAny = false;

  for (const raw of tokens) {
    const tok = stripAccents(raw);
    if (!tok || tok === 'y' || tok === 'and') continue;

    if (/^\d+$/.test(tok)) {
      current += parseInt(tok, 10);
      matchedAny = true;
      continue;
    }

    if (tok === 'hundred') {
      current = (current || 1) * 100;
      matchedAny = true;
      continue;
    }

    if (Object.hasOwn(SPANISH_NUMBERS, tok)) {
      const val = SPANISH_NUMBERS[tok];
      if (val >= 100) {
        total += val;
      } else {
        current += val;
      }
      matchedAny = true;
      continue;
    }

    if (Object.hasOwn(ENGLISH_NUMBERS, tok)) {
      current += ENGLISH_NUMBERS[tok];
      matchedAny = true;
      continue;
    }

    return null;
  }

  return matchedAny ? total + current : null;
}

/**
 * Parses numeric values from numbers, decimal strings ("12,4"), or Spanish/English words
 * ("doce punto cuatro", "uno setenta y cinco", "menos dos punto tres").
 */
export function parseSpokenNumber(raw) {
  if (typeof raw === 'number') {
    return Number.isFinite(raw) ? raw : null;
  }
  if (raw === null || raw === undefined) return null;

  const str = String(raw).trim();
  if (!str) return null;

  // Direct numeric match (supports comma decimal like "12,4")
  const cleanedDirect = str
    .replace(/\s*(kg|kilos?|kilogramos?|cm|centimetros?|centimeters?|mm|milimetros?|millimeters?|mg\/dl|g\/dl|%|metros?|meters?)\b/gi, '')
    .trim();

  if (/^[+-]?\d+([.,]\d+)?$/.test(cleanedDirect)) {
    const num = Number(cleanedDirect.replace(',', '.'));
    return Number.isFinite(num) ? num : null;
  }

  // Normalized word-based parsing
  let norm = stripAccents(cleanedDirect)
    .replace(/\b(metros?|meters?)\s*(con|y)?\b/g, ' punto ')
    .replace(/[-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  let sign = 1;
  if (/^(menos|minus|negativo|negative)\s+/.test(norm)) {
    sign = -1;
    norm = norm.replace(/^(menos|minus|negativo|negative)\s+/, '').trim();
  }

  // Handle decimal separators: "punto", "coma", "con", "point", "dot"
  const decMatch = norm.match(/^(.+?)\s+(?:punto|coma|point|dot|con)\s+(.+)$/);
  if (decMatch) {
    const intPart = parseIntegerWords(decMatch[1].split(' '));
    const fracTokens = decMatch[2].split(' ').filter(Boolean);
    const fracPart = parseIntegerWords(fracTokens);
    if (intPart !== null && fracPart !== null) {
      // Handle leading zero in fraction like "punto cero cinco" -> ".05"
      const firstFrac = stripAccents(fracTokens[0] || '');
      let fracStr = String(fracPart);
      if ((firstFrac === 'cero' || firstFrac === 'zero' || firstFrac === 'oh') && fracTokens.length > 1) {
        const restVal = parseIntegerWords(fracTokens.slice(1));
        if (restVal !== null) {
          fracStr = `0${restVal}`;
        }
      }
      const composed = Number(`${intPart}.${fracStr}`);
      return Number.isFinite(composed) ? sign * composed : null;
    }
  }

  // Handle height idiom: "uno setenta y cinco" -> 1.75 or "1 75" -> 1.75
  const heightIdiom = norm.match(/^(uno|un|one|1|dos|two|2)\s+(.+)$/);
  if (heightIdiom) {
    const meters = parseIntegerWords([heightIdiom[1]]);
    const cms = parseIntegerWords(heightIdiom[2].split(' '));
    if (meters !== null && cms !== null && cms >= 10 && cms <= 99) {
      return sign * Number(`${meters}.${cms}`);
    }
  }

  // Pure integer words
  const whole = parseIntegerWords(norm.split(' '));
  return whole !== null ? sign * whole : null;
}

/**
 * Normalizes blood pressure strings such as "120 sobre 80", "120/80 mmHg", "ciento veinte ochenta".
 */
export function parseBloodPressure(raw) {
  if (raw === null || raw === undefined) return null;
  const text = stripAccents(String(raw)).replace(/mmhg/gi, '').trim();
  if (!text) return null;

  const slashMatch = text.match(/(\d{2,3})\s*(?:\/|sobre|over|por|-|con)\s*(\d{2,3})/);
  if (slashMatch) {
    return `${slashMatch[1]}/${slashMatch[2]}`;
  }

  const pairMatch = text.match(/^(\d{2,3})\s+(\d{2,3})$/);
  if (pairMatch) {
    return `${pairMatch[1]}/${pairMatch[2]}`;
  }

  const wordSplit = text.split(/\s+(?:sobre|over|\/|por)\s+/);
  if (wordSplit.length === 2) {
    const sys = parseSpokenNumber(wordSplit[0]);
    const dia = parseSpokenNumber(wordSplit[1]);
    if (sys !== null && dia !== null && sys >= 50 && sys <= 300 && dia >= 30 && dia <= 200) {
      return `${Math.round(sys)}/${Math.round(dia)}`;
    }
  }

  return null;
}

function pad2(n) {
  return String(n).padStart(2, '0');
}

function formatLocalISODate(date) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

/**
 * Normalizes spoken/text dates into YYYY-MM-DD.
 */
export function parseSpokenDate(raw, now = new Date()) {
  if (raw === null || raw === undefined) return null;
  const norm = stripAccents(String(raw)).trim();
  if (!norm) return null;

  if (norm === 'hoy' || norm === 'today' || norm === 'fecha de hoy') {
    return formatLocalISODate(now);
  }
  if (norm === 'ayer' || norm === 'yesterday') {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
    return formatLocalISODate(d);
  }
  if (norm === 'manana' || norm === 'tomorrow') {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    return formatLocalISODate(d);
  }

  // ISO YYYY-MM-DD
  const isoMatch = norm.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (isoMatch) {
    const y = Number(isoMatch[1]);
    const m = Number(isoMatch[2]);
    const d = Number(isoMatch[3]);
    if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
      return `${y}-${pad2(m)}-${pad2(d)}`;
    }
  }

  // DD/MM/YYYY or DD-MM-YYYY
  const dmyMatch = norm.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (dmyMatch) {
    const d = Number(dmyMatch[1]);
    const m = Number(dmyMatch[2]);
    const y = Number(dmyMatch[3]);
    if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
      return `${y}-${pad2(m)}-${pad2(d)}`;
    }
  }

  // Spanish: "10 de diciembre de 2026" or "10 de diciembre"
  const esMatch = norm.match(/^(\d{1,2})\s+de\s+([a-z]+)(?:\s+(?:de|del)\s+(\d{4}))?$/);
  if (esMatch && Object.hasOwn(SPANISH_MONTHS, esMatch[2])) {
    const d = Number(esMatch[1]);
    const m = SPANISH_MONTHS[esMatch[2]];
    const y = esMatch[3] ? Number(esMatch[3]) : now.getFullYear();
    if (d >= 1 && d <= 31) {
      return `${y}-${pad2(m)}-${pad2(d)}`;
    }
  }

  // English: "december 10 2026" or "10 december 2026"
  const enMatch1 = norm.match(/^([a-z]+)\s+(\d{1,2})(?:,?\s+(\d{4}))?$/);
  if (enMatch1 && Object.hasOwn(ENGLISH_MONTHS, enMatch1[1])) {
    const m = ENGLISH_MONTHS[enMatch1[1]];
    const d = Number(enMatch1[2]);
    const y = enMatch1[3] ? Number(enMatch1[3]) : now.getFullYear();
    if (d >= 1 && d <= 31) {
      return `${y}-${pad2(m)}-${pad2(d)}`;
    }
  }

  return null;
}

/**
 * Normalizes and validates a single measurement field update against MeasurementFormFields rules.
 *
 * Returns:
 * - { valid: true, field, value, convertedFromMeters?: boolean }
 * - { valid: false, field, rawValue, error: string }
 */
export function normalizeAndValidateField(fieldKey, rawValue, translate, now = new Date()) {
  const def = FIELD_MAP[fieldKey];
  if (!def) {
    return { valid: false, field: fieldKey, rawValue, error: 'Campo no reconocido.' };
  }

  const validators = createMeasurementValidators(translate);

  if (def.type === 'number' || def.type === 'integer') {
    let num = parseSpokenNumber(rawValue);
    if (num === null) {
      return {
        valid: false,
        field: fieldKey,
        rawValue,
        error: translate
          ? translate('voice_assistant.tts_unrecognized', {
              _: 'Valor numérico no reconocido.',
            })
          : 'Valor numérico no reconocido.',
      };
    }

    let convertedFromMeters = false;
    // Automatic meter-to-centimeter conversion for height (e.g., 1.75 -> 175)
    if (fieldKey === 'height' && num >= 0.5 && num <= 2.6) {
      num = Math.round(num * 100 * 10) / 10;
      convertedFromMeters = true;
    }

    if (def.type === 'integer') {
      num = Math.round(num);
    } else {
      num = Math.round(num * 100) / 100;
    }

    if (def.validator && validators[def.validator]) {
      const validationError = validators[def.validator](num);
      if (validationError) {
        return {
          valid: false,
          field: fieldKey,
          rawValue: num,
          error: validationError,
        };
      }
    }

    return {
      valid: true,
      field: fieldKey,
      value: num,
      convertedFromMeters,
    };
  }

  if (def.type === 'decimal_text') {
    const num = parseSpokenNumber(rawValue);
    if (num !== null) {
      return {
        valid: true,
        field: fieldKey,
        value: String(Math.round(num * 100) / 100),
      };
    }
    const textVal = String(rawValue ?? '').trim();
    if (!textVal) {
      return { valid: false, field: fieldKey, rawValue, error: 'Valor vacío.' };
    }
    return { valid: true, field: fieldKey, value: textVal };
  }

  if (def.type === 'blood_pressure') {
    const bp = parseBloodPressure(rawValue);
    if (!bp) {
      return {
        valid: false,
        field: fieldKey,
        rawValue,
        error: 'Formato esperado de presión arterial: 120/80.',
      };
    }
    return { valid: true, field: fieldKey, value: bp };
  }

  if (def.type === 'date') {
    const iso = parseSpokenDate(rawValue, now);
    if (!iso) {
      return {
        valid: false,
        field: fieldKey,
        rawValue,
        error: 'No se pudo interpretar la fecha.',
      };
    }
    return { valid: true, field: fieldKey, value: iso };
  }

  if (def.type === 'text' || def.type === 'multiline') {
    const cleaned = String(rawValue ?? '').trim();
    if (!cleaned) {
      return { valid: false, field: fieldKey, rawValue, error: 'Texto vacío.' };
    }
    return { valid: true, field: fieldKey, value: cleaned };
  }

  // Reference fields are handled asynchronously by referenceResolver
  if (def.type === 'reference') {
    const query = String(rawValue ?? '').trim();
    if (!query) {
      return { valid: false, field: fieldKey, rawValue, error: 'Nombre de referencia vacío.' };
    }
    return { valid: true, field: fieldKey, value: query, isReferenceQuery: true };
  }

  return { valid: false, field: fieldKey, rawValue, error: 'Tipo de campo no soportado.' };
}
