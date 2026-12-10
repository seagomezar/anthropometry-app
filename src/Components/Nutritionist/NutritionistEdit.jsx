import React from "react";
import {
  Edit,
  SimpleForm,
  TextInput,
  PasswordInput,
  useTranslate,
} from "react-admin";
import { Box, Typography, Paper, Grid, FormControl } from "@mui/material";
import ManageAccountsIcon from "@mui/icons-material/ManageAccounts";
import { Separator } from "../Separator/Separator";
import { hashPassword } from "../../Utils/cryptoUtils";

const CleanFormControl = React.forwardRef(function CleanFormControl(
  {
    InputProps: _InputProps,
    inputProps: _inputProps,
    InputLabelProps: _InputLabelProps,
    SelectProps: _SelectProps,
    FormHelperTextProps: _FormHelperTextProps,
    ownerState: _ownerState,
    ...rest
  },
  ref
) {
  return <FormControl ref={ref} {...rest} />;
});
const muiV9InputSlots = { root: CleanFormControl };

export const NutritionistEdit = (props) => {
  const translate = useTranslate();

  const validateForm = (values) => {
    const errors = {};
    const newPassword = (values.new_password || "").trim();
    const confirmPassword = (values.confirm_password || "").trim();

    if (newPassword || confirmPassword) {
      if (values.new_password !== values.confirm_password) {
        errors.confirm_password = translate("profile.password_mismatch", {
          _: "Las contraseñas nuevas no coinciden.",
        });
      }
    }
    return errors;
  };

  const transform = async (data) => {
    const payload = { ...data };
    const nextPassword = (payload.new_password || "").trim();
    delete payload.new_password;
    delete payload.confirm_password;

    if (nextPassword) {
      payload.password = await hashPassword(nextPassword);
    }
    return payload;
  };

  return (
    <Box
      sx={{
        p: { xs: 1, sm: 3 },
        width: "100%",
        maxWidth: 800,
        minWidth: 0,
        boxSizing: "border-box",
        margin: "0 auto",
      }}
    >
      <Paper
        elevation={0}
        sx={{
          p: { xs: 2, md: 2.5 },
          mb: 3,
          width: "100%",
          maxWidth: "100%",
          minWidth: 0,
          boxSizing: "border-box",
          backgroundColor: "#faf7f2",
          border: "1px solid rgba(3, 37, 23, 0.18)",
          borderTop: "4px solid #c29b38",
          borderRadius: "2px",
          display: "flex",
          alignItems: "center",
          gap: 2,
        }}
      >
        <Box
          sx={{
            width: 48,
            height: 48,
            flexShrink: 0,
            borderRadius: "50%",
            backgroundColor: "#1b3b2b",
            color: "#fed269",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            border: "2px solid #c29b38",
          }}
        >
          <ManageAccountsIcon aria-hidden="true" fontSize="medium" />
        </Box>
        <Box sx={{ minWidth: 0 }}>
          <Typography
            variant="h5"
            sx={{
              fontFamily: "'EB Garamond', Georgia, serif",
              fontWeight: 700,
              color: "#032517",
              letterSpacing: "-0.01em",
              lineHeight: 1.2,
              overflowWrap: "anywhere",
            }}
          >
            {translate("nutritionist_form.edit_title", {
              _: "Editar Ficha de Especialista",
            })}
          </Typography>
          <Typography
            variant="caption"
            sx={{
              fontFamily: "'Inter', sans-serif",
              color: "#424843",
              textTransform: "uppercase",
              letterSpacing: "0.08em",
              fontSize: "11px",
              display: "block",
              mt: 0.3,
              overflowWrap: "anywhere",
            }}
          >
            {translate("nutritionist_list.subtitle", {
              _: "Colegio de Antropometristas & Nutricionistas del Laboratorio",
            })}
          </Typography>
        </Box>
      </Paper>

      <Edit component="div" mutationMode="pessimistic" transform={transform} {...props}>
        <SimpleForm
          validate={validateForm}
          sx={{
            width: "100%",
            maxWidth: "100%",
            minWidth: 0,
            boxSizing: "border-box",
            backgroundColor: "#fff",
            border: "1px solid rgba(3, 37, 23, 0.16)",
            borderLeft: "4px solid #c29b38",
            borderRadius: "2px",
            p: { xs: 2, sm: 3 },
          }}
        >
          <Typography
            variant="subtitle1"
            sx={{
              fontFamily: "'EB Garamond', Georgia, serif",
              fontWeight: 700,
              color: "#032517",
              fontSize: "17px",
              mb: 1.5,
            }}
          >
            {translate("myroot.identity", { _: "Identidad del Profesional" })}
          </Typography>

          <Grid container spacing={2} sx={{ width: "100%" }}>
            <Grid size={{ xs: 12, md: 6 }} sx={{ minWidth: 0 }}>
              <TextInput
                source="firstname"
                autoComplete="given-name"
                fullWidth
                slots={muiV9InputSlots}
                label={translate("resources.nutritionist.fields.firstname", {
                  _: "Nombre",
                })}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }} sx={{ minWidth: 0 }}>
              <TextInput
                source="lastname"
                autoComplete="family-name"
                fullWidth
                slots={muiV9InputSlots}
                label={translate("resources.nutritionist.fields.lastname", {
                  _: "Apellido",
                })}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }} sx={{ minWidth: 0 }}>
              <TextInput
                type="email"
                source="email"
                autoComplete="email"
                fullWidth
                slots={muiV9InputSlots}
                slotProps={{
                  htmlInput: {
                    inputMode: "email",
                    spellCheck: false,
                    autoCapitalize: "none",
                    autoCorrect: "off",
                  },
                }}
                label={translate("resources.nutritionist.fields.email", {
                  _: "Correo Electrónico",
                })}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }} sx={{ minWidth: 0 }}>
              <TextInput
                type="tel"
                source="phone"
                autoComplete="tel"
                fullWidth
                slots={muiV9InputSlots}
                slotProps={{
                  htmlInput: {
                    inputMode: "tel",
                  },
                }}
                label={translate("resources.nutritionist.fields.phone", {
                  _: "Teléfono",
                })}
              />
            </Grid>
            <Grid size={{ xs: 12 }}>
              <TextInput
                source="address"
                autoComplete="street-address"
                multiline
                fullWidth
                slots={muiV9InputSlots}
                label={translate("resources.nutritionist.fields.address", {
                  _: "Dirección",
                })}
              />
            </Grid>
          </Grid>

          <Separator />

          <Typography
            variant="subtitle1"
            sx={{
              fontFamily: "'EB Garamond', Georgia, serif",
              fontWeight: 700,
              color: "#032517",
              fontSize: "17px",
              mb: 1.5,
            }}
          >
            {translate("nutritionist_form.reset_password_title", {
              _: "Restablecer Contraseña (Opcional)",
            })}
          </Typography>

          <Grid container spacing={2} sx={{ width: "100%" }}>
            <Grid size={{ xs: 12, md: 6 }} sx={{ minWidth: 0 }}>
              <PasswordInput
                source="new_password"
                autoComplete="new-password"
                fullWidth
                slots={muiV9InputSlots}
                label={translate("profile.new_password", {
                  _: "Nueva Contraseña",
                })}
                helperText={translate("nutritionist_form.reset_password_help", {
                  _: "Deje en blanco para conservar la contraseña actual.",
                })}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }} sx={{ minWidth: 0 }}>
              <PasswordInput
                source="confirm_password"
                autoComplete="new-password"
                fullWidth
                slots={muiV9InputSlots}
                label={translate("profile.confirm_password", {
                  _: "Confirmar Nueva Contraseña",
                })}
              />
            </Grid>
          </Grid>
        </SimpleForm>
      </Edit>
    </Box>
  );
};
