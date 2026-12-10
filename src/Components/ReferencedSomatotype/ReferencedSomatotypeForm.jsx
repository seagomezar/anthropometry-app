import React, { useEffect, useId, useRef } from 'react';
import {
  SimpleForm,
  TextInput,
  NumberInput,
  SelectInput,
  SaveButton,
  DeleteButton,
  useTranslate,
  useRecordContext,
} from 'react-admin';
import { useFormContext, useWatch } from 'react-hook-form';
import {
  Box,
  Typography,
  Grid,
  Paper,
  LinearProgress,
  Divider,
} from '@mui/material';
import FitnessCenterIcon from '@mui/icons-material/FitnessCenter';
import WaterDropOutlinedIcon from '@mui/icons-material/WaterDropOutlined';
import StraightenIcon from '@mui/icons-material/Straighten';
import SaveIcon from '@mui/icons-material/Save';
import DeleteIcon from '@mui/icons-material/Delete';
import InsightsIcon from '@mui/icons-material/Insights';

import {
  SomatocartaSVG,
  hasNumericValue,
  resolveSomatotypeNumber,
} from './SomatocartaSVG';

export const computeHeathCarterCoordinates = (endomorph, mesomorph, ectomorph) => {
  const endo = resolveSomatotypeNumber(endomorph, 0);
  const meso = resolveSomatotypeNumber(mesomorph, 0);
  const ecto = resolveSomatotypeNumber(ectomorph, 0);
  return {
    x: +(ecto - endo).toFixed(2),
    y: +(2 * meso - (endo + ecto)).toFixed(2),
  };
};

const decimalHtmlInputSlotProps = {
  htmlInput: { inputMode: 'decimal' },
};

const HeathCarterCoordinateSync = () => {
  const { setValue, getValues } = useFormContext();
  const watchEndo = useWatch({ name: 'endomorph' });
  const watchMeso = useWatch({ name: 'mesomorph' });
  const watchEcto = useWatch({ name: 'ectomorph' });
  const prevTripletRef = useRef(null);

  useEffect(() => {
    const anyComponentPresent =
      hasNumericValue(watchEndo) ||
      hasNumericValue(watchMeso) ||
      hasNumericValue(watchEcto);

    const currentKey = `${watchEndo ?? ''}|${watchMeso ?? ''}|${watchEcto ?? ''}`;
    const isInitialMount = prevTripletRef.current === null;
    const hasChanged = prevTripletRef.current !== currentKey;
    prevTripletRef.current = currentKey;

    if (!anyComponentPresent) {
      return;
    }

    const currentX = getValues('x');
    const currentY = getValues('y');

    if (
      (!isInitialMount && hasChanged) ||
      !hasNumericValue(currentX) ||
      !hasNumericValue(currentY)
    ) {
      const { x, y } = computeHeathCarterCoordinates(watchEndo, watchMeso, watchEcto);
      if (!hasNumericValue(currentX) || Number(currentX) !== x) {
        setValue('x', x, { shouldDirty: !isInitialMount, shouldValidate: true });
      }
      if (!hasNumericValue(currentY) || Number(currentY) !== y) {
        setValue('y', y, { shouldDirty: !isInitialMount, shouldValidate: true });
      }
    }
  }, [watchEndo, watchMeso, watchEcto, setValue, getValues]);

  return null;
};

