import React, { useState } from 'react';
import { useTranslate } from 'react-admin';
import {
  Box,
  Button,
  Collapse,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Divider,
  IconButton,
  LinearProgress,
  Paper,
  Tooltip,
  Typography,
  useMediaQuery,
} from '@mui/material';
import MicIcon from '@mui/icons-material/Mic';
import MicOffIcon from '@mui/icons-material/MicOff';
import PauseIcon from '@mui/icons-material/Pause';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import StopIcon from '@mui/icons-material/Stop';
import UndoIcon from '@mui/icons-material/Undo';
import SendIcon from '@mui/icons-material/Send';
import TuneIcon from '@mui/icons-material/Tune';
import ChecklistIcon from '@mui/icons-material/Checklist';
import VolumeUpIcon from '@mui/icons-material/VolumeUp';
import VolumeOffIcon from '@mui/icons-material/VolumeOff';
import DeleteIcon from '@mui/icons-material/Delete';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import {
  SECTION_META,
  SECTION_ORDER,
  getFieldLabel,
} from './measurementFieldSchema';
import { AudioLevelMeter } from './AudioLevelMeter';
import { useVoiceMeasurementAssistant } from './useVoiceMeasurementAssistant';

const MOTION_EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';

function getStatusLabel(status, downloadProgress, translate) {
  switch (status) {
    case 'checking':
      return translate('voice_assistant.status_checking', {
        _: 'Verificando WebGPU y micrófono...',
      });
    case 'consent':
      return translate('voice_assistant.status_consent', {
        _: 'Confirmar descarga local de Gemma 4 E2B',
      });
    case 'downloading':
      return translate('voice_assistant.status_downloading', {
        progress: downloadProgress,
        _: `Descargando Gemma 4 E2B (${downloadProgress}%)`,
      });
    case 'initializing':
      return translate('voice_assistant.status_initializing', {
        _: 'Inicializando modelo en WebGPU...',
      });
    case 'listening':
      return translate('voice_assistant.status_listening', {
        _: 'Escuchando en modo continuo',
      });
    case 'recording':
      return translate('voice_assistant.status_recording', {
        _: 'Capturando voz...',
      });
    case 'processing':
      return translate('voice_assistant.status_processing', {
        _: 'Interpretando mediciones...',
      });
    case 'speaking':
      return translate('voice_assistant.status_speaking', {
        _: 'Confirmando por voz...',
      });
    case 'paused':
      return translate('voice_assistant.status_paused', {
        _: 'Dictado en pausa',
      });
    case 'error':
      return translate('voice_assistant.status_error', {
        _: 'Error del asistente de voz',
      });
    default:
      return translate('voice_assistant.status_idle', {
        _: 'Listo para dictar',
      });
  }
}

