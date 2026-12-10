import React from 'react';
import {
  Show,
  SimpleShowLayout,
  useRecordContext,
  useTranslate,
  EditButton,
} from 'react-admin';
import {
  Box,
  Typography,
  Grid,
  Paper,
  Chip,
} from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';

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
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 2,
      }}
    >
      <Box sx={{ minWidth: 0 }}>
        <Typography
          variant="caption"
          sx={{
            color: '#775a00',
            fontFamily: "'JetBrains Mono', monospace",
            fontWeight: 700,
            letterSpacing: '0.12em',
            display: 'block',
            mb: 0.5,
            fontSize: '0.75rem',
            textTransform: 'uppercase',
          }}
        >
          {translate('somatotype.main_activity', { _: 'DISCIPLINA DEPORTIVA' })}
        </Typography>
        <Typography
          variant="h3"
          sx={{
            fontFamily: "'EB Garamond', Georgia, serif",
            fontWeight: 700,
            color: '#032517',
            fontSize: { xs: '1.6rem', sm: '2.25rem' },
            lineHeight: 1.15,
            mb: 1,
            overflowWrap: 'anywhere',
          }}
        >
          {sportName}
        </Typography>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap' }}>
          <Chip
            size="small"
            label={
              isMale
                ? translate('somatotype.male', { _: 'MASCULINO' })
                : translate('somatotype.female', { _: 'FEMENINO' })
            }
            sx={{
              bgcolor: isMale ? 'rgba(27, 59, 43, 0.12)' : 'rgba(194, 155, 56, 0.18)',
              color: isMale ? '#032517' : '#775a00',
              border: isMale
                ? '1px solid rgba(27, 59, 43, 0.3)'
                : '1px solid rgba(194, 155, 56, 0.45)',
              fontWeight: 700,
              fontSize: '0.7rem',
              letterSpacing: '0.06em',
              borderRadius: '2px',
            }}
          />
          {record.id !== undefined && record.id !== null && (
            <Typography
              variant="body2"
              sx={{
                color: '#424843',
                fontFamily: "'JetBrains Mono', monospace",
                fontWeight: 600,
                fontSize: '0.8rem',
              }}
            >
              • ID #{record.id}
            </Typography>
          )}
        </Box>
      </Box>

      <Box>
        <EditButton
          label={translate('somatotype.edit', { _: 'EDITAR' })}
          icon={<EditIcon fontSize="small" />}
          sx={{
            bgcolor: '#1b3b2b',
            color: '#fcf9f4',
            fontWeight: 700,
            px: 3,
            py: 1,
            borderRadius: '3px',
            border: '1px solid #c29b38',
            textTransform: 'uppercase',
            letterSpacing: '0.06em',
            boxShadow: 'none',
            '&:hover': {
              bgcolor: '#032517',
            },
          }}
        />
      </Box>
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
        p: { xs: 1, sm: 2 },
        overflowX: 'hidden',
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
              p: { xs: 2, sm: 3 },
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
                mb: 2,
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
                  letterSpacing: '0.03em',
                }}
              >
                {translate('somatotype.chart_title', { _: 'GRÁFICO DE SOMATOCARTA' })}
              </Typography>
              <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
                <Typography
                  variant="caption"
                  sx={{
                    color: '#032517',
                    fontWeight: 600,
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
              detailRight={translate('somatotype.scale_range', { _: 'ESCALA HEATH-CARTER' })}
            />
            <SomatotypeMetricCard
              title={translate('resources.result.fields.mesomorph', { _: 'Mesomorfo' })}
              value={meso}
              type="meso"
              targetText={translate('somatotype.component_meso_desc', {
                _: 'Robustez Musculoesquelética (Componente II)',
              })}
              detailRight={translate('somatotype.scale_range', { _: 'ESCALA HEATH-CARTER' })}
            />
            <SomatotypeMetricCard
              title={translate('resources.result.fields.ectomorph', { _: 'Ectomorfo' })}
              value={ecto}
              type="ecto"
              targetText={translate('somatotype.component_ecto_desc', {
                _: 'Linealidad Relativa (Componente III)',
              })}
              detailRight={translate('somatotype.scale_range', { _: 'ESCALA HEATH-CARTER' })}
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
          p: { xs: 2, sm: 3.5 },
          display: 'flex',
          flexDirection: { xs: 'column', sm: 'row' },
          justifyContent: 'space-between',
          alignItems: { xs: 'flex-start', sm: 'center' },
          gap: 2,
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
              mb: 0.4,
            }}
          >
            {translate('somatotype.center_title', { _: 'Atelier Antropometría' })}
          </Typography>
          <Typography
            variant="body2"
            sx={{
              color: 'rgba(252, 249, 244, 0.78)',
              fontFamily: "'Inter', sans-serif",
            }}
          >
            {translate('somatotype.center_subtitle', {
              _: 'Laboratorio de Biometría, Cineantropometría & Somatotipo ISAK',
            })}
          </Typography>
        </Box>

        <Chip
          label={translate('somatotype.protocol_badge', {
            _: 'PROTOCOLO HEATH-CARTER • ISAK',
          })}
          sx={{
            maxWidth: '100%',
            height: 'auto',
            py: 0.4,
            backgroundColor: 'rgba(254, 210, 105, 0.14)',
            color: '#fed269',
            fontFamily: "'JetBrains Mono', monospace",
            fontWeight: 700,
            fontSize: '0.72rem',
            letterSpacing: '0.08em',
            border: '1px solid rgba(194, 155, 56, 0.5)',
            borderRadius: '2px',
            '& .MuiChip-label': { whiteSpace: 'normal', overflowWrap: 'anywhere' },
          }}
        />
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
