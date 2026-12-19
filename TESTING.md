# Atelier Antropometría — Testing & Verification Map (`TESTING.md`)

This document maps every automated testing layer in **Atelier Antropometría**, what each layer proves, how to run it locally or in CI, and which areas remain outside automated coverage.

## Quick Verification Commands

| Command | Layer | Purpose | Runs in CI? |
|---|---|---|---|
| `npm run lint` | Static Analysis | ESLint v9 (`src/` React 19 + Hooks rules) | Yes (`test-and-build`) |
| `npm test` | Unit + Component + PBT + Worker + Review Tooling | Vitest (`jsdom`) across all suites | Yes (`test-and-build`) |
| `npm run build` | Bundle Integrity | Vite production build (`dist/`, filtered `VITE_*`/`REACT_APP_*` env) | Yes (`test-and-build`) |
| `npm run e2e:run` | Headless Browser E2E | 5 offline Cypress suites (`cypress/e2e/*.cy.js`) with mocked Hasura GraphQL + Instant Demo | Yes (`e2e-cypress`) |
| `npm run review:i18n` | i18n Audit | Bilingual `es`/`en` key parity + static `translate(...)` reference audit | Available locally / PR review |
| `npm run review:walkthrough` | Multimodal Diff Review | Generates layered architecture & diff HTML walkthrough (`.reviews/walkthrough.html`) | Local PR / Swarm review |
| `npm run qa:visual` | Multi-Viewport Visual QA | Captures 7 views × 3 viewports in Instant Demo + DOM geometry audit (+ optional `--critic` Gemini vision critic) | Local PR / Release QA |
| `npm run review:audio` | Audio / Podcast Review | Generates Spanish executive narration + `.wav` audio review (`.reviews/audio/`) | Local optional |

---

## Tier 1 — Unit & Component Suites (Vitest + React Testing Library)

Configured in [`vite.config.js`](./vite.config.js) (`globals: true`, `environment: 'jsdom'`, `setupFiles: './src/setupTests.js'`).

### 1.1 Clinical ISAK / Kerr / Heath-Carter Engine
- `src/Providers/retultsProvider.test.js` (13 tests): Core ISAK Level 1 & Level 2 formulas (Heath-Carter somatotype, `(X, Y)` coordinates, `SDD`/`SAD`, Yuhasz, Faulkner, Pařízková, Jackson & Pollock 3P/7P, Durnin & Womersley 4P, Lee 2000 muscle mass, Rocha 1975 bone mass, IMO, Deborah Kerr 1988 5-way fractionation, legacy/modern key resolution, sex normalization).
- `src/Providers/resultsProvider.test.js` (1 test): Compatibility re-export contract.

### 1.2 Security, Authentication & Cloudflare Worker Gateway
- `src/Utils/cryptoUtils.test.js` (6 tests): PBKDF2-HMAC-SHA256 (100,000 iterations) hashing/verification, legacy alias handling, constant-time comparison.
- `src/Providers/authProvider.test.js` (13 tests): HMAC-SHA256 signed session tokens, role scoping (`admin` vs `nutritionist`), login/registration/profile flows, JWT header resolution.
- `src/Providers/byPassAuthProvider.test.js` (1 test): Development bypass provider contract.
- `workers/auth-gateway/auth-gateway.test.js` (6 tests): Zero-dependency Cloudflare Worker WebCrypto PBKDF2 parity with client `cryptoUtils.js`, 12h `HS256` Hasura JWT signing/tamper/expiry checks, CORS preflight, `/auth/register` (including 409 duplicates), `/auth/login`, `/auth/profile` GET/PUT, and per-IP `429` rate limiting.

### 1.3 Data Providers, Feature Flags & Translations
- `src/Providers/demoDataProvider.test.js` (3 tests): Zero-network `sessionStorage['atelier_demo_db']` seeding, CRUD mutations, and isolation.
- `src/config/features.test.js` (6 tests): Runtime feature flag precedence (`localStorage` over `features.json`) and custom event broadcasting.
- `src/Providers/translations/i18n.test.js` (3 tests): Required namespaces and `es`/`en` structural key parity.

