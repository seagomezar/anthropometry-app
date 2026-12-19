import React from 'react';
import { Box, Typography } from '@mui/material';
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

  // Origin (0, 0) stays anchored at (250, 200) inside expanded 430x385 viewBox (BUG-017 / SOM-08)
  const cx = 250;
  const cy = 200;
  const scale = 20;

  const rawPointX = cx + numX * scale;
  const rawPointY = cy - numY * scale;
  const pointX = Math.min(Math.max(rawPointX, 50), 450);
  const pointY = Math.min(Math.max(rawPointY, 38), 326);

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
    <Box sx={{ position: 'relative', width: '100%', pt: 0.5, pb: 0.5 }}>
      <svg
        viewBox="35 -10 430 385"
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

        <rect x="35" y="-10" width="430" height="385" fill="#fcf9f4" rx="6" />
        <rect x="35" y="-10" width="430" height="385" fill={`url(#${gridPatternId})`} opacity="0.7" rx="6" />

        {/* Main Somatocarta Reuleaux / Triangle */}
        <polygon
          points={`${mesoX},${mesoY} ${endoX},${endoY} ${ectoX},${ectoY}`}
          fill="#ffffff"
          fillOpacity="0.92"
          stroke="#1b3b2b"
          strokeOpacity="0.6"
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
        <circle cx={cx} cy={cy} r="3.5" fill="rgba(194, 155, 56, 0.75)" />

        {/* Localized Vertex Labels positioned cleanly outside point clamp bounds [38..326] */}
        <text
          x={mesoX}
          y={14}
          data-testid="somatocarta-label-meso"
          textAnchor="middle"
          fill="#032517"
          fontFamily="'EB Garamond', Georgia, serif"
          fontWeight="700"
          fontSize="16.5"
          letterSpacing="1"
        >
          {translate('somatotype.vertex_meso', { _: 'MESOMORFO' })}
        </text>
        <text
          x={endoX + 18}
          y={endoY + 46}
          data-testid="somatocarta-label-endo"
          textAnchor="middle"
          fill="#775a00"
          fontFamily="'EB Garamond', Georgia, serif"
          fontWeight="700"
          fontSize="16.5"
          letterSpacing="1"
        >
          {translate('somatotype.vertex_endo', { _: 'ENDOMORFO' })}
        </text>
        <text
          x={ectoX - 18}
          y={ectoY + 46}
          data-testid="somatocarta-label-ecto"
          textAnchor="middle"
          fill="#1b3b2b"
          fontFamily="'EB Garamond', Georgia, serif"
          fontWeight="700"
          fontSize="16.5"
          letterSpacing="1"
        >
          {translate('somatotype.vertex_ecto', { _: 'ECTOMORFO' })}
        </text>

        {/* Reference Somatotype Coordinate Point */}
        <circle cx={pointX} cy={pointY} r="12" fill="#c29b38" opacity="0.28" />
        <circle
          cx={pointX}
          cy={pointY}
          r="7"
          fill="#1b3b2b"
          stroke="#fed269"
          strokeWidth="2"
          data-testid="somatocarta-plot-point"
        />
      </svg>

      {/* Cartesian Position Readout Strip in normal static flow below SVG (no nested card border) */}
      <Box
        data-testid="somatocarta-readout-card"
        sx={{
          position: 'static',
          mt: 1.5,
          px: 1.75,
          py: 1.25,
          width: '100%',
          maxWidth: '100%',
          minWidth: 0,
          boxSizing: 'border-box',
          borderRadius: '2px',
          backgroundColor: '#faf7f2',
          borderLeft: '3px solid #c29b38',
        }}
      >
        <Typography
          variant="body2"
          sx={{
            color: '#775a00',
            fontFamily: "'Inter', sans-serif",
            fontWeight: 700,
            fontSize: '0.8rem',
            mb: 0.25,
          }}
        >
          {translate('somatotype.cartesian_position', { _: 'Posición Cartesiana' })}
        </Typography>
        <Typography
          variant="h6"
          sx={{
            fontFamily: "'JetBrains Mono', monospace",
            fontWeight: 700,
            fontSize: '1.05rem',
            color: '#032517',
            lineHeight: 1.25,
            mb: 0.35,
          }}
        >
          X: {formattedX} | Y: {formattedY}
        </Typography>
        <Typography
          variant="caption"
          sx={{
            color: '#424843',
            fontFamily: "'Inter', sans-serif",
            fontSize: '0.78rem',
            display: 'block',
          }}
        >
          {translate('somatotype.bivariate_desc', {
            _: 'Coordenada bivariada Heath-Carter del perfil morfológico.',
          })}
        </Typography>
      </Box>
    </Box>
  );
};
