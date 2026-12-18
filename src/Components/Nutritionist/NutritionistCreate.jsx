import React from "react";
import {
  SimpleForm,
  TextInput,
  PasswordInput,
  Create,
  SaveButton,
  useTranslate,
  required,
} from "react-admin";
import { Box, Typography, Paper, Grid, FormControl } from "@mui/material";
import PersonAddAlt1Icon from "@mui/icons-material/PersonAddAlt1";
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

const NutritionistCreateToolbar = () => (
  <Box
    sx={{
      mt: 2.5,
      pt: 2,
      width: "100%",
      borderTop: "1px solid rgba(3, 37, 23, 0.14)",
      display: "flex",
      justifyContent: { xs: "stretch", sm: "flex-start" },
    }}
  >
    <SaveButton
      sx={{
        width: { xs: "100%", sm: "auto" },
        minHeight: { xs: 48, sm: 42 },
        px: 3.5,
      }}
    />
  </Box>
);

export const NutritionistCreate = (props) => {
  const translate = useTranslate();

  const transform = async (data) => {
    const payload = { ...data };
    if (payload.password) {
      payload.password = await hashPassword(payload.password);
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
          borderTop: "4px solid #1b3b2b",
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
          <PersonAddAlt1Icon fontSize="medium" />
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
            {translate("auth.create_specialist", {
              _: "Registrar Nuevo Especialista",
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

      <Create component="div" transform={transform} {...props}>
        <SimpleForm
          toolbar={<NutritionistCreateToolbar />}
          sx={{
            width: "100%",
            maxWidth: "100%",
            minWidth: 0,
            boxSizing: "border-box",
            backgroundColor: "#fff",
            border: "1px solid rgba(3, 37, 23, 0.16)",
            borderLeft: "4px solid #1b3b2b",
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
                validate={required()}
                fullWidth
                slots={muiV9InputSlots}
                label={translate("resources.nutritionist.fields.firstname", {
                  _: "Nombre(s)",
                })}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }} sx={{ minWidth: 0 }}>
              <TextInput
                source="lastname"
                autoComplete="family-name"
                validate={required()}
                fullWidth
                slots={muiV9InputSlots}
                label={translate("resources.nutritionist.fields.lastname", {
                  _: "Apellido(s)",
                })}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }} sx={{ minWidth: 0 }}>
              <TextInput
                type="email"
                source="email"
                autoComplete="email"
                validate={required()}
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
                  _: "Correo Electrónico Oficial",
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
                  _: "Teléfono / Contacto",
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
                  _: "Dirección de Consulta o Despacho",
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
            {translate("myroot.password", { _: "Credenciales de Acceso" })}
          </Typography>

          <Grid container spacing={2} sx={{ width: "100%" }}>
            <Grid size={{ xs: 12, md: 6 }} sx={{ minWidth: 0 }}>
              <PasswordInput
                source="password"
                autoComplete="new-password"
                validate={required()}
                fullWidth
                slots={muiV9InputSlots}
                label={translate("nutritionist_form.initial_password", {
                  _: "Contraseña Inicial",
                })}
                helperText={translate("nutritionist_form.initial_password_help", {
                  _: "El especialista utilizará esta contraseña para ingresar a su cuaderno de pacientes.",
                })}
              />
            </Grid>
          </Grid>
        </SimpleForm>
      </Create>
    </Box>
  );
};
