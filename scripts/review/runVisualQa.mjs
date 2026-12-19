#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import {
  DEFAULT_VISION_MODELS,
  generateMultimodalText,
  loadGeminiApiKeyPool,
} from './geminiClient.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_REPO_ROOT = path.resolve(__dirname, '..', '..');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.wasm': 'application/wasm',
};

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function startStaticServer(distDir) {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const cleanUrl = (req.url || '/').split('?')[0];
      const rel = cleanUrl === '/' ? 'index.html' : cleanUrl.replace(/^\/+/, '');
      let filePath = path.join(distDir, rel);
      if (!filePath.startsWith(distDir) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        filePath = path.join(distDir, 'index.html');
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    });
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, port: addr.port, baseUrl: `http://127.0.0.1:${addr.port}` });
    });
  });
}

function resolveScreenshotPath(visualOutDir, entry) {
  const candidates = [
    path.join(visualOutDir, entry.screenshotRelPath || ''),
    path.join(visualOutDir, 'screenshots', 'VisualQA.cy.js', entry.viewport, `${entry.viewId}.png`),
    path.join(visualOutDir, 'screenshots', entry.viewport, `${entry.viewId}.png`),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate;
  }
  return null;
}

export function summarizeDomEntry(entry) {
  const issues = [];
  if ((entry.consoleErrors || []).length > 0) {
    issues.push(`CRITICAL: ${entry.consoleErrors.length} error(es) en console.error`);
  }
  if ((entry.horizontalOverflowPx || 0) > 2) {
    issues.push(`HIGH: Desbordamiento horizontal de +${entry.horizontalOverflowPx}px`);
  }
  if ((entry.nestedDatagridScrolls || []).length > 0) {
    issues.push(`MEDIUM: ${entry.nestedDatagridScrolls.length} scrollbar vertical anidado en Datagrid`);
  }
  if ((entry.brokenSvgs || []).length > 0) {
    issues.push(`HIGH: ${entry.brokenSvgs.length} SVG visible con tamaño 0×0`);
  }
  if ((entry.smallMobileTouchTargets || []).length > 0) {
    issues.push(
      `MEDIUM: ${entry.smallMobileTouchTargets.length} controles táctiles <36px en móvil (${entry.smallMobileTouchTargets
        .slice(0, 3)
        .map((t) => `${t.label || t.tag} ${t.width}x${t.height}`)
        .join(', ')})`
    );
  }
  return {
    passed: issues.length === 0,
    issues,
  };
}

async function runGeminiVisualCritic({ repoRoot, visualOutDir, auditData }) {
  const byViewport = new Map();
  for (const entry of auditData.results || []) {
    if (!byViewport.has(entry.viewport)) byViewport.set(entry.viewport, []);
    byViewport.get(entry.viewport).push(entry);
  }

  const critiques = {};

  for (const [viewport, entries] of byViewport.entries()) {
    const images = [];
    const manifestLines = [];
    for (const entry of entries) {
      const imgPath = resolveScreenshotPath(visualOutDir, entry);
      if (!imgPath) continue;
      images.push({
        mimeType: 'image/png',
        base64: fs.readFileSync(imgPath).toString('base64'),
      });
      manifestLines.push(`- Imagen ${images.length}: ${entry.viewId} (${entry.title}) [${entry.width}x${entry.height}]`);
    }

    if (images.length === 0) continue;

    const prompt = [
      `Eres un crítico de QA Visual senior revisando capturas reales de la app clínica "Atelier Antropometría" en viewport "${viewport}".`,
      'Analiza cada imagen en orden y reporta ÚNICAMENTE defectos visuales concretos (solapamiento de texto/botones, recortes, contraste pobre, scrollbars redundantes, alineación rota, tarjetas desequilibradas, etiquetas ilegibles en gráficos o Somatocarta SVG).',
      'Si una pantalla se ve limpia y sin defectos relevantes, indícalo brevemente con "[OK]".',
      'Responde en español en formato Markdown estructurado por vista con severidad ([CRÍTICO], [ALTO], [MEDIO], [BAJO] u [OK]).',
      '',
      'Imágenes adjuntas:',
      ...manifestLines,
    ].join('\n');

    try {
      const response = await generateMultimodalText({
        prompt,
        images,
        models: DEFAULT_VISION_MODELS,
        repoRoot,
      });
      critiques[viewport] = {
        status: 'ok',
        model: response.model,
        endpoint: response.endpoint,
        feedback: response.text,
      };
    } catch (err) {
      critiques[viewport] = {
        status: 'error',
        error: err.message,
      };
    }
  }

  return critiques;
}

