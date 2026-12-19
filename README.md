# Atelier Antropometría Blueprint

## System Overview
**Atelier Antropometría** (`anthropometry`) is an open-source v1.0 single-page SaaS & clinical laboratory web application for managing and monitoring standardized ISAK Level 1 & Level 2 anthropometric evaluations, multi-model body-composition analytics, Deborah Kerr (1988) 5-way anatomical fractionation, and Heath-Carter somatotyping for athletes and clinical patients. Built with React 19, React-Admin 5, Material UI 9, Chart.js 4, `@react-pdf/renderer`, and Vite, it operates against a Hasura Cloud GraphQL backend (with `nutritionist` Row-Level Security and an optional `$0/mo` Cloudflare Worker `HS256` JWT Auth Micro-Gateway) and includes a zero-network in-browser **Instant Demo Mode**.

### Main Functional Modules & v1.0 Capabilities
1. **Public SaaS Onboarding, Instant Demo Mode & JWT Auth (`Login.jsx`, `RegisterModal.jsx`, `demoDataProvider.js`, `workers/auth-gateway/`)**:
   - **1-Click Instant Demo (`demoDataProvider.js`)**: Zero-network interactive laboratory persisted in `sessionStorage['atelier_demo_db']` preloaded with 4 multi-sport athletes, 6 longitudinal controls (ISAK Level 1 & Level 2 Kerr, custom targets, paraclinicals), and 7 reference somatotypes.
   - **Free Specialist Self-Registration (`RegisterModal.jsx`)**: Immediate account creation with PBKDF2-HMAC-SHA256 (100,000 iterations) credential security and PDF clinical letterhead customization (`clinic_name`, `professional_license`, `isak_certification`, `specialty_tagline`).
   - **Cloudflare Worker JWT Micro-Gateway (`workers/auth-gateway/`)**: Zero-dependency WebCrypto serverless gateway issuing 12-hour `HS256` Hasura JWTs (`X-Hasura-Nutritionist-Id`) so client builds require zero admin secrets when `REACT_APP_AUTH_GATEWAY_URL` is configured.
2. **Users (`user`)**: Patient/athlete demographic dossiers, sport discipline & default clinical targets (`sport_discipline`, `default_target_fat_pct`, `default_target_imc`, `default_target_weight`), longitudinal progression charts, and RFC-4180 CSV batch import.
3. **Nutritionists (`nutritionist`)**: Specialist directory, PBKDF2-hashed account management, and personalized clinical letterhead profile (`NutritionistProfileModal.jsx`).
4. **Anthropometric Measurements (`measurement`)**: Standardized ISAK Level 1 (Restricted) and **ISAK Level 2 (Full Kerr 5-Way)** skinfold, perimeter, bone breadth, sitting height, and paraclinical logging with physiological validation, Personalized Clinical Target presets, hands-free Gemma 4 / Web Speech voice dictation, automatic longitudinal `Δ` comparison against prior controls, and **Editorial Atelier v2 A4 PDF export** featuring a native vector `<Svg>` Heath-Carter Somatocarta (`PdfSomatocartaSvg.jsx`) and specialist letterhead (`ExportablePDF.jsx`).
5. **Evaluation Results (`/results/:measurementId`)**: Real-time ISAK v2 calculation of Heath-Carter somatotype components, `(X, Y)` Somatocarta coordinates, `SDD` / `SAD` dispersion distances, exact decimal age at evaluation, Personalized Targets, `∑8` ISAK skinfolds, Yuhasz / Faulkner / Pařízková / **Jackson & Pollock (3-Site & 7-Site)** / **Durnin & Womersley (4-Site)** body-fat models, **Lee (2000)** skeletal muscle mass, **Rocha (1975)** bone mass, **Muscle-to-Bone Index (`IMO`)**, and **Deborah Kerr (1988) 5-Way Anatomical Fractionation** (Skin, Adipose, Muscle, Bone, Residual).
6. **Reference Somatotypes (`referenced_somatotype`)**: Canonical sport morphological profiles, live Heath-Carter coordinate derivation, and SVG Somatocarta views.

### Quick Start & Developer Notes
1. Clone the repository: `git clone https://github.com/seagomezar/anthropometry-app.git`
2. Install dependencies: `npm install`
3. Copy [`.env.example`](./.env.example) to `.env` and configure `REACT_APP_HASURA_GRAPHQL_URL` and authentication variables.
4. Start the Vite development server at `http://localhost:3000`: `npm start` (or `npm run dev`).

