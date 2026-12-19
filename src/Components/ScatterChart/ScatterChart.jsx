import * as React from 'react';
import { Box, useMediaQuery } from '@mui/material';
import { useTranslate } from 'react-admin';
import { Chart } from 'chart.js/auto';

const isValidScatterPoint = (pt) => {
  if (!pt || typeof pt !== 'object') return false;
  if (pt.x === null || pt.x === undefined || pt.x === '') return false;
  if (pt.y === null || pt.y === undefined || pt.y === '') return false;
  return Number.isFinite(Number(pt.x)) && Number.isFinite(Number(pt.y));
};

export const computeSomatochartBounds = (points = []) => {
  const validPoints = Array.isArray(points)
    ? points
        .filter(isValidScatterPoint)
        .map((p) => ({ x: Number(p.x), y: Number(p.y) }))
    : [];

  const maxAbsX = validPoints.reduce((acc, p) => Math.max(acc, Math.abs(p.x)), 8);
  const xBound = maxAbsX > 8 ? Math.ceil(maxAbsX + 1) : 8;

  const minYVal = validPoints.reduce((acc, p) => Math.min(acc, p.y), -10);
  const maxYVal = validPoints.reduce((acc, p) => Math.max(acc, p.y), 16);
  const yMin = minYVal < -10 ? Math.floor(minYVal - 1) : -10;
  const yMax = maxYVal > 16 ? Math.ceil(maxYVal + 1) : 16;

  return { xMin: -xBound, xMax: xBound, yMin, yMax };
};

