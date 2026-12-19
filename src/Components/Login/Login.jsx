import React, { useEffect, useId, useState } from 'react';
import { useLogin, useNotify, useTranslate } from 'react-admin';
import {
  Box,
  Card,
  CardContent,
  Typography,
  TextField,
  Button,
  InputAdornment,
  IconButton,
  Alert,
  Fade,
  Divider,
} from '@mui/material';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import AccountCircleOutlinedIcon from '@mui/icons-material/AccountCircleOutlined';
import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';
import LocalFloristIcon from '@mui/icons-material/LocalFlorist';
import PlayArrowRoundedIcon from '@mui/icons-material/PlayArrowRounded';
import PersonAddAlt1Icon from '@mui/icons-material/PersonAddAlt1';

import { ForgotPasswordModal } from './ForgotPasswordModal';
import { RegisterModal } from './RegisterModal';
import {
  ATELIER_SESSION_EVENT,
  OPEN_REGISTER_FLAG_KEY,
  clearPendingRegisterIntent,
  hasPendingRegisterIntent,
  startDemoSession,
} from '../../Providers/authProvider';

const LoginPage = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [forgotOpen, setForgotOpen] = useState(false);
  const [registerOpen, setRegisterOpen] = useState(() => hasPendingRegisterIntent());

  const login = useLogin();
  const notify = useNotify();
  const translate = useTranslate();
  const baseId = useId();
  const usernameId = `${baseId}-username`;
  const passwordId = `${baseId}-password`;
  const errorAlertId = `${baseId}-error`;

  useEffect(() => {
    const consumeRegisterFlag = () => {
      let shouldOpen = hasPendingRegisterIntent();
      if (typeof window !== 'undefined' && window.sessionStorage) {
        try {
          if (window.sessionStorage.getItem(OPEN_REGISTER_FLAG_KEY) === '1') {
            window.sessionStorage.removeItem(OPEN_REGISTER_FLAG_KEY);
            shouldOpen = true;
          }
        } catch {
          // ignore
        }
      }
      if (shouldOpen) {
        setRegisterOpen(true);
      }
    };

    consumeRegisterFlag();
    if (typeof window !== 'undefined') {
      window.addEventListener(ATELIER_SESSION_EVENT, consumeRegisterFlag);
      return () => {
        window.removeEventListener(ATELIER_SESSION_EVENT, consumeRegisterFlag);
      };
    }
    return undefined;
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      setErrorMessage(
        translate('auth.invalid_credentials', { _: 'Por favor ingrese su usuario y contraseña.' })
      );
      return;
    }

    setLoading(true);
    setErrorMessage('');

    login({ username: username.trim(), password: password.trim() })
      .catch(() => {
        const msg = translate('auth.invalid_credentials', {
          _: 'Las credenciales ingresadas son inválidas o no están autorizadas.',
        });
        setErrorMessage(msg);
        notify(msg, { type: 'error' });
      })
      .finally(() => {
        setLoading(false);
      });
  };

  const handleStartDemo = () => {
    setDemoLoading(true);
    setErrorMessage('');
    startDemoSession();

    Promise.resolve(login({ demo: true }))
      .catch(() => {
        setErrorMessage(
          translate('auth.demo_error', {
            _: 'No fue posible iniciar la sesión de demostración en este navegador.',
          })
        );
      })
      .finally(() => {
        setDemoLoading(false);
      });
  };

  const handleRegistered = async () => {
    clearPendingRegisterIntent();
    notify(
      translate('auth.register_welcome_success', {
        _: 'Cuenta profesional creada. Bienvenido al Atelier.',
      }),
      { type: 'success' }
    );
    await login({ sessionEstablished: true });
  };

  return (
    <Box
      component="main"
      sx={{
        minHeight: '100vh',
        '@supports (min-height: 100dvh)': {
          minHeight: '100dvh',
        },
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#f5f0e8',
        backgroundImage: `radial-gradient(#1b3b2b 0.6px, transparent 0.6px), radial-gradient(#c29b38 0.6px, #f5f0e8 0.6px)`,
        backgroundSize: '24px 24px',
        backgroundPosition: '0 0, 12px 12px',
        px: { xs: 1.5, sm: 2 },
        pt: { xs: 1.5, sm: 2 },
        pb: { xs: 10, sm: 2 },
      }}
    >
      <Card
        elevation={0}
        sx={{
          width: '100%',
          maxWidth: 460,
          backgroundColor: '#fcf9f4',
          border: '3px double #1b3b2b',
          borderRadius: '2px',
          boxShadow: '0 12px 32px rgba(27, 59, 43, 0.15)',
          overflow: 'hidden',
        }}
      >
        {/* Vintage Stamped Header */}
        <Box
          sx={{
            backgroundColor: '#1b3b2b',
            color: '#fcf9f4',
            p: { xs: 2, sm: 3 },
            textAlign: 'center',
            borderBottom: '3px solid #c29b38',
            position: 'relative',
          }}
        >
          <Box
            sx={{
              display: 'inline-flex',
              p: { xs: 1, sm: 1.2 },
              borderRadius: '50%',
              backgroundColor: '#fcf9f4',
              color: '#1b3b2b',
              border: '2px solid #fed269',
              boxShadow: '0 2px 8px rgba(0, 0, 0, 0.2)',
              mb: { xs: 1, sm: 1.5 },
            }}
          >
            <LocalFloristIcon aria-hidden="true" sx={{ fontSize: { xs: 28, sm: 32 }, color: '#1b3b2b' }} />
          </Box>
          <Typography
            variant="h5"
            component="h1"
            sx={{
              fontFamily: "'EB Garamond', Georgia, serif",
              fontWeight: 700,
              letterSpacing: '0.03em',
              fontSize: { xs: '21px', sm: '22px' },
              lineHeight: 1.2,
              color: '#fcf9f4',
            }}
          >
            {translate('app.title', { _: 'Atelier Antropometría' })}
          </Typography>
          <Typography
            variant="caption"
            sx={{
              fontFamily: "'Inter', sans-serif",
              fontSize: '12px',
              letterSpacing: '0.03em',
              color: '#fed269',
              display: 'block',
              mt: 0.5,
              lineHeight: 1.35,
            }}
          >
            {translate('auth.welcome_subtitle', {
              _: 'Sistema Oficial de Biometría & Somatotipificación',
            })}
          </Typography>
        </Box>

        <CardContent sx={{ p: { xs: 2, sm: 3.5 } }}>
          <Typography
            variant="body2"
            sx={{
              fontFamily: "'Inter', sans-serif",
              color: '#424843',
              fontSize: '13.5px',
              textAlign: 'center',
              mb: { xs: 1.75, sm: 2.25 },
              lineHeight: 1.5,
            }}
          >
            {translate('auth.login_prompt', {
              _: 'Ingrese sus credenciales profesionales autorizadas para acceder a los expedientes.',
            })}
          </Typography>

          {errorMessage && (
            <Fade in>
              <Alert
                id={errorAlertId}
                severity="error"
                sx={{
                  mb: 2.5,
                  borderRadius: '1px',
                  backgroundColor: 'rgba(186, 26, 26, 0.08)',
                  color: '#ba1a1a',
                  border: '1px solid #ba1a1a',
                  fontFamily: "'Inter', sans-serif",
                  fontSize: '12.5px',
                }}
              >
                {errorMessage}
              </Alert>
            </Fade>
          )}

          <form onSubmit={handleSubmit}>
            <Box sx={{ mb: 1.75 }}>
              <Typography
                component="label"
                htmlFor={usernameId}
                variant="body2"
                sx={{
                  fontFamily: "'Inter', sans-serif",
                  fontWeight: 600,
                  fontSize: '13.5px',
                  color: '#032517',
                  display: 'block',
                  mb: 0.5,
                  cursor: 'pointer',
                }}
              >
                {translate('auth.email_or_username', {
                  _: 'Correo Electrónico o Usuario',
                })}
              </Typography>
              <TextField
                id={usernameId}
                name="username"
                required
                fullWidth
                size="small"
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value);
                  if (errorMessage) setErrorMessage('');
                }}
                autoComplete="username"
                disabled={loading || demoLoading}
                placeholder="ej: usuario@ejemplo.com"
                slotProps={{
                  htmlInput: {
                    autoCapitalize: 'none',
                    autoCorrect: 'off',
                    spellCheck: false,
                    enterKeyHint: 'next',
                    'aria-invalid': Boolean(errorMessage) || undefined,
                    'aria-describedby': errorMessage ? errorAlertId : undefined,
                  },
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <AccountCircleOutlinedIcon
                          aria-hidden="true"
                          sx={{ color: '#1b3b2b', fontSize: 20 }}
                        />
                      </InputAdornment>
                    ),
                  },
                }}
                sx={{
                  backgroundColor: '#fff',
                  '& .MuiOutlinedInput-root': {
                    borderRadius: '2px',
                    minHeight: { xs: 48, sm: 40 },
                    fontFamily: "'Inter', sans-serif",
                    fontSize: { xs: '16px', sm: '14px' },
                    '& fieldset': { borderColor: 'rgba(3, 37, 23, 0.3)' },
                    '&:hover fieldset': { borderColor: '#1b3b2b' },
                    '&.Mui-focused fieldset': { borderColor: '#c29b38', borderWidth: '2px' },
                  },
                }}
              />
            </Box>

            <Box sx={{ mb: 2 }}>
              <Typography
                component="label"
                htmlFor={passwordId}
                variant="body2"
                sx={{
                  fontFamily: "'Inter', sans-serif",
                  fontWeight: 600,
                  fontSize: '13.5px',
                  color: '#032517',
                  display: 'block',
                  mb: 0.5,
                  cursor: 'pointer',
                }}
              >
                {translate('auth.password', { _: 'Contraseña' })}
              </Typography>
              <TextField
                id={passwordId}
                name="password"
                required
                fullWidth
                size="small"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (errorMessage) setErrorMessage('');
                }}
                autoComplete="current-password"
                disabled={loading || demoLoading}
                placeholder="••••••••••••"
                slotProps={{
                  htmlInput: {
                    enterKeyHint: 'done',
                    'aria-invalid': Boolean(errorMessage) || undefined,
                    'aria-describedby': errorMessage ? errorAlertId : undefined,
                  },
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <LockOutlinedIcon
                          aria-hidden="true"
                          sx={{ color: '#1b3b2b', fontSize: 20 }}
                        />
                      </InputAdornment>
                    ),
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          edge="end"
                          aria-label={
                            showPassword
                              ? translate('auth.hide_password', { _: 'Ocultar contraseña' })
                              : translate('auth.show_password', { _: 'Mostrar contraseña' })
                          }
                          sx={{
                            color: '#424843',
                            width: { xs: 48, sm: 36 },
                            height: { xs: 48, sm: 36 },
                            minWidth: { xs: 48, sm: 36 },
                            minHeight: { xs: 48, sm: 36 },
                          }}
                        >
                          {showPassword ? (
                            <VisibilityOff aria-hidden="true" fontSize="small" />
                          ) : (
                            <Visibility aria-hidden="true" fontSize="small" />
                          )}
                        </IconButton>
                      </InputAdornment>
                    ),
                  },
                }}
                sx={{
                  backgroundColor: '#fff',
                  '& .MuiOutlinedInput-root': {
                    borderRadius: '2px',
                    minHeight: { xs: 48, sm: 40 },
                    fontFamily: "'Inter', sans-serif",
                    fontSize: { xs: '16px', sm: '14px' },
                    '& fieldset': { borderColor: 'rgba(3, 37, 23, 0.3)' },
                    '&:hover fieldset': { borderColor: '#1b3b2b' },
                    '&.Mui-focused fieldset': { borderColor: '#c29b38', borderWidth: '2px' },
                  },
                }}
              />
              <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 0.25 }}>
                <Button
                  type="button"
                  variant="text"
                  size="small"
                  onClick={() => setForgotOpen(true)}
                  sx={{
                    fontFamily: "'Inter', sans-serif",
                    fontSize: { xs: '13px', sm: '12px' },
                    color: '#032517',
                    textTransform: 'none',
                    py: 0.75,
                    px: 1,
                    minHeight: { xs: 48, sm: 36 },
                    minWidth: 'auto',
                    textDecoration: 'underline',
                    textUnderlineOffset: '3px',
                    '&:hover': {
                      color: '#775a00',
                      backgroundColor: 'transparent',
                    },
                  }}
                >
                  {translate('forgot_password.link', { _: '¿Olvidó su contraseña?' })}
                </Button>
              </Box>
            </Box>

            <Button
              type="submit"
              fullWidth
              variant="contained"
              disabled={loading || demoLoading}
              sx={{
                minHeight: { xs: 48, sm: 46 },
                py: 1.25,
                backgroundColor: '#1b3b2b',
                color: '#fcf9f4',
                fontFamily: "'EB Garamond', Georgia, serif",
                fontSize: '17px',
                fontWeight: 700,
                letterSpacing: '0.05em',
                textTransform: 'uppercase',
                border: '1px solid #c29b38',
                borderRadius: '2px',
                boxShadow: '0 2px 6px rgba(27, 59, 43, 0.25)',
                '&:hover': {
                  backgroundColor: '#032517',
                  borderColor: '#fed269',
                },
              }}
            >
              {loading
                ? translate('auth.authenticating', { _: 'Autenticando...' })
                : translate('auth.login_button', { _: 'Entrar al Atelier' })}
            </Button>
          </form>

          <Divider
            sx={{
              my: { xs: 1.75, sm: 2.25 },
              borderColor: 'rgba(3, 37, 23, 0.15)',
              fontFamily: "'Inter', sans-serif",
              fontSize: '12px',
              color: '#424843',
            }}
          >
            {translate('auth.or_divider', { _: 'o acceda rápido' })}
          </Divider>

          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.25 }}>
            <Button
              type="button"
              fullWidth
              variant="contained"
              disabled={loading || demoLoading}
              onClick={handleStartDemo}
              startIcon={<PlayArrowRoundedIcon aria-hidden="true" />}
              sx={{
                minHeight: { xs: 48, sm: 46 },
                py: 1,
                px: { xs: 1.5, sm: 2 },
                backgroundColor: '#fed269',
                color: '#032517',
                border: '1.5px solid #775a00',
                borderRadius: '2px',
                fontFamily: "'Inter', sans-serif",
                fontSize: { xs: '12.5px', sm: '13.5px' },
                fontWeight: 700,
                lineHeight: 1.25,
                textAlign: 'center',
                textWrap: 'balance',
                textTransform: 'none',
                boxShadow: 'none',
                '&:hover': {
                  backgroundColor: '#f4c24d',
                  borderColor: '#032517',
                  boxShadow: 'none',
                },
              }}
            >
              {translate('auth.try_demo_button', {
                _: 'Probar Demo Instantánea (Sin Registro)',
              })}
            </Button>

            <Button
              type="button"
              fullWidth
              variant="outlined"
              disabled={loading || demoLoading}
              onClick={() => setRegisterOpen(true)}
              startIcon={<PersonAddAlt1Icon aria-hidden="true" />}
              sx={{
                minHeight: { xs: 48, sm: 44 },
                py: 1,
                px: { xs: 1.5, sm: 2 },
                backgroundColor: '#ffffff',
                borderColor: '#1b3b2b',
                borderWidth: '1.5px',
                borderRadius: '2px',
                color: '#032517',
                fontFamily: "'Inter', sans-serif",
                fontSize: { xs: '13px', sm: '13.5px' },
                fontWeight: 600,
                lineHeight: 1.25,
                textAlign: 'center',
                textWrap: 'balance',
                textTransform: 'none',
                '&:hover': {
                  backgroundColor: 'rgba(27, 59, 43, 0.06)',
                  borderColor: '#032517',
                  borderWidth: '1.5px',
                },
              }}
            >
              {translate('auth.create_free_account_button', {
                _: 'Crear Cuenta Profesional Gratis',
              })}
            </Button>
          </Box>
        </CardContent>
      </Card>

      <ForgotPasswordModal open={forgotOpen} onClose={() => setForgotOpen(false)} />

      <RegisterModal
        open={registerOpen}
        onClose={() => {
          clearPendingRegisterIntent();
          setRegisterOpen(false);
        }}
        onRegistered={handleRegistered}
      />
    </Box>
  );
};

export default LoginPage;
