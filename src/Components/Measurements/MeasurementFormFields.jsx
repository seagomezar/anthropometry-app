import React from "react";
import {
  DateInput,
  NumberInput,
  ReferenceInput,
  TextInput,
  useTranslate,
  AutocompleteInput,
  usePermissions,
} from "react-admin";
import { Box, Typography, Paper } from "@mui/material";
import StraightenIcon from "@mui/icons-material/Straighten";
import FitnessCenterIcon from "@mui/icons-material/FitnessCenter";
import ScienceIcon from "@mui/icons-material/Science";
import AssignmentIcon from "@mui/icons-material/Assignment";
import LocalPharmacyIcon from "@mui/icons-material/LocalPharmacy";
import { useFeaturePreferences } from "../../config/features";
import { VoiceAssistantDock } from "./VoiceAssistant/VoiceAssistantDock";

export const filterToQuery = (searchText) =>
  searchText ? { "sport@_ilike": searchText } : {};

export const userToQuery = (searchText) =>
  searchText ? { "firstname@_ilike": searchText } : {};

const isEmptyValue = (value) =>
  value === null || value === undefined || value === "";

const numericHtmlInputSlotProps = {
  htmlInput: { inputMode: "numeric" },
};

const decimalHtmlInputSlotProps = {
  htmlInput: { inputMode: "decimal" },
};

const decimalParaclinicalSlotProps = {
  htmlInput: {
    inputMode: "decimal",
    spellCheck: false,
    autoCorrect: "off",
  },
};

const codeParaclinicalSlotProps = {
  htmlInput: {
    spellCheck: false,
    autoCorrect: "off",
  },
};

export const createMeasurementValidators = (translate) => {
  const t =
    typeof translate === "function"
      ? translate
      : (_key, opts) => opts?._ ?? _key;

  return {
    weight: (value) => {
      if (isEmptyValue(value)) return undefined;
      const num = Number(value);
      if (Number.isNaN(num) || num < 10 || num > 350) {
        return t("measurement_form.validation.weight_range", {
          _: "El peso corporal debe estar entre 10 y 350 kg.",
        });
      }
      return undefined;
    },
    height: (value) => {
      if (isEmptyValue(value)) return undefined;
      const num = Number(value);
      if (!Number.isNaN(num) && num > 0 && num < 3) {
        return t("measurement_form.validation.height_meters", {
          _: "Ingrese la estatura en centímetros (ej. 175), no en metros (rango válido: 50–260 cm).",
        });
      }
      if (Number.isNaN(num) || num < 50 || num > 260) {
        return t("measurement_form.validation.height_range", {
          _: "La estatura debe estar entre 50 y 260 cm (ej. 175 cm, no en metros).",
        });
      }
      return undefined;
    },
    skinfold: (value) => {
      if (isEmptyValue(value)) return undefined;
      const num = Number(value);
      if (Number.isNaN(num) || num < 0 || num > 100) {
        return t("measurement_form.validation.skinfold_range", {
          _: "El pliegue cutáneo debe estar entre 0 y 100 mm.",
        });
      }
      return undefined;
    },
    perimeter: (value) => {
      if (isEmptyValue(value)) return undefined;
      const num = Number(value);
      if (Number.isNaN(num) || num < 5 || num > 250) {
        return t("measurement_form.validation.perimeter_range", {
          _: "El perímetro corporal debe estar entre 5 y 250 cm.",
        });
      }
      return undefined;
    },
    diameter: (value) => {
      if (isEmptyValue(value)) return undefined;
      const num = Number(value);
      if (Number.isNaN(num) || num < 1 || num > 60) {
        return t("measurement_form.validation.diameter_range", {
          _: "El diámetro óseo debe estar entre 1 y 60 cm.",
        });
      }
      return undefined;
    },
    fitnessLevel: (value) => {
      if (isEmptyValue(value)) return undefined;
      const num = Number(value);
      if (Number.isNaN(num) || num < 0) {
        return t("measurement_form.validation.fitness_level_min", {
          _: "El nivel de condición física debe ser mayor o igual a 0.",
        });
      }
      return undefined;
    },
  };
};

