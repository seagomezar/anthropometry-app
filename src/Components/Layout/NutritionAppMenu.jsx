import React, { useState, useContext } from 'react';
import {
  Menu,
  useTranslate,
  usePermissions,
  useGetIdentity,
  useSidebarState,
} from 'react-admin';
import {
  Box,
  MenuItem,
  ListItemIcon,
  ListItemText,
  Typography,
  Divider,
  useMediaQuery,
} from '@mui/material';
import TuneIcon from '@mui/icons-material/Tune';
import AccountCircleIcon from '@mui/icons-material/AccountCircle';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import LocalFloristIcon from '@mui/icons-material/LocalFlorist';

import { useFeaturePreferences } from '../../config/features';
import { FeatureSettingsModal } from '../Settings/FeatureSettingsModal';
import { NutritionistProfileModal } from '../Profile/NutritionistProfileModal';
import { AtelierTour } from '../Tour/AtelierTour';
import { ShellModalsContext } from './ShellModalsContext';

export const NutritionAppMenu = (props) => {
  const { isFeatureEnabled } = useFeaturePreferences();
  const { permissions } = usePermissions();
  const { data: identity } = useGetIdentity();
  const [, setSidebarOpen] = useSidebarState();
  const isMobile = useMediaQuery('(max-width:599.95px)');
  const shellModals = useContext(ShellModalsContext);
  const [localSettingsOpen, setLocalSettingsOpen] = useState(false);
  const [localProfileOpen, setLocalProfileOpen] = useState(false);
  const [localTourOpen, setLocalTourOpen] = useState(false);
  const translate = useTranslate();

  const isAdmin = !permissions || permissions?.role === 'admin';

  const hasAnyResource =
    isFeatureEnabled('user') ||
    isFeatureEnabled('measurement') ||
    (isFeatureEnabled('nutritionist') && isAdmin) ||
    isFeatureEnabled('referenced_somatotype');

  const closeMobileDrawer = () => {
    if (isMobile) {
      setSidebarOpen(false);
    }
  };

  const handleOpenTour = () => {
    closeMobileDrawer();
    if (shellModals) {
      shellModals.openTour();
      return;
    }
    setLocalTourOpen(true);
  };

  const handleOpenProfile = () => {
    closeMobileDrawer();
    if (shellModals) {
      shellModals.openProfile();
      return;
    }
    setLocalProfileOpen(true);
  };

  const handleOpenSettings = () => {
    closeMobileDrawer();
    if (shellModals) {
      shellModals.openSettings();
      return;
    }
    setLocalSettingsOpen(true);
  };

  const roleLabel =
    permissions?.role === 'admin'
      ? translate('auth.role_super_admin', { _: 'Super Administrador' })
      : translate('auth.role_nutritionist', { _: 'Especialista Nutricionista' });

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
        pb: { xs: 'calc(16px + env(safe-area-inset-bottom, 0px))', sm: 1 },
      }}
    >
      {identity?.fullName && (
        <Box
          sx={{
            display: { xs: 'flex', sm: 'none' },
            alignItems: 'center',
            gap: 1.25,
            px: 2,
            py: 1.75,
            backgroundColor: '#1b3b2b',
            color: '#fcf9f4',
            borderBottom: '2px solid #c29b38',
          }}
        >
          <LocalFloristIcon aria-hidden="true" sx={{ color: '#fed269', fontSize: 22, flexShrink: 0 }} />
          <Box sx={{ minWidth: 0 }}>
            <Typography
              variant="subtitle2"
              sx={{
                fontFamily: "'EB Garamond', Georgia, serif",
                fontWeight: 700,
                fontSize: '16px',
                lineHeight: 1.2,
                color: '#fcf9f4',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {identity.fullName}
            </Typography>
            <Typography
              variant="caption"
              sx={{
                display: 'block',
                fontFamily: "'Inter', sans-serif",
                fontSize: '11.5px',
                color: '#fed269',
                lineHeight: 1.3,
              }}
            >
              {roleLabel}
            </Typography>
          </Box>
        </Box>
      )}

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
            px: { xs: 2, sm: 1.5 },
            minHeight: { xs: 48, sm: 40 },
            '&:focus-visible': {
              outline: '2px solid #1b3b2b',
              outlineOffset: -2,
            },
          },
          '& .MuiListItemIcon-root': {
            minWidth: 34,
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
              sx={{ color: '#424843', fontFamily: "'Inter', sans-serif" }}
            >
              {translate('app.no_active_modules', {
                _: 'Módulos principales desactivados.',
              })}
            </Typography>
          </Box>
        )}

        <Divider sx={{ my: 1, borderColor: 'rgba(3, 37, 23, 0.15)' }} />

        <MenuItem
          onClick={handleOpenTour}
          sx={{
            py: { xs: 1.25, sm: 1.1 },
            px: { xs: 2, sm: 1.5 },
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
          <ListItemIcon sx={{ color: '#775a00', minWidth: 34, flexShrink: 0 }}>
            <AutoAwesomeIcon aria-hidden="true" fontSize="small" />
          </ListItemIcon>
          <ListItemText
            primary={translate('tour.button_title', { _: 'Tutorial' })}
            sx={{ minWidth: 0, my: 0 }}
            slotProps={{
              primary: {
                fontFamily: "'Inter', sans-serif",
                fontSize: { xs: '14.5px', sm: '13px' },
                fontWeight: 600,
                color: '#032517',
                sx: { whiteSpace: 'normal', lineHeight: 1.3 },
              },
            }}
          />
        </MenuItem>

        <MenuItem
          onClick={handleOpenProfile}
          sx={{
            py: { xs: 1.25, sm: 1.1 },
            px: { xs: 2, sm: 1.5 },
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
          <ListItemIcon sx={{ color: '#1b3b2b', minWidth: 34, flexShrink: 0 }}>
            <AccountCircleIcon aria-hidden="true" fontSize="small" />
          </ListItemIcon>
          <ListItemText
            primary={translate('profile.title', { _: 'Mi Perfil Profesional' })}
            sx={{ minWidth: 0, my: 0 }}
            slotProps={{
              primary: {
                fontFamily: "'Inter', sans-serif",
                fontSize: { xs: '14.5px', sm: '13px' },
                fontWeight: 600,
                color: '#032517',
                sx: { whiteSpace: 'normal', lineHeight: 1.3 },
              },
            }}
          />
        </MenuItem>

        <MenuItem
          onClick={handleOpenSettings}
          sx={{
            py: { xs: 1.25, sm: 1.1 },
            px: { xs: 2, sm: 1.5 },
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
          <ListItemIcon sx={{ color: '#775a00', minWidth: 34, flexShrink: 0 }}>
            <TuneIcon aria-hidden="true" fontSize="small" />
          </ListItemIcon>
          <ListItemText
            primary={translate('app.configure_modules', { _: 'Configuración de Módulos' })}
            sx={{ minWidth: 0, my: 0 }}
            slotProps={{
              primary: {
                fontFamily: "'Inter', sans-serif",
                fontSize: { xs: '14.5px', sm: '13px' },
                fontWeight: 600,
                color: '#032517',
                sx: { whiteSpace: 'normal', lineHeight: 1.3 },
              },
            }}
          />
        </MenuItem>
      </Menu>

      {!shellModals && (
        <>
          <FeatureSettingsModal
            open={localSettingsOpen}
            onClose={() => setLocalSettingsOpen(false)}
          />

          <NutritionistProfileModal
            open={localProfileOpen}
            onClose={() => setLocalProfileOpen(false)}
          />

          <AtelierTour
            open={localTourOpen}
            isAutomatic={false}
            onClose={() => setLocalTourOpen(false)}
          />
        </>
      )}
    </Box>
  );
};
