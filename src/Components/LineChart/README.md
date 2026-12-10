# LineChart

## Overview

React functional component that renders a translated single-dataset Chart.js line chart onto a full-width `<canvas>` element using React-Admin i18n translation keys.

## Interface

- `[LineChart.jsx:LineChart]` — Default-exported React functional component `LineChart({ x, y, title, translationSource })` generating `canvasId = useId()` (`React.useId`) and rendering a bounded `@mui/material` `<Box ref={containerRef}>` (`height: { xs: 220, sm: 280 }`) wrapping `<canvas ref={chartRef} id={canvasId} role="img" aria-label={`${translate(translationSource + title)} - Line chart`} />` when `x` is truthy, or returning `x` otherwise.

## Invariants

- `[LineChart.jsx:LineChart]` — Both JSX rendering (`x && (...)`) and `useEffect` chart creation (`if (!chartRef.current || !x) return;`) require `x` to be truthy, and `useEffect` additionally guards 2D context acquisition (`const ctx = chartRef.current.getContext ? chartRef.current.getContext('2d') : null; if (!ctx) return;`).
- `[LineChart.jsx:prefersReducedMotion]` / `[LineChart.jsx:LineChart]` — Chart configuration fixes `type: 'line'`, a single dataset (`label: translate(translationSource + title)`, `data: y`, `borderWidth: 2`, `borderColor: '#1b3b2b'`, `backgroundColor: 'rgba(194, 155, 56, 0.25)'`), and `options: { responsive: true, maintainAspectRatio: false, ...(reducedMotion ? { animation: false } : {}), scales: { y: { beginAtZero: false } } }` (where `prefersReducedMotion()` checks `window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches`), assigning a per-instance `useId()` `<canvas id={canvasId}>` to prevent duplicate DOM IDs.
- `[LineChart.jsx:LineChart]` — Attaches a `ResizeObserver` (`graph.resize()`) to `containerRef.current` when `typeof ResizeObserver !== 'undefined'`, and effect cleanup disconnects the observer and calls `graph.destroy()` on unmount or whenever `[x, y, title, translate, translationSource]` changes.

## Side Effects

- `[LineChart.jsx:Chart]` — Imports `{ Chart }` from `'chart.js/auto'`, triggering Chart.js component auto-registration at module load time.
- `[LineChart.jsx:LineChart]` — Reads React-Admin i18n context via `useTranslate()` and resolves `translate(translationSource + title)` during render and inside `useEffect`.
- `[LineChart.jsx:LineChart]` — `useEffect` queries `window.matchMedia('(prefers-reduced-motion: reduce)')`, acquires a 2D context via `chartRef.current.getContext('2d')`, mutates the `<canvas>` DOM node via `new Chart(ctx, ...)`, observes `containerRef.current` via `ResizeObserver` when available, and disconnects the observer and tears down the instance via `graph.destroy()` on cleanup.

## Verification

- Run: `npm run lint && npm test`
