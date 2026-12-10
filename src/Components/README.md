# Components

## Overview
User interface package grouping all React-Admin resource views, anthropometric evaluation forms, client-side PDF report generation, Heath-Carter somatocarta visualizations, Chart.js analytical charts, authentication and specialist profile dialogs, runtime module configuration, and application layout chrome.

## Interface & Static Assets
- `[logo.jpg:(asset)]`: Direct static brand mark image consumed by [`./Measurements/ExportablePDF.jsx`](./Measurements/ExportablePDF.jsx) when generating client-side A4 PDF anthropometric reports.

## Subdirectories & Boundaries
- [BarChart](./BarChart/README.md) - React functional component rendering a single-dataset Chart.js bar chart inside a titled region container with description, `.sr-only` data summary, and reduced-motion-aware `<canvas>`.
- [Empty](./Empty/README.md) - Stateless empty-state placeholder component for React-Admin resource views rendering a `useId()`-labeled localized message region and a `CreateButton` action.
- [Layout](./Layout/README.md) - Application shell (`NutritionAppLayout`, `NutritionAppBar`) and navigation menu (`NutritionAppMenu`) wiring React-Admin layout chrome, locale toggling, desktop/mobile specialist profile controls, logout, onboarding tour launch, and feature-/role-gated resource links.
- [LineChart](./LineChart/README.md) - React functional component rendering a translated single-dataset Chart.js line chart onto a `useId()`-uniqued, reduced-motion-aware canvas using React-Admin i18n keys.
- [LineChartField](./LineChartField/README.md) - React-Admin field component fetching `measurement` records for the active user record and rendering a selectable 26-metric chronological time series via `LineChart`.
- [Login](./Login/README.md) - Authentication entry screen (`LoginPage`) and companion password-recovery assistance dialog (`ForgotPasswordModal`) delegating sign-in and administrator recovery guidance to `authProvider`.
- [Measurements](./Measurements/README.md) - React-Admin CRUD, physiological input validation (`MeasurementFormFields`), categorized ISAK detail inspection (`MeasurementShowPageTable`), and client-side A4 PDF report export (`ExportablePDF`) for the `measurement` resource.
- [Nutritionist](./Nutritionist/README.md) - React-Admin CRUD (with PBKDF2 initial/reset password hashing) and specialist profile inspection views for the `nutritionist` resource.
- [PieChart](./PieChart/README.md) - React functional component rendering a reduced-motion-aware Chart.js pie chart onto an `aria-hidden` canvas paired with a `useId()`-linked `.sr-only` list of label/value pairs.
- [PolarChart](./PolarChart/README.md) - React functional component rendering a reduced-motion-aware Chart.js polar area chart onto an `aria-hidden` canvas paired with a `useId()`-linked `.sr-only` list of label/value pairs.
- [Profile](./Profile/README.md) - Specialist profile and credential management modal (`NutritionistProfileModal`) loading metadata and submitting contact and strength-validated password updates via `authProvider`.
- [ReferencedSomatotype](./ReferencedSomatotype/README.md) - React-Admin CRUD, dynamic Heath-Carter coordinate derivation, and morphological visualization package (`SomatocartaSVG`, `MorphologicalAnalysis`, `SomatotypeMetricCard`) for sport reference somatotype benchmarks (`referenced_somatotype` resource).
- [Results](./Results/README.md) - Anthropometric calculation report (`Results`) and longitudinal 24-metric progression charting components (`ResultsChart`, `ResultsFieldChart`).
- [ScatterChart](./ScatterChart/README.md) - React functional component (`ScatterChart`) and bounds helper (`computeSomatochartBounds`) rendering a localized, reduced-motion-aware Chart.js Cartesian Somatochart scatter plot.
- [Separator](./Separator/README.md) - Memoized decorative vertical spacing component rendering an `aria-hidden` Material UI `Box` with `1em` top padding.
- [Settings](./Settings/README.md) - Module and feature-flag configuration modal (`FeatureSettingsModal`) providing quick presets, individual module switch toggles, and default resets via `useFeaturePreferences`.
- [TimeField](./TimeField/README.md) - React-Admin record field component formatting valid ISO timestamps or `HH:MM[:SS]` wall-clock strings via `Intl.DateTimeFormat` / `Temporal.PlainTime` as an HTML `<time>` element or a `'—'` placeholder `<span>`.
- [Tour](./Tour/README.md) - Guided 6-step localized onboarding modal (`AtelierTour`) introducing core anthropometry workflows and persisting completion in `localStorage`.
- [Users](./Users/README.md) - React-Admin patient management, clinical dossier inspection (`UserShow`), and RFC-4180 CSV batch onboarding (`UserImportModal`) for the `user` resource.
