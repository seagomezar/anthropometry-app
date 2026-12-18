import * as React from 'react';
import { Box, useMediaQuery } from '@mui/material';
import { Chart } from 'chart.js/auto';

const PIE_PALETTE = [
  'rgba(27, 59, 43, 0.88)',
  'rgba(194, 155, 56, 0.88)',
  'rgba(69, 101, 83, 0.88)',
  'rgba(119, 90, 0, 0.85)',
  'rgba(46, 92, 69, 0.85)',
  'rgba(158, 123, 34, 0.85)',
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

const PieChart = ({ data, title }) => {
  const summaryId = React.useId();
  const canvasRef = React.useRef(null);
  const containerRef = React.useRef(null);
  const isSmall = useMediaQuery('(max-width:599.95px)');

  React.useEffect(() => {
    if (!data || !Array.isArray(data.labels) || !Array.isArray(data.values) || !canvasRef.current) {
      return;
    }

    const ctx = canvasRef.current.getContext ? canvasRef.current.getContext('2d') : null;
    if (!ctx) return;

    const reducedMotion = prefersReducedMotion();
    const graph = new Chart(ctx, {
      type: 'pie',
      data: {
        labels: data.labels,
        datasets: [
          {
            label: title,
            data: data.values,
            borderWidth: 1.5,
            borderColor: '#fcf9f4',
            backgroundColor: data.labels.map(
              (_, idx) => PIE_PALETTE[idx % PIE_PALETTE.length]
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
          padding: { top: 6, right: 6, bottom: 4, left: 6 },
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
  }, [data, title, isSmall]);

  return (
    <>
      {data && Array.isArray(data.labels) && Array.isArray(data.values) && (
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
            height: { xs: 260, sm: 300 },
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
            {data.labels.map((label, index) => (
              <li key={index}>
                {label}: {data.values[index]}
              </li>
            ))}
          </ul>
        </Box>
      )}
    </>
  );
};

export default PieChart;