export const VoiceAssistantDock = ({ assistantOverrides }) => {
  const translate = useTranslate();
  const isMobile = useMediaQuery((theme) => theme.breakpoints.down('md'));
  const [expandedPanel, setExpandedPanel] = useState(null); // null | 'progress' | 'settings'
  const [mobileExpanded, setMobileExpanded] = useState(false);
  const [clearCacheConfirmOpen, setClearCacheConfirmOpen] = useState(false);
  const baseId = React.useId();

  const assistant = useVoiceMeasurementAssistant(assistantOverrides);
  const {
    capabilities,
    engine,
    status,
    downloadProgress,
    downloadFile,
    audioLevel,
    lastTranscript,
    recentUpdates,
    pendingDisambiguations,
    errorMessage,
    noticeMessage,
    canUndo,
    progress,
    suggestedNext,
    ttsEnabled,
    setTtsEnabled,
    suggestNextEnabled,
    setSuggestNextEnabled,
    chimeEnabled,
    setChimeEnabled,
    locale,
    startDictation,
    confirmGemmaDownload,
    cancelDownload,
    pauseDictation,
    resumeDictation,
    stopDictation,
    flushCurrentSpeech,
    handleUndo,
    switchEngine,
    useFallbackNow,
    resolvePendingDisambiguation,
    dismissDisambiguations,
    handleClearCache,
    ensureCapabilitiesChecked,
  } = assistant;

  const isSessionActive =
    status === 'listening' ||
    status === 'recording' ||
    status === 'processing' ||
    status === 'speaking' ||
    status === 'paused';

  const isDownloading = status === 'downloading' || status === 'initializing';
  const isListeningLive = status === 'listening' || status === 'recording';
  const hasActiveState =
    isSessionActive ||
    isDownloading ||
    status === 'consent' ||
    Boolean(errorMessage) ||
    pendingDisambiguations.length > 0 ||
    Boolean(expandedPanel);
  const isCompactMobileBar = isMobile && !mobileExpanded && !hasActiveState;

  const engineLabel =
    engine === 'gemma4'
      ? translate('voice_assistant.engine_gemma4', { _: 'Gemma 4 E2B (WebGPU local)' })
      : engine === 'webspeech'
        ? translate('voice_assistant.engine_webspeech', { _: 'Web Speech (Modo ligero)' })
        : translate('voice_assistant.engine_unavailable', {
            _: 'Sin soporte de voz en este navegador',
          });

  const statusText = getStatusLabel(status, downloadProgress, translate);
  const nextLabel = suggestedNext ? getFieldLabel(suggestedNext.key, locale) : null;

  const togglePanel = (panelName) => {
    setExpandedPanel((curr) => {
      const next = curr === panelName ? null : panelName;
      if (next === 'settings' && !capabilities) {
        ensureCapabilitiesChecked?.();
      }
      return next;
    });
  };

  const handleCollapseMobileDock = () => {
    setExpandedPanel(null);
    setMobileExpanded(false);
  };

  React.useEffect(() => {
    if (!expandedPanel && !mobileExpanded) return undefined;
    const onEsc = (e) => {
      if (e.key === 'Escape') {
        setExpandedPanel(null);
        setMobileExpanded(false);
      }
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [expandedPanel, mobileExpanded]);

  return (
    <Box
      component="section"
      aria-label={translate('voice_assistant.title', {
        _: 'Dictado Antropométrico por Voz',
      })}
      data-testid="voice-assistant-dock"
      sx={{
        position: { xs: 'fixed', md: 'sticky' },
        bottom: { xs: 0, md: 'auto' },
        left: { xs: 0, md: 'auto' },
        right: { xs: 0, md: 'auto' },
        top: { xs: 'auto', md: 76 },
        zIndex: { xs: 1050, md: 20 },
        mb: { xs: 0, md: 2.5 },
        width: '100%',
        maxWidth: '100%',
        boxSizing: 'border-box',
      }}
    >
      <Paper
        elevation={0}
        data-compact-mobile={isCompactMobileBar ? 'true' : 'false'}
        sx={{
          backgroundColor: '#faf7f2',
          border: '1px solid rgba(3, 37, 23, 0.22)',
          borderLeft: isListeningLive ? '4px solid #c29b38' : '4px solid #1b3b2b',
          borderTop: { xs: '2px solid #1b3b2b', md: '1px solid rgba(3, 37, 23, 0.22)' },
          borderRadius: { xs: '8px 8px 0 0', md: '2px' },
          px: isCompactMobileBar ? 1.25 : { xs: 1.5, sm: 2.25 },
          pt: isCompactMobileBar ? 0.75 : { xs: 1.15, sm: 1.5 },
          pb: {
            xs: isCompactMobileBar
              ? 'calc(6px + env(safe-area-inset-bottom, 0px))'
              : 'calc(10px + env(safe-area-inset-bottom, 0px))',
            sm: isCompactMobileBar
              ? 'calc(6px + env(safe-area-inset-bottom, 0px))'
              : 1.5,
          },
          boxShadow: {
            xs: '0 -6px 20px rgba(3, 37, 23, 0.14)',
            md: '0 4px 14px rgba(3, 37, 23, 0.08)',
          },
          maxHeight: { xs: 'min(72vh, 72dvh)', md: 'none' },
          overflowY: { xs: 'auto', md: 'visible' },
          overscrollBehavior: 'contain',
          boxSizing: 'border-box',
        }}
      >
        {/* Main Primary Control Row */}
        {isCompactMobileBar ? (
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'nowrap',
              gap: 0.75,
              minWidth: 0,
            }}
          >
            <Typography component="h2" className="sr-only">
              {translate('voice_assistant.title', {
                _: 'Dictado Antropométrico por Voz',
              })}
            </Typography>
            <Typography component="span" className="sr-only" aria-live="polite">
              {statusText}
            </Typography>

            <Button
              type="button"
              variant="contained"
              onClick={startDictation}
              disabled={engine === 'unsupported' || status === 'checking'}
              startIcon={<MicIcon aria-hidden="true" />}
              sx={{
                minHeight: 48,
                px: 1.75,
                backgroundColor: '#1b3b2b',
                color: '#fcf9f4',
                fontFamily: "'Inter', sans-serif",
                fontWeight: 600,
                fontSize: '13.5px',
                whiteSpace: 'nowrap',
                flexShrink: 0,
                transition: `transform 180ms ${MOTION_EASE}, opacity 180ms ${MOTION_EASE}`,
                '&:hover': { backgroundColor: '#032517' },
                '&:active': { transform: 'scale(0.98)' },
                '@media (prefers-reduced-motion: reduce)': {
                  transition: 'none',
                  '&:active': { transform: 'none' },
                },
              }}
            >
              {translate('voice_assistant.start_button', { _: 'Iniciar dictado' })}
            </Button>

            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 0.5,
                minWidth: 0,
                flexShrink: 0,
              }}
            >
              <Typography
                component="span"
                aria-label={translate('voice_assistant.progress_summary', {
                  filled: progress.filled,
                  total: progress.total,
                  _: `${progress.filled} de ${progress.total} campos completados`,
                })}
                sx={{
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: '12.5px',
                  fontWeight: 700,
                  color: '#1b3b2b',
                  px: 0.5,
                  fontVariantNumeric: 'tabular-nums',
                  whiteSpace: 'nowrap',
                }}
              >
                {progress.filled}/{progress.total}
              </Typography>

              <Tooltip title={translate('voice_assistant.progress_button', { _: 'Progreso' })}>
                <IconButton
                  type="button"
                  onClick={() => togglePanel('progress')}
                  aria-expanded={expandedPanel === 'progress'}
                  aria-controls={`${baseId}-progress`}
                  aria-label={translate('voice_assistant.progress_button', { _: 'Progreso' })}
                  sx={{
                    width: 48,
                    height: 48,
                    minWidth: 48,
                    minHeight: 48,
                    color: '#1b3b2b',
                    backgroundColor: 'rgba(27, 59, 43, 0.06)',
                    '&:hover': { backgroundColor: 'rgba(27, 59, 43, 0.14)' },
                  }}
                >
                  <ChecklistIcon aria-hidden="true" fontSize="small" />
                </IconButton>
              </Tooltip>

              <Tooltip title={translate('voice_assistant.settings_button', { _: 'Opciones' })}>
                <IconButton
                  type="button"
                  onClick={() => togglePanel('settings')}
                  aria-expanded={expandedPanel === 'settings'}
                  aria-controls={`${baseId}-settings`}
                  aria-label={translate('voice_assistant.settings_button', { _: 'Opciones' })}
                  sx={{
                    width: 48,
                    height: 48,
                    minWidth: 48,
                    minHeight: 48,
                    color: '#1b3b2b',
                    backgroundColor: 'rgba(27, 59, 43, 0.06)',
                    '&:hover': { backgroundColor: 'rgba(27, 59, 43, 0.14)' },
                  }}
                >
                  <TuneIcon aria-hidden="true" fontSize="small" />
                </IconButton>
              </Tooltip>
            </Box>
          </Box>
        ) : (
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: { xs: 1, sm: 1.5 },
            minWidth: 0,
          }}
        >
          {/* Left: Primary Microphone Trigger + Title & Live Status */}
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              flexWrap: { xs: 'wrap', sm: 'nowrap' },
              gap: { xs: 1, sm: 1.5 },
              minWidth: 0,
              flex: '1 1 220px',
            }}
          >
            {!isSessionActive && !isDownloading && status !== 'consent' ? (
              <Button
                type="button"
                variant="contained"
                onClick={startDictation}
                disabled={engine === 'unsupported' || status === 'checking'}
                startIcon={<MicIcon aria-hidden="true" />}
                sx={{
                  minHeight: 48,
                  px: { xs: 2, sm: 2.5 },
                  backgroundColor: '#1b3b2b',
                  color: '#fcf9f4',
                  fontFamily: "'Inter', sans-serif",
                  fontWeight: 600,
                  fontSize: '14px',
                  flexShrink: 0,
                  transition: `transform 180ms ${MOTION_EASE}, opacity 180ms ${MOTION_EASE}`,
                  '&:hover': { backgroundColor: '#032517' },
                  '&:active': { transform: 'scale(0.98)' },
                  '@media (prefers-reduced-motion: reduce)': {
                    transition: 'none',
                    '&:active': { transform: 'none' },
                  },
                }}
              >
                {translate('voice_assistant.start_button', { _: 'Iniciar dictado' })}
              </Button>
            ) : isSessionActive ? (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexShrink: 0 }}>
                <IconButton
                  type="button"
                  onClick={status === 'paused' ? resumeDictation : () => pauseDictation(false)}
                  aria-label={
                    status === 'paused'
                      ? translate('voice_assistant.resume_button', { _: 'Reanudar' })
                      : translate('voice_assistant.pause_button', { _: 'Pausar' })
                  }
                  sx={{
                    width: 48,
                    height: 48,
                    minWidth: 48,
                    minHeight: 48,
                    borderRadius: '50%',
                    backgroundColor: status === 'paused' ? '#424843' : '#1b3b2b',
                    color: status === 'recording' ? '#fed269' : '#fcf9f4',
                    border:
                      status === 'recording'
                        ? '2px solid #c29b38'
                        : '2px solid rgba(194, 155, 56, 0.5)',
                    '&:hover': { backgroundColor: '#032517' },
                  }}
                >
                  {status === 'paused' ? (
                    <PlayArrowIcon aria-hidden="true" />
                  ) : (
                    <PauseIcon aria-hidden="true" />
                  )}
                </IconButton>

                {engine === 'gemma4' && (status === 'recording' || status === 'listening') && (
                  <Tooltip
                    title={translate('voice_assistant.send_now', { _: 'Procesar ahora' })}
                  >
                    <IconButton
                      type="button"
                      onClick={flushCurrentSpeech}
                      aria-label={translate('voice_assistant.send_now', { _: 'Procesar ahora' })}
                      sx={{
                        width: 48,
                        height: 48,
                        minWidth: 48,
                        minHeight: 48,
                        border: '1px solid rgba(3, 37, 23, 0.25)',
                        backgroundColor: '#ffffff',
                        color: '#1b3b2b',
                      }}
                    >
                      <SendIcon aria-hidden="true" fontSize="small" />
                    </IconButton>
                  </Tooltip>
                )}

                <Tooltip title={translate('voice_assistant.stop_button', { _: 'Detener' })}>
                  <IconButton
                    type="button"
                    onClick={stopDictation}
                    aria-label={translate('voice_assistant.stop_button', { _: 'Detener' })}
                    sx={{
                      width: 48,
                      height: 48,
                      minWidth: 48,
                      minHeight: 48,
                      border: '1px solid rgba(186, 26, 26, 0.3)',
                      backgroundColor: '#ffffff',
                      color: '#ba1a1a',
                    }}
                  >
                    <StopIcon aria-hidden="true" fontSize="small" />
                  </IconButton>
                </Tooltip>
              </Box>
            ) : (
              <Box
                aria-hidden="true"
                sx={{
                  width: 48,
                  height: 48,
                  borderRadius: '50%',
                  backgroundColor: 'rgba(27, 59, 43, 0.1)',
                  color: '#1b3b2b',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                {engine === 'unsupported' ? <MicOffIcon /> : <MicIcon />}
              </Box>
            )}

            <Box sx={{ minWidth: 0, flex: 1 }}>
              <Typography
                component="h2"
                sx={{
                  fontFamily: "'EB Garamond', Georgia, serif",
                  fontWeight: 700,
                  fontSize: { xs: '16px', sm: '19px' },
                  lineHeight: 1.2,
                  color: '#032517',
                  overflowWrap: 'anywhere',
                }}
              >
                {translate('voice_assistant.title', {
                  _: 'Dictado Antropométrico por Voz',
                })}
              </Typography>
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 1,
                  mt: 0.25,
                }}
              >
                <Typography
                  variant="body2"
                  aria-live="polite"
                  sx={{
                    fontFamily: "'Inter', sans-serif",
                    fontSize: '12.5px',
                    fontWeight: isListeningLive ? 600 : 400,
                    color: status === 'error' ? '#ba1a1a' : '#424843',
                  }}
                >
                  {statusText}
                </Typography>
                <Typography
                  component="span"
                  sx={{
                    fontFamily: "'JetBrains Mono', monospace",
                    fontSize: '11.5px',
                    color: '#775a00',
                    fontWeight: 600,
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {engineLabel}
                </Typography>
              </Box>
            </Box>
          </Box>

          {/* Right: Live Audio Level Meter + Quick Actions (Undo, TTS Mute, Progress, Options) */}
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: { xs: 'space-between', sm: 'flex-end' },
              flexWrap: 'wrap',
              width: { xs: '100%', sm: 'auto' },
              gap: 0.75,
              minWidth: 0,
              flexShrink: 0,
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, flexShrink: 0 }}>
              {isSessionActive && (
                <AudioLevelMeter
                  level={audioLevel}
                  active={isListeningLive}
                  width={isMobile ? 52 : 76}
                />
              )}

              <Typography
                component="span"
                aria-label={translate('voice_assistant.progress_summary', {
                  filled: progress.filled,
                  total: progress.total,
                  _: `${progress.filled} de ${progress.total} campos completados`,
                })}
                sx={{
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: '13px',
                  fontWeight: 700,
                  color: '#1b3b2b',
                  px: 0.5,
                  fontVariantNumeric: 'tabular-nums',
                  whiteSpace: 'nowrap',
                }}
              >
                {progress.filled}/{progress.total}
              </Typography>
            </Box>

            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                flexWrap: 'wrap',
                justifyContent: 'flex-end',
                gap: 0.5,
                minWidth: 0,
                maxWidth: '100%',
              }}
            >
              {canUndo && (
                <Button
                  type="button"
                  variant="outlined"
                  size="small"
                  onClick={handleUndo}
                  startIcon={<UndoIcon aria-hidden="true" fontSize="small" />}
                  sx={{
                    minHeight: 48,
                    px: { xs: 1.25, sm: 1.5 },
                    borderColor: 'rgba(3, 37, 23, 0.35)',
                    color: '#1b3b2b',
                    backgroundColor: '#ffffff',
                    fontSize: '13px',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {translate('voice_assistant.undo_button', { _: 'Deshacer' })}
                </Button>
              )}

              <Tooltip
                title={translate('voice_assistant.tts_toggle', {
                  _: 'Confirmación hablada (TTS)',
                })}
              >
                <IconButton
                  type="button"
                  onClick={() => setTtsEnabled((v) => !v)}
                  aria-pressed={ttsEnabled}
                  aria-label={translate('voice_assistant.tts_toggle', {
                    _: 'Confirmación hablada (TTS)',
                  })}
                  sx={{
                    width: 48,
                    height: 48,
                    minWidth: 48,
                    minHeight: 48,
                    color: ttsEnabled ? '#1b3b2b' : '#727973',
                    backgroundColor: ttsEnabled ? 'rgba(27, 59, 43, 0.08)' : 'transparent',
                  }}
                >
                  {ttsEnabled ? (
                    <VolumeUpIcon aria-hidden="true" fontSize="small" />
                  ) : (
                    <VolumeOffIcon aria-hidden="true" fontSize="small" />
                  )}
                </IconButton>
              </Tooltip>

              <Tooltip
                title={translate('voice_assistant.progress_button', { _: 'Progreso' })}
              >
                <IconButton
                  type="button"
                  onClick={() => togglePanel('progress')}
                  aria-expanded={expandedPanel === 'progress'}
                  aria-controls={`${baseId}-progress`}
                  aria-label={translate('voice_assistant.progress_button', { _: 'Progreso' })}
                  sx={{
                    width: 48,
                    height: 48,
                    minWidth: 48,
                    minHeight: 48,
                    color: expandedPanel === 'progress' ? '#fcf9f4' : '#1b3b2b',
                    backgroundColor:
                      expandedPanel === 'progress' ? '#1b3b2b' : 'rgba(27, 59, 43, 0.06)',
                    '&:hover': {
                      backgroundColor:
                        expandedPanel === 'progress' ? '#032517' : 'rgba(27, 59, 43, 0.14)',
                    },
                  }}
                >
                  <ChecklistIcon aria-hidden="true" fontSize="small" />
                </IconButton>
              </Tooltip>

              <Tooltip
                title={translate('voice_assistant.settings_button', { _: 'Opciones' })}
              >
                <IconButton
                  type="button"
                  onClick={() => togglePanel('settings')}
                  aria-expanded={expandedPanel === 'settings'}
                  aria-controls={`${baseId}-settings`}
                  aria-label={translate('voice_assistant.settings_button', { _: 'Opciones' })}
                  sx={{
                    width: 48,
                    height: 48,
                    minWidth: 48,
                    minHeight: 48,
                    color: expandedPanel === 'settings' ? '#fcf9f4' : '#1b3b2b',
                    backgroundColor:
                      expandedPanel === 'settings' ? '#1b3b2b' : 'rgba(27, 59, 43, 0.06)',
                    '&:hover': {
                      backgroundColor:
                        expandedPanel === 'settings' ? '#032517' : 'rgba(27, 59, 43, 0.14)',
                    },
                  }}
                >
                  <TuneIcon aria-hidden="true" fontSize="small" />
                </IconButton>
              </Tooltip>

              {isMobile && (expandedPanel || mobileExpanded) && (
                <Tooltip
                  title={translate('voice_assistant.close_panel', { _: 'Cerrar panel' })}
                >
                  <IconButton
                    type="button"
                    onClick={handleCollapseMobileDock}
                    aria-label={translate('voice_assistant.close_panel', {
                      _: 'Cerrar panel',
                    })}
                    sx={{
                      width: 48,
                      height: 48,
                      minWidth: 48,
                      minHeight: 48,
                      color: '#1b3b2b',
                      border: '1px solid rgba(3, 37, 23, 0.2)',
                      backgroundColor: '#ffffff',
                    }}
                  >
                    <ExpandMoreIcon aria-hidden="true" fontSize="small" />
                  </IconButton>
                </Tooltip>
              )}
            </Box>
          </Box>
        </Box>
        )}

        {/* First-time Gemma 4 E2B Consent Banner */}
        {status === 'consent' && (
          <Box
            sx={{
              mt: 1.5,
              pt: 1.5,
              borderTop: '1px solid rgba(3, 37, 23, 0.14)',
            }}
          >
            <Typography
              sx={{
                fontFamily: "'Inter', sans-serif",
                fontWeight: 600,
                fontSize: '14px',
                color: '#032517',
                mb: 0.5,
              }}
            >
              {translate('voice_assistant.consent_title', {
                _: 'Descargar Gemma 4 E2B para dictado privado local',
              })}
            </Typography>
            <Typography
              variant="body2"
              sx={{ color: '#424843', fontSize: '13px', mb: 1.5, lineHeight: 1.5 }}
            >
              {translate('voice_assistant.consent_desc', {
                _: 'El modelo de audio de Gemma 4 E2B (~1.5 a 2.3 GB) se descarga una sola vez y queda en caché local del navegador. Ningún audio sale de tu equipo.',
              })}
            </Typography>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
              <Button
                type="button"
                variant="contained"
                onClick={confirmGemmaDownload}
                sx={{
                  minHeight: 48,
                  width: { xs: '100%', sm: 'auto' },
                  backgroundColor: '#1b3b2b',
                  color: '#fcf9f4',
                  '&:hover': { backgroundColor: '#032517' },
                }}
              >
                {translate('voice_assistant.consent_confirm', {
                  _: 'Descargar y usar Gemma 4',
                })}
              </Button>
              {capabilities?.hasWebSpeech && (
                <Button
                  type="button"
                  variant="outlined"
                  onClick={useFallbackNow}
                  sx={{
                    minHeight: 48,
                    width: { xs: '100%', sm: 'auto' },
                    borderColor: '#1b3b2b',
                    color: '#1b3b2b',
                    backgroundColor: '#ffffff',
                  }}
                >
                  {translate('voice_assistant.consent_fallback', {
                    _: 'Usar Web Speech ahora',
                  })}
                </Button>
              )}
              <Button
                type="button"
                variant="text"
                onClick={stopDictation}
                sx={{ minHeight: 48, width: { xs: '100%', sm: 'auto' }, color: '#424843' }}
              >
                {translate('voice_assistant.consent_cancel', { _: 'Cancelar' })}
              </Button>
            </Box>
          </Box>
        )}

        {/* Download & Initialization Progress */}
        {isDownloading && (
          <Box
            sx={{
              mt: 1.5,
              pt: 1.5,
              borderTop: '1px solid rgba(3, 37, 23, 0.14)',
            }}
          >
            <LinearProgress
              variant={status === 'initializing' ? 'indeterminate' : 'determinate'}
              value={downloadProgress}
              aria-label={statusText}
              sx={{
                height: 8,
                borderRadius: 1,
                backgroundColor: 'rgba(27, 59, 43, 0.14)',
                '& .MuiLinearProgress-bar': {
                  backgroundColor: '#1b3b2b',
                },
              }}
            />
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 1,
                mt: 1,
              }}
            >
              <Typography
                variant="caption"
                sx={{
                  fontFamily: "'JetBrains Mono', monospace",
                  color: '#424843',
                  fontSize: '12px',
                  overflowWrap: 'anywhere',
                }}
              >
                {downloadFile ? `${downloadFile} (${downloadProgress}%)` : `${downloadProgress}%`}
              </Typography>
              <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', width: { xs: '100%', sm: 'auto' } }}>
                {capabilities?.hasWebSpeech && (
                  <Button
                    type="button"
                    size="small"
                    variant="outlined"
                    onClick={useFallbackNow}
                    sx={{
                      minHeight: 48,
                      width: { xs: '100%', sm: 'auto' },
                      borderColor: '#1b3b2b',
                      color: '#1b3b2b',
                    }}
                  >
                    {translate('voice_assistant.consent_fallback', {
                      _: 'Usar Web Speech ahora',
                    })}
                  </Button>
                )}
                <Button
                  type="button"
                  size="small"
                  variant="text"
                  onClick={cancelDownload}
                  sx={{ minHeight: 48, width: { xs: '100%', sm: 'auto' }, color: '#ba1a1a' }}
                >
                  {translate('voice_assistant.cancel_download', {
                    _: 'Cancelar descarga',
                  })}
                </Button>
              </Box>
            </Box>
          </Box>
        )}

        {/* Error Alert */}
        {errorMessage && (
          <Box
            role="alert"
            aria-live="assertive"
            sx={{
              mt: 1.25,
              px: 1.5,
              py: 1,
              backgroundColor: '#fff5f5',
              border: '1px solid rgba(186, 26, 26, 0.35)',
              borderLeft: '3px solid #ba1a1a',
              borderRadius: '2px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 1,
            }}
          >
            <Typography sx={{ color: '#ba1a1a', fontSize: '13px', fontWeight: 500 }}>
              {errorMessage}
            </Typography>
            {engine === 'gemma4' && capabilities?.hasWebSpeech && (
              <Button
                type="button"
                size="small"
                variant="outlined"
                onClick={useFallbackNow}
                sx={{ minHeight: 48, borderColor: '#1b3b2b', color: '#1b3b2b' }}
              >
                {translate('voice_assistant.consent_fallback', {
                  _: 'Usar Web Speech ahora',
                })}
              </Button>
            )}
          </Box>
        )}

        {/* Persistent screen-reader live region for voice notices & transcripts */}
        <Box className="sr-only" aria-live="polite" aria-atomic="true">
          {noticeMessage || lastTranscript || ''}
        </Box>

        {/* Soft Notice (Fallback or Command Feedback) */}
        {!isCompactMobileBar && noticeMessage && !errorMessage && (
          <Typography
            variant="body2"
            sx={{
              mt: 1,
              color: '#775a00',
              fontSize: '12.5px',
              lineHeight: 1.4,
            }}
          >
            {noticeMessage}
          </Typography>
        )}

        {/* Disambiguation Choices */}
        {pendingDisambiguations.length > 0 && (
          <Box
            role="region"
            aria-label={translate('voice_assistant.disambiguation_prompt', {
              _: 'Selecciona el campo o registro correcto:',
            })}
            sx={{
              mt: 1.25,
              pt: 1.25,
              borderTop: '1px solid rgba(194, 155, 56, 0.45)',
            }}
          >
            {pendingDisambiguations.map((item) => (
              <Box key={item.id} sx={{ mb: 1 }}>
                <Typography
                  sx={{ fontSize: '13px', fontWeight: 600, color: '#032517', mb: 0.75 }}
                >
                  {translate('voice_assistant.disambiguation_prompt', {
                    _: 'Selecciona el campo o registro correcto:',
                  })}{' '}
                  <Box
                    component="span"
                    sx={{ fontFamily: "'JetBrains Mono', monospace", color: '#775a00' }}
                  >
                    {item.term}
                    {item.rawValue !== undefined ? ` = ${item.rawValue}` : ''}
                  </Box>
                </Typography>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                  {item.options.map((opt) => (
                    <Button
                      key={opt.fieldKey || opt.value}
                      type="button"
                      variant="outlined"
                      onClick={() => resolvePendingDisambiguation(item, opt)}
                      sx={{
                        minHeight: 48,
                        width: { xs: '100%', sm: 'auto' },
                        borderColor: '#1b3b2b',
                        color: '#1b3b2b',
                        backgroundColor: '#ffffff',
                        fontWeight: 600,
                      }}
                    >
                      {opt.label}
                      {opt.unit ? ` (${opt.unit})` : ''}
                    </Button>
                  ))}
                  <Button
                    type="button"
                    variant="text"
                    onClick={dismissDisambiguations}
                    sx={{ minHeight: 48, width: { xs: '100%', sm: 'auto' }, color: '#424843' }}
                  >
                    {translate('voice_assistant.consent_cancel', { _: 'Cancelar' })}
                  </Button>
                </Box>
              </Box>
            ))}
          </Box>
        )}

        {/* Live Transcript & Applied Updates Strip */}
        {!isCompactMobileBar && (isSessionActive || lastTranscript || recentUpdates.length > 0) && (
          <Box
            sx={{
              mt: 1.25,
              pt: 1.25,
              borderTop: '1px solid rgba(3, 37, 23, 0.12)',
              display: 'flex',
              flexDirection: 'column',
              gap: 0.75,
            }}
          >
            {lastTranscript ? (
              <Typography
                variant="body2"
                aria-live="polite"
                sx={{ color: '#1c1c19', fontSize: '13px', lineHeight: 1.4, overflowWrap: 'anywhere' }}
              >
                <Box component="strong" sx={{ color: '#424843', fontWeight: 600 }}>
                  {translate('voice_assistant.last_transcript', { _: 'Último dictado' })}:{' '}
                </Box>
                “{lastTranscript}”
              </Typography>
            ) : (
              isSessionActive && (
                <Typography variant="body2" sx={{ color: '#424843', fontSize: '12.5px' }}>
                  {translate('voice_assistant.examples_hint', {
                    _: 'Ejemplos: "peso 72.5, talla 1.78", "tríceps 12.4, bíceps 8.1", "presión arterial 120 sobre 80", "deshacer".',
                  })}
                </Typography>
              )
            )}

            {recentUpdates.length > 0 && (
              <Box
                sx={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  gap: 1.25,
                  minWidth: 0,
                }}
              >
                {recentUpdates.slice(0, 4).map((item, idx) => (
                  <Typography
                    key={`${item.field}-${idx}`}
                    component="span"
                    sx={{
                      fontFamily: "'JetBrains Mono', monospace",
                      fontSize: '12px',
                      color: '#032517',
                      borderLeft: '2px solid #c29b38',
                      pl: 0.85,
                      py: 0.15,
                      maxWidth: '100%',
                      overflowWrap: 'anywhere',
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {item.label}: <strong>{item.displayValue}</strong>
                    {item.unit ? ` ${item.unit}` : ''}
                  </Typography>
                ))}
              </Box>
            )}

            {isSessionActive && suggestNextEnabled && nextLabel && (
              <Typography
                variant="body2"
                sx={{ color: '#424843', fontSize: '12.5px' }}
              >
                {translate('voice_assistant.suggested_next', { _: 'Siguiente sugerido' })}:{' '}
                <Box component="strong" sx={{ color: '#1b3b2b' }}>
                  {nextLabel}
                </Box>
              </Typography>
            )}
          </Box>
        )}

        {/* Collapsible Section Progress Panel */}
        <Collapse in={expandedPanel === 'progress'}>
          <Box
            id={`${baseId}-progress`}
            sx={{
              mt: 1.5,
              pt: 1.5,
              borderTop: '1px solid rgba(3, 37, 23, 0.14)',
            }}
          >
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)' },
                columnGap: 2.5,
                rowGap: 1.5,
              }}
            >
              {SECTION_ORDER.map((secKey) => {
                const sec = progress.sections[secKey];
                const meta = SECTION_META[secKey];
                const pct = sec.total > 0 ? Math.round((sec.filled / sec.total) * 100) : 0;
                return (
                  <Box
                    key={secKey}
                    sx={{
                      pb: 1,
                      borderBottom: '1px solid rgba(3, 37, 23, 0.12)',
                    }}
                  >
                    <Box
                      sx={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'baseline',
                        gap: 1,
                        mb: 0.75,
                      }}
                    >
                      <Typography
                        sx={{
                          fontFamily: "'Inter', sans-serif",
                          fontSize: '12.5px',
                          fontWeight: 600,
                          color: '#032517',
                        }}
                      >
                        {translate(meta.translationKey, { _: meta.fallbackLabel })}
                      </Typography>
                      <Typography
                        sx={{
                          fontFamily: "'JetBrains Mono', monospace",
                          fontSize: '12px',
                          fontWeight: 700,
                          color: sec.filled === sec.total ? '#1b3b2b' : '#775a00',
                          fontVariantNumeric: 'tabular-nums',
                        }}
                      >
                        {sec.filled}/{sec.total}
                      </Typography>
                    </Box>
                    <LinearProgress
                      variant="determinate"
                      value={pct}
                      aria-label={translate(meta.translationKey, { _: meta.fallbackLabel })}
                      sx={{
                        height: 6,
                        borderRadius: 1,
                        backgroundColor: 'rgba(3, 37, 23, 0.1)',
                        '& .MuiLinearProgress-bar': {
                          backgroundColor: sec.filled === sec.total ? '#1b3b2b' : '#c29b38',
                        },
                      }}
                    />
                  </Box>
                );
              })}
            </Box>
            <Typography
              variant="caption"
              sx={{ display: 'block', mt: 1.25, color: '#424843', fontSize: '12px' }}
            >
              {translate('voice_assistant.manual_save_notice', {
                _: 'El asistente solo llena campos. Revisa y guarda manualmente al terminar.',
              })}
            </Typography>
          </Box>
        </Collapse>

        {/* Collapsible Settings Panel */}
        <Collapse in={expandedPanel === 'settings'}>
          <Box
            id={`${baseId}-settings`}
            sx={{
              mt: 1.5,
              pt: 1.5,
              borderTop: '1px solid rgba(3, 37, 23, 0.14)',
              display: 'flex',
              flexDirection: 'column',
              gap: 1.25,
            }}
          >
            {/* Engine Switcher */}
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 1,
              }}
            >
              <Typography sx={{ fontSize: '13px', fontWeight: 600, color: '#032517' }}>
                {translate('voice_assistant.engine_selector_label', {
                  _: 'Motor de reconocimiento',
                })}
              </Typography>
              <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', width: { xs: '100%', sm: 'auto' } }}>
                <Button
                  type="button"
                  size="small"
                  variant={engine === 'gemma4' ? 'contained' : 'outlined'}
                  disabled={!capabilities?.canUseGemma4}
                  onClick={() => switchEngine('gemma4')}
                  sx={{
                    minHeight: 48,
                    width: { xs: '100%', sm: 'auto' },
                    backgroundColor: engine === 'gemma4' ? '#1b3b2b' : '#ffffff',
                    color: engine === 'gemma4' ? '#fcf9f4' : '#1b3b2b',
                    borderColor: '#1b3b2b',
                  }}
                >
                  {translate('voice_assistant.engine_gemma4', {
                    _: 'Gemma 4 E2B (WebGPU local)',
                  })}
                </Button>
                <Button
                  type="button"
                  size="small"
                  variant={engine === 'webspeech' ? 'contained' : 'outlined'}
                  disabled={!capabilities?.hasWebSpeech}
                  onClick={() => switchEngine('webspeech')}
                  sx={{
                    minHeight: 48,
                    width: { xs: '100%', sm: 'auto' },
                    backgroundColor: engine === 'webspeech' ? '#1b3b2b' : '#ffffff',
                    color: engine === 'webspeech' ? '#fcf9f4' : '#1b3b2b',
                    borderColor: '#1b3b2b',
                  }}
                >
                  {translate('voice_assistant.engine_webspeech', {
                    _: 'Web Speech (Modo ligero)',
                  })}
                </Button>
              </Box>
            </Box>

            <Divider sx={{ borderColor: 'rgba(3, 37, 23, 0.1)' }} />

            {/* Tactile Brass Toggles */}
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)' },
                columnGap: 3.5,
                rowGap: 1.25,
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, minWidth: 0 }}>
                <Typography
                  component="label"
                  htmlFor={`${baseId}-tts`}
                  sx={{ fontSize: '13px', color: '#1c1c19', cursor: 'pointer', minWidth: 0, overflowWrap: 'anywhere' }}
                >
                  {translate('voice_assistant.tts_toggle', {
                    _: 'Confirmación hablada (TTS)',
                  })}
                </Typography>
                <input
                  id={`${baseId}-tts`}
                  type="checkbox"
                  role="switch"
                  className="brass-toggle"
                  checked={ttsEnabled}
                  onChange={(e) => setTtsEnabled(e.target.checked)}
                />
              </Box>

              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, minWidth: 0 }}>
                <Typography
                  component="label"
                  htmlFor={`${baseId}-suggest`}
                  sx={{ fontSize: '13px', color: '#1c1c19', cursor: 'pointer', minWidth: 0, overflowWrap: 'anywhere' }}
                >
                  {translate('voice_assistant.suggest_next_toggle', {
                    _: 'Sugerir siguiente campo vacío',
                  })}
                </Typography>
                <input
                  id={`${baseId}-suggest`}
                  type="checkbox"
                  role="switch"
                  className="brass-toggle"
                  checked={suggestNextEnabled}
                  onChange={(e) => setSuggestNextEnabled(e.target.checked)}
                />
              </Box>

              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, minWidth: 0 }}>
                <Typography
                  component="label"
                  htmlFor={`${baseId}-chime`}
                  sx={{ fontSize: '13px', color: '#1c1c19', cursor: 'pointer', minWidth: 0, overflowWrap: 'anywhere' }}
                >
                  {translate('voice_assistant.chime_toggle', {
                    _: 'Tonos cortos de confirmación',
                  })}
                </Typography>
                <input
                  id={`${baseId}-chime`}
                  type="checkbox"
                  role="switch"
                  className="brass-toggle"
                  checked={chimeEnabled}
                  onChange={(e) => setChimeEnabled(e.target.checked)}
                />
              </Box>
            </Box>

            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 1,
                pt: 0.5,
              }}
            >
              <Typography variant="caption" sx={{ color: '#424843', fontSize: '12px' }}>
                {translate('voice_assistant.shortcut_hint', {
                  _: 'Atajo: Alt+M para pausar o reanudar',
                })}{' '}
                ·{' '}
                {translate('voice_assistant.manual_save_notice', {
                  _: 'El asistente solo llena campos. Revisa y guarda manualmente al terminar.',
                })}
              </Typography>
              {capabilities?.canUseGemma4 && (
                <Button
                  type="button"
                  size="small"
                  variant="text"
                  onClick={() => setClearCacheConfirmOpen(true)}
                  startIcon={<DeleteIcon aria-hidden="true" fontSize="small" />}
                  sx={{ minHeight: 48, color: '#ba1a1a', fontSize: '12.5px' }}
                >
                  {translate('voice_assistant.clear_cache', {
                    _: 'Borrar caché de Gemma 4',
                  })}
                </Button>
              )}
            </Box>
          </Box>
        </Collapse>
      </Paper>

      <Dialog
        open={clearCacheConfirmOpen}
        onClose={() => setClearCacheConfirmOpen(false)}
        role="alertdialog"
        aria-labelledby={`${baseId}-clear-cache-title`}
        aria-describedby={`${baseId}-clear-cache-desc`}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle
          id={`${baseId}-clear-cache-title`}
          sx={{
            fontFamily: "'EB Garamond', Georgia, serif",
            fontWeight: 700,
            color: '#032517',
          }}
        >
          {translate('voice_assistant.clear_cache_confirm_title', {
            _: 'Confirmar borrado de caché de Gemma 4',
          })}
        </DialogTitle>
        <DialogContent>
          <DialogContentText
            id={`${baseId}-clear-cache-desc`}
            sx={{ fontFamily: "'Inter', sans-serif", color: '#424843', fontSize: '14px' }}
          >
            {capabilities?.modelCached
              ? translate('voice_assistant.clear_cache_confirm_desc', {
                  _: 'Se eliminarán los archivos locales del modelo Gemma 4 (~1.5 a 2.3 GB). Si vuelve a usarlo, deberá descargarlo nuevamente.',
                })
              : translate('voice_assistant.clear_cache_empty_confirm_desc', {
                  _: 'No se detecta caché local activa de Gemma 4 en este navegador. ¿Desea ejecutar la limpieza de todos modos?',
                })}
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button
            type="button"
            variant="outlined"
            onClick={() => setClearCacheConfirmOpen(false)}
            sx={{ minHeight: 42, color: '#032517', borderColor: 'rgba(3, 37, 23, 0.3)' }}
          >
            {translate('voice_assistant.consent_cancel', { _: 'Cancelar' })}
          </Button>
          <Button
            type="button"
            variant="contained"
            color="error"
            onClick={async () => {
              setClearCacheConfirmOpen(false);
              await handleClearCache();
            }}
            sx={{ minHeight: 42 }}
          >
            {translate('voice_assistant.clear_cache_confirm_action', {
              _: 'Sí, borrar caché',
            })}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};
