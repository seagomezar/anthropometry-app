#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { analyzeRepositoryDiff, RISK_LAYERS } from './diffAnalyzer.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_REPO_ROOT = path.resolve(__dirname, '..', '..');

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function layerColorById(layerId) {
  const found = RISK_LAYERS.find((l) => l.id === layerId);
  return found ? found.color : '#475467';
}

export function renderArchitectureSvg(moduleGraph) {
  const nodes = moduleGraph?.nodes || [];
  const edges = moduleGraph?.edges || [];
  if (nodes.length === 0) {
    return '<p class="muted">No hay archivos modificados para graficar.</p>';
  }

  const cols = Math.min(4, Math.max(1, Math.ceil(Math.sqrt(nodes.length))));
  const nodeW = 210;
  const nodeH = 68;
  const gapX = 48;
  const gapY = 54;
  const padX = 28;
  const padY = 28;

  const positions = new Map();
  nodes.forEach((node, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const x = padX + col * (nodeW + gapX);
    const y = padY + row * (nodeH + gapY);
    positions.set(node.id, { x, y, cx: x + nodeW / 2, cy: y + nodeH / 2 });
  });

  const rows = Math.ceil(nodes.length / cols);
  const svgW = padX * 2 + cols * nodeW + Math.max(0, cols - 1) * gapX;
  const svgH = padY * 2 + rows * nodeH + Math.max(0, rows - 1) * gapY;

  const edgeMarkup = edges
    .map((edge) => {
      const from = positions.get(edge.from);
      const to = positions.get(edge.to);
      if (!from || !to) return '';
      const midX = (from.cx + to.cx) / 2;
      const midY = (from.cy + to.cy) / 2 - 18;
      return `
        <path d="M ${from.cx} ${from.cy} Q ${midX} ${midY} ${to.cx} ${to.cy}"
          fill="none" stroke="#8a7a5c" stroke-opacity="0.55"
          stroke-width="${Math.min(4, 1.3 + edge.weight * 0.4)}"
          marker-end="url(#arrow)" />
        <title>${escapeHtml(edge.from)} → ${escapeHtml(edge.to)} (${edge.weight} imports)</title>
      `;
    })
    .join('\n');

  const nodeMarkup = nodes
    .map((node) => {
      const pos = positions.get(node.id);
      const accent = node.referencedOnly ? '#667085' : layerColorById(node.highestLayerId);
      const dash = node.referencedOnly ? 'stroke-dasharray="5 4"' : '';
      const statsText = node.referencedOnly
        ? 'referenciado (sin cambios)'
        : `${node.fileCount} arch · +${node.additions} / -${node.deletions}`;

      return `
        <g class="graph-node" data-module="${escapeHtml(node.id)}" style="cursor:pointer">
          <rect x="${pos.x}" y="${pos.y}" width="${nodeW}" height="${nodeH}" rx="10"
            fill="${node.referencedOnly ? '#f8f5ef' : '#fffdf8'}"
            stroke="${accent}" stroke-width="2" ${dash} />
          <rect x="${pos.x}" y="${pos.y}" width="6" height="${nodeH}" rx="3" fill="${accent}" />
          <text x="${pos.x + 16}" y="${pos.y + 27}" font-size="12.5" font-weight="700" fill="#1e1b16">
            ${escapeHtml(node.id.length > 24 ? `${node.id.slice(0, 23)}…` : node.id)}
          </text>
          <text x="${pos.x + 16}" y="${pos.y + 48}" font-size="11" fill="#5d5548" font-family="ui-monospace, Consolas, monospace">
            ${escapeHtml(statsText)}
          </text>
        </g>
      `;
    })
    .join('\n');

  return `
    <svg viewBox="0 0 ${svgW} ${svgH}" width="100%" role="img" aria-label="Mapa de impacto por módulo" style="max-height:520px;display:block">
      <defs>
        <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#8a7a5c" />
        </marker>
      </defs>
      ${edgeMarkup}
      ${nodeMarkup}
    </svg>
  `;
}

