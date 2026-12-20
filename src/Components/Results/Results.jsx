import React from 'react';
import {
  Box,
  Typography,
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Button,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import AnalyticsIcon from '@mui/icons-material/Analytics';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import ShieldIcon from '@mui/icons-material/Shield';
import PersonIcon from '@mui/icons-material/Person';
import StraightenIcon from '@mui/icons-material/Straighten';
import PostAddIcon from '@mui/icons-material/PostAdd';

import { generateResults, isMaleGender } from '../../Providers/retultsProvider';

import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { useParams, Link as RouterLink } from 'react-router-dom';
import {
  useGetOne,
  useDataProvider,
  useTranslate,
  usePermissions,
} from 'react-admin';
import PolarChart from '../PolarChart/PolarChart';
import BarChart from '../BarChart/BarChart';
import ScatterChart from '../ScatterChart/ScatterChart';
import ResultsChart from './ResultsChart';
import { useFeaturePreferences } from '../../config/features';

const TabulatedLedgerTable = ({ title, subtitle, rows, translate }) => {
  const captionId = React.useId();

  return (
    <Box sx={{ mb: 3.5, '&:last-child': { mb: 1 } }}>
      <Box
        sx={{
          display: 'flex',
          alignItems: 'baseline',
          justifyContent: 'space-between',
          borderBottom: '2px solid rgba(27, 59, 43, 0.2)',
          pb: 0.8,
          mb: 1.5,
          flexWrap: 'wrap',
          gap: 1,
        }}
      >
        <Typography
          variant="subtitle1"
          component="h3"
          sx={{
            fontFamily: "'EB Garamond', Georgia, serif",
            fontWeight: 700,
            color: '#032517',
            fontSize: '16px',
            letterSpacing: '0.02em',
          }}
        >
          {title}
        </Typography>
        {subtitle && (
          <Typography
            variant="caption"
            sx={{
              fontFamily: "'JetBrains Mono', monospace",
              color: '#775a00',
              fontSize: '11px',
              letterSpacing: '0.04em',
            }}
          >
            {subtitle}
          </Typography>
        )}
      </Box>

      <TableContainer
        component="div"
        role="region"
        tabIndex={0}
        aria-labelledby={captionId}
        className="vintage-table-container"
        sx={{
          width: '100%',
          maxWidth: '100%',
          minWidth: 0,
          boxSizing: 'border-box',
          border: '1px solid rgba(27, 59, 43, 0.25)',
          borderTop: '2px solid #1b3b2b',
          borderRadius: '2px',
          overflowX: 'auto',
          WebkitOverflowScrolling: 'touch',
          backgroundColor: '#fff',
        }}
      >
        <Table size="small" sx={{ width: '100%', tableLayout: { xs: 'fixed', md: 'auto' } }}>
          <caption id={captionId} className="sr-only">
            {subtitle ? `${title} | ${subtitle}` : title}
          </caption>
          <TableHead>
            <TableRow>
              <TableCell
                scope="col"
                sx={{
                  backgroundColor: '#1b3b2b !important',
                  color: '#fcf9f4 !important',
                  fontFamily: "'EB Garamond', Georgia, serif",
                  fontWeight: 700,
                  fontSize: { xs: '11px', sm: '12.5px', md: '13px' },
                  letterSpacing: { xs: '0.01em', sm: '0.02em', md: '0.03em' },
                  textTransform: 'uppercase',
                  borderBottom: '2px solid #c29b38',
                  borderRight: '1px solid rgba(252, 249, 244, 0.15)',
                  py: { xs: 0.9, sm: 1.0, md: 1.1 },
                  px: { xs: 0.5, sm: 1.0, md: 1.5 },
                  width: { xs: '39%', sm: '42%', md: 'auto' },
                  overflowWrap: 'normal',
                  wordBreak: 'normal',
                }}
              >
                {translate('results.col_parameter', { _: 'Variable / Parámetro' })}
              </TableCell>
              <TableCell
                scope="col"
                align="right"
                sx={{
                  backgroundColor: '#1b3b2b !important',
                  color: '#fcf9f4 !important',
                  fontFamily: "'EB Garamond', Georgia, serif",
                  fontWeight: 700,
                  fontSize: { xs: '10.5px', sm: '12px', md: '13px' },
                  letterSpacing: { xs: '0.01em', sm: '0.02em', md: '0.03em' },
                  textTransform: 'uppercase',
                  borderBottom: '2px solid #c29b38',
                  borderRight: '1px solid rgba(252, 249, 244, 0.15)',
                  py: { xs: 0.9, sm: 1.0, md: 1.1 },
                  px: { xs: 0.4, sm: 0.85, md: 1.5 },
                  width: { xs: '30%', sm: '32%', md: '160px' },
                  overflowWrap: 'normal',
                  wordBreak: 'normal',
                }}
              >
                {translate('results.col_value', { _: 'Valor Calculado' })}
              </TableCell>
              <TableCell
                scope="col"
                align="center"
                sx={{
                  backgroundColor: '#1b3b2b !important',
                  color: '#fcf9f4 !important',
                  fontFamily: "'EB Garamond', Georgia, serif",
                  fontWeight: 700,
                  fontSize: { xs: '10.5px', sm: '12px', md: '13px' },
                  letterSpacing: { xs: '0.01em', sm: '0.02em', md: '0.03em' },
                  textTransform: 'uppercase',
                  borderBottom: '2px solid #c29b38',
                  py: { xs: 0.9, sm: 1.0, md: 1.1 },
                  px: { xs: 0.25, sm: 0.75, md: 1.5 },
                  width: { xs: '31%', sm: '26%', md: '140px' },
                  whiteSpace: 'nowrap',
                }}
              >
                {translate('results.col_unit', { _: 'Unidad' })}
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((row, idx) => (
              <TableRow
                key={row.key || idx}
                sx={{
                  backgroundColor: idx % 2 === 0 ? '#ffffff' : '#faf7f2',
                  '&:hover': {
                    backgroundColor: 'rgba(245, 239, 230, 0.95) !important',
                  },
                }}
              >
                <TableCell
                  component="th"
                  scope="row"
                  sx={{
                    fontFamily: "'Inter', sans-serif",
                    fontSize: { xs: '12.5px', sm: '13px' },
                    color: '#1c1c19',
                    fontWeight: 500,
                    py: { xs: 0.85, sm: 0.8 },
                    px: { xs: 0.75, sm: 1.5 },
                    borderBottom: '1px solid rgba(27, 59, 43, 0.08)',
                    borderRight: '1px solid rgba(27, 59, 43, 0.05)',
                    overflowWrap: 'break-word',
                    wordBreak: 'break-word',
                  }}
                >
                  <Typography
                    variant="body2"
                    component="span"
                    sx={{ fontWeight: 500, fontSize: { xs: '12.5px', sm: '13px' }, lineHeight: 1.35 }}
                  >
                    {row.label}
                  </Typography>
                </TableCell>
                <TableCell
                  align="right"
                  sx={{
                    fontFamily: "'JetBrains Mono', monospace",
                    fontWeight: 700,
                    fontSize: { xs: '12.5px', sm: '13.5px' },
                    color: '#032517',
                    py: { xs: 0.85, sm: 0.8 },
                    px: { xs: 0.65, sm: 1.5 },
                    borderBottom: '1px solid rgba(27, 59, 43, 0.08)',
                    borderRight: '1px solid rgba(27, 59, 43, 0.05)',
                    fontVariantNumeric: 'tabular-nums',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {row.value}
                </TableCell>
                <TableCell
                  align="center"
                  sx={{
                    py: { xs: 0.85, sm: 0.8 },
                    px: { xs: 0.25, sm: 0.65, md: 1.5 },
                    borderBottom: '1px solid rgba(27, 59, 43, 0.08)',
                    whiteSpace: 'nowrap',
                  }}
                >
                  <Box
                    component="span"
                    sx={{
                      fontFamily: "'JetBrains Mono', monospace",
                      fontSize: { xs: '10px', sm: '11px', md: '12px' },
                      fontWeight: 600,
                      color: '#775a00',
                      display: 'inline-block',
                      lineHeight: 1.25,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {row.unit}
                  </Box>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
};

export const Results = React.memo(() => {
  let { measurementId } = useParams();
  const accordionBaseId = React.useId();
  const translate = useTranslate();
  const { isFeatureEnabled } = useFeaturePreferences();
  const { data, isLoading, error } = useGetOne(
    'measurement',
    { id: measurementId },
    { retry: false }
  );
  const { permissions } = usePermissions();
  const [user, setUser] = React.useState(null);
  const [loadedRefSomatotype, setLoadedRefSomatotype] = React.useState(null);
  const dataProvider = useDataProvider();

  const formatMetric = (val, decimals = 2) =>
    val === null || val === undefined || Number.isNaN(Number(val))
      ? '—'
      : parseFloat(val).toFixed(decimals);

  React.useEffect(() => {
    let active = true;
    if (!data) return () => { active = false; };

    if (data.user_id) {
      dataProvider
        .getOne('user', { id: data.user_id })
        .then((res) => {
          if (!active) return;
          setUser(res?.data || res || null);
        })
        .catch((err) => console.warn('Error fetching user for results:', err));
    } else {
      setUser(null);
    }

    if (data.referenced_somatotype_id) {
      dataProvider
        .getOne('referenced_somatotype', {
          id: data.referenced_somatotype_id,
        })
        .then((r) => {
          if (!active) return;
          const refRecord = r?.data || r || null;
          setLoadedRefSomatotype(
            refRecord && Object.keys(refRecord).length > 0 ? refRecord : null
          );
        })
        .catch((err) =>
          console.warn('Error fetching somatotype for results:', err)
        );
    } else {
      setLoadedRefSomatotype(null);
    }

    return () => {
      active = false;
    };
  }, [data, dataProvider]);

  const result = React.useMemo(() => {
    if (!data) {
      return generateResults(null, 0, 0, true);
    }
    const genderVal = user ? isMaleGender(user.gender) : true;
    return generateResults(data, data.height, data.weight, genderVal, {
      birthday: user?.birthday,
      evaluationDate: data?.evaluation_date,
      userTargets: user,
      referenceSomatotype: loadedRefSomatotype,
    });
  }, [data, user, loadedRefSomatotype]);

  const hasCompleteSomatotype =
    result.endomorph !== null &&
    result.mesomorph !== null &&
    result.ectomorph !== null;
  const hasCurrentCoords =
    result.resultX !== null && result.resultY !== null;

  const hasValidReferenceCoords = Boolean(
    loadedRefSomatotype &&
      loadedRefSomatotype.x !== null &&
      loadedRefSomatotype.x !== undefined &&
      loadedRefSomatotype.x !== '' &&
      loadedRefSomatotype.y !== null &&
      loadedRefSomatotype.y !== undefined &&
      loadedRefSomatotype.y !== '' &&
      Number.isFinite(Number(loadedRefSomatotype.x)) &&
      Number.isFinite(Number(loadedRefSomatotype.y))
  );

  const scatterLabels = [];
  const scatterPoints = [];
  if (hasCurrentCoords) {
    scatterLabels.push(
      translate('resources.result.x_y_actual', { _: 'Resultado Actual' })
    );
    scatterPoints.push({ x: result.resultX, y: result.resultY });
  }
  if (hasValidReferenceCoords) {
    scatterLabels.push(
      translate('resources.result.x_y_referenced', { _: 'Referencia' })
    );
    scatterPoints.push({
      x: Number(loadedRefSomatotype.x),
      y: Number(loadedRefSomatotype.y),
    });
  }

  if (isLoading) {
    return (
      <Box sx={{ p: 4, textAlign: 'center' }}>
        <Typography variant="h6" component="p" sx={{ fontFamily: "'EB Garamond', serif", color: '#1b3b2b' }}>
          {translate('results.loading', {
            _: 'Cargando informe biométrico y morfológico...',
          })}
        </Typography>
      </Box>
    );
  }

  if (error || !data || !data.id) {
    return (
      <Box
        sx={{
          p: { xs: 1.5, sm: 4 },
          maxWidth: 620,
          margin: { xs: '20px auto', sm: '40px auto' },
          textAlign: 'center',
        }}
      >
        <Paper
          role="alert"
          elevation={0}
          sx={{
            p: { xs: 2.5, sm: 4 },
            border: '2px solid rgba(27, 59, 43, 0.35)',
            borderTop: '4px solid #c29b38',
            borderRadius: '2px',
            backgroundColor: '#faf7f2',
          }}
        >
          <AnalyticsIcon aria-hidden="true" sx={{ fontSize: 48, color: '#775a00', mb: 1.5 }} />
          <Typography
            variant="h5"
            component="h1"
            sx={{
              fontFamily: "'EB Garamond', serif",
              fontWeight: 700,
              color: '#032517',
              mb: 1,
            }}
          >
            {translate('results.not_found_title', {
              _: 'Informe Biométrico No Encontrado',
            })}
          </Typography>
          <Typography
            variant="body2"
            sx={{
              fontFamily: "'Inter', sans-serif",
              color: '#424843',
              mb: 3,
              lineHeight: 1.6,
            }}
          >
            {translate('results.not_found_desc', {
              id: measurementId,
              _: `No se encontró ninguna evaluación antropométrica registrada con el identificador #${measurementId}. Verifique el enlace o vuelva al índice de mediciones.`,
            })}
          </Typography>
          <Box
            sx={{
              display: 'flex',
              flexDirection: { xs: 'column', sm: 'row' },
              justifyContent: 'center',
              gap: 1.5,
            }}
          >
            <Button
              variant="contained"
              component={RouterLink}
              to="/measurement"
              startIcon={<ArrowBackIcon aria-hidden="true" />}
              sx={{
                minHeight: { xs: 48, sm: 42 },
                backgroundColor: '#1b3b2b',
                color: '#fcf9f4',
                border: '1px solid #c29b38',
                fontFamily: "'EB Garamond', serif",
                fontSize: '15.5px',
                fontWeight: 700,
                '&:hover': { backgroundColor: '#032517' },
              }}
            >
              {translate('results.back_to_measurements', { _: 'Volver a Mediciones' })}
            </Button>
            <Button
              variant="outlined"
              component={RouterLink}
              to="/user"
              startIcon={<PersonIcon aria-hidden="true" />}
              sx={{
                minHeight: { xs: 48, sm: 42 },
                borderColor: 'rgba(3, 37, 23, 0.35)',
                color: '#1b3b2b',
                backgroundColor: '#fff',
                fontFamily: "'Inter', sans-serif",
                fontWeight: 600,
                '&:hover': { backgroundColor: 'rgba(27, 59, 43, 0.05)', borderColor: '#032517' },
              }}
            >
              {translate('auth.return_to_list', { _: 'Volver a Mis Pacientes' })}
            </Button>
          </Box>
        </Paper>
      </Box>
    );
  }

  const isNutritionist = permissions?.role === 'nutritionist';
  const isUnauthorized =
    isNutritionist &&
    (!data.nutritionist_id ||
      Number(data.nutritionist_id) !== Number(permissions?.nutritionistId));

  if (isUnauthorized) {
    return (
      <Box sx={{ p: { xs: 1.5, sm: 4 }, maxWidth: 600, margin: { xs: '20px auto', sm: '40px auto' }, textAlign: 'center' }}>
        <Paper
          role="alert"
          elevation={0}
          sx={{
            p: { xs: 2.5, sm: 4 },
            border: '3px double #ba1a1a',
            borderRadius: '2px',
            backgroundColor: '#fffaf9',
          }}
        >
          <ShieldIcon aria-hidden="true" sx={{ fontSize: 56, color: '#ba1a1a', mb: 1.5 }} />
          <Typography
            variant="h5"
            component="h1"
            sx={{
              fontFamily: "'EB Garamond', serif",
              fontWeight: 700,
              color: '#ba1a1a',
              mb: 1,
            }}
          >
            {translate('auth.restricted_title', { _: 'Acceso Restringido' })}
          </Typography>
          <Typography
            variant="body2"
            sx={{
              fontFamily: "'Inter', sans-serif",
              color: '#424843',
              mb: 3,
              lineHeight: 1.6,
            }}
          >
            {translate('auth.restricted_message', {
              _: 'Este expediente confidencial pertenece a otro especialista. No tiene permisos para consultar o modificar esta información.',
            })}
          </Typography>
          <Button
            variant="contained"
            component={RouterLink}
            to="/measurement"
            sx={{
              width: { xs: '100%', sm: 'auto' },
              minHeight: { xs: 48, sm: 42 },
              backgroundColor: '#1b3b2b',
              color: '#fcf9f4',
              fontFamily: "'EB Garamond', serif",
              fontSize: '15px',
              fontWeight: 700,
              '&:hover': { backgroundColor: '#032517' },
            }}
          >
            {translate('results.back_to_measurements', { _: 'Volver a Mediciones' })}
          </Button>
        </Paper>
      </Box>
    );
  }

  const fractionationRows = [
    {
      key: 'leeMuscleMassKg',
      label: translate('resources.result.fields.leeMuscleMassKg', {
        _: 'Masa Muscular Esquelética (Lee)',
      }),
      value: formatMetric(result.leeMuscleMassKg),
      unit: 'kg',
    },
    {
      key: 'leeMuscleMassPct',
      label: translate('resources.result.fields.leeMuscleMassPct', {
        _: '% Masa Muscular (Lee)',
      }),
      value: formatMetric(result.leeMuscleMassPct),
      unit: '%',
    },
    {
      key: 'rochaBoneMassKg',
      label: translate('resources.result.fields.rochaBoneMassKg', {
        _: 'Masa Ósea (Rocha)',
      }),
      value: formatMetric(result.rochaBoneMassKg),
      unit: 'kg',
    },
    {
      key: 'rochaBoneMassPct',
      label: translate('resources.result.fields.rochaBoneMassPct', {
        _: '% Masa Ósea (Rocha)',
      }),
      value: formatMetric(result.rochaBoneMassPct),
      unit: '%',
    },
    {
      key: 'imoFractionation',
      label: translate('resources.result.fields.imo', {
        _: 'Índice Músculo-Óseo (IMO)',
      }),
      value: formatMetric(result.imo),
      unit: translate('results.unit_index', { _: 'Índice' }),
    },
    {
      key: 'kerrSkinKg',
      label: translate('resources.result.fields.kerrSkinKg', {
        _: 'Masa de Piel (Kerr)',
      }),
      value: formatMetric(result.kerr5Way?.skinKg ?? null),
      unit: 'kg',
    },
    {
      key: 'kerrAdiposeKg',
      label: translate('resources.result.fields.kerrAdiposeKg', {
        _: 'Masa Adiposa (Kerr)',
      }),
      value: formatMetric(result.kerr5Way?.adiposeKg ?? null),
      unit: 'kg',
    },
    {
      key: 'kerrMuscleKg',
      label: translate('resources.result.fields.kerrMuscleKg', {
        _: 'Masa Muscular (Kerr)',
      }),
      value: formatMetric(result.kerr5Way?.muscleKg ?? null),
      unit: 'kg',
    },
    {
      key: 'kerrBoneKg',
      label: translate('resources.result.fields.kerrBoneKg', {
        _: 'Masa Ósea (Kerr)',
      }),
      value: formatMetric(result.kerr5Way?.boneKg ?? null),
      unit: 'kg',
    },
    {
      key: 'kerrResidualKg',
      label: translate('resources.result.fields.kerrResidualKg', {
        _: 'Masa Residual (Kerr)',
      }),
      value: formatMetric(result.kerr5Way?.residualKg ?? null),
      unit: 'kg',
    },
  ];

  const kerrPercentRows = result.kerr5Way
    ? [
        {
          key: 'kerrSkinPct',
          label: translate('resources.result.fields.kerrSkinPct', {
            _: '% Masa de Piel (Kerr)',
          }),
          value: formatMetric(result.kerr5Way.skinPct),
          unit: '%',
        },
        {
          key: 'kerrAdiposePct',
          label: translate('resources.result.fields.kerrAdiposePct', {
            _: '% Masa Adiposa (Kerr)',
          }),
          value: formatMetric(result.kerr5Way.adiposePct),
          unit: '%',
        },
        {
          key: 'kerrMusclePct',
          label: translate('resources.result.fields.kerrMusclePct', {
            _: '% Masa Muscular (Kerr)',
          }),
          value: formatMetric(result.kerr5Way.musclePct),
          unit: '%',
        },
        {
          key: 'kerrBonePct',
          label: translate('resources.result.fields.kerrBonePct', {
            _: '% Masa Ósea (Kerr)',
          }),
          value: formatMetric(result.kerr5Way.bonePct),
          unit: '%',
        },
        {
          key: 'kerrResidualPct',
          label: translate('resources.result.fields.kerrResidualPct', {
            _: '% Masa Residual (Kerr)',
          }),
          value: formatMetric(result.kerr5Way.residualPct),
          unit: '%',
        },
      ]
    : [];

  const controlCaptionText = translate('results.control_caption', {
    control: data.control || data.id,
    _: `CONTROL #${data.control || data.id} · EVALUACIÓN ANTROPOMÉTRICA`,
  }).replace(/\s*—\s*/g, ' · ');

  return (
    <Box
      sx={{
        p: { xs: 0.75, sm: 2, md: 3 },
        width: '100%',
        maxWidth: 1200,
        minWidth: 0,
        boxSizing: 'border-box',
        margin: '0 auto',
        overflowX: 'clip',
      }}
    >
      {/* Vintage Header matching Stitch Heritage Laboratory */}
      <Paper
        sx={{
          p: { xs: 2, sm: 2.5, md: 3 },
          mb: 3,
          width: '100%',
          maxWidth: '100%',
          minWidth: 0,
          boxSizing: 'border-box',
          backgroundColor: '#f6f3ee',
          border: '1px solid rgba(3, 37, 23, 0.2)',
          borderTop: '3px solid #1b3b2b',
          borderRadius: 1,
        }}
      >
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: { xs: 'stretch', sm: 'center' }, flexDirection: { xs: 'column', sm: 'row' }, flexWrap: 'wrap', gap: 2, mb: 1, minWidth: 0 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0 }}>
            <Box aria-hidden="true" sx={{ bgcolor: 'rgba(3, 37, 23, 0.1)', p: 1, borderRadius: 1, color: '#1b3b2b', display: 'flex', flexShrink: 0 }}>
              <AnalyticsIcon />
            </Box>
            <Box sx={{ minWidth: 0 }}>
              <Typography
                variant="h5"
                component="h1"
                sx={{
                  fontFamily: "'EB Garamond', serif",
                  fontWeight: 700,
                  color: '#032517',
                  fontSize: { xs: '20px', sm: '24px' },
                  lineHeight: 1.2,
                  overflowWrap: 'anywhere',
                }}
              >
                {translate('results.title', {
                  _: 'Informe Biométrico & Diagnóstico Morfológico',
                })}
              </Typography>
              <Typography
                variant="body2"
                sx={{
                  fontFamily: "'JetBrains Mono', monospace",
                  color: '#775a00',
                  fontSize: '12px',
                  fontWeight: 600,
                  mt: 0.35,
                  overflowWrap: 'anywhere',
                }}
              >
                {controlCaptionText}
              </Typography>
            </Box>
          </Box>

          <Box
            sx={{
              display: { xs: 'grid', md: 'flex' },
              gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', md: 'none' },
              gap: 1,
              flexWrap: 'wrap',
              width: { xs: '100%', md: 'auto' },
              minWidth: 0,
            }}
          >
            <Button
              component={RouterLink}
              to="/measurement"
              variant="outlined"
              size="small"
              startIcon={<ArrowBackIcon aria-hidden="true" />}
              sx={{
                minHeight: { xs: 48, sm: 40 },
                borderColor: 'rgba(3, 37, 23, 0.3)',
                color: '#1b3b2b',
                backgroundColor: '#fff',
                fontFamily: "'Inter', sans-serif",
                fontWeight: 600,
                fontSize: { xs: '12.5px', sm: '12.5px' },
                lineHeight: 1.25,
                textAlign: 'center',
                justifyContent: 'center',
                px: { xs: 1.25, sm: 1.5 },
                '&:hover': {
                  backgroundColor: 'rgba(27, 59, 43, 0.05)',
                },
              }}
            >
              {translate('results.back_to_measurements', {
                _: 'Lista Mediciones',
              })}
            </Button>
            <Button
              component={RouterLink}
              to={`/measurement/${data.id}/show`}
              variant="outlined"
              size="small"
              startIcon={<StraightenIcon aria-hidden="true" />}
              sx={{
                minHeight: { xs: 48, sm: 40 },
                borderColor: 'rgba(3, 37, 23, 0.3)',
                color: '#1b3b2b',
                backgroundColor: '#fff',
                fontFamily: "'Inter', sans-serif",
                fontWeight: 600,
                fontSize: { xs: '12.5px', sm: '12.5px' },
                lineHeight: 1.25,
                textAlign: 'center',
                justifyContent: 'center',
                px: { xs: 1.25, sm: 1.5 },
                '&:hover': {
                  backgroundColor: 'rgba(27, 59, 43, 0.05)',
                },
              }}
            >
              {translate('results.isak_sheet', { _: 'Ficha ISAK' })}
            </Button>
            {data.user_id && (
              <>
                <Button
                  component={RouterLink}
                  to={`/user/${data.user_id}/show`}
                  variant="outlined"
                  size="small"
                  startIcon={<PersonIcon aria-hidden="true" />}
                  sx={{
                    minHeight: { xs: 48, sm: 40 },
                    borderColor: '#c29b38',
                    color: '#775a00',
                    backgroundColor: '#fff',
                    fontFamily: "'Inter', sans-serif",
                    fontSize: { xs: '12.5px', sm: '12.5px' },
                    fontWeight: 600,
                    lineHeight: 1.25,
                    textAlign: 'center',
                    justifyContent: 'center',
                    px: { xs: 1.25, sm: 1.5 },
                    '&:hover': {
                      backgroundColor: 'rgba(194, 155, 56, 0.08)',
                    },
                  }}
                >
                  {translate('results.patient_dossier', { _: 'Expediente Paciente' })}
                </Button>
                <Button
                  component={RouterLink}
                  to={`/measurement/create?user_id=${data.user_id}`}
                  variant="contained"
                  size="small"
                  startIcon={<PostAddIcon aria-hidden="true" />}
                  sx={{
                    minHeight: { xs: 48, sm: 40 },
                    backgroundColor: '#1b3b2b',
                    color: '#fed269',
                    fontFamily: "'Inter', sans-serif",
                    fontWeight: 700,
                    fontSize: { xs: '12.5px', sm: '13px' },
                    lineHeight: 1.25,
                    textAlign: 'center',
                    textTransform: 'none',
                    border: '1px solid #c29b38',
                    justifyContent: 'center',
                    px: { xs: 1.25, sm: 1.75 },
                    '&:hover': {
                      backgroundColor: '#032517',
                      color: '#fff',
                    },
                  }}
                >
                  {translate('user_show.new_measurement_btn', { _: 'Nueva Medición' })}
                </Button>
              </>
            )}
          </Box>
        </Box>

        {user && (
          <Box
            sx={{
              mt: 2,
              pt: 1.5,
              borderTop: '1px solid rgba(3, 37, 23, 0.14)',
              display: 'flex',
              flexDirection: 'column',
              gap: 0.75,
              minWidth: 0,
            }}
          >
            <Typography
              variant="body2"
              sx={{
                fontWeight: 700,
                color: '#032517',
                fontSize: { xs: '14px', sm: '14.5px' },
                overflowWrap: 'anywhere',
              }}
            >
              {`${translate('results.patient', { _: 'Paciente' })}: ${user.firstname || ''} ${user.lastname || ''}`}
            </Typography>
            <Box
              sx={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'baseline',
                columnGap: 2,
                rowGap: 0.5,
                minWidth: 0,
              }}
            >
              {data.height && (
                <Typography
                  component="span"
                  variant="body2"
                  sx={{ fontFamily: "'JetBrains Mono', monospace", fontSize: '12.5px', color: '#424843' }}
                >
                  {`${translate('results.height', { _: 'Talla' })}: ${data.height} cm`}
                </Typography>
              )}
              {data.weight && (
                <Typography
                  component="span"
                  variant="body2"
                  sx={{ fontFamily: "'JetBrains Mono', monospace", fontSize: '12.5px', color: '#424843' }}
                >
                  {`${translate('results.weight', { _: 'Peso' })}: ${data.weight} kg`}
                </Typography>
              )}
              {result.imc > 0 && (
                <Typography
                  component="span"
                  variant="body2"
                  sx={{ fontFamily: "'JetBrains Mono', monospace", fontSize: '12.5px', fontWeight: 700, color: '#775a00' }}
                >
                  {`${translate('results.bmi', { _: 'IMC' })}: ${parseFloat(result.imc).toFixed(1)} kg/m²`}
                </Typography>
              )}
              {result.hasExactAge && result.ageYears !== null && (
                <Typography
                  component="span"
                  variant="body2"
                  sx={{ fontFamily: "'JetBrains Mono', monospace", fontSize: '12.5px', color: '#424843' }}
                >
                  {translate('results.age_exact_badge', {
                    age: parseFloat(result.ageYears).toFixed(1),
                    _: `Edad Exacta: ${parseFloat(result.ageYears).toFixed(1)} años`,
                  })}
                </Typography>
              )}
              {result.isCustomTarget && (
                <Typography
                  component="span"
                  variant="body2"
                  sx={{ fontFamily: "'JetBrains Mono', monospace", fontSize: '12.5px', fontWeight: 700, color: '#1b3b2b' }}
                >
                  {`${translate('results.custom_target_badge', { _: 'Meta Personalizada' })}: ${parseFloat(result.targetFatPercentage).toFixed(1)}%`}
                </Typography>
              )}
            </Box>
          </Box>
        )}
      </Paper>

      {/* Official Tabulated Data Ledger matching Stitch Heritage Laboratory */}
      <Accordion
        defaultExpanded
        slotProps={{ heading: { component: 'h2' } }}
        sx={{
          width: '100%',
          maxWidth: '100%',
          minWidth: 0,
          boxSizing: 'border-box',
          overflow: 'hidden',
          border: '1px solid rgba(27, 59, 43, 0.2)',
          borderTop: '4px solid #1b3b2b',
          borderRadius: '2px !important',
          mb: 3,
          backgroundColor: '#fff',
          boxShadow: '0 2px 8px rgba(27, 59, 43, 0.08)',
          '&:before': { display: 'none' },
        }}
      >
        <AccordionSummary
          expandIcon={<ExpandMoreIcon sx={{ color: '#1b3b2b' }} />}
          aria-controls={`${accordionBaseId}-panel1-content`}
          id={`${accordionBaseId}-panel1-header`}
          sx={{
            backgroundColor: '#faf7f2',
            borderBottom: '1px solid rgba(27, 59, 43, 0.15)',
            px: { xs: 1.5, sm: 2, md: 3 },
            py: 1.2,
          }}
        >
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              width: '100%',
              minWidth: 0,
              flexWrap: 'wrap',
              gap: 1.5,
              pr: 1,
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0 }}>
              <Box
                aria-hidden="true"
                sx={{
                  width: 36,
                  height: 36,
                  flexShrink: 0,
                  borderRadius: '50%',
                  backgroundColor: '#1b3b2b',
                  color: '#fed269',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  border: '1.5px solid #c29b38',
                }}
              >
                <MenuBookIcon fontSize="small" />
              </Box>
              <Box sx={{ minWidth: 0 }}>
                <Typography
                  sx={{
                    fontFamily: "'EB Garamond', Georgia, serif",
                    fontWeight: 700,
                    fontSize: { xs: '16.5px', sm: '18px' },
                    color: '#032517',
                    lineHeight: 1.2,
                    overflowWrap: 'anywhere',
                  }}
                >
                  {translate('results.tabulated_ledger', {
                    _: 'Cuaderno Oficial de Datos Tabulados',
                  })}
                </Typography>
                <Typography
                  variant="body2"
                  sx={{
                    fontFamily: "'Inter', sans-serif",
                    color: '#424843',
                    fontSize: '12.5px',
                    display: 'block',
                    mt: 0.25,
                    overflowWrap: 'anywhere',
                  }}
                >
                  {translate('results.tabulated_subtitle', {
                    _: 'Cálculos de Composición Corporal, Índices y Somatotipo Heath-Carter',
                  })}
                </Typography>
              </Box>
            </Box>
          </Box>
        </AccordionSummary>
        <AccordionDetails
          id={`${accordionBaseId}-panel1-content`}
          sx={{
            p: { xs: 1.25, sm: 2, md: 3 },
            width: '100%',
            maxWidth: '100%',
            minWidth: 0,
            boxSizing: 'border-box',
            backgroundColor: '#fcf9f4',
          }}
        >
          <TabulatedLedgerTable
            title={translate('results.table_indices', {
              _: 'Tabla I: Índices Fisiológicos & Antropométricos',
            })}
            subtitle={translate('results.subtitle_indices', {
              _: 'PROTOCOLOS ISAK • NORMAS INTERNACIONALES',
            })}
            rows={[
              {
                key: 'imc',
                label: translate('resources.result.fields.imc', { _: 'IMC' }),
                value: formatMetric(result.imc),
                unit: 'kg/m²',
              },
              {
                key: 'ponderalIndex',
                label: translate('resources.result.fields.ponderalIndex', { _: 'Índice Ponderal' }),
                value: formatMetric(result.ponderalIndex),
                unit: 'cm/kg¹ᐟ³',
              },
              {
                key: 'conicIndex',
                label: translate('resources.result.fields.conicIndex', { _: 'Índice Cónico' }),
                value: formatMetric(result.conicIndex),
                unit: translate('results.unit_adimensional', { _: 'Adimensional' }),
              },
              {
                key: 'complexion',
                label: translate('resources.result.fields.complexion', { _: 'Compleción' }),
                value: formatMetric(result.complexion),
                unit: translate('results.unit_adimensional', { _: 'Adimensional' }),
              },
              {
                key: 'raizPT',
                label: translate('resources.result.fields.raizPT', { _: 'Raíz PT' }),
                value: formatMetric(result.raizPT),
                unit: translate('results.unit_adimensional', { _: 'Adimensional' }),
              },
              {
                key: 'iaks',
                label: translate('resources.result.fields.iaks', { _: 'IAKS' }),
                value: formatMetric(result.iaks),
                unit: translate('results.unit_adimensional', { _: 'Adimensional' }),
              },
              {
                key: 'imo',
                label: translate('resources.result.fields.imo', {
                  _: 'Índice Músculo-Óseo (IMO)',
                }),
                value: formatMetric(result.imo),
                unit: translate('results.unit_index', { _: 'Índice' }),
              },
            ]}
            translate={translate}
          />

          <TabulatedLedgerTable
            title={translate('results.table_fat_models', {
              _: 'Tabla II: Modelos de Grasa & Masas Corporales',
            })}
            subtitle="FAULKNER • YUHASZ • PARIZKOVA • JACKSON & POLLOCK • DURNIN & WOMERSLEY"
            rows={[
              {
                key: 'faulknerFatPercentage',
                label: translate('resources.result.fields.faulknerFatPercentage', { _: '% de Grasa Faulkner' }),
                value: formatMetric(result.faulknerFatPercentage),
                unit: '%',
              },
              {
                key: 'parizcovaFatPercentage',
                label: translate('resources.result.fields.parizcovaFatPercentage', { _: '% de Grasa Parizkova' }),
                value: formatMetric(result.parizcovaFatPercentage),
                unit: '%',
              },
              {
                key: 'yhaszFatPercentage',
                label: translate('resources.result.fields.yhaszFatPercentage', { _: '% de Grasa Yuhasz' }),
                value: formatMetric(result.yhaszFatPercentage),
                unit: '%',
              },
              {
                key: 'jacksonPollock3FatPct',
                label: translate('resources.result.fields.jacksonPollock3FatPct', {
                  _: '% de Grasa Jackson & Pollock (3P)',
                }),
                value: formatMetric(result.jacksonPollock3FatPct),
                unit: '%',
              },
              {
                key: 'jacksonPollock7FatPct',
                label: translate('resources.result.fields.jacksonPollock7FatPct', {
                  _: '% de Grasa Jackson & Pollock (7P)',
                }),
                value: formatMetric(result.jacksonPollock7FatPct),
                unit: '%',
              },
              {
                key: 'durninWomersleyFatPct',
                label: translate('resources.result.fields.durninWomersleyFatPct', {
                  _: '% de Grasa Durnin & Womersley (4P)',
                }),
                value: formatMetric(result.durninWomersleyFatPct),
                unit: '%',
              },
              {
                key: 'targetFatPercentage',
                label: translate('resources.result.fields.targetFatPercentage', {
                  _: '% de Grasa Objetivo Aplicado',
                }),
                value: formatMetric(result.targetFatPercentage),
                unit: '%',
              },
              {
                key: 'desiredFat2MethodPercentage',
                label: translate('resources.result.fields.desiredFat2MethodPercentage', { _: 'Peso Meta según % Graso' }),
                value: formatMetric(result.desiredFat2MethodPercentage),
                unit: 'kg',
              },
              {
                key: 'fatWeight',
                label: translate('resources.result.fields.fatWeight', { _: 'Peso de Grasa' }),
                value: formatMetric(result.fatWeight),
                unit: 'kg',
              },
              {
                key: 'freeFatWeight',
                label: translate('resources.result.fields.freeFatWeight', { _: 'Peso Libre de Grasa' }),
                value: formatMetric(result.freeFatWeight),
                unit: 'kg',
              },
              {
                key: 'activeMass',
                label: translate('resources.result.fields.activeMass', { _: 'Masa Activa' }),
                value: formatMetric(result.activeMass),
                unit: 'kg',
              },
              {
                key: 'residualWeight',
                label: translate('resources.result.fields.residualWeight', { _: 'Peso Residual' }),
                value: formatMetric(result.residualWeight),
                unit: 'kg',
              },
              {
                key: 'desiredWeight',
                label: translate('resources.result.fields.desiredWeight', { _: 'Peso Deseado' }),
                value: formatMetric(result.desiredWeight),
                unit: 'kg',
              },
              {
                key: 'desiredIMC',
                label: translate('resources.result.fields.desiredIMC', { _: 'IMC Deseado' }),
                value: formatMetric(result.desiredIMC),
                unit: 'kg/m²',
              },
            ]}
            translate={translate}
          />

          <TabulatedLedgerTable
            title={translate('results.table_somatotype', {
              _: 'Tabla III: Parámetros del Somatotipo Heath-Carter',
            })}
            subtitle={translate('results.subtitle_somatotype', {
              _: 'ENDOMORFIA • MESOMORFIA • ECTOMORFIA • SDD / SAD',
            })}
            rows={[
              {
                key: 'endomorph',
                label: translate('resources.result.fields.endomorph', { _: 'Endomorfo' }),
                value: formatMetric(result.endomorph),
                unit: 'Endo',
              },
              {
                key: 'mesomorph',
                label: translate('resources.result.fields.mesomorph', { _: 'Mesomorfo' }),
                value: formatMetric(result.mesomorph),
                unit: 'Meso',
              },
              {
                key: 'ectomorph',
                label: translate('resources.result.fields.ectomorph', { _: 'Ectomorfo' }),
                value: formatMetric(result.ectomorph),
                unit: 'Ecto',
              },
              {
                key: 'endoFactor',
                label: translate('resources.result.fields.endoFactor', { _: 'Factor Endo' }),
                value: formatMetric(result.endoFactor),
                unit: 'Factor',
              },
              {
                key: 'sumaPlieguesEndo',
                label: translate('resources.result.fields.sumaPlieguesEndo', { _: 'Suma de Pliegues Endo' }),
                value: formatMetric(result.sumaPlieguesEndo),
                unit: 'mm',
              },
              {
                key: 'sumOfPlgs',
                label: translate('resources.result.fields.sumOfPlgs', { _: 'Suma de Pliegues' }),
                value: formatMetric(result.sumOfPlgs),
                unit: 'mm',
              },
              {
                key: 'sumOf8Plgs',
                label: translate('resources.result.fields.sumOf8Plgs', {
                  _: 'Suma de 8 Pliegues ISAK',
                }),
                value: formatMetric(result.sumOf8Plgs),
                unit: 'mm',
              },
              {
                key: 'resultX',
                label: translate('resources.result.fields.resultX', { _: 'Resultado X' }),
                value: formatMetric(result.resultX),
                unit: 'Coord X',
              },
              {
                key: 'resultY',
                label: translate('resources.result.fields.resultY', { _: 'Resultado Y' }),
                value: formatMetric(result.resultY),
                unit: 'Coord Y',
              },
              {
                key: 'sdd',
                label: translate('resources.result.fields.sdd', {
                  _: 'Distancia de Dispersión (SDD)',
                }),
                value: formatMetric(result.sdd),
                unit: translate('results.unit_sdd', { _: 'Unid. SDD' }),
              },
              {
                key: 'sad',
                label: translate('resources.result.fields.sad', {
                  _: 'Distancia Actitudinal (SAD)',
                }),
                value: formatMetric(result.sad),
                unit: translate('results.unit_sad', { _: 'Unid. SAD' }),
              },
            ]}
            translate={translate}
          />

          <TabulatedLedgerTable
            title={translate('results.table_fractionation', {
              _: 'Tabla IV: Fraccionamiento Corporal & Masas Estructurales',
            })}
            subtitle={
              result.kerr5Way
                ? translate('results.fractionation_kerr_subtitle', {
                    _: 'MODELO ANATÓMICO PHANTOM DE 5 MASAS • DEBORAH KERR (1988)',
                  })
                : translate('results.fractionation_level1_subtitle', {
                    _: 'COMPONENTES ESTRUCTURALES NIVEL 1 • LEE (2000) & ROCHA (1975)',
                  })
            }
            rows={[...fractionationRows, ...kerrPercentRows]}
            translate={translate}
          />
        </AccordionDetails>
      </Accordion>

      {isFeatureEnabled('results_analytics') && (
        <>
          <Accordion
            slotProps={{ heading: { component: 'h2' }, transition: { unmountOnExit: true } }}
            sx={{
              width: '100%',
              maxWidth: '100%',
              minWidth: 0,
              boxSizing: 'border-box',
              overflow: 'hidden',
              border: '1px solid rgba(27, 59, 43, 0.18)',
              borderTop: '3px solid #c29b38',
              borderRadius: '2px !important',
              mb: 2.5,
              backgroundColor: '#fff',
              boxShadow: '0 2px 6px rgba(27, 59, 43, 0.05)',
              '&:before': { display: 'none' },
            }}
          >
            <AccordionSummary
              expandIcon={<ExpandMoreIcon sx={{ color: '#1b3b2b' }} />}
              aria-controls={`${accordionBaseId}-panel2-content`}
              id={`${accordionBaseId}-panel2-header`}
              sx={{
                backgroundColor: '#faf7f2',
                borderBottom: '1px solid rgba(27, 59, 43, 0.12)',
                px: { xs: 1.5, sm: 2, md: 3 },
              }}
            >
              <Typography
                sx={{
                  fontFamily: "'EB Garamond', Georgia, serif",
                  fontWeight: 700,
                  fontSize: '17px',
                  color: '#032517',
                }}
              >
                {translate('resources.result.body_type', { _: 'Tipo de Cuerpo' })}
              </Typography>
            </AccordionSummary>
            <AccordionDetails
              id={`${accordionBaseId}-panel2-content`}
              sx={{
                p: { xs: 1.5, sm: 2, md: 3 },
                width: '100%',
                maxWidth: '100%',
                minWidth: 0,
                boxSizing: 'border-box',
              }}
            >
              {result.sdd !== null && (
                <Box
                  sx={{
                    mb: 2.5,
                    p: 1.5,
                    backgroundColor: '#faf7f2',
                    border: '1px solid rgba(194, 155, 56, 0.45)',
                    borderLeft: result.isSignificantSdd
                      ? '4px solid #c29b38'
                      : '4px solid #1b3b2b',
                    borderRadius: '2px',
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 1.5,
                  }}
                >
                  <Typography
                    variant="body2"
                    sx={{
                      fontFamily: "'Inter', sans-serif",
                      color: '#032517',
                      fontWeight: 600,
                      fontSize: '13px',
                    }}
                  >
                    {result.isSignificantSdd
                      ? translate('results.sdd_significant', {
                          _: 'Diferencia Significativa (SDD ≥ 2.0)',
                        })
                      : translate('results.sdd_aligned', {
                          _: 'Alineado con Referencia (SDD < 2.0)',
                        })}
                  </Typography>
                  <Typography
                    variant="caption"
                    sx={{
                      fontFamily: "'JetBrains Mono', monospace",
                      color: '#775a00',
                      fontWeight: 700,
                      fontSize: '12px',
                    }}
                  >
                    {`SDD: ${formatMetric(result.sdd)} | SAD: ${formatMetric(result.sad)}`}
                  </Typography>
                </Box>
              )}
              {!hasCompleteSomatotype || !hasCurrentCoords ? (
                <Box
                  role="status"
                  sx={{
                    p: 2,
                    backgroundColor: '#faf7f2',
                    border: '1px solid rgba(194, 155, 56, 0.45)',
                    borderLeft: '4px solid #c29b38',
                    borderRadius: '2px',
                  }}
                >
                  <Typography
                    variant="body2"
                    sx={{
                      fontFamily: "'Inter', sans-serif",
                      color: '#032517',
                      fontSize: '13.5px',
                      lineHeight: 1.55,
                    }}
                  >
                    {translate('results.somatotype_incomplete_notice', {
                      _: 'Somatotipo incompleto: faltan pliegues cutáneos, perímetros o diámetros óseos obligatorios para calcular Endomorfia, Mesomorfia y las coordenadas (X, Y) de la somatocarta.',
                    })}
                  </Typography>
                  {result.ectomorph !== null && (
                    <Typography
                      variant="caption"
                      sx={{
                        display: 'block',
                        mt: 1,
                        fontFamily: "'JetBrains Mono', monospace",
                        fontWeight: 700,
                        color: '#775a00',
                        fontSize: '12px',
                      }}
                    >
                      {`${translate('resources.result.fields.ectomorph', { _: 'Ectomorfo' })}: ${formatMetric(result.ectomorph)}`}
                    </Typography>
                  )}
                </Box>
              ) : (
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 3, justifyContent: 'center', minWidth: 0 }}>
                  <Box sx={{ flex: '1 1 280px', minWidth: 0, width: '100%', maxWidth: 500 }}>
                    <PolarChart
                      data={{
                        labels: [
                          translate('resources.result.fields.ectomorph', { _: 'Ectomorfo' }),
                          translate('resources.result.fields.endomorph', { _: 'Endomorfo' }),
                          translate('resources.result.fields.mesomorph', { _: 'Mesomorfo' }),
                        ],
                        values: [
                          result.ectomorph,
                          result.endomorph,
                          result.mesomorph,
                        ],
                      }}
                      title={translate('resources.result.body_type', { _: 'Tipo de Cuerpo' })}
                    />
                  </Box>
                  <Box sx={{ flex: '1 1 280px', minWidth: 0, width: '100%', maxWidth: 500 }}>
                    <ScatterChart
                      labels={scatterLabels}
                      points={scatterPoints}
                      title={translate('resources.result.x_y_compairson', { _: 'Comparación X / Y' })}
                    />
                  </Box>
                </Box>
              )}
            </AccordionDetails>
          </Accordion>

          <Accordion
            slotProps={{ heading: { component: 'h2' }, transition: { unmountOnExit: true } }}
            sx={{
              width: '100%',
              maxWidth: '100%',
              minWidth: 0,
              boxSizing: 'border-box',
              overflow: 'hidden',
              border: '1px solid rgba(27, 59, 43, 0.18)',
              borderTop: '3px solid #1b3b2b',
              borderRadius: '2px !important',
              mb: 2.5,
              backgroundColor: '#fff',
              boxShadow: '0 2px 6px rgba(27, 59, 43, 0.05)',
              '&:before': { display: 'none' },
            }}
          >
            <AccordionSummary
              expandIcon={<ExpandMoreIcon sx={{ color: '#1b3b2b' }} />}
              aria-controls={`${accordionBaseId}-panel3-content`}
              id={`${accordionBaseId}-panel3-header`}
              sx={{
                backgroundColor: '#faf7f2',
                borderBottom: '1px solid rgba(27, 59, 43, 0.12)',
                px: { xs: 1.5, sm: 2, md: 3 },
              }}
            >
              <Typography
                sx={{
                  fontFamily: "'EB Garamond', Georgia, serif",
                  fontWeight: 700,
                  fontSize: '17px',
                  color: '#032517',
                }}
              >
                {translate('resources.result.fat_percentages', { _: '% de Grasa' })}
              </Typography>
            </AccordionSummary>
            <AccordionDetails
              id={`${accordionBaseId}-panel3-content`}
              sx={{
                p: { xs: 1.5, sm: 2, md: 3 },
                width: '100%',
                maxWidth: '100%',
                minWidth: 0,
                boxSizing: 'border-box',
              }}
            >
              <Box sx={{ width: '100%', maxWidth: 650, minWidth: 0, mx: 'auto' }}>
                <BarChart
                  hideHeading
                  x={[
                    translate('resources.result.fields.yhaszFatPercentage', {
                      _: '% de Grasa Yuhasz',
                    }),
                    translate('resources.result.fields.faulknerFatPercentage', {
                      _: '% de Grasa Faulkner',
                    }),
                    translate('resources.result.fields.parizcovaFatPercentage', {
                      _: '% de Grasa Parizkova',
                    }),
                    translate('resources.result.fields.jacksonPollock3FatPct', {
                      _: '% de Grasa Jackson & Pollock (3P)',
                    }),
                    translate('resources.result.fields.jacksonPollock7FatPct', {
                      _: '% de Grasa Jackson & Pollock (7P)',
                    }),
                    translate('resources.result.fields.durninWomersleyFatPct', {
                      _: '% de Grasa Durnin & Womersley (4P)',
                    }),
                  ]}
                  y={[
                    result.yhaszFatPercentage,
                    result.faulknerFatPercentage,
                    result.parizcovaFatPercentage,
                    result.jacksonPollock3FatPct,
                    result.jacksonPollock7FatPct,
                    result.durninWomersleyFatPct,
                  ]}
                  title={translate('resources.result.fat_percentages', { _: '% de Grasa' })}
                />
              </Box>
            </AccordionDetails>
          </Accordion>

          {/* Dedicated Body Fractionation Accordion (Kerr 5-Way / Structural Masses) */}
          <Accordion
            slotProps={{ heading: { component: 'h2' }, transition: { unmountOnExit: true } }}
            sx={{
              width: '100%',
              maxWidth: '100%',
              minWidth: 0,
              boxSizing: 'border-box',
              overflow: 'hidden',
              border: '1px solid rgba(27, 59, 43, 0.18)',
              borderTop: '3px solid #c29b38',
              borderRadius: '2px !important',
              mb: 2.5,
              backgroundColor: '#fff',
              boxShadow: '0 2px 6px rgba(27, 59, 43, 0.05)',
              '&:before': { display: 'none' },
            }}
          >
            <AccordionSummary
              expandIcon={<ExpandMoreIcon sx={{ color: '#1b3b2b' }} />}
              aria-controls={`${accordionBaseId}-panel-kerr-content`}
              id={`${accordionBaseId}-panel-kerr-header`}
              sx={{
                backgroundColor: '#faf7f2',
                borderBottom: '1px solid rgba(27, 59, 43, 0.12)',
                px: { xs: 1.5, sm: 2, md: 3 },
              }}
            >
              <Typography
                sx={{
                  fontFamily: "'EB Garamond', Georgia, serif",
                  fontWeight: 700,
                  fontSize: '17px',
                  color: '#032517',
                }}
              >
                {translate('results.fractionation_accordion', {
                  _: 'Fraccionamiento Corporal (Kerr 5 Componentes / Masas Estructurales)',
                })}
              </Typography>
            </AccordionSummary>
            <AccordionDetails
              id={`${accordionBaseId}-panel-kerr-content`}
              sx={{
                p: { xs: 1.5, sm: 2, md: 3 },
                width: '100%',
                maxWidth: '100%',
                minWidth: 0,
                boxSizing: 'border-box',
              }}
            >
              {!result.kerr5Way && (
                <Typography
                  variant="caption"
                  sx={{
                    display: 'block',
                    mb: 2,
                    p: 1.25,
                    backgroundColor: '#faf7f2',
                    border: '1px solid rgba(194, 155, 56, 0.45)',
                    borderRadius: '2px',
                    color: '#775a00',
                    fontFamily: "'Inter', sans-serif",
                    fontSize: '12.5px',
                  }}
                >
                  {translate('results.kerr_incomplete_notice', {
                    _: 'Protocolo ISAK Nivel 1 detectado. Complete las 5 medidas adicionales de Nivel 2 (talla sentado, cabeza, antebrazo, biacromial y biiliocrestal) para activar el fraccionamiento anatómico de 5 masas de Deborah Kerr (1988).',
                  })}
                </Typography>
              )}
              <Box sx={{ width: '100%', maxWidth: 650, minWidth: 0, mx: 'auto' }}>
                {result.kerr5Way ? (
                  <BarChart
                    hideHeading
                    x={[
                      translate('resources.result.fields.kerrSkinKg', {
                        _: 'Masa de Piel (Kerr)',
                      }),
                      translate('resources.result.fields.kerrAdiposeKg', {
                        _: 'Masa Adiposa (Kerr)',
                      }),
                      translate('resources.result.fields.kerrMuscleKg', {
                        _: 'Masa Muscular (Kerr)',
                      }),
                      translate('resources.result.fields.kerrBoneKg', {
                        _: 'Masa Ósea (Kerr)',
                      }),
                      translate('resources.result.fields.kerrResidualKg', {
                        _: 'Masa Residual (Kerr)',
                      }),
                    ]}
                    y={[
                      result.kerr5Way.skinKg,
                      result.kerr5Way.adiposeKg,
                      result.kerr5Way.muscleKg,
                      result.kerr5Way.boneKg,
                      result.kerr5Way.residualKg,
                    ]}
                    title={translate('results.fractionation_accordion', {
                      _: 'Fraccionamiento Corporal (Kerr 5 Componentes / Masas Estructurales)',
                    })}
                  />
                ) : (
                  <BarChart
                    hideHeading
                    x={[
                      translate('resources.result.fields.leeMuscleMassKg', {
                        _: 'Masa Muscular Esquelética (Lee)',
                      }),
                      translate('resources.result.fields.rochaBoneMassKg', {
                        _: 'Masa Ósea (Rocha)',
                      }),
                      translate('resources.result.fields.fatWeight', {
                        _: 'Peso de Grasa',
                      }),
                      translate('resources.result.fields.residualWeight', {
                        _: 'Peso Residual',
                      }),
                    ]}
                    y={[
                      result.leeMuscleMassKg,
                      result.rochaBoneMassKg,
                      result.fatWeight,
                      result.residualWeight,
                    ]}
                    title={translate('results.fractionation_accordion', {
                      _: 'Fraccionamiento Corporal (Kerr 5 Componentes / Masas Estructurales)',
                    })}
                  />
                )}
              </Box>
            </AccordionDetails>
          </Accordion>

          <Accordion
            slotProps={{ heading: { component: 'h2' }, transition: { unmountOnExit: true } }}
            sx={{
              width: '100%',
              maxWidth: '100%',
              minWidth: 0,
              boxSizing: 'border-box',
              overflow: 'hidden',
              border: '1px solid rgba(27, 59, 43, 0.18)',
              borderTop: '3px solid #1b3b2b',
              borderRadius: '2px !important',
              mb: 2.5,
              backgroundColor: '#fff',
              boxShadow: '0 2px 6px rgba(27, 59, 43, 0.05)',
              '&:before': { display: 'none' },
            }}
          >
            <AccordionSummary
              expandIcon={<ExpandMoreIcon sx={{ color: '#1b3b2b' }} />}
              aria-controls={`${accordionBaseId}-panel4-content`}
              id={`${accordionBaseId}-panel4-header`}
              sx={{
                backgroundColor: '#faf7f2',
                borderBottom: '1px solid rgba(27, 59, 43, 0.12)',
                px: { xs: 1.5, sm: 2, md: 3 },
              }}
            >
              <Typography
                sx={{
                  fontFamily: "'EB Garamond', Georgia, serif",
                  fontWeight: 700,
                  fontSize: '17px',
                  color: '#032517',
                }}
              >
                {translate('resources.result.imc_analysis', { _: 'Análisis de IMC' })}
              </Typography>
            </AccordionSummary>
            <AccordionDetails
              id={`${accordionBaseId}-panel4-content`}
              sx={{
                p: { xs: 1.5, sm: 2, md: 3 },
                width: '100%',
                maxWidth: '100%',
                minWidth: 0,
                boxSizing: 'border-box',
              }}
            >
              <Box sx={{ width: '100%', maxWidth: 550, minWidth: 0, mx: 'auto' }}>
                <BarChart
                  hideHeading
                  x={[
                    translate('resources.result.fields.desiredIMC', { _: 'IMC Deseado' }),
                    translate('resources.result.fields.imc', { _: 'IMC' }),
                  ]}
                  y={[result.desiredIMC, result.imc]}
                  title={translate('resources.result.imc_analysis', { _: 'Análisis de IMC' })}
                />
              </Box>
            </AccordionDetails>
          </Accordion>

          <Accordion
            slotProps={{ heading: { component: 'h2' }, transition: { unmountOnExit: true } }}
            sx={{
              width: '100%',
              maxWidth: '100%',
              minWidth: 0,
              boxSizing: 'border-box',
              overflow: 'hidden',
              border: '1px solid rgba(27, 59, 43, 0.18)',
              borderTop: '3px solid #c29b38',
              borderRadius: '2px !important',
              mb: 2.5,
              backgroundColor: '#fff',
              boxShadow: '0 2px 6px rgba(27, 59, 43, 0.05)',
              '&:before': { display: 'none' },
            }}
          >
            <AccordionSummary
              expandIcon={<ExpandMoreIcon sx={{ color: '#1b3b2b' }} />}
              aria-controls={`${accordionBaseId}-panel5-content`}
              id={`${accordionBaseId}-panel5-header`}
              sx={{
                backgroundColor: '#faf7f2',
                borderBottom: '1px solid rgba(27, 59, 43, 0.12)',
                px: { xs: 1.5, sm: 2, md: 3 },
              }}
            >
              <Typography
                sx={{
                  fontFamily: "'EB Garamond', Georgia, serif",
                  fontWeight: 700,
                  fontSize: '17px',
                  color: '#032517',
                }}
              >
                {translate('resources.result.historic', { _: 'Histórico de Resultados' })}
              </Typography>
            </AccordionSummary>
            <AccordionDetails
              id={`${accordionBaseId}-panel5-content`}
              sx={{
                p: { xs: 1.5, sm: 2, md: 3 },
                width: '100%',
                maxWidth: '100%',
                minWidth: 0,
                boxSizing: 'border-box',
              }}
            >
              {user && (
                <ResultsChart
                  user={user.data || user}
                  referencedSomatotype={loadedRefSomatotype}
                />
              )}
            </AccordionDetails>
          </Accordion>
        </>
      )}
    </Box>
  );
});
