import React from 'react';
import {
  Show,
  SimpleShowLayout,
  useRecordContext,
  useTranslate,
} from 'react-admin';
import {
  Box,
  Typography,
  Grid,
  Paper,
  Button,
} from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import { Link as RouterLink } from 'react-router-dom';

import {
  SomatocartaSVG,
  hasNumericValue,
  resolveSomatotypeNumber,
} from './SomatocartaSVG';
import { SomatotypeMetricCard } from './SomatotypeMetricCard';
import { MorphologicalAnalysis } from './MorphologicalAnalysis';
import { computeHeathCarterCoordinates } from './ReferencedSomatotypeForm';

const isMaleReferenceGender = (gender) => {
  if (typeof gender === 'boolean') return gender;
  if (gender === null || gender === undefined) return false;
  const normalized = String(gender).trim().toLowerCase();
  return ['m', 'male', 'masculino', 'true'].includes(normalized);
};

const SomatotypeHeader = ({ record: propRecord }) => {
  const contextRecord = useRecordContext();
  const record = propRecord || contextRecord;
  const translate = useTranslate();

  if (!record) return null;

  const isMale = isMaleReferenceGender(record.gender);
  const sportName =
    typeof record.sport === 'string' && record.sport.trim()
      ? record.sport.trim()
      : translate('somatotype.unspecified_sport', { _: 'Disciplina Deportiva' });
  const genderLabel = isMale
    ? translate('myroot.male', { _: 'Masculino' })
    : translate('myroot.female', { _: 'Femenino' });

  return (
    <Paper
      elevation={0}
      sx={{
        p: { xs: 2, sm: 3 },
        mb: 3,
        width: '100%',
        maxWidth: '100%',
        minWidth: 0,
        boxSizing: 'border-box',
        borderRadius: '4px',
        border: '1px solid rgba(3, 37, 23, 0.18)',
        borderTop: '4px solid #1b3b2b',
        backgroundColor: '#faf7f2',
        display: 'flex',
        flexDirection: { xs: 'column', sm: 'row' },
        justifyContent: 'space-between',
        alignItems: { xs: 'stretch', sm: 'center' },
        flexWrap: 'wrap',
        gap: 2,
      }}
    >
      <Box sx={{ minWidth: 0 }}>
        <Typography
          variant="h3"
          sx={{
            fontFamily: "'EB Garamond', Georgia, serif",
            fontWeight: 700,
            color: '#032517',
            fontSize: { xs: '1.65rem', sm: '2.25rem' },
            lineHeight: 1.15,
            mb: 0.75,
            overflowWrap: 'anywhere',
          }}
        >
          {sportName}
        </Typography>
        <Typography
          variant="body2"
          sx={{
            color: '#775a00',
            fontFamily: "'JetBrains Mono', monospace",
            fontWeight: 600,
            fontSize: '0.85rem',
            overflowWrap: 'anywhere',
          }}
        >
          {record.id !== undefined && record.id !== null
            ? `${genderLabel} · ID #${record.id}`
            : genderLabel}
        </Typography>
      </Box>

      {record.id !== undefined && record.id !== null && (
        <Box sx={{ width: { xs: '100%', sm: 'auto' } }}>
          <Button
            component={RouterLink}
            to={`/referenced_somatotype/${record.id}`}
            variant="contained"
            startIcon={<EditIcon aria-hidden="true" fontSize="small" />}
            sx={{
              width: { xs: '100%', sm: 'auto' },
              minHeight: { xs: 48, sm: 42 },
              bgcolor: '#1b3b2b',
              color: '#fcf9f4',
              fontFamily: "'Inter', sans-serif",
              fontWeight: 700,
              fontSize: { xs: '0.9375rem', sm: '0.875rem' },
              px: 3,
              borderRadius: '3px',
              border: '1px solid #c29b38',
              boxShadow: 'none',
              '&:hover': {
                bgcolor: '#032517',
              },
            }}
          >
            {translate('ra.action.edit', { _: 'Editar' })}
          </Button>
        </Box>
      )}
    </Paper>
  );
};

