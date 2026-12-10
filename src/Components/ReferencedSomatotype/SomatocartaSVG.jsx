import React from 'react';
import { Box, Paper, Typography } from '@mui/material';
import { useTranslate } from 'react-admin';

export const hasNumericValue = (val) =>
  val !== null && val !== undefined && val !== '' && !Number.isNaN(Number(val));

export const resolveSomatotypeNumber = (val, fallback = 0) =>
  hasNumericValue(val) ? Number(val) : fallback;

export const SomatocartaSVG = ({ x = 0, y = 0 }) => {
  const translate = useTranslate();
  const svgId = React.useId();
  const gridPatternId = `${svgId}-grid`;
  const titleId = `${svgId}-title`;
  const descId = `${svgId}-desc`;
  const numX = resolveSomatotypeNumber(x, 0);
  const numY = resolveSomatotypeNumber(y, 0);

  // Center & Scale for 500x400 viewBox
  const cx = 250;
  const cy = 200;
  const scale = 20;

  const pointX = cx + numX * scale;
  const pointY = cy - numY * scale;

  // Heath-Carter Somatochart Triangle vertices
  const mesoX = cx;
  const mesoY = cy - 7 * scale;
  const endoX = cx - 7.5 * scale;
  const endoY = cy + 5.5 * scale;
  const ectoX = cx + 7.5 * scale;
  const ectoY = cy + 5.5 * scale;

  const formattedX = numX > 0 ? `+${numX.toFixed(2)}` : numX.toFixed(2);
  const formattedY = numY > 0 ? `+${numY.toFixed(2)}` : numY.toFixed(2);

  const chartTitle = `${translate('somatotype.chart_title', { _: 'Gráfico de Somatocarta' })} (${formattedX}, ${formattedY})`;
  const chartDesc = `${translate('somatotype.bivariate_desc', {
    _: 'Coordenada bivariada Heath-Carter del perfil morfológico.',
  })} (${formattedX}, ${formattedY})`;

  return (
    <Box sx={{ position: 'relative', width: '100%', pt: 1, pb: 1 }}>
      <svg
        viewBox="0 0 500 400"
        style={{ width: '100%', height: 'auto', display: 'block' }}
        role="img"
        aria-labelledby={titleId}
        aria-describedby={descId}
      >
        <title id={titleId}>{chartTitle}</title>
        <desc id={descId}>{chartDesc}</desc>

        {/* Background Grid Pattern */}
        <defs>
          <pattern id={gridPatternId} width="16" height="16" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="1" fill="rgba(27, 59, 43, 0.22)" />
          </pattern>
        </defs>

        <rect width="500" height="400" fill="#fcf9f4" rx="6" />
        <rect width="500" height="400" fill={`url(#${gridPatternId})`} opacity="0.7" rx="6" />

        {/* Main Somatocarta Reuleaux / Triangle */}
        <polygon
          points={`${mesoX},${mesoY} ${endoX},${endoY} ${ectoX},${ectoY}`}
          fill="#ffffff"
          fillOpacity="0.92"
          stroke="#1b3b2b"
          strokeOpacity="0.55"
          strokeWidth="2"
        />

        {/* Inner Somatochart Axis Lines intersecting at (0, 0) */}
        <line
          x1={mesoX}
          y1={mesoY}
          x2={cx}
          y2={endoY}
          stroke="rgba(27, 59, 43, 0.28)"
          strokeDasharray="4 4"
          strokeWidth="1.5"
        />
        <line
          x1={endoX}
          y1={endoY}
          x2={(mesoX + ectoX) / 2}
          y2={(mesoY + ectoY) / 2}
          stroke="rgba(27, 59, 43, 0.28)"
          strokeDasharray="4 4"
          strokeWidth="1.5"
        />
        <line
          x1={ectoX}
          y1={ectoY}
          x2={(mesoX + endoX) / 2}
          y2={(mesoY + endoY) / 2}
          stroke="rgba(27, 59, 43, 0.28)"
          strokeDasharray="4 4"
          strokeWidth="1.5"
        />

        {/* Origin crosshair at (0, 0) */}
        <circle cx={cx} cy={cy} r="3" fill="rgba(194, 155, 56, 0.7)" />

        {/* Localized Vertex Labels */}
        <text
          x={mesoX}
          y={mesoY - 14}
          textAnchor="middle"
          fill="#032517"
          fontFamily="'EB Garamond', Georgia, serif"
          fontWeight="700"
          fontSize="14"
          letterSpacing="1.2"
        >
          {translate('somatotype.vertex_meso', { _: 'MESOMORFO' })}
        </text>
        <text
          x={endoX + 12}
          y={endoY + 24}
          textAnchor="middle"
          fill="#775a00"
          fontFamily="'EB Garamond', Georgia, serif"
          fontWeight="700"
          fontSize="14"
          letterSpacing="1.2"
        >
          {translate('somatotype.vertex_endo', { _: 'ENDOMORFO' })}
        </text>
        <text
          x={ectoX - 12}
          y={ectoY + 24}
          textAnchor="middle"
          fill="#1b3b2b"
          fontFamily="'EB Garamond', Georgia, serif"
          fontWeight="700"
          fontSize="14"
          letterSpacing="1.2"
        >
          {translate('somatotype.vertex_ecto', { _: 'ECTOMORFO' })}
        </text>

        {/* Reference Somatotype Coordinate Point */}
        <circle cx={pointX} cy={pointY} r="11" fill="#c29b38" opacity="0.28" />
        <circle
          cx={pointX}
          cy={pointY}
          r="6.5"
          fill="#1b3b2b"
          stroke="#fed269"
          strokeWidth="2"
          data-testid="somatocarta-plot-point"
        />
      </svg>

      {/* Cartesian Position Readout Card — rendered in normal flow below the SVG so it never obscures triangle vertices or plot points */}
      <Paper
        elevation={0}
        data-testid="somatocarta-readout-card"
        sx={{
          position: 'static',
          mt: 1.5,
          p: { xs: 1.5, sm: 1.8 },
          width: '100%',
          maxWidth: '100%',
          minWidth: 0,
          boxSizing: 'border-box',
          borderRadius: '3px',
          backgroundColor: 'rgba(252, 249, 244, 0.96)',
          border: '1px solid rgba(3, 37, 23, 0.2)',
          borderLeft: '3px solid #c29b38',
        }}
      >
        <Typography
          variant="caption"
          sx={{
            color: '#775a00',
            fontFamily: "'Inter', sans-serif",
            fontWeight: 700,
            letterSpacing: '0.1em',
            display: 'block',
            mb: 0.4,
            textTransform: 'uppercase',
          }}
        >
          {translate('somatotype.cartesian_position', { _: 'POSICIÓN CARTESIANA' })}
        </Typography>
        <Typography
          variant="h6"
          sx={{
            fontFamily: "'JetBrains Mono', monospace",
            fontWeight: 700,
            fontSize: '1rem',
            color: '#032517',
            lineHeight: 1.25,
            mb: 0.4,
          }}
        >
          X: {formattedX} | Y: {formattedY}
        </Typography>
        <Typography
          variant="caption"
          sx={{
            color: '#424843',
            fontFamily: "'Inter', sans-serif",
            fontSize: '0.72rem',
            display: 'block',
          }}
        >
          {translate('somatotype.bivariate_desc', {
            _: 'Coordenada bivariada Heath-Carter del perfil morfológico.',
          })}
        </Typography>
      </Paper>
    </Box>
  );
};