### 1.4 Hands-Free Voice Measurement Assistant (Gemma 4 / Web Speech)
- `src/Components/Measurements/VoiceAssistant/deterministicVoiceParser.test.js` (6 tests)
- `src/Components/Measurements/VoiceAssistant/voiceNormalization.test.js` (6 tests)
- `src/Components/Measurements/VoiceAssistant/gemmaPromptBuilder.test.js` (4 tests)
- `src/Components/Measurements/VoiceAssistant/referenceResolver.test.js` (4 tests)
- `src/Components/Measurements/VoiceAssistant/VoiceAssistantDock.test.jsx` (4 tests): Feature flag gating, WebGPU consent/download/inference flow, Web Speech fallback, undo, and compact mobile bar state.

### 1.5 React-Admin Views, Charts, Modals & Responsive Shell (23 suites)
- **App Shell & Onboarding:** `src/App.test.jsx`, `src/Components/Login/Login.test.jsx`, `src/Components/Login/RegisterModal.test.jsx`, `src/Components/Login/ForgotPasswordModal.test.jsx`, `src/Components/Layout/NutritionAppMenu.test.jsx`, `src/Components/Tour/AtelierTour.test.jsx`, `src/Components/Settings/FeatureSettingsModal.test.jsx`, `src/Components/Profile/NutritionistProfileModal.test.jsx`.
- **Patients & CSV Batch Import:** `src/Components/Users/UserList.test.jsx`, `src/Components/Users/UserImportModal.test.jsx`.
- **Measurements & Longitudinal Controls:** `src/Components/Measurements/MeasurementCreate.test.jsx`, `src/Components/Measurements/MeasurementList.test.jsx`, `src/Components/Measurements/MeasurementShow.test.jsx`.
- **Results, Somatotypes & Charts:** `src/Components/Results/Results.test.jsx`, `src/Components/ReferencedSomatotype/ReferencedSomatotypeForm.test.jsx`, `src/Components/ReferencedSomatotype/ReferencedSomatotypeShow.test.jsx`, `src/Components/PolarChart/PolarChart.test.jsx`.
- **Nutritionists & Primitives:** `src/Components/Nutritionist/Nutritionist.test.jsx`, `src/Components/Nutritionist/NutritionistList.test.jsx`, `src/Components/Nutritionist/NutritionistShow.test.jsx`, `src/Components/TimeField/TimeField.test.jsx`, `src/Components/Separator/Separator.test.jsx`, `src/Components/Empty/Empty.test.jsx`.

### 1.6 Review & QA Tooling Tests
- `scripts/review/reviewTooling.test.mjs`: Unit tests for risk-layer classification, diff hunk symbol extraction, i18n static key extraction, walkthrough HTML generation, and audio narration script builder.

---

## Tier 2 — Property-Based & Differential Simulation (`src/e2e-simulation/`)

Deterministic Mulberry32 PRNG harness (`pbtEngine.js`) verifying mathematical robustness across thousands of realistic and adversarial anthropometric profiles:
- `src/e2e-simulation/propertyBasedInvariants.test.js` (7 tests, 15,000+ iterations): No `NaN`/`Infinity`, non-negative mass fractions, Heath-Carter clamping (`>= 0.1`), bounded coordinates, and missing-caliper `null` handling.
- `src/e2e-simulation/differentialTesting.test.js` (3 tests): Equivalence between modern (`plg_*`/`prm_*`/`dm_*`) and legacy ISAK schemas and reference cross-checks.
- `src/e2e-simulation/e2eUserFlows.test.jsx` (4 tests): Ground-truth end-to-end clinical workflows inside `jsdom`.

---

## Tier 3 — Headless Browser E2E Suites (`cypress/e2e/`)

