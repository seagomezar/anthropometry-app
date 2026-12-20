import React, { useState, useEffect, useContext, useMemo, useCallback, useRef } from 'react';
import {
  Layout,
  AppBar,
  useTranslate,
  useLocaleState,
  useGetIdentity,
  usePermissions,
  useLogout,
} from 'react-admin';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Box, Typography, Button, IconButton, Tooltip, Chip } from '@mui/material';
import LocalFloristIcon from '@mui/icons-material/LocalFlorist';
import TuneIcon from '@mui/icons-material/Tune';
import LanguageIcon from '@mui/icons-material/Language';
import ShieldIcon from '@mui/icons-material/Shield';
import LocalPharmacyIcon from '@mui/icons-material/LocalPharmacy';
import AccountCircleIcon from '@mui/icons-material/AccountCircle';
import ExitToAppIcon from '@mui/icons-material/ExitToApp';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import PersonAddAlt1Icon from '@mui/icons-material/PersonAddAlt1';
import WifiOffIcon from '@mui/icons-material/WifiOff';
import CloudDoneIcon from '@mui/icons-material/CloudDone';

import { NutritionAppMenu } from './NutritionAppMenu';
import { ShellModalsContext } from './ShellModalsContext';
import { FeatureSettingsModal } from '../Settings/FeatureSettingsModal';
import { AtelierTour, TOUR_STORAGE_KEY } from '../Tour/AtelierTour';
import { NutritionistProfileModal } from '../Profile/NutritionistProfileModal';
import {
  ATELIER_SESSION_EVENT,
  AUTH_SYNC_CHANNEL,
  JWT_STORAGE_KEY,
  LOGOUT_BROADCAST_KEY,
  SESSION_STORAGE_KEY,
  clearLocalSessionOnly,
  isDemoSession,
  readVerifiedSession,
} from '../../Providers/authProvider';

