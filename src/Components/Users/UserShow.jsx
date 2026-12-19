import React from 'react';
import {
  TextField,
  useTranslate,
  useLocaleState,
  Show,
  ReferenceField,
  FunctionField,
  useRecordContext,
  usePermissions,
} from 'react-admin';
import {
  Typography,
  Grid,
  Card,
  CardContent,
  Avatar,
  Box,
  Divider,
  Paper,
  Button,
} from '@mui/material';
import PersonIcon from '@mui/icons-material/Person';
import EmailIcon from '@mui/icons-material/Email';
import PhoneIcon from '@mui/icons-material/Phone';
import CakeIcon from '@mui/icons-material/Cake';
import HomeIcon from '@mui/icons-material/Home';
import LocalPharmacyIcon from '@mui/icons-material/LocalPharmacy';
import WcIcon from '@mui/icons-material/Wc';
import StraightenIcon from '@mui/icons-material/Straighten';
import TimelineIcon from '@mui/icons-material/Timeline';
import AnalyticsIcon from '@mui/icons-material/Analytics';
import FolderSharedIcon from '@mui/icons-material/FolderShared';
import ShieldIcon from '@mui/icons-material/Shield';
import PostAddIcon from '@mui/icons-material/PostAdd';
import EditIcon from '@mui/icons-material/Edit';
import TrackChangesIcon from '@mui/icons-material/TrackChanges';
import { Link as RouterLink } from 'react-router-dom';

import { MeasurementList } from '../Measurements/MeasurementList';
import LineChartField from '../LineChartField/LineChartField';
import ResultsFieldChart from '../Results/ResultsFieldChart';
import { useFeaturePreferences } from '../../config/features';
import { formatUserGender } from './UserList';