**Available `package.json` Scripts:**
- `dev` / `start`: Starts the Vite development server on port `3000`.
- `build`: Builds the production bundle into `dist/` (with production sourcemaps disabled).
- `preview`: Serves the built `dist/` bundle locally via Vite.
- `test` / `test:watch`: Runs Vitest (`vitest run` / `vitest`) in `jsdom` (unit/component suites, 15,000-iteration property-based invariants, `workers/auth-gateway`, and `scripts/review` tooling tests — see [`TESTING.md`](./TESTING.md)).
- `lint`: Runs ESLint (`eslint src`) using [`eslint.config.js`](./eslint.config.js).
- `config:features`: Runs `./scripts/configure-features.mjs` to toggle default module flags in `./src/config/features.json`.
- `predeploy` / `deploy`: Builds and publishes `dist/` to GitHub Pages (`gh-pages -d dist`).
- `e2e` / `e2e:run`: Opens Cypress interactively (`cypress open`) or runs all 5 offline `cypress/e2e/*.cy.js` suites headless (`cypress run`).
- `review:i18n` / `review:walkthrough` / `qa:visual` / `review:audio`: 6-step AI code-review & multi-viewport Visual QA toolkit (see [`TESTING.md`](./TESTING.md) and [`.agents/skills/review-changes/SKILL.md`](./.agents/skills/review-changes/SKILL.md)).

Contributions are welcome via fork and Pull Request. Distributed under the [MIT](./LICENCE.md) license.

## Local Interface & Invariants
- `[vite.config.js:default]`: Function-form `defineConfig(({ mode }) => ...)` exporting the unified Vite bundler, dev-server, and Vitest configuration.
- `[vite.config.js:base]`: Sets relative asset base path `'./'` for static/GitHub Pages hosting.
- `[vite.config.js:filteredEnv]` / `[vite.config.js:define]`: Restricts `loadEnv(mode, process.cwd(), ['VITE_', 'REACT_APP_'])` to `VITE_*` and `REACT_APP_*` keys plus `NODE_ENV: mode`; outside Vitest (`mode !== 'test'`), defines `__DEV__`, `global: 'window'`, `'process.env.<KEY>'`, and `'process.env': JSON.stringify(filteredEnv)` so host/CI secrets never leak into client bundles while Node's mutable `process.env` remains intact during Vitest runs.
- `[vite.config.js:resolve.alias]`: Maps `'@blackbox-vision/ra-language-spanish'` directly to `'@blackbox-vision/ra-language-spanish/dist-web/index.js'`.
- `[vite.config.js:server]` / `[vite.config.js:build]` / `[vite.config.js:test]`: Configures dev server `{ port: 3000, open: false }`, build `{ outDir: 'dist', sourcemap: mode !== 'production' }`, and Vitest `{ globals: true, environment: 'jsdom', setupFiles: './src/setupTests.js' }`.
- `[eslint.config.js:module.exports]`: Flat ESLint v9 configuration (`eslint-plugin-react`, `eslint-plugin-react-hooks`, browser/Node/Vitest/Cypress globals) enforced by `[package.json:scripts.lint]` (`eslint src`).
- `[cypress.config.js:module.exports]`: Cypress E2E configuration (`defineConfig`, [`./cypress.config.js`](./cypress.config.js)) targeting `http://localhost:3000` (`1280x800` default viewport, `video: false`) for the 5 `cypress/e2e/*.cy.js` suites (`Measurement.cy.js`, `Nutritionist.cy.js`, `PublicLaunchV1.cy.js`, `ReferencedSomatotype.cy.js`, `user.cy.js`) using `graphqlSync` Hasura schema introspection, Instant Demo zero-network verification, `RegisterModal` onboarding, ISAK Level 1/2 Kerr + Custom Targets toggles, and desktop/mobile viewport geometry assertions.
- `[.env.example:(template)]`: Environment template ([`./.env.example`](./.env.example)) documenting `REACT_APP_HASURA_GRAPHQL_URL`, `REACT_APP_AUTH_GATEWAY_URL`, `REACT_APP_HASURA_ADMIN_SECRET`, `REACT_APP_ENABLE_LOGIN` / `REACT_APP_BYPASS_LOGIN`, `REACT_APP_ADMIN_EMAIL` / `REACT_APP_ADMIN_PASSWORD`, and `VITE_ENABLE_FEATURE_*`.
- `[.github/workflows/ci.yml:(workflow)]`: GitHub Actions CI/CD workflow ([`./.github/workflows/ci.yml`](./.github/workflows/ci.yml)) executing `npm run lint`, `npm test`, `npm run build`, headless Cypress E2E (`e2e-cypress`), and deploying `dist/` to GitHub Pages on `main`.
- `[TESTING.md:(verification)]`: Full testing and review map ([`./TESTING.md`](./TESTING.md)) documenting Unit/Component, PBT/Differential, Cypress E2E, Visual QA, and manual verification checklists.
- `[spec.md:(specification)]`: Module design specification ([`./spec.md`](./spec.md)) for the Reference Somatotype (`referenced_somatotype`) CRUD, live Heath-Carter Somatocarta, and sport-agnostic morphological analysis views.
- **Local Side Effects**: `[vite.config.js:loadEnv]` reads `VITE_*` and `REACT_APP_*` variables from `.env*` files in `process.cwd()` and host `process.env` when Vite or Vitest loads `vite.config.js`.

