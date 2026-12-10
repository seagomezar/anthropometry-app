# Atelier Antropometría Blueprint

## System Overview
**Atelier Antropometría** (`anthropometry`) is an open-source single-page web application for managing and monitoring standardized ISAK anthropometric evaluations and Heath-Carter body-composition analytics for athletes and clinical patients. Built with React 19, React-Admin 5, Material UI 9, Chart.js 4, `@react-pdf/renderer`, and Vite, it connects from the browser to a Hasura GraphQL backend via `ra-data-hasura` and Apollo Client.

### Main Functional Modules
1. **Users (`user`)**: Patient/athlete demographic dossiers, clinical history, longitudinal progression charts, and RFC-4180 CSV batch import.
2. **Nutritionists (`nutritionist`)**: Specialist directory, PBKDF2-hashed account registration, and credential/profile management.
3. **Anthropometric Measurements (`measurement`)**: Standardized ISAK skinfold, perimeter, bone breadth, and paraclinical logging with physiological validation and client-side A4 PDF sheet export.
4. **Evaluation Results (`/results/:measurementId`)**: Real-time calculation of Heath-Carter somatotype components, `(X, Y)` Somatocarta coordinates, BMI/ponderal indices, Würch residual mass, and Yuhasz/Faulkner/Pařízková body-fat models.
5. **Reference Somatotypes (`referenced_somatotype`)**: Canonical sport morphological profiles, live Heath-Carter coordinate derivation, and SVG Somatocarta views.

### Quick Start & Developer Notes
1. Clone the repository: `git clone https://github.com/seagomezar/anthropometry-app.git`
2. Install dependencies: `npm install`
3. Copy [`.env.example`](./.env.example) to `.env` and configure `REACT_APP_HASURA_GRAPHQL_URL` and authentication variables.
4. Start the Vite development server at `http://localhost:3000`: `npm start` (or `npm run dev`).

**Available `package.json` Scripts:**
- `dev` / `start`: Starts the Vite development server on port `3000`.
- `build`: Builds the production bundle into `dist/` (with production sourcemaps disabled).
- `preview`: Serves the built `dist/` bundle locally via Vite.
- `test` / `test:watch`: Runs Vitest (`vitest run` / `vitest`) in `jsdom` (`32` test suites / `116` tests).
- `lint`: Runs ESLint (`eslint src`) using [`eslint.config.js`](./eslint.config.js).
- `config:features`: Runs `./scripts/configure-features.mjs` to toggle default module flags in `./src/config/features.json`.
- `predeploy` / `deploy`: Builds and publishes `dist/` to GitHub Pages (`gh-pages -d dist`).
- `e2e`: Opens the Cypress interactive E2E runner (`cypress open`; `npx cypress run` runs the 4 `cypress/e2e/*.cy.js` desktop/mobile viewport suites).

Contributions are welcome via fork and Pull Request. Distributed under the [MIT](./LICENCE.md) license.

## Local Interface & Invariants
- `[vite.config.js:default]`: Function-form `defineConfig(({ mode }) => ...)` exporting the unified Vite bundler, dev-server, and Vitest configuration.
- `[vite.config.js:base]`: Sets relative asset base path `'./'` for static/GitHub Pages hosting.
- `[vite.config.js:filteredEnv]` / `[vite.config.js:define]`: Restricts `loadEnv(mode, process.cwd(), ['VITE_', 'REACT_APP_'])` to `VITE_*` and `REACT_APP_*` keys plus `NODE_ENV: mode`; outside Vitest (`mode !== 'test'`), defines `__DEV__`, `global: 'window'`, `'process.env.<KEY>'`, and `'process.env': JSON.stringify(filteredEnv)` so host/CI secrets never leak into client bundles while Node's mutable `process.env` remains intact during Vitest runs.
- `[vite.config.js:resolve.alias]`: Maps `'@blackbox-vision/ra-language-spanish'` directly to `'@blackbox-vision/ra-language-spanish/dist-web/index.js'`.
- `[vite.config.js:server]` / `[vite.config.js:build]` / `[vite.config.js:test]`: Configures dev server `{ port: 3000, open: false }`, build `{ outDir: 'dist', sourcemap: mode !== 'production' }`, and Vitest `{ globals: true, environment: 'jsdom', setupFiles: './src/setupTests.js' }`.
- `[eslint.config.js:module.exports]`: Flat ESLint v9 configuration (`eslint-plugin-react`, `eslint-plugin-react-hooks`, browser/Node/Vitest/Cypress globals) enforced by `[package.json:scripts.lint]` (`eslint src`).
- `[cypress.config.js:module.exports]`: Cypress E2E configuration (`defineConfig`, [`./cypress.config.js`](./cypress.config.js)) targeting `http://localhost:3000` (`1280x800` default viewport, `video: false`) for the 4 `cypress/e2e/*.cy.js` suites (`Measurement.cy.js`, `Nutritionist.cy.js`, `ReferencedSomatotype.cy.js`, `user.cy.js`) using `graphqlSync` Hasura schema introspection and desktop/mobile viewport geometry assertions.
- `[.env.example:(template)]`: Environment template ([`./.env.example`](./.env.example)) documenting `REACT_APP_HASURA_GRAPHQL_URL`, `REACT_APP_HASURA_ADMIN_SECRET`, `REACT_APP_ENABLE_LOGIN` / `REACT_APP_BYPASS_LOGIN`, `REACT_APP_ADMIN_EMAIL` / `REACT_APP_ADMIN_PASSWORD`, and `VITE_ENABLE_FEATURE_*`.
- `[.github/workflows/ci.yml:(workflow)]`: GitHub Actions CI/CD workflow ([`./.github/workflows/ci.yml`](./.github/workflows/ci.yml)) executing `npm run lint`, `npm test` (with isolated dummy env vars), and `npm run build` (`${{ secrets.REACT_APP_HASURA_ADMIN_SECRET }}`), deploying `dist/` to GitHub Pages on `main`.
- `[spec.md:(specification)]`: Module design specification ([`./spec.md`](./spec.md)) for the Reference Somatotype (`referenced_somatotype`) CRUD, live Heath-Carter Somatocarta, and sport-agnostic morphological analysis views.
- **Local Side Effects**: `[vite.config.js:loadEnv]` reads `VITE_*` and `REACT_APP_*` variables from `.env*` files in `process.cwd()` and host `process.env` when Vite or Vitest loads `vite.config.js`.

## Subdirectories & System Boundaries
- [scripts](./scripts/README.md) - Node.js CLI utility (`configure-features.mjs`) for inspecting, toggling, applying presets to, and resetting static module flags in `./src/config/features.json`.
- [src](./src/README.md) - React 19 + React-Admin 5 frontend application, Apollo/Hasura GraphQL provider bootstrap, anthropometric calculation engine, PBKDF2/HMAC cryptographic utilities, UI components, runtime feature flags, and property-based simulation harness.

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