const ISO_CALENDAR_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export const renderCalendarDate = (rawDate, locale = 'es') => {
  if (!rawDate) return '—';
  const trimmed = String(rawDate).trim();
  const match = ISO_CALENDAR_DATE_RE.exec(trimmed);
  if (match) {
    if (globalThis.Temporal?.PlainDate?.from) {
      try {
        const plain = globalThis.Temporal.PlainDate.from(trimmed);
        return <time dateTime={plain.toString()}>{plain.toLocaleString(locale)}</time>;
      } catch {
        return trimmed;
      }
    }
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const localCalendarDate = new Date(year, month - 1, day);
    if (!Number.isNaN(localCalendarDate.getTime())) {
      const formatted = new Intl.DateTimeFormat(locale, {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).format(localCalendarDate);
      return <time dateTime={trimmed}>{formatted}</time>;
    }
  }
  const parsed = new Date(trimmed);
  if (!Number.isNaN(parsed.getTime())) {
    return (
      <time dateTime={parsed.toISOString()}>
        {new Intl.DateTimeFormat(locale).format(parsed)}
      </time>
    );
  }
  return trimmed;
};

const UserHeaderCard = () => {
  const record = useRecordContext();
  const translate = useTranslate();
  const { isFeatureEnabled } = useFeaturePreferences();

  if (!record) return null;

  const initials = `${record.firstname ? record.firstname[0] : ''}${record.lastname ? record.lastname[0] : ''}`.toUpperCase();
  const genderLabel = formatUserGender(record.gender, translate);
  const dossierSubtitle = translate('user_show.dossier_title', {
    id: record.id,
    _: `Expediente del atleta · ID #${record.id}`,
  }).replace(/\s*—\s*/g, ' · ');

  return (
    <Paper
      sx={{
        p: { xs: 2, sm: 3 },
        mb: 3,
        width: '100%',
        maxWidth: '100%',
        minWidth: 0,
        boxSizing: 'border-box',
        borderRadius: 1,
        backgroundColor: '#f6f3ee',
        border: '1px solid rgba(3, 37, 23, 0.2)',
        borderTop: '4px solid #1b3b2b',
        display: 'flex',
        flexDirection: { xs: 'column', sm: 'row' },
        alignItems: { xs: 'stretch', sm: 'center' },
        gap: { xs: 2, sm: 3 },
        flexWrap: 'wrap',
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 1.75, sm: 2.5 }, flexGrow: 1, minWidth: 0 }}>
        <Avatar
          aria-hidden="true"
          sx={{
            width: { xs: 56, sm: 72 },
            height: { xs: 56, sm: 72 },
            flexShrink: 0,
            bgcolor: '#1b3b2b',
            color: '#fed269',
            border: '2px solid #c29b38',
            fontSize: { xs: '1.35rem', sm: '1.75rem' },
            fontWeight: 700,
            fontFamily: "'EB Garamond', serif",
          }}
        >
          {initials || <PersonIcon fontSize="large" />}
        </Avatar>

        <Box sx={{ flexGrow: 1, minWidth: 0 }}>
          <Typography
            variant="h4"
            sx={{
              fontWeight: 700,
              fontFamily: "'EB Garamond', Georgia, serif",
              fontSize: { xs: '1.5rem', sm: '2.125rem' },
              lineHeight: 1.15,
              color: '#032517',
              overflowWrap: 'anywhere',
            }}
          >
            {record.firstname} {record.lastname}
          </Typography>

          <Typography
            variant="body2"
            sx={{
              fontFamily: "'JetBrains Mono', monospace",
              color: '#775a00',
              fontSize: '12px',
              fontWeight: 600,
              mt: 0.4,
              mb: 1,
              overflowWrap: 'anywhere',
            }}
          >
            {genderLabel !== '—' ? `${genderLabel} · ${dossierSubtitle}` : dossierSubtitle}
          </Typography>

          <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 1, sm: 2.5 }, flexWrap: 'wrap', minWidth: 0 }}>
            {record.email && (
              <Box
                component="span"
                sx={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  fontSize: '13.5px',
                  color: '#424843',
                  minWidth: 0,
                  maxWidth: '100%',
                  overflowWrap: 'anywhere',
                  wordBreak: 'break-word',
                }}
              >
                <EmailIcon aria-hidden="true" fontSize="small" sx={{ color: '#1b3b2b', flexShrink: 0 }} /> {record.email}
              </Box>
            )}
            {record.phone && (
              <Box
                component="span"
                sx={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  fontSize: '13.5px',
                  color: '#424843',
                  minWidth: 0,
                  maxWidth: '100%',
                  overflowWrap: 'anywhere',
                }}
              >
                <PhoneIcon aria-hidden="true" fontSize="small" sx={{ color: '#1b3b2b', flexShrink: 0 }} /> {record.phone}
              </Box>
            )}
          </Box>
        </Box>
      </Box>

      <Box
        sx={{
          ml: { xs: 0, sm: 'auto' },
          width: { xs: '100%', sm: 'auto' },
          display: 'flex',
          flexDirection: { xs: 'column', sm: 'row' },
          gap: 1,
        }}
      >
        {isFeatureEnabled('measurement') && (
          <Button
            variant="contained"
            component={RouterLink}
            to={`/measurement/create?user_id=${record.id}`}
            startIcon={<PostAddIcon aria-hidden="true" />}
            sx={{
              width: { xs: '100%', sm: 'auto' },
              minHeight: { xs: 48, sm: 40 },
              backgroundColor: '#1b3b2b',
              color: '#fed269',
              fontFamily: "'EB Garamond', Georgia, serif",
              fontWeight: 700,
              fontSize: '15.5px',
              border: '1px solid #c29b38',
              px: 2.25,
              py: 0.8,
              boxShadow: '0 2px 6px rgba(27, 59, 43, 0.2)',
              '&:hover': { backgroundColor: '#032517', color: '#fff' },
            }}
          >
            {translate('user_show.new_measurement_btn', { _: 'Nueva Medición' })}
          </Button>
        )}
        <Button
          variant="outlined"
          component={RouterLink}
          to={`/user/${record.id}`}
          startIcon={<EditIcon aria-hidden="true" />}
          sx={{
            width: { xs: '100%', sm: 'auto' },
            minHeight: { xs: 48, sm: 40 },
            borderColor: 'rgba(3, 37, 23, 0.35)',
            color: '#1b3b2b',
            backgroundColor: '#fff',
            fontFamily: "'Inter', sans-serif",
            fontWeight: 600,
            fontSize: '13.5px',
            px: 2,
            '&:hover': { backgroundColor: 'rgba(27, 59, 43, 0.05)', borderColor: '#032517' },
          }}
        >
          {translate('ra.action.edit', { _: 'Editar' })}
        </Button>
      </Box>
    </Paper>
  );
};