const FormLivePreview = () => {
  const translate = useTranslate();
  const watchX = useWatch({ name: 'x' });
  const watchY = useWatch({ name: 'y' });
  const watchEndo = useWatch({ name: 'endomorph' });
  const watchMeso = useWatch({ name: 'mesomorph' });
  const watchEcto = useWatch({ name: 'ectomorph' });

  const endoVal = resolveSomatotypeNumber(watchEndo, 0);
  const mesoVal = resolveSomatotypeNumber(watchMeso, 0);
  const ectoVal = resolveSomatotypeNumber(watchEcto, 0);

  const derived = computeHeathCarterCoordinates(endoVal, mesoVal, ectoVal);
  const numX = hasNumericValue(watchX) ? Number(watchX) : derived.x;
  const numY = hasNumericValue(watchY) ? Number(watchY) : derived.y;

  const muscleBalance = Math.min(Math.max((mesoVal / 8) * 100, 0), 100);
  const adiposityLevel = Math.min(Math.max((endoVal / 8) * 100, 0), 100);

  const resolveLevelLabel = (percent, highCutoff = 60, modCutoff = 30) => {
    if (percent >= highCutoff) return translate('somatotype.high', { _: 'Alto' });
    if (percent >= modCutoff) return translate('somatotype.moderate', { _: 'Moderado' });
    return translate('somatotype.low', { _: 'Bajo' });
  };

  return (
    <Grid container spacing={3} sx={{ mt: 1 }}>
      {/* Somatocarta Chart Live Preview */}
      <Grid size={{ xs: 12, md: 6 }} sx={{ minWidth: 0 }}>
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
            borderTop: '3px solid #1b3b2b',
            backgroundColor: '#ffffff',
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center',
            minHeight: 280,
          }}
        >
          <Typography
            variant="caption"
            sx={{
              color: '#424843',
              fontFamily: "'Inter', sans-serif",
              fontWeight: 700,
              letterSpacing: '0.08em',
              mb: 1,
              textTransform: 'uppercase',
              textAlign: 'center',
            }}
          >
            {translate('somatotype.live_preview', {
              _: 'Previsualización del Gráfico Somatotipo',
            })}
          </Typography>
          <Box sx={{ width: '100%', maxWidth: 380, minWidth: 0 }}>
            <SomatocartaSVG x={numX} y={numY} />
          </Box>
        </Paper>
      </Grid>

      {/* Profile Analysis Card */}
      <Grid size={{ xs: 12, md: 6 }} sx={{ minWidth: 0 }}>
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
            borderTop: '3px solid #c29b38',
            backgroundColor: '#ffffff',
            height: '100%',
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          <Typography
            variant="caption"
            sx={{
              color: '#424843',
              fontFamily: "'Inter', sans-serif",
              fontWeight: 700,
              letterSpacing: '0.08em',
              mb: 3,
              display: 'block',
              textTransform: 'uppercase',
            }}
          >
            {translate('somatotype.profile_analysis', { _: 'Análisis de Perfil' })}
          </Typography>

          <Box sx={{ mb: 3 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
              <Typography variant="body2" sx={{ fontWeight: 700, color: '#032517' }}>
                {translate('somatotype.muscle_balance', { _: 'Balance Muscular' })}
              </Typography>
              <Typography variant="caption" sx={{ fontWeight: 700, color: '#1b3b2b' }}>
                {resolveLevelLabel(muscleBalance, 60, 30)}
              </Typography>
            </Box>
            <LinearProgress
              variant="determinate"
              value={muscleBalance}
              aria-label={`${translate('somatotype.muscle_balance', { _: 'Balance Muscular' })}: ${resolveLevelLabel(muscleBalance, 60, 30)}`}
              sx={{
                height: 8,
                borderRadius: 2,
                bgcolor: '#f0ede9',
                '& .MuiLinearProgress-bar': { bgcolor: '#1b3b2b', borderRadius: 2 },
              }}
            />
          </Box>

          <Box sx={{ mb: 2 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
              <Typography variant="body2" sx={{ fontWeight: 700, color: '#032517' }}>
                {translate('somatotype.adiposity_level', { _: 'Nivel de Adiposidad' })}
              </Typography>
              <Typography variant="caption" sx={{ fontWeight: 700, color: '#775a00' }}>
                {resolveLevelLabel(adiposityLevel, 60, 30)}
              </Typography>
            </Box>
            <LinearProgress
              variant="determinate"
              value={adiposityLevel}
              aria-label={`${translate('somatotype.adiposity_level', { _: 'Nivel de Adiposidad' })}: ${resolveLevelLabel(adiposityLevel, 60, 30)}`}
              sx={{
                height: 8,
                borderRadius: 2,
                bgcolor: '#f0ede9',
                '& .MuiLinearProgress-bar': { bgcolor: '#c29b38', borderRadius: 2 },
              }}
            />
          </Box>

          <Typography
            variant="caption"
            sx={{
              display: 'block',
              mt: 2.5,
              fontFamily: "'JetBrains Mono', monospace",
              color: '#424843',
              fontSize: '0.75rem',
            }}
          >
            Heath-Carter: ({endoVal.toFixed(2)} – {mesoVal.toFixed(2)} – {ectoVal.toFixed(2)})
          </Typography>

          <InsightsIcon
            aria-hidden="true"
            sx={{
              position: 'absolute',
              right: 4,
              bottom: 4,
              fontSize: 110,
              color: 'rgba(27, 59, 43, 0.05)',
              pointerEvents: 'none',
            }}
          />
        </Paper>
      </Grid>
    </Grid>
  );
};

const CustomFormToolbar = () => {
  const translate = useTranslate();
  const record = useRecordContext();
  const isEdit = Boolean(record && record.id);

  return (
    <Box
      sx={{
        mt: 4,
        pt: 3,
        width: '100%',
        maxWidth: '100%',
        minWidth: 0,
        boxSizing: 'border-box',
        borderTop: '1px solid rgba(3, 37, 23, 0.15)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 2,
      }}
    >
      <SaveButton
        label={translate('somatotype.save', { _: 'GUARDAR' })}
        icon={<SaveIcon />}
        sx={{
          width: { xs: '100%', sm: 'auto' },
          minHeight: 40,
          bgcolor: '#1b3b2b',
          color: '#fcf9f4',
          fontWeight: 700,
          px: 4,
          py: 1.1,
          borderRadius: '3px',
          border: '1px solid #c29b38',
          boxShadow: 'none',
          '&:hover': { bgcolor: '#032517' },
        }}
      />

      {isEdit && (
        <DeleteButton
          label={translate('somatotype.delete_reference', {
            _: 'ELIMINAR REFERENCIA',
          })}
          icon={<DeleteIcon />}
          sx={{
            width: { xs: '100%', sm: 'auto' },
            minHeight: 40,
            color: '#ba1a1a',
            fontWeight: 700,
            borderRadius: '3px',
            '&:hover': { bgcolor: 'rgba(186, 26, 26, 0.08)' },
          }}
        />
      )}
    </Box>
  );
};

export const ReferencedSomatotypeForm = (props) => {
  const translate = useTranslate();
  const record = useRecordContext();
  const isEdit = Boolean(record && record.id);
  const formId = useId();
  const sportId = `${formId}-sport`;
  const genderLabelId = `${formId}-gender-label`;
  const endomorphId = `${formId}-endomorph`;
  const mesomorphId = `${formId}-mesomorph`;
  const ectomorphId = `${formId}-ectomorph`;
  const xId = `${formId}-x`;
  const yId = `${formId}-y`;

  return (
    <Box
      sx={{
        width: '100%',
        maxWidth: 920,
        minWidth: 0,
        boxSizing: 'border-box',
        mx: 'auto',
        p: { xs: 1, sm: 2 },
      }}
    >
      {/* Form Page Header */}
      <Paper
        elevation={0}
        sx={{
          p: { xs: 2, md: 2.5 },
          mb: 3,
          width: '100%',
          maxWidth: '100%',
          minWidth: 0,
          boxSizing: 'border-box',
          backgroundColor: '#faf7f2',
          border: '1px solid rgba(3, 37, 23, 0.18)',
          borderTop: '4px solid #1b3b2b',
          borderRadius: '3px',
        }}
      >
        <Typography
          variant="caption"
          sx={{
            color: '#775a00',
            fontFamily: "'JetBrains Mono', monospace",
            fontWeight: 700,
            letterSpacing: '0.12em',
            textTransform: 'uppercase',
            display: 'block',
            mb: 0.5,
          }}
        >
          {isEdit
            ? translate('somatotype.edit_record', { _: 'EDICIÓN DE REGISTRO' })
            : translate('somatotype.new_entry', { _: 'NUEVA ENTRADA' })}
        </Typography>
        <Typography
          variant="h4"
          sx={{
            fontFamily: "'EB Garamond', Georgia, serif",
            fontWeight: 700,
            fontSize: { xs: '1.65rem', sm: '2.125rem' },
            color: '#032517',
            mb: 0.5,
            overflowWrap: 'anywhere',
          }}
        >
          {isEdit
            ? translate('somatotype.data_record', { _: 'Registro de Datos' })
            : translate('somatotype.physiological_data', { _: 'Datos Fisiológicos' })}
        </Typography>
        <Typography variant="body2" sx={{ color: '#424843' }}>
          {translate('somatotype.enter_physiological', {
            _: 'Ingrese los parámetros fisiológicos para el análisis del somatotipo.',
          })}
        </Typography>
      </Paper>

      <SimpleForm
        toolbar={<CustomFormToolbar />}
        sx={{
          width: '100%',
          maxWidth: '100%',
          minWidth: 0,
          boxSizing: 'border-box',
          '& .MuiCardContent-root': { p: 0 },
        }}
        {...props}
      >
        <HeathCarterCoordinateSync />

        {/* Main Bento Form Card */}
        <Paper
          elevation={0}
          sx={{
            p: { xs: 2, sm: 3, md: 4 },
            borderRadius: '4px',
            border: '1px solid rgba(3, 37, 23, 0.16)',
            borderLeft: '4px solid #1b3b2b',
            backgroundColor: '#ffffff',
            width: '100%',
            maxWidth: '100%',
            minWidth: 0,
            boxSizing: 'border-box',
          }}
        >
          <Grid container spacing={3}>
            {/* Sport Field */}
            <Grid size={{ xs: 12, md: 8 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                <Typography
                  component="label"
                  htmlFor={sportId}
                  variant="caption"
                  sx={{
                    color: '#1b3b2b',
                    fontWeight: 700,
                    letterSpacing: '0.08em',
                    textTransform: 'uppercase',
                    cursor: 'pointer',
                  }}
                >
                  {translate('resources.referenced_somatotype.fields.sport', { _: 'Deporte' })}
                </Typography>
                <FitnessCenterIcon aria-hidden="true" sx={{ color: '#c29b38', fontSize: 20 }} />
              </Box>
              <TextInput
                id={sportId}
                source="sport"
                label={false}
                placeholder={translate('somatotype.sport_placeholder', {
                  _: 'Ej. Atletismo Fondo, Ciclismo Ruta...',
                })}
                fullWidth
                sx={{
                  '& .MuiOutlinedInput-root': {
                    bgcolor: '#faf7f2',
                    borderRadius: '2px',
                  },
                }}
              />
            </Grid>

            {/* Gender Field */}
            <Grid size={{ xs: 12, md: 4 }}>
              <Typography
                id={genderLabelId}
                component="span"
                variant="caption"
                sx={{
                  color: '#1b3b2b',
                  fontWeight: 700,
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                  display: 'block',
                  mb: 1,
                }}
              >
                {translate('resources.referenced_somatotype.fields.gender', { _: 'Género' })}
              </Typography>
              <SelectInput
                source="gender"
                label={false}
                fullWidth
                slotProps={{
                  select: {
                    labelId: genderLabelId,
                  },
                }}
                choices={[
                  { id: true, name: translate('myroot.male', { _: 'Masculino' }) },
                  { id: false, name: translate('myroot.female', { _: 'Femenino' }) },
                ]}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    bgcolor: '#faf7f2',
                    borderRadius: '2px',
                  },
                }}
              />
            </Grid>

            {/* Section Divider: Componentes del Somatotipo */}
            <Grid size={{ xs: 12 }}>
              <Typography
                variant="caption"
                sx={{
                  color: '#775a00',
                  fontWeight: 700,
                  letterSpacing: '0.1em',
                  textTransform: 'uppercase',
                  display: 'block',
                  pt: 1,
                }}
              >
                {translate('somatotype.components', { _: 'COMPONENTES DEL SOMATOTIPO' })}
              </Typography>
              <Divider sx={{ mt: 1, borderColor: 'rgba(3, 37, 23, 0.14)' }} />
            </Grid>

            {/* Endomorph */}
            <Grid size={{ xs: 12, md: 4 }} sx={{ minWidth: 0 }}>
              <Paper
                elevation={0}
                sx={{
                  p: 2,
                  width: '100%',
                  maxWidth: '100%',
                  minWidth: 0,
                  boxSizing: 'border-box',
                  borderRadius: '3px',
                  border: '1px solid rgba(3, 37, 23, 0.16)',
                  borderTop: '3px solid #c29b38',
                  bgcolor: '#faf7f2',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography
                    component="label"
                    htmlFor={endomorphId}
                    variant="caption"
                    sx={{
                      color: '#424843',
                      fontWeight: 700,
                      letterSpacing: '0.08em',
                      textTransform: 'uppercase',
                      display: 'block',
                      cursor: 'pointer',
                    }}
                  >
                    {translate('resources.referenced_somatotype.fields.endomorph', { _: 'Endomorfo' })}
                  </Typography>
                  <NumberInput
                    id={endomorphId}
                    source="endomorph"
                    label={false}
                    step={0.1}
                    slotProps={decimalHtmlInputSlotProps}
                    fullWidth
                    sx={{
                      '& .MuiOutlinedInput-root': {
                        fontFamily: "'JetBrains Mono', monospace",
                        fontSize: '1.35rem',
                        fontWeight: 700,
                        bgcolor: '#ffffff',
                      },
                    }}
                  />
                </Box>
                <Box
                  aria-hidden="true"
                  sx={{
                    width: 40,
                    height: 40,
                    flexShrink: 0,
                    borderRadius: '50%',
                    bgcolor: 'rgba(194, 155, 56, 0.2)',
                    color: '#775a00',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    ml: 1,
                  }}
                >
                  <WaterDropOutlinedIcon fontSize="small" />
                </Box>
              </Paper>
            </Grid>

            {/* Mesomorph */}
            <Grid size={{ xs: 12, md: 4 }} sx={{ minWidth: 0 }}>
              <Paper
                elevation={0}
                sx={{
                  p: 2,
                  width: '100%',
                  maxWidth: '100%',
                  minWidth: 0,
                  boxSizing: 'border-box',
                  borderRadius: '3px',
                  border: '1px solid rgba(3, 37, 23, 0.16)',
                  borderTop: '3px solid #1b3b2b',
                  bgcolor: '#faf7f2',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography
                    component="label"
                    htmlFor={mesomorphId}
                    variant="caption"
                    sx={{
                      color: '#424843',
                      fontWeight: 700,
                      letterSpacing: '0.08em',
                      textTransform: 'uppercase',
                      display: 'block',
                      cursor: 'pointer',
                    }}
                  >
                    {translate('resources.referenced_somatotype.fields.mesomorph', { _: 'Mesomorfo' })}
                  </Typography>
                  <NumberInput
                    id={mesomorphId}
                    source="mesomorph"
                    label={false}
                    step={0.1}
                    slotProps={decimalHtmlInputSlotProps}
                    fullWidth
                    sx={{
                      '& .MuiOutlinedInput-root': {
                        fontFamily: "'JetBrains Mono', monospace",
                        fontSize: '1.35rem',
                        fontWeight: 700,
                        bgcolor: '#ffffff',
                      },
                    }}
                  />
                </Box>
                <Box
                  aria-hidden="true"
                  sx={{
                    width: 40,
                    height: 40,
                    flexShrink: 0,
                    borderRadius: '50%',
                    bgcolor: 'rgba(27, 59, 43, 0.14)',
                    color: '#1b3b2b',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    ml: 1,
                  }}
                >
                  <FitnessCenterIcon fontSize="small" />
                </Box>
              </Paper>
            </Grid>

            {/* Ectomorph */}
            <Grid size={{ xs: 12, md: 4 }} sx={{ minWidth: 0 }}>
              <Paper
                elevation={0}
                sx={{
                  p: 2,
                  width: '100%',
                  maxWidth: '100%',
                  minWidth: 0,
                  boxSizing: 'border-box',
                  borderRadius: '3px',
                  border: '1px solid rgba(3, 37, 23, 0.16)',
                  borderTop: '3px solid #456553',
                  bgcolor: '#faf7f2',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography
                    component="label"
                    htmlFor={ectomorphId}
                    variant="caption"
                    sx={{
                      color: '#424843',
                      fontWeight: 700,
                      letterSpacing: '0.08em',
                      textTransform: 'uppercase',
                      display: 'block',
                      cursor: 'pointer',
                    }}
                  >
                    {translate('resources.referenced_somatotype.fields.ectomorph', { _: 'Ectomorfo' })}
                  </Typography>
                  <NumberInput
                    id={ectomorphId}
                    source="ectomorph"
                    label={false}
                    step={0.1}
                    slotProps={decimalHtmlInputSlotProps}
                    fullWidth
                    sx={{
                      '& .MuiOutlinedInput-root': {
                        fontFamily: "'JetBrains Mono', monospace",
                        fontSize: '1.35rem',
                        fontWeight: 700,
                        bgcolor: '#ffffff',
                      },
                    }}
                  />
                </Box>
                <Box
                  aria-hidden="true"
                  sx={{
                    width: 40,
                    height: 40,
                    flexShrink: 0,
                    borderRadius: '50%',
                    bgcolor: 'rgba(69, 101, 83, 0.16)',
                    color: '#1b3b2b',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    ml: 1,
                  }}
                >
                  <StraightenIcon fontSize="small" />
                </Box>
              </Paper>
            </Grid>

            {/* Section Divider: Coordenadas Cartesianas */}
            <Grid size={{ xs: 12 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1, pt: 1 }}>
                <Typography
                  variant="caption"
                  sx={{
                    color: '#775a00',
                    fontWeight: 700,
                    letterSpacing: '0.1em',
                    textTransform: 'uppercase',
                  }}
                >
                  {translate('somatotype.cartesian_coords', { _: 'COORDENADAS CARTESIANAS' })}
                </Typography>
                <Typography
                  variant="caption"
                  sx={{
                    color: '#424843',
                    fontFamily: "'JetBrains Mono', monospace",
                    fontSize: '0.72rem',
                  }}
                >
                  {translate('somatotype.heath_carter_formula_hint', {
                    _: 'Cálculo automático Heath-Carter: X = Ecto − Endo | Y = 2·Meso − (Endo + Ecto)',
                  })}
                </Typography>
              </Box>
              <Divider sx={{ mt: 1, borderColor: 'rgba(3, 37, 23, 0.14)' }} />
            </Grid>

            {/* Eje X */}
            <Grid size={{ xs: 12, md: 6 }} sx={{ minWidth: 0 }}>
              <Paper
                elevation={0}
                sx={{
                  p: 2,
                  width: '100%',
                  maxWidth: '100%',
                  minWidth: 0,
                  boxSizing: 'border-box',
                  borderRadius: '3px',
                  border: '1px solid rgba(3, 37, 23, 0.16)',
                  bgcolor: '#faf7f2',
                }}
              >
                <Typography
                  component="label"
                  htmlFor={xId}
                  variant="caption"
                  sx={{
                    color: '#424843',
                    fontWeight: 700,
                    letterSpacing: '0.08em',
                    textTransform: 'uppercase',
                    display: 'block',
                    mb: 0.5,
                    cursor: 'pointer',
                  }}
                >
                  {translate('resources.referenced_somatotype.fields.x', { _: 'Eje X' })}
                </Typography>
                <NumberInput
                  id={xId}
                  source="x"
                  label={false}
                  step={0.01}
                  slotProps={decimalHtmlInputSlotProps}
                  fullWidth
                  sx={{
                    '& .MuiOutlinedInput-root': {
                      fontFamily: "'JetBrains Mono', monospace",
                      fontSize: '1.35rem',
                      fontWeight: 700,
                      bgcolor: '#ffffff',
                    },
                  }}
                />
              </Paper>
            </Grid>

            {/* Eje Y */}
            <Grid size={{ xs: 12, md: 6 }} sx={{ minWidth: 0 }}>
              <Paper
                elevation={0}
                sx={{
                  p: 2,
                  width: '100%',
                  maxWidth: '100%',
                  minWidth: 0,
                  boxSizing: 'border-box',
                  borderRadius: '3px',
                  border: '1px solid rgba(3, 37, 23, 0.16)',
                  bgcolor: '#faf7f2',
                }}
              >
                <Typography
                  component="label"
                  htmlFor={yId}
                  variant="caption"
                  sx={{
                    color: '#424843',
                    fontWeight: 700,
                    letterSpacing: '0.08em',
                    textTransform: 'uppercase',
                    display: 'block',
                    mb: 0.5,
                    cursor: 'pointer',
                  }}
                >
                  {translate('resources.referenced_somatotype.fields.y', { _: 'Eje Y' })}
                </Typography>
                <NumberInput
                  id={yId}
                  source="y"
                  label={false}
                  step={0.01}
                  slotProps={decimalHtmlInputSlotProps}
                  fullWidth
                  sx={{
                    '& .MuiOutlinedInput-root': {
                      fontFamily: "'JetBrains Mono', monospace",
                      fontSize: '1.35rem',
                      fontWeight: 700,
                      bgcolor: '#ffffff',
                    },
                  }}
                />
              </Paper>
            </Grid>
          </Grid>
        </Paper>

        {/* Live Data Preview Section */}
        <FormLivePreview />
      </SimpleForm>
    </Box>
  );
};
