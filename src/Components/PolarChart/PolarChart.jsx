import * as React from 'react';
import { Box } from '@mui/material';
import { Chart } from 'chart.js/auto';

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

const PolarChart = ({ data, x, y, title }) => {
  const summaryId = React.useId();
  const canvasRef = React.useRef(null);
  const containerRef = React.useRef(null);

  const resolved = React.useMemo(
    () => data || (x && y ? { labels: x, values: y } : null),
    [data, x, y]
  );

  React.useEffect(() => {
    if (!resolved || !Array.isArray(resolved.labels) || !Array.isArray(resolved.values) || !canvasRef.current) {
      return;
    }

    const ctx = canvasRef.current.getContext ? canvasRef.current.getContext('2d') : null;
    if (!ctx) return;

    const reducedMotion = prefersReducedMotion();
    const graph = new Chart(ctx, {
      type: 'polarArea',
      data: {
        labels: resolved.labels,
        datasets: [
          {
            label: title,
            data: resolved.values,
            borderWidth: 1,
            backgroundColor: [
              'rgba(27, 59, 43, 0.8)',
              'rgba(194, 155, 56, 0.85)',
              'rgba(69, 101, 83, 0.8)',
            ],
            hoverOffset: 4,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        ...(reducedMotion ? { animation: false } : {}),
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
  }, [resolved, title]);

  if (!resolved || !Array.isArray(resolved.labels) || !Array.isArray(resolved.values)) {
    return null;
  }

  return (
    <Box
      ref={containerRef}
      role="img"
      aria-label={title}
      aria-describedby={summaryId}
      sx={{
        position: 'relative',
        width: '100%',
        maxWidth: '100%',
        minWidth: 0,
        height: { xs: 240, sm: 300 },
        overflow: 'hidden',
        '& canvas': { maxWidth: '100% !important' },
      }}
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        style={{ display: 'block', width: '100%', maxWidth: '100%', height: '100%' }}
      />
      <ul id={summaryId} className="sr-only">
        {resolved.labels.map((label, index) => (
          <li key={index}>
            {label}: {resolved.values[index]}
          </li>
        ))}
      </ul>
    </Box>
  );
};

export default PolarChart;