const UserShowView = () => {
  const record = useRecordContext();
  const { isFeatureEnabled } = useFeaturePreferences();
  const { permissions } = usePermissions();
  const translate = useTranslate();
  const [locale] = useLocaleState();

  if (!record) {
    return (
      <Box sx={{ p: 4, textAlign: 'center' }}>
        <Typography variant="body1" sx={{ fontStyle: 'italic', color: '#424843' }}>
          {translate('ra.page.loading', { _: 'Cargando expediente...' })}
        </Typography>
      </Box>
    );
  }

  const isNutritionist = permissions?.role === 'nutritionist';
  const isUnauthorized =
    isNutritionist &&
    (!record.nutritionist_id || Number(record.nutritionist_id) !== Number(permissions?.nutritionistId));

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
            to="/user"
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
            {translate('auth.return_to_list', { _: 'Volver a Mis Pacientes' })}
          </Button>
        </Paper>
      </Box>
    );
  }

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
      <UserHeaderCard />

      <Grid container spacing={{ xs: 2, sm: 3 }} sx={{ mb: 3, minWidth: 0 }}>
        {/* Personal Info Card */}
        <Grid size={{ xs: 12, md: 6 }} sx={{ minWidth: 0 }}>
          <Card
            sx={{
              width: '100%',
              maxWidth: '100%',
              minWidth: 0,
              boxSizing: 'border-box',
              borderRadius: 1,
              border: '1px solid rgba(3, 37, 23, 0.15)',
              height: '100%',
              backgroundColor: '#fff',
            }}
          >
            <CardContent sx={{ p: { xs: 2, sm: 2.5 } }}>
              <Typography variant="h6" sx={{ fontFamily: "'EB Garamond', serif", fontWeight: 700, mb: 1.5, color: '#032517', display: 'flex', alignItems: 'center', gap: 1 }}>
                <FolderSharedIcon aria-hidden="true" sx={{ color: '#1b3b2b', flexShrink: 0 }} /> {translate('user_show.personal_data', { _: 'Datos Personales' })}
              </Typography>
              <Divider sx={{ mb: 2, borderColor: 'rgba(3, 37, 23, 0.1)' }} />
              <Grid container spacing={2}>
                <Grid size={{ xs: 6 }} sx={{ minWidth: 0 }}>
                  <Typography variant="caption" sx={{ color: '#424843', fontWeight: 600 }}>
                    {translate('resources.user.fields.firstname')}
                  </Typography>
                  <Box sx={{ mt: 0.5, fontWeight: 500, overflowWrap: 'anywhere' }}>
                    <TextField source="firstname" />
                  </Box>
                </Grid>
                <Grid size={{ xs: 6 }} sx={{ minWidth: 0 }}>
                  <Typography variant="caption" sx={{ color: '#424843', fontWeight: 600 }}>
                    {translate('resources.user.fields.lastname')}
                  </Typography>
                  <Box sx={{ mt: 0.5, fontWeight: 500, overflowWrap: 'anywhere' }}>
                    <TextField source="lastname" />
                  </Box>
                </Grid>
                <Grid size={{ xs: 6 }} sx={{ minWidth: 0 }}>
                  <Typography variant="caption" sx={{ color: '#424843', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    <CakeIcon aria-hidden="true" fontSize="inherit" /> {translate('resources.user.fields.birthday')}
                  </Typography>
                  <Box sx={{ mt: 0.5, fontFamily: "'JetBrains Mono', monospace", fontVariantNumeric: 'tabular-nums' }}>
                    <FunctionField
                      source="birthday"
                      render={(rec) => renderCalendarDate(rec?.birthday, locale || 'es')}
                    />
                  </Box>
                </Grid>
                <Grid size={{ xs: 6 }} sx={{ minWidth: 0 }}>
                  <Typography variant="caption" sx={{ color: '#424843', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    <WcIcon aria-hidden="true" fontSize="inherit" /> {translate('resources.user.fields.gender')}
                  </Typography>
                  <Box sx={{ mt: 0.5 }}>
                    <FunctionField
                      source="gender"
                      render={(rec) => formatUserGender(rec?.gender, translate)}
                    />
                  </Box>
                </Grid>
              </Grid>
            </CardContent>
          </Card>
        </Grid>

        {/* Contact & Professional Info Card */}
        <Grid size={{ xs: 12, md: 6 }} sx={{ minWidth: 0 }}>
          <Card
            sx={{
              width: '100%',
              maxWidth: '100%',
              minWidth: 0,
              boxSizing: 'border-box',
              borderRadius: 1,
              border: '1px solid rgba(3, 37, 23, 0.15)',
              height: '100%',
              backgroundColor: '#fff',
            }}
          >
            <CardContent sx={{ p: { xs: 2, sm: 2.5 } }}>
              <Typography variant="h6" sx={{ fontFamily: "'EB Garamond', serif", fontWeight: 700, mb: 1.5, color: '#032517', display: 'flex', alignItems: 'center', gap: 1 }}>
                <LocalPharmacyIcon aria-hidden="true" sx={{ color: '#c29b38', flexShrink: 0 }} /> {translate('user_show.contact_assignment', { _: 'Contacto & Asignación' })}
              </Typography>
              <Divider sx={{ mb: 2, borderColor: 'rgba(3, 37, 23, 0.1)' }} />
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 6 }} sx={{ minWidth: 0 }}>
                  <Typography variant="caption" sx={{ color: '#424843', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    <EmailIcon aria-hidden="true" fontSize="inherit" /> {translate('resources.user.fields.email')}
                  </Typography>
                  <Box sx={{ mt: 0.5, minWidth: 0, overflowWrap: 'anywhere', wordBreak: 'break-word' }}>
                    <TextField source="email" />
                  </Box>
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }} sx={{ minWidth: 0 }}>
                  <Typography variant="caption" sx={{ color: '#424843', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    <PhoneIcon aria-hidden="true" fontSize="inherit" /> {translate('resources.user.fields.phone')}
                  </Typography>
                  <Box sx={{ mt: 0.5, minWidth: 0, overflowWrap: 'anywhere' }}>
                    <TextField source="phone" />
                  </Box>
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }} sx={{ minWidth: 0 }}>
                  <Typography variant="caption" sx={{ color: '#424843', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    <HomeIcon aria-hidden="true" fontSize="inherit" /> {translate('resources.user.fields.address')}
                  </Typography>
                  <Box sx={{ mt: 0.5, minWidth: 0, overflowWrap: 'anywhere', wordBreak: 'break-word' }}>
                    <TextField source="address" />
                  </Box>
                </Grid>
                {isFeatureEnabled('nutritionist') && (
                  <Grid size={{ xs: 12, sm: 6 }} sx={{ minWidth: 0 }}>
                    <Typography variant="caption" sx={{ color: '#424843', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 0.5 }}>
                      <LocalPharmacyIcon aria-hidden="true" fontSize="inherit" /> {translate('resources.user.fields.nutritionist')}
                    </Typography>
                    <Box
                      sx={{
                        mt: 0.5,
                        minWidth: 0,
                        overflowWrap: 'anywhere',
                        '& a': {
                          display: 'inline-flex',
                          alignItems: 'center',
                          minHeight: { xs: 48, sm: 36 },
                        },
                      }}
                    >
                      <ReferenceField
                        source="nutritionist_id"
                        reference="nutritionist"
                      />
                    </Box>
                  </Grid>
                )}
              </Grid>
            </CardContent>
          </Card>
        </Grid>

        {/* Athletic Profile & Default Clinical Targets Card (BUG-009 / BUG-010 / BUG-011) */}
        <Grid size={{ xs: 12 }} sx={{ minWidth: 0 }}>
          <Card
            sx={{
              width: '100%',
              maxWidth: '100%',
              minWidth: 0,
              boxSizing: 'border-box',
              borderRadius: 1,
              border: '1px solid rgba(3, 37, 23, 0.15)',
              borderTop: '3px solid #c29b38',
              backgroundColor: '#fff',
            }}
          >
            <CardContent sx={{ p: { xs: 2, sm: 2.5 } }}>
              <Typography
                variant="h6"
                sx={{
                  fontFamily: "'EB Garamond', serif",
                  fontWeight: 700,
                  mb: 1.5,
                  color: '#032517',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1,
                }}
              >
                <TrackChangesIcon aria-hidden="true" sx={{ color: '#c29b38', flexShrink: 0 }} />{' '}
                {translate('user_show.athletic_targets_section', {
                  _: 'Perfil Deportivo & Metas Antropométricas',
                })}
              </Typography>
              <Divider sx={{ mb: 2, borderColor: 'rgba(3, 37, 23, 0.1)' }} />
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 6, md: 3 }} sx={{ minWidth: 0 }}>
                  <Typography variant="caption" sx={{ color: '#424843', fontWeight: 600, display: 'block' }}>
                    {translate('resources.user.fields.sport_discipline', {
                      _: 'Disciplina Deportiva',
                    })}
                  </Typography>
                  <Typography
                    variant="body2"
                    data-testid="user-show-sport-discipline"
                    sx={{
                      mt: 0.5,
                      fontWeight: 600,
                      color: '#032517',
                      overflowWrap: 'anywhere',
                    }}
                  >
                    {record.sport_discipline && String(record.sport_discipline).trim()
                      ? record.sport_discipline
                      : '—'}
                  </Typography>
                </Grid>
                <Grid size={{ xs: 12, sm: 6, md: 3 }} sx={{ minWidth: 0 }}>
                  <Typography variant="caption" sx={{ color: '#424843', fontWeight: 600, display: 'block' }}>
                    {translate('resources.user.fields.default_target_fat_pct', {
                      _: '% Grasa Objetivo por Defecto (%)',
                    })}
                  </Typography>
                  <Typography
                    variant="body2"
                    data-testid="user-show-target-fat"
                    sx={{
                      mt: 0.5,
                      fontFamily: "'JetBrains Mono', monospace",
                      fontVariantNumeric: 'tabular-nums',
                      fontWeight: 600,
                      color: '#032517',
                    }}
                  >
                    {record.default_target_fat_pct !== null &&
                    record.default_target_fat_pct !== undefined &&
                    record.default_target_fat_pct !== '' &&
                    Number.isFinite(Number(record.default_target_fat_pct))
                      ? `${Number(record.default_target_fat_pct)} %`
                      : '—'}
                  </Typography>
                </Grid>
                <Grid size={{ xs: 12, sm: 6, md: 3 }} sx={{ minWidth: 0 }}>
                  <Typography variant="caption" sx={{ color: '#424843', fontWeight: 600, display: 'block' }}>
                    {translate('resources.user.fields.default_target_imc', {
                      _: 'IMC Objetivo por Defecto (kg/m²)',
                    })}
                  </Typography>
                  <Typography
                    variant="body2"
                    data-testid="user-show-target-imc"
                    sx={{
                      mt: 0.5,
                      fontFamily: "'JetBrains Mono', monospace",
                      fontVariantNumeric: 'tabular-nums',
                      fontWeight: 600,
                      color: '#032517',
                    }}
                  >
                    {record.default_target_imc !== null &&
                    record.default_target_imc !== undefined &&
                    record.default_target_imc !== '' &&
                    Number.isFinite(Number(record.default_target_imc))
                      ? `${Number(record.default_target_imc)} kg/m²`
                      : '—'}
                  </Typography>
                </Grid>
                <Grid size={{ xs: 12, sm: 6, md: 3 }} sx={{ minWidth: 0 }}>
                  <Typography variant="caption" sx={{ color: '#424843', fontWeight: 600, display: 'block' }}>
                    {translate('resources.user.fields.default_target_weight', {
                      _: 'Peso Objetivo por Defecto (kg)',
                    })}
                  </Typography>
                  <Typography
                    variant="body2"
                    data-testid="user-show-target-weight"
                    sx={{
                      mt: 0.5,
                      fontFamily: "'JetBrains Mono', monospace",
                      fontVariantNumeric: 'tabular-nums',
                      fontWeight: 600,
                      color: '#032517',
                    }}
                  >
                    {record.default_target_weight !== null &&
                    record.default_target_weight !== undefined &&
                    record.default_target_weight !== '' &&
                    Number.isFinite(Number(record.default_target_weight))
                      ? `${Number(record.default_target_weight)} kg`
                      : '—'}
                  </Typography>
                </Grid>
              </Grid>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Measurements Section - flat container to avoid card-in-card nesting with embedded MeasurementList */}
      {isFeatureEnabled('measurement') && (
        <Box
          component="section"
          sx={{
            mb: 3,
            width: '100%',
            maxWidth: '100%',
            minWidth: 0,
            boxSizing: 'border-box',
          }}
        >
          <Box
            sx={{
              display: 'flex',
              flexDirection: { xs: 'column', sm: 'row' },
              justifyContent: 'space-between',
              alignItems: { xs: 'stretch', sm: 'center' },
              mb: 1.5,
              gap: 1.25,
              minWidth: 0,
            }}
          >
            <Typography variant="h6" sx={{ fontFamily: "'EB Garamond', serif", fontWeight: 700, display: 'flex', alignItems: 'center', gap: 1, color: '#032517', minWidth: 0, overflowWrap: 'anywhere' }}>
              <StraightenIcon aria-hidden="true" sx={{ color: '#1b3b2b', flexShrink: 0 }} /> {translate('user_show.evaluation_history', { _: 'Historial de Evaluaciones Antropométricas' })}
            </Typography>
            <Button
              variant="outlined"
              component={RouterLink}
              to={`/measurement/create?user_id=${record.id}`}
              startIcon={<PostAddIcon aria-hidden="true" />}
              size="small"
              sx={{
                width: { xs: '100%', sm: 'auto' },
                minHeight: { xs: 48, sm: 38 },
                borderColor: '#1b3b2b',
                color: '#1b3b2b',
                backgroundColor: '#fff',
                fontFamily: "'Inter', sans-serif",
                fontWeight: 600,
                fontSize: '13.5px',
                textTransform: 'none',
                '&:hover': { backgroundColor: 'rgba(27, 59, 43, 0.05)', borderColor: '#032517' },
              }}
            >
              {translate('user_show.new_measurement_btn', { _: 'Nueva Medición' })}
            </Button>
          </Box>
          <Divider sx={{ mb: 2, borderColor: 'rgba(3, 37, 23, 0.14)' }} />
          <MeasurementList resource="measurement" filter={{ user_id: record.id }} embedded />
        </Box>
      )}

      {/* Analytics & Progress Charts - single-level Paper cards (chart wrappers render flat) */}
      {isFeatureEnabled('results_analytics') && (
        <>
          <Paper
            sx={{
              p: { xs: 1.75, sm: 2.5, md: 3 },
              mb: 3,
              width: '100%',
              maxWidth: '100%',
              minWidth: 0,
              boxSizing: 'border-box',
              overflow: 'hidden',
              borderRadius: 1,
              border: '1px solid rgba(3, 37, 23, 0.15)',
              backgroundColor: '#fff',
            }}
          >
            <Typography variant="h6" sx={{ fontFamily: "'EB Garamond', serif", fontWeight: 700, mb: 1.5, display: 'flex', alignItems: 'center', gap: 1, color: '#032517', overflowWrap: 'anywhere' }}>
              <TimelineIcon aria-hidden="true" sx={{ color: '#1b3b2b', flexShrink: 0 }} /> {translate('user_show.body_comp_progression', { _: 'Progresión de Composición Corporal' })}
            </Typography>
            <Divider sx={{ mb: 2, borderColor: 'rgba(3, 37, 23, 0.1)' }} />
            <LineChartField source="id" label="" />
          </Paper>

          <Paper
            sx={{
              p: { xs: 1.75, sm: 2.5, md: 3 },
              width: '100%',
              maxWidth: '100%',
              minWidth: 0,
              boxSizing: 'border-box',
              overflow: 'hidden',
              borderRadius: 1,
              border: '1px solid rgba(3, 37, 23, 0.15)',
              backgroundColor: '#fff',
            }}
          >
            <Typography variant="h6" sx={{ fontFamily: "'EB Garamond', serif", fontWeight: 700, mb: 1.5, display: 'flex', alignItems: 'center', gap: 1, color: '#032517', overflowWrap: 'anywhere' }}>
              <AnalyticsIcon aria-hidden="true" sx={{ color: '#c29b38', flexShrink: 0 }} /> {translate('user_show.somatotype_chart', { _: 'Gráfico de Somatotipo' })}
            </Typography>
            <Divider sx={{ mb: 2, borderColor: 'rgba(3, 37, 23, 0.1)' }} />
            <ResultsFieldChart source="id" />
          </Paper>
        </>
      )}
    </Box>
  );
};

export const UserShow = (props) => {
  return (
    <Show
      actions={false}
      component="div"
      sx={{
        width: '100%',
        maxWidth: '100%',
        minWidth: 0,
        boxSizing: 'border-box',
        '& .RaShow-main, & .RaShow-card': {
          width: '100%',
          maxWidth: '100%',
          minWidth: 0,
          boxSizing: 'border-box',
        },
      }}
      {...props}
    >
      <UserShowView />
    </Show>
  );
};
