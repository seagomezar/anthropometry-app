#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_REPO_ROOT = path.resolve(__dirname, '..', '..');

const SOURCE_EXTENSIONS = new Set(['.js', '.jsx', '.ts', '.tsx']);
const BUILTIN_PREFIXES = ['ra.'];

/**
 * Loads a translation object exported as `export const <name> = { ... }` without requiring
 * Vite package aliases (such as `@blackbox-vision/ra-language-spanish`).
 */
export function loadTranslationDictionary(filePath, exportName) {
  const raw = fs.readFileSync(filePath, 'utf8');
  const stripped = raw
    .replace(/^\s*import\s+[\s\S]*?from\s+['"][^'"]+['"];?\s*$/gm, '')
    .replace(new RegExp(`export\\s+const\\s+${exportName}\\s*=`), `globalThis.__dict =`);

  const sandbox = {
    spanishMessages: { ra: {} },
    englishMessages: { ra: {} },
    globalThis: {},
  };
  sandbox.globalThis = sandbox;

  vm.runInNewContext(stripped, sandbox, { filename: filePath, timeout: 2000 });
  if (!sandbox.__dict || typeof sandbox.__dict !== 'object') {
    throw new Error(`Could not evaluate translation export "${exportName}" in ${filePath}`);
  }
  return sandbox.__dict;
}

/**
 * Flattens nested dictionary keys into dot notation, skipping `ra.*` React-Admin defaults
 * unless explicitly requested.
 */