function buildMarkdownReport(auditData, critiques, visualOutDir) {
  const lines = [
    '# Atelier Antropometría — Reporte de QA Visual Multi-Viewport',
    '',
    `- **Generado:** ${auditData.generatedAt}`,
    `- **Capturas evaluadas:** ${(auditData.results || []).length}`,
    '',
    '## Resumen de Auditoría DOM por Vista y Viewport',
    '',
    '| Viewport | Vista | Overflow X | Console Errors | Datagrid Nested Scroll | Touch <36px (Móvil) | SVGs 0×0 | Estado |',
    '|---|---|---:|---:|---:|---:|---:|---|',
  ];

  for (const entry of auditData.results || []) {
    const summary = summarizeDomEntry(entry);
    lines.push(
      `| ${entry.viewport} (${entry.width}×${entry.height}) | ${entry.viewId} | ${entry.horizontalOverflowPx}px | ${(entry.consoleErrors || []).length} | ${(entry.nestedDatagridScrolls || []).length} | ${(entry.smallMobileTouchTargets || []).length} | ${(entry.brokenSvgs || []).length} | ${summary.passed ? 'OK' : 'REVISAR'} |`
    );
  }

  lines.push('', '## Detalle de Hallazgos DOM', '');
  let anyIssue = false;
  for (const entry of auditData.results || []) {
    const summary = summarizeDomEntry(entry);
    if (!summary.passed) {
      anyIssue = true;
      lines.push(`### ${entry.viewport} / ${entry.viewId} — ${entry.title}`);
      for (const issue of summary.issues) {
        lines.push(`- ${issue}`);
      }
      const imgPath = resolveScreenshotPath(visualOutDir, entry);
      if (imgPath) {
        lines.push(`- Captura: \`${path.relative(visualOutDir, imgPath).replace(/\\/g, '/')}\``);
      }
      lines.push('');
    }
  }
  if (!anyIssue) {
    lines.push('Sin hallazgos de geometría DOM, overflow ni errores de consola en las vistas auditadas.', '');
  }

  if (critiques && Object.keys(critiques).length > 0) {
    lines.push('## Crítico Visual Multimodal (Gemini)', '');
    for (const [viewport, critique] of Object.entries(critiques)) {
      lines.push(`### Viewport: ${viewport}`);
      if (critique.status === 'ok') {
        lines.push(`_Modelo: ${critique.model} (${critique.endpoint})_`, '', critique.feedback, '');
      } else {
        lines.push(`_No disponible: ${critique.error}_`, '');
      }
    }
  }

  return `${lines.join('\n')}\n`;
}

