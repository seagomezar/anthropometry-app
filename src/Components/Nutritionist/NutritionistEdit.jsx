import React from "react";
import {
  Edit,
  SimpleForm,
  TextInput,
  PasswordInput,
  SaveButton,
  DeleteButton,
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

const NutritionistEditToolbar = () => (
  <Box
    sx={{
      mt: 2.5,
      pt: 2,
      width: "100%",
      borderTop: "1px solid rgba(3, 37, 23, 0.14)",
      display: "flex",
      flexDirection: { xs: "column", sm: "row" },
      justifyContent: "space-between",
      alignItems: { xs: "stretch", sm: "center" },
      gap: 1.5,
    }}
  >
    <SaveButton
      sx={{
        width: { xs: "100%", sm: "auto" },
        minHeight: { xs: 48, sm: 42 },
        px: 3.5,
      }}
    />
    <DeleteButton
      sx={{
        width: { xs: "100%", sm: "auto" },
        minHeight: { xs: 48, sm: 42 },
      }}
    />
  </Box>
);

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
        p: { xs: 0.75, sm: 3 },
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
          p: { xs: 1.75, sm: 2.5 },
          mb: { xs: 2, sm: 3 },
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
          gap: 1.75,
        }}
      >
        <Box
          aria-hidden="true"
          sx={{
            width: { xs: 42, sm: 48 },
            height: { xs: 42, sm: 48 },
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
          <ManageAccountsIcon fontSize="medium" />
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
              fontSize: { xs: "20px", sm: "24px" },
              overflowWrap: "anywhere",
            }}
          >
            {translate("nutritionist_form.edit_title", {
              _: "Editar Ficha de Especialista",
            })}
          </Typography>
          <Typography
            variant="body2"
            sx={{
              fontFamily: "'Inter', sans-serif",
              color: "#424843",
              fontSize: "13px",
              mt: 0.25,
              overflowWrap: "anywhere",
            }}
          >
            {translate("nutritionist_list.subtitle", {
              _: "Colegio de Antropometristas & Nutricionistas del Laboratorio",
            })}
          </Typography>
        </Box>
      </Paper>

      <Edit
        actions={false}
        component="div"
        mutationMode="pessimistic"
        transform={transform}
        {...props}
      >
        <SimpleForm
          toolbar={<NutritionistEditToolbar />}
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
            "& .MuiInputBase-input": {
              fontSize: { xs: "16px", sm: "0.9375rem" },
            },
            "& .MuiIconButton-root": {
              minWidth: { xs: 48, sm: 36 },
              minHeight: { xs: 48, sm: 36 },
            },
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
