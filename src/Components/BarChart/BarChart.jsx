import React from 'react';
import { Box, useMediaQuery } from '@mui/material';
import { Chart } from 'chart.js/auto';

const BAR_PALETTE = [
  '#1b3b2b',
  '#c29b38',
  '#456553',
  '#775a00',
  '#2e5c45',
  '#9e7b22',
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

export const wrapChartLabel = (rawLabel, maxChars = 18) => {
  const text = String(rawLabel ?? '').trim();
  if (text.length <= maxChars) return text;
  const words = text.split(/\s+/);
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
  return lines.length > 1 ? lines : text;
};

const BarChart = ({ x, y, title, description, ariaLabel, hideHeading = false }) => {
  const chartId = React.useId();
  const headingId = `${chartId}-heading`;
  const summaryId = `${chartId}-summary`;
  const canvasRef = React.useRef(null);
  const containerRef = React.useRef(null);
  const isSmall = useMediaQuery('(max-width:599.95px)');

  const maxLabelLength = React.useMemo(() => {
    if (!Array.isArray(x)) return 0;
    return x.reduce((max, label) => Math.max(max, String(label ?? '').length), 0);
  }, [x]);

  const useHorizontal = Boolean(
    isSmall && Array.isArray(x) && (x.length >= 4 || maxLabelLength > 14)
  );

  const mobileHeight = useHorizontal
    ? Math.max(250, (Array.isArray(x) ? x.length : 0) * 48 + 44)
    : 240;

  React.useEffect(() => {
    if (!canvasRef.current || !Array.isArray(x)) return;

    const ctx = canvasRef.current.getContext ? canvasRef.current.getContext('2d') : null;
    if (!ctx) return;

    const reducedMotion = prefersReducedMotion();
    const wrappedLabels = x.map((label) =>
      wrapChartLabel(label, useHorizontal ? 20 : isSmall ? 14 : 20)
    );
    const colors = x.map((_, idx) => BAR_PALETTE[idx % BAR_PALETTE.length]);
    const numericScaleKey = useHorizontal ? 'x' : 'y';
    const categoryScaleKey = useHorizontal ? 'y' : 'x';

    const graph = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: wrappedLabels,
        datasets: [
          {
            label: title,
            data: y,
            borderWidth: 1,
            borderColor: 'rgba(3, 37, 23, 0.2)',
            borderRadius: 2,
            backgroundColor: colors,
            hoverOffset: 4,
            maxBarThickness: useHorizontal ? 28 : 48,
          },
        ],
      },
      options: {
        indexAxis: useHorizontal ? 'y' : 'x',
        responsive: true,
        maintainAspectRatio: false,
        ...(reducedMotion ? { animation: false } : {}),
        layout: {
          padding: {
            top: 4,
            right: useHorizontal ? 12 : 6,
            bottom: 4,
            left: 2,
          },
        },
        interaction: {
          mode: 'nearest',
          axis: useHorizontal ? 'y' : 'x',
          intersect: false,
        },
        plugins: {
          legend: {
            display: false,
          },
          tooltip: {
            callbacks: {
              title: (items) => {
                const idx = items?.[0]?.dataIndex;
                return idx !== undefined && x[idx] !== undefined ? String(x[idx]) : '';
              },
              label: (context) => {
                const rawVal = context.raw;
                const formatted =
                  rawVal !== null && rawVal !== undefined && !Number.isNaN(Number(rawVal))
                    ? Number(rawVal).toFixed(2)
                    : '—';
                return `${title ? `${title}: ` : ''}${formatted}`;
              },
            },
          },
        },
        scales: {
          [numericScaleKey]: {
            beginAtZero: true,
            grid: {
              color: 'rgba(27, 59, 43, 0.1)',
            },
            ticks: {
              color: '#424843',
              maxTicksLimit: isSmall ? 5 : 7,
              font: {
                family: "'JetBrains Mono', monospace",
                size: isSmall ? 11 : 12,
              },
            },
          },
          [categoryScaleKey]: {
            grid: {
              display: false,
            },
            ticks: {
              autoSkip: false,
              color: '#1c1c19',
              maxRotation: useHorizontal ? 0 : isSmall ? 30 : 25,
              minRotation: 0,
              font: {
                family: "'Inter', sans-serif",
                size: isSmall ? 11 : 12,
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
  }, [x, y, title, isSmall, useHorizontal]);

  return (
    x && (
      <Box
        role="region"
        aria-label={ariaLabel || (hideHeading ? title : undefined)}
        aria-labelledby={!ariaLabel && !hideHeading ? headingId : undefined}
        sx={{
          width: '100%',
          maxWidth: '100%',
          minWidth: 0,
          overflow: 'hidden',
        }}
      >
        {!hideHeading && (
          <h2
            id={headingId}
            style={{
              fontFamily: "'EB Garamond', Georgia, serif",
              fontSize: '1.15rem',
              color: '#032517',
              margin: '0 0 8px 0',
              overflowWrap: 'anywhere',
            }}
          >
            {title}
          </h2>
        )}
        {description && <p style={{ margin: '0 0 8px 0', color: '#424843' }}>{description}</p>}
        <Box
          ref={containerRef}
          sx={{
            position: 'relative',
            width: '100%',
            maxWidth: '100%',
            minWidth: 0,
            height: { xs: mobileHeight, sm: 290 },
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