function buildHtmlGalleryReport(auditData, critiques, visualOutDir) {
  const byView = new Map();
  for (const entry of auditData.results || []) {
    if (!byView.has(entry.viewId)) {
      byView.set(entry.viewId, { viewId: entry.viewId, title: entry.title, entries: [] });
    }
    byView.get(entry.viewId).entries.push(entry);
  }

  const viewSections = Array.from(byView.values())
    .map((group) => {
      const cols = group.entries
        .map((entry) => {
          const summary = summarizeDomEntry(entry);
          const absImg = resolveScreenshotPath(visualOutDir, entry);
          const relImg = absImg ? path.relative(visualOutDir, absImg).replace(/\\/g, '/') : '';
          const badge = summary.passed
            ? '<span class="badge ok">DOM OK</span>'
            : `<span class="badge warn">${summary.issues.length} alerta(s)</span>`;
          const issueList =
            summary.issues.length > 0
              ? `<ul class="issues">${summary.issues.map((i) => `<li>${escapeHtml(i)}</li>`).join('')}</ul>`
              : '<p class="muted">Sin defectos DOM detectados.</p>';
          return `
            <div class="shot-card">
              <div class="shot-head">
                <strong>${escapeHtml(entry.viewport)} (${entry.width}×${entry.height})</strong>
                ${badge}
              </div>
              ${relImg ? `<a href="${escapeHtml(relImg)}" target="_blank"><img src="${escapeHtml(relImg)}" alt="${escapeHtml(`${entry.viewId} ${entry.viewport}`)}" loading="lazy" /></a>` : '<p class="muted">Captura no encontrada</p>'}
              <div class="shot-meta">
                Overflow X: ${entry.horizontalOverflowPx}px · Console: ${(entry.consoleErrors || []).length} · ScrollWidth: ${entry.documentScrollWidth}px
              </div>
              ${issueList}
            </div>
          `;
        })
        .join('\n');

      return `
        <section class="view-section">
          <h2>${escapeHtml(group.viewId)} — ${escapeHtml(group.title)}</h2>
          <div class="shot-grid">${cols}</div>
        </section>
      `;
    })
    .join('\n');

  const criticSection =
    critiques && Object.keys(critiques).length > 0
      ? `
        <section class="critic-panel">
          <h2>Crítico Visual Multimodal (Gemini)</h2>
          ${Object.entries(critiques)
            .map(([vp, c]) =>
              c.status === 'ok'
                ? `<div class="critic-block"><h3>${escapeHtml(vp)} <small>(${escapeHtml(c.model)})</small></h3><pre>${escapeHtml(c.feedback)}</pre></div>`
                : `<div class="critic-block"><h3>${escapeHtml(vp)}</h3><p class="muted">No disponible: ${escapeHtml(c.error)}</p></div>`
            )
            .join('\n')}
        </section>
      `
      : '';

  return `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Visual QA Multi-Viewport — Atelier Antropometría</title>
  <style>
    body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; background: #f6f2e9; color: #1e1b16; }
    header { background: #1e1b16; color: #f6f2e9; padding: 22px 26px; border-bottom: 3px solid #8c6d32; }
    header h1 { margin: 0 0 6px; font-family: Georgia, serif; font-size: 1.5rem; }
    main { max-width: 1380px; margin: 0 auto; padding: 22px 20px 64px; }
    .view-section { margin-bottom: 30px; }
    .view-section h2 { font-family: Georgia, serif; font-size: 1.15rem; margin: 0 0 12px; border-bottom: 1px solid #dfd6c3; padding-bottom: 6px; }
    .shot-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 14px; }
    .shot-card { background: #fffdf8; border: 1px solid #dfd6c3; border-radius: 10px; padding: 12px; }
    .shot-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; }
    .shot-card img { width: 100%; border-radius: 6px; border: 1px solid #e6dfd0; display: block; background: #fff; }
    .shot-meta { font-family: ui-monospace, Consolas, monospace; font-size: 0.78rem; color: #625a4d; margin: 8px 0 6px; }
    .badge { padding: 2px 9px; border-radius: 999px; font-size: 0.75rem; font-weight: 700; }
    .badge.ok { background: #dcfae6; color: #067647; }
    .badge.warn { background: #fef0c7; color: #b54708; }
    .issues { margin: 6px 0 0; padding-left: 18px; color: #b42318; font-size: 0.85rem; }
    .muted { color: #625a4d; font-size: 0.85rem; margin: 4px 0 0; }
    .critic-panel { background: #fffdf8; border: 1px solid #dfd6c3; border-radius: 12px; padding: 18px; margin-bottom: 26px; }
    .critic-block pre { white-space: pre-wrap; font-family: inherit; background: #faf8f2; border: 1px solid #e6dfd0; padding: 12px; border-radius: 8px; font-size: 0.9rem; line-height: 1.5; }
  </style>
</head>
<body>
  <header>
    <h1>Atelier Antropometría — Galería de QA Visual Multi-Viewport</h1>
    <div>Generado: ${escapeHtml(auditData.generatedAt)} · ${(auditData.results || []).length} capturas (Instant Demo Mode)</div>
  </header>
  <main>
    ${criticSection}
    ${viewSections}
  </main>
</body>
</html>`;
}

