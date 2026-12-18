import React, { useEffect, useId, useRef } from 'react';
import { Box, useMediaQuery } from '@mui/material';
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

const LineChart = ({ x, y, title, translationSource, hideLegend = false }) => {
  const translate = useTranslate();
  const canvasId = useId();
  const summaryId = `${canvasId}-summary`;
  const chartRef = useRef(null);
  const containerRef = useRef(null);
  const isSmall = useMediaQuery('(max-width:599.95px)');
  const translatedLabel = translate(translationSource + title);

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
            label: translatedLabel,
            data: y,
            borderWidth: 2,
            borderColor: '#1b3b2b',
            backgroundColor: 'rgba(194, 155, 56, 0.18)',
            fill: true,
            tension: 0.2,
            pointRadius: isSmall ? 4.5 : 3.5,
            pointHoverRadius: 6,
            pointHitRadius: 20,
            pointBackgroundColor: '#1b3b2b',
            pointBorderColor: '#fcf9f4',
            pointBorderWidth: 1.5,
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
            left: 2,
          },
        },
        interaction: {
          mode: 'index',
          intersect: false,
        },
        plugins: {
          legend: {
            display: !hideLegend,
            position: 'bottom',
            labels: {
              boxWidth: 12,
              boxHeight: 12,
              padding: 10,
              color: '#1c1c19',
              font: {
                family: "'Inter', sans-serif",
                size: isSmall ? 11 : 12,
              },
            },
          },
        },
        scales: {
          x: {
            grid: {
              color: 'rgba(27, 59, 43, 0.08)',
            },
            ticks: {
              autoSkip: true,
              maxTicksLimit: isSmall ? 4 : 8,
              maxRotation: isSmall ? 35 : 0,
              minRotation: 0,
              color: '#424843',
              font: {
                family: "'JetBrains Mono', monospace",
                size: isSmall ? 10.5 : 11.5,
              },
            },
          },
          y: {
            beginAtZero: false,
            grid: {
              color: 'rgba(27, 59, 43, 0.1)',
            },
            ticks: {
              maxTicksLimit: isSmall ? 5 : 7,
              color: '#424843',
              font: {
                family: "'JetBrains Mono', monospace",
                size: isSmall ? 10.5 : 11.5,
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
  }, [x, y, translatedLabel, isSmall, hideLegend]);

  return (
    x && (
      <Box
        ref={containerRef}
        sx={{
          position: 'relative',
          width: '100%',
          maxWidth: '100%',
          minWidth: 0,
          height: { xs: 240, sm: 290 },
          overflow: 'hidden',
          '& canvas': { maxWidth: '100% !important' },
        }}
      >
        <canvas
          ref={chartRef}
          id={canvasId}
          style={{ display: 'block', width: '100%', maxWidth: '100%', height: '100%' }}
          role="img"
          aria-label={`${translatedLabel} - Line chart`}
          aria-describedby={Array.isArray(x) && Array.isArray(y) ? summaryId : undefined}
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
    )
  );
};

export default LineChart;