function renderDiffHtml(patchText) {
  if (!patchText) {
    return '<div class="diff-empty">Sin vista previa de diff (archivo binario, lockfile o sin parches textuales).</div>';
  }
  return patchText
    .split(/\r?\n/)
    .map((line) => {
      let cls = 'diff-ctx';
      if (line.startsWith('+++') || line.startsWith('---') || line.startsWith('diff --git') || line.startsWith('index ')) {
        cls = 'diff-meta';
      } else if (line.startsWith('@@')) {
        cls = 'diff-hunk';
      } else if (line.startsWith('+')) {
        cls = 'diff-add';
      } else if (line.startsWith('-')) {
        cls = 'diff-del';
      }
      return `<div class="${cls}">${escapeHtml(line || ' ')}</div>`;
    })
    .join('');
}

export function renderWalkthroughHtml(analysis) {
  const { totals, range, commits, layers, moduleGraph, i18nAudit, generatedAt } = analysis;

  const riskBadgeClass = {
    CRITICAL: 'risk-critical',
    HIGH: 'risk-high',
    MEDIUM: 'risk-medium',
    LOW: 'risk-low',
  }[totals.riskLevel] || 'risk-low';

  const i18nBadge =
    i18nAudit && !i18nAudit.error
      ? i18nAudit.passed
        ? '<span class="pill pill-ok">i18n OK (es/en)</span>'
        : `<span class="pill pill-warn">i18n: ${i18nAudit.totals.unresolvedInCodeCount} claves sin definir · ${i18nAudit.totals.missingInEnCount + i18nAudit.totals.missingInEsCount} paridad</span>`
      : '<span class="pill pill-muted">i18n sin auditar</span>';

  const layerSectionsHtml = layers
    .map((layer) => {
      const cards =
        layer.files.length === 0
          ? '<p class="muted">Sin cambios en esta capa.</p>'
          : layer.files
              .map((file) => {
                const maxBar = Math.max(1, file.additions + file.deletions);
                const addPct = Math.round((file.additions / maxBar) * 100);
                const delPct = 100 - addPct;
                const symbolsHtml =
                  file.touchedSymbols.length > 0
                    ? `<div class="symbols">${file.touchedSymbols
                        .map((s) => `<span class="sym">${escapeHtml(s)}</span>`)
                        .join('')}</div>`
                    : '';
                return `
                  <article class="file-card"
                    data-layer="${escapeHtml(layer.id)}"
                    data-module="${escapeHtml(file.moduleGroup)}"
                    data-path="${escapeHtml(file.path.toLowerCase())}">
                    <div class="file-head">
                      <label class="check-wrap">
                        <input type="checkbox" class="file-check" data-file="${escapeHtml(file.path)}" />
                        <span class="status-badge status-${escapeHtml(file.status[0] || 'M')}">${escapeHtml(file.status)}</span>
                        <code class="file-path">${escapeHtml(file.path)}</code>
                      </label>
                      <div class="file-stats">
                        <span class="module-tag">${escapeHtml(file.moduleGroup)}</span>
                        <span class="stat-add">+${file.additions}</span>
                        <span class="stat-del">-${file.deletions}</span>
                      </div>
                    </div>
                    <p class="file-summary">${escapeHtml(file.summary)}</p>
                    <div class="churn-bar" aria-hidden="true">
                      <span style="width:${addPct}%" class="bar-add"></span>
                      <span style="width:${delPct}%" class="bar-del"></span>
                    </div>
                    ${symbolsHtml}
                    <details class="diff-details">
                      <summary>Ver diff unificado</summary>
                      <div class="diff-box">${renderDiffHtml(file.patch)}</div>
                    </details>
                  </article>
                `;
              })
              .join('\n');

      return `
        <section class="layer-section" data-layer-section="${escapeHtml(layer.id)}">
          <div class="layer-header" style="border-left: 5px solid ${layer.color}">
            <div>
              <h2>${escapeHtml(layer.name)}</h2>
              <p class="muted">${escapeHtml(layer.description)}</p>
            </div>
            <div class="layer-meta">
              <span class="pill" style="background:${layer.color}18;color:${layer.color};border:1px solid ${layer.color}44">${escapeHtml(layer.severity)}</span>
              <span>${layer.fileCount} archivos</span>
              <span class="stat-add">+${layer.additions}</span>
              <span class="stat-del">-${layer.deletions}</span>
            </div>
          </div>
          <div class="file-grid">${cards}</div>
        </section>
      `;
    })
    .join('\n');

  const commitsHtml =
    commits.length === 0
      ? '<p class="muted">Sin commits listados en el rango.</p>'
      : `<ul class="commit-list">${commits
          .map(
            (c) =>
              `<li><code>${escapeHtml(c.hash)}</code> <span class="commit-date">${escapeHtml(c.date)}</span> <strong>${escapeHtml(c.subject)}</strong> <span class="muted">(${escapeHtml(c.author)})</span></li>`
          )
          .join('')}</ul>`;

  const i18nPanelHtml =
    i18nAudit && !i18nAudit.error && !i18nAudit.passed
      ? `
        <section class="panel warn-panel">
          <h2>Alertas de Paridad i18n (es / en)</h2>
          <p class="muted">Detectadas automáticamente por <code>npm run review:i18n</code>:</p>
          <ul class="i18n-list">
            ${i18nAudit.unresolvedInCode
              .map(
                (item) =>
                  `<li><code>${escapeHtml(item.key)}</code> falta en <strong>${escapeHtml(item.missingIn.join(', '))}</strong> — <span class="muted">${escapeHtml(item.locations.join(', '))}</span></li>`
              )
              .join('')}
            ${i18nAudit.missingInEn
              .map((k) => `<li><code>${escapeHtml(k)}</code> presente en <code>es.js</code> pero ausente en <code>en.js</code></li>`)
              .join('')}
            ${i18nAudit.missingInEs
              .map((k) => `<li><code>${escapeHtml(k)}</code> presente en <code>en.js</code> pero ausente en <code>es.js</code></li>`)
              .join('')}
          </ul>
        </section>
      `
      : '';

  return `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Repo Walkthrough — ${escapeHtml(range.label)} · Atelier Antropometría</title>
  <style>
    :root {
      --bg: #f6f2e9;
      --paper: #fffdf8;
      --ink: #1e1b16;
      --muted: #625a4d;
      --border: #dfd6c3;
      --brass: #8c6d32;
      --add: #067647;
      --del: #b42318;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: var(--bg);
      color: var(--ink);
      line-height: 1.5;
    }
    header {
      background: #1e1b16;
      color: #f6f2e9;
      padding: 24px 28px;
      border-bottom: 3px solid var(--brass);
    }
    header h1 { margin: 0 0 6px; font-size: 1.55rem; font-family: Georgia, serif; }
    .header-meta { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; font-size: 0.9rem; color: #dcd2be; }
    main { max-width: 1260px; margin: 0 auto; padding: 24px 20px 64px; }
    .kpi-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 12px; margin-bottom: 20px; }
    .kpi { background: var(--paper); border: 1px solid var(--border); border-radius: 10px; padding: 14px 16px; }
    .kpi-label { font-size: 0.78rem; text-transform: uppercase; letter-spacing: 0.05em; color: var(--muted); }
    .kpi-val { font-size: 1.45rem; font-weight: 700; margin-top: 4px; font-family: ui-monospace, Consolas, monospace; }
    .panel { background: var(--paper); border: 1px solid var(--border); border-radius: 12px; padding: 18px 20px; margin-bottom: 20px; }
    .panel h2 { margin: 0 0 10px; font-size: 1.1rem; font-family: Georgia, serif; }
    .warn-panel { border-color: #f0b429; background: #fffbf0; }
    .controls { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; margin-bottom: 18px; position: sticky; top: 0; background: var(--bg); padding: 10px 0; z-index: 10; border-bottom: 1px solid var(--border); }
    .controls input[type="search"] { flex: 1 1 260px; padding: 9px 12px; border: 1px solid var(--border); border-radius: 8px; background: var(--paper); font-size: 0.95rem; }
    .filter-btn { border: 1px solid var(--border); background: var(--paper); color: var(--ink); padding: 7px 12px; border-radius: 999px; cursor: pointer; font-size: 0.84rem; font-weight: 600; }
    .filter-btn.active { background: #1e1b16; color: #fffdf8; border-color: #1e1b16; }
    .pill { display: inline-block; padding: 3px 10px; border-radius: 999px; font-size: 0.78rem; font-weight: 700; }
    .pill-ok { background: #dcfae6; color: #067647; }
    .pill-warn { background: #fef0c7; color: #b54708; }
    .pill-muted { background: #ece6d8; color: #5d5548; }
    .risk-critical { background: #fee4e2; color: #b42318; }
    .risk-high { background: #fef0c7; color: #b54708; }
    .risk-medium { background: #dbeafe; color: #175cd3; }
    .risk-low { background: #dcfae6; color: #067647; }
    .layer-section { margin-bottom: 26px; }
    .layer-header { display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 12px; background: var(--paper); border: 1px solid var(--border); border-radius: 10px; padding: 14px 16px; margin-bottom: 12px; }
    .layer-header h2 { margin: 0 0 4px; font-size: 1.08rem; font-family: Georgia, serif; }
    .layer-meta { display: flex; gap: 10px; align-items: center; font-family: ui-monospace, Consolas, monospace; font-size: 0.85rem; }
    .file-grid { display: grid; gap: 10px; }
    .file-card { background: var(--paper); border: 1px solid var(--border); border-radius: 10px; padding: 12px 15px; transition: opacity 0.15s ease; }
    .file-card.reviewed { opacity: 0.62; background: #f8f6f0; }
    .file-head { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; }
    .check-wrap { display: flex; align-items: center; gap: 8px; cursor: pointer; }
    .file-path { font-size: 0.9rem; font-weight: 600; word-break: break-all; }
    .file-stats { display: flex; gap: 8px; align-items: center; font-family: ui-monospace, Consolas, monospace; font-size: 0.84rem; }
    .module-tag { background: #efe9dc; color: #473f31; padding: 2px 8px; border-radius: 6px; font-size: 0.76rem; font-family: sans-serif; }
    .status-badge { display: inline-block; min-width: 22px; text-align: center; padding: 1px 6px; border-radius: 5px; font-size: 0.75rem; font-weight: 700; font-family: ui-monospace, Consolas, monospace; }
    .status-A { background: #dcfae6; color: #067647; }
    .status-M { background: #dbeafe; color: #175cd3; }
    .status-D { background: #fee4e2; color: #b42318; }
    .status-R { background: #fef0c7; color: #b54708; }
    .stat-add { color: var(--add); font-weight: 700; }
    .stat-del { color: var(--del); font-weight: 700; }
    .file-summary { margin: 6px 0 8px; color: var(--muted); font-size: 0.9rem; }
    .churn-bar { display: flex; height: 5px; border-radius: 99px; overflow: hidden; background: #e8e1d1; margin-bottom: 8px; }
    .bar-add { background: #16a34a; }
    .bar-del { background: #dc2626; }
    .symbols { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 8px; }
    .sym { background: #f3efe5; border: 1px solid var(--border); padding: 1px 7px; border-radius: 5px; font-size: 0.76rem; font-family: ui-monospace, Consolas, monospace; }
    .diff-details summary { cursor: pointer; font-size: 0.84rem; color: var(--brass); font-weight: 600; }
    .diff-box { margin-top: 8px; max-height: 440px; overflow: auto; border: 1px solid var(--border); border-radius: 8px; font-family: ui-monospace, Consolas, monospace; font-size: 0.78rem; line-height: 1.45; background: #faf8f2; }
    .diff-box > div { padding: 0 10px; white-space: pre; }
    .diff-add { background: #e6f7ed; color: #05502f; }
    .diff-del { background: #fdecec; color: #8c1810; }
    .diff-hunk { background: #edf2ff; color: #1d4ed8; font-weight: 700; padding-top: 3px; padding-bottom: 3px; }
    .diff-meta { color: #7a7060; }
    .diff-empty { padding: 12px; color: var(--muted); font-style: italic; }
    .commit-list, .i18n-list { margin: 0; padding-left: 18px; font-size: 0.88rem; }
    .commit-list li, .i18n-list li { margin-bottom: 5px; }
    .commit-date { color: var(--muted); font-family: ui-monospace, Consolas, monospace; font-size: 0.82rem; }
    .muted { color: var(--muted); margin: 0; }
    .progress-pill { font-family: ui-monospace, Consolas, monospace; font-size: 0.82rem; color: var(--muted); }
  </style>
</head>
<body>
  <header>
    <h1>Atelier Antropometría — Repo Walkthrough Interactivo</h1>
    <div class="header-meta">
      <span>Rango: <code>${escapeHtml(range.label)}</code></span>
      <span class="pill ${riskBadgeClass}">Riesgo: ${escapeHtml(totals.riskLevel)}</span>
      ${i18nBadge}
      <span>Generado: ${escapeHtml(generatedAt)}</span>
    </div>
  </header>

  <main>
    <div class="kpi-grid">
      <div class="kpi"><div class="kpi-label">Commits</div><div class="kpi-val">${totals.commits}</div></div>
      <div class="kpi"><div class="kpi-label">Archivos modificados</div><div class="kpi-val">${totals.files}</div></div>
      <div class="kpi"><div class="kpi-label">Líneas añadidas</div><div class="kpi-val stat-add">+${totals.additions}</div></div>
      <div class="kpi"><div class="kpi-label">Líneas eliminadas</div><div class="kpi-val stat-del">-${totals.deletions}</div></div>
      <div class="kpi"><div class="kpi-label">Código vs Tests</div><div class="kpi-val">${totals.sourceFilesTouched} / ${totals.testFilesTouched}</div></div>
    </div>

    ${i18nPanelHtml}

    <section class="panel">
      <h2>Mapa de Arquitectura e Impacto (clic en un módulo para filtrar)</h2>
      ${renderArchitectureSvg(moduleGraph)}
    </section>

    <section class="panel">
      <details>
        <summary style="cursor:pointer;font-weight:700">Commits incluidos (${commits.length})</summary>
        <div style="margin-top:10px">${commitsHtml}</div>
      </details>
    </section>

    <div class="controls">
      <input type="search" id="searchInput" placeholder="Filtrar por ruta, módulo o símbolo..." aria-label="Filtrar archivos" />
      <button class="filter-btn active" data-filter="all">Todas las capas</button>
      ${layers
        .map(
          (l) =>
            `<button class="filter-btn" data-filter="${escapeHtml(l.id)}">${escapeHtml(l.severity)} (${l.fileCount})</button>`
        )
        .join('')}
      <button class="filter-btn" id="clearModuleBtn" style="display:none">Quitar filtro de módulo</button>
      <span class="progress-pill" id="reviewProgress">0 / ${totals.files} revisados</span>
    </div>

    ${layerSectionsHtml}
  </main>

  <script>
    (function () {
      const storageKey = 'atelier_walkthrough_checked_' + ${JSON.stringify(range.label)};
      const saved = new Set(JSON.parse(localStorage.getItem(storageKey) || '[]'));
      let activeLayer = 'all';
      let activeModule = '';

      const cards = Array.from(document.querySelectorAll('.file-card'));
      const sections = Array.from(document.querySelectorAll('.layer-section'));
      const searchInput = document.getElementById('searchInput');
      const progressEl = document.getElementById('reviewProgress');
      const clearModuleBtn = document.getElementById('clearModuleBtn');

      function updateProgress() {
        const checkedCount = cards.filter((c) => c.querySelector('.file-check')?.checked).length;
        progressEl.textContent = checkedCount + ' / ' + cards.length + ' revisados';
      }

      function applyFilters() {
        const q = (searchInput.value || '').trim().toLowerCase();
        for (const card of cards) {
          const layerOk = activeLayer === 'all' || card.dataset.layer === activeLayer;
          const moduleOk = !activeModule || card.dataset.module === activeModule;
          const searchOk = !q || card.dataset.path.includes(q) || card.textContent.toLowerCase().includes(q);
          card.style.display = layerOk && moduleOk && searchOk ? '' : 'none';
        }
        for (const sec of sections) {
          const visibleCards = sec.querySelectorAll('.file-card:not([style*="display: none"])').length;
          sec.style.display = activeLayer === 'all' || sec.dataset.layerSection === activeLayer
            ? (visibleCards > 0 || !q && !activeModule ? '' : 'none')
            : 'none';
        }
        clearModuleBtn.style.display = activeModule ? '' : 'none';
        clearModuleBtn.textContent = activeModule ? 'Módulo: ' + activeModule + ' ×' : '';
      }

      for (const card of cards) {
        const cb = card.querySelector('.file-check');
        if (!cb) continue;
        if (saved.has(cb.dataset.file)) {
          cb.checked = true;
          card.classList.add('reviewed');
        }
        cb.addEventListener('change', () => {
          if (cb.checked) saved.add(cb.dataset.file);
          else saved.delete(cb.dataset.file);
          card.classList.toggle('reviewed', cb.checked);
          localStorage.setItem(storageKey, JSON.stringify(Array.from(saved)));
          updateProgress();
        });
      }

      document.querySelectorAll('.filter-btn[data-filter]').forEach((btn) => {
        btn.addEventListener('click', () => {
          document.querySelectorAll('.filter-btn[data-filter]').forEach((b) => b.classList.remove('active'));
          btn.classList.add('active');
          activeLayer = btn.dataset.filter;
          applyFilters();
        });
      });

      document.querySelectorAll('.graph-node').forEach((node) => {
        node.addEventListener('click', () => {
          activeModule = activeModule === node.dataset.module ? '' : node.dataset.module;
          applyFilters();
        });
      });

      clearModuleBtn.addEventListener('click', () => {
        activeModule = '';
        applyFilters();
      });

      searchInput.addEventListener('input', applyFilters);
      updateProgress();
    })();
  </script>
</body>
</html>`;
}

