import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { auditI18n } from './checkI18n.mjs';

export const RISK_LAYERS = Object.freeze([
  {
    id: 'layer-1-clinical-security',
    name: 'Capa 1 — Motor Clínico & Seguridad',
    severity: 'CRITICAL',
    color: '#b42318',
    description:
      'Cálculos ISAK/Kerr/Heath-Carter, autenticación PBKDF2/HMAC, aislamiento RLS, Cloudflare Auth Worker y frontera de variables de entorno.',
  },
  {
    id: 'layer-2-data-i18n',
    name: 'Capa 2 — Datos, Estado e i18n',
    severity: 'HIGH',
    color: '#b54708',
    description:
      'DataProviders (Hasura + Instant Demo), feature flags, diccionarios bilingües es/en y configuración de módulos.',
  },
  {
    id: 'layer-3-ui-visual',
    name: 'Capa 3 — UI, Gráficos, PDF y Voz',
    severity: 'MEDIUM',
    color: '#175cd3',
    description:
      'Componentes React-Admin/MUI v9, tema vintage, Chart.js, Somatocarta SVG, PDF A4 y asistente de dictado por voz.',
  },
  {
    id: 'layer-4-tests-tooling',
    name: 'Capa 4 — Pruebas, Scripts, Docs y CI',
    severity: 'LOW',
    color: '#067647',
    description:
      'Suites Vitest, simulación PBT/Diferencial, E2E Cypress, tooling de revisión, CI/CD y documentación.',
  },
]);

