import { describe, it, expect } from 'vitest';
import path from 'node:path';
import {
  classifyFileLayer,
  classifyModuleGroup,
  extractTouchedSymbolsFromPatch,
  buildOneLineSummary,
  computeOverallRisk,
} from './diffAnalyzer.mjs';
import { extractTranslateUsages, flattenTranslationKeys, auditI18n } from './checkI18n.mjs';
import { renderArchitectureSvg, renderWalkthroughHtml } from './generateWalkthrough.mjs';
import { buildDeterministicReviewScript } from './generateAudioReview.mjs';
import { summarizeDomEntry } from './runVisualQa.mjs';
import {
  extractTextFromInteraction,
  extractAudioBase64FromInteraction,
} from './geminiClient.mjs';

describe('Review & QA Tooling (scripts/review)', () => {
  it('classifies clinical, security, i18n, UI, and test files into the right risk layers', () => {
    expect(classifyFileLayer('src/Providers/retultsProvider.js')).toBe('layer-1-clinical-security');
    expect(classifyFileLayer('src/Utils/cryptoUtils.js')).toBe('layer-1-clinical-security');
    expect(classifyFileLayer('workers/auth-gateway/src/index.js')).toBe('layer-1-clinical-security');
    expect(classifyFileLayer('vite.config.js')).toBe('layer-1-clinical-security');

    expect(classifyFileLayer('src/Providers/demoDataProvider.js')).toBe('layer-2-data-i18n');
    expect(classifyFileLayer('src/Providers/translations/es.js')).toBe('layer-2-data-i18n');
    expect(classifyFileLayer('src/config/features.js')).toBe('layer-2-data-i18n');

    expect(classifyFileLayer('src/Components/Measurements/MeasurementShow.jsx')).toBe('layer-3-ui-visual');
    expect(classifyFileLayer('src/theme/vintage.css')).toBe('layer-3-ui-visual');

    expect(classifyFileLayer('src/Providers/retultsProvider.test.js')).toBe('layer-4-tests-tooling');
    expect(classifyFileLayer('cypress/e2e/PublicLaunchV1.cy.js')).toBe('layer-4-tests-tooling');
    expect(classifyFileLayer('TESTING.md')).toBe('layer-4-tests-tooling');
  });

  it('groups repository paths into readable domain modules and extracts touched symbols', () => {
    expect(classifyModuleGroup('src/Components/Measurements/VoiceAssistant/VoiceAssistantDock.jsx')).toBe(
      'VoiceAssistant'
    );
    expect(classifyModuleGroup('src/Components/Results/Results.jsx')).toBe('Results & Somatocarta');
    expect(classifyModuleGroup('workers/auth-gateway/src/index.js')).toBe('Auth Worker');

    const patch = [
      '@@ -10,4 +10,9 @@ export function MeasurementList(props) {',
      '+export const computeDeltaChip = (curr, prev) => curr - prev;',
      '+function normalizeWeight(val) { return Number(val); }',
    ].join('\n');

    const symbols = extractTouchedSymbolsFromPatch(patch);
    expect(symbols).toContain('MeasurementList');
    expect(symbols).toContain('computeDeltaChip');
    expect(symbols).toContain('normalizeWeight');

    const summary = buildOneLineSummary({
      status: 'M',
      filePath: 'src/Components/Results/Results.jsx',
      moduleGroup: 'Results & Somatocarta',
      additions: 42,
      deletions: 12,
      touchedSymbols: ['Results', 'computeDeltaChip'],
    });
    expect(summary).toContain('Modifica Results.jsx');
    expect(summary).toContain('+42/-12');
  });

  it('computes overall risk level cleanly from layer presence and churn', () => {
    const empty = new Map([
      ['layer-1-clinical-security', []],
      ['layer-2-data-i18n', []],
    ]);
    expect(computeOverallRisk(empty, 120)).toBe('LOW');
    expect(computeOverallRisk(empty, 800)).toBe('MEDIUM');
    expect(computeOverallRisk(empty, 3000)).toBe('HIGH');

    const critical = new Map([
      ['layer-1-clinical-security', [{ path: 'src/Providers/retultsProvider.js' }]],
      ['layer-2-data-i18n', []],
    ]);
    expect(computeOverallRisk(critical, 20)).toBe('CRITICAL');
  });

  it('extracts static translate() references while skipping dynamic prefixes and ra.* built-ins', () => {
    const code = `
      const a = translate('results.isak_sheet', { _: 'Ficha' });
      const b = translate('ra.action.save');
      const c = translate('resources.measurement.fields.' + field);
      const d = translate("import_csv.row_valid");
    `;
    const usages = extractTranslateUsages(code, 'src/Example.jsx');
    expect(usages.map((u) => u.key)).toEqual(['results.isak_sheet', 'import_csv.row_valid']);

    const flat = flattenTranslationKeys({
      ra: { action: { save: 'Guardar' } },
      app: { title: 'Atelier', nested: { label: 'OK' } },
    });
    expect(flat.has('ra.action.save')).toBe(false);
    expect(flat.get('app.title')).toBe('Atelier');
    expect(flat.get('app.nested.label')).toBe('OK');

    const liveAudit = auditI18n(path.resolve(process.cwd()));
    expect(liveAudit.totals.esKeys).toBeGreaterThan(500);
    expect(liveAudit.totals.enKeys).toBe(liveAudit.totals.esKeys);
  });

  it('renders interactive SVG + HTML walkthrough and deterministic Spanish audio script safely', () => {
    const sampleAnalysis = {
      generatedAt: '2026-12-19T15:00:00.000Z',
      repoName: 'Atelier Antropometría',
      range: { label: 'origin/main..HEAD' },
      totals: {
        commits: 2,
        files: 2,
        additions: 80,
        deletions: 15,
        churn: 95,
        sourceFilesTouched: 1,
        testFilesTouched: 1,
        riskLevel: 'MEDIUM',
      },
      commits: [{ hash: 'abc1234', date: '2026-12-19', author: 'Dev', subject: 'Polish mobile cards' }],
      layers: [
        {
          id: 'layer-1-clinical-security',
          name: 'Capa 1 — Motor Clínico & Seguridad',
          severity: 'CRITICAL',
          color: '#b42318',
          description: 'desc',
          fileCount: 0,
          additions: 0,
          deletions: 0,
          files: [],
        },
        {
          id: 'layer-3-ui-visual',
          name: 'Capa 3 — UI, Gráficos, PDF y Voz',
          severity: 'MEDIUM',
          color: '#175cd3',
          description: 'desc',
          fileCount: 1,
          additions: 60,
          deletions: 15,
          files: [
            {
              path: 'src/Components/Users/UserList.jsx',
              status: 'M',
              additions: 60,
              deletions: 15,
              moduleGroup: 'Users & CSV Import',
              touchedSymbols: ['UserList'],
              summary: 'Modifica UserList.jsx en Users & CSV Import (+60/-15).',
              patch: '@@ -1,2 +1,3 @@\n+const ok = true;',
            },
          ],
        },
      ],
      moduleGraph: {
        nodes: [
          {
            id: 'Users & CSV Import',
            fileCount: 1,
            additions: 60,
            deletions: 15,
            highestLayerId: 'layer-3-ui-visual',
          },
          {
            id: 'Charts & Theme',
            fileCount: 0,
            additions: 0,
            deletions: 0,
            highestLayerId: 'layer-4-tests-tooling',
            referencedOnly: true,
          },
        ],
        edges: [{ from: 'Users & CSV Import', to: 'Charts & Theme', weight: 2 }],
      },
      i18nAudit: {
        passed: true,
        totals: { unresolvedInCodeCount: 0, missingInEnCount: 0, missingInEsCount: 0 },
        unresolvedInCode: [],
        missingInEn: [],
        missingInEs: [],
      },
    };

    const svg = renderArchitectureSvg(sampleAnalysis.moduleGraph);
    expect(svg).toContain('<svg');
    expect(svg).toContain('Users &amp; CSV Import');

    const html = renderWalkthroughHtml(sampleAnalysis);
    expect(html).toContain('Repo Walkthrough Interactivo');
    expect(html).toContain('UserList.jsx');
    expect(html).toContain('i18n OK (es/en)');

    const script = buildDeterministicReviewScript(sampleAnalysis);
    expect(script).toContain('origin/main..HEAD');
    expect(script).toContain('2 commits y 2 archivos modificados');
    expect(script).toContain('no se modificaron archivos del motor clínico ISAK');
  });

  it('summarizes Visual QA DOM entries and parses Gemini Interactions responses', () => {
    expect(
      summarizeDomEntry({
        consoleErrors: [],
        horizontalOverflowPx: 0,
        nestedDatagridScrolls: [],
        brokenSvgs: [],
        smallMobileTouchTargets: [],
      }).passed
    ).toBe(true);

    const failing = summarizeDomEntry({
      consoleErrors: ['TypeError: x'],
      horizontalOverflowPx: 14,
      nestedDatagridScrolls: [{ className: 'RaDatagrid-root' }],
      brokenSvgs: [],
      smallMobileTouchTargets: [{ tag: 'button', label: 'X', width: 24, height: 24 }],
    });
    expect(failing.passed).toBe(false);
    expect(failing.issues).toHaveLength(4);

    expect(
      extractTextFromInteraction({
        steps: [{ type: 'model_output', content: [{ type: 'text', text: 'Hallazgo OK' }] }],
      })
    ).toBe('Hallazgo OK');

    expect(
      extractAudioBase64FromInteraction({
        outputs: [{ type: 'audio', data: 'UklGRg==' }],
      })
    ).toBe('UklGRg==');
  });
});