export const formatAxisTitleForViewport = (text, maxChars) => {
  const normalized = String(text ?? '').trim();
  if (!normalized || normalized.length <= maxChars) return normalized;

  const parenIdx = normalized.indexOf('(');
  if (parenIdx > 2 && parenIdx <= maxChars) {
    const first = normalized.slice(0, parenIdx).trim();
    const rest = normalized.slice(parenIdx).trim();
    if (rest.length <= maxChars) {
      return [first, rest];
    }
  }

  const words = normalized.split(/\s+/);
  const lines = [];
  let current = '';
  for (const word of words) {
    if (!current) {
      current = word;
    } else if (`${current} ${word}`.length <= maxChars) {
      current = `${current} ${word}`;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines.length > 1 ? lines : normalized;
};

const prefersReducedMotion = () => {
  try {
    return Boolean(
      typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches
    );
  } catch {
    return false;
  }
};

const ScatterChart = ({ labels, points, title }) => {
  const canvasId = React.useId();
  const summaryId = `${canvasId}-summary`;
  const canvasRef = React.useRef(null);
  const containerRef = React.useRef(null);
  const translate = useTranslate();
  const isSmall = useMediaQuery('(max-width:599.95px)');

  const validEntries = React.useMemo(() => {
    if (!Array.isArray(points)) return [];
    return points
      .map((pt, idx) => ({
        pt,
        label: Array.isArray(labels) && labels.length === points.length ? labels[idx] : null,
        colorIdx: idx,
      }))
      .filter(({ pt }) => isValidScatterPoint(pt))
      .map(({ pt, label, colorIdx }) => ({
        x: Number(pt.x),
        y: Number(pt.y),
        label,
        colorIdx,
      }));
  }, [labels, points]);

  React.useEffect(() => {
    if (!canvasRef.current || validEntries.length === 0) return;

    const ctx = canvasRef.current.getContext ? canvasRef.current.getContext('2d') : null;
    if (!ctx) return;

    const { xMin, xMax, yMin, yMax } = computeSomatochartBounds(validEntries);
    const palette = ['#1b3b2b', '#c29b38', '#456553', '#775a00'];

    const hasPerPointLabels = validEntries.every((entry) => entry.label !== null);
    const datasets = hasPerPointLabels
      ? validEntries.map((entry) => ({
          label: entry.label,
          data: [{ x: entry.x, y: entry.y }],
          backgroundColor: palette[entry.colorIdx % palette.length],
          borderColor: '#fcf9f4',
          borderWidth: 1.5,
          pointRadius: isSmall ? 7 : 6,
          pointHoverRadius: 9,
          pointHitRadius: 20,
        }))
      : [
          {
            label: title,
            data: validEntries.map((entry) => ({ x: entry.x, y: entry.y })),
            backgroundColor: validEntries.map((entry) => palette[entry.colorIdx % palette.length]),
            pointRadius: isSmall ? 7 : 6,
            pointHoverRadius: 9,
            pointHitRadius: 20,
          },
        ];

    const rawXTitle = translate('somatotype.axis_x_title', {
      _: 'Eje X (Ectomorfia − Endomorfia)',
    });
    const rawYTitle = translate('somatotype.axis_y_title', {
      _: 'Eje Y (2 × Mesomorfia − [Endomorfia + Ectomorfia])',
    });

    const xAxisTitle = isSmall ? formatAxisTitleForViewport(rawXTitle, 28) : rawXTitle;
    const yAxisTitle = isSmall
      ? formatAxisTitleForViewport(rawYTitle, 24)
      : formatAxisTitleForViewport(rawYTitle, 38);

    const reducedMotion = prefersReducedMotion();
    const graph = new Chart(ctx, {
      type: 'scatter',
      data: {
        labels,
        datasets,
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        ...(reducedMotion ? { animation: false } : {}),
        layout: {
          padding: {
            top: 8,
            right: 10,
            bottom: 4,
            left: 4,
          },
        },
        interaction: {
          mode: 'nearest',
          intersect: false,
        },
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              boxWidth: 12,
              boxHeight: 12,
              padding: isSmall ? 12 : 16,
              usePointStyle: true,
              pointStyle: 'circle',
              color: '#1c1c19',
              font: {
                family: "'Inter', sans-serif",
                size: isSmall ? 11.5 : 12,
              },
            },
          },
        },
        scales: {
          x: {
            min: xMin,
            max: xMax,
            title: {
              display: true,
              text: xAxisTitle,
              color: '#1c1c19',
              font: {
                family: "'Inter', sans-serif",
                weight: 'bold',
                size: isSmall ? 10.5 : 11.5,
              },
              padding: { top: 6 },
            },
            ticks: {
              color: '#424843',
              maxTicksLimit: isSmall ? 6 : 9,
              font: {
                family: "'JetBrains Mono', monospace",
                size: isSmall ? 10.5 : 11.5,
              },
            },
            grid: {
              color: (context) =>
                context.tick && context.tick.value === 0
                  ? 'rgba(27, 59, 43, 0.55)'
                  : 'rgba(27, 59, 43, 0.12)',
              lineWidth: (context) => (context.tick && context.tick.value === 0 ? 2 : 1),
            },
          },
          y: {
            min: yMin,
            max: yMax,
            title: {
              display: true,
              text: yAxisTitle,
              color: '#1c1c19',
              font: {
                family: "'Inter', sans-serif",
                weight: 'bold',
                size: isSmall ? 10.5 : 11.5,
              },
              padding: { bottom: 6 },
            },
            ticks: {
              color: '#424843',
              maxTicksLimit: isSmall ? 6 : 8,
              font: {
                family: "'JetBrains Mono', monospace",
                size: isSmall ? 10.5 : 11.5,
              },
            },
            grid: {
              color: (context) =>
                context.tick && context.tick.value === 0
                  ? 'rgba(27, 59, 43, 0.55)'
                  : 'rgba(27, 59, 43, 0.12)',
              lineWidth: (context) => (context.tick && context.tick.value === 0 ? 2 : 1),
            },
          },
        },
      },
    });

    let ro;
    if (typeof ResizeObserver !== 'undefined' && containerRef.current) {
      ro = new ResizeObserver(() => {
        graph.resize();
      });
      ro.observe(containerRef.current);
    }

    return () => {
      if (ro) ro.disconnect();
      graph.destroy();
    };
  }, [validEntries, labels, title, translate, isSmall]);

  if (validEntries.length === 0) return null;

  return (
    <Box
      ref={containerRef}
      sx={{
        position: 'relative',
        width: '100%',
        maxWidth: '100%',
        minWidth: 0,
        height: { xs: 320, sm: 360 },
        overflow: 'hidden',
        '& canvas': { maxWidth: '100% !important' },
      }}
    >
      <canvas
        ref={canvasRef}
        id={canvasId}
        role="img"
        aria-label={title || 'Somatochart'}
        aria-describedby={summaryId}
        style={{ display: 'block', width: '100%', maxWidth: '100%', height: '100%' }}
      />
      <ul id={summaryId} className="sr-only">
        {validEntries.map((entry, idx) => (
          <li key={idx}>
            {entry.label || `#${idx + 1}`}: X {entry.x.toFixed(2)}, Y {entry.y.toFixed(2)}
          </li>
        ))}
      </ul>
    </Box>
  );
};

export default ScatterChart;
