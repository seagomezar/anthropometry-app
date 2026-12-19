# Atelier Antropometría — Code Review Style Guide

Review pull requests for **Atelier Antropometría** (`anthropometry-app`) focusing on clinical calculation accuracy, multi-tenant security, bilingual parity, responsive UI quality, and documentation integrity. Respond concisely in Spanish when PR descriptions are in Spanish, otherwise match the PR language.

## 1. Clinical & Anthropometric Invariants (CRITICAL)
- `src/Providers/retultsProvider.js` is the source of truth for ISAK Level 1 & Level 2 calculations (Heath-Carter somatotype, `(X, Y)` coordinates, `SDD`/`SAD`, Yuhasz, Faulkner, Pařízková, Jackson & Pollock 3P/7P, Durnin & Womersley 4P, Lee 2000 muscle mass, Rocha 1975 bone mass, IMO, and Deborah Kerr 1988 5-way fractionation).
- Flag any formula modification that lacks corresponding unit tests in `src/Providers/retultsProvider.test.js` or breaks property-based invariants in `src/e2e-simulation/propertyBasedInvariants.test.js`.
- Always resolve modern `plg_*` / `prm_*` / `dm_*` keys with legacy ISAK field fallbacks, normalize sex via `isMaleGender(gender)`, clamp non-zero Heath-Carter components to `>= 0.1`, and return `null` (never `NaN` or `Infinity`) when required caliper skinfolds are missing.

## 2. Security, Auth & Multi-Tenant Isolation (CRITICAL)
- Never expose host secrets or `REACT_APP_HASURA_ADMIN_SECRET` outside explicit build-time allowlisted keys in `vite.config.js` (`VITE_*` / `REACT_APP_*` only).
- Authenticated sessions in `localStorage['anthropometry_session']` must remain HMAC-SHA256-signed (`signSession` / `readVerifiedSession`). Passwords must use PBKDF2-HMAC-SHA256 (100,000 iterations) in `src/Utils/cryptoUtils.js` and `workers/auth-gateway/src/index.js`.
- Verify `nutritionist` role isolation: queries and UI views for `user` and `measurement` must remain scoped to `nutritionist_id`, and `nutritionist` management stays restricted to `admin`.
- Instant Demo Mode (`src/Providers/demoDataProvider.js`) must remain zero-network and strictly isolated in `sessionStorage['atelier_demo_db']`.

## 3. Bilingual i18n Parity (`es` / `en`) (HIGH)
- Every user-visible string should use `useTranslate()` / `translate(...)`, not hardcoded Spanish/English text.
- Every key referenced by `translate('...')` must exist in BOTH `src/Providers/translations/es.js` and `src/Providers/translations/en.js` (and v1 translation modules). Flag missing keys or Spanish-only fallbacks.

## 4. Responsive UI, Accessibility & Vintage Theme (HIGH)
- Stack is React 19, React-Admin 5, Material UI 9, Chart.js 4, `@react-pdf/renderer`, and Vite.
- Avoid nested horizontal/vertical scrollbars inside desktop `<Datagrid>` tables and ensure sticky headers/navigation do not clip content.
- Interactive controls on mobile viewports (`390x844`) must preserve >= 44–48px touch targets, accessible labels (`aria-label` / dialog titles), and WCAG AA color contrast against the vintage parchment palette (`src/theme/vintageTheme.js`, `src/theme/vintage.css`).
- SVG visuals (`SomatocartaSVG.jsx`, `PdfSomatocartaSvg.jsx`) and Chart.js wrappers must scale cleanly without clipped labels or zero-size bounding boxes.

## 5. Testing & Documentation Sync (MEDIUM)
- Verify new features/fixes include targeted Vitest or Cypress coverage and stay aligned with `TESTING.md`.
- If a directory's public exports, invariants, or side effects change, flag stale directory `README.md` blueprints to prevent documentation drift.
- Do not introduce blocking network calls into unit tests or offline Cypress specs.
