import React, { useId, useState, useEffect } from 'react';
import { useTranslate } from 'react-admin';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Box,
  Typography,
  Button,
  IconButton,
  Checkbox,
  FormControlLabel,
  LinearProgress,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import CheckCircleOutlinedIcon from '@mui/icons-material/CheckCircleOutlined';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import FolderSharedIcon from '@mui/icons-material/FolderShared';
import StraightenIcon from '@mui/icons-material/Straighten';
import AnalyticsIcon from '@mui/icons-material/Analytics';
import TuneIcon from '@mui/icons-material/Tune';
import SecurityIcon from '@mui/icons-material/Security';

export const TOUR_STORAGE_KEY = 'atelier_tour_completed';

export const AtelierTour = ({ open, onClose, isAutomatic = false }) => {
  const translate = useTranslate();
  const baseId = useId();
  const titleId = `${baseId}-title`;
  const [currentStep, setCurrentStep] = useState(0);
  const [dontShowAgain, setDontShowAgain] = useState(false);

  useEffect(() => {
    if (open) {
      setCurrentStep(0);
      const isAlreadyCompleted = localStorage.getItem(TOUR_STORAGE_KEY) === 'true';
      setDontShowAgain(isAlreadyCompleted);
    }
  }, [open]);

  const steps = [
    {
      icon: <AutoAwesomeIcon />,
      tag: translate('tour.step1_tag', { _: 'Introducción' }),
      title: translate('tour.step1_title', { _: 'Bienvenido al Atelier de Antropometría' }),
      subtitle: translate('tour.step1_subtitle', {
        _: 'Sistema Profesional de Somatotipificación & Biometría',
      }),
      description: translate('tour.step1_desc', {
        _: 'Este laboratorio digital le permite gestionar expedientes confidenciales de atletas, procesar protocolos estandarizados ISAK y generar somatocartas y analíticas de composición corporal en tiempo real.',
      }),
      highlights: [
        translate('tour.step1_highlight1', {
          _: 'Estandarización ISAK para evaluaciones antropométricas rigurosas',
        }),
        translate('tour.step1_highlight2', {
          _: 'Cálculo automatizado del somatotipo según la ecuación Heath-Carter',
        }),
        translate('tour.step1_highlight3', {
          _: 'Aislamiento estricto de expedientes por especialista clínico',
        }),
      ],
    },
    {
      icon: <FolderSharedIcon />,
      tag: translate('tour.step2_tag', { _: 'Expedientes' }),
      title: translate('tour.step2_title', { _: 'Expedientes de Pacientes & Atletas' }),
      subtitle: translate('tour.step2_subtitle', { _: 'Confidencialidad y Aislamiento Clínico' }),
      description: translate('tour.step2_desc', {
        _: 'Cada especialista cuenta con un catálogo exclusivo de pacientes. Puede buscar, ordenar por columnas y consultar la ficha técnica individual con antecedentes demográficos y de contacto.',
      }),
      highlights: [
        translate('tour.step2_highlight1', {
          _: 'Búsqueda rápida por nombre en el catálogo de pacientes',
        }),
        translate('tour.step2_highlight2', {
          _: 'Ficha técnica con historial longitudinal de controles',
        }),
        translate('tour.step2_highlight3', {
          _: 'Opción de importación masiva de deportistas vía archivo CSV',
        }),
      ],
    },
    {
      icon: <StraightenIcon />,
      tag: translate('tour.step3_tag', { _: 'Mediciones' }),
      title: translate('tour.step3_title', { _: 'Protocolos de Medición ISAK' }),
      subtitle: translate('tour.step3_subtitle', {
        _: 'Registro Riguroso de Medidas Antropométricas',
      }),
      description: translate('tour.step3_desc', {
        _: 'Ingrese mediciones categorizadas: pliegues cutáneos (tríceps, subescapular, bíceps, etc.), perímetros corporales y diámetros óseos, vinculados automáticamente a su respectivo control clínico.',
      }),
      highlights: [
        translate('tour.step3_highlight1', {
          _: 'Formulario dividido en secciones A, B, C, D y E para agilizar la captura',
        }),
        translate('tour.step3_highlight2', {
          _: 'Asignación automática del nutricionista responsable de la evaluación',
        }),
        translate('tour.step3_highlight3', {
          _: 'Histórico evolutivo de mediciones por paciente',
        }),
      ],
    },
    {
      icon: <AnalyticsIcon />,
      tag: translate('tour.step4_tag', { _: 'Somatocarta' }),
      title: translate('tour.step4_title', { _: 'Analítica & Somatocarta' }),
      subtitle: translate('tour.step4_subtitle', {
        _: 'Cálculo Heath-Carter & Perfiles de Élite',
      }),
      description: translate('tour.step4_desc', {
        _: 'El motor biométrico calcula al instante las coordenadas (X, Y) y clasifica el somatotipo (Endomórfico, Mesomórfico, Ectomórfico), comparándolo gráficamente con perfiles canónicos por deporte.',
      }),
      highlights: [
        translate('tour.step4_highlight1', {
          _: 'Gráfico de somatocarta con dispersión polar y dispersión cartesiana Heath-Carter',
        }),
        translate('tour.step4_highlight2', {
          _: 'Modelos de composición corporal (Faulkner, Yuhasz, Parizkova) e índices antropométricos',
        }),
        translate('tour.step4_highlight3', {
          _: 'Fórmula automatizada lista para emitir diagnóstico inmediato',
        }),
      ],
    },
    {
      icon: <TuneIcon />,
      tag: translate('tour.step5_tag', { _: 'Personalización' }),
      title: translate('tour.step5_title', { _: 'Configuración Dinámica de Módulos' }),
      subtitle: translate('tour.step5_subtitle', {
        _: 'Personalice el Atelier a su Flujo Clínico',
      }),
      description: translate('tour.step5_desc', {
        _: 'Active o desactive módulos según sus necesidades (solo pacientes, solo analítica, exportación PDF, somatotipos de referencia) directamente desde el botón "Módulos" o el menú de navegación.',
      }),
      highlights: [
        translate('tour.step5_highlight1', {
          _: 'Presets rápidos: Completo, Clínico Básico, Solo Somatocarta, Mínimo',
        }),
        translate('tour.step5_highlight2', {
          _: 'Persistencia de preferencias en el navegador local',
        }),
        translate('tour.step5_highlight3', {
          _: 'Actualización inmediata del menú sin recargar la página',
        }),
      ],
    },
    {
      icon: <SecurityIcon />,
      tag: translate('tour.step6_tag', { _: 'Seguridad' }),
      title: translate('tour.step6_title', { _: 'Perfil Profesional & Seguridad' }),
      subtitle: translate('tour.step6_subtitle', {
        _: 'Gestión de Consultorio y Credenciales',
      }),
      description: translate('tour.step6_desc', {
        _: 'Actualice su teléfono de consulta, dirección de consultorio y cambie su contraseña con cifrado seguro haciendo clic en su identificador profesional o en el menú de usuario.',
      }),
      highlights: [
        translate('tour.step6_highlight1', {
          _: 'Autogestión de datos de contacto y consultorio',
        }),
        translate('tour.step6_highlight2', {
          _: 'Cifrado de contraseña con salting para máxima confidencialidad',
        }),
        translate('tour.step6_highlight3', {
          _: 'Indicador de fortaleza de contraseña en tiempo real',
        }),
      ],
    },
  ];

  const totalSteps = steps.length;
  const step = steps[currentStep];

  const handleNext = () => {
    if (currentStep < totalSteps - 1) {
      setCurrentStep((prev) => prev + 1);
    } else {
      handleFinish();
    }
  };

  const handlePrevious = () => {
    if (currentStep > 0) {
      setCurrentStep((prev) => prev - 1);
    }
  };

  const handleFinish = () => {
    if (dontShowAgain || isAutomatic) {
      localStorage.setItem(TOUR_STORAGE_KEY, 'true');
    }
    onClose();
  };

  const handleSkip = () => {
    if (dontShowAgain || isAutomatic) {
      localStorage.setItem(TOUR_STORAGE_KEY, 'true');
    }
    onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={handleSkip}
      aria-labelledby={titleId}
      maxWidth="sm"
      fullWidth
      slotProps={{
        paper: {
          sx: {
            m: { xs: 1.5, sm: 3 },
            width: { xs: 'calc(100% - 24px)', sm: '100%' },
            maxHeight: { xs: 'calc(100dvh - 24px)', sm: 'calc(100dvh - 48px)' },
            backgroundColor: '#fcf9f4',
            border: '1px solid rgba(3, 37, 23, 0.25)',
            borderTop: '5px solid #c29b38',
            borderRadius: 2,
            p: { xs: 0.5, sm: 2 },
            boxSizing: 'border-box',
            boxShadow: '0 25px 60px rgba(3, 37, 23, 0.3)',
          },
        },
      }}
    >
      <DialogTitle
        id={`${baseId}-header`}
        component="div"
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 1,
          px: { xs: 2, sm: 3 },
          pt: 1.5,
          pb: 1,
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap', minWidth: 0 }}>
          <Typography
            variant="body2"
            sx={{
              fontFamily: "'Inter', sans-serif",
              color: '#032517',
              fontWeight: 700,
              fontSize: '13px',
            }}
          >
            {step.tag}
          </Typography>
          <Typography
            aria-hidden="true"
            variant="caption"
            sx={{ color: '#775a00', fontWeight: 700 }}
          >
            ·
          </Typography>
          <Typography
            variant="caption"
            sx={{
              fontFamily: "'JetBrains Mono', monospace",
              color: '#424843',
              fontWeight: 600,
              fontSize: '12px',
            }}
          >
            {translate('tour.step_counter', {
              current: currentStep + 1,
              total: totalSteps,
              _: `Paso ${currentStep + 1} de ${totalSteps}`,
            })}
          </Typography>
        </Box>

        <IconButton
          type="button"
          onClick={handleSkip}
          aria-label={translate('tour.skip', { _: 'Saltar Tutorial' })}
          sx={{
            width: { xs: 48, sm: 36 },
            height: { xs: 48, sm: 36 },
            minWidth: { xs: 48, sm: 36 },
            minHeight: { xs: 48, sm: 36 },
            flexShrink: 0,
            color: '#424843',
            '&:hover': { color: '#032517' },
          }}
        >
          <CloseIcon aria-hidden="true" fontSize="small" />
        </IconButton>
      </DialogTitle>

      <Box sx={{ px: { xs: 2, sm: 3 }, mb: 1 }}>
        <LinearProgress
          variant="determinate"
          value={((currentStep + 1) / totalSteps) * 100}
          aria-label={translate('tour.step_counter', {
            current: currentStep + 1,
            total: totalSteps,
            _: `Paso ${currentStep + 1} de ${totalSteps}`,
          })}
          sx={{
            height: 4,
            borderRadius: 2,
            backgroundColor: 'rgba(119, 90, 0, 0.18)',
            '& .MuiLinearProgress-bar': {
              backgroundColor: '#775a00',
            },
          }}
        />
      </Box>

      <DialogContent
        sx={{
          px: { xs: 2, sm: 3 },
          pt: 1.5,
          pb: 1,
          overflowY: 'auto',
          overscrollBehavior: 'contain',
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: { xs: 1.5, sm: 2 }, mb: 2 }}>
          <Box
            aria-hidden="true"
            sx={{
              width: { xs: 44, sm: 56 },
              height: { xs: 44, sm: 56 },
              borderRadius: '50%',
              backgroundColor: 'rgba(3, 37, 23, 0.06)',
              border: '1px solid rgba(119, 90, 0, 0.35)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              '& svg': {
                fontSize: { xs: 24, sm: 32 },
                color: '#775a00',
              },
            }}
          >
            {step.icon}
          </Box>
          <Box sx={{ minWidth: 0 }}>
            <Typography
              id={titleId}
              component="h2"
              variant="h5"
              sx={{
                fontFamily: "'EB Garamond', Georgia, serif",
                fontWeight: 700,
                color: '#032517',
                fontSize: { xs: '20px', sm: '23px' },
                lineHeight: 1.2,
                mb: 0.5,
              }}
            >
              {step.title}
            </Typography>
            <Typography
              variant="subtitle2"
              sx={{
                fontFamily: "'Inter', sans-serif",
                color: '#775a00',
                fontWeight: 600,
                fontSize: '13.5px',
                letterSpacing: '0.01em',
                lineHeight: 1.35,
              }}
            >
              {step.subtitle}
            </Typography>
          </Box>
        </Box>

        <Typography
          variant="body2"
          sx={{
            fontFamily: "'Inter', sans-serif",
            color: '#1c1c19',
            fontSize: '14px',
            lineHeight: 1.6,
            mb: 2,
          }}
        >
          {step.description}
        </Typography>

        <Box
          sx={{
            backgroundColor: '#f6f3ee',
            borderLeft: '3px solid #1b3b2b',
            borderRadius: '0 4px 4px 0',
            px: 2,
            py: 1.5,
          }}
        >
          <Typography
            variant="subtitle2"
            sx={{
              fontFamily: "'Inter', sans-serif",
              fontWeight: 700,
              fontSize: '13px',
              color: '#032517',
              display: 'block',
              mb: 1,
            }}
          >
            {translate('tour.highlights_title', { _: 'Puntos clave' })}
          </Typography>
          <Box
            component="ul"
            role="list"
            sx={{
              display: 'flex',
              flexDirection: 'column',
              gap: 0.85,
              listStyle: 'none',
              m: 0,
              p: 0,
            }}
          >
            {step.highlights.map((highlight, index) => (
              <Box
                key={index}
                component="li"
                sx={{ display: 'flex', alignItems: 'flex-start', gap: 1 }}
              >
                <CheckCircleOutlinedIcon
                  aria-hidden="true"
                  sx={{ fontSize: 16, color: '#1b3b2b', flexShrink: 0, mt: '2px' }}
                />
                <Typography
                  variant="body2"
                  sx={{
                    fontFamily: "'Inter', sans-serif",
                    fontSize: '13.5px',
                    lineHeight: 1.45,
                    color: '#1c1c19',
                  }}
                >
                  {highlight}
                </Typography>
              </Box>
            ))}
          </Box>
        </Box>

        <Box
          sx={{
            display: 'flex',
            justifyContent: 'center',
            flexWrap: 'wrap',
            gap: { xs: 0, sm: 0.5 },
            mt: 1.5,
          }}
        >
          {steps.map((_, index) => (
            <Box
              key={index}
              component="button"
              type="button"
              onClick={() => setCurrentStep(index)}
              aria-label={translate('tour.go_to_step', {
                step: index + 1,
                _: `Ir al paso ${index + 1}`,
              })}
              aria-current={index === currentStep ? 'step' : undefined}
              sx={{
                minWidth: { xs: 48, sm: 32 },
                minHeight: { xs: 48, sm: 32 },
                p: 0,
                border: 'none',
                borderRadius: 1,
                backgroundColor: 'transparent',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                '&:focus-visible': {
                  outline: '2px solid #1b3b2b',
                  outlineOffset: 2,
                },
              }}
            >
              <Box
                component="span"
                aria-hidden="true"
                sx={{
                  width: index === currentStep ? 24 : 8,
                  height: 8,
                  borderRadius: 4,
                  backgroundColor: index === currentStep ? '#775a00' : 'rgba(3, 37, 23, 0.25)',
                  transition: 'background-color 0.2s ease-in-out',
                  '@media (prefers-reduced-motion: no-preference)': {
                    transition: 'width 0.2s ease-in-out, background-color 0.2s ease-in-out',
                  },
                }}
              />
            </Box>
          ))}
        </Box>
      </DialogContent>

      <DialogActions
        sx={{
          px: { xs: 2, sm: 3 },
          pt: 1,
          pb: 2,
          display: 'flex',
          flexDirection: { xs: 'column', sm: 'row' },
          justifyContent: 'space-between',
          alignItems: { xs: 'stretch', sm: 'center' },
          gap: 1.25,
        }}
      >
        <FormControlLabel
          control={
            <Checkbox
              checked={dontShowAgain}
              onChange={(e) => setDontShowAgain(e.target.checked)}
              sx={{
                minWidth: { xs: 48, sm: 36 },
                minHeight: { xs: 48, sm: 36 },
                p: 1,
                color: '#424843',
                '&.Mui-checked': { color: '#032517' },
              }}
            />
          }
          label={
            <Typography
              variant="body2"
              sx={{
                fontFamily: "'Inter', sans-serif",
                color: '#424843',
                fontSize: '12.5px',
              }}
            >
              {translate('tour.dont_show_again', { _: 'No volver a mostrar automáticamente' })}
            </Typography>
          }
          sx={{ mr: 0, ml: -0.75 }}
        />

        <Box
          sx={{
            display: 'flex',
            gap: 1,
            justifyContent: 'flex-end',
            width: { xs: '100%', sm: 'auto' },
            m: '0 !important',
          }}
        >
          {currentStep > 0 && (
            <Button
              type="button"
              variant="outlined"
              size="small"
              onClick={handlePrevious}
              startIcon={<ArrowBackIcon aria-hidden="true" />}
              sx={{
                flex: { xs: '1 1 0%', sm: '0 0 auto' },
                minHeight: { xs: 48, sm: 38 },
                borderColor: 'rgba(3, 37, 23, 0.3)',
                color: '#032517',
                fontFamily: "'Inter', sans-serif",
                fontWeight: 600,
                textTransform: 'none',
                '&:hover': {
                  borderColor: '#032517',
                  backgroundColor: 'rgba(3, 37, 23, 0.05)',
                },
              }}
            >
              {translate('tour.previous', { _: 'Anterior' })}
            </Button>
          )}

          <Button
            type="button"
            variant="contained"
            size="small"
            onClick={handleNext}
            endIcon={currentStep < totalSteps - 1 ? <ArrowForwardIcon aria-hidden="true" /> : null}
            sx={{
              flex: { xs: '1 1 0%', sm: '0 0 auto' },
              minHeight: { xs: 48, sm: 38 },
              backgroundColor: '#032517',
              color: '#fcf9f4',
              fontFamily: "'Inter', sans-serif",
              fontWeight: 700,
              textTransform: 'none',
              px: 2.5,
              '&:hover': {
                backgroundColor: '#1b3b2b',
              },
            }}
          >
            {currentStep < totalSteps - 1
              ? translate('tour.next', { _: 'Siguiente' })
              : translate('tour.finish', { _: 'Comenzar a Trabajar' })}
          </Button>
        </Box>
      </DialogActions>
    </Dialog>
  );
};
