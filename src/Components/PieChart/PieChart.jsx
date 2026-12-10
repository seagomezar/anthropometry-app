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

const PieChart = ({ data, title }) => {
  const summaryId = React.useId();
  const canvasRef = React.useRef(null);
  const containerRef = React.useRef(null);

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
            borderWidth: 1,
            backgroundColor: [
              'rgba(27, 59, 43, 0.85)',
              'rgba(194, 155, 56, 0.85)',
              'rgba(69, 101, 83, 0.85)',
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
  }, [data, title]);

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
