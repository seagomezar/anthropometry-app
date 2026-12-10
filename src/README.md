# src

## Overview
Frontend application source root wiring the React 19 Vite browser entrypoint (`main.jsx`), the Apollo Client + `ra-data-hasura` GraphQL data provider bootstrap (`App.jsx`), React-Admin resource and custom route registration, feature-flag and role gating, Web Vitals v6 telemetry (`reportWebVitals.js`), and Vitest JSDOM setup mocks (`setupTests.js`).

## Interface
- `[App.jsx:default (App)]`: Root React component bootstrapping `buildHasuraProvider` over `createApolloClient()` and rendering React-Admin `<Admin>` with `i18nProvider`, `authProvider` / `byPassAuthProvider`, `NutritionAppLayout`, `LoginPage`, and `vintageTheme`.
- `[App.jsx:shouldBypassLogin]`: Named helper `() => boolean` returning `true` when `REACT_APP_ENABLE_LOGIN` is `'false'` or `REACT_APP_BYPASS_LOGIN` is `'true'` (case-insensitive, trimmed).
- `[App.jsx:createApolloClient]`: Named factory `() => ApolloClient` constructing an `ApolloLink` + `HttpLink` client targeting `REACT_APP_HASURA_GRAPHQL_URL` (default `'https://nutrition-app.hasura.app/v1/graphql'`) and injecting dynamic headers from `getHasuraHeaders()`.
- `[App.jsx:Resource]`: Conditionally registered React-Admin `<Resource>` definitions for `"user"`, `"measurement"`, `"nutritionist"`, and `"referenced_somatotype"`.
- `[App.jsx:CustomRoutes]`: Registers `<Route path="/results/:measurementId" element={<Results />} />` when `isFeatureEnabled('results_analytics')` is truthy.
- `[main.jsx:(entrypoint)]`: Primary Vite browser entrypoint mounting `<React.StrictMode><App /></React.StrictMode>` onto `#root` when `document.getElementById("root")` is non-null.
- `[reportWebVitals.js:default (reportWebVitals)]`: Optional callback helper `(onPerfEntry) => void` dynamically importing `web-vitals` v6 (`onCLS`, `onINP`, `onFCP`, `onLCP`, `onTTFB`) when `typeof onPerfEntry === "function"`.
- `[setupTests.js:(test setup)]`: Vitest JSDOM setup module registering `@testing-library/jest-dom`, `window.matchMedia` and `HTMLCanvasElement.prototype.getContext` 2D mocks, and `@react-pdf/renderer` / `chart.js` module stubs.
- `[App.css:(stylesheet)]`: Standalone documentation comment stylesheet retained in `src/` (global design tokens and layout rules live in `./theme/vintage.css` and `./theme/vintageTheme.js`; not imported by `App.jsx` or `main.jsx`).
- [Components](./Components/README.md): React-Admin resource views, forms, PDF export, somatocarta visualizations, Chart.js wrappers, modals, and layout chrome.
- [Providers](./Providers/README.md): Hasura authentication/profile provider, bypass auth provider, custom Hasura field/variable builders, Polyglot i18n provider, and anthropometric calculation engine (`retultsProvider.js`).
- [Utils](./Utils/README.md): PBKDF2-HMAC-SHA256 password hashing, HMAC-SHA256 session integrity helpers, backwards-compatible password verification, and password-strength evaluation utilities (`cryptoUtils.js`).
- [config](./config/README.md): Static default module flags (`features.json`) and runtime `localStorage`-backed feature preference hooks (`features.js`).
- [e2e-simulation](./e2e-simulation/README.md): Deterministic Mulberry32 PRNG, anthropometry/paraclinical arbitrary generators, and property-based test runner (`pbtEngine.js`).
- [theme](./theme/README.md): Material UI v9 light-mode heritage palette and input slot overrides (`vintageTheme.js`), paired with global stylesheet `vintage.css`.

## Invariants
- `[App.jsx:shouldBypassLogin]`: Authentication is enabled by default; `byPassAuthProvider` is selected strictly when `(process.env.REACT_APP_ENABLE_LOGIN || '').trim().toLowerCase() === 'false'` or `(process.env.REACT_APP_BYPASS_LOGIN || '').trim().toLowerCase() === 'true'`.
- `[App.jsx:createApolloClient]`: Merges `getHasuraHeaders()` onto every GraphQL operation context (`Authorization: Bearer <jwt>` when a JWT is present, falling back to `'x-hasura-admin-secret'` only when configured).
- `[App.jsx:App]`: Guards async `buildHasuraProvider({ client }, { buildFields: customBuildFields }, customBuildVariables)` state updates behind `isMounted`; renders an accessible `<main role="alert">` error landmark (`<h1>Error Initializing Data Provider</h1>` and `<p>{error.message || 'Could not connect to Hasura GraphQL backend.'}</p>`) when initialization rejects, and renders `<main aria-busy="true"><p>Loading Anthropometry App...</p></main>` while `dataProvider` is `null`.
- `[App.jsx:App]`: Evaluates `<Admin>` render-function `(permissions) => ...` to gate `"user"`, `"measurement"`, and `"referenced_somatotype"` `<Resource>` mounts on `isFeatureEnabled(name)`, `"nutritionist"` on `isFeatureEnabled('nutritionist') && (!permissions || permissions?.role === 'admin')`, and `/results/:measurementId` on `isFeatureEnabled('results_analytics')`.
- `[main.jsx:(entrypoint)]`: Guards `ReactDOM.createRoot(rootElement).render(...)` behind `if (rootElement)`.
- `[reportWebVitals.js:reportWebVitals]`: Executes dynamic `import("web-vitals")` if and only if `typeof onPerfEntry === "function"`.

## Side Effects
- `[App.jsx:./theme/vintage.css]`: Imports global CSS custom properties, `.sr-only` accessibility rules, and React-Admin layout overrides at module load time.
- `[App.jsx:App]`: Runs an async `useEffect` creating an `ApolloClient` (`createApolloClient`) and calling `buildHasuraProvider`, logging failures via `console.error`, and subscribes to feature-flag updates via `useFeaturePreferences()`.
- `[main.jsx:(entrypoint)]`: Queries `document.getElementById("root")` and mounts the React component tree into the browser DOM at module evaluation time.
- `[reportWebVitals.js:reportWebVitals]`: Dynamically imports `"web-vitals"` and registers `onCLS`, `onINP`, `onFCP`, `onLCP`, and `onTTFB` listeners with `onPerfEntry`.
- `[setupTests.js:(test setup)]`: Mutates `window.matchMedia` and `HTMLCanvasElement.prototype.getContext` and registers `vi.mock` stubs for `@react-pdf/renderer`, `chart.js/auto`, and `chart.js` during Vitest runs.

## Verification
- Run: `npm run lint && npm test`
