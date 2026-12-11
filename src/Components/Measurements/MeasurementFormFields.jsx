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
import { useFormContext, useWatch } from "react-hook-form";
import { Box, Typography, Paper, Button } from "@mui/material";
import StraightenIcon from "@mui/icons-material/Straighten";
import FitnessCenterIcon from "@mui/icons-material/FitnessCenter";
import ScienceIcon from "@mui/icons-material/Science";
import AssignmentIcon from "@mui/icons-material/Assignment";
import LocalPharmacyIcon from "@mui/icons-material/LocalPharmacy";
import ArchitectureIcon from "@mui/icons-material/Architecture";
import TrackChangesIcon from "@mui/icons-material/TrackChanges";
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

const CLINICAL_TARGET_PRESETS = [
  {
    id: "high_performance",
    translationKey: "measurement_form.preset_high_performance",
    fallbackLabel: "Alto Rendimiento / Definición",
    target_fat_pct: 9.0,
    target_imc: 22.5,
  },
  {
    id: "recomposition",
    translationKey: "measurement_form.preset_recomposition",
    fallbackLabel: "Recomposición Deportiva",
    target_fat_pct: 13.0,
    target_imc: 23.0,
  },
  {
    id: "clinical_health",
    translationKey: "measurement_form.preset_clinical_health",
    fallbackLabel: "Salud Clínica",
    target_fat_pct: 18.0,
    target_imc: 21.5,
  },
];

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
    sittingHeight: (value) => {
      if (isEmptyValue(value)) return undefined;
      const num = Number(value);
      if (Number.isNaN(num) || num < 40 || num > 160) {
        return t("measurement_form.validation.sitting_height_range", {
          _: "La talla sentado debe estar entre 40 y 160 cm.",
        });
      }
      return undefined;
    },
    headPerimeter: (value) => {
      if (isEmptyValue(value)) return undefined;
      const num = Number(value);
      if (Number.isNaN(num) || num < 30 || num > 75) {
        return t("measurement_form.validation.head_perimeter_range", {
          _: "El perímetro cefálico debe estar entre 30 y 75 cm.",
        });
      }
      return undefined;
    },
    forearmPerimeter: (value) => {
      if (isEmptyValue(value)) return undefined;
      const num = Number(value);
      if (Number.isNaN(num) || num < 10 || num > 60) {
        return t("measurement_form.validation.forearm_perimeter_range", {
          _: "El perímetro de antebrazo debe estar entre 10 y 60 cm.",
        });
      }
      return undefined;
    },
    trunkBreadth: (value) => {
      if (isEmptyValue(value)) return undefined;
      const num = Number(value);
      if (Number.isNaN(num) || num < 15 || num > 65) {
        return t("measurement_form.validation.trunk_breadth_range", {
          _: "El diámetro de tronco debe estar entre 15 y 65 cm.",
        });
      }
      return undefined;
    },
    targetFatPct: (value) => {
      if (isEmptyValue(value)) return undefined;
      const num = Number(value);
      if (Number.isNaN(num) || num < 3 || num > 45) {
        return t("measurement_form.validation.target_fat_range", {
          _: "El porcentaje de grasa objetivo debe estar entre 3 y 45 %.",
        });
      }
      return undefined;
    },
    targetImc: (value) => {
      if (isEmptyValue(value)) return undefined;
      const num = Number(value);
      if (Number.isNaN(num) || num < 15 || num > 40) {
        return t("measurement_form.validation.target_imc_range", {
          _: "El IMC objetivo debe estar entre 15 y 40 kg/m².",
        });
      }
      return undefined;
    },
    targetWeight: (value) => {
      if (isEmptyValue(value)) return undefined;
      const num = Number(value);
      if (Number.isNaN(num) || num < 20 || num > 250) {
        return t("measurement_form.validation.target_weight_range", {
          _: "El peso objetivo debe estar entre 20 y 250 kg.",
        });
      }
      return undefined;
    },
  };
};