const SomatotypeDashboardContent = ({ record: propRecord }) => {
  const contextRecord = useRecordContext();
  const record = propRecord || contextRecord;
  const translate = useTranslate();
  if (!record) return null;

  const endo = resolveSomatotypeNumber(record.endomorph, 0);
  const meso = resolveSomatotypeNumber(record.mesomorph, 0);
  const ecto = hasNumericValue(record.ectomorph)
    ? Number(record.ectomorph)
    : resolveSomatotypeNumber(record.ectomortph, 0);

  const derivedCoords = computeHeathCarterCoordinates(endo, meso, ecto);
  const x = hasNumericValue(record.x) ? Number(record.x) : derivedCoords.x;
  const y = hasNumericValue(record.y) ? Number(record.y) : derivedCoords.y;

  return (
    <Box
      sx={{
        width: '100%',
        maxWidth: 1180,
        minWidth: 0,
        boxSizing: 'border-box',
        mx: 'auto',
        p: { xs: 0.75, sm: 2 },
        overflowX: 'clip',
      }}
    >
      <SomatotypeHeader record={record} />

      {/* Main Grid Row: Somatocarta Chart (Left) + Metric Cards (Right) */}
      <Grid container spacing={{ xs: 2, sm: 3 }} sx={{ mb: 3, minWidth: 0 }}>
        {/* Left Column: Somatocarta Chart */}
        <Grid size={{ xs: 12, lg: 8 }} sx={{ minWidth: 0 }}>
          <Paper
            elevation={0}
            sx={{
              p: { xs: 1.75, sm: 3 },
              width: '100%',
              maxWidth: '100%',
              minWidth: 0,
              boxSizing: 'border-box',
              borderRadius: '4px',
              border: '1px solid rgba(3, 37, 23, 0.16)',
              backgroundColor: '#ffffff',
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}
          >
            <Box
              sx={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                mb: 1.5,
                flexWrap: 'wrap',
                gap: 1,
              }}
            >
              <Typography
                variant="h6"
                sx={{
                  fontFamily: "'EB Garamond', Georgia, serif",
                  fontWeight: 700,
                  color: '#032517',
                  letterSpacing: '0.02em',
                }}
              >
                {translate('somatotype.chart_title', { _: 'GRÁFICO DE SOMATOCARTA' })}
              </Typography>
              <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
                <Typography
                  variant="body2"
                  sx={{
                    color: '#032517',
                    fontWeight: 600,
                    fontSize: '0.82rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 0.8,
                  }}
                >
                  <span
                    aria-hidden="true"
                    style={{
                      width: 9,
                      height: 9,
                      borderRadius: '50%',
                      backgroundColor: '#1b3b2b',
                      border: '1.5px solid #c29b38',
                      display: 'inline-block',
                    }}
                  />{' '}
                  {translate('somatotype.reference_point', { _: 'Referencia Canónica' })}
                </Typography>
              </Box>
            </Box>

            <SomatocartaSVG x={x} y={y} />
          </Paper>
        </Grid>

        {/* Right Column: 3 Metric Cards */}
        <Grid size={{ xs: 12, lg: 4 }} sx={{ minWidth: 0 }}>
          <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', minWidth: 0 }}>
            <SomatotypeMetricCard
              title={translate('resources.result.fields.endomorph', { _: 'Endomorfo' })}
              value={endo}
              type="endo"
              targetText={translate('somatotype.component_endo_desc', {
                _: 'Adiposidad Relativa (Componente I)',
              })}
              detailRight={translate('somatotype.scale_range', { _: 'Escala Heath-Carter' })}
            />
            <SomatotypeMetricCard
              title={translate('resources.result.fields.mesomorph', { _: 'Mesomorfo' })}
              value={meso}
              type="meso"
              targetText={translate('somatotype.component_meso_desc', {
                _: 'Robustez Musculoesquelética (Componente II)',
              })}
              detailRight={translate('somatotype.scale_range', { _: 'Escala Heath-Carter' })}
            />
            <SomatotypeMetricCard
              title={translate('resources.result.fields.ectomorph', { _: 'Ectomorfo' })}
              value={ecto}
              type="ecto"
              targetText={translate('somatotype.component_ecto_desc', {
                _: 'Linealidad Relativa (Componente III)',
              })}
              detailRight={translate('somatotype.scale_range', { _: 'Escala Heath-Carter' })}
            />
          </Box>
        </Grid>
      </Grid>

      {/* Morphological Analysis Section */}
      <MorphologicalAnalysis
        sport={record.sport}
        endomorph={endo}
        mesomorph={meso}
        ectomorph={ecto}
      />

      {/* Self-contained Atelier Antropometría Laboratory Ledger Footer */}
      <Paper
        elevation={0}
        sx={{
          width: '100%',
          maxWidth: '100%',
          minWidth: 0,
          boxSizing: 'border-box',
          borderRadius: '4px',
          backgroundColor: '#1b3b2b',
          border: '1px solid #032517',
          borderTop: '3px solid #c29b38',
          p: { xs: 2, sm: 3 },
          display: 'flex',
          flexDirection: { xs: 'column', sm: 'row' },
          justifyContent: 'space-between',
          alignItems: { xs: 'flex-start', sm: 'center' },
          gap: 1.5,
          color: '#fcf9f4',
        }}
      >
        <Box sx={{ minWidth: 0 }}>
          <Typography
            variant="h5"
            sx={{
              fontFamily: "'EB Garamond', Georgia, serif",
              fontWeight: 700,
              color: '#fcf9f4',
              mb: 0.3,
            }}
          >
            {translate('somatotype.center_title', { _: 'Atelier Antropometría' })}
          </Typography>
          <Typography
            variant="body2"
            sx={{
              color: 'rgba(252, 249, 244, 0.85)',
              fontFamily: "'Inter', sans-serif",
            }}
          >
            {translate('somatotype.center_subtitle', {
              _: 'Laboratorio de Biometría, Cineantropometría & Somatotipo ISAK',
            })}
          </Typography>
        </Box>

        <Typography
          variant="caption"
          sx={{
            color: '#fed269',
            fontFamily: "'JetBrains Mono', monospace",
            fontWeight: 700,
            fontSize: '0.78rem',
            letterSpacing: '0.06em',
            overflowWrap: 'anywhere',
          }}
        >
          {translate('somatotype.protocol_badge', {
            _: 'Protocolo Heath-Carter · ISAK',
          })}
        </Typography>
      </Paper>
    </Box>
  );
};

export const ReferencedSomatotypeShow = (props) => {
  const outerRecord = useRecordContext();
  if (outerRecord) {
    return <SomatotypeDashboardContent record={outerRecord} />;
  }

  return (
    <Show
      actions={false}
      component="div"
      {...props}
      sx={{
        width: '100%',
        maxWidth: '100%',
        minWidth: 0,
        boxSizing: 'border-box',
        '& .RaShow-main, & .RaShow-card': {
          boxShadow: 'none',
          backgroundColor: 'transparent',
          width: '100%',
          maxWidth: '100%',
          minWidth: 0,
          boxSizing: 'border-box',
        },
      }}
    >
      <SimpleShowLayout sx={{ p: 0, width: '100%', maxWidth: '100%', minWidth: 0 }}>
        <SomatotypeDashboardContent />
      </SimpleShowLayout>
    </Show>
  );
};
