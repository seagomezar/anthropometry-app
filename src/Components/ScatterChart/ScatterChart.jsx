import * as React from 'react';
import { Box } from '@mui/material';
import { useTranslate } from 'react-admin';
import { Chart } from 'chart.js/auto';

export const computeSomatochartBounds = (points = []) => {
  const validPoints = Array.isArray(points)
    ? points
        .map((p) => ({ x: Number(p?.x), y: Number(p?.y) }))
        .filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y))
    : [];

  const maxAbsX = validPoints.reduce((acc, p) => Math.max(acc, Math.abs(p.x)), 8);
  const xBound = maxAbsX > 8 ? Math.ceil(maxAbsX + 1) : 8;

  const minYVal = validPoints.reduce((acc, p) => Math.min(acc, p.y), -10);
  const maxYVal = validPoints.reduce((acc, p) => Math.max(acc, p.y), 16);
  const yMin = minYVal < -10 ? Math.floor(minYVal - 1) : -10;
  const yMax = maxYVal > 16 ? Math.ceil(maxYVal + 1) : 16;

  return { xMin: -xBound, xMax: xBound, yMin, yMax };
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
  const canvasRef = React.useRef(null);
  const containerRef = React.useRef(null);
  const translate = useTranslate();

  React.useEffect(() => {
    if (!canvasRef.current || !Array.isArray(points)) return;

    const ctx = canvasRef.current.getContext ? canvasRef.current.getContext('2d') : null;
    if (!ctx) return;

    const { xMin, xMax, yMin, yMax } = computeSomatochartBounds(points);
    const palette = ['#1b3b2b', '#c29b38', '#456553', '#775a00'];

    const datasets =
      Array.isArray(labels) && labels.length === points.length && labels.length > 0
        ? points.map((pt, idx) => ({
            label: labels[idx],
            data: [{ x: Number(pt?.x) || 0, y: Number(pt?.y) || 0 }],
            backgroundColor: palette[idx % palette.length],
            borderColor: '#fcf9f4',
            borderWidth: 1.5,
            pointRadius: 6,
            pointHoverRadius: 8,
          }))
        : [
            {
              label: title,
              data: points.map((pt) => ({ x: Number(pt?.x) || 0, y: Number(pt?.y) || 0 })),
              backgroundColor: palette,
              pointRadius: 6,
              pointHoverRadius: 8,
            },
          ];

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
        scales: {
          x: {
            min: xMin,
            max: xMax,
            title: {
              display: true,
              text: translate('somatotype.axis_x_title', {
                _: 'Eje X (Ectomorfia − Endomorfia)',
              }),
              font: { weight: 'bold', size: 11 },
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
              text: translate('somatotype.axis_y_title', {
                _: 'Eje Y (2 × Mesomorfia − [Endomorfia + Ectomorfia])',
              }),
              font: { weight: 'bold', size: 11 },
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
  }, [labels, points, title, translate]);

  if (!points) return null;

  return (
    <Box
      ref={containerRef}
      sx={{
        position: 'relative',
        width: '100%',
        maxWidth: '100%',
        minWidth: 0,
        height: { xs: 260, sm: 340 },
        overflow: 'hidden',
        '& canvas': { maxWidth: '100% !important' },
      }}
    >
      <canvas
        ref={canvasRef}
        id={canvasId}
        role="img"
        aria-label={title || 'Somatochart'}
        style={{ display: 'block', width: '100%', maxWidth: '100%', height: '100%' }}
      />
    </Box>
  );
};

export default ScatterChart;
