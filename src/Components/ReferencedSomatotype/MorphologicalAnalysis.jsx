import React from 'react';
import { Typography, Grid, Box, Paper } from '@mui/material';
import FitScreenIcon from '@mui/icons-material/FitScreen';
import AssignmentIcon from '@mui/icons-material/Assignment';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import { useTranslate } from 'react-admin';
import { resolveSomatotypeNumber } from './SomatocartaSVG';

const PROFILE_DEFAULTS = {
  central: {
    name: 'Central / Balanceado',
    desc: 'Equilibrio armónico entre adiposidad relativa, masa musculoesquelética y linealidad corporal sin predominancia extrema de ningún componente.',
    aptitude: 'Versatilidad morfológica apta para demandas físicas mixtas, esfuerzos aeróbicos-anaeróbicos y adaptación técnica multidisciplinar.',
    rec_1: 'Mantener periodización equilibrada entre fuerza funcional y capacidad cardiorrespiratoria.',
    rec_2: 'Ajustar ingesta energética isocalórica acorde al volumen semanal de entrenamiento.',
    rec_3: 'Monitorear pliegues cutáneos y perímetros para preservar estabilidad composicional.',
  },
  endomorph: {
    name: 'Endomorfo Predominante',
    desc: 'Predominio de adiposidad relativa y mayor reserva energética subcutánea frente al desarrollo musculoesquelético y la linealidad.',
    aptitude: 'Perfil con elevada reserva energética y estabilidad estática; requiere gestión de masa no propulsiva en disciplinas con desplazamiento.',
    rec_1: 'Priorizar gasto energético aeróbico sostenido combinado con trabajo de fuerza estructural.',
    rec_2: 'Pautar déficit calórico moderado con aporte proteico suficiente (1.6–2.0 g/kg) para preservar masa magra.',
    rec_3: 'Controlar sumatoria de pliegues cutáneos ISAK en cada microciclo.',
  },
  mesomorph: {
    name: 'Mesomorfo Predominante',
    desc: 'Predominio de robustez musculoesquelética y masa activa sobre la adiposidad relativa y la linealidad segmentaria.',
    aptitude: 'Alta capacidad de generación de fuerza, potencia mecánica, aceleración y tolerancia a cargas intensas de entrenamiento.',
    rec_1: 'Orientar el entrenamiento hacia potencia específica, fuerza máxima y transferencia neuromotora.',
    rec_2: 'Asegurar disponibilidad glucogénica pre y post-sesión junto a síntesis proteica óptima.',
    rec_3: 'Optimizar la relación potencia/masa corporal evitando hipertrofia no funcional.',
  },
  ectomorph: {
    name: 'Ectomorfo Predominante',
    desc: 'Predominio de linealidad relativa, segmentos largos, bajo peso para la estatura y reducida adiposidad subcutánea.',
    aptitude: 'Excelente economía de desplazamiento, termorregulación eficiente y ventaja biomecánica en resistencia y relación peso-potencia.',
    rec_1: 'Incorporar entrenamiento de fuerza-resistencia y estabilidad articular para prevención de lesiones.',
    rec_2: 'Garantizar superávit o suficiencia energética con alta densidad de carbohidratos en cargas prolongadas.',
    rec_3: 'Vigilar masa muscular apendicular y recuperación metabólica entre sesiones.',
  },
  meso_endo: {
    name: 'Meso-Endomórfico',
    desc: 'Co-dominancia de desarrollo musculoesquelético elevado acompañado de un componente endomórfico importante y baja linealidad.',
    aptitude: 'Notable masa corporal total, tracción, estabilidad de contacto y potencia absoluta en acciones de fuerza y empuje.',
    rec_1: 'Combinar fuerza hipertrófica/potencia con acondicionamiento metabólico interválico.',
    rec_2: 'Periodizar carbohidratos según intensidad del día controlando el exceso lipídico.',
    rec_3: 'Optimizar porcentaje adiposo sin comprometer la masa muscular contráctil.',
  },
  meso_ecto: {
    name: 'Meso-Ectomórfico',
    desc: 'Co-dominancia de desarrollo muscular definido y linealidad corporal elevada con muy bajo componente adiposo.',
    aptitude: 'Óptima relación fuerza-peso, agilidad, velocidad de desplazamiento y eficiencia mecánica en esfuerzos repetidos.',
    rec_1: 'Enfatizar potencia reactiva, pliometría y mantenimiento de masa magra funcional.',
    rec_2: 'Sostener ingesta calórica y proteica elevada para evitar catabolismo muscular.',
    rec_3: 'Controlar hidratación y reposición de glucógeno en bloques competitivos.',
  },
  endo_ecto: {
    name: 'Endo-Ectomórfico',
    desc: 'Co-dominancia de linealidad estructural y adiposidad relativa moderada-alta con reducido desarrollo musculoesquelético.',
    aptitude: 'Estructura corporal lineal con margen prioritario de recomposición miofibrilar para elevar estabilidad y rendimiento.',
    rec_1: 'Priorizar hipertrofia miofibrilar progresiva y fortalecimiento del núcleo corporal.',
    rec_2: 'Implementar recomposición nutricional hiperproteica con calidad de micronutrientes.',
    rec_3: 'Evaluar progresión de perímetros corregidos frente a pliegues cutáneos.',
  },
};