Configured in [`cypress.config.js`](./cypress.config.js) (`baseUrl: http://localhost:3000`, default `1280x800`). All 5 functional specs run **100% offline** using in-memory `graphqlSync` Hasura schema mocks or Instant Demo Mode:
1. `cypress/e2e/PublicLaunchV1.cy.js`: 1-click Instant Demo Mode (verifying zero GraphQL calls & zero `console.error`), ISAK Level 2 Kerr + longitudinal `Δ` chips, Results/Somatocarta view, and specialist self-registration (`RegisterModal`).
2. `cypress/e2e/user.cy.js`: Patient directory CRUD, desktop/mobile responsive layouts, CSV import modal, and role filtering.
3. `cypress/e2e/Measurement.cy.js`: ISAK measurement creation/editing, Level 1 vs Level 2 Kerr toggles, validation, and detail sheet.
4. `cypress/e2e/Nutritionist.cy.js`: Admin specialist management, PBKDF2 password hashing, and profile modal.
5. `cypress/e2e/ReferencedSomatotype.cy.js`: Reference somatotype CRUD, live Heath-Carter coordinate derivation, and SVG rendering.

Run locally against a running app server (`npm start` or `npx vite preview --port 3000`):
```powershell
npm run e2e:run
```

---

## Tier 4 — Multi-Viewport Visual QA (`npm run qa:visual`)

Powered by [`cypress.visual.config.cjs`](./cypress.visual.config.cjs), [`cypress/visual/VisualQA.cy.js`](./cypress/visual/VisualQA.cy.js), and [`scripts/review/runVisualQa.mjs`](./scripts/review/runVisualQa.mjs):
- Boots a local preview server of `dist/` and enters **Instant Demo Mode** (zero network).
- Audits **7 key views** (`login`, `register-modal`, `users-list`, `measurements-list`, `measurement-show`, `results-somatocarta`, `referenced-somatotype`) across **3 viewports**:
  - `mobile` (`390x844`)
  - `tablet` (`768x1024`)
  - `desktop` (`1440x900`)
- Captures PNG screenshots in `.reviews/visual-qa/screenshots/` and enforces automated DOM layout invariants:
  - Zero `console.error` events
  - Zero unintended horizontal page overflow (`scrollWidth <= clientWidth + 2`)
  - No nested vertical/horizontal scrollbar traps inside desktop `<Datagrid>` containers
  - Interactive touch targets `>= 44px` on mobile
  - Non-empty, non-zero bounding boxes on Somatocarta SVG elements
- Optional multimodal AI critic (`npm run qa:visual -- --critic`) sends captured screenshots to Gemini via Node HTTP (`scripts/review/geminiClient.mjs`) to flag visual overlap, text truncation, alignment drift, or low contrast.

---

## Known Coverage Gaps & Manual Verification Checklist

Even when all automated checks are green, verify these items manually before a major production release:
1. **A4 Vector PDF Visual Layout (`ExportablePDF.jsx`, `PdfSomatocartaSvg.jsx`):** `@react-pdf/renderer` is mocked in `src/setupTests.js`. Download a real A4 PDF from `/#/measurement/2/show` in Instant Demo Mode and visually verify both pages (Page 1 Somatocarta + ISAK ledger, Page 2 paraclinicals & letterhead).
2. **Real WebGPU Gemma 4 E2B Voice Inference (`VoiceAssistant/`):** `VoiceAssistantDock.test.jsx` mocks WebGPU and workers. Test real microphone dictation and model caching on a WebGPU-capable Chromium browser.
3. **Live Hasura Cloud & Cloudflare Worker Smoke Test:** After deploying schema migrations (`scripts/apply-hasura-v1-migration.mjs`) or Worker changes (`workers/auth-gateway/`), verify real login, RLS isolation between two nutritionist accounts, and JWT expiration against production Hasura.
4. **CLI Maintenance Scripts (`scripts/configure-features.mjs`, `scripts/apply-hasura-v1-migration.mjs`):** Not covered by Vitest today; verify with `--status` / dry runs when modified.
5. **Unresolved Static Translation Keys (`npm run review:i18n`):** Run `npm run review:i18n` on UI PRs to catch `translate(...)` calls whose keys were added in JSX without corresponding entries in `es.js`/`en.js`.
