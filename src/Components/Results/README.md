# Results

## Overview

Anthropometric calculation report and longitudinal metric charting package. Renders single-evaluation body-composition ledger tables, feature-gated somatotype/BMI/fat-percentage chart accordions (`Results`), and 24-metric chronological progression line-chart selectors (`ResultsChart` and React-Admin field wrapper `ResultsFieldChart`).

## Interface

- `[Results.jsx:Results]`: Named export `React.memo` zero-prop component `()`; reads `measurementId` from `react-router-dom` `useParams()` and renders the anthropometric report header, three horizontally scrollable `TabulatedLedgerTable` metric tables (`.vintage-table-container`, `overflowX: 'auto'`), and (when `isFeatureEnabled('results_analytics')` is truthy) `unmountOnExit` chart accordions containing somatotype `PolarChart` and `ScatterChart`, fat-percentage and BMI `BarChart`s, and historic `ResultsChart`.
- `[ResultsChart.jsx:ResultsChart]`: Default export component `({ user })` accepting `{ id, gender }` and rendering an overflow-contained MUI `<Card>` with a padded full-width 24-option ellipsis metric `<Select fullWidth size="small">` (default `'imc'`) and `<LineChart>` of chronological `measurement` results for that user.
- `[ResultsFieldChart.jsx:ResultsFieldChart]`: Default export zero-prop React-Admin field component `()` reading the user record from `useRecordContext()` (`record?.id`, `record.gender`) to render an overflow-contained `<Card>` with a padded full-width 24-option ellipsis metric `<Select fullWidth size="small">` (default `'imc'`) and `<LineChart>` of chronological `measurement` results, or `null` when `!record`.

## Invariants

- `[Results.jsx:Results]` / `[Results.jsx:TabulatedLedgerTable]`: Renders a loading state while `isLoading || !data` from `useGetOne('measurement', { id: measurementId })`; resolves sex via `isMaleGender(userData?.gender)` when `data.user_id` is present (`true` fallback otherwise), resets `referecedSomatotype` to `{ x: 0, y: 0 }` whenever `data.referenced_somatotype_id` is falsy, formats `null`/`undefined`/`NaN` metrics as `'—'` via `[Results.jsx:formatMetric]`, labels `ponderalIndex` in `'cm/kg¹ᐟ³'` and `desiredFat2MethodPercentage` in `'kg'`, wraps each `TabulatedLedgerTable` in `<TableContainer role="region" tabIndex={0} aria-labelledby={captionId} className="vintage-table-container">` with `<caption id={captionId} className="sr-only">`, `<TableCell scope="col">`, and `<TableCell component="th" scope="row">`, namespaces all 5 `<AccordionSummary>` / `<AccordionDetails>` `id` and `aria-controls` pairs via `React.useId()`, passes `data={{ labels, values }}` to `<PolarChart />`, mounts collapsed chart accordions with `slotProps={{ transition: { unmountOnExit: true } }}`, and gates all chart accordions behind `isFeatureEnabled('results_analytics')`.
- `[Results.jsx:isUnauthorized]`: Blocks report rendering and displays a restricted-access `<Paper role="alert">` card linking to `/measurement` when `permissions?.role === 'nutritionist'` and `(!data.nutritionist_id || Number(data.nutritionist_id) !== Number(permissions?.nutritionistId))`.
- `[ResultsChart.jsx:ResultsChart]` / `[ResultsFieldChart.jsx:ResultsFieldChart]`: Gate `useGetManyReference` with `{ enabled: Boolean(user?.id) }` / `{ enabled: Boolean(record?.id) }`; label `<Select>` via localized `inputProps={{ 'aria-label': metricSelectLabel }}` and `SelectDisplayProps={{ 'aria-label': metricSelectLabel }}`; sort measurements chronologically (`YYYY-MM-DD` calendar-safe `compareEvaluationDates`, then numeric `control`, then `id`) via non-mutating `items.toSorted(...)` (`sortMeasurementsChronologically`); compute sex-specific metrics via `isMaleGender(...)`; and preserve `selectedOption` across `data` refetches (`ResultsFieldChart` returns `null` when `!record`).

## Side Effects

- `[Results.jsx:Results]`: Reads `measurementId` via `useParams()`, calls `useGetOne('measurement', { id: measurementId })`, `usePermissions()`, `useTranslate()`, and `useFeaturePreferences()`, imperatively invokes `dataProvider.getOne('user', { id: data.user_id })` and conditional `dataProvider.getOne('referenced_somatotype', { id: data.referenced_somatotype_id })` in `useEffect` (logging failures via `console.warn`), and renders `RouterLink` navigation to `/measurement`, `/measurement/${data.id}/show`, `/user/${data.user_id}/show`, and `/measurement/create?user_id=${data.user_id}`.
- `[ResultsChart.jsx:ResultsChart]`: Queries historical evaluations via `useGetManyReference('measurement', { target: 'user_id', id: user?.id }, { enabled: Boolean(user?.id) })` and reads localization via `useTranslate()`.
- `[ResultsFieldChart.jsx:ResultsFieldChart]`: Reads `useRecordContext()` and `useTranslate()`, and queries historical evaluations via `useGetManyReference('measurement', { target: 'user_id', id: record?.id }, { enabled: Boolean(record?.id) })`.

## Verification

- Run: `npm run lint && npm test`