const useDemoModeActive = () => {
  const [active, setActive] = useState(() => isDemoSession());

  useEffect(() => {
    const sync = () => setActive(isDemoSession());
    window.addEventListener(ATELIER_SESSION_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(ATELIER_SESSION_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  return active;
};

export const OfflineStatusBanner = () => {
  const translate = useTranslate();
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator === 'undefined' ? true : navigator.onLine !== false
  );
  const [showRestored, setShowRestored] = useState(false);

  useEffect(() => {
    let restoredTimer = null;

    const handleOffline = () => {
      if (restoredTimer) clearTimeout(restoredTimer);
      setShowRestored(false);
      setIsOnline(false);
    };

    const handleOnline = () => {
      setIsOnline(true);
      setShowRestored(true);
      restoredTimer = setTimeout(() => {
        setShowRestored(false);
      }, 4000);
    };

    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);
    return () => {
      if (restoredTimer) clearTimeout(restoredTimer);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
    };
  }, []);

  if (isOnline && !showRestored) {
    return null;
  }

  return (
    <Box
      role={isOnline ? 'status' : 'alert'}
      aria-live={isOnline ? 'polite' : 'assertive'}
      data-testid={isOnline ? 'online-restored-banner' : 'offline-status-banner'}
      sx={{
        width: 'auto',
        mx: { xs: 0.75, sm: 2 },
        boxSizing: 'border-box',
        backgroundColor: isOnline ? '#eef5f0' : '#fff4eb',
        border: isOnline
          ? '1px solid rgba(27, 59, 43, 0.35)'
          : '1px solid rgba(154, 52, 18, 0.45)',
        borderLeft: isOnline ? '4px solid #1b3b2b' : '4px solid #9a3412',
        borderRadius: '2px',
        px: { xs: 1.5, sm: 2.5 },
        py: 1,
        mb: { xs: 1, sm: 1.5 },
        display: 'flex',
        alignItems: 'center',
        gap: 1.25,
      }}
    >
      {isOnline ? (
        <CloudDoneIcon aria-hidden="true" sx={{ color: '#1b3b2b', fontSize: 20, flexShrink: 0 }} />
      ) : (
        <WifiOffIcon aria-hidden="true" sx={{ color: '#9a3412', fontSize: 20, flexShrink: 0 }} />
      )}
      <Typography
        variant="body2"
        sx={{
          fontFamily: "'Inter', sans-serif",
          fontSize: { xs: '12.5px', sm: '13.5px' },
          fontWeight: 600,
          color: isOnline ? '#032517' : '#7c2d12',
          lineHeight: 1.4,
        }}
      >
        {isOnline
          ? translate('offline.restored', {
              _: 'Conexión restablecida. Ya puede guardar sus cambios en el servidor.',
            })
          : translate('offline.banner_title', {
              _: 'Sin conexión a internet. Los cambios no se guardarán en el servidor hasta restablecer la red.',
            })}
      </Typography>
    </Box>
  );
};

export const DemoModeBanner = ({ onConvertToAccount, onExitDemo }) => {
  const translate = useTranslate();
  const fallbackLogout = useLogout();

  const handleConvertToAccount = () => {
    if (onConvertToAccount) {
      onConvertToAccount();
      return;
    }
    fallbackLogout({ openRegister: true }, '/login', false);
  };

  const handleExitDemo = () => {
    if (onExitDemo) {
      onExitDemo();
      return;
    }
    fallbackLogout({ openRegister: false }, '/login', false);
  };

  return (
    <Box
      role="region"
      aria-label={translate('demo_banner.message', {
        _: 'Modo Demo Interactiva • Datos de ejemplo en este navegador',
      })}
      sx={{
        width: 'auto',
        mx: { xs: 0.75, sm: 2 },
        boxSizing: 'border-box',
        backgroundColor: '#f7eed7',
        border: '1px solid rgba(194, 155, 56, 0.45)',
        borderBottom: '2px solid #c29b38',
        borderRadius: '2px',
        px: { xs: 1.25, sm: 2.5 },
        py: { xs: 0.75, sm: 1 },
        mb: { xs: 1, sm: 1.5 },
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: { xs: 0.75, sm: 1 },
      }}
    >
      <Typography
        variant="body2"
        sx={{
          fontFamily: "'Inter', sans-serif",
          fontSize: { xs: '12.5px', sm: '13px' },
          fontWeight: 600,
          color: '#032517',
          lineHeight: 1.35,
        }}
      >
        {translate('demo_banner.message', {
          _: 'Modo Demo Interactiva • Datos de ejemplo en este navegador',
        })}
      </Typography>

      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          flexWrap: 'wrap',
          width: { xs: '100%', sm: 'auto' },
        }}
      >
        <Button
          type="button"
          size="small"
          variant="contained"
          onClick={handleConvertToAccount}
          startIcon={<PersonAddAlt1Icon aria-hidden="true" sx={{ fontSize: 16 }} />}
          sx={{
            minHeight: { xs: 48, sm: 36 },
            flex: { xs: '1 1 auto', sm: '0 0 auto' },
            px: 1.5,
            py: 0.5,
            backgroundColor: '#1b3b2b',
            color: '#fcf9f4',
            border: '1px solid #c29b38',
            fontFamily: "'Inter', sans-serif",
            fontSize: { xs: '13px', sm: '12px' },
            fontWeight: 700,
            textTransform: 'none',
            '&:hover': {
              backgroundColor: '#032517',
              borderColor: '#fed269',
            },
          }}
        >
          {translate('demo_banner.cta_register', { _: 'Crear Cuenta Gratis' })}
        </Button>

        <Button
          type="button"
          size="small"
          variant="text"
          onClick={handleExitDemo}
          sx={{
            minHeight: { xs: 48, sm: 36 },
            px: { xs: 1.5, sm: 1 },
            color: '#032517',
            fontFamily: "'Inter', sans-serif",
            fontSize: { xs: '13px', sm: '12px' },
            fontWeight: 600,
            textTransform: 'none',
            textDecoration: 'underline',
            textUnderlineOffset: '3px',
            whiteSpace: 'nowrap',
            '&:hover': {
              backgroundColor: 'rgba(3, 37, 23, 0.06)',
            },
          }}
        >
          {translate('demo_banner.exit_demo', { _: 'Salir de Demo' })}
        </Button>
      </Box>
    </Box>
  );
};