function parseCliArgs(argv) {
  const flags = new Set(argv);
  return {
    rebuild: flags.has('--rebuild'),
    useCritic: flags.has('--critic'),
    strict: flags.has('--strict'),
  };
}

function runProcessAsync(command, args, options = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, options);
    child.on('error', reject);
    child.on('close', (code) => resolve(code ?? 1));
  });
}

async function runCli() {
  const opts = parseCliArgs(process.argv.slice(2));
  const repoRoot = DEFAULT_REPO_ROOT;
  const distDir = path.join(repoRoot, 'dist');
  const visualOutDir = path.join(repoRoot, '.reviews', 'visual-qa');
  fs.mkdirSync(visualOutDir, { recursive: true });

  if (opts.rebuild || !fs.existsSync(path.join(distDir, 'index.html'))) {
    console.log('[qa:visual] Compilando dist/ para QA visual offline...');
    const buildCode = await runProcessAsync('npm', ['run', 'build'], {
      cwd: repoRoot,
      stdio: 'inherit',
      shell: process.platform === 'win32',
      env: {
        ...process.env,
        REACT_APP_HASURA_GRAPHQL_URL: 'https://example.test/v1/graphql',
        REACT_APP_ENABLE_LOGIN: 'true',
        REACT_APP_BYPASS_LOGIN: 'false',
      },
    });
    if (buildCode !== 0) {
      process.exit(buildCode);
    }
  }

  const { server, baseUrl } = await startStaticServer(distDir);
  console.log(`[qa:visual] Servidor estático local activo en ${baseUrl}`);

  try {
    const cypressBin = path.join(repoRoot, 'node_modules', 'cypress', 'bin', 'cypress');
    const cypressCode = await runProcessAsync(
      process.execPath,
      [
        cypressBin,
        'run',
        '--config-file',
        path.join(repoRoot, 'cypress.visual.config.cjs'),
        '--config',
        `baseUrl=${baseUrl}`,
      ],
      {
        cwd: repoRoot,
        stdio: 'inherit',
      }
    );

    if (cypressCode !== 0) {
      console.error(`[qa:visual] Cypress finalizó con código ${cypressCode}`);
      process.exit(cypressCode);
    }
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }

  const auditPath = path.join(visualOutDir, 'dom-audit.json');
  if (!fs.existsSync(auditPath)) {
    throw new Error(`No se encontró ${auditPath} tras ejecutar Cypress Visual QA.`);
  }
  const auditData = JSON.parse(fs.readFileSync(auditPath, 'utf8'));

  let critiques = {};
  if (opts.useCritic) {
    const keys = loadGeminiApiKeyPool({ repoRoot });
    if (keys.length === 0) {
      console.warn('[qa:visual] --critic omitido: no se encontró GEMINI_API_KEY en el entorno o .env');
    } else {
      console.log('[qa:visual] Ejecutando crítico visual multimodal (Gemini) sobre las capturas...');
      critiques = await runGeminiVisualCritic({ repoRoot, visualOutDir, auditData });
    }
  }

  const mdReportPath = path.join(visualOutDir, 'report.md');
  const htmlReportPath = path.join(visualOutDir, 'report.html');
  fs.writeFileSync(mdReportPath, buildMarkdownReport(auditData, critiques, visualOutDir), 'utf8');
  fs.writeFileSync(htmlReportPath, buildHtmlGalleryReport(auditData, critiques, visualOutDir), 'utf8');

  const failingEntries = (auditData.results || []).filter((e) => !summarizeDomEntry(e).passed);
  console.log('\n=== Atelier Antropometría — QA Visual Completado ===');
  console.log(`Vistas auditadas: ${(auditData.results || []).length} | Con alertas DOM: ${failingEntries.length}`);
  console.log(`Reporte Markdown: ${mdReportPath}`);
  console.log(`Galería HTML:     ${htmlReportPath}`);

  if (opts.strict && failingEntries.length > 0) {
    process.exit(1);
  }
}

const invokedPath = process.argv[1] ? path.resolve(process.argv[1]) : '';
if (invokedPath === path.resolve(__filename)) {
  runCli().catch((err) => {
    console.error(`[qa:visual] Error fatal: ${err.message}`);
    process.exit(1);
  });
}
