# Specification: Reference Somatotype Module (`referenced_somatotype`)

## Overview
Specification for the **Reference Somatotype** (`referenced_somatotype`) CRUD, live Heath-Carter Somatocarta visualization, and sport-agnostic morphological analysis module in **Atelier Antropometría**. All components align with the repository's heritage laboratory aesthetic, bilingual (`es`/`en`) React-Admin i18n system, and Material UI v9 responsive layout primitives.

## Architecture & Module Files
- **Directory Contract**: [`src/Components/ReferencedSomatotype/README.md`](./src/Components/ReferencedSomatotype/README.md)
- **List View**: [`ReferencedSomatotypeList.jsx`](./src/Components/ReferencedSomatotype/ReferencedSomatotypeList.jsx) — Responsive React-Admin `<List>` with localized case-insensitive sport search (`sport@_ilike`, `inputMode="search"`), zero-safe `<SimpleList linkType="show">` below `sm`, and keyboard-scrollable `<Datagrid rowClick="show">` (`role="region"`, `tabIndex={0}`) on desktop.
- **Create & Edit Views**: [`ReferencedSomatotypeCreate.jsx`](./src/Components/ReferencedSomatotype/ReferencedSomatotypeCreate.jsx) and [`ReferencedSomatotypeEdit.jsx`](./src/Components/ReferencedSomatotype/ReferencedSomatotypeEdit.jsx) — React-Admin `<Create>` and `<Edit>` containers wrapping [`ReferencedSomatotypeForm.jsx`](./src/Components/ReferencedSomatotype/ReferencedSomatotypeForm.jsx).
- **Form & Live Preview**: [`ReferencedSomatotypeForm.jsx`](./src/Components/ReferencedSomatotype/ReferencedSomatotypeForm.jsx) — `<SimpleForm>` with `useId()`-linked field labels and decimal `inputMode` hints capturing `sport`, boolean `gender` (`true` = male, `false` = female), `endomorph`, `mesomorph`, `ectomorph`, and dynamically synchronized Heath-Carter `(x, y)` coordinates (`computeHeathCarterCoordinates`, `HeathCarterCoordinateSync`) alongside a real-time Somatocarta preview (`FormLivePreview`).
- **Detail Dashboard View**: [`ReferencedSomatotypeShow.jsx`](./src/Components/ReferencedSomatotype/ReferencedSomatotypeShow.jsx) — Responsive bento-ledger dashboard displaying profile metadata, three [`SomatotypeMetricCard.jsx`](./src/Components/ReferencedSomatotype/SomatotypeMetricCard.jsx) summaries, single-point [`SomatocartaSVG.jsx`](./src/Components/ReferencedSomatotype/SomatocartaSVG.jsx) chart, [`MorphologicalAnalysis.jsx`](./src/Components/ReferencedSomatotype/MorphologicalAnalysis.jsx) narrative cards, and a self-contained Atelier laboratory footer.
- **SVG Somatocarta & Numeric Guards**: [`SomatocartaSVG.jsx`](./src/Components/ReferencedSomatotype/SomatocartaSVG.jsx) — Exports `hasNumericValue`, `resolveSomatotypeNumber`, and `SomatocartaSVG` (`500x400` accessible `role="img"` SVG Heath-Carter Somatocarta with `useId()`-namespaced `<title>`, `<desc>`, and grid `<pattern>` IDs, localized vertex labels via `useTranslate()`, and a static-flow Cartesian coordinate readout `<Paper>` below the `<svg>` across all breakpoints).
- **Component Metric Card**: [`SomatotypeMetricCard.jsx`](./src/Components/ReferencedSomatotype/SomatotypeMetricCard.jsx) — 2-decimal Heath-Carter component card (`endo`, `meso`, `ecto`) with `[0, 100]` clamped, `aria-label`ed `LinearProgress` indicator.
- **Morphological Analysis**: [`MorphologicalAnalysis.jsx`](./src/Components/ReferencedSomatotype/MorphologicalAnalysis.jsx) — Exports `classifySomatotypeProfile` (7 Heath-Carter morphotype categories) and `MorphologicalAnalysis` rendering localized sport-agnostic physiological, aptitude, and training/nutrition guidance.

## Tech Stack & Atelier Design Tokens
- **Framework**: React 19, React-Admin 5 (`<List>`, `<Create>`, `<Edit>`, `<Show>`, `<SimpleForm>`, `useRecordContext`, `useTranslate`).
- **UI & Grid System**: Material UI v9 (`@mui/material`) using Grid `size` props (`<Grid container spacing={...}>` with `<Grid size={{ xs: 12, sm: ..., md: ..., lg: ... }}>`; never legacy `item` props).
- **Unified Atelier Antropometría Palette** ([`src/theme/vintageTheme.js`](./src/theme/vintageTheme.js), [`src/theme/vintage.css`](./src/theme/vintage.css)):
  - **Primary Botanical Forest Green**: `#1b3b2b` (dark `#032517`, light `#456553`, contrast `#fcf9f4`)
  - **Secondary Antique Brass / Gold**: `#c29b38` (dark `#775a00`, light `#fed269`, contrast `#1c1c19`)
  - **Surfaces & Parchment**: `#fcf9f4` (page parchment), `#faf7f2` / `#f6f3ee` (low surfaces), `#f0ede9` (surface container), `#ffffff` (card paper)
  - **Ink & Ledger Dividers**: `#1c1c19` (primary ink), `#424843` (muted ink), `rgba(3, 37, 23, 0.16)` `1px solid` ledger card borders and subtle `<Divider>` rules
  - **Typography**: `'EB Garamond', Georgia, serif` (headings), `'Inter', sans-serif` (UI/body), `'JetBrains Mono', monospace` (coordinates and biometric indices)
  - **Self-Contained Assets**: Pure CSS/SVG Atelier headers and footers with zero external image requests.

