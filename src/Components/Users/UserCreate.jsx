import React from "react";
import {
  DateInput,
  NumberInput,
  SimpleForm,
  ReferenceInput,
  TextInput,
  Create,
  useTranslate,
  SelectInput,
  usePermissions,
} from "react-admin";
import { Typography, Box, Paper } from "@mui/material";
import PersonAddAlt1Icon from "@mui/icons-material/PersonAddAlt1";
import { Separator } from "../Separator/Separator";
import { createMeasurementValidators } from "../Measurements/MeasurementFormFields";

const decimalInputSlotProps = {
  htmlInput: { inputMode: "decimal" },
};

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
          borderTop: "4px solid #1b3b2b",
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
          <PersonAddAlt1Icon aria-hidden="true" fontSize="medium" />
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
            {translate("user_show.title", { _: "Expediente del Atleta" })}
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
            {translate("user_list.subtitle", {
              _: "Catálogo Oficial de Expedientes Biométricos & Atletas",
            })}
          </Typography>
        </Box>
      </Paper>

      <Create component="div" transform={transform} {...props}>
        <SimpleForm
          defaultValues={defaultValues}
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
            {translate("myroot.identity")}
          </Typography>
          <Box sx={{ display: { xs: "block", md: "flex" }, width: "100%", gap: 2 }}>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <TextInput
                source="firstname"
                autoComplete="given-name"
                isRequired
                fullWidth
              />
            </Box>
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
          </Box>
          <Box sx={{ display: { xs: "block", md: "flex" }, width: "100%", gap: 2 }}>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <TextInput
                source="lastname"
                autoComplete="family-name"
                isRequired
                fullWidth
              />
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
          <Box sx={{ display: { xs: "block", md: "flex" }, width: "100%", gap: 2 }}>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <TextInput
                type="email"
                source="email"
                autoComplete="email"
                isRequired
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
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <DateInput source="birthday" autoComplete="bday" fullWidth />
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
            {translate("user_form.athletic_profile_and_targets", {
              _: "Perfil Deportivo & Metas Antropométricas por Defecto (Opcional)",
            })}
          </Typography>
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
          <Box sx={{ display: { xs: "block", md: "flex" }, width: "100%", gap: 2 }}>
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
          <TextInput
            source="address"
            autoComplete="street-address"
            multiline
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
        </SimpleForm>
      </Create>
    </Box>
  );
};
