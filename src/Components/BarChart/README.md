# BarChart

## Overview

React functional component that renders a single-dataset Chart.js bar chart inside a titled region container with a description paragraph, a reduced-motion-aware `<canvas>`, and a visually hidden `.sr-only` data summary list.

## Interface

- `[BarChart.jsx:BarChart]` — Default-exported React functional component `BarChart({ x, y, title, description, ariaLabel })` generating per-instance IDs via `React.useId()` (`chartId`, `headingId`, `summaryId`) and rendering a `@mui/material` `<Box role="region" aria-label={ariaLabel || undefined} aria-labelledby={ariaLabel ? undefined : headingId}>` containing `<h2 id={headingId}>{title}</h2>`, conditional `{description && <p>{description}</p>}`, and a bounded responsive `<Box ref={containerRef}>` (`height: { xs: 220, sm: 280 }`) wrapping `<canvas ref={canvasRef} id={`${chartId}-canvas`} role="img" aria-label={ariaLabel || title} aria-describedby={Array.isArray(y) ? summaryId : undefined} />` and conditional `<ul id={summaryId} className="sr-only">` (`{label}: {y[index] ?? '—'}`) when `x` is truthy, or returning `x` otherwise.

## Invariants

- `[BarChart.jsx:BarChart]` — Conditional render guard (`x && (...)`) mounts the region container and `<canvas>` element only when `x` is truthy.
- `[BarChart.jsx:BarChart]` — `React.useEffect` guards Chart.js instantiation by checking `if (canvasRef.current)` and `const ctx = canvasRef.current.getContext ? canvasRef.current.getContext('2d') : null; if (!ctx) return;`.
- `[BarChart.jsx:prefersReducedMotion]` / `[BarChart.jsx:BarChart]` — Chart configuration fixes `type: 'bar'`, `data.labels: x`, `options: { responsive: true, maintainAspectRatio: false, ...(reducedMotion ? { animation: false } : {}) }` (where `prefersReducedMotion()` checks `window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches`), and a single dataset with `label: title`, `data: y`, `borderWidth: 1`, `backgroundColor: ['#1b3b2b', '#c29b38', '#456553']`, and `hoverOffset: 4`, binding `<canvas id={`${chartId}-canvas`}>` via `React.useId()`.
- `[BarChart.jsx:BarChart]` — Attaches a `ResizeObserver` (`graph.resize()`) to `containerRef.current` when `typeof ResizeObserver !== 'undefined'`, and effect cleanup disconnects the observer and invokes `graph.destroy()` on component unmount or when dependencies `[x, y, title]` change.

## Side Effects

- `[BarChart.jsx:Chart]` — Imports `{ Chart }` from `'chart.js/auto'`, triggering Chart.js component auto-registration at module load time.
- `[BarChart.jsx:BarChart]` — `React.useEffect` queries `window.matchMedia('(prefers-reduced-motion: reduce)')`, acquires a 2D canvas context via `canvasRef.current.getContext('2d')`, mutates the DOM `<canvas>` by instantiating `new Chart(ctx, ...)`, observes `containerRef.current` via `ResizeObserver` when available, and disconnects the observer and destroys the chart instance via `graph.destroy()` during cleanup.

## Verification

- Run: `npm test`
