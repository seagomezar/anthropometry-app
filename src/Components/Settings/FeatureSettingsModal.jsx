import React from 'react';
import { useTranslate } from 'react-admin';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
  Typography,
  IconButton,
  Divider,
  useMediaQuery,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import SettingsIcon from '@mui/icons-material/Settings';
import RestartAltIcon from '@mui/icons-material/RestartAlt';
import FolderSharedIcon from '@mui/icons-material/FolderShared';
import StraightenIcon from '@mui/icons-material/Straighten';
import GroupsIcon from '@mui/icons-material/Groups';
import BiotechIcon from '@mui/icons-material/Biotech';
import AnalyticsIcon from '@mui/icons-material/Analytics';
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf';
import MicIcon from '@mui/icons-material/Mic';
import TuneIcon from '@mui/icons-material/Tune';

import { useFeaturePreferences } from '../../config/features';

const ICON_MAP = {
  folder_shared: <FolderSharedIcon />,
  straighten: <StraightenIcon />,
  groups: <GroupsIcon />,
  biotech: <BiotechIcon />,
  analytics: <AnalyticsIcon />,
  picture_as_pdf: <PictureAsPdfIcon />,
  mic: <MicIcon />,
};

export const FeatureSettingsModal = ({ open, onClose }) => {
  const translate = useTranslate();
  const isMobile = useMediaQuery('(max-width:599.95px)');
  const baseId = React.useId();
  const titleId = `${baseId}-title`;
  const {
    isFeatureEnabled,
    toggleFeature,
    applyPreset,
    reset,
    definitions,
    presets,
  } = useFeaturePreferences();

  return (
    <Dialog
      open={open}
      onClose={onClose}
      aria-labelledby={titleId}
      fullScreen={isMobile}
      maxWidth="md"
      fullWidth
      slotProps={{
        paper: {
          sx: {
            m: { xs: 0, sm: 3 },
            width: '100%',
            height: { xs: '100dvh', sm: 'auto' },
            maxHeight: { xs: '100dvh', sm: 'calc(100dvh - 48px)' },
            backgroundColor: '#fcf9f4',
            border: { xs: 'none', sm: '1px solid rgba(3, 37, 23, 0.25)' },
            borderTop: '5px solid #1b3b2b',
            borderRadius: { xs: 0, sm: 2 },
            p: { xs: 0, sm: 2 },
            boxSizing: 'border-box',
            boxShadow: { xs: 'none', sm: '0 20px 50px rgba(3, 37, 23, 0.2)' },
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
          gap: 1.25,
          px: { xs: 2, sm: 3 },
          pt: { xs: 'calc(12px + env(safe-area-inset-top, 0px))', sm: 2 },
          pb: 1.25,
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, minWidth: 0 }}>
          <Box
            aria-hidden="true"
            sx={{
              bgcolor: 'rgba(3, 37, 23, 0.1)',
              p: 0.8,
              borderRadius: 1,
              color: '#1b3b2b',
              display: 'flex',
              flexShrink: 0,
            }}
          >
            <TuneIcon />
          </Box>
          <Typography
            id={titleId}
            component="h2"
            variant="h5"
            sx={{
              fontFamily: "'EB Garamond', Georgia, serif",
              fontWeight: 700,
              fontSize: { xs: '19px', sm: '24px' },
              lineHeight: 1.2,
              color: '#032517',
              overflowWrap: 'anywhere',
            }}
          >
            {translate('features.title', { _: 'Configuración de Módulos & Funcionalidades' })}
          </Typography>
        </Box>
        <IconButton
          type="button"
          onClick={onClose}
          aria-label={translate('ra.action.close', { _: 'Cerrar' })}
          sx={{
            color: '#424843',
            width: { xs: 48, sm: 36 },
            height: { xs: 48, sm: 36 },
            minWidth: { xs: 48, sm: 36 },
            minHeight: { xs: 48, sm: 36 },
            flexShrink: 0,
            '&:hover': { color: '#032517' },
          }}
        >
          <CloseIcon aria-hidden="true" fontSize="small" />
        </IconButton>
      </DialogTitle>

      <DialogContent
        dividers
        sx={{
          px: { xs: 2, sm: 3 },
          py: 2,
          borderColor: 'rgba(3, 37, 23, 0.15)',
          overflowY: 'auto',
          overscrollBehavior: 'contain',
        }}
      >
        <Typography
          variant="body2"
          sx={{
            color: '#424843',
            mb: 2.25,
            fontFamily: "'Inter', sans-serif",
            fontSize: '13.5px',
            lineHeight: 1.5,
          }}
        >
          {translate('features.description', {
            _: 'Habilite o deshabilite módulos para personalizar la interfaz del laboratorio según su flujo de trabajo. Los cambios se aplican instantáneamente en el menú y las vistas.',
          })}
        </Typography>

        {/* Presets Row */}
        <Box sx={{ mb: 2.5 }}>
          <Typography
            component="h3"
            variant="subtitle2"
            sx={{
              fontFamily: "'Inter', sans-serif",
              fontWeight: 700,
              fontSize: '13px',
              letterSpacing: '0.02em',
              color: '#775a00',
              display: 'block',
              mb: 1,
            }}
          >
            {translate('features.presets_title', { _: 'Presets rápidos' })}
          </Typography>
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
            {Object.entries(presets).map(([key, preset]) => (
              <Button
                key={key}
                type="button"
                variant="outlined"
                size="small"
                onClick={() => applyPreset(key)}
                sx={{
                  width: { xs: '100%', sm: 'auto' },
                  justifyContent: { xs: 'flex-start', sm: 'center' },
                  minHeight: { xs: 48, sm: 36 },
                  px: 1.75,
                  borderColor: 'rgba(3, 37, 23, 0.3)',
                  color: '#1b3b2b',
                  backgroundColor: '#f6f3ee',
                  fontFamily: "'Inter', sans-serif",
                  fontSize: { xs: '13.5px', sm: '12.5px' },
                  fontWeight: 600,
                  '&:hover': {
                    backgroundColor: 'rgba(194, 155, 56, 0.15)',
                    borderColor: '#c29b38',
                  },
                }}
              >
                {translate(`features.preset_${key}`, { _: preset.name })}
              </Button>
            ))}
          </Box>
        </Box>

        <Divider sx={{ mb: 2.5, borderColor: 'rgba(3, 37, 23, 0.12)' }} />

        {/* Feature Cards Grid */}
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: {
              xs: '1fr',
              sm: 'repeat(2, 1fr)',
              md: 'repeat(2, 1fr)',
            },
            gap: 2,
          }}
        >
          {definitions.map((def) => {
            const enabled = isFeatureEnabled(def.key);
            const featureTitle = translate(`features.${def.key}_title`, { _: def.name });
            const featureDesc = translate(`features.${def.key}_desc`, { _: def.description });
            const toggleId = `${baseId}-${def.key}`;
            const descId = `${baseId}-${def.key}-desc`;
            return (
              <Box
                key={def.key}
                sx={{
                  backgroundColor: enabled ? '#ffffff' : '#f0ede9',
                  border: '1px solid',
                  borderColor: enabled
                    ? 'rgba(3, 37, 23, 0.2)'
                    : 'rgba(140, 130, 120, 0.3)',
                  borderTop: enabled
                    ? '3px solid #1b3b2b'
                    : '3px solid #8a918b',
                  borderRadius: '4px',
                  p: { xs: 2, sm: 2.5 },
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  '@media (prefers-reduced-motion: no-preference)': {
                    transition: 'background-color 0.2s ease, border-color 0.2s ease',
                  },
                }}
              >
                <Box>
                  <Box
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 1.25,
                      mb: 1,
                    }}
                  >
                    <Box
                      aria-hidden="true"
                      sx={{
                        p: 0.9,
                        borderRadius: '3px',
                        backgroundColor: enabled
                          ? 'rgba(3, 37, 23, 0.08)'
                          : 'rgba(0,0,0,0.05)',
                        color: enabled ? '#1b3b2b' : '#424843',
                        display: 'flex',
                        flexShrink: 0,
                      }}
                    >
                      {ICON_MAP[def.icon] || <SettingsIcon />}
                    </Box>

                    <Typography
                      variant="h6"
                      component="h3"
                      sx={{
                        fontFamily: "'EB Garamond', Georgia, serif",
                        fontWeight: 700,
                        fontSize: '18.5px',
                        lineHeight: 1.2,
                        color: enabled ? '#032517' : '#424843',
                      }}
                    >
                      {featureTitle}
                    </Typography>
                  </Box>

                  <Typography
                    id={descId}
                    variant="body2"
                    sx={{
                      color: '#424843',
                      fontSize: '13.5px',
                      lineHeight: 1.5,
                    }}
                  >
                    {featureDesc}
                  </Typography>
                </Box>

                {/* Tactile Brass Toggle Footer */}
                <Box
                  sx={{
                    mt: 2,
                    pt: 1.25,
                    borderTop: '1px solid rgba(3, 37, 23, 0.1)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 1,
                  }}
                >
                  <Typography
                    component="label"
                    htmlFor={toggleId}
                    variant="body2"
                    sx={{
                      fontFamily: "'Inter', sans-serif",
                      fontWeight: 600,
                      fontSize: '13px',
                      color: enabled ? '#1b3b2b' : '#424843',
                      cursor: 'pointer',
                    }}
                  >
                    {enabled
                      ? translate('features.active', { _: 'Activo' })
                      : translate('features.inactive', { _: 'Inactivo' })}
                  </Typography>
                  <input
                    id={toggleId}
                    type="checkbox"
                    role="switch"
                    className="brass-toggle"
                    checked={enabled}
                    onChange={() => toggleFeature(def.key)}
                    aria-describedby={descId}
                    aria-label={translate('features.toggle_module', {
                      module: featureTitle,
                      _: `Alternar ${featureTitle}`,
                    })}
                  />
                </Box>
              </Box>
            );
          })}
        </Box>
      </DialogContent>

      <DialogActions
        sx={{
          justifyContent: 'space-between',
          flexDirection: { xs: 'column-reverse', sm: 'row' },
          alignItems: { xs: 'stretch', sm: 'center' },
          gap: 1,
          px: { xs: 2, sm: 3 },
          pt: { xs: 1.5, sm: 2 },
          pb: { xs: 'calc(12px + env(safe-area-inset-bottom, 0px))', sm: 2 },
          backgroundColor: '#f6f3ee',
          borderTop: '1px solid rgba(3, 37, 23, 0.15)',
          '& > .MuiButton-root': {
            width: { xs: '100%', sm: 'auto' },
            minHeight: { xs: 48, sm: 40 },
            m: '0 !important',
          },
        }}
      >
        <Button
          type="button"
          onClick={reset}
          color="inherit"
          startIcon={<RestartAltIcon aria-hidden="true" />}
          sx={{
            fontFamily: "'Inter', sans-serif",
            color: '#424843',
            fontSize: '13px',
          }}
        >
          {translate('features.reset', { _: 'Restablecer Valores' })}
        </Button>
        <Button
          type="button"
          onClick={onClose}
          variant="contained"
          sx={{
            backgroundColor: '#1b3b2b',
            color: '#fcf9f4',
            px: 3,
            '&:hover': {
              backgroundColor: '#032517',
            },
          }}
        >
          {translate('features.apply', { _: 'Aceptar' })}
        </Button>
      </DialogActions>
    </Dialog>
  );
};
