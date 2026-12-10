# Layout

## Overview

Application shell and navigation menu components for the React-Admin interface. `NutritionAppLayout` wraps the core `react-admin` `Layout` with a custom top `AppBar` (`NutritionAppBar`) and sidebar menu (`NutritionAppMenu`), wiring locale toggling, desktop and mobile specialist profile access, session logout, onboarding tour auto-launch (`isTourAutomatic`), and module-level feature gating.

## Interface

- `[NutritionAppLayout.jsx:NutritionAppBar]` — Named React component `(props) => JSX.Element` rendering the top `react-admin` `AppBar` (`toolbar={<></>}`, `userMenu={false}`) with brand title/subtitle, ES/EN locale toggle, desktop/tablet manual tutorial and module settings buttons (`sm`+), desktop identity `Chip` (`md`+), compact tablet specialist profile `IconButton` (`sm` to `md`), logout `IconButton`, and mounted `FeatureSettingsModal`, `AtelierTour`, and `NutritionistProfileModal` dialogs.
- `[NutritionAppLayout.jsx:NutritionAppLayout]` — Named React component `(props) => JSX.Element` configuring `react-admin` `Layout` with `appBar={NutritionAppBar}`, `menu={NutritionAppMenu}`, and horizontal overflow containment styles.
- `[NutritionAppMenu.jsx:NutritionAppMenu]` — Named React component `(props) => JSX.Element` rendering `react-admin` `Menu` with feature- and permission-gated `Menu.ResourceItem` entries (`"user"`, `"measurement"`, `"nutritionist"`, `"referenced_somatotype"`), a mobile `"Tutorial"` `MenuItem` (`xs`), a mobile/tablet specialist profile `MenuItem` (`< md`), a module-configuration `MenuItem`, and mounted `FeatureSettingsModal`, `NutritionistProfileModal`, and `AtelierTour` dialogs.

## Invariants

- `[NutritionAppLayout.jsx:NutritionAppBar]` — Passes `toolbar={<></>}` and `userMenu={false}` to suppress duplicate React-Admin `LocalesMenuButton`, `LoadingIndicator`, and `UserMenu` controls; on initial mount (`useEffect(..., [])`), sets both `isTourAutomatic` and `tourOpen` to `true` if and only if `localStorage.getItem(TOUR_STORAGE_KEY) !== 'true'` (`TOUR_STORAGE_KEY` imported from `../Tour/AtelierTour`); manual clicks via `handleOpenManualTour` set `isTourAutomatic` to `false` and `tourOpen` to `true`, and `handleCloseTour` resets both to `false`.
- `[NutritionAppLayout.jsx:handleToggleLocale]` — Alternates locale strictly between `'es'` and `'en'` (`locale === 'es' ? 'en' : 'es'`).
- `[NutritionAppLayout.jsx:NutritionAppBar]` — Hides the AppBar `Tutorial` and `Módulos` buttons on `xs` (`display: { xs: 'none', sm: 'inline-flex' }`), sets explicit `type="button"` on all AppBar action buttons, prefixes visible-text button `aria-label`s with their exact visible label (`${localeCode} — ${localeSwitchHint}`, `${tourLabel} — ${tourTooltip}`, `${modulesLabel} — ${modulesTooltip}`), renders the desktop identity `Chip` (`display: { xs: 'none', md: 'inline-flex' }`) when `identity?.fullName` is truthy (selecting the admin shield icon/label strictly when `permissions?.role === 'admin'`), and renders a compact `36x36px` profile `IconButton` on `sm`..`md` (`display: { xs: 'none', sm: 'inline-flex', md: 'none' }`), while `NutritionAppMenu` exposes Tutorial (`xs`), Profile (`< md`), and Modules in the navigation drawer.
- `[NutritionAppLayout.jsx:NutritionAppLayout]` — Constrains horizontal layout overflow (`minWidth: 0`, `width: '100%'`, `maxWidth: '100%'`, `overflowX: 'hidden'`) across the root `Layout`, `.RaLayout-appFrame`, `.RaLayout-contentWithSidebar`, and `.RaLayout-content`, layering `minHeight: '100vh'` with `'@supports (min-height: 100dvh)': { minHeight: '100dvh' }` on `Layout` and `.RaLayout-appFrame`.
- `[NutritionAppMenu.jsx:isAdmin]` — Evaluates `const isAdmin = !permissions || permissions?.role === 'admin'`, treating unloaded/falsy `permissions` as admin for menu visibility.
- `[NutritionAppMenu.jsx:NutritionAppMenu]` — Constrains sidebar menu items (`width: '100%'`, `maxWidth: '100%'`, `minWidth: 0`, `whiteSpace: 'normal'`, `minHeight: 40`, inset `:focus-visible` outline, `overscrollBehavior: 'contain'`), gates `"user"`, `"measurement"`, and `"referenced_somatotype"` `Menu.ResourceItem` entries on `isFeatureEnabled(name)` (`../../config/features`), gates `"nutritionist"` on `isFeatureEnabled('nutritionist') && isAdmin`, and exposes `"Tutorial"` on `xs` (`display: { xs: 'flex', sm: 'none' }`), `"Mi Perfil Profesional"` below `md` (`display: { xs: 'flex', md: 'none' }`), and `"Configuración de Módulos"` across all breakpoints.
- `[NutritionAppMenu.jsx:hasAnyResource]` — Displays the localized fallback notice (`app.no_active_modules`) when no resource item is enabled while keeping tutorial, profile, and module-configuration `MenuItem` controls accessible.

## Side Effects

- `[NutritionAppLayout.jsx:NutritionAppBar]` — Reads `localStorage.getItem(TOUR_STORAGE_KEY)` on mount to determine initial `AtelierTour` auto-launch state.
- `[NutritionAppLayout.jsx:handleToggleLocale]` — Mutates React-Admin locale state via `setLocale` from `useLocaleState()`.
- `[NutritionAppLayout.jsx:NutritionAppBar]` — Reads auth state via `useGetIdentity()` and `usePermissions()`, and triggers session sign-out via `logout()` from `useLogout()`.
- `[NutritionAppLayout.jsx:NutritionAppBar]` — Mounts modal dialogs `FeatureSettingsModal` (`../Settings/FeatureSettingsModal`), `AtelierTour` (`../Tour/AtelierTour`, passing `isAutomatic={isTourAutomatic}`), and `NutritionistProfileModal` (`../Profile/NutritionistProfileModal`).
- `[NutritionAppMenu.jsx:NutritionAppMenu]` — Subscribes to feature flags via `useFeaturePreferences()` (`../../config/features`) and permissions via `usePermissions()`, and mounts `FeatureSettingsModal`, `NutritionistProfileModal`, and `AtelierTour` (`isAutomatic={false}`) instances.

## Verification

- Run: `npm run lint && npm test`
