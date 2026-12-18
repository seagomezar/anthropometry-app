import React from 'react';
import { Card, CardContent, Typography, Box, LinearProgress } from '@mui/material';
import WaterDropOutlinedIcon from '@mui/icons-material/WaterDropOutlined';
import FitnessCenterIcon from '@mui/icons-material/FitnessCenter';
import StraightenIcon from '@mui/icons-material/Straighten';
import { resolveSomatotypeNumber } from './SomatocartaSVG';

export const SomatotypeMetricCard = ({
  title,
  value,
  type = 'endo',
  targetText,
  detailRight,
}) => {
  const numVal = resolveSomatotypeNumber(value, 0);
  const progressPercent = Math.min(Math.max((numVal / 10) * 100, 0), 100);

  let icon = <WaterDropOutlinedIcon sx={{ color: '#775a00', fontSize: 20 }} />;
  let barColor = '#c29b38';
  let accentBorder = '3px solid #c29b38';

  if (type === 'meso') {
    icon = <FitnessCenterIcon sx={{ color: '#1b3b2b', fontSize: 20 }} />;
    barColor = '#1b3b2b';
    accentBorder = '3px solid #1b3b2b';
  } else if (type === 'ecto') {
    icon = <StraightenIcon sx={{ color: '#456553', fontSize: 20 }} />;
    barColor = '#456553';
    accentBorder = '3px solid #456553';
  }

  return (
    <Card
      sx={{
        width: '100%',
        maxWidth: '100%',
        minWidth: 0,
        boxSizing: 'border-box',
        borderRadius: '3px',
        boxShadow: 'none',
        backgroundColor: '#ffffff',
        border: '1px solid rgba(3, 37, 23, 0.16)',
        borderLeft: accentBorder,
        mb: 2,
        '&:last-of-type': { mb: 0 },
        flex: 1,
        minHeight: 118,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
      }}
    >
      <CardContent sx={{ p: { xs: '14px 16px !important', sm: '16px 18px !important' }, minWidth: 0 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.75 }}>
          <Typography
            variant="subtitle2"
            sx={{
              color: '#032517',
              fontFamily: "'EB Garamond', Georgia, serif",
              fontWeight: 700,
              fontSize: '1.05rem',
            }}
          >
            {title}
          </Typography>
          <Box component="span" aria-hidden="true" sx={{ display: 'inline-flex' }}>
            {icon}
          </Box>
        </Box>

        <Typography
          variant="h3"
          sx={{
            fontFamily: "'JetBrains Mono', monospace",
            fontWeight: 700,
            fontSize: { xs: '1.85rem', sm: '2rem' },
            color: '#032517',
            fontVariantNumeric: 'tabular-nums',
            mb: 1,
            lineHeight: 1.1,
          }}
        >
          {numVal.toFixed(2)}
        </Typography>

        <LinearProgress
          variant="determinate"
          value={progressPercent}
          aria-label={`${title}: ${numVal.toFixed(2)}`}
          sx={{
            height: 6,
            borderRadius: 2,
            backgroundColor: '#f0ede9',
            mb: 1.2,
            '& .MuiLinearProgress-bar': {
              backgroundColor: barColor,
              borderRadius: 2,
            },
          }}
        />

        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: 0.75 }}>
          {targetText && (
            <Typography
              variant="body2"
              sx={{
                color: '#424843',
                fontFamily: "'Inter', sans-serif",
                fontWeight: 500,
                fontSize: '0.8rem',
              }}
            >
              {targetText}
            </Typography>
          )}
          {detailRight && (
            <Typography
              variant="caption"
              sx={{
                color: '#775a00',
                fontFamily: "'JetBrains Mono', monospace",
                fontWeight: 600,
                fontSize: '0.75rem',
              }}
            >
              {detailRight}
            </Typography>
          )}
        </Box>
      </CardContent>
    </Card>
  );
};
