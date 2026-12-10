import React, { useState } from 'react';
import { Menu, useTranslate, usePermissions } from 'react-admin';
import { Box, MenuItem, ListItemIcon, ListItemText, Typography, Divider } from '@mui/material';
import TuneIcon from '@mui/icons-material/Tune';
import AccountCircleIcon from '@mui/icons-material/AccountCircle';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';

import { useFeaturePreferences } from '../../config/features';
import { FeatureSettingsModal } from '../Settings/FeatureSettingsModal';
import { NutritionistProfileModal } from '../Profile/NutritionistProfileModal';
import { AtelierTour } from '../Tour/AtelierTour';

export const NutritionAppMenu = (props) => {
  const { isFeatureEnabled } = useFeaturePreferences();
  const { permissions } = usePermissions();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);
  const translate = useTranslate();

  const isAdmin = !permissions || permissions?.role === 'admin';

  const hasAnyResource =
    isFeatureEnabled('user') ||
    isFeatureEnabled('measurement') ||
    (isFeatureEnabled('nutritionist') && isAdmin) ||
    isFeatureEnabled('referenced_somatotype');

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        width: '100%',
        maxWidth: '100%',
        minWidth: 0,
        boxSizing: 'border-box',
        overflowX: 'hidden',
        overscrollBehavior: 'contain',
      }}
    >
      <Menu
        {...props}
        sx={{
          width: '100%',
          maxWidth: '100%',
          minWidth: 0,
          boxSizing: 'border-box',
          '& .MuiMenuItem-root': {
            width: '100%',
            maxWidth: '100%',
            minWidth: 0,
            boxSizing: 'border-box',
            whiteSpace: 'normal',
            px: 1.5,
            minHeight: 40,
            '&:focus-visible': {
              outline: '2px solid #1b3b2b',
              outlineOffset: -2,
            },
          },
          '& .MuiListItemIcon-root': {
            minWidth: 32,
          },
        }}
      >
        {isFeatureEnabled('user') && <Menu.ResourceItem name="user" />}
        {isFeatureEnabled('measurement') && <Menu.ResourceItem name="measurement" />}
        {isFeatureEnabled('nutritionist') && isAdmin && (
          <Menu.ResourceItem name="nutritionist" />
        )}
        {isFeatureEnabled('referenced_somatotype') && (
          <Menu.ResourceItem name="referenced_somatotype" />
        )}

        {!hasAnyResource && (
          <Box sx={{ p: 2, textAlign: 'center' }}>
            <Typography
              variant="caption"
              sx={{ color: '#727973', fontFamily: "'Inter', sans-serif" }}
            >
              {translate('app.no_active_modules', {
                _: 'Módulos principales desactivados.',
              })}
            </Typography>
          </Box>
        )}

        <Divider sx={{ my: 1, borderColor: 'rgba(3, 37, 23, 0.15)' }} />

        <MenuItem
          onClick={() => setTourOpen(true)}
          sx={{
            py: 1.1,
            px: 1.5,
            width: '100%',
            maxWidth: '100%',
            minWidth: 0,
            boxSizing: 'border-box',
            whiteSpace: 'normal',
            color: '#1b3b2b',
            display: { xs: 'flex', sm: 'none' },
            '&:hover': {
              backgroundColor: 'rgba(27, 59, 43, 0.08)',
            },
          }}
        >
          <ListItemIcon sx={{ color: '#c29b38', minWidth: 32, flexShrink: 0 }}>
            <AutoAwesomeIcon aria-hidden="true" fontSize="small" />
          </ListItemIcon>
          <ListItemText
            primary={translate('tour.button_title', { _: 'Tutorial' })}
            sx={{ minWidth: 0, my: 0 }}
            slotProps={{
              primary: {
                fontFamily: "'Inter', sans-serif",
                fontSize: '13px',
                fontWeight: 600,
                color: '#032517',
                sx: { whiteSpace: 'normal', lineHeight: 1.3 },
              },
            }}
          />
        </MenuItem>

        <MenuItem
          onClick={() => setProfileOpen(true)}
          sx={{
            py: 1.1,
            px: 1.5,
            width: '100%',
            maxWidth: '100%',
            minWidth: 0,
            boxSizing: 'border-box',
            whiteSpace: 'normal',
            color: '#1b3b2b',
            display: { xs: 'flex', md: 'none' },
            '&:hover': {
              backgroundColor: 'rgba(27, 59, 43, 0.08)',
            },
          }}
        >
          <ListItemIcon sx={{ color: '#1b3b2b', minWidth: 32, flexShrink: 0 }}>
            <AccountCircleIcon aria-hidden="true" fontSize="small" />
          </ListItemIcon>
          <ListItemText
            primary={translate('profile.title', { _: 'Mi Perfil Profesional' })}
            sx={{ minWidth: 0, my: 0 }}
            slotProps={{
              primary: {
                fontFamily: "'Inter', sans-serif",
                fontSize: '13px',
                fontWeight: 600,
                color: '#032517',
                sx: { whiteSpace: 'normal', lineHeight: 1.3 },
              },
            }}
          />
        </MenuItem>

        <MenuItem
          onClick={() => setSettingsOpen(true)}
          sx={{
            py: 1.1,
            px: 1.5,
            width: '100%',
            maxWidth: '100%',
            minWidth: 0,
            boxSizing: 'border-box',
            whiteSpace: 'normal',
            color: '#1b3b2b',
            '&:hover': {
              backgroundColor: 'rgba(27, 59, 43, 0.08)',
            },
          }}
        >
          <ListItemIcon sx={{ color: '#c29b38', minWidth: 32, flexShrink: 0 }}>
            <TuneIcon aria-hidden="true" fontSize="small" />
          </ListItemIcon>
          <ListItemText
            primary={translate('app.configure_modules', { _: 'Configuración de Módulos' })}
            sx={{ minWidth: 0, my: 0 }}
            slotProps={{
              primary: {
                fontFamily: "'Inter', sans-serif",
                fontSize: '13px',
                fontWeight: 600,
                color: '#032517',
                sx: { whiteSpace: 'normal', lineHeight: 1.3 },
              },
            }}
          />
        </MenuItem>
      </Menu>

      <FeatureSettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
      />

      <NutritionistProfileModal
        open={profileOpen}
        onClose={() => setProfileOpen(false)}
      />

      <AtelierTour
        open={tourOpen}
        isAutomatic={false}
        onClose={() => setTourOpen(false)}
      />
    </Box>
  );
};
