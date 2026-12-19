import React from "react";
import {
  DateInput,
  NumberInput,
  SimpleForm,
  ReferenceInput,
  TextInput,
  Create,
  SaveButton,
  useTranslate,
  SelectInput,
  usePermissions,
  email,
} from "react-admin";
import { Typography, Box, Paper } from "@mui/material";
import PersonAddAlt1Icon from "@mui/icons-material/PersonAddAlt1";
import { Separator } from "../Separator/Separator";
import { createMeasurementValidators } from "../Measurements/MeasurementFormFields";

const decimalInputSlotProps = {
  htmlInput: { inputMode: "decimal" },
};

const responsiveFieldRowSx = {
  display: "flex",
  flexDirection: { xs: "column", md: "row" },
  width: "100%",
  gap: { xs: 1.5, md: 2 },
  mb: { xs: 1.5, md: 0 },
};

const responsiveFormSx = {
  width: "100%",
  maxWidth: "100%",
  minWidth: 0,
  boxSizing: "border-box",
  backgroundColor: "#fff",
  border: "1px solid rgba(3, 37, 23, 0.16)",
  borderLeft: "4px solid #1b3b2b",
  borderRadius: "2px",
  p: { xs: 2, sm: 3 },
  "& .MuiInputBase-input, & .MuiSelect-select": {
    fontSize: { xs: "16px", sm: "0.9375rem" },
  },
};

const UserCreateToolbar = () => (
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

export const UserCreate = (props) => {
  const translate = useTranslate();
  const { permissions } = usePermissions();
  const isNutritionist = permissions?.role === "nutritionist";
  const defaultValues =
    isNutritionist && permissions?.nutritionistId
      ? { nutritionist_id: permissions.nutritionistId }
      : {};

  const validators = React.useMemo(
    () => createMeasurementValidators(translate),
    [translate]
  );

  const transform = (data) => {
    if (isNutritionist && permissions?.nutritionistId) {
      return {
        ...data,
        nutritionist_id: permissions.nutritionistId,
      };
    }
    return data;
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
            {translate("user_show.title", { _: "Expediente del Atleta" })}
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
            {translate("user_list.subtitle", {
              _: "Catálogo Oficial de Expedientes Biométricos & Atletas",
            })}
          </Typography>
        </Box>
      </Paper>

      <Create component="div" transform={transform} {...props}>
        <SimpleForm
          defaultValues={defaultValues}
          toolbar={<UserCreateToolbar />}
          sx={responsiveFormSx}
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
            {translate("myroot.identity")}
          </Typography>
          <Box sx={responsiveFieldRowSx}>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <TextInput
                source="firstname"
                autoComplete="given-name"
                isRequired
                fullWidth
              />
            </Box>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <TextInput
                source="lastname"
                autoComplete="family-name"
                isRequired
                fullWidth
              />
            </Box>
          </Box>
          <Box sx={responsiveFieldRowSx}>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <SelectInput
                source="gender"
                fullWidth
                choices={[
                  { id: true, name: translate("myroot.male") },
                  { id: false, name: translate("myroot.female") },
                ]}
              />
            </Box>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <TextInput
                type="email"
                source="email"
                autoComplete="email"
                isRequired
                validate={[email()]}
                fullWidth
                slotProps={{
                  htmlInput: {
                    inputMode: "email",
                    spellCheck: false,
                    autoCapitalize: "none",
                    autoCorrect: "off",
                  },
                }}
              />
            </Box>
          </Box>
          <Box sx={responsiveFieldRowSx}>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <DateInput source="birthday" autoComplete="bday" fullWidth />
            </Box>
            {!isNutritionist && (
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <ReferenceInput
                  label={translate("resources.user.fields.nutritionist")}
                  source="nutritionist_id"
                  reference="nutritionist"
                  fullWidth
                />
              </Box>
            )}
          </Box>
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
            {translate("user_form.athletic_profile_and_targets", {
              _: "Perfil Deportivo & Metas Antropométricas por Defecto (Opcional)",
            })}
          </Typography>
          <Box sx={{ width: "100%", mb: { xs: 1.5, md: 0 } }}>
            <TextInput
              source="sport_discipline"
              label={translate("resources.user.fields.sport_discipline", {
                _: "Disciplina Deportiva",
              })}
              helperText={translate("user_form.sport_discipline_helper", {
                _: "Ej. Ciclismo de Ruta, Natación 100m, Triatlón, Atletismo Fondo",
              })}
              fullWidth
            />
          </Box>
          <Box sx={responsiveFieldRowSx}>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <NumberInput
                source="default_target_fat_pct"
                label={translate(
                  "resources.user.fields.default_target_fat_pct",
                  {
                    _: "% Grasa Objetivo por Defecto (%)",
                  }
                )}
                validate={validators.targetFatPct}
                slotProps={decimalInputSlotProps}
                helperText="3–45 %"
                fullWidth
              />
            </Box>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <NumberInput
                source="default_target_imc"
                label={translate("resources.user.fields.default_target_imc", {
                  _: "IMC Objetivo por Defecto (kg/m²)",
                })}
                validate={validators.targetImc}
                slotProps={decimalInputSlotProps}
                helperText="15–40 kg/m²"
                fullWidth
              />
            </Box>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <NumberInput
                source="default_target_weight"
                label={translate(
                  "resources.user.fields.default_target_weight",
                  {
                    _: "Peso Objetivo por Defecto (kg)",
                  }
                )}
                validate={validators.targetWeight}
                slotProps={decimalInputSlotProps}
                helperText="20–250 kg"
                fullWidth
              />
            </Box>
          </Box>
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
            {translate("myroot.addressAndPhone")}
          </Typography>
          <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5, width: "100%" }}>
            <TextInput
              source="address"
              autoComplete="street-address"
              multiline
              minRows={2}
              fullWidth
              helperText={false}
            />
            <TextInput
              type="tel"
              source="phone"
              autoComplete="tel"
              fullWidth
              helperText={false}
              slotProps={{
                htmlInput: {
                  inputMode: "tel",
                },
              }}
            />
          </Box>
        </SimpleForm>
      </Create>
    </Box>
  );
};