export const NutritionAppBar = (props) => {
  const shellModals = useContext(ShellModalsContext);
  const [localSettingsOpen, setLocalSettingsOpen] = useState(false);
  const [localTourOpen, setLocalTourOpen] = useState(false);
  const [localTourAutomatic, setLocalTourAutomatic] = useState(false);
  const [localProfileOpen, setLocalProfileOpen] = useState(false);
  const translate = useTranslate();
  const [locale, setLocale] = useLocaleState();
  const { data: identity } = useGetIdentity();
  const { permissions } = usePermissions();
  const logout = useLogout();

  useEffect(() => {
    if (shellModals) return;
    const isCompleted = localStorage.getItem(TOUR_STORAGE_KEY);
    if (isCompleted !== 'true') {
      setLocalTourAutomatic(true);
      setLocalTourOpen(true);
    }
  }, [shellModals]);

  const handleOpenManualTour = () => {
    if (shellModals) {
      shellModals.openTour();
      return;
    }
    setLocalTourAutomatic(false);
    setLocalTourOpen(true);
  };

  const handleOpenSettings = () => {
    if (shellModals) {
      shellModals.openSettings();
      return;
    }
    setLocalSettingsOpen(true);
  };

  const handleOpenProfile = () => {
    if (shellModals) {
      shellModals.openProfile();
      return;
    }
    setLocalProfileOpen(true);
  };

  const handleCloseLocalTour = () => {
    setLocalTourOpen(false);
    setLocalTourAutomatic(false);
  };

  const handleToggleLocale = () => {
    setLocale(locale === 'es' ? 'en' : 'es');
  };

  const tourLabel = translate('tour.button_title', { _: 'Tutorial' });
  const tourTooltip = translate('tour.restart_tooltip', {
    _: 'Iniciar Tutorial Guiado del Atelier',
  });
  const modulesLabel = translate('app.modules');
  const modulesTooltip = translate('app.configure_modules_tooltip');
  const localeCode = locale === 'es' ? 'ES' : 'EN';
  const localeSwitchHint = locale === 'es' ? 'Switch to English' : 'Cambiar a Español';

  const roleLabel =
    permissions?.role === 'admin'
      ? translate('auth.role_super_admin', { _: 'Super Administrador' })
      : translate('auth.role_nutritionist', { _: 'Especialista Nutricionista' });

  const profileTooltip = identity?.fullName
    ? `${identity.fullName} • ${roleLabel}`
    : translate('profile.title', { _: 'Mi Perfil Profesional' });

  return (
    <>
      <AppBar
        {...props}
        toolbar={<></>}
        userMenu={false}
        sx={{
          backgroundColor: '#1b3b2b',
          color: '#fcf9f4',
          borderBottom: '1px solid rgba(194, 155, 56, 0.3)',
          maxWidth: '100%',
          overflow: 'hidden',
          '& .MuiButtonBase-root:focus-visible': {
            outline: '2px solid #fed269',
            outlineOffset: 2,
          },
          '& .RaAppBar-toolbar, & .MuiToolbar-root': {
            minHeight: { xs: 56, sm: 64 },
            px: { xs: 0.75, sm: 2 },
            gap: { xs: 0.5, sm: 1 },
            flexWrap: 'nowrap',
            minWidth: 0,
            maxWidth: '100%',
            boxSizing: 'border-box',
          },
          '& .RaAppBar-menuButton': {
            mr: { xs: 0.25, sm: 1 },
            minWidth: { xs: 48, sm: 40 },
            minHeight: { xs: 48, sm: 40 },
            flexShrink: 0,
          },
        }}
      >
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: { xs: 0.75, sm: 1.5 },
            flexGrow: 1,
            minWidth: 0,
            overflow: 'hidden',
          }}
        >
          <LocalFloristIcon
            aria-hidden="true"
            sx={{
              color: '#c29b38',
              fontSize: { sm: 24, md: 28 },
              flexShrink: 0,
              display: { xs: 'none', sm: 'inline-flex' },
            }}
          />
          <Box sx={{ minWidth: 0, overflow: 'hidden' }}>
            <Typography
              variant="h6"
              component="div"
              sx={{
                fontFamily: "'EB Garamond', Georgia, serif",
                fontWeight: 700,
                letterSpacing: { xs: '0.01em', sm: '0.03em' },
                lineHeight: 1.15,
                fontSize: { xs: '16px', sm: '19px', md: '21px' },
                color: '#fcf9f4',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {translate('app.title')}
            </Typography>
            <Typography
              variant="caption"
              sx={{
                fontFamily: "'Inter', sans-serif",
                fontSize: '10px',
                letterSpacing: '0.15em',
                textTransform: 'uppercase',
                color: 'rgba(252, 249, 244, 0.7)',
                display: { xs: 'none', lg: 'block' },
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {translate('app.subtitle')}
            </Typography>
          </Box>
        </Box>

        <Box
          sx={{
            mr: { xs: 0, sm: 1 },
            display: 'flex',
            alignItems: 'center',
            gap: { xs: 1, sm: 1 },
            flexShrink: 0,
          }}
        >
          <Tooltip title={localeSwitchHint}>
            <Button
              type="button"
              variant="outlined"
              size="small"
              onClick={handleToggleLocale}
              aria-label={`${localeCode}: ${localeSwitchHint}`}
              sx={{
                minWidth: { xs: 48, sm: 40 },
                minHeight: { xs: 48, sm: 36 },
                px: { xs: 1, sm: 1.2 },
                py: 0.5,
                gap: 0.5,
                borderColor: 'rgba(194, 155, 56, 0.5)',
                color: '#fcf9f4',
                fontFamily: "'JetBrains Mono', monospace",
                fontSize: '12px',
                fontWeight: 700,
                textTransform: 'none',
                backgroundColor: 'rgba(3, 37, 23, 0.3)',
                '&:hover': {
                  borderColor: '#c29b38',
                  backgroundColor: 'rgba(194, 155, 56, 0.2)',
                },
              }}
            >
              <LanguageIcon
                aria-hidden="true"
                sx={{
                  color: '#c29b38',
                  fontSize: 17,
                  display: { xs: 'none', sm: 'inline-flex' },
                }}
              />
              {localeCode}
            </Button>
          </Tooltip>

          <Tooltip title={tourTooltip}>
            <Button
              type="button"
              variant="outlined"
              size="small"
              onClick={handleOpenManualTour}
              aria-label={`${tourLabel}: ${tourTooltip}`}
              startIcon={<AutoAwesomeIcon aria-hidden="true" sx={{ color: '#fed269' }} />}
              sx={{
                minHeight: 36,
                px: 1.25,
                borderColor: 'rgba(254, 210, 105, 0.5)',
                color: '#fed269',
                fontFamily: "'Inter', sans-serif",
                fontSize: '12px',
                fontWeight: 600,
                textTransform: 'none',
                backgroundColor: 'rgba(3, 37, 23, 0.3)',
                display: { xs: 'none', sm: 'inline-flex' },
                '&:hover': {
                  borderColor: '#fed269',
                  backgroundColor: 'rgba(254, 210, 105, 0.2)',
                },
              }}
            >
              {tourLabel}
            </Button>
          </Tooltip>

          <Tooltip title={modulesTooltip}>
            <Button
              type="button"
              variant="outlined"
              size="small"
              onClick={handleOpenSettings}
              aria-label={`${modulesLabel}: ${modulesTooltip}`}
              startIcon={<TuneIcon aria-hidden="true" sx={{ color: '#c29b38' }} />}
              sx={{
                minHeight: 36,
                px: 1.25,
                borderColor: 'rgba(194, 155, 56, 0.5)',
                color: '#fcf9f4',
                fontFamily: "'Inter', sans-serif",
                fontSize: '12px',
                fontWeight: 600,
                textTransform: 'none',
                backgroundColor: 'rgba(3, 37, 23, 0.3)',
                display: { xs: 'none', sm: 'inline-flex' },
                '&:hover': {
                  borderColor: '#c29b38',
                  backgroundColor: 'rgba(194, 155, 56, 0.2)',
                },
              }}
            >
              {modulesLabel}
            </Button>
          </Tooltip>

          {identity?.fullName && (
            <Tooltip title={profileTooltip}>
              <Chip
                size="small"
                onClick={handleOpenProfile}
                icon={
                  permissions?.role === 'admin' ? (
                    <ShieldIcon
                      aria-hidden="true"
                      sx={{ fontSize: '15px !important', color: '#fed269 !important' }}
                    />
                  ) : (
                    <LocalPharmacyIcon
                      aria-hidden="true"
                      sx={{ fontSize: '15px !important', color: '#fed269 !important' }}
                    />
                  )
                }
                label={identity.fullName}
                sx={{
                  minHeight: 36,
                  maxWidth: 220,
                  backgroundColor: 'rgba(254, 210, 105, 0.15)',
                  border: '1px solid #c29b38',
                  color: '#fcf9f4',
                  fontFamily: "'Inter', sans-serif",
                  fontWeight: 600,
                  fontSize: '11.5px',
                  cursor: 'pointer',
                  display: { xs: 'none', md: 'inline-flex' },
                  '&:hover': {
                    backgroundColor: 'rgba(254, 210, 105, 0.3)',
                    borderColor: '#fed269',
                  },
                  '&:focus-visible': {
                    outline: '2px solid #fed269',
                    outlineOffset: 2,
                  },
                }}
              />
            </Tooltip>
          )}

          {/* Compact Specialist Profile button for tablet (sm..md); on xs the drawer menu provides Profile/Modules/Tutorial so the AppBar title is never crushed */}
          <Tooltip title={profileTooltip}>
            <IconButton
              type="button"
              onClick={handleOpenProfile}
              aria-label={translate('profile.title', { _: 'Mi Perfil Profesional' })}
              sx={{
                color: '#fed269',
                border: '1px solid rgba(194, 155, 56, 0.45)',
                borderRadius: '2px',
                width: { sm: 40 },
                height: { sm: 40 },
                minWidth: { sm: 40 },
                minHeight: { sm: 40 },
                p: 0.5,
                display: { xs: 'none', sm: 'inline-flex', md: 'none' },
                '&:hover': {
                  backgroundColor: 'rgba(254, 210, 105, 0.2)',
                  borderColor: '#fed269',
                },
              }}
            >
              <AccountCircleIcon aria-hidden="true" fontSize="small" />
            </IconButton>
          </Tooltip>

          <Tooltip title={translate('auth.logout', { _: 'Cerrar Sesión' })}>
            <IconButton
              type="button"
              onClick={() => logout()}
              sx={{
                color: '#fed269',
                border: '1px solid rgba(194, 155, 56, 0.4)',
                borderRadius: '2px',
                width: { xs: 48, sm: 36 },
                height: { xs: 48, sm: 36 },
                minWidth: { xs: 48, sm: 36 },
                minHeight: { xs: 48, sm: 36 },
                p: 0.5,
                '&:hover': {
                  backgroundColor: 'rgba(194, 155, 56, 0.2)',
                  borderColor: '#c29b38',
                },
              }}
              aria-label={translate('auth.logout', { _: 'Cerrar Sesión' })}
            >
              <ExitToAppIcon aria-hidden="true" fontSize="small" />
            </IconButton>
          </Tooltip>
        </Box>
      </AppBar>

      {!shellModals && (
        <>
          <FeatureSettingsModal
            open={localSettingsOpen}
            onClose={() => setLocalSettingsOpen(false)}
          />

          <AtelierTour
            open={localTourOpen}
            isAutomatic={localTourAutomatic}
            onClose={handleCloseLocalTour}
          />

          <NutritionistProfileModal
            open={localProfileOpen}
            onClose={() => setLocalProfileOpen(false)}
          />
        </>
      )}
    </>
  );
};

export const NutritionAppLayout = ({ children, ...props }) => {
  const demoActive = useDemoModeActive();
  const logout = useLogout();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);
  const [isTourAutomatic, setIsTourAutomatic] = useState(false);
  const [sessionRevoked, setSessionRevoked] = useState(false);
  const hadVerifiedSessionRef = useRef(Boolean(readVerifiedSession()));
  const redirectingRef = useRef(false);

  useEffect(() => {
    const isCompleted = localStorage.getItem(TOUR_STORAGE_KEY);
    if (isCompleted !== 'true') {
      setIsTourAutomatic(true);
      setTourOpen(true);
    }
  }, []);

  // Cross-tab logout & session revocation guard (BUG-027 / ESP-13):
  // Immediately hides protected clinical views, wipes cached React Query records,
  // and redirects to /#/login the instant another tab logs out.
  useEffect(() => {
    const enforceRevocation = () => {
      if (readVerifiedSession()) {
        hadVerifiedSessionRef.current = true;
        redirectingRef.current = false;
        setSessionRevoked(false);
        return;
      }
      if (redirectingRef.current) return;
      redirectingRef.current = true;
      hadVerifiedSessionRef.current = false;
      setSessionRevoked(true);
      setSettingsOpen(false);
      setProfileOpen(false);
      setTourOpen(false);
      clearLocalSessionOnly();
      try {
        queryClient.clear();
      } catch {
        // ignore
      }
      try {
        logout({ silent: true }, '/login', false);
      } catch {
        // fallback to direct router navigation
      }
      try {
        navigate('/login', { replace: true });
      } catch {
        // ignore if router unavailable
      }
    };

    const handleStorage = (event) => {
      if (
        !event ||
        event.key === null ||
        event.key === LOGOUT_BROADCAST_KEY ||
        event.key === SESSION_STORAGE_KEY ||
        event.key === JWT_STORAGE_KEY
      ) {
        if (!readVerifiedSession()) {
          enforceRevocation();
        } else {
          hadVerifiedSessionRef.current = true;
          redirectingRef.current = false;
          setSessionRevoked(false);
        }
      }
    };

    const handleFocusOrVisibility = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
        return;
      }
      if (hadVerifiedSessionRef.current && !readVerifiedSession()) {
        enforceRevocation();
      }
    };

    const handleLocalSessionEvent = () => {
      if (readVerifiedSession()) {
        hadVerifiedSessionRef.current = true;
        redirectingRef.current = false;
        setSessionRevoked(false);
      } else if (hadVerifiedSessionRef.current) {
        enforceRevocation();
      }
    };

    let channel = null;
    try {
      if (typeof window !== 'undefined' && typeof window.BroadcastChannel === 'function') {
        channel = new window.BroadcastChannel(AUTH_SYNC_CHANNEL);
        channel.onmessage = (msg) => {
          if (msg?.data?.type === 'logout') {
            enforceRevocation();
          }
        };
      }
    } catch {
      channel = null;
    }

    window.addEventListener('storage', handleStorage);
    window.addEventListener('focus', handleFocusOrVisibility);
    window.addEventListener(ATELIER_SESSION_EVENT, handleLocalSessionEvent);
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleFocusOrVisibility);
    }

    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('focus', handleFocusOrVisibility);
      window.removeEventListener(ATELIER_SESSION_EVENT, handleLocalSessionEvent);
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleFocusOrVisibility);
      }
      if (channel) {
        try {
          channel.close();
        } catch {
          // ignore
        }
      }
    };
  }, [logout, navigate, queryClient]);

  const openSettings = useCallback(() => setSettingsOpen(true), []);
  const openProfile = useCallback(() => setProfileOpen(true), []);
  const openTour = useCallback(() => {
    setIsTourAutomatic(false);
    setTourOpen(true);
  }, []);

  const handleCloseTour = useCallback(() => {
    setTourOpen(false);
    setIsTourAutomatic(false);
  }, []);

  const shellModalsValue = useMemo(
    () => ({ openSettings, openProfile, openTour }),
    [openSettings, openProfile, openTour]
  );

  const handleConvertDemoToAccount = () => {
    logout({ openRegister: true }, '/login', false);
  };

  const handleExitDemo = () => {
    logout({ openRegister: false }, '/login', false);
  };

  if (sessionRevoked) {
    return null;
  }

  return (
    <ShellModalsContext.Provider value={shellModalsValue}>
      <Layout
        {...props}
        appBar={NutritionAppBar}
        menu={NutritionAppMenu}
        sx={{
          minWidth: 0,
          width: '100%',
          maxWidth: '100%',
          minHeight: '100vh',
          '@supports (min-height: 100dvh)': {
            minHeight: '100dvh',
          },
          overflowX: 'clip',
          '& .RaLayout-appFrame': {
            minWidth: 0,
            width: '100%',
            maxWidth: '100%',
            minHeight: '100vh',
            '@supports (min-height: 100dvh)': {
              minHeight: '100dvh',
            },
            marginTop: { xs: '56px', sm: '64px' },
            overflowX: 'clip',
            boxSizing: 'border-box',
          },
          '& .RaLayout-contentWithSidebar': {
            flex: '1 1 0%',
            minWidth: 0,
            maxWidth: '100%',
            overflowX: 'clip',
            boxSizing: 'border-box',
          },
          '& .RaLayout-content': {
            flex: '1 1 0%',
            minWidth: 0,
            maxWidth: '100%',
            overflowX: 'clip',
            boxSizing: 'border-box',
          },
        }}
      >
        {demoActive && (
          <DemoModeBanner
            onConvertToAccount={handleConvertDemoToAccount}
            onExitDemo={handleExitDemo}
          />
        )}
        {!demoActive && <OfflineStatusBanner />}
        {children}
      </Layout>

      <FeatureSettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
      />

      <AtelierTour
        open={tourOpen}
        isAutomatic={isTourAutomatic}
        onClose={handleCloseTour}
      />

      <NutritionistProfileModal
        open={profileOpen}
        onClose={() => setProfileOpen(false)}
      />
    </ShellModalsContext.Provider>
  );
};