export const classifySomatotypeProfile = (endomorph, mesomorph, ectomorph) => {
  const endo = resolveSomatotypeNumber(endomorph, 0);
  const meso = resolveSomatotypeNumber(mesomorph, 0);
  const ecto = resolveSomatotypeNumber(ectomorph, 0);

  if (
    Math.abs(endo - meso) <= 1.0 &&
    Math.abs(meso - ecto) <= 1.0 &&
    Math.abs(endo - ecto) <= 1.0 &&
    endo <= 4.5 &&
    meso <= 4.5 &&
    ecto <= 4.5
  ) {
    return 'central';
  }

  if (Math.abs(meso - endo) <= 0.5 && meso - ecto > 0.5 && endo - ecto > 0.5) {
    return 'meso_endo';
  }
  if (Math.abs(meso - ecto) <= 0.5 && meso - endo > 0.5 && ecto - endo > 0.5) {
    return 'meso_ecto';
  }
  if (Math.abs(endo - ecto) <= 0.5 && endo - meso > 0.5 && ecto - meso > 0.5) {
    return 'endo_ecto';
  }

  if (meso >= endo && meso >= ecto) return 'mesomorph';
  if (endo >= meso && endo >= ecto) return 'endomorph';
  return 'ectomorph';
};

export const MorphologicalAnalysis = ({
  sport = '',
  endomorph = 0,
  mesomorph = 0,
  ectomorph = 0,
}) => {
  const translate = useTranslate();
  const endo = resolveSomatotypeNumber(endomorph, 0);
  const meso = resolveSomatotypeNumber(mesomorph, 0);
  const ecto = resolveSomatotypeNumber(ectomorph, 0);

  const profileKey = classifySomatotypeProfile(endo, meso, ecto);
  const defaults = PROFILE_DEFAULTS[profileKey] || PROFILE_DEFAULTS.central;

  const profileName = translate(`somatotype.profiles.${profileKey}.name`, {
    _: defaults.name,
  });
  const profileDesc = translate(`somatotype.profiles.${profileKey}.desc`, {
    _: defaults.desc,
  });
  const aptitudeDesc = translate(`somatotype.profiles.${profileKey}.aptitude`, {
    _: defaults.aptitude,
  });
  const rec1 = translate(`somatotype.profiles.${profileKey}.rec_1`, {
    _: defaults.rec_1,
  });
  const rec2 = translate(`somatotype.profiles.${profileKey}.rec_2`, {
    _: defaults.rec_2,
  });
  const rec3 = translate(`somatotype.profiles.${profileKey}.rec_3`, {
    _: defaults.rec_3,
  });

  const cleanSport = typeof sport === 'string' ? sport.trim() : '';

  return (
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
      <Typography
        variant="h6"
        sx={{
          fontFamily: "'EB Garamond', Georgia, serif",
          fontWeight: 700,
          fontSize: '1.35rem',
          mb: 1.75,
          color: '#032517',
        }}
      >
        {translate('somatotype.morphological_analysis', { _: 'Análisis Morfológico' })}
      </Typography>

      <Grid container spacing={{ xs: 2, sm: 2.5 }}>
        {/* Card 1: Perfil Dominante */}
        <Grid size={{ xs: 12, md: 4 }} sx={{ minWidth: 0 }}>
          <Paper
            elevation={0}
            sx={{
              p: { xs: 2, sm: 2.5 },
              borderRadius: '4px',
              border: '1px solid rgba(3, 37, 23, 0.16)',
              borderTop: '3px solid #1b3b2b',
              backgroundColor: '#ffffff',
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              boxSizing: 'border-box',
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1.5 }}>
              <Box
                aria-hidden="true"
                sx={{
                  width: 38,
                  height: 38,
                  flexShrink: 0,
                  borderRadius: '3px',
                  bgcolor: 'rgba(27, 59, 43, 0.1)',
                  color: '#1b3b2b',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <FitScreenIcon fontSize="small" />
              </Box>
              <Typography
                variant="subtitle1"
                sx={{
                  fontFamily: "'EB Garamond', Georgia, serif",
                  fontWeight: 700,
                  fontSize: '1.15rem',
                  color: '#032517',
                }}
              >
                {translate('somatotype.dominant_profile', { _: 'Perfil Dominante' })}
              </Typography>
            </Box>

            <Typography variant="body2" sx={{ color: '#424843', lineHeight: 1.65 }}>
              <strong style={{ color: '#1b3b2b' }}>{profileName}</strong>{' '}
              <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: '0.8rem', color: '#775a00' }}>
                ({endo.toFixed(1)} – {meso.toFixed(1)} – {ecto.toFixed(1)})
              </span>
              . {profileDesc}
            </Typography>
          </Paper>
        </Grid>

        {/* Card 2: Aptitud Funcional / Disciplina */}
        <Grid size={{ xs: 12, md: 4 }} sx={{ minWidth: 0 }}>
          <Paper
            elevation={0}
            sx={{
              p: { xs: 2, sm: 2.5 },
              borderRadius: '4px',
              border: '1px solid rgba(3, 37, 23, 0.16)',
              borderTop: '3px solid #c29b38',
              backgroundColor: '#ffffff',
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              boxSizing: 'border-box',
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1.5 }}>
              <Box
                aria-hidden="true"
                sx={{
                  width: 38,
                  height: 38,
                  flexShrink: 0,
                  borderRadius: '3px',
                  bgcolor: 'rgba(194, 155, 56, 0.18)',
                  color: '#775a00',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <EmojiEventsIcon fontSize="small" />
              </Box>
              <Typography
                variant="subtitle1"
                sx={{
                  fontFamily: "'EB Garamond', Georgia, serif",
                  fontWeight: 700,
                  fontSize: '1.15rem',
                  color: '#032517',
                  overflowWrap: 'anywhere',
                }}
              >
                {cleanSport
                  ? `${translate('somatotype.sport_aptitude', { _: 'Aptitud' })}: ${cleanSport}`
                  : translate('somatotype.functional_aptitude', { _: 'Aptitud Funcional' })}
              </Typography>
            </Box>

            <Typography variant="body2" sx={{ color: '#424843', lineHeight: 1.65 }}>
              {aptitudeDesc}
            </Typography>
          </Paper>
        </Grid>

        {/* Card 3: Recomendación */}
        <Grid size={{ xs: 12, md: 4 }} sx={{ minWidth: 0 }}>
          <Paper
            elevation={0}
            sx={{
              p: { xs: 2, sm: 2.5 },
              borderRadius: '4px',
              border: '1px solid rgba(3, 37, 23, 0.16)',
              borderTop: '3px solid #456553',
              backgroundColor: '#ffffff',
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              boxSizing: 'border-box',
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1.5 }}>
              <Box
                aria-hidden="true"
                sx={{
                  width: 38,
                  height: 38,
                  flexShrink: 0,
                  borderRadius: '3px',
                  bgcolor: 'rgba(27, 59, 43, 0.1)',
                  color: '#1b3b2b',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <AssignmentIcon fontSize="small" />
              </Box>
              <Typography
                variant="subtitle1"
                sx={{
                  fontFamily: "'EB Garamond', Georgia, serif",
                  fontWeight: 700,
                  fontSize: '1.15rem',
                  color: '#032517',
                }}
              >
                {translate('somatotype.recommendation', { _: 'Recomendación' })}
              </Typography>
            </Box>

            <Box
              component="ul"
              sx={{
                pl: 2.2,
                m: 0,
                color: '#424843',
                fontSize: '0.875rem',
                lineHeight: 1.6,
              }}
            >
              <li style={{ marginBottom: '6px' }}>{rec1}</li>
              <li style={{ marginBottom: '6px' }}>{rec2}</li>
              <li>{rec3}</li>
            </Box>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
};