export function flattenTranslationKeys(obj, { prefix = '', includeRa = false } = {}) {
  const keys = new Map();
  if (!obj || typeof obj !== 'object') return keys;

  for (const [k, v] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${k}` : k;
    if (!includeRa && (fullKey === 'ra' || fullKey.startsWith('ra.'))) {
      continue;
    }
    if (Array.isArray(v)) {
      keys.set(fullKey, JSON.stringify(v));
    } else if (v && typeof v === 'object') {
      const nested = flattenTranslationKeys(v, { prefix: fullKey, includeRa });
      for (const [nk, nv] of nested.entries()) {
        keys.set(nk, nv);
      }
    } else {
      keys.set(fullKey, v);
    }
  }
  return keys;
}

function walkSourceFiles(dirPath, results = []) {
  if (!fs.existsSync(dirPath)) return results;
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    const full = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === 'e2e-simulation') continue;
      walkSourceFiles(full, results);
    } else if (entry.isFile()) {
      const ext = path.extname(entry.name);
      if (!SOURCE_EXTENSIONS.has(ext)) continue;
      if (/\.test\.|\.spec\./i.test(entry.name)) continue;
      results.push(full);
    }
  }
  return results;
}

/**
 * Extracts static `translate('foo.bar')` keys and file:line locations from source code.
 */
export function extractTranslateUsages(sourceCode, relFilePath) {
  const usages = [];
  const lines = sourceCode.split(/\r?\n/);
  const callRegex = /\btranslate\(\s*(['"])([a-zA-Z0-9_.-]+)\1\s*([,)])/g;

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    let match;
    while ((match = callRegex.exec(line)) !== null) {
      const key = match[2];
      if (!key.includes('.') || key.endsWith('.')) continue;
      if (BUILTIN_PREFIXES.some((prefix) => key.startsWith(prefix))) continue;
      usages.push({
        key,
        file: relFilePath,
        line: i + 1,
      });
    }
  }
  return usages;
}

export function auditI18n(repoRoot = DEFAULT_REPO_ROOT) {
  const esPath = path.join(repoRoot, 'src', 'Providers', 'translations', 'es.js');
  const enPath = path.join(repoRoot, 'src', 'Providers', 'translations', 'en.js');
  const srcRoot = path.join(repoRoot, 'src');

  const esDict = loadTranslationDictionary(esPath, 'es');
  const enDict = loadTranslationDictionary(enPath, 'en');

  const esKeys = flattenTranslationKeys(esDict);
  const enKeys = flattenTranslationKeys(enDict);

  const missingInEn = [];
  const missingInEs = [];
  const emptyValues = [];

  for (const [k, v] of esKeys.entries()) {
    if (!enKeys.has(k)) missingInEn.push(k);
    if (typeof v === 'string' && v.trim() === '') emptyValues.push({ locale: 'es', key: k });
  }
  for (const [k, v] of enKeys.entries()) {
    if (!esKeys.has(k)) missingInEs.push(k);
    if (typeof v === 'string' && v.trim() === '') emptyValues.push({ locale: 'en', key: k });
  }

  const files = walkSourceFiles(srcRoot);
  const usageMap = new Map();
  for (const absFile of files) {
    const rel = path.relative(repoRoot, absFile).replace(/\\/g, '/');
    if (rel.startsWith('src/Providers/translations/')) continue;
    const content = fs.readFileSync(absFile, 'utf8');
    for (const usage of extractTranslateUsages(content, rel)) {
      if (!usageMap.has(usage.key)) usageMap.set(usage.key, []);
      usageMap.get(usage.key).push(`${usage.file}:${usage.line}`);
    }
  }

  const unresolvedInCode = [];
  for (const [key, locations] of usageMap.entries()) {
    const inEs = esKeys.has(key);
    const inEn = enKeys.has(key);
    if (!inEs || !inEn) {
      unresolvedInCode.push({
        key,
        missingIn: [!inEs ? 'es' : null, !inEn ? 'en' : null].filter(Boolean),
        locations,
      });
    }
  }

  missingInEn.sort();
  missingInEs.sort();
  unresolvedInCode.sort((a, b) => a.key.localeCompare(b.key));

  return {
    totals: {
      esKeys: esKeys.size,
      enKeys: enKeys.size,
      staticKeysReferenced: usageMap.size,
      missingInEnCount: missingInEn.length,
      missingInEsCount: missingInEs.length,
      emptyValuesCount: emptyValues.length,
      unresolvedInCodeCount: unresolvedInCode.length,
    },
    missingInEn,
    missingInEs,
    emptyValues,
    unresolvedInCode,
    passed:
      missingInEn.length === 0 &&
      missingInEs.length === 0 &&
      emptyValues.length === 0 &&
      unresolvedInCode.length === 0,
  };
}

function runCli() {
  const args = new Set(process.argv.slice(2));
  const asJson = args.has('--json');
  const strict = args.has('--strict');

  const report = auditI18n(DEFAULT_REPO_ROOT);

  if (asJson) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log('\n=== Atelier Antropometría — Auditoría de Paridad i18n (es / en) ===');
    console.log(
      `Claves definidas: es=${report.totals.esKeys}, en=${report.totals.enKeys} | Referencias estáticas en src/: ${report.totals.staticKeysReferenced}`
    );

    if (report.missingInEn.length > 0) {
      console.log(`\n[!] Claves presentes en es.js pero ausentes en en.js (${report.missingInEn.length}):`);
      for (const key of report.missingInEn) console.log(`  - ${key}`);
    }
    if (report.missingInEs.length > 0) {
      console.log(`\n[!] Claves presentes en en.js pero ausentes en es.js (${report.missingInEs.length}):`);
      for (const key of report.missingInEs) console.log(`  - ${key}`);
    }
    if (report.unresolvedInCode.length > 0) {
      console.log(
        `\n[!] Claves usadas en translate(...) que faltan en diccionarios (${report.unresolvedInCode.length}):`
      );
      for (const item of report.unresolvedInCode) {
        console.log(`  - ${item.key} [falta en: ${item.missingIn.join(', ')}] -> ${item.locations.join(', ')}`);
      }
    }
    if (report.emptyValues.length > 0) {
      console.log(`\n[!] Valores vacíos (${report.emptyValues.length}):`);
      for (const item of report.emptyValues) console.log(`  - [${item.locale}] ${item.key}`);
    }

    if (report.passed) {
      console.log('\n[OK] Paridad bilingüe es/en completa y sin claves huérfanas.');
    } else {
      console.log(
        `\n[WARN] Hallazgos totales: parity=${report.missingInEn.length + report.missingInEs.length}, unresolved=${report.unresolvedInCode.length}, empty=${report.emptyValues.length}.`
      );
    }
  }

  if (strict && !report.passed) {
    process.exit(1);
  }
}

const invokedPath = process.argv[1] ? path.resolve(process.argv[1]) : '';
if (invokedPath === path.resolve(__filename)) {
  runCli();
}
