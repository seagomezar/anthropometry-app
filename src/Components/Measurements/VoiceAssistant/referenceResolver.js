import { stripAccents } from './measurementFieldSchema';

function levenshtein(a, b) {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
}

/**
 * Scores a candidate label against a spoken query (0..1, higher is better).
 */
export function scoreCandidateMatch(query, label) {
  const q = stripAccents(query);
  const l = stripAccents(label);
  if (!q || !l) return 0;
  if (q === l) return 1.0;
  if (l.startsWith(q)) return 0.92;
  if (l.includes(q)) return 0.85;

  const qTokens = q.split(/\s+/).filter(Boolean);
  const lTokens = l.split(/\s+/).filter(Boolean);
  if (qTokens.length > 0 && lTokens.length > 0) {
    let tokenMatches = 0;
    for (const qt of qTokens) {
      const bestToken = lTokens.some(
        (lt) => lt === qt || lt.startsWith(qt) || (qt.length >= 4 && levenshtein(qt, lt) <= 1)
      );
      if (bestToken) tokenMatches += 1;
    }
    if (tokenMatches === qTokens.length) {
      return 0.8 + Math.min(0.1, qTokens.length * 0.03);
    }
    if (tokenMatches > 0) {
      return 0.45 + (tokenMatches / qTokens.length) * 0.3;
    }
  }

  const dist = levenshtein(q, l);
  const maxLen = Math.max(q.length, l.length);
  const similarity = maxLen > 0 ? 1 - dist / maxLen : 0;
  return similarity >= 0.65 ? similarity * 0.75 : 0;
}

function detectSpokenGenderFilter(query) {
  const norm = stripAccents(query);
  if (/\b(femenino|mujer|mujeres|female|women|woman)\b/.test(norm)) {
    return {
      gender: false,
      cleanQuery: norm.replace(/\b(femenino|mujer|mujeres|female|women|woman)\b/g, '').trim(),
    };
  }
  if (/\b(masculino|hombre|hombres|varon|male|men|man)\b/.test(norm)) {
    return {
      gender: true,
      cleanQuery: norm.replace(/\b(masculino|hombre|hombres|varon|male|men|man)\b/g, '').trim(),
    };
  }
  return { gender: null, cleanQuery: norm };
}

function rankRecords(records, query, getLabel, genderFilter = null) {
  const filtered =
    genderFilter === null
      ? records
      : records.filter((r) => Boolean(r.gender) === genderFilter);

  const pool = filtered.length > 0 ? filtered : records;

  const scored = pool
    .map((record) => ({
      record,
      label: getLabel(record),
      score: scoreCandidateMatch(query, getLabel(record)),
    }))
    .filter((item) => item.score >= 0.55)
    .sort((a, b) => b.score - a.score);

  if (scored.length === 0) {
    return { status: 'not_found', candidates: [] };
  }

  const top = scored[0];
  const second = scored[1];

  // Clear winner: single match, exact match, or comfortable margin over runner-up
  if (scored.length === 1 || (top.score >= 0.92 && (!second || second.score < 0.92)) || (second && top.score - second.score >= 0.14)) {
    return {
      status: 'matched',
      match: { id: top.record.id, label: top.label, record: top.record },
      candidates: scored.slice(0, 4).map((s) => ({ id: s.record.id, label: s.label })),
    };
  }

  return {
    status: 'ambiguous',
    candidates: scored.slice(0, 4).map((s) => ({ id: s.record.id, label: s.label })),
  };
}

/**
 * Resolves spoken patient (`user`), reference sport (`referenced_somatotype`), or
 * `nutritionist` queries against the React-Admin dataProvider while honoring role isolation.
 */
export async function resolveReferenceQuery({
  dataProvider,
  fieldKey,
  query,
  permissions,
  locale = 'es',
}) {
  if (!dataProvider || !query || !String(query).trim()) {
    return { status: 'not_found', candidates: [] };
  }

  const isNutritionist = permissions?.role === 'nutritionist';
  const cleanText = String(query).trim();

  if (fieldKey === 'nutritionist_id' && isNutritionist) {
    return { status: 'forbidden', candidates: [] };
  }

  const basePagination = { page: 1, perPage: 100 };

  if (fieldKey === 'user_id') {
    const filter =
      isNutritionist && permissions?.nutritionistId
        ? { nutritionist_id: permissions.nutritionistId }
        : {};
    const { data = [] } = await dataProvider.getList('user', {
      pagination: basePagination,
      sort: { field: 'firstname', order: 'ASC' },
      filter,
    });
    return rankRecords(
      data,
      cleanText,
      (r) => `${r.firstname || ''} ${r.lastname || ''}`.trim()
    );
  }

  if (fieldKey === 'referenced_somatotype_id') {
    const { gender, cleanQuery } = detectSpokenGenderFilter(cleanText);
    const { data = [] } = await dataProvider.getList('referenced_somatotype', {
      pagination: basePagination,
      sort: { field: 'sport', order: 'ASC' },
      filter: {},
    });
    const maleTag = locale?.startsWith('en') ? 'M' : 'M';
    const femaleTag = locale?.startsWith('en') ? 'F' : 'F';
    return rankRecords(
      data,
      cleanQuery || cleanText,
      (r) => `${r.sport || ''} (${r.gender ? maleTag : femaleTag})`.trim(),
      gender
    );
  }

  if (fieldKey === 'nutritionist_id') {
    const { data = [] } = await dataProvider.getList('nutritionist', {
      pagination: basePagination,
      sort: { field: 'firstname', order: 'ASC' },
      filter: {},
    });
    return rankRecords(
      data,
      cleanText,
      (r) => `${r.firstname || ''} ${r.lastname || ''}`.trim()
    );
  }

  return { status: 'not_found', candidates: [] };
}
