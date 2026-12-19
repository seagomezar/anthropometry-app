#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { analyzeRepositoryDiff } from './diffAnalyzer.mjs';
import {
  DEFAULT_TEXT_MODELS,
  generateMultimodalText,
  loadGeminiApiKeyPool,
  synthesizeReviewAudio,
} from './geminiClient.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_REPO_ROOT = path.resolve(__dirname, '..', '..');

const RISK_LABEL_ES = {
  CRITICAL: 'crítico',
  HIGH: 'alto',
  MEDIUM: 'medio',
  LOW: 'bajo',
};

/**
 * Generates a grounded, natural Spanish code-review narration script directly from diff metrics.
 */
export function buildDeterministicReviewScript(analysis) {
  const { totals, range, layers, commits, moduleGraph, i18nAudit } = analysis;
  const riskEs = RISK_LABEL_ES[totals.riskLevel] || 'moderado';

  const layer1 = layers.find((l) => l.id === 'layer-1-clinical-security');
  const layer2 = layers.find((l) => l.id === 'layer-2-data-i18n');
  const layer3 = layers.find((l) => l.id === 'layer-3-ui-visual');
  const layer4 = layers.find((l) => l.id === 'layer-4-tests-tooling');

  const topModules = (moduleGraph?.nodes || [])
    .filter((n) => !n.referencedOnly && n.fileCount > 0)
    .slice(0, 4)
    .map((n) => `${n.id} con ${n.fileCount} archivos`);

  const topCommits = (commits || [])
    .filter((c) => !/^Merge branch/i.test(c.subject))
    .slice(0, 4)
    .map((c) => c.subject);

  const paragraphs = [];

  paragraphs.push(
    `Resumen ejecutivo de revisión para Atelier Antropometría, rango ${range.label}. ` +
      `En este bloque hay ${totals.commits} commits y ${totals.files} archivos modificados, ` +
      `con ${totals.additions} líneas añadidas y ${totals.deletions} eliminadas. ` +
      `El nivel de riesgo global calculado es ${riskEs}.`
  );

  if (layer1 && layer1.fileCount > 0) {
    const names = layer1.files.slice(0, 4).map((f) => path.basename(f.path)).join(', ');
    paragraphs.push(
      `Atención prioritaria en Capa 1, motor clínico y seguridad: se tocaron ${layer1.fileCount} archivos críticos, ` +
        `incluyendo ${names}. Verifica las fórmulas ISAK y Kerr, las pruebas de invariantes y el aislamiento de sesiones antes de aprobar.`
    );
  } else {
    paragraphs.push(
      'Buena noticia en Capa 1: no se modificaron archivos del motor clínico ISAK, criptografía ni del Auth Worker. El riesgo de regresión matemática o de seguridad base es bajo.'
    );
  }

  if (layer2 && layer2.fileCount > 0) {
    const names = layer2.files.slice(0, 4).map((f) => path.basename(f.path)).join(', ');
    paragraphs.push(
      `En Capa 2, datos, estado y traducciones, cambiaron ${layer2.fileCount} archivos (${names}), ` +
        `sumando ${layer2.additions} líneas añadidas y ${layer2.deletions} eliminadas.`
    );
  }

  if (layer3 && layer3.fileCount > 0) {
    paragraphs.push(
      `El grueso del cambio está en Capa 3, interfaz de usuario, gráficos, PDF y voz: ` +
        `${layer3.fileCount} archivos con ${layer3.additions} inserciones y ${layer3.deletions} eliminaciones. ` +
        (topModules.length > 0 ? `Los módulos con mayor impacto son ${topModules.join(', ')}. ` : '') +
        'Conviene validar la galería de QA Visual en móvil, tablet y escritorio antes del merge.'
    );
  }

  if (layer4 && layer4.fileCount > 0) {
    paragraphs.push(
      `En Capa 4, pruebas y herramientas, se actualizaron ${layer4.fileCount} archivos, ` +
        `incluyendo ${totals.testFilesTouched} archivos de pruebas automatizadas frente a ${totals.sourceFilesTouched} archivos de código fuente.`
    );
  }

  if (topCommits.length > 0) {
    paragraphs.push(`Principales objetivos registrados en los commits: ${topCommits.join('; ')}.`);
  }

  if (i18nAudit && !i18nAudit.error) {
    if (i18nAudit.passed) {
      paragraphs.push('La auditoría automática de paridad bilingüe español e inglés pasó sin hallazgos.');
    } else {
      const unresolved = i18nAudit.totals?.unresolvedInCodeCount || 0;
      const parityDiff =
        (i18nAudit.totals?.missingInEnCount || 0) + (i18nAudit.totals?.missingInEsCount || 0);
      paragraphs.push(
        `Alerta en la auditoría bilingüe: se detectaron ${unresolved} claves usadas en componentes sin definición en los diccionarios y ${parityDiff} diferencias de paridad entre español e inglés. Revisa el reporte de i18n antes de publicar.`
      );
    }
  }

  paragraphs.push(
    'Para cerrar la revisión, inspecciona el walkthrough interactivo por capas, confirma que lint, Vitest y Cypress estén en verde, y verifica los hallazgos visuales en el reporte de QA.'
  );

  return paragraphs.join('\n\n');
}