const MODULE_RULES = [
  { group: 'Auth Worker', test: (p) => p.startsWith('workers/auth-gateway/') },
  { group: 'VoiceAssistant', test: (p) => p.includes('/VoiceAssistant/') },
  { group: 'Measurements & PDF', test: (p) => p.startsWith('src/Components/Measurements/') },
  { group: 'Results & Somatocarta', test: (p) => p.startsWith('src/Components/Results/') },
  { group: 'Reference Somatotypes', test: (p) => p.startsWith('src/Components/ReferencedSomatotype/') },
  { group: 'Users & CSV Import', test: (p) => p.startsWith('src/Components/Users/') },
  { group: 'Nutritionists & Profile', test: (p) => p.startsWith('src/Components/Nutritionist/') || p.startsWith('src/Components/Profile/') },
  { group: 'Login, Tour & Shell', test: (p) => /^src\/Components\/(Login|Layout|Tour|Settings|Empty)\//.test(p) || p === 'src/App.jsx' || p === 'index.html' },
  { group: 'Charts & Theme', test: (p) => /^src\/Components\/(BarChart|LineChart|LineChartField|PieChart|PolarChart|ScatterChart|Separator|TimeField)\//.test(p) || p.startsWith('src/theme/') },
  { group: 'Providers & ISAK Engine', test: (p) => p.startsWith('src/Providers/') || p.startsWith('src/Utils/') || p.startsWith('src/config/') },
  { group: 'PBT & Cypress E2E', test: (p) => p.startsWith('src/e2e-simulation/') || p.startsWith('cypress/') },
  { group: 'Tooling, CI & Governance', test: (p) => p.startsWith('scripts/') || p.startsWith('.github/') || p.startsWith('.gemini/') || p.startsWith('.agents/') || p === 'package.json' || p === 'vite.config.js' || p === 'eslint.config.js' },
];

export function classifyFileLayer(filePath) {
  const p = filePath.replace(/\\/g, '/');

  const isTest =
    /\.test\.|\.spec\.|\.cy\./i.test(p) ||
    p.startsWith('cypress/') ||
    p.startsWith('src/e2e-simulation/') ||
    p === 'src/setupTests.js';

  if (isTest) return 'layer-4-tests-tooling';

  if (
    /^src\/Providers\/(retultsProvider|authProvider|byPassAuthProvider)\.js$/.test(p) ||
    p.startsWith('src/Utils/cryptoUtils') ||
    p.startsWith('workers/auth-gateway/src/') ||
    p === 'vite.config.js' ||
    p.startsWith('scripts/apply-hasura') ||
    p === '.env.example'
  ) {
    return 'layer-1-clinical-security';
  }

  if (
    p.startsWith('src/Providers/') ||
    p.startsWith('src/config/') ||
    p.startsWith('scripts/configure-features')
  ) {
    return 'layer-2-data-i18n';
  }

  if (
    p.startsWith('src/Components/') ||
    p.startsWith('src/theme/') ||
    p === 'src/App.jsx' ||
    p === 'src/index.jsx' ||
    p === 'src/index.css' ||
    p === 'index.html' ||
    p.startsWith('public/')
  ) {
    return 'layer-3-ui-visual';
  }

  return 'layer-4-tests-tooling';
}

export function classifyModuleGroup(filePath) {
  const p = filePath.replace(/\\/g, '/');
  for (const rule of MODULE_RULES) {
    if (rule.test(p)) return rule.group;
  }
  return 'Docs & Root';
}

function runGit(repoRoot, args, { allowFail = false } = {}) {
  try {
    return execFileSync('git', ['-c', 'core.quotePath=false', ...args], {
      cwd: repoRoot,
      encoding: 'utf8',
      maxBuffer: 32 * 1024 * 1024,
      stdio: ['ignore', 'pipe', 'pipe'],
    }).trimEnd();
  } catch (err) {
    if (allowFail) return '';
    const stderr = err?.stderr ? String(err.stderr).trim() : err.message;
    throw new Error(`git ${args.join(' ')} failed: ${stderr}`);
  }
}

export function resolveDiffRange(repoRoot, { baseRef = null, headRef = null } = {}) {
  if (baseRef) {
    const head = headRef || 'HEAD';
    return {
      mode: 'range',
      baseRef,
      headRef: head,
      label: `${baseRef}..${head}`,
      diffArgs: [`${baseRef}...${head}`],
      logArgs: [`${baseRef}..${head}`],
    };
  }

  const hasOriginMain = runGit(repoRoot, ['rev-parse', '--verify', 'origin/main'], { allowFail: true });
  if (hasOriginMain) {
    const aheadCount = Number(
      runGit(repoRoot, ['rev-list', '--count', 'origin/main..HEAD'], { allowFail: true }) || '0'
    );
    if (aheadCount > 0) {
      return {
        mode: 'range',
        baseRef: 'origin/main',
        headRef: 'HEAD',
        label: 'origin/main..HEAD',
        diffArgs: ['origin/main...HEAD'],
        logArgs: ['origin/main..HEAD'],
      };
    }
  }

  const workingDirty = runGit(repoRoot, ['status', '--porcelain'], { allowFail: true });
  if (workingDirty.length > 0) {
    return {
      mode: 'working-tree',
      baseRef: 'HEAD',
      headRef: 'WORKTREE',
      label: 'HEAD..WORKTREE',
      diffArgs: ['HEAD'],
      logArgs: ['-n', '5'],
    };
  }

  return {
    mode: 'range',
    baseRef: 'HEAD~1',
    headRef: 'HEAD',
    label: 'HEAD~1..HEAD',
    diffArgs: ['HEAD~1..HEAD'],
    logArgs: ['HEAD~1..HEAD'],
  };
}

export function extractTouchedSymbolsFromPatch(patchText) {
  const symbols = new Set();
  if (!patchText) return [];

  for (const line of patchText.split(/\r?\n/)) {
    const hunkMatch = line.match(/^@@[^@]+@@\s+(.+)$/);
    if (hunkMatch) {
      const ctx = hunkMatch[1].trim();
      const fnMatch = ctx.match(/(?:function|class|const|let|export\s+(?:default\s+)?function)\s+([A-Za-z0-9_$]+)/);
      if (fnMatch) symbols.add(fnMatch[1]);
    }
    const declMatch = line.match(
      /^\+\s*(?:export\s+(?:default\s+)?)?(?:async\s+)?(?:function|class|const)\s+([A-Za-z0-9_$]+)\s*(?:=|\()/
    );
    if (declMatch && declMatch[1].length > 2) {
      symbols.add(declMatch[1]);
    }
    if (symbols.size >= 8) break;
  }

  return Array.from(symbols);
}

export function buildOneLineSummary({ status, filePath, moduleGroup, additions, deletions, touchedSymbols }) {
  const verbMap = {
    A: 'Añade',
    M: 'Modifica',
    D: 'Elimina',
    R: 'Renombra/ajusta',
  };
  const verb = verbMap[status?.[0]] || 'Actualiza';
  const baseName = path.basename(filePath);
  const symbolPart =
    touchedSymbols.length > 0 ? ` (${touchedSymbols.slice(0, 3).join(', ')})` : '';
  return `${verb} ${baseName} en ${moduleGroup}${symbolPart} [+${additions}/-${deletions}].`;
}

export function extractLocalImports(repoRoot, relFilePath) {
  const absPath = path.join(repoRoot, relFilePath);
  if (!fs.existsSync(absPath)) return [];
  if (!/\.(js|jsx|mjs|cjs|ts|tsx)$/i.test(relFilePath)) return [];

  let content = '';
  try {
    content = fs.readFileSync(absPath, 'utf8');
  } catch {
    return [];
  }

  const imports = new Set();
  const importRegex = /(?:import\s+[\s\S]*?from\s+|import\s*\(|require\s*\()\s*['"](\.[^'"]+)['"]/g;
  const dir = path.dirname(relFilePath).replace(/\\/g, '/');

  let match;
  while ((match = importRegex.exec(content)) !== null) {
    const spec = match[1];
    const resolvedBase = path.posix.normalize(path.posix.join(dir, spec));
    const candidates = [
      resolvedBase,
      `${resolvedBase}.js`,
      `${resolvedBase}.jsx`,
      `${resolvedBase}.mjs`,
      `${resolvedBase}/index.js`,
      `${resolvedBase}/index.jsx`,
    ];
    for (const candidate of candidates) {
      if (fs.existsSync(path.join(repoRoot, candidate))) {
        imports.add(candidate);
        break;
      }
    }
  }
  return Array.from(imports);
}

export function computeOverallRisk(layersMap, totalChurn) {
  const criticalFiles = layersMap.get('layer-1-clinical-security')?.length || 0;
  const highFiles = layersMap.get('layer-2-data-i18n')?.length || 0;
  if (criticalFiles > 0) return 'CRITICAL';
  if (highFiles > 0 || totalChurn >= 2500) return 'HIGH';
  if (totalChurn >= 500) return 'MEDIUM';
  return 'LOW';
}

export function analyzeRepositoryDiff(
  repoRoot,
  { baseRef = null, headRef = null, includePatches = true, maxPatchCharsPerFile = 18000 } = {}
) {
  const range = resolveDiffRange(repoRoot, { baseRef, headRef });

  const nameStatusRaw = runGit(repoRoot, ['diff', '--name-status', ...range.diffArgs], { allowFail: true });
  const numstatRaw = runGit(repoRoot, ['diff', '--numstat', ...range.diffArgs], { allowFail: true });
  const commitsRaw = runGit(
    repoRoot,
    ['log', '--pretty=format:%h%x1f%ad%x1f%an%x1f%s', '--date=short', ...range.logArgs],
    { allowFail: true }
  );

  const commits = commitsRaw
    ? commitsRaw.split(/\r?\n/).filter(Boolean).map((line) => {
        const [hash, date, author, subject] = line.split('\x1f');
        return { hash, date, author, subject };
      })
    : [];

  const statusByFile = new Map();
  for (const line of nameStatusRaw.split(/\r?\n/).filter(Boolean)) {
    const parts = line.split('\t');
    const code = parts[0];
    const targetFile = parts.length >= 3 ? parts[2] : parts[1];
    statusByFile.set(targetFile.replace(/\\/g, '/'), code);
  }

  const files = [];
  for (const line of numstatRaw.split(/\r?\n/).filter(Boolean)) {
    const parts = line.split('\t');
    if (parts.length < 3) continue;
    const rawAdd = parts[0];
    const rawDel = parts[1];
    const filePath = parts.slice(2).join('\t').replace(/\\/g, '/');
    const binary = rawAdd === '-' || rawDel === '-';
    const additions = binary ? 0 : Number(rawAdd) || 0;
    const deletions = binary ? 0 : Number(rawDel) || 0;
    const status = statusByFile.get(filePath) || 'M';
    const layerId = classifyFileLayer(filePath);
    const moduleGroup = classifyModuleGroup(filePath);

    let patch = '';
    if (includePatches && !binary && filePath !== 'package-lock.json') {
      const rawPatch = runGit(repoRoot, ['diff', '-U3', ...range.diffArgs, '--', filePath], {
        allowFail: true,
      });
      patch =
        rawPatch.length > maxPatchCharsPerFile
          ? `${rawPatch.slice(0, maxPatchCharsPerFile)}\n... [diff truncado tras ${maxPatchCharsPerFile} caracteres] ...`
          : rawPatch;
    }

    const touchedSymbols = extractTouchedSymbolsFromPatch(patch);
    const localImports = extractLocalImports(repoRoot, filePath);

    files.push({
      path: filePath,
      status,
      binary,
      additions,
      deletions,
      churn: additions + deletions,
      layerId,
      moduleGroup,
      touchedSymbols,
      localImports,
      summary: buildOneLineSummary({
        status,
        filePath,
        moduleGroup,
        additions,
        deletions,
        touchedSymbols,
      }),
      patch,
    });
  }

  // Sort files inside layers by highest churn first
  files.sort((a, b) => b.churn - a.churn || a.path.localeCompare(b.path));

  const layersMap = new Map(RISK_LAYERS.map((layer) => [layer.id, []]));
  for (const f of files) {
    layersMap.get(f.layerId).push(f);
  }

  const layers = RISK_LAYERS.map((meta) => {
    const layerFiles = layersMap.get(meta.id) || [];
    return {
      ...meta,
      fileCount: layerFiles.length,
      additions: layerFiles.reduce((sum, f) => sum + f.additions, 0),
      deletions: layerFiles.reduce((sum, f) => sum + f.deletions, 0),
      files: layerFiles,
    };
  });

  // Build module graph nodes and cross-module edges among touched files
  const moduleNodesMap = new Map();
  for (const f of files) {
    if (!moduleNodesMap.has(f.moduleGroup)) {
      moduleNodesMap.set(f.moduleGroup, {
        id: f.moduleGroup,
        fileCount: 0,
        additions: 0,
        deletions: 0,
        highestLayerId: f.layerId,
      });
    }
    const node = moduleNodesMap.get(f.moduleGroup);
    node.fileCount += 1;
    node.additions += f.additions;
    node.deletions += f.deletions;
    if (f.layerId < node.highestLayerId) {
      node.highestLayerId = f.layerId;
    }
  }

  const edgeCounts = new Map();
  for (const f of files) {
    const sourceGroup = f.moduleGroup;
    for (const imp of f.localImports) {
      const targetGroup = classifyModuleGroup(imp);
      if (targetGroup === sourceGroup) continue;
      if (!moduleNodesMap.has(targetGroup)) {
        moduleNodesMap.set(targetGroup, {
          id: targetGroup,
          fileCount: 0,
          additions: 0,
          deletions: 0,
          highestLayerId: 'layer-4-tests-tooling',
          referencedOnly: true,
        });
      }
      const key = `${sourceGroup}-->${targetGroup}`;
      edgeCounts.set(key, (edgeCounts.get(key) || 0) + 1);
    }
  }

  const moduleGraph = {
    nodes: Array.from(moduleNodesMap.values()).sort(
      (a, b) => Number(Boolean(a.referencedOnly)) - Number(Boolean(b.referencedOnly)) || b.fileCount - a.fileCount
    ),
    edges: Array.from(edgeCounts.entries()).map(([key, weight]) => {
      const [from, to] = key.split('-->');
      return { from, to, weight };
    }),
  };

  const totalAdditions = files.reduce((s, f) => s + f.additions, 0);
  const totalDeletions = files.reduce((s, f) => s + f.deletions, 0);
  const totalChurn = totalAdditions + totalDeletions;
  const testFilesTouched = files.filter((f) => /\.test\.|\.spec\.|\.cy\./i.test(f.path)).length;
  const sourceFilesTouched = files.filter(
    (f) => /^src\/|^workers\//.test(f.path) && !/\.test\.|\.spec\./i.test(f.path)
  ).length;

  let i18nAudit = null;
  try {
    i18nAudit = auditI18n(repoRoot);
  } catch (err) {
    i18nAudit = { error: err.message, passed: false };
  }

  return {
    generatedAt: new Date().toISOString(),
    repoName: 'Atelier Antropometría (anthropometry-app)',
    range,
    totals: {
      commits: commits.length,
      files: files.length,
      additions: totalAdditions,
      deletions: totalDeletions,
      churn: totalChurn,
      sourceFilesTouched,
      testFilesTouched,
      riskLevel: computeOverallRisk(layersMap, totalChurn),
    },
    commits,
    layers,
    moduleGraph,
    i18nAudit,
  };
}
