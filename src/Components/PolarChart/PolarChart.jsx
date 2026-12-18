import * as React from 'react';
import { Box, useMediaQuery } from '@mui/material';
import { Chart } from 'chart.js/auto';

const POLAR_PALETTE = [
  'rgba(27, 59, 43, 0.82)',
  'rgba(194, 155, 56, 0.88)',
  'rgba(69, 101, 83, 0.82)',
  'rgba(119, 90, 0, 0.82)',
];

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
  const isSmall = useMediaQuery('(max-width:599.95px)');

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
            borderWidth: 1.5,
            borderColor: '#fcf9f4',
            backgroundColor: resolved.labels.map(
              (_, idx) => POLAR_PALETTE[idx % POLAR_PALETTE.length]
            ),
            hoverOffset: 4,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        ...(reducedMotion ? { animation: false } : {}),
        layout: {
          padding: {
            top: 8,
            right: 8,
            bottom: 4,
            left: 8,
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
              padding: isSmall ? 10 : 14,
              color: '#1c1c19',
              font: {
                family: "'Inter', sans-serif",
                size: isSmall ? 11.5 : 12,
              },
            },
          },
        },
        scales: {
          r: {
            beginAtZero: true,
            grid: {
              color: 'rgba(27, 59, 43, 0.14)',
            },
            angleLines: {
              display: true,
              color: 'rgba(27, 59, 43, 0.12)',
            },
            ticks: {
              z: 10,
              color: '#1c1c19',
              backdropColor: 'rgba(252, 249, 244, 0.92)',
              backdropPadding: 3,
              maxTicksLimit: isSmall ? 5 : 6,
              font: {
                family: "'JetBrains Mono', monospace",
                size: isSmall ? 10.5 : 11,
                weight: 'bold',
              },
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
  }, [resolved, title, isSmall]);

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
        height: { xs: 280, sm: 320 },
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
