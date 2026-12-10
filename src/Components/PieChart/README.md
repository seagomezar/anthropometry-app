# PieChart

## Overview

React functional component that renders a Chart.js pie chart onto an `aria-hidden` `<canvas>` alongside a visually hidden screen-reader-only (`.sr-only`, defined in `src/theme/vintage.css`) list of label/value pairs.

## Interface

- `[PieChart.jsx:PieChart]` — Default-exported React functional component `PieChart({ data, title })` generating `summaryId = React.useId()` and rendering a bounded `@mui/material` `<Box ref={containerRef} role="img" aria-label={title} aria-describedby={summaryId}>` (`height: { xs: 240, sm: 300 }`) containing `<canvas ref={canvasRef} aria-hidden="true" />` and `<ul id={summaryId} className="sr-only">` of `{label}: {data.values[index]}` items when `data && Array.isArray(data.labels) && Array.isArray(data.values)` is truthy, or an empty fragment (`<></>`) otherwise.

## Invariants

- `[PieChart.jsx:PieChart]` — Both JSX rendering and `React.useEffect` guard chart creation with `data && Array.isArray(data.labels) && Array.isArray(data.values)`, and `useEffect` additionally checks `canvasRef.current` and `canvasRef.current.getContext('2d')`.
- `[PieChart.jsx:prefersReducedMotion]` / `[PieChart.jsx:PieChart]` — Chart configuration fixes `type: 'pie'`, `data.labels: data.labels`, `options: { responsive: true, maintainAspectRatio: false, ...(reducedMotion ? { animation: false } : {}) }` (where `prefersReducedMotion()` checks `window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches`), and a single dataset with `label: title`, `data: data.values`, `borderWidth: 1`, `backgroundColor: ['rgba(27, 59, 43, 0.85)', 'rgba(194, 155, 56, 0.85)', 'rgba(69, 101, 83, 0.85)']`, and `hoverOffset: 4`.
- `[PieChart.jsx:PieChart]` — Attaches a `ResizeObserver` (`graph.resize()`) to `containerRef.current` when `typeof ResizeObserver !== 'undefined'`, and effect cleanup disconnects the observer and invokes `graph.destroy()` on component unmount or whenever `[data, title]` changes.

## Side Effects

- `[PieChart.jsx:Chart]` — Imports `{ Chart }` from `'chart.js/auto'`, triggering Chart.js component auto-registration at module load time.
- `[PieChart.jsx:PieChart]` — `React.useEffect` queries `window.matchMedia('(prefers-reduced-motion: reduce)')`, obtains a 2D rendering context via `canvasRef.current.getContext('2d')`, mutates the `<canvas>` DOM node via `new Chart(ctx, ...)`, observes `containerRef.current` via `ResizeObserver` when available, and disconnects the observer and destroys the chart instance via `graph.destroy()` during cleanup.

## Verification

- Run: `npm run lint && npm test`
