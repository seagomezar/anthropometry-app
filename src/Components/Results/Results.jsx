import React from 'react';
import {
  Box,
  Typography,
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Button,
  Chip,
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
        component={Paper}
        elevation={0}
        role="region"
        tabIndex={0}
        aria-labelledby={captionId}
        className="vintage-table-container"
        sx={{
          width: '100%',
          maxWidth: '100%',
          minWidth: 0,
          boxSizing: 'border-box',
          border: '2px double #1b3b2b',
          borderRadius: '2px',
          overflowX: 'auto',
          WebkitOverflowScrolling: 'touch',
          backgroundColor: '#fff',
          boxShadow: '0 2px 6px rgba(27, 59, 43, 0.05)',
        }}
      >
        <Table size="small" sx={{ width: '100%', tableLayout: 'auto' }}>
          <caption id={captionId} className="sr-only">
            {subtitle ? `${title} — ${subtitle}` : title}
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
                  fontSize: { xs: '11.5px', sm: '13px' },
                  letterSpacing: '0.05em',
                  textTransform: 'uppercase',
                  borderBottom: '2px solid #c29b38',
                  borderRight: '1px solid rgba(252, 249, 244, 0.15)',
                  py: { xs: 0.85, sm: 1.1 },
                  px: { xs: 0.85, sm: 1.5 },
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
                  fontSize: { xs: '11.5px', sm: '13px' },
                  letterSpacing: '0.05em',
                  textTransform: 'uppercase',
                  borderBottom: '2px solid #c29b38',
                  borderRight: '1px solid rgba(252, 249, 244, 0.15)',
                  py: { xs: 0.85, sm: 1.1 },
                  px: { xs: 0.85, sm: 1.5 },
                  width: { xs: 'auto', sm: '160px' },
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
                  fontSize: { xs: '11.5px', sm: '13px' },
                  letterSpacing: '0.05em',
                  textTransform: 'uppercase',
                  borderBottom: '2px solid #c29b38',
                  py: { xs: 0.85, sm: 1.1 },
                  px: { xs: 0.85, sm: 1.5 },
                  width: { xs: 'auto', sm: '125px' },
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
                    borderLeft: '4px solid #c29b38',
                  },
                }}
              >
                <TableCell
                  component="th"
                  scope="row"
                  sx={{
                    fontFamily: "'Inter', sans-serif",
                    fontSize: { xs: '12px', sm: '13px' },
                    color: '#1c1c19',
                    fontWeight: 500,
                    py: { xs: 0.7, sm: 0.8 },
                    px: { xs: 0.85, sm: 1.5 },
                    borderBottom: '1px solid rgba(27, 59, 43, 0.08)',
                    borderRight: '1px solid rgba(27, 59, 43, 0.05)',
                    overflowWrap: 'break-word',
                  }}
                >
                  <Typography variant="body2" component="span" sx={{ fontWeight: 500, fontSize: { xs: '12px', sm: '13px' } }}>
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
                    py: { xs: 0.7, sm: 0.8 },
                    px: { xs: 0.85, sm: 1.5 },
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
                    py: { xs: 0.7, sm: 0.8 },
                    px: { xs: 0.75, sm: 1.5 },
                    borderBottom: '1px solid rgba(27, 59, 43, 0.08)',
                  }}
                >
                  <Box
                    component="span"
                    sx={{
                      fontFamily: "'JetBrains Mono', monospace",
                      fontSize: { xs: '10px', sm: '11px' },
                      color: '#775a00',
                      backgroundColor: 'rgba(194, 155, 56, 0.12)',
                      border: '1px solid rgba(194, 155, 56, 0.3)',
                      px: { xs: 0.6, sm: 0.8 },
                      py: 0.2,
                      borderRadius: '2px',
                      display: 'inline-block',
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
  const { data, isLoading } = useGetOne('measurement', {
    id: measurementId,
  });
  const { permissions } = usePermissions();
  const [user, setUser] = React.useState();
  const [result, setResult] = React.useState({
    activeMass: null,
    complexion: 0,
    conicIndex: 0,
    desiredFat2MethodPercentage: null,
    desiredWeight: 0,
    desiredIMC: 0,
    ectomorph: 0,
    endoFactor: 0,
    endomorph: 0,
    fatWeight: null,
    faulknerFatPercentage: null,
    freeFatWeight: null,
    iaks: null,
    imc: 0,
    mesomorph: 0,
    parizcovaFatPercentage: null,
    ponderalIndex: 0,
    raizPT: 0,
    residualWeight: 0,
    resultX: 0,
    resultY: 0,
    sumOfPlgs: 0,
    sumaPlieguesEndo: 0,
    yhaszFatPercentage: null,
  });
  const [referecedSomatotype, setReferencedSomatotype] =
    React.useState({
      x: 0,
      y: 0,
    });
  const dataProvider = useDataProvider();

  const formatMetric = (val, decimals = 2) =>
    val === null || val === undefined || Number.isNaN(Number(val))
      ? '—'
      : parseFloat(val).toFixed(decimals);

  React.useEffect(() => {
    if (!data) return;

    if (data.user_id) {
      dataProvider
        .getOne('user', { id: data.user_id })
        .then((res) => {
          const userData = res.data || res;
          setResult(
            generateResults(
              data,
              data.height,
              data.weight,
              isMaleGender(userData?.gender)
            )
          );
          setUser(userData);
        })
        .catch((err) => console.warn('Error fetching user for results:', err));
    } else {
      setResult(generateResults(data, data.height, data.weight, true));
    }

    if (data.referenced_somatotype_id) {
      dataProvider
        .getOne('referenced_somatotype', {
          id: data.referenced_somatotype_id,
        })
        .then((r) => {
          setReferencedSomatotype(r.data || r);
        })
        .catch((err) => console.warn('Error fetching somatotype for results:', err));
    } else {
      setReferencedSomatotype({ x: 0, y: 0 });
    }
  }, [data, dataProvider]);

  if (isLoading || !data) {
    return (
      <Box sx={{ p: 4, textAlign: 'center' }}>
        <Typography variant="h6" sx={{ fontFamily: "'EB Garamond', serif", color: '#1b3b2b' }}>
          {translate('results.loading', {
            _: 'Cargando informe biométrico y morfológico...',
          })}
        </Typography>
      </Box>
    );
  }

  const isNutritionist = permissions?.role === 'nutritionist';
  const isUnauthorized =
    isNutritionist &&
    (!data.nutritionist_id || Number(data.nutritionist_id) !== Number(permissions?.nutritionistId));

  if (isUnauthorized) {
    return (
      <Box sx={{ p: 4, maxWidth: 600, margin: '40px auto', textAlign: 'center' }}>
        <Paper
          role="alert"
          elevation={0}
          sx={{
            p: 4,
            border: '3px double #ba1a1a',
            borderRadius: '2px',
            backgroundColor: '#fffaf9',
          }}
        >
          <ShieldIcon sx={{ fontSize: 56, color: '#ba1a1a', mb: 1.5 }} />
          <Typography
            variant="h5"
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

  return (
    <Box
      sx={{
        p: { xs: 1, sm: 2, md: 3 },
        width: '100%',
        maxWidth: 1200,
        minWidth: 0,
        boxSizing: 'border-box',
        margin: '0 auto',
        overflowX: 'hidden',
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
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2, mb: 1, minWidth: 0 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0 }}>
            <Box sx={{ bgcolor: 'rgba(3, 37, 23, 0.1)', p: 1, borderRadius: 1, color: '#1b3b2b', display: 'flex', flexShrink: 0 }}>
              <AnalyticsIcon />
            </Box>
            <Box sx={{ minWidth: 0 }}>
              <Typography
                variant="h5"
                sx={{
                  fontFamily: "'EB Garamond', serif",
                  fontWeight: 700,
                  color: '#032517',
                  fontSize: { xs: '19px', sm: '24px' },
                  lineHeight: 1.2,
                  overflowWrap: 'anywhere',
                }}
              >
                {translate('results.title', {
                  _: 'Informe Biométrico & Diagnóstico Morfológico',
                })}
              </Typography>
              <Typography
                variant="caption"
                sx={{
                  fontFamily: "'JetBrains Mono', monospace",
                  color: '#775a00',
                  display: 'block',
                  overflowWrap: 'anywhere',
                }}
              >
                {translate('results.control_caption', {
                  control: data.control || data.id,
                  _: `CONTROL #${data.control || data.id} — EVALUACIÓN ANTROPOMÉTRICA`,
                })}
              </Typography>
            </Box>
          </Box>

          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', minWidth: 0 }}>
            <Button
              component={RouterLink}
              to="/measurement"
              variant="outlined"
              size="small"
              startIcon={<ArrowBackIcon />}
              sx={{
                minHeight: 36,
                borderColor: 'rgba(3, 37, 23, 0.3)',
                color: '#1b3b2b',
                backgroundColor: '#fff',
                fontSize: '12.5px',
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
              startIcon={<StraightenIcon />}
              sx={{
                minHeight: 36,
                borderColor: 'rgba(3, 37, 23, 0.3)',
                color: '#1b3b2b',
                backgroundColor: '#fff',
                fontSize: '12.5px',
                '&:hover': {
                  backgroundColor: 'rgba(27, 59, 43, 0.05)',
                },
              }}
            >
              Ficha ISAK
            </Button>
            {data.user_id && (
              <>
                <Button
                  component={RouterLink}
                  to={`/user/${data.user_id}/show`}
                  variant="outlined"
                  size="small"
                  startIcon={<PersonIcon />}
                  sx={{
                    minHeight: 36,
                    borderColor: '#c29b38',
                    color: '#775a00',
                    backgroundColor: '#fff',
                    fontSize: '12.5px',
                    fontWeight: 600,
                    '&:hover': {
                      backgroundColor: 'rgba(194, 155, 56, 0.08)',
                    },
                  }}
                >
                  Expediente Paciente
                </Button>
                <Button
                  component={RouterLink}
                  to={`/measurement/create?user_id=${data.user_id}`}
                  variant="contained"
                  size="small"
                  startIcon={<PostAddIcon />}
                  sx={{
                    minHeight: 36,
                    backgroundColor: '#1b3b2b',
                    color: '#fed269',
                    fontFamily: "'EB Garamond', Georgia, serif",
                    fontWeight: 700,
                    fontSize: '13px',
                    textTransform: 'none',
                    border: '1px solid #c29b38',
                    '&:hover': {
                      backgroundColor: '#032517',
                      color: '#fff',
                    },
                  }}
                >
                  + Nueva Medición
                </Button>
              </>
            )}
          </Box>
        </Box>

        {user && (
          <Box sx={{ display: 'flex', gap: 1, mt: 1.5, flexWrap: 'wrap', minWidth: 0 }}>
            <Chip
              label={`${translate('results.patient', { _: 'Paciente' })}: ${user.firstname || ''} ${user.lastname || ''}`}
              size="small"
              sx={{
                maxWidth: '100%',
                height: 'auto',
                py: 0.25,
                backgroundColor: '#fff',
                border: '1px solid rgba(3, 37, 23, 0.15)',
                fontWeight: 600,
                '& .MuiChip-label': { whiteSpace: 'normal', overflowWrap: 'anywhere' },
              }}
            />
            {data.height && (
              <Chip
                label={`${translate('results.height', { _: 'Talla' })}: ${data.height} cm`}
                size="small"
                sx={{ backgroundColor: '#fff', border: '1px solid rgba(3, 37, 23, 0.15)' }}
              />
            )}
            {data.weight && (
              <Chip
                label={`${translate('results.weight', { _: 'Peso' })}: ${data.weight} kg`}
                size="small"
                sx={{ backgroundColor: '#fff', border: '1px solid rgba(3, 37, 23, 0.15)' }}
              />
            )}
            {result.imc > 0 && (
              <Chip
                label={`${translate('results.bmi', { _: 'IMC' })}: ${parseFloat(result.imc).toFixed(1)} kg/m²`}
                size="small"
                sx={{ backgroundColor: 'rgba(194, 155, 56, 0.15)', color: '#775a00', fontWeight: 600 }}
              />
            )}
          </Box>
        )}
      </Paper>
      {/* Official Tabulated Data Ledger matching Stitch Heritage Laboratory */}
      <Accordion
        defaultExpanded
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
                  variant="caption"
                  sx={{
                    fontFamily: "'Inter', sans-serif",
                    color: '#424843',
                    textTransform: 'uppercase',
                    letterSpacing: '0.06em',
                    fontSize: '11px',
                    display: 'block',
                    mt: 0.2,
                    overflowWrap: 'anywhere',
                  }}
                >
                  {translate('results.tabulated_subtitle', {
                    _: 'Cálculos de Composición Corporal, Índices y Somatotipo Heath-Carter',
                  })}
                </Typography>
              </Box>
            </Box>

            <Chip
              label={translate('resources.result.tabbed_data', { _: 'Datos Tabulados' })}
              size="small"
              sx={{
                backgroundColor: 'rgba(194, 155, 56, 0.15)',
                color: '#775a00',
                border: '1px solid rgba(194, 155, 56, 0.4)',
                fontFamily: "'JetBrains Mono', monospace",
                fontWeight: 700,
                fontSize: '11px',
                borderRadius: '2px',
              }}
            />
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
            subtitle="PROTOCOLOS ISAK • NORMAS INTERNACIONALES"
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
            ]}
            translate={translate}
          />

          <TabulatedLedgerTable
            title={translate('results.table_fat_models', {
              _: 'Tabla II: Modelos de Grasa & Masas Corporales',
            })}
            subtitle="FAULKNER • YUHASZ • PARIZKOVA"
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
            subtitle="ENDOMORFIA • MESOMORFIA • ECTOMORFIA • COORDENADAS"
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
            ]}
            translate={translate}
          />
        </AccordionDetails>
      </Accordion>
      {isFeatureEnabled('results_analytics') && (
        <>
          <Accordion
            slotProps={{ transition: { unmountOnExit: true } }}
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
                    labels={[
                      translate('resources.result.x_y_actual', { _: 'Resultado Actual' }),
                      translate('resources.result.x_y_referenced', { _: 'Referencia' }),
                    ]}
                    points={[
                      { x: result.resultX, y: result.resultY },
                      {
                        x: referecedSomatotype.x,
                        y: referecedSomatotype.y,
                      },
                    ]}
                    title={translate('resources.result.x_y_compairson', { _: 'Comparación X / Y' })}
                  />
                </Box>
              </Box>
            </AccordionDetails>
          </Accordion>

          <Accordion
            slotProps={{ transition: { unmountOnExit: true } }}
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
              <Box sx={{ width: '100%', maxWidth: 550, minWidth: 0, mx: 'auto' }}>
                <BarChart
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
                  ]}
                  y={[
                    result.yhaszFatPercentage,
                    result.faulknerFatPercentage,
                    result.parizcovaFatPercentage,
                  ]}
                  title={translate('resources.result.fat_percentages', { _: '% de Grasa' })}
                />
              </Box>
            </AccordionDetails>
          </Accordion>

          <Accordion
            slotProps={{ transition: { unmountOnExit: true } }}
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
            slotProps={{ transition: { unmountOnExit: true } }}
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
              {user && <ResultsChart user={user.data || user} />}
            </AccordionDetails>
          </Accordion>
        </>
      )}
    </Box>
  );
});