async function enhanceScriptWithGemini(baseScript, analysis, repoRoot) {
  const prompt = [
    'Reescribe el siguiente guion de revisión de código en español latinoamericano claro y natural, estilo briefing técnico hablado de 90 a 120 segundos.',
    'Reglas estrictas:',
    '- NO inventes archivos, bugs ni métricas que no estén en el texto base.',
    '- Conserva exactamente las cifras de commits, archivos, capas y hallazgos i18n.',
    '- Escribe solo texto plano listo para leer en voz alta (sin Markdown, sin asteriscos, sin viñetas ni bloques de código).',
    '',
    `Rango git: ${analysis.range.label}`,
    '',
    'Guion base:',
    baseScript,
  ].join('\n');

  const res = await generateMultimodalText({
    prompt,
    models: DEFAULT_TEXT_MODELS,
    repoRoot,
  });
  return res.text;
}

function parseCliArgs(argv) {
  const opts = {
    baseRef: null,
    headRef: null,
    outDir: path.join(DEFAULT_REPO_ROOT, '.reviews', 'audio'),
    scriptOnly: false,
    enhance: false,
    voice: 'Kore',
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--base' && argv[i + 1]) opts.baseRef = argv[++i];
    else if (arg === '--head' && argv[i + 1]) opts.headRef = argv[++i];
    else if (arg === '--out-dir' && argv[i + 1]) opts.outDir = path.resolve(argv[++i]);
    else if (arg === '--voice' && argv[i + 1]) opts.voice = argv[++i];
    else if (arg === '--script-only' || arg === '--dry-run') opts.scriptOnly = true;
    else if (arg === '--enhance') opts.enhance = true;
  }
  return opts;
}

async function runCli() {
  const opts = parseCliArgs(process.argv.slice(2));
  const repoRoot = DEFAULT_REPO_ROOT;
  const analysis = analyzeRepositoryDiff(repoRoot, {
    baseRef: opts.baseRef,
    headRef: opts.headRef,
    includePatches: false,
  });

  let scriptText = buildDeterministicReviewScript(analysis);
  let scriptSource = 'deterministic';

  if (opts.enhance && loadGeminiApiKeyPool({ repoRoot }).length > 0) {
    try {
      scriptText = await enhanceScriptWithGemini(scriptText, analysis, repoRoot);
      scriptSource = 'gemini-enhanced';
    } catch (err) {
      console.warn(`[review:audio] Aviso: usando guion determinista (--enhance falló: ${err.message})`);
    }
  }

  fs.mkdirSync(opts.outDir, { recursive: true });
  const scriptPath = path.join(opts.outDir, 'review-script.md');
  const mdContent = [
    `# Audio Review Script — ${analysis.range.label}`,
    '',
    `- Generado: ${analysis.generatedAt}`,
    `- Fuente del guion: ${scriptSource}`,
    `- Riesgo global: ${analysis.totals.riskLevel}`,
    '',
    '---',
    '',
    scriptText,
    '',
  ].join('\n');
  fs.writeFileSync(scriptPath, mdContent, 'utf8');

  console.log('\n=== Atelier Antropometría — Audio / Podcast Review ===');
  console.log(`Guion guardado en: ${scriptPath}`);

  if (opts.scriptOnly) {
    console.log('Modo --script-only activo: síntesis TTS omitida.');
    return;
  }

  const keys = loadGeminiApiKeyPool({ repoRoot });
  if (keys.length === 0) {
    console.warn('[review:audio] No se encontró GEMINI_API_KEY en el entorno ni en .env. Solo se generó el guion.');
    return;
  }

  const cacheDir = path.join(opts.outDir, 'cache');
  const ttsResult = await synthesizeReviewAudio({
    text: scriptText,
    voice: opts.voice,
    cacheDir,
    repoRoot,
  });

  const wavPath = path.join(opts.outDir, 'review-podcast.wav');
  fs.writeFileSync(wavPath, ttsResult.wavBuffer);
  console.log(
    `Audio WAV generado: ${wavPath} (${Math.round(ttsResult.wavBuffer.length / 1024)} KB, modelo=${ttsResult.model}, cache=${ttsResult.cached})`
  );
}

const invokedPath = process.argv[1] ? path.resolve(process.argv[1]) : '';
if (invokedPath === path.resolve(__filename)) {
  runCli().catch((err) => {
    console.error(`[review:audio] Error: ${err.message}`);
    process.exit(1);
  });
}
