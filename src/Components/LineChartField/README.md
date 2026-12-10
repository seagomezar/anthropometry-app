# LineChartField

## Overview

React-Admin field component that fetches `'measurement'` records associated with the current user record, lets the user select an anthropometric or laboratory metric from a MUI `Select` menu, and renders the chronological time series with [LineChart](../LineChart/README.md).

## Interface

- `[LineChartField.jsx:LineChartField]` — Default-exported React functional component `LineChartField()` that reads the active record via `useRecordContext()`, queries `'measurement'` records via `useGetManyReference`, and renders an overflow-contained MUI `Card` containing a padded full-width ellipsis metric `Select` (`size="small"`, labeled via `inputProps={{ 'aria-label': metricSelectLabel }}` and `SelectDisplayProps={{ 'aria-label': metricSelectLabel }}`) and `LineChart` (`title={selectedOption}`, `x={dataX}`, `y={dataY}`, `translationSource="resources.measurement.fields."`), or returns `null` when no record is present in context.
- `[LineChartField.jsx:LineChartField.propTypes]` — Runtime prop declaration `{ source: PropTypes.string }` for React-Admin field compatibility.

## Invariants

- `[LineChartField.jsx:LineChartField]` — Returns `null` when `!record` (`useRecordContext()` is falsy) and gates `useGetManyReference('measurement', { target: 'user_id', id: record?.id }, { enabled: Boolean(record?.id) })` behind `Boolean(record?.id)`.
- `[LineChartField.jsx:LineChartField]` — Initializes `selectedOption` to `'weight'` once via `useState('weight')` and preserves the user's active `selectedOption` across `data` refetches without resetting.
- `[LineChartField.jsx:options]` — Restricts selectable metrics to a fixed 26-entry `useRef` list (`'creatinine'`, `'dm_elbow'`, `'dm_knee'`, `'dm_wrist'`, `'height'`, `'plg_abdominal'`, `'plg_armpit'`, `'plg_calf'`, `'plg_chest'`, `'plg_subscapular'`, `'plg_suprailiac'`, `'plg_supraspinal'`, `'plg_thigh'`, `'plg_triceps'`, `'prm_arm'`, `'prm_calf'`, `'prm_chest'`, `'prm_hip'`, `'prm_thigh'`, `'prm_waist'`, `'t3_t4'`, `'triglycerides'`, `'uric_acid'`, `'weight'`, `'x'`, `'y'`), translating labels under `'resources.measurement.fields.' + o`.
- `[LineChartField.jsx:sortedData]` / `[LineChartField.jsx:compareEvaluationDates]` — Sorts `data` non-mutatingly via `data.toSorted(...)` without modifying React Query's cached array in place, ordering ascending by numeric `control` (`Number.parseInt(control, 10)`) with fallback to `compareEvaluationDates(a?.evaluation_date, b?.evaluation_date)` (comparing `YYYY-MM-DD` ISO calendar strings lexicographically before `Date.parse`), and derives `dataX` (`entry.evaluation_date`) and `dataY` (`entry[selectedOption]`) via `useMemo`.

## Side Effects

- `[LineChartField.jsx:LineChartField]` — Triggers React-Admin data-provider requests via `useGetManyReference('measurement', { target: 'user_id', id: record?.id }, { enabled: Boolean(record?.id) })` and reads i18n translations via `useTranslate()`.

## Verification

- Run: `npm run lint && npm test`
