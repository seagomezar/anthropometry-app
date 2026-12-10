# PolarChart

## Overview

React functional component that renders a Chart.js polar area chart onto an `aria-hidden` `<canvas>` paired with a visually hidden screen-reader-only (`.sr-only`, defined in `src/theme/vintage.css`) list of label/value pairs, supporting both `{ data: { labels, values } }` and legacy `{ x, y }` prop shapes.

## Interface

- `[PolarChart.jsx:PolarChart]` — Default-exported React functional component `PolarChart({ data, x, y, title })` memoizing `resolved = data || (x && y ? { labels: x, values: y } : null)` (`React.useMemo`), generating `summaryId = React.useId()`, and rendering a bounded `@mui/material` `<Box ref={containerRef} role="img" aria-label={title} aria-describedby={summaryId}>` (`height: { xs: 240, sm: 300 }`) containing `<canvas ref={canvasRef} aria-hidden="true" />` and `<ul id={summaryId} className="sr-only">` of `{label}: {resolved.values[index]}` items when `resolved` has array `labels` and `values`, or `null` otherwise.

## Invariants

- `[PolarChart.jsx:PolarChart]` — Returns `null` and aborts `React.useEffect` chart instantiation whenever `!resolved || !Array.isArray(resolved.labels) || !Array.isArray(resolved.values)`, and additionally guards `canvasRef.current` and `canvasRef.current.getContext('2d')`.
- `[PolarChart.jsx:prefersReducedMotion]` / `[PolarChart.jsx:PolarChart]` — Chart configuration fixes `type: 'polarArea'`, `data.labels: resolved.labels`, `options: { responsive: true, maintainAspectRatio: false, ...(reducedMotion ? { animation: false } : {}) }` (where `prefersReducedMotion()` checks `window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches`), and a single dataset with `label: title`, `data: resolved.values`, `borderWidth: 1`, `backgroundColor: ['rgba(27, 59, 43, 0.8)', 'rgba(194, 155, 56, 0.85)', 'rgba(69, 101, 83, 0.8)']`, and `hoverOffset: 4`.
- `[PolarChart.jsx:PolarChart]` — Attaches a `ResizeObserver` (`graph.resize()`) to `containerRef.current` when `typeof ResizeObserver !== 'undefined'`, and effect cleanup disconnects the observer and invokes `graph.destroy()` on component unmount or whenever `[resolved, title]` changes.

## Side Effects

- `[PolarChart.jsx:Chart]` — Imports `{ Chart }` from `'chart.js/auto'`, triggering Chart.js component auto-registration at module load time.
- `[PolarChart.jsx:PolarChart]` — `React.useEffect` queries `window.matchMedia('(prefers-reduced-motion: reduce)')`, acquires a 2D rendering context via `canvasRef.current.getContext('2d')`, mutates the `<canvas>` DOM node via `new Chart(ctx, ...)`, observes `containerRef.current` via `ResizeObserver` when available, and disconnects the observer and destroys the chart instance via `graph.destroy()` during cleanup.

## Verification

- Run: `npm run lint && npm test`