const SectionCard = ({ title, icon: Icon, children }) => (
  <Paper
    elevation={0}
    sx={{
      p: { xs: 1.75, sm: 2.5 },
      mb: 2.5,
      width: "100%",
      maxWidth: "100%",
      minWidth: 0,
      boxSizing: "border-box",
      backgroundColor: "#fff",
      border: "1px solid rgba(3, 37, 23, 0.16)",
      borderLeft: "4px solid #1b3b2b",
      borderRadius: "2px",
    }}
  >
    <Box
      sx={{
        display: "flex",
        alignItems: "center",
        gap: 1.5,
        mb: 2,
        pb: 1,
        minWidth: 0,
        borderBottom: "1px solid rgba(3, 37, 23, 0.1)",
      }}
    >
      {Icon && <Icon aria-hidden="true" sx={{ color: "#c29b38", fontSize: "20px", flexShrink: 0 }} />}
      <Typography
        variant="subtitle1"
        sx={{
          fontFamily: "'EB Garamond', Georgia, serif",
          fontWeight: 700,
          color: "#032517",
          fontSize: "17px",
          letterSpacing: "0.02em",
          overflowWrap: "anywhere",
        }}
      >
        {title}
      </Typography>
    </Box>
    {children}
  </Paper>
);

export const MeasurementFormFields = () => {
  const translate = useTranslate();
  const { permissions } = usePermissions();
  const { isFeatureEnabled } = useFeaturePreferences();
  const voiceAssistantEnabled = isFeatureEnabled("voice_assistant");
  const isNutritionist = permissions?.role === "nutritionist";
  const userFilter =
    isNutritionist && permissions?.nutritionistId
      ? { nutritionist_id: permissions.nutritionistId }
      : undefined;

  const validators = React.useMemo(
    () => createMeasurementValidators(translate),
    [translate]
  );

  return (
    <Box
      sx={{
        width: "100%",
        maxWidth: 860,
        margin: "0 auto",
      }}
    >
      {voiceAssistantEnabled && <VoiceAssistantDock />}
      {/* Section A: Administrative & Baseline Ledger */}
      <SectionCard
        title={translate("measurement_form.section_a", {
          _: "Sección A: Datos Administrativos & Generales",
        })}
        icon={AssignmentIcon}
      >
        <Box sx={{ display: { xs: "block", md: "flex" }, gap: 2, mb: 1.5 }}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <ReferenceInput
              source="user_id"
              reference="user"
              filter={userFilter}
              fullWidth
            >
              <AutocompleteInput
                filterToQuery={userToQuery}
                optionText={(r) =>
                  r ? `${r.firstname || ""} ${r.lastname || ""}`.trim() : ""
                }
              />
            </ReferenceInput>
          </Box>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <ReferenceInput
              source="referenced_somatotype_id"
              reference="referenced_somatotype"
              fullWidth
            >
              <AutocompleteInput filterToQuery={filterToQuery} />
            </ReferenceInput>
          </Box>
        </Box>

        <Box sx={{ display: { xs: "block", md: "flex" }, gap: 2, mb: 1.5 }}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <NumberInput
              source="control"
              step={1}
              slotProps={numericHtmlInputSlotProps}
              fullWidth
            />
          </Box>
          {!isNutritionist && (
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <ReferenceInput
                source="nutritionist_id"
                reference="nutritionist"
                fullWidth
              />
            </Box>
          )}
        </Box>

        <Box sx={{ display: { xs: "block", md: "flex" }, gap: 2, mb: 1.5 }}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <TextInput source="training_period" fullWidth />
          </Box>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <DateInput source="evaluation_date" fullWidth />
          </Box>
        </Box>

        <Box sx={{ mb: 1.5 }}>
          <TextInput source="notes" fullWidth multiline rows={2} />
        </Box>

        <Box sx={{ display: { xs: "block", md: "flex" }, gap: 2 }}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <NumberInput
              source="weight"
              validate={validators.weight}
              slotProps={decimalHtmlInputSlotProps}
              fullWidth
            />
          </Box>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <NumberInput
              source="height"
              validate={validators.height}
              slotProps={decimalHtmlInputSlotProps}
              fullWidth
            />
          </Box>
        </Box>
      </SectionCard>

      {/* Section B: Skinfolds */}
      <SectionCard
        title={translate("measurement_form.section_b", {
          _: "Sección B: Pliegues Cutáneos Caliper (mm)",
        })}
        icon={StraightenIcon}
      >
        <Box sx={{ display: { xs: "block", md: "flex" }, gap: 2, mb: 1.5 }}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <NumberInput
              source="plg_triceps"
              validate={validators.skinfold}
              slotProps={decimalHtmlInputSlotProps}
              fullWidth
            />
          </Box>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <NumberInput
              source="plg_bicep"
              validate={validators.skinfold}
              slotProps={decimalHtmlInputSlotProps}
              fullWidth
            />
          </Box>
        </Box>
        <Box sx={{ display: { xs: "block", md: "flex" }, gap: 2, mb: 1.5 }}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <NumberInput
              source="plg_subscapular"
              validate={validators.skinfold}
              slotProps={decimalHtmlInputSlotProps}
              fullWidth
            />
          </Box>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <NumberInput
              source="plg_suprailiac"
              validate={validators.skinfold}
              slotProps={decimalHtmlInputSlotProps}
              fullWidth
            />
          </Box>
        </Box>
        <Box sx={{ display: { xs: "block", md: "flex" }, gap: 2, mb: 1.5 }}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <NumberInput
              source="plg_supraspinal"
              validate={validators.skinfold}
              slotProps={decimalHtmlInputSlotProps}
              fullWidth
            />
          </Box>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <NumberInput
              source="plg_abdominal"
              validate={validators.skinfold}
              slotProps={decimalHtmlInputSlotProps}
              fullWidth
            />
          </Box>
        </Box>
        <Box sx={{ display: { xs: "block", md: "flex" }, gap: 2, mb: 1.5 }}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <NumberInput
              source="plg_thigh"
              validate={validators.skinfold}
              slotProps={decimalHtmlInputSlotProps}
              fullWidth
            />
          </Box>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <NumberInput
              source="plg_calf"
              validate={validators.skinfold}
              slotProps={decimalHtmlInputSlotProps}
              fullWidth
            />
          </Box>
        </Box>
        <Box sx={{ display: { xs: "block", md: "flex" }, gap: 2 }}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <NumberInput
              source="plg_chest"
              validate={validators.skinfold}
              slotProps={decimalHtmlInputSlotProps}
              fullWidth
            />
          </Box>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <NumberInput
              source="plg_armpit"
              validate={validators.skinfold}
              slotProps={decimalHtmlInputSlotProps}
              fullWidth
            />
          </Box>
        </Box>
      </SectionCard>

      {/* Section C: Perimeters */}
      <SectionCard
        title={translate("measurement_form.section_c", {
          _: "Sección C: Perímetros Corporales (cm)",
        })}
        icon={FitnessCenterIcon}
      >
        <Box sx={{ display: { xs: "block", md: "flex" }, gap: 2, mb: 1.5 }}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <NumberInput
              source="prm_arm"
              validate={validators.perimeter}
              slotProps={decimalHtmlInputSlotProps}
              fullWidth
            />
          </Box>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <NumberInput
              source="prm_arm_contracted"
              validate={validators.perimeter}
              slotProps={decimalHtmlInputSlotProps}
              fullWidth
            />
          </Box>
        </Box>
        <Box sx={{ display: { xs: "block", md: "flex" }, gap: 2, mb: 1.5 }}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <NumberInput
              source="prm_wrist"
              validate={validators.perimeter}
              slotProps={decimalHtmlInputSlotProps}
              fullWidth
            />
          </Box>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <NumberInput
              source="prm_waist"
              validate={validators.perimeter}
              slotProps={decimalHtmlInputSlotProps}
              fullWidth
            />
          </Box>
        </Box>
        <Box sx={{ display: { xs: "block", md: "flex" }, gap: 2, mb: 1.5 }}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <NumberInput
              source="prm_hip"
              validate={validators.perimeter}
              slotProps={decimalHtmlInputSlotProps}
              fullWidth
            />
          </Box>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <NumberInput
              source="prm_calf"
              validate={validators.perimeter}
              slotProps={decimalHtmlInputSlotProps}
              fullWidth
            />
          </Box>
        </Box>
        <Box sx={{ display: { xs: "block", md: "flex" }, gap: 2 }}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <NumberInput
              source="prm_chest"
              validate={validators.perimeter}
              slotProps={decimalHtmlInputSlotProps}
              fullWidth
            />
          </Box>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <NumberInput
              source="prm_thigh"
              validate={validators.perimeter}
              slotProps={decimalHtmlInputSlotProps}
              fullWidth
            />
          </Box>
        </Box>
      </SectionCard>

      {/* Section D: Diameters */}
      <SectionCard
        title={translate("measurement_form.section_d", {
          _: "Sección D: Diámetros Óseos (cm)",
        })}
        icon={StraightenIcon}
      >
        <Box sx={{ display: { xs: "block", md: "flex" }, gap: 2, mb: 1.5 }}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <NumberInput
              source="dm_elbow"
              validate={validators.diameter}
              slotProps={decimalHtmlInputSlotProps}
              fullWidth
            />
          </Box>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <NumberInput
              source="dm_knee"
              validate={validators.diameter}
              slotProps={decimalHtmlInputSlotProps}
              fullWidth
            />
          </Box>
        </Box>
        <Box sx={{ display: { xs: "block", md: "flex" }, gap: 2 }}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <NumberInput
              source="dm_wrist"
              validate={validators.diameter}
              slotProps={decimalHtmlInputSlotProps}
              fullWidth
            />
          </Box>
          <Box sx={{ flex: 1 }} />
        </Box>
      </SectionCard>

      {/* Section E: Somatotype & Coordenadas */}
      <SectionCard
        title={translate("measurement_form.section_e", {
          _: "Sección E: Coordenadas & Condición Física",
        })}
        icon={ScienceIcon}
      >
        <Box sx={{ display: { xs: "block", md: "flex" }, gap: 2, mb: 1.5 }}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <NumberInput
              source="x"
              slotProps={decimalHtmlInputSlotProps}
              fullWidth
              helperText="Coordenada X Somatotipo (opcional si calcula automático)"
            />
          </Box>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <NumberInput
              source="y"
              slotProps={decimalHtmlInputSlotProps}
              fullWidth
              helperText="Coordenada Y Somatotipo (opcional si calcula automático)"
            />
          </Box>
        </Box>
        <Box sx={{ display: { xs: "block", md: "flex" }, gap: 2 }}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <NumberInput
              source="fitness_level"
              validate={validators.fitnessLevel}
              slotProps={numericHtmlInputSlotProps}
              fullWidth
            />
          </Box>
          <Box sx={{ flex: 1 }} />
        </Box>
      </SectionCard>

      {/* Section F: Exámenes Paraclínicos (Opcionales) */}
      <SectionCard
        title={translate("measurement_form.section_f", {
          _: "Sección F: Exámenes Paraclínicos & Laboratorio (Opcionales)",
        })}
        icon={LocalPharmacyIcon}
      >
        <Typography
          variant="caption"
          sx={{
            display: "block",
            mb: 2,
            p: 1.2,
            backgroundColor: "#faf7f2",
            border: "1px dashed rgba(194, 155, 56, 0.6)",
            borderRadius: "2px",
            color: "#775a00",
            fontFamily: "'Inter', sans-serif",
            fontSize: "12px",
          }}
        >
          {translate("measurement_form.paraclinicals_notice", {
            _: "Nota clínica: Todos los exámenes paraclínicos son opcionales. Diligencie únicamente aquellos disponibles si el paciente cuenta con análisis de laboratorio recientes.",
          })}
        </Typography>

        <Box sx={{ display: { xs: "block", md: "flex" }, gap: 2, mb: 1.5 }}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <TextInput
              source="blood_pressure"
              slotProps={codeParaclinicalSlotProps}
              fullWidth
              helperText="Presión Arterial (Ej: 120/80 mmHg)"
            />
          </Box>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <TextInput
              source="glucose"
              slotProps={decimalParaclinicalSlotProps}
              fullWidth
              helperText="Glucosa en ayunas (mg/dL)"
            />
          </Box>
        </Box>

        <Box sx={{ display: { xs: "block", md: "flex" }, gap: 2, mb: 1.5 }}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <TextInput
              source="hba1c"
              slotProps={decimalParaclinicalSlotProps}
              fullWidth
              helperText="Hemoglobina Glicosilada (%)"
            />
          </Box>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <TextInput
              source="hemoglobin"
              slotProps={decimalParaclinicalSlotProps}
              fullWidth
              helperText="Hemoglobina / Hematocrito (g/dL)"
            />
          </Box>
        </Box>

        <Box sx={{ display: { xs: "block", md: "flex" }, gap: 2, mb: 1.5 }}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <TextInput
              source="cholesterol_total"
              slotProps={decimalParaclinicalSlotProps}
              fullWidth
              helperText="Colesterol Total (mg/dL)"
            />
          </Box>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <TextInput
              source="cholesterol_hdl"
              slotProps={decimalParaclinicalSlotProps}
              fullWidth
              helperText="Colesterol HDL (mg/dL)"
            />
          </Box>
        </Box>

        <Box sx={{ display: { xs: "block", md: "flex" }, gap: 2, mb: 1.5 }}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <TextInput
              source="cholesterol_ldl"
              slotProps={decimalParaclinicalSlotProps}
              fullWidth
              helperText="Colesterol LDL (mg/dL)"
            />
          </Box>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <TextInput
              source="triglycerides"
              slotProps={decimalParaclinicalSlotProps}
              fullWidth
              helperText="Triglicéridos (mg/dL)"
            />
          </Box>
        </Box>

        <Box sx={{ display: { xs: "block", md: "flex" }, gap: 2, mb: 1.5 }}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <TextInput
              source="creatinine"
              slotProps={decimalParaclinicalSlotProps}
              fullWidth
              helperText="Creatinina Sérica (mg/dL)"
            />
          </Box>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <TextInput
              source="uric_acid"
              slotProps={decimalParaclinicalSlotProps}
              fullWidth
              helperText="Ácido Úrico (mg/dL)"
            />
          </Box>
        </Box>

        <Box sx={{ display: { xs: "block", md: "flex" }, gap: 2, mb: 1.5 }}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <TextInput
              source="t3_t4"
              slotProps={codeParaclinicalSlotProps}
              fullWidth
              helperText="Perfil Tiroideo T3 / T4"
            />
          </Box>
          <Box sx={{ flex: 1 }} />
        </Box>

        <Box>
          <TextInput
            source="paraclinicals_notes"
            fullWidth
            multiline
            rows={2}
            helperText="Observaciones e interpretaciones paraclínicas adicionales"
          />
        </Box>
      </SectionCard>
    </Box>
  );
};
