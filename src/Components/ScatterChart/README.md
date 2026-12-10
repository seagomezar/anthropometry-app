# ScatterChart

## Overview

React functional component and scale-bounds helper rendering a localized Chart.js Cartesian Somatochart scatter plot (`(X, Y)`) with highlighted `(0, 0)` origin axes and dynamic scale expansion.

## Interface

- `[ScatterChart.jsx:computeSomatochartBounds]` — Named export `(points = []) => { xMin: number, xMax: number, yMin: number, yMax: number }` computing symmetric X bounds (default `[-8, 8]`, expanding to `±Math.ceil(maxAbsX + 1)` when exceeded) and Y bounds (default `[-10, 16]`, expanding via `Math.floor(minYVal - 1)` / `Math.ceil(maxYVal + 1)` when exceeded) across finite `{ x, y }` points.
- `[ScatterChart.jsx:ScatterChart]` — Default-exported React functional component `ScatterChart({ labels, points, title })` generating `canvasId = React.useId()` and rendering a bounded `@mui/material` `<Box ref={containerRef}>` (`height: { xs: 260, sm: 340 }`) wrapping `<canvas ref={canvasRef} id={canvasId} role="img" aria-label={title || 'Somatochart'} />` when `points` is truthy, or `null` otherwise.

## Invariants

- `[ScatterChart.jsx:ScatterChart]` — Returns `null` when `!points`, and guards `React.useEffect` Chart.js instantiation with `if (!canvasRef.current || !Array.isArray(points)) return;` and `canvasRef.current.getContext('2d')`.
- `[ScatterChart.jsx:prefersReducedMotion]` / `[ScatterChart.jsx:ScatterChart]` — Configures `options: { responsive: true, maintainAspectRatio: false, ...(reducedMotion ? { animation: false } : {}), scales: ... }` (where `prefersReducedMotion()` checks `window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches`), builds one labeled dataset per point when `Array.isArray(labels) && labels.length === points.length && labels.length > 0` (falling back to a single dataset otherwise), binds localized X/Y axis titles (`somatotype.axis_x_title`, `somatotype.axis_y_title`) via `useTranslate()`, highlights `0`-tick gridlines (`lineWidth: 2`), and binds `<canvas id={canvasId}>` via `React.useId()`.
- `[ScatterChart.jsx:ScatterChart]` — Attaches a `ResizeObserver` (`graph.resize()`) to `containerRef.current` when `typeof ResizeObserver !== 'undefined'`, and effect cleanup disconnects the observer and invokes `graph.destroy()` on component unmount or whenever `[labels, points, title, translate]` changes.

## Side Effects

- `[ScatterChart.jsx:Chart]` — Imports `{ Chart }` from `'chart.js/auto'`, triggering Chart.js component auto-registration at module load time.
- `[ScatterChart.jsx:ScatterChart]` — Reads React-Admin localization via `useTranslate()`, queries `window.matchMedia('(prefers-reduced-motion: reduce)')`, acquires a 2D context from `canvasRef.current.getContext('2d')`, mutates the `<canvas>` DOM element via `new Chart(ctx, ...)`, observes `containerRef.current` via `ResizeObserver` when available, and disconnects the observer and destroys the chart instance via `graph.destroy()` during cleanup.

## Verification

- Run: `npm run lint && npm test`