## Functional & Layout Requirements

### 1. Dynamic Heath-Carter `(X, Y)` Derivation & Zero-Safe Parsing
- **Automatic Coordinate Calculation**: In [`ReferencedSomatotypeForm.jsx`](./src/Components/ReferencedSomatotype/ReferencedSomatotypeForm.jsx), `computeHeathCarterCoordinates(endomorph, mesomorph, ectomorph)` and `HeathCarterCoordinateSync` (`useFormContext().setValue`) automatically compute and synchronize Cartesian Somatocarta coordinates whenever `endomorph`, `mesomorph`, or `ectomorph` change:
  - `x = +(ectomorph - endomorph).toFixed(2)`
  - `y = +(2 * mesomorph - (endomorph + ectomorph)).toFixed(2)`
- **Zero-Safe Numeric Resolution**: Across [`SomatocartaSVG.jsx`](./src/Components/ReferencedSomatotype/SomatocartaSVG.jsx), [`ReferencedSomatotypeForm.jsx`](./src/Components/ReferencedSomatotype/ReferencedSomatotypeForm.jsx), [`ReferencedSomatotypeShow.jsx`](./src/Components/ReferencedSomatotype/ReferencedSomatotypeShow.jsx), [`ReferencedSomatotypeList.jsx`](./src/Components/ReferencedSomatotype/ReferencedSomatotypeList.jsx), [`SomatotypeMetricCard.jsx`](./src/Components/ReferencedSomatotype/SomatotypeMetricCard.jsx), and [`MorphologicalAnalysis.jsx`](./src/Components/ReferencedSomatotype/MorphologicalAnalysis.jsx), numeric values are validated via `hasNumericValue(val)` (`val !== null && val !== undefined && val !== '' && !Number.isNaN(Number(val))`) and `resolveSomatotypeNumber(val, fallback)` so valid `0` (`0.00`) components and `(0, 0)` coordinates render without fallback substitution.

### 2. Form View ([`ReferencedSomatotypeCreate.jsx`](./src/Components/ReferencedSomatotype/ReferencedSomatotypeCreate.jsx), [`ReferencedSomatotypeEdit.jsx`](./src/Components/ReferencedSomatotype/ReferencedSomatotypeEdit.jsx), [`ReferencedSomatotypeForm.jsx`](./src/Components/ReferencedSomatotype/ReferencedSomatotypeForm.jsx))
- **Discipline & Sex Inputs**: Sport discipline `TextInput` (`sport`) and localized boolean `SelectInput` (`gender`: `true` = male, `false` = female).
- **Somatotype Component Cards**: Three MUI v9 `<Grid size={{ xs: 12, md: 4 }}>` input cards for `endomorph`, `mesomorph`, and `ectomorph` (`step={0.1}`).
- **Cartesian Coordinate Inputs & Live Somatocarta Preview**: Synchronized `x` and `y` `NumberInput` fields (`<Grid size={{ xs: 12, md: 6 }}>`, `step={0.01}`) paired with a real-time [`SomatocartaSVG.jsx`](./src/Components/ReferencedSomatotype/SomatocartaSVG.jsx) preview and musculoskeletal/adiposity balance bars (`[0, 100]`).
- **Toolbar Actions**: Primary save button (`GUARDAR`) and edit-only delete reference button (`ELIMINAR REFERENCIA` / localized `somatotype.delete_reference` when `record?.id` exists), rendered in `CustomFormToolbar` (full-width stacked on `xs`, inline on `sm`+, with no overlapping fixed mobile `<Fab>`).

### 3. Detail View & Sport-Agnostic Analysis ([`ReferencedSomatotypeShow.jsx`](./src/Components/ReferencedSomatotype/ReferencedSomatotypeShow.jsx), [`MorphologicalAnalysis.jsx`](./src/Components/ReferencedSomatotype/MorphologicalAnalysis.jsx), [`SomatocartaSVG.jsx`](./src/Components/ReferencedSomatotype/SomatocartaSVG.jsx))
- **Responsive Bento Layout**: Stacked single-column layout on mobile (`xs`/`sm`) and multi-column MUI v9 `<Grid size={{ ... }}>` layout on desktop (`lg`).
- **Single-Point Reference Somatocarta**: [`SomatocartaSVG.jsx`](./src/Components/ReferencedSomatotype/SomatocartaSVG.jsx) maps `(x, y)` onto the `500x400` SVG canvas (`pointX = 250 + numX * 20`, `pointY = 200 - numY * 20`) with localized vertex titles (`MESOMORFO`, `ENDOMORFO`, `ECTOMORFO`) and a static-flow Cartesian coordinate readout card (`position: 'static'`) below the `<svg>`, without arbitrary offset target dots or overlapping overlays.
- **Sport-Agnostic Morphological Classification**: [`MorphologicalAnalysis.jsx`](./src/Components/ReferencedSomatotype/MorphologicalAnalysis.jsx) (`classifySomatotypeProfile`) classifies ratings into seven canonical Heath-Carter categories (`central`, `endomorph`, `mesomorph`, `ectomorph`, `meso_endo`, `meso_ecto`, `endo_ecto`) and renders localized, sport-neutral physiological descriptions, discipline-labeled aptitude summaries, and training/nutrition recommendations.

## Verification
- Unit and integration tests in [`ReferencedSomatotypeForm.test.jsx`](./src/Components/ReferencedSomatotype/ReferencedSomatotypeForm.test.jsx) and [`ReferencedSomatotypeShow.test.jsx`](./src/Components/ReferencedSomatotype/ReferencedSomatotypeShow.test.jsx) (`npm test`).
- Static analysis and production bundle verification (`npm run lint && npm run build`).
