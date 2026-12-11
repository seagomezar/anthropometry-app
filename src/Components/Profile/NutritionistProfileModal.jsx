import React, { useId, useState, useEffect } from 'react';
import { useTranslate, usePermissions, useGetIdentity, useNotify } from 'react-admin';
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
  Grid,
  Chip,
  Alert,
  Divider,
  LinearProgress,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import LockResetIcon from '@mui/icons-material/LockReset';
import SaveIcon from '@mui/icons-material/Save';
import LocalPharmacyIcon from '@mui/icons-material/LocalPharmacy';
import ShieldIcon from '@mui/icons-material/Shield';
import BadgeOutlinedIcon from '@mui/icons-material/BadgeOutlined';

import authProvider, { isDemoSession } from '../../Providers/authProvider';
import { evaluatePasswordStrength } from '../../Utils/cryptoUtils';

export const NutritionistProfileModal = ({ open, onClose }) => {
  const translate = useTranslate();
  const { permissions } = usePermissions();
  const { data: identity } = useGetIdentity();
  const notify = useNotify();
  const baseId = useId();
  const titleId = `${baseId}-title`;
  const errorAlertId = `${baseId}-error`;

  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [demoMode, setDemoMode] = useState(false);

  const [profileData, setProfileData] = useState({
    id: '',
    firstname: '',
    lastname: '',
    email: '',
    phone: '',
    address: '',
    clinic_name: '',
    professional_license: '',
    isak_certification: '',
    specialty_tagline: '',
    assignedCount: 0,
  });

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const isNutritionist = permissions?.role === 'nutritionist';
  const nutritionistId = permissions?.nutritionistId || identity?.id;
  const isSuperAdmin = profileData.id === 'super-admin';

  useEffect(() => {
    if (!open) return;

    const activeDemo = isDemoSession() || permissions?.mode === 'demo';
    setDemoMode(activeDemo);
    setErrorMsg('');
    setSuccessMsg('');
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');

    if (nutritionistId && nutritionistId !== 'super-admin' && nutritionistId !== 'admin') {
      const loadProfile = async (id) => {
        try {
          const data = await authProvider.getNutritionistProfile(id);
          if (data) {
            setProfileData({
              id: data.id,
              firstname: data.firstname || '',
              lastname: data.lastname || '',
              email: data.email || '',
              phone: data.phone || '',
              address: data.address || '',
              clinic_name: data.clinic_name || '',
              professional_license: data.professional_license || '',
              isak_certification: data.isak_certification || '',
              specialty_tagline: data.specialty_tagline || '',
              assignedCount: data.users_aggregate?.aggregate?.count || 0,
            });
          }
        } catch (err) {
          console.error('Error loading profile:', err);
        }
      };
      loadProfile(nutritionistId);
    } else {
      setProfileData({
        id: 'super-admin',
        firstname: 'Super',
        lastname: 'Administrador',
        email: identity?.email || 'admin@anthropometry.com',
        phone: '+57 300 000 0000',
        address: 'Sede Central Laboratorio',
        clinic_name: 'Atelier Antropometría',
        professional_license: '',
        isak_certification: '',
        specialty_tagline: '',
        assignedCount: 'Todos',
      });
    }
  }, [open, nutritionistId, identity?.email, permissions?.mode]);

  const strength = evaluatePasswordStrength(newPassword);

  const handleSave = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (isSuperAdmin) {
      return;
    }

    const trimmedNewPassword = newPassword.trim();
    const trimmedConfirmPassword = confirmPassword.trim();

    // Validate password fields ONLY when not in demo mode and a new password is entered
    if (!demoMode && (trimmedNewPassword || trimmedConfirmPassword)) {
      if (newPassword !== confirmPassword) {
        setErrorMsg(
          translate('profile.password_mismatch', {
            _: 'Las contraseñas nuevas no coinciden.',
          })
        );
        return;
      }
      if (!currentPassword.trim()) {
        setErrorMsg(
          translate('profile.current_password_required', {
            _: 'Debe ingresar su contraseña actual para confirmar el cambio de contraseña.',
          })
        );
        return;
      }
      if (strength.score < 40) {
        setErrorMsg(
          translate('profile.password_weak', {
            _: 'La nueva contraseña debe tener al menos 8 caracteres y combinar letras y números.',
          })
        );
        return;
      }
    }

    setSaving(true);
    try {
      await authProvider.updateNutritionistProfile({
        id: profileData.id,
        firstname: profileData.firstname,
        lastname: profileData.lastname,
        phone: profileData.phone,
        address: profileData.address,
        clinic_name: profileData.clinic_name,
        professional_license: profileData.professional_license,
        isak_certification: profileData.isak_certification,
        specialty_tagline: profileData.specialty_tagline,
        currentPassword: !demoMode && trimmedNewPassword ? currentPassword : undefined,
        newPassword: !demoMode && trimmedNewPassword ? trimmedNewPassword : undefined,
      });

      setSuccessMsg(
        translate('profile.save_success', {
          _: 'Perfil actualizado exitosamente.',
        })
      );
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      notify('profile.save_success', { type: 'success' });
      setTimeout(() => {
        onClose();
      }, 1500);
    } catch (err) {
      console.error('Error updating profile:', err);
      if (err.message === 'profile.current_password_invalid') {
        setErrorMsg(
          translate('profile.save_error', {
            _: 'Error: La contraseña actual ingresada es incorrecta.',
          })
        );
      } else {
        setErrorMsg(
          translate('profile.save_error', {
            _: 'Error al actualizar el perfil. Verifique su información.',
          })
        );
      }
    } finally {
      setSaving(false);
    }
  };

  const inputsDisabled = saving || isSuperAdmin;
  const passwordInputsDisabled = inputsDisabled || demoMode;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      aria-labelledby={titleId}
      maxWidth="sm"
      fullWidth
      slotProps={{
        paper: {
          component: 'form',
          onSubmit: handleSave,
          sx: {
            m: { xs: 1.5, sm: 3 },
            width: { xs: 'calc(100% - 24px)', sm: '100%' },
            maxHeight: { xs: 'calc(100% - 24px)', sm: 'calc(100% - 48px)' },
            backgroundColor: '#fcf9f4',
            border: '1px solid rgba(3, 37, 23, 0.25)',
            borderTop: '5px solid #032517',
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
              width: 42,
              height: 42,
              flexShrink: 0,
              borderRadius: '50%',
              backgroundColor: 'rgba(3, 37, 23, 0.08)',
              border: '1px solid #c29b38',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {isNutritionist ? (
              <LocalPharmacyIcon aria-hidden="true" sx={{ color: '#032517', fontSize: 22 }} />
            ) : (
              <ShieldIcon aria-hidden="true" sx={{ color: '#032517', fontSize: 22 }} />
            )}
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
                fontSize: { xs: '18px', sm: '20px' },
                lineHeight: 1.2,
                overflowWrap: 'anywhere',
              }}
            >
              {translate('profile.title', { _: 'Mi Perfil Profesional' })}
            </Typography>
            <Typography
              variant="caption"
              sx={{
                display: 'block',
                lineHeight: 1.35,
                mt: 0.25,
                fontFamily: "'Inter', sans-serif",
                color: 'rgba(3, 37, 23, 0.65)',
                fontSize: '11.5px',
              }}
            >
              {translate('profile.subtitle', { _: 'Gestión de Datos de Contacto y Seguridad' })}
            </Typography>
          </Box>
        </Box>

        <IconButton
          type="button"
          onClick={onClose}
          aria-label={translate('profile.close', { _: 'Cerrar' })}
          sx={{
            width: 36,
            height: 36,
            minWidth: 36,
            minHeight: 36,
            flexShrink: 0,
            color: 'rgba(3, 37, 23, 0.6)',
            '&:hover': { color: '#032517' },
          }}
        >
          <CloseIcon aria-hidden="true" fontSize="small" />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ px: { xs: 2, sm: 3 }, pt: 2, pb: 1, overflowY: 'auto' }}>
        {isSuperAdmin && (
          <Alert severity="info" sx={{ mb: 2, borderRadius: 1 }}>
            {translate('profile.super_admin_env_notice', {
              _: 'Las credenciales y datos del Super Administrador provienen de la configuración de entorno del servidor y no son editables desde este perfil.',
            })}
          </Alert>
        )}

        {demoMode && !isSuperAdmin && (
          <Alert severity="info" sx={{ mb: 2, borderRadius: 1 }}>
            {translate('profile.demo_mode_notice', {
              _: 'Está editando el perfil de demostración local. Sus cambios de membrete se verán reflejados de inmediato al descargar fichas PDF en esta sesión.',
            })}
          </Alert>
        )}

        {errorMsg && (
          <Alert id={errorAlertId} severity="error" sx={{ mb: 2, borderRadius: 1 }}>
            {errorMsg}
          </Alert>
        )}

        {successMsg && (
          <Alert role="status" severity="success" sx={{ mb: 2, borderRadius: 1 }}>
            {successMsg}
          </Alert>
        )}

        {/* Identity summary banner */}
        <Box
          sx={{
            backgroundColor: '#ffffff',
            border: '1px solid rgba(3, 37, 23, 0.12)',
            borderRadius: 1,
            p: 2,
            mb: 2.5,
            display: 'flex',
            flexWrap: 'wrap',
            gap: 2,
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <Box>
            <Typography
              variant="caption"
              sx={{
                fontFamily: "'JetBrains Mono', monospace",
                fontWeight: 700,
                color: 'rgba(3, 37, 23, 0.6)',
                letterSpacing: '0.08em',
                display: 'block',
              }}
            >
              {translate('profile.specialist_id', { _: 'ID DE ESPECIALISTA' })}
            </Typography>
            <Typography
              variant="body2"
              sx={{ fontFamily: "'JetBrains Mono', monospace", fontWeight: 700, color: '#032517' }}
            >
              #{profileData.id}
            </Typography>
          </Box>

          <Box>
            <Typography
              variant="caption"
              sx={{
                fontFamily: "'JetBrains Mono', monospace",
                fontWeight: 700,
                color: 'rgba(3, 37, 23, 0.6)',
                letterSpacing: '0.08em',
                display: 'block',
              }}
            >
              {translate('profile.role', { _: 'ROL ASIGNADO' })}
            </Typography>
            <Chip
              size="small"
              label={
                isNutritionist
                  ? translate('auth.role_nutritionist', { _: 'Especialista Nutricionista' })
                  : translate('auth.role_super_admin', { _: 'Super Administrador' })
              }
              sx={{
                backgroundColor: 'rgba(194, 155, 56, 0.15)',
                border: '1px solid #c29b38',
                color: '#032517',
                fontWeight: 600,
                fontSize: '11px',
              }}
            />
          </Box>

          <Box>
            <Typography
              variant="caption"
              sx={{
                fontFamily: "'JetBrains Mono', monospace",
                fontWeight: 700,
                color: 'rgba(3, 37, 23, 0.6)',
                letterSpacing: '0.08em',
                display: 'block',
              }}
            >
              {translate('profile.assigned_patients', { _: 'EXPEDIENTES' })}
            </Typography>
            <Typography
              variant="body2"
              sx={{ fontFamily: "'JetBrains Mono', monospace", fontWeight: 700, color: '#c29b38' }}
            >
              {profileData.assignedCount}
            </Typography>
          </Box>
        </Box>

        {/* Contact Details */}
        <Typography
          variant="subtitle2"
          sx={{
            fontFamily: "'EB Garamond', Georgia, serif",
            fontWeight: 700,
            fontSize: '16px',
            color: '#032517',
            mb: 1.5,
          }}
        >
          {translate('profile.contact_section_title', { _: 'Datos de Consulta & Contacto' })}
        </Typography>

        <Grid container spacing={2} sx={{ mb: 2.5 }}>
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField
              fullWidth
              size="small"
              name="firstname"
              autoComplete="given-name"
              label={translate('profile.firstname', { _: 'Nombre' })}
              value={profileData.firstname}
              onChange={(e) => setProfileData({ ...profileData, firstname: e.target.value })}
              disabled={inputsDisabled}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField
              fullWidth
              size="small"
              name="lastname"
              autoComplete="family-name"
              label={translate('profile.lastname', { _: 'Apellido' })}
              value={profileData.lastname}
              onChange={(e) => setProfileData({ ...profileData, lastname: e.target.value })}
              disabled={inputsDisabled}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField
              fullWidth
              size="small"
              name="email"
              type="email"
              autoComplete="email"
              label={translate('profile.email', { _: 'Correo Institucional' })}
              value={profileData.email}
              disabled
              slotProps={{
                htmlInput: {
                  inputMode: 'email',
                  spellCheck: false,
                  autoCapitalize: 'none',
                  autoCorrect: 'off',
                },
              }}
              helperText={translate('profile.email_helper', {
                _: 'El correo institucional es asignado por el laboratorio',
              })}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField
              fullWidth
              size="small"
              name="phone"
              type="tel"
              autoComplete="tel"
              label={translate('profile.phone', { _: 'Teléfono / WhatsApp' })}
              value={profileData.phone}
              onChange={(e) => setProfileData({ ...profileData, phone: e.target.value })}
              disabled={inputsDisabled}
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
              label={translate('profile.address', { _: 'Dirección de Consultorio' })}
              value={profileData.address}
              onChange={(e) => setProfileData({ ...profileData, address: e.target.value })}
              disabled={inputsDisabled}
            />
          </Grid>
        </Grid>

        <Divider sx={{ my: 2, borderColor: 'rgba(3, 37, 23, 0.15)' }} />

        {/* PDF Clinical Letterhead Section */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
          <BadgeOutlinedIcon aria-hidden="true" sx={{ color: '#c29b38', fontSize: 20 }} />
          <Typography
            variant="subtitle2"
            sx={{
              fontFamily: "'EB Garamond', Georgia, serif",
              fontWeight: 700,
              fontSize: '16px',
              color: '#032517',
            }}
          >
            {translate('profile.letterhead_section_title', {
              _: 'Membrete Clínico para Reportes PDF (Opcional)',
            })}
          </Typography>
        </Box>

        <Grid container spacing={2} sx={{ mb: 2.5 }}>
          <Grid size={{ xs: 12 }}>
            <TextField
              fullWidth
              size="small"
              name="clinic_name"
              autoComplete="organization"
              label={translate('profile.clinic_name', {
                _: 'Nombre del Consultorio / Clínica / Laboratorio',
              })}
              placeholder={translate('profile.clinic_name_placeholder', {
                _: 'ej: Laboratorio de Cineantropometría Aplicada',
              })}
              value={profileData.clinic_name}
              onChange={(e) => setProfileData({ ...profileData, clinic_name: e.target.value })}
              disabled={inputsDisabled}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField
              fullWidth
              size="small"
              name="professional_license"
              label={translate('profile.professional_license', {
                _: 'Registro / Matrícula Profesional',
              })}
              placeholder={translate('profile.professional_license_placeholder', {
                _: 'ej: MN-20489 / TP-48291',
              })}
              value={profileData.professional_license}
              onChange={(e) =>
                setProfileData({ ...profileData, professional_license: e.target.value })
              }
              disabled={inputsDisabled}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField
              fullWidth
              size="small"
              name="isak_certification"
              label={translate('profile.isak_certification', {
                _: 'Acreditación ISAK',
              })}
              placeholder="ej: ISAK Nivel 2"
              value={profileData.isak_certification}
              onChange={(e) =>
                setProfileData({ ...profileData, isak_certification: e.target.value })
              }
              disabled={inputsDisabled}
            />
          </Grid>
        </Grid>

        <Divider sx={{ my: 2, borderColor: 'rgba(3, 37, 23, 0.15)' }} />

        {/* Change Password */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
          <LockResetIcon aria-hidden="true" sx={{ color: '#c29b38', fontSize: 20 }} />
          <Typography
            variant="subtitle2"
            sx={{
              fontFamily: "'EB Garamond', Georgia, serif",
              fontWeight: 700,
              fontSize: '16px',
              color: '#032517',
            }}
          >
            {translate('profile.change_password_title', {
              _: 'Actualización Segura de Contraseña',
            })}
          </Typography>
        </Box>

        <Grid container spacing={2}>
          <Grid size={{ xs: 12 }}>
            <TextField
              fullWidth
              size="small"
              name="current-password"
              type="password"
              autoComplete="current-password"
              label={translate('profile.current_password', { _: 'Contraseña Actual' })}
              value={currentPassword}
              onChange={(e) => {
                setCurrentPassword(e.target.value);
                if (errorMsg) setErrorMsg('');
              }}
              disabled={passwordInputsDisabled}
              helperText={translate('profile.current_password_helper', {
                _: 'Requerida únicamente si desea cambiar la contraseña',
              })}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField
              fullWidth
              size="small"
              name="new-password"
              type="password"
              autoComplete="new-password"
              label={translate('profile.new_password', { _: 'Nueva Contraseña' })}
              value={newPassword}
              onChange={(e) => {
                setNewPassword(e.target.value);
                if (errorMsg) setErrorMsg('');
              }}
              disabled={passwordInputsDisabled}
            />
            {newPassword && (
              <Box sx={{ mt: 1 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                  <Typography
                    variant="caption"
                    sx={{ fontSize: '11px', color: 'rgba(3, 37, 23, 0.7)' }}
                  >
                    {translate('profile.password_strength', { _: 'Seguridad:' })}
                  </Typography>
                  <Typography
                    variant="caption"
                    sx={{ fontSize: '11px', fontWeight: 700, color: strength.color }}
                  >
                    {strength.label}
                  </Typography>
                </Box>
                <LinearProgress
                  variant="determinate"
                  value={strength.score}
                  aria-label={`${translate('profile.password_strength', { _: 'Seguridad:' })} ${strength.label}`}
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
              size="small"
              name="confirm-password"
              type="password"
              autoComplete="new-password"
              label={translate('profile.confirm_password', { _: 'Confirmar Nueva Contraseña' })}
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                if (errorMsg) setErrorMsg('');
              }}
              disabled={passwordInputsDisabled}
              error={Boolean(confirmPassword && newPassword !== confirmPassword)}
              helperText={
                confirmPassword && newPassword !== confirmPassword
                  ? translate('profile.password_mismatch', { _: 'Las contraseñas no coinciden' })
                  : ''
              }
            />
          </Grid>
        </Grid>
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
            minHeight: 38,
            m: '0 !important',
          },
        }}
      >
        <Button
          type="button"
          variant="outlined"
          onClick={onClose}
          disabled={saving}
          sx={{
            borderColor: 'rgba(3, 37, 23, 0.3)',
            color: '#032517',
            fontFamily: "'Inter', sans-serif",
            fontWeight: 600,
            textTransform: 'none',
          }}
        >
          {translate('profile.close', { _: 'Cerrar' })}
        </Button>

        <Button
          type="submit"
          variant="contained"
          disabled={inputsDisabled}
          startIcon={<SaveIcon />}
          sx={{
            backgroundColor: '#032517',
            color: '#fcf9f4',
            fontFamily: "'Inter', sans-serif",
            fontWeight: 700,
            textTransform: 'none',
            px: 3,
            '&:hover': {
              backgroundColor: '#1b3b2b',
            },
          }}
        >
          {saving
            ? translate('profile.saving', { _: 'Guardando...' })
            : translate('profile.save', { _: 'Guardar Cambios' })}
        </Button>
      </DialogActions>
    </Dialog>
  );
};
