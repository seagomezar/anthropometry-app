import React from 'react';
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

const BarChart = ({ x, y, title, description, ariaLabel }) => {
  const chartId = React.useId();
  const headingId = `${chartId}-heading`;
  const summaryId = `${chartId}-summary`;
  const canvasRef = React.useRef(null);
  const containerRef = React.useRef(null);

  React.useEffect(() => {
    if (canvasRef.current) {
      const ctx = canvasRef.current.getContext ? canvasRef.current.getContext('2d') : null;
      if (!ctx) return;

      const reducedMotion = prefersReducedMotion();
      const graph = new Chart(ctx, {
        type: 'bar',
        data: {
          labels: x,
          datasets: [
            {
              label: title,
              data: y,
              borderWidth: 1,
              backgroundColor: [
                '#1b3b2b',
                '#c29b38',
                '#456553',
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
    }
  }, [x, y, title]);

  return (
    x && (
      <Box
        role="region"
        aria-label={ariaLabel || undefined}
        aria-labelledby={ariaLabel ? undefined : headingId}
        sx={{
          width: '100%',
          maxWidth: '100%',
          minWidth: 0,
          overflow: 'hidden',
        }}
      >
        <h2
          id={headingId}
          style={{ fontSize: '1.15rem', margin: '0 0 8px 0', overflowWrap: 'anywhere' }}
        >
          {title}
        </h2>
        {description && <p style={{ margin: '0 0 8px 0' }}>{description}</p>}
        <Box
          ref={containerRef}
          sx={{
            position: 'relative',
            width: '100%',
            maxWidth: '100%',
            minWidth: 0,
            height: { xs: 220, sm: 280 },
            overflow: 'hidden',
            '& canvas': { maxWidth: '100% !important' },
          }}
        >
          <canvas
            ref={canvasRef}
            id={`${chartId}-canvas`}
            role="img"
            aria-label={ariaLabel || title}
            aria-describedby={Array.isArray(y) ? summaryId : undefined}
            style={{ display: 'block', width: '100%', maxWidth: '100%', height: '100%' }}
          />
          {Array.isArray(x) && Array.isArray(y) && (
            <ul id={summaryId} className="sr-only">
              {x.map((label, index) => (
                <li key={index}>
                  {label}: {y[index] ?? '—'}
                </li>
              ))}
            </ul>
          )}
        </Box>
      </Box>
    )
  );
};

export default BarChart;
