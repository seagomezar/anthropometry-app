import React, { useEffect, useId, useRef } from 'react';
import {
  SimpleForm,
  TextInput,
  NumberInput,
  SelectInput,
  SaveButton,
  DeleteButton,
  useTranslate,
  useLocaleState,
  useRecordContext,
  required,
} from 'react-admin';
import { useFormContext, useWatch } from 'react-hook-form';
import {
  Box,
  Typography,
  Grid,
  Paper,
  LinearProgress,
  Divider,
  useMediaQuery,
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

export const validateReferencedSomatotype = (values = {}) => {
  const errors = {};
  if (!values.sport || !String(values.sport).trim()) {
    errors.sport = 'ra.validation.required';
  }
  if (values.gender === null || values.gender === undefined || values.gender === '') {
    errors.gender = 'ra.validation.required';
  }
  for (const field of ['endomorph', 'mesomorph', 'ectomorph']) {
    const raw = values[field];
    if (raw === null || raw === undefined || raw === '') {
      errors[field] = 'ra.validation.required';
      continue;
    }
    const num = Number(raw);
    if (Number.isNaN(num)) {
      errors[field] = 'ra.validation.number';
    } else if (num < 0.1) {
      errors[field] = 'somatotype.validation.component_min';
    } else if (num > 16) {
      errors[field] = 'somatotype.validation.component_max';
    }
  }
  return errors;
};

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

const positiveComponentSlotProps = {
  htmlInput: { inputMode: 'decimal', min: 0.1, max: 16, step: '0.1' },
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
    <Grid container spacing={{ xs: 2, sm: 3 }} sx={{ mt: 1 }}>
      {/* Somatocarta Chart Live Preview */}
      <Grid size={{ xs: 12, md: 6 }} sx={{ minWidth: 0 }}>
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
            variant="subtitle1"
            sx={{
              color: '#032517',
              fontFamily: "'EB Garamond', Georgia, serif",
              fontWeight: 700,
              fontSize: '1.15rem',
              mb: 1,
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
            p: { xs: 1.75, sm: 3 },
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
            variant="subtitle1"
            sx={{
              color: '#032517',
              fontFamily: "'EB Garamond', Georgia, serif",
              fontWeight: 700,
              fontSize: '1.15rem',
              mb: 2.5,
              display: 'block',
            }}
          >
            {translate('somatotype.profile_analysis', { _: 'Análisis de Perfil' })}
          </Typography>

          <Box sx={{ mb: 3 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
              <Typography variant="body2" sx={{ fontWeight: 700, color: '#032517' }}>
                {translate('somatotype.muscle_balance', { _: 'Balance Muscular' })}
              </Typography>
              <Typography variant="caption" sx={{ fontWeight: 700, color: '#1b3b2b', fontSize: '0.8rem' }}>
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
              <Typography variant="caption" sx={{ fontWeight: 700, color: '#775a00', fontSize: '0.8rem' }}>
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
              fontSize: '0.8rem',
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
        mt: 3.5,
        pt: 2.5,
        width: '100%',
        maxWidth: '100%',
        minWidth: 0,
        boxSizing: 'border-box',
        borderTop: '1px solid rgba(3, 37, 23, 0.15)',
        display: 'flex',
        flexDirection: { xs: 'column', sm: 'row' },
        justifyContent: 'space-between',
        alignItems: { xs: 'stretch', sm: 'center' },
        flexWrap: 'wrap',
        gap: 1.5,
      }}
    >
      <SaveButton
        label={translate('somatotype.save', { _: 'GUARDAR' })}
        icon={<SaveIcon aria-hidden="true" />}
        sx={{
          width: { xs: '100%', sm: 'auto' },
          minHeight: { xs: 48, sm: 42 },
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
          icon={<DeleteIcon aria-hidden="true" />}
          sx={{
            width: { xs: '100%', sm: 'auto' },
            minHeight: { xs: 48, sm: 42 },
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
  const [locale] = useLocaleState();
  const record = useRecordContext();
  const isEdit = Boolean(record && record.id);
  const isSmall = useMediaQuery('(max-width:599.95px)');
  const formId = useId();
  const sportId = `${formId}-sport`;
  const genderLabelId = `${formId}-gender-label`;
  const endomorphId = `${formId}-endomorph`;
  const mesomorphId = `${formId}-mesomorph`;
  const ectomorphId = `${formId}-ectomorph`;
  const xId = `${formId}-x`;
  const yId = `${formId}-y`;

  const sportPlaceholder = isSmall
    ? locale === 'en'
      ? 'E.g. Running, Cycling...'
      : 'Ej. Atletismo, Ciclismo...'
    : translate('somatotype.sport_placeholder', {
        _: 'Ej. Atletismo Fondo, Ciclismo Ruta...',
      });

  const validateRequired = React.useMemo(() => [required()], []);
  const validateComponent = React.useMemo(
    () => [
      required(),
      (value) => {
        if (value === null || value === undefined || value === '') return undefined;
        const num = Number(value);
        if (Number.isNaN(num)) {
          return 'ra.validation.number';
        }
        if (num < 0.1) {
          return 'somatotype.validation.component_min';
        }
        if (num > 16) {
          return 'somatotype.validation.component_max';
        }
        return undefined;
      },
    ],
    []
  );

  return (
    <Box
      sx={{
        width: '100%',
        maxWidth: 920,
        minWidth: 0,
        boxSizing: 'border-box',
        mx: 'auto',
        p: { xs: 0.75, sm: 2 },
      }}
    >
      {/* Form Page Header */}
      <Paper
        elevation={0}
        sx={{
          p: { xs: 1.75, sm: 2.5 },
          mb: { xs: 2, sm: 3 },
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
          variant="h4"
          sx={{
            fontFamily: "'EB Garamond', Georgia, serif",
            fontWeight: 700,
            fontSize: { xs: '1.6rem', sm: '2.125rem' },
            color: '#032517',
            mb: 0.5,
            overflowWrap: 'anywhere',
          }}
        >
          {isEdit
            ? translate('somatotype.data_record', { _: 'Registro de Datos' })
            : translate('somatotype.physiological_data', { _: 'Datos Fisiológicos' })}
        </Typography>
        <Typography variant="body2" sx={{ color: '#424843', fontSize: '0.9rem' }}>
          {translate('somatotype.enter_physiological', {
            _: 'Ingrese los parámetros fisiológicos para el análisis del somatotipo.',
          })}
        </Typography>
      </Paper>

      <SimpleForm
        noValidate
        validate={validateReferencedSomatotype}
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

        {/* Main Form Card (flat field groups inside to avoid card-in-card nesting) */}
        <Paper
          elevation={0}
          sx={{
            p: { xs: 1.75, sm: 3, md: 4 },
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
          <Grid container spacing={{ xs: 2, sm: 3 }}>
            {/* Sport Field */}
            <Grid size={{ xs: 12, md: 8 }} sx={{ minWidth: 0 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.75 }}>
                <Typography
                  component="label"
                  htmlFor={sportId}
                  variant="body2"
                  sx={{
                    color: '#1b3b2b',
                    fontWeight: 700,
                    fontSize: '0.85rem',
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
                placeholder={sportPlaceholder}
                validate={validateRequired}
                fullWidth
                sx={{
                  '& .MuiOutlinedInput-root': {
                    bgcolor: '#faf7f2',
                    borderRadius: '2px',
                  },
                  '& .MuiInputBase-input': {
                    fontSize: { xs: '16px', sm: '0.95rem' },
                  },
                }}
              />
            </Grid>

            {/* Gender Field */}
            <Grid size={{ xs: 12, md: 4 }} sx={{ minWidth: 0 }}>
              <Typography
                id={genderLabelId}
                component="span"
                variant="body2"
                sx={{
                  color: '#1b3b2b',
                  fontWeight: 700,
                  fontSize: '0.85rem',
                  display: 'block',
                  mb: 0.75,
                }}
              >
                {translate('resources.referenced_somatotype.fields.gender', { _: 'Género' })}
              </Typography>
              <SelectInput
                source="gender"
                label={false}
                validate={validateRequired}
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
                  '& .MuiSelect-select': {
                    fontSize: { xs: '16px', sm: '0.95rem' },
                  },
                }}
              />
            </Grid>

            {/* Section Divider: Componentes del Somatotipo */}
            <Grid size={{ xs: 12 }}>
              <Typography
                variant="subtitle2"
                sx={{
                  color: '#775a00',
                  fontWeight: 700,
                  letterSpacing: '0.06em',
                  fontSize: '0.85rem',
                  display: 'block',
                  pt: 0.5,
                }}
              >
                {translate('somatotype.components', { _: 'COMPONENTES DEL SOMATOTIPO' })}
              </Typography>
              <Divider sx={{ mt: 0.75, borderColor: 'rgba(3, 37, 23, 0.14)' }} />
            </Grid>

            {/* Endomorph */}
            <Grid size={{ xs: 12, md: 4 }} sx={{ minWidth: 0 }}>
              <Box
                sx={{
                  pl: 1.5,
                  borderLeft: '3px solid #c29b38',
                  width: '100%',
                  boxSizing: 'border-box',
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 0.5 }}>
                  <Typography
                    component="label"
                    htmlFor={endomorphId}
                    variant="body2"
                    sx={{
                      color: '#032517',
                      fontWeight: 700,
                      fontSize: '0.85rem',
                      cursor: 'pointer',
                    }}
                  >
                    {translate('resources.referenced_somatotype.fields.endomorph', { _: 'Endomorfo' })}
                  </Typography>
                  <WaterDropOutlinedIcon aria-hidden="true" sx={{ color: '#775a00', fontSize: 18 }} />
                </Box>
                <NumberInput
                  id={endomorphId}
                  source="endomorph"
                  label={false}
                  step={0.1}
                  min={0.1}
                  max={16}
                  validate={validateComponent}
                  slotProps={positiveComponentSlotProps}
                  fullWidth
                  sx={{
                    '& .MuiOutlinedInput-root': {
                      fontFamily: "'JetBrains Mono', monospace",
                      fontSize: '1.25rem',
                      fontWeight: 700,
                      bgcolor: '#faf7f2',
                    },
                  }}
                />
              </Box>
            </Grid>

            {/* Mesomorph */}
            <Grid size={{ xs: 12, md: 4 }} sx={{ minWidth: 0 }}>
              <Box
                sx={{
                  pl: 1.5,
                  borderLeft: '3px solid #1b3b2b',
                  width: '100%',
                  boxSizing: 'border-box',
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 0.5 }}>
                  <Typography
                    component="label"
                    htmlFor={mesomorphId}
                    variant="body2"
                    sx={{
                      color: '#032517',
                      fontWeight: 700,
                      fontSize: '0.85rem',
                      cursor: 'pointer',
                    }}
                  >
                    {translate('resources.referenced_somatotype.fields.mesomorph', { _: 'Mesomorfo' })}
                  </Typography>
                  <FitnessCenterIcon aria-hidden="true" sx={{ color: '#1b3b2b', fontSize: 18 }} />
                </Box>
                <NumberInput
                  id={mesomorphId}
                  source="mesomorph"
                  label={false}
                  step={0.1}
                  min={0.1}
                  max={16}
                  validate={validateComponent}
                  slotProps={positiveComponentSlotProps}
                  fullWidth
                  sx={{
                    '& .MuiOutlinedInput-root': {
                      fontFamily: "'JetBrains Mono', monospace",
                      fontSize: '1.25rem',
                      fontWeight: 700,
                      bgcolor: '#faf7f2',
                    },
                  }}
                />
              </Box>
            </Grid>

            {/* Ectomorph */}
            <Grid size={{ xs: 12, md: 4 }} sx={{ minWidth: 0 }}>
              <Box
                sx={{
                  pl: 1.5,
                  borderLeft: '3px solid #456553',
                  width: '100%',
                  boxSizing: 'border-box',
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 0.5 }}>
                  <Typography
                    component="label"
                    htmlFor={ectomorphId}
                    variant="body2"
                    sx={{
                      color: '#032517',
                      fontWeight: 700,
                      fontSize: '0.85rem',
                      cursor: 'pointer',
                    }}
                  >
                    {translate('resources.referenced_somatotype.fields.ectomorph', { _: 'Ectomorfo' })}
                  </Typography>
                  <StraightenIcon aria-hidden="true" sx={{ color: '#456553', fontSize: 18 }} />
                </Box>
                <NumberInput
                  id={ectomorphId}
                  source="ectomorph"
                  label={false}
                  step={0.1}
                  min={0.1}
                  max={16}
                  validate={validateComponent}
                  slotProps={positiveComponentSlotProps}
                  fullWidth
                  sx={{
                    '& .MuiOutlinedInput-root': {
                      fontFamily: "'JetBrains Mono', monospace",
                      fontSize: '1.25rem',
                      fontWeight: 700,
                      bgcolor: '#faf7f2',
                    },
                  }}
                />
              </Box>
            </Grid>

            {/* Section Divider: Coordenadas Cartesianas */}
            <Grid size={{ xs: 12 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: 0.75, pt: 0.5 }}>
                <Typography
                  variant="subtitle2"
                  sx={{
                    color: '#775a00',
                    fontWeight: 700,
                    letterSpacing: '0.06em',
                    fontSize: '0.85rem',
                  }}
                >
                  {translate('somatotype.cartesian_coords', { _: 'COORDENADAS CARTESIANAS' })}
                </Typography>
                <Typography
                  variant="caption"
                  sx={{
                    color: '#424843',
                    fontFamily: "'JetBrains Mono', monospace",
                    fontSize: '0.78rem',
                    overflowWrap: 'anywhere',
                  }}
                >
                  {translate('somatotype.heath_carter_formula_hint', {
                    _: 'Cálculo automático Heath-Carter: X = Ecto − Endo | Y = 2·Meso − (Endo + Ecto)',
                  })}
                </Typography>
              </Box>
              <Divider sx={{ mt: 0.75, borderColor: 'rgba(3, 37, 23, 0.14)' }} />
            </Grid>

            {/* Eje X */}
            <Grid size={{ xs: 12, sm: 6 }} sx={{ minWidth: 0 }}>
              <Box sx={{ pl: 1.5, borderLeft: '3px solid rgba(27, 59, 43, 0.35)' }}>
                <Typography
                  component="label"
                  htmlFor={xId}
                  variant="body2"
                  sx={{
                    color: '#032517',
                    fontWeight: 700,
                    fontSize: '0.85rem',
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
                      fontSize: '1.25rem',
                      fontWeight: 700,
                      bgcolor: '#faf7f2',
                    },
                  }}
                />
              </Box>
            </Grid>

            {/* Eje Y */}
            <Grid size={{ xs: 12, sm: 6 }} sx={{ minWidth: 0 }}>
              <Box sx={{ pl: 1.5, borderLeft: '3px solid rgba(194, 155, 56, 0.55)' }}>
                <Typography
                  component="label"
                  htmlFor={yId}
                  variant="body2"
                  sx={{
                    color: '#032517',
                    fontWeight: 700,
                    fontSize: '0.85rem',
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
                      fontSize: '1.25rem',
                      fontWeight: 700,
                      bgcolor: '#faf7f2',
                    },
                  }}
                />
              </Box>
            </Grid>
          </Grid>
        </Paper>

        {/* Live Data Preview Section */}
        <FormLivePreview />
      </SimpleForm>
    </Box>
  );
};
