import React, { useId, useState } from 'react';
import { useTranslate } from 'react-admin';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Box,
  Typography,
  TextField,
  Button,
  IconButton,
  Alert,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import HelpOutlinedIcon from '@mui/icons-material/HelpOutlined';
import SendIcon from '@mui/icons-material/Send';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';

import authProvider from '../../Providers/authProvider';

export const ForgotPasswordModal = ({ open, onClose }) => {
  const translate = useTranslate();
  const baseId = useId();
  const titleId = `${baseId}-title`;
  const errorAlertId = `${baseId}-error`;
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleReset = () => {
    setEmail('');
    setErrorMsg('');
    setSubmitted(false);
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!email.trim()) {
      setErrorMsg(
        translate('forgot_password.empty_email_error', {
          _: 'Por favor ingrese su correo electrónico institucional.',
        })
      );
      return;
    }

    setLoading(true);
    try {
      await authProvider.requestPasswordAssistance(email);
      setSubmitted(true);
    } catch {
      setErrorMsg(
        translate('forgot_password.request_error', {
          _: 'No se pudo procesar la consulta. Verifique el correo ingresado.',
        })
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={handleReset}
      aria-labelledby={titleId}
      maxWidth="xs"
      fullWidth
      slotProps={{
        paper: {
          component: 'form',
          onSubmit: handleSubmit,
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
            boxShadow: '0 25px 60px rgba(3, 37, 23, 0.25)',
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
          pt: 2,
          pb: 1,
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0 }}>
          <Box
            sx={{
              width: 40,
              height: 40,
              flexShrink: 0,
              borderRadius: '50%',
              backgroundColor: 'rgba(194, 155, 56, 0.15)',
              border: '1px solid #c29b38',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <HelpOutlinedIcon aria-hidden="true" sx={{ color: '#032517', fontSize: 22 }} />
          </Box>
          <Box sx={{ minWidth: 0 }}>
            <Typography
              id={titleId}
              component="h2"
              variant="h6"
              sx={{
                fontFamily: "'EB Garamond', Georgia, serif",
                fontWeight: 700,
                color: '#032517',
                fontSize: { xs: '17px', sm: '19px' },
                lineHeight: 1.2,
                overflowWrap: 'anywhere',
              }}
            >
              {translate('forgot_password.title', { _: 'Asistencia para Acceso' })}
            </Typography>
            <Typography
              variant="caption"
              sx={{
                display: 'block',
                lineHeight: 1.35,
                mt: 0.25,
                fontFamily: "'Inter', sans-serif",
                color: '#424843',
                fontSize: '12px',
              }}
            >
              {translate('forgot_password.subtitle', { _: 'Protocolo de Seguridad Institucional' })}
            </Typography>
          </Box>
        </Box>

        <IconButton
          type="button"
          onClick={handleReset}
          aria-label={translate('profile.close', { _: 'Cerrar' })}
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

      <DialogContent
        sx={{
          px: { xs: 2, sm: 3 },
          pt: 2,
          pb: 1.5,
          overflowY: 'auto',
          overscrollBehavior: 'contain',
        }}
      >
        {errorMsg && (
          <Alert id={errorAlertId} severity="error" sx={{ mb: 2, borderRadius: 1 }}>
            {errorMsg}
          </Alert>
        )}

        {submitted ? (
          <Box role="status" sx={{ textAlign: 'center', py: 1.5 }}>
            <InfoOutlinedIcon aria-hidden="true" sx={{ fontSize: 48, color: '#1b3b2b', mb: 1.5 }} />
            <Typography
              variant="subtitle1"
              sx={{
                fontFamily: "'EB Garamond', Georgia, serif",
                fontWeight: 700,
                color: '#032517',
                fontSize: '18px',
                mb: 1,
              }}
            >
              {translate('forgot_password.manual_reset_title', {
                _: 'Solicite el Restablecimiento al Administrador',
              })}
            </Typography>
            <Typography
              variant="body2"
              sx={{
                fontFamily: "'Inter', sans-serif",
                color: 'rgba(3, 37, 23, 0.8)',
                fontSize: '13px',
                lineHeight: 1.5,
                mb: 2,
              }}
            >
              {translate('forgot_password.manual_reset_guidance', {
                _: 'Este sistema no envía enlaces ni notificaciones automáticas por correo electrónico. Para recuperar su acceso, solicite directamente al Administrador de la Clínica (Super Administrador) el restablecimiento de su contraseña desde el Directorio de Nutricionistas.',
              })}
            </Typography>
            <Box
              sx={{
                backgroundColor: '#ffffff',
                border: '1px solid rgba(194, 155, 56, 0.3)',
                borderLeft: '4px solid #c29b38',
                borderRadius: 1,
                p: 1.5,
                textAlign: 'left',
                overflowWrap: 'anywhere',
              }}
            >
              <Typography variant="caption" sx={{ fontWeight: 700, color: '#032517', display: 'block' }}>
                {translate('forgot_password.direct_support_label', {
                  _: 'Administración de la Clínica:',
                })}
              </Typography>
              <Typography variant="caption" sx={{ color: '#424843', display: 'block', fontSize: '12.5px', mt: 0.5 }}>
                <Box
                  component="a"
                  href="mailto:soporte@anthropometry.com"
                  sx={{ color: '#1b3b2b', fontWeight: 600 }}
                >
                  soporte@anthropometry.com
                </Box>
                {' • '}
                <Box
                  component="a"
                  href="tel:+573003676929"
                  sx={{ color: '#1b3b2b', fontWeight: 600 }}
                >
                  +57 300 367 6929
                </Box>
              </Typography>
            </Box>
          </Box>
        ) : (
          <>
            <Typography
              variant="body2"
              sx={{
                fontFamily: "'Inter', sans-serif",
                color: 'rgba(3, 37, 23, 0.8)',
                fontSize: '13px',
                lineHeight: 1.5,
                mb: 2.5,
              }}
            >
              {translate('forgot_password.honest_prompt', {
                _: 'El restablecimiento de credenciales lo realiza el Administrador de la Clínica. Ingrese su correo institucional para ver las instrucciones de contacto.',
              })}
            </Typography>

            <TextField
              fullWidth
              size="small"
              name="email"
              type="email"
              autoComplete="email"
              required
              label={translate('forgot_password.email', { _: 'Correo Electrónico Registrado' })}
              placeholder="ej: especialista@anthropometry.com"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (errorMsg) setErrorMsg('');
              }}
              disabled={loading}
              autoFocus
              slotProps={{
                htmlInput: {
                  inputMode: 'email',
                  spellCheck: false,
                  autoCapitalize: 'none',
                  autoCorrect: 'off',
                  enterKeyHint: 'send',
                  'aria-invalid': Boolean(errorMsg) || undefined,
                  'aria-describedby': errorMsg ? errorAlertId : undefined,
                },
              }}
            />
          </>
        )}
      </DialogContent>

      <DialogActions
        sx={{
          px: { xs: 2, sm: 3 },
          py: { xs: 1.5, sm: 2 },
          borderTop: '1px solid rgba(3, 37, 23, 0.1)',
          flexDirection: { xs: 'column-reverse', sm: 'row' },
          alignItems: { xs: 'stretch', sm: 'center' },
          justifyContent: 'flex-end',
          gap: 1,
          '& > .MuiButton-root': {
            width: { xs: '100%', sm: 'auto' },
            minHeight: { xs: 48, sm: 40 },
            m: '0 !important',
          },
        }}
      >
        <Button
          type="button"
          variant="outlined"
          onClick={handleReset}
          disabled={loading}
          sx={{
            borderColor: 'rgba(3, 37, 23, 0.3)',
            color: '#032517',
            fontFamily: "'Inter', sans-serif",
            fontWeight: 600,
            textTransform: 'none',
          }}
        >
          {submitted
            ? translate('forgot_password.cancel', { _: 'Volver al Inicio de Sesión' })
            : translate('ra.action.cancel', { _: 'Cancelar' })}
        </Button>

        {!submitted && (
          <Button
            type="submit"
            variant="contained"
            disabled={loading}
            endIcon={<SendIcon aria-hidden="true" />}
            sx={{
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
            {loading
              ? translate('forgot_password.processing', { _: 'Consultando...' })
              : translate('forgot_password.send', { _: 'Solicitar Asistencia' })}
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
};
