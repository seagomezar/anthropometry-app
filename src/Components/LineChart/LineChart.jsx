import React, { useEffect, useId, useRef } from 'react';
import { Box } from '@mui/material';
import { useTranslate } from 'react-admin';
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

const LineChart = ({ x, y, title, translationSource }) => {
  const translate = useTranslate();
  const canvasId = useId();
  const chartRef = useRef(null);
  const containerRef = useRef(null);

  useEffect(() => {
    if (!chartRef.current || !x) return;

    const ctx = chartRef.current.getContext ? chartRef.current.getContext('2d') : null;
    if (!ctx) return;

    const reducedMotion = prefersReducedMotion();
    const graph = new Chart(ctx, {
      type: 'line',
      data: {
        labels: x,
        datasets: [
          {
            label: translate(translationSource + title),
            data: y,
            borderWidth: 2,
            borderColor: '#1b3b2b',
            backgroundColor: 'rgba(194, 155, 56, 0.25)',
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        ...(reducedMotion ? { animation: false } : {}),
        scales: {
          y: {
            beginAtZero: false,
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
  }, [x, y, title, translate, translationSource]);

  return (
    x && (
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
          ref={chartRef}
          id={canvasId}
          style={{ display: 'block', width: '100%', maxWidth: '100%', height: '100%' }}
          role="img"
          aria-label={`${translate(translationSource + title)} - Line chart`}
        />
      </Box>
    )
  );
};

export default LineChart;