function parseCliArgs(argv) {
  const opts = {
    baseRef: null,
    headRef: null,
    outDir: path.join(DEFAULT_REPO_ROOT, '.reviews'),
    asJsonOnly: false,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--base' && argv[i + 1]) {
      opts.baseRef = argv[++i];
    } else if (arg === '--head' && argv[i + 1]) {
      opts.headRef = argv[++i];
    } else if (arg === '--out-dir' && argv[i + 1]) {
      opts.outDir = path.resolve(argv[++i]);
    } else if (arg === '--json') {
      opts.asJsonOnly = true;
    }
  }
  return opts;
}

function runCli() {
  const opts = parseCliArgs(process.argv.slice(2));
  const analysis = analyzeRepositoryDiff(DEFAULT_REPO_ROOT, {
    baseRef: opts.baseRef,
    headRef: opts.headRef,
    includePatches: true,
  });

  fs.mkdirSync(opts.outDir, { recursive: true });
  const htmlPath = path.join(opts.outDir, 'walkthrough.html');
  const jsonPath = path.join(opts.outDir, 'walkthrough.json');

  // Persist lightweight JSON summary (without bulky raw patches) for fast agent inspection
  const compactJson = {
    ...analysis,
    layers: analysis.layers.map((layer) => ({
      ...layer,
      files: layer.files.map(({ patch: _patch, ...rest }) => rest),
    })),
  };

  fs.writeFileSync(jsonPath, `${JSON.stringify(compactJson, null, 2)}\n`, 'utf8');
  fs.writeFileSync(htmlPath, renderWalkthroughHtml(analysis), 'utf8');

  if (opts.asJsonOnly) {
    console.log(JSON.stringify(compactJson, null, 2));
    return;
  }

  console.log('\n=== Atelier Antropometría — Repo Walkthrough Generado ===');
  console.log(`Rango: ${analysis.range.label} | Riesgo global: ${analysis.totals.riskLevel}`);
  console.log(
    `Commits: ${analysis.totals.commits} | Archivos: ${analysis.totals.files} (+${analysis.totals.additions} / -${analysis.totals.deletions})`
  );
  for (const layer of analysis.layers) {
    console.log(
      `  - [${layer.severity}] ${layer.name}: ${layer.fileCount} archivos (+${layer.additions} / -${layer.deletions})`
    );
  }
  if (analysis.i18nAudit && !analysis.i18nAudit.error) {
    console.log(
      `  - Paridad i18n: ${analysis.i18nAudit.passed ? 'OK' : `${analysis.i18nAudit.totals.unresolvedInCodeCount} claves sin definir`}`
    );
  }
  console.log(`\nHTML interactivo: ${htmlPath}`);
  console.log(`Resumen JSON:     ${jsonPath}`);
}

const invokedPath = process.argv[1] ? path.resolve(process.argv[1]) : '';
if (invokedPath === path.resolve(__filename)) {
  runCli();
}