## Subdirectories & System Boundaries
- [docs/ideas](./docs/ideas/public-launch-v1.md) - Executive v1.0 Public Launch product refinement brief (Problem Statement, Recommended Direction, Key Assumptions, MVP Scope, and Not Doing list).
- [scripts](./scripts/README.md) - Node.js CLI utilities (`configure-features.mjs` for static module flags in `./src/config/features.json` and `apply-hasura-v1-migration.mjs` for idempotent Hasura Cloud v1.0 schema & RLS migration).
- [src](./src/README.md) - React 19 + React-Admin 5 frontend application, Apollo/Hasura + Instant Demo `dataProvider` routing, ISAK v2 anthropometric calculation engine, editorial A4 vector PDF generator, PBKDF2/HMAC cryptographic utilities, UI components, runtime feature flags, and property-based simulation harness.
- [workers/auth-gateway](./workers/auth-gateway/README.md) - Zero-dependency Cloudflare Worker WebCrypto `PBKDF2-HMAC-SHA256` + `HS256` JWT authentication micro-gateway for Hasura Cloud RLS.

## Global Invariants
- **Feature-Flag Resolution (`src/config/features.js`, `scripts/configure-features.mjs`)**: Module keys (`user`, `measurement`, `nutritionist`, `referenced_somatotype`, `results_analytics`, `pdf_export`) evaluate to enabled unless explicitly set to `false` (`prefs[key] !== false`), merging `localStorage['atelier_feature_preferences']` over `src/config/features.json`.
- **Authentication & Session Integrity (`src/App.jsx`, `src/Providers/authProvider.js`)**: Login is active by default unless `shouldBypassLogin()` (`REACT_APP_ENABLE_LOGIN === 'false'` or `REACT_APP_BYPASS_LOGIN === 'true'`) selects `byPassAuthProvider`. Authenticated sessions in `localStorage['anthropometry_session']` are HMAC-SHA256-signed (`signSession` / `readVerifiedSession`) and carry `role: 'admin'` or `role: 'nutritionist'` (with `nutritionistId`); `"nutritionist"` role scopes `user` and `measurement` views to matching `nutritionist_id` and hides the `nutritionist` resource.
- **Measurement & Sex-Specific Clinical Conventions (`src/Providers/retultsProvider.js`, `src/Components/Users`)**: `generateResults(measurement, height, weight, gender)` resolves modern `plg_*`/`prm_*`/`dm_*` keys with legacy ISAK fallbacks, normalizes sex via `isMaleGender(gender)` (handling boolean `true`/`false`, numeric `1`/`0`, and localized/English `'M'`/`'F'`/`'Masculino'`/`'Femenino'`/`'Male'`/`'Female'` strings), clamps non-zero Heath-Carter components to `>= 0.1`, and returns `null` for skinfold-dependent body-fat metrics when required caliper folds are absent.

## Global Side Effects
- **Hasura GraphQL Network I/O**: `src/App.jsx` (`ApolloClient` + `ra-data-hasura`), `src/Providers/authProvider.js` (`fetch`), and `src/Components/Users/UserImportModal.jsx` (`fetch`) issue GraphQL queries and mutations to `REACT_APP_HASURA_GRAPHQL_URL` (default `'https://nutrition-app.hasura.app/v1/graphql'`), attaching `Authorization: Bearer <jwt>` when a JWT is present (`getHasuraHeaders()`) or `'x-hasura-admin-secret'` when configured.
- **Browser `localStorage`, `sessionStorage` & Custom Events**: Persists HMAC-signed session state under `'anthropometry_session'` (with per-tab signing secret in `sessionStorage['anthropometry_session_secret']` and optional `'anthropometry_jwt'`), module preferences under `'atelier_feature_preferences'` (broadcasting `'atelier_feature_preferences_changed'` on `window`), and onboarding completion under `'atelier_tour_completed'`.
- **Client File Generation & Fonts**: Exports A4 clinical reports in-browser via `@react-pdf/renderer`, downloads/reads RFC-4180 `.csv` templates and patient batches in `UserImportModal`, and loads Google Fonts (`EB Garamond`, `Inter`, `JetBrains Mono` with `preconnect`) and Hasura GraphQL `dns-prefetch` hints via `index.html` (`<meta name="text-scale" content="scale" />`, `<meta name="color-scheme" content="light" />`).

## System Verification
- Run: `npm run lint && npm test && npm run build`
