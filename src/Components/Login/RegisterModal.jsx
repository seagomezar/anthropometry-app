import React, { useEffect, useId, useRef, useState } from 'react';
import { useTranslate } from 'react-admin';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Box,
  Typography,
  TextField,
  MenuItem,
  Button,
  IconButton,
  Grid,
  Alert,
  InputAdornment,
  LinearProgress,
  useMediaQuery,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import PersonAddAlt1Icon from '@mui/icons-material/PersonAddAlt1';
import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';

import authProvider from '../../Providers/authProvider';
import { evaluatePasswordStrength } from '../../Utils/cryptoUtils';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const INITIAL_FORM = {
  firstname: '',
  lastname: '',
  email: '',
  phone: '',
  address: '',
  clinic_name: '',
  professional_license: '',
  isak_certification: '',
  password: '',
  confirmPassword: '',
};

export const RegisterModal = ({ open, onClose, onRegistered }) => {
  const translate = useTranslate();
  const isMobile = useMediaQuery('(max-width:599.95px)');
  const contentRef = useRef(null);
  const baseId = useId();
  const titleId = `${baseId}-register-title`;
  const errorAlertId = `${baseId}-register-error`;

  const [form, setForm] = useState(INITIAL_FORM);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (errorMsg && contentRef.current) {
      if (typeof contentRef.current.scrollTo === 'function') {
        contentRef.current.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        contentRef.current.scrollTop = 0;
      }
    }
  }, [errorMsg]);

  const strength = evaluatePasswordStrength(form.password);

  const handleClose = () => {
    if (submitting) return;
    setForm(INITIAL_FORM);
    setErrorMsg('');
    setShowPassword(false);
    onClose();
  };

  const updateField = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    if (errorMsg) setErrorMsg('');
  };

  const resolveErrorText = (code) => {
    switch (code) {
      case 'auth.email_already_registered':
        return translate('auth.email_already_registered', {
          _: 'Ya existe una cuenta registrada con este correo electrónico.',
        });
      case 'auth.rate_limited':
        return translate('auth.rate_limited', {
          _: 'Demasiados intentos seguidos. Por favor espere un minuto e intente nuevamente.',
        });
      case 'profile.password_weak':
        return translate('register_modal.password_weak_error', {
          _: 'La contraseña debe tener al menos 8 caracteres combinando letras y números.',
        });
      default:
        return translate('auth.registration_failed', {
          _: 'No fue posible completar el registro en este momento. Verifique sus datos.',
        });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const firstname = form.firstname.trim();
    const lastname = form.lastname.trim();
    const email = form.email.trim().toLowerCase();
    const password = form.password.trim();

    if (!firstname || !lastname || !email || !password) {
      setErrorMsg(
        translate('register_modal.required_fields_error', {
          _: 'Complete su nombre, apellido, correo electrónico válido y contraseña.',
        })
      );
      return;
    }

    if (!EMAIL_RE.test(email)) {
      setErrorMsg(
        translate('register_modal.invalid_email_error', {
          _: 'Ingrese un correo electrónico válido (ej: nombre@consulta.com).',
        })
      );
      return;
    }

    if (password.length < 8 || strength.score < 40) {
      setErrorMsg(
        translate('register_modal.password_weak_error', {
          _: 'La contraseña debe tener al menos 8 caracteres combinando letras y números.',
        })
      );
      return;
    }

    if (form.password !== form.confirmPassword) {
      setErrorMsg(
        translate('register_modal.password_mismatch_error', {
          _: 'La confirmación de contraseña no coincide.',
        })
      );
      return;
    }

    setSubmitting(true);
    try {
      const result = await authProvider.registerNutritionist({
        firstname,
        lastname,
        email,
        phone: form.phone.trim() || undefined,
        address: form.address.trim() || '',
        clinic_name: form.clinic_name.trim() || undefined,
        professional_license: form.professional_license.trim() || undefined,
        isak_certification: form.isak_certification.trim() || undefined,
        password,
      });

      setForm(INITIAL_FORM);
      setShowPassword(false);
      if (onRegistered) {
        await onRegistered(result);
      }
      onClose();
    } catch (err) {
      setErrorMsg(resolveErrorText(err?.message));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      aria-labelledby={titleId}
      fullScreen={isMobile}
      maxWidth="sm"
      fullWidth
      slotProps={{
        paper: {
          component: 'form',
          onSubmit: handleSubmit,
          noValidate: true,
          sx: {
            m: { xs: 0, sm: 3 },
            width: '100%',
            maxWidth: { sm: 660 },
            height: { xs: '100dvh', sm: 'auto' },
            maxHeight: { xs: '100dvh', sm: 'calc(100dvh - 48px)' },
            backgroundColor: '#fcf9f4',
            border: { xs: 'none', sm: '1px solid rgba(3, 37, 23, 0.25)' },
            borderTop: '5px solid #1b3b2b',
            borderRadius: { xs: 0, sm: 2 },
            p: { xs: 0, sm: 1.5 },
            boxSizing: 'border-box',
            boxShadow: { xs: 'none', sm: '0 25px 60px rgba(3, 37, 23, 0.25)' },
          },
        },
      }}
    >
      <DialogTitle
        component="div"
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 1.25,
          px: { xs: 2, sm: 3 },
          pt: { xs: 'calc(12px + env(safe-area-inset-top, 0px))', sm: 2 },
          pb: 1.25,
          borderBottom: '1px solid rgba(3, 37, 23, 0.12)',
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0 }}>
          <Box
            sx={{
              width: { xs: 38, sm: 42 },
              height: { xs: 38, sm: 42 },
              flexShrink: 0,
              borderRadius: '50%',
              backgroundColor: '#1b3b2b',
              border: '2px solid #c29b38',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <PersonAddAlt1Icon aria-hidden="true" sx={{ color: '#fed269', fontSize: { xs: 20, sm: 22 } }} />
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
                fontSize: { xs: '18px', sm: '21px' },
                lineHeight: 1.2,
              }}
            >
              {translate('register_modal.title', { _: 'Crear Cuenta Profesional Gratis' })}
            </Typography>
            <Typography
              variant="caption"
              sx={{
                display: 'block',
                mt: 0.25,
                fontFamily: "'Inter', sans-serif",
                color: '#424843',
                fontSize: '12px',
                lineHeight: 1.35,
              }}
            >
              {translate('register_modal.subtitle', {
                _: 'Expedientes ISAK Nivel 1 y 2, Somatocarta y Reportes PDF A4',
              })}
            </Typography>
          </Box>
        </Box>

        <IconButton
          type="button"
          onClick={handleClose}
          disabled={submitting}
          aria-label={translate('register_modal.cancel', { _: 'Cancelar' })}
          sx={{
            width: { xs: 48, sm: 40 },
            height: { xs: 48, sm: 40 },
            minWidth: { xs: 48, sm: 40 },
            minHeight: { xs: 48, sm: 40 },
            flexShrink: 0,
            color: '#424843',
            '&:hover': { color: '#032517' },
          }}
        >
          <CloseIcon aria-hidden="true" fontSize="small" />
        </IconButton>
      </DialogTitle>

      <DialogContent
        ref={contentRef}
        sx={{
          px: { xs: 2, sm: 3 },
          pt: '16px !important',
          pb: 2,
          overflowY: 'auto',
          overscrollBehavior: 'contain',
        }}
      >
        {errorMsg && (
          <Alert id={errorAlertId} severity="error" sx={{ mb: 2, borderRadius: 1 }}>
            {errorMsg}
          </Alert>
        )}

        <Grid container spacing={2}>
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField
              fullWidth
              required
              size="small"
              name="firstname"
              autoComplete="given-name"
              label={translate('register_modal.firstname', { _: 'Nombre(s)' })}
              value={form.firstname}
              onChange={updateField('firstname')}
              disabled={submitting}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField
              fullWidth
              required
              size="small"
              name="lastname"
              autoComplete="family-name"
              label={translate('register_modal.lastname', { _: 'Apellido(s)' })}
              value={form.lastname}
              onChange={updateField('lastname')}
              disabled={submitting}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField
              fullWidth
              required
              size="small"
              name="email"
              type="email"
              autoComplete="email"
              label={translate('register_modal.email', {
                _: 'Correo Electrónico Profesional',
              })}
              placeholder="especialista@consulta.com"
              value={form.email}
              onChange={updateField('email')}
              disabled={submitting}
              slotProps={{
                htmlInput: {
                  inputMode: 'email',
                  spellCheck: false,
                  autoCapitalize: 'none',
                  autoCorrect: 'off',
                  'aria-describedby': errorMsg ? errorAlertId : undefined,
                },
              }}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField
              fullWidth
              size="small"
              name="phone"
              type="tel"
              autoComplete="tel"
              label={translate('register_modal.phone', {
                _: 'Teléfono / WhatsApp (Opcional)',
              })}
              value={form.phone}
              onChange={updateField('phone')}
              disabled={submitting}
              slotProps={{
                htmlInput: {
                  inputMode: 'tel',
                },
              }}
            />
          </Grid>

          <Grid size={{ xs: 12 }}>
            <TextField
              fullWidth
              size="small"
              name="address"
              autoComplete="street-address"
              label={translate('register_modal.address', {
                _: 'Dirección de Consultorio / Ciudad (Opcional)',
              })}
              placeholder={translate('register_modal.address_placeholder', {
                _: 'ej: Calle 10 # 40-20, Medellín',
              })}
              value={form.address}
              onChange={updateField('address')}
              disabled={submitting}
            />
          </Grid>

          <Grid size={{ xs: 12 }}>
            <TextField
              fullWidth
              size="small"
              name="clinic_name"
              autoComplete="organization"
              label={translate('register_modal.clinic_name', {
                _: 'Consultorio / Clínica / Club (Opcional)',
              })}
              placeholder={translate('register_modal.clinic_name_placeholder', {
                _: 'ej: Centro de Nutrición Deportiva Élite',
              })}
              value={form.clinic_name}
              onChange={updateField('clinic_name')}
              disabled={submitting}
              helperText={translate('register_modal.letterhead_hint', {
                _: 'Los datos de consultorio y certificación aparecerán en el membrete de sus reportes PDF.',
              })}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField
              select
              fullWidth
              size="small"
              name="isak_certification"
              label={translate('register_modal.isak_certification', {
                _: 'Certificación ISAK (Opcional)',
              })}
              value={form.isak_certification}
              onChange={updateField('isak_certification')}
              disabled={submitting}
              sx={{
                '& .MuiInputLabel-root:not(.MuiInputLabel-shrink)': {
                  maxWidth: 'calc(100% - 42px)',
                },
                '& .MuiSelect-select': {
                  paddingRight: '36px !important',
                  '@media (max-width: 600px), (pointer: coarse)': {
                    minHeight: '48px',
                    boxSizing: 'border-box',
                    display: 'flex',
                    alignItems: 'center',
                  },
                },
              }}
            >
              <MenuItem value="">
                {translate('register_modal.isak_none', {
                  _: 'Sin certificación formal / En formación',
                })}
              </MenuItem>
              <MenuItem value="ISAK Nivel 1">
                {translate('register_modal.isak_level_1', {
                  _: 'ISAK Nivel 1 (Perfil Restringido)',
                })}
              </MenuItem>
              <MenuItem value="ISAK Nivel 2">
                {translate('register_modal.isak_level_2', {
                  _: 'ISAK Nivel 2 (Perfil Completo)',
                })}
              </MenuItem>
              <MenuItem value="ISAK Nivel 3">
                {translate('register_modal.isak_level_3', {
                  _: 'ISAK Nivel 3 (Instructor)',
                })}
              </MenuItem>
            </TextField>
          </Grid>

          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField
              fullWidth
              size="small"
              name="professional_license"
              label={translate('register_modal.professional_license', {
                _: 'Registro / Tarjeta Profesional',
              })}
              placeholder={translate('register_modal.professional_license_placeholder', {
                _: 'ej: TP-48291 / Col. Nutricionistas',
              })}
              value={form.professional_license}
              onChange={updateField('professional_license')}
              disabled={submitting}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField
              fullWidth
              required
              size="small"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              label={translate('register_modal.password', { _: 'Crear Contraseña' })}
              value={form.password}
              onChange={updateField('password')}
              disabled={submitting}
              slotProps={{
                input: {
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        type="button"
                        edge="end"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={
                          showPassword
                            ? translate('auth.hide_password', { _: 'Ocultar contraseña' })
                            : translate('auth.show_password', { _: 'Mostrar contraseña' })
                        }
                        sx={{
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
            />
            {form.password && (
              <Box sx={{ mt: 0.8 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.4 }}>
                  <Typography variant="caption" sx={{ fontSize: '12px', color: '#424843' }}>
                    {translate('register_modal.password_strength', { _: 'Fortaleza:' })}
                  </Typography>
                  <Typography
                    variant="caption"
                    sx={{ fontSize: '12px', fontWeight: 700, color: strength.color }}
                  >
                    {strength.label}
                  </Typography>
                </Box>
                <LinearProgress
                  variant="determinate"
                  value={strength.score}
                  aria-label={`${translate('register_modal.password_strength', {
                    _: 'Fortaleza:',
                  })} ${strength.label}`}
                  sx={{
                    height: 4,
                    borderRadius: 2,
                    backgroundColor: 'rgba(0,0,0,0.1)',
                    '& .MuiLinearProgress-bar': { backgroundColor: strength.color },
                  }}
                />
              </Box>
            )}
          </Grid>

          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField
              fullWidth
              required
              size="small"
              name="confirmPassword"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              label={translate('register_modal.confirm_password', {
                _: 'Confirmar Contraseña',
              })}
              value={form.confirmPassword}
              onChange={updateField('confirmPassword')}
              disabled={submitting}
              error={Boolean(form.confirmPassword && form.password !== form.confirmPassword)}
              helperText={
                form.confirmPassword && form.password !== form.confirmPassword
                  ? translate('register_modal.password_mismatch_error', {
                      _: 'La confirmación de contraseña no coincide.',
                    })
                  : ''
              }
            />
          </Grid>
        </Grid>
      </DialogContent>

      <DialogActions
        sx={{
          px: { xs: 2, sm: 3 },
          pt: { xs: 1.5, sm: 2 },
          pb: { xs: 'calc(12px + env(safe-area-inset-bottom, 0px))', sm: 2 },
          borderTop: '1px solid rgba(3, 37, 23, 0.12)',
          backgroundColor: '#f6f3ee',
          flexDirection: { xs: 'column-reverse', sm: 'row' },
          alignItems: { xs: 'stretch', sm: 'center' },
          justifyContent: 'flex-end',
          gap: 1,
          '& > .MuiButton-root': {
            width: { xs: '100%', sm: 'auto' },
            minHeight: { xs: 48, sm: 42 },
            m: '0 !important',
          },
        }}
      >
        <Button
          type="button"
          variant="outlined"
          onClick={handleClose}
          disabled={submitting}
          sx={{
            borderColor: 'rgba(3, 37, 23, 0.3)',
            color: '#032517',
            fontFamily: "'Inter', sans-serif",
            fontWeight: 600,
            textTransform: 'none',
          }}
        >
          {translate('register_modal.cancel', { _: 'Cancelar' })}
        </Button>

        <Button
          type="submit"
          variant="contained"
          disabled={submitting}
          sx={{
            backgroundColor: '#1b3b2b',
            color: '#fcf9f4',
            border: '1px solid #c29b38',
            fontFamily: "'EB Garamond', Georgia, serif",
            fontSize: '16.5px',
            fontWeight: 700,
            letterSpacing: '0.03em',
            px: 3,
            '&:hover': {
              backgroundColor: '#032517',
              borderColor: '#fed269',
            },
          }}
        >
          {submitting
            ? translate('register_modal.submitting', { _: 'Creando cuenta...' })
            : translate('register_modal.submit', { _: 'Crear Cuenta y Entrar' })}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default RegisterModal;