const SectionCard = ({ title, icon: Icon, accentGold = false, children }) => (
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
      borderLeft: accentGold ? "4px solid #c29b38" : "4px solid #1b3b2b",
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
      {Icon && (
        <Icon
          aria-hidden="true"
          sx={{ color: "#c29b38", fontSize: "20px", flexShrink: 0 }}
        />
      )}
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
  const formContext = useFormContext();
  const { isFeatureEnabled } = useFeaturePreferences();
  const voiceAssistantEnabled = isFeatureEnabled("voice_assistant");
  const isNutritionist = permissions?.role === "nutritionist";
  const userFilter =
    isNutritionist && permissions?.nutritionistId
      ? { nutritionist_id: permissions.nutritionistId }
      : undefined;

  const watchedProtocolFields = useWatch({
    control: formContext?.control,
    name: [
      "isak_profile_level",
      "height_sitting",
      "prm_head",
      "prm_forearm",
      "dm_biacromial",
      "dm_biiliocristal",
      "target_fat_pct",
      "target_imc",
      "target_weight",
    ],
  });

  const [
    watchedLevel,
    wHeightSitting,
    wPrmHead,
    wPrmForearm,
    wDmBiacromial,
    wDmBiiliocristal,
    wTargetFat,
    wTargetImc,
    wTargetWeight,
  ] = watchedProtocolFields || [];

  const hasExistingLevel2Data = [
    wHeightSitting,
    wPrmHead,
    wPrmForearm,
    wDmBiacromial,
    wDmBiiliocristal,
  ].some((val) => !isEmptyValue(val) && Number(val) > 0);

  const [manualProtocolLevel, setManualProtocolLevel] = React.useState(null);

  const activeProtocolLevel =
    watchedLevel === "level2" || watchedLevel === "2" || watchedLevel === 2
      ? "level2"
      : watchedLevel === "level1" || watchedLevel === "1" || watchedLevel === 1
        ? "level1"
        : manualProtocolLevel || (hasExistingLevel2Data ? "level2" : "level1");

  const handleProtocolChange = (nextLevel) => {
    setManualProtocolLevel(nextLevel);
    if (formContext?.setValue) {
      formContext.setValue("isak_profile_level", nextLevel, {
        shouldDirty: true,
        shouldTouch: true,
      });
    }
  };

  const applyTargetPreset = (preset) => {
    if (!formContext?.setValue) return;
    formContext.setValue("target_fat_pct", preset.target_fat_pct, {
      shouldDirty: true,
      shouldTouch: true,
      shouldValidate: true,
    });
    formContext.setValue("target_imc", preset.target_imc, {
      shouldDirty: true,
      shouldTouch: true,
      shouldValidate: true,
    });
  };

  const clearCustomTargets = () => {
    if (!formContext?.setValue) return;
    for (const key of ["target_fat_pct", "target_imc", "target_weight"]) {
      formContext.setValue(key, null, {
        shouldDirty: true,
        shouldTouch: true,
        shouldValidate: true,
      });
    }
  };

  const hasAnyCustomTarget = [wTargetFat, wTargetImc, wTargetWeight].some(
    (v) => !isEmptyValue(v)
  );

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

      {/* ISAK Protocol Level Toggle Bar */}
      <SectionCard
        title={translate("measurement_form.protocol_selector_title", {
          _: "Protocolo Cineantropométrico ISAK",
        })}
        icon={ArchitectureIcon}
        accentGold={activeProtocolLevel === "level2"}
      >
        <Typography
          variant="body2"
          sx={{
            fontFamily: "'Inter', sans-serif",
            color: "#424843",
            fontSize: "13px",
            mb: 1.5,
          }}
        >
          {translate("measurement_form.protocol_selector_desc", {
            _: "Seleccione el alcance técnico de la evaluación para habilitar las medidas anatómicas requeridas.",
          })}
        </Typography>
        <Box
          role="group"
          aria-label={translate("measurement_form.protocol_selector_title", {
            _: "Protocolo Cineantropométrico ISAK",
          })}
          sx={{
            display: "flex",
            flexWrap: "wrap",
            gap: 1.25,
          }}
        >
          <Button
            type="button"
            data-testid="isak-level1-btn"
            aria-pressed={activeProtocolLevel === "level1"}
            variant={activeProtocolLevel === "level1" ? "contained" : "outlined"}
            onClick={() => handleProtocolChange("level1")}
            sx={{
              flex: "1 1 240px",
              minHeight: 44,
              borderRadius: "2px",
              textTransform: "none",
              fontFamily: "'Inter', sans-serif",
              fontWeight: 600,
              fontSize: "13.5px",
              backgroundColor:
                activeProtocolLevel === "level1" ? "#1b3b2b" : "#faf7f2",
              color: activeProtocolLevel === "level1" ? "#fcf9f4" : "#1b3b2b",
              borderColor:
                activeProtocolLevel === "level1"
                  ? "#1b3b2b"
                  : "rgba(3, 37, 23, 0.28)",
              "&:hover": {
                backgroundColor:
                  activeProtocolLevel === "level1"
                    ? "#032517"
                    : "rgba(27, 59, 43, 0.08)",
              },
            }}
          >
            {translate("measurement_form.protocol_level1", {
              _: "Nivel 1 (Perfil Restringido)",
            })}
          </Button>
          <Button
            type="button"
            data-testid="isak-level2-btn"
            aria-pressed={activeProtocolLevel === "level2"}
            variant={activeProtocolLevel === "level2" ? "contained" : "outlined"}
            onClick={() => handleProtocolChange("level2")}
            sx={{
              flex: "1 1 240px",
              minHeight: 44,
              borderRadius: "2px",
              textTransform: "none",
              fontFamily: "'Inter', sans-serif",
              fontWeight: 600,
              fontSize: "13.5px",
              backgroundColor:
                activeProtocolLevel === "level2" ? "#1b3b2b" : "#faf7f2",
              color: activeProtocolLevel === "level2" ? "#fed269" : "#1b3b2b",
              borderColor:
                activeProtocolLevel === "level2"
                  ? "#c29b38"
                  : "rgba(3, 37, 23, 0.28)",
              "&:hover": {
                backgroundColor:
                  activeProtocolLevel === "level2"
                    ? "#032517"
                    : "rgba(194, 155, 56, 0.12)",
              },
            }}
          >
            {translate("measurement_form.protocol_level2", {
              _: "Nivel 2 (Perfil Completo Kerr 5 Masas)",
            })}
          </Button>
        </Box>
      </SectionCard>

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

      {/* Personalized Clinical Targets (Optional) */}
      <SectionCard
        title={translate("measurement_form.section_targets", {
          _: "Metas Clínicas Personalizadas (Opcional)",
        })}
        icon={TrackChangesIcon}
        accentGold
      >
        <Typography
          variant="caption"
          sx={{
            display: "block",
            mb: 1.5,
            color: "#424843",
            fontFamily: "'Inter', sans-serif",
            fontSize: "12.5px",
          }}
        >
          {translate("measurement_form.section_targets_notice", {
            _: "Personalice los objetivos de composición corporal para este control. Si se omiten, se usarán las metas por defecto del expediente del atleta o los estándares clásicos por sexo.",
          })}
        </Typography>

        <Box
          sx={{
            display: "flex",
            flexWrap: "wrap",
            gap: 1,
            mb: 2,
          }}
        >
          {CLINICAL_TARGET_PRESETS.map((preset) => {
            const isSelected =
              Number(wTargetFat) === preset.target_fat_pct &&
              Number(wTargetImc) === preset.target_imc;
            return (
              <Button
                key={preset.id}
                type="button"
                size="small"
                data-testid={`target-preset-${preset.id}`}
                aria-pressed={isSelected}
                variant={isSelected ? "contained" : "outlined"}
                onClick={() => applyTargetPreset(preset)}
                sx={{
                  minHeight: 38,
                  borderRadius: "2px",
                  textTransform: "none",
                  fontFamily: "'Inter', sans-serif",
                  fontWeight: 600,
                  fontSize: "12.5px",
                  backgroundColor: isSelected ? "#1b3b2b" : "#faf7f2",
                  color: isSelected ? "#fed269" : "#1b3b2b",
                  borderColor: isSelected
                    ? "#c29b38"
                    : "rgba(194, 155, 56, 0.55)",
                  "&:hover": {
                    backgroundColor: isSelected
                      ? "#032517"
                      : "rgba(194, 155, 56, 0.14)",
                  },
                }}
              >
                {translate(preset.translationKey, {
                  _: preset.fallbackLabel,
                })}
              </Button>
            );
          })}
          {hasAnyCustomTarget && (
            <Button
              type="button"
              size="small"
              variant="text"
              onClick={clearCustomTargets}
              sx={{
                minHeight: 38,
                textTransform: "none",
                color: "#775a00",
                fontSize: "12.5px",
              }}
            >
              {translate("measurement_form.preset_clear", {
                _: "Limpiar metas",
              })}
            </Button>
          )}
        </Box>

        <Box sx={{ display: { xs: "block", md: "flex" }, gap: 2 }}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <NumberInput
              source="target_fat_pct"
              label={translate("resources.measurement.fields.target_fat_pct", {
                _: "% Grasa Objetivo (%)",
              })}
              validate={validators.targetFatPct}
              slotProps={decimalHtmlInputSlotProps}
              helperText="Rango: 3–45 %"
              fullWidth
            />
          </Box>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <NumberInput
              source="target_imc"
              label={translate("resources.measurement.fields.target_imc", {
                _: "IMC Objetivo (kg/m²)",
              })}
              validate={validators.targetImc}
              slotProps={decimalHtmlInputSlotProps}
              helperText="Rango: 15–40 kg/m²"
              fullWidth
            />
          </Box>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <NumberInput
              source="target_weight"
              label={translate("resources.measurement.fields.target_weight", {
                _: "Peso Corporal Objetivo (kg)",
              })}
              validate={validators.targetWeight}
              slotProps={decimalHtmlInputSlotProps}
              helperText="Rango: 20–250 kg"
              fullWidth
            />
          </Box>
        </Box>
      </SectionCard>

      {/* Conditional ISAK Level 2 Card: Deborah Kerr (1988) 5-Way Fractionation Measures */}
      {activeProtocolLevel === "level2" && (
        <SectionCard
          title={translate("measurement_form.section_level2", {
            _: "Sección Nivel 2: Perfil Completo Kerr 5 Masas (Cefálico, Tronco & Antebrazo)",
          })}
          icon={ArchitectureIcon}
          accentGold
        >
          <Typography
            variant="caption"
            sx={{
              display: "block",
              mb: 2,
              p: 1.2,
              backgroundColor: "#faf7f2",
              border: "1px solid rgba(194, 155, 56, 0.45)",
              borderRadius: "2px",
              color: "#775a00",
              fontFamily: "'Inter', sans-serif",
              fontSize: "12px",
            }}
          >
            {translate("measurement_form.section_level2_notice", {
              _: "Requeridas para calcular el fraccionamiento anatómico de 5 componentes (Piel, Adiposa, Muscular, Ósea y Residual) de Deborah Kerr (1988).",
            })}
          </Typography>

          <Box sx={{ display: { xs: "block", md: "flex" }, gap: 2, mb: 1.5 }}>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <NumberInput
                source="height_sitting"
                label={translate(
                  "resources.measurement.fields.height_sitting",
                  {
                    _: "Talla Sentado (cm)",
                  }
                )}
                validate={validators.sittingHeight}
                slotProps={decimalHtmlInputSlotProps}
                helperText="Rango: 40–160 cm"
                fullWidth
              />
            </Box>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <NumberInput
                source="prm_head"
                label={translate("resources.measurement.fields.prm_head", {
                  _: "Perímetro Cefálico / Cabeza (cm)",
                })}
                validate={validators.headPerimeter}
                slotProps={decimalHtmlInputSlotProps}
                helperText="Rango: 30–75 cm"
                fullWidth
              />
            </Box>
          </Box>

          <Box sx={{ display: { xs: "block", md: "flex" }, gap: 2, mb: 1.5 }}>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <NumberInput
                source="prm_forearm"
                label={translate("resources.measurement.fields.prm_forearm", {
                  _: "Perímetro Antebrazo (cm)",
                })}
                validate={validators.forearmPerimeter}
                slotProps={decimalHtmlInputSlotProps}
                helperText="Rango: 10–60 cm"
                fullWidth
              />
            </Box>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <NumberInput
                source="dm_biacromial"
                label={translate("resources.measurement.fields.dm_biacromial", {
                  _: "Diámetro Biacromial (cm)",
                })}
                validate={validators.trunkBreadth}
                slotProps={decimalHtmlInputSlotProps}
                helperText="Rango: 15–65 cm"
                fullWidth
              />
            </Box>
          </Box>

          <Box sx={{ display: { xs: "block", md: "flex" }, gap: 2 }}>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <NumberInput
                source="dm_biiliocristal"
                label={translate(
                  "resources.measurement.fields.dm_biiliocristal",
                  {
                    _: "Diámetro Biiliocrestal (cm)",
                  }
                )}
                validate={validators.trunkBreadth}
                slotProps={decimalHtmlInputSlotProps}
                helperText="Rango: 15–65 cm"
                fullWidth
              />
            </Box>
            <Box sx={{ flex: 1 }} />
          </Box>
        </SectionCard>
      )}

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
