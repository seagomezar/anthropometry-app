import React from "react";
import {
  DateInput,
  NumberInput,
  ReferenceInput,
  TextInput,
  useTranslate,
  AutocompleteInput,
  usePermissions,
  Toolbar,
  SaveButton,
  DeleteButton,
} from "react-admin";
import { useFormContext, useWatch } from "react-hook-form";
import {
  Box,
  Typography,
  Paper,
  Button,
  Collapse,
  useMediaQuery,
} from "@mui/material";
import StraightenIcon from "@mui/icons-material/Straighten";
import FitnessCenterIcon from "@mui/icons-material/FitnessCenter";
import ScienceIcon from "@mui/icons-material/Science";
import AssignmentIcon from "@mui/icons-material/Assignment";
import LocalPharmacyIcon from "@mui/icons-material/LocalPharmacy";
import ArchitectureIcon from "@mui/icons-material/Architecture";
import TrackChangesIcon from "@mui/icons-material/TrackChanges";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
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

const TARGET_FIELD_NAMES = ["target_fat_pct", "target_imc", "target_weight"];

const PARACLINICAL_FIELD_NAMES = [
  "blood_pressure",
  "glucose",
  "hba1c",
  "hemoglobin",
  "cholesterol_total",
  "cholesterol_hdl",
  "cholesterol_ldl",
  "triglycerides",
  "creatinine",
  "uric_acid",
  "t3_t4",
  "paraclinicals_notes",
];

export const MeasurementFormToolbar = ({ showDelete = false, ...props }) => {
  const { isFeatureEnabled } = useFeaturePreferences();
  const voiceAssistantEnabled = isFeatureEnabled("voice_assistant");

  return (
    <Toolbar
      {...props}
      sx={{
        position: "static !important",
        display: "flex",
        flexDirection: "row",
        flexWrap: "wrap",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 1.5,
        width: "100%",
        maxWidth: 860,
        margin: "16px auto 0",
        mb: {
          xs: voiceAssistantEnabled
            ? "calc(36px + env(safe-area-inset-bottom, 0px))"
            : 2,
          md: 0,
        },
        px: { xs: 1.5, sm: 2.5 },
        py: { xs: 1.5, sm: 2 },
        boxSizing: "border-box",
        backgroundColor: "#faf7f2",
        border: "1px solid rgba(3, 37, 23, 0.18)",
        borderTop: "3px solid #1b3b2b",
        borderRadius: "2px",
        "& .RaToolbar-defaultToolbar": {
          width: "100%",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 1.5,
        },
      }}
    >
      <SaveButton
        sx={{
          minHeight: 48,
          px: 2.5,
          flex: { xs: showDelete ? "1 1 180px" : "1 1 100%", sm: "0 0 auto" },
          backgroundColor: "#1b3b2b",
          color: "#fcf9f4",
          fontWeight: 600,
          "&:hover": { backgroundColor: "#032517" },
        }}
      />
      {showDelete && (
        <DeleteButton
          sx={{
            minHeight: 48,
            minWidth: 48,
            px: 2,
            flex: { xs: "0 0 auto", sm: "0 0 auto" },
          }}
        />
      )}
    </Toolbar>
  );
};

const FieldGrid = ({ columns = 2, mb = 2, children }) => (
  <Box
    sx={{
      display: "grid",
      gridTemplateColumns: {
        xs: "minmax(0, 1fr)",
        sm: `repeat(${Math.min(columns, 2)}, minmax(0, 1fr))`,
        md: `repeat(${columns}, minmax(0, 1fr))`,
      },
      columnGap: 2,
      rowGap: 2,
      mb,
      minWidth: 0,
      "& > *": {
        minWidth: 0,
      },
      "& .MuiFormControl-root": {
        marginTop: 0,
        marginBottom: 0,
      },
    }}
  >
    {children}
  </Box>
);

const SectionCard = ({
  id,
  title,
  icon: Icon,
  accentGold = false,
  collapsible = false,
  expanded = true,
  onToggle,
  children,
}) => {
  const contentId = id ? `${id}-content` : undefined;

  return (
    <Paper
      id={id}
      elevation={0}
      sx={{
        p: { xs: 1.5, sm: 2.5 },
        mb: { xs: 2, sm: 2.5 },
        width: "100%",
        maxWidth: "100%",
        minWidth: 0,
        boxSizing: "border-box",
        backgroundColor: "#fff",
        border: "1px solid rgba(3, 37, 23, 0.16)",
        borderLeft: accentGold ? "4px solid #c29b38" : "4px solid #1b3b2b",
        borderRadius: "2px",
        scrollMarginTop: { xs: "72px", md: "96px" },
      }}
    >
      {collapsible ? (
        <Button
          type="button"
          onClick={onToggle}
          aria-expanded={expanded}
          aria-controls={contentId}
          fullWidth
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 1.25,
            minHeight: 48,
            p: 0,
            mb: expanded ? 2 : 0,
            pb: expanded ? 1 : 0,
            minWidth: 0,
            textAlign: "left",
            textTransform: "none",
            borderRadius: 0,
            borderBottom: expanded ? "1px solid rgba(3, 37, 23, 0.1)" : "none",
            color: "#032517",
            "&:hover": {
              backgroundColor: "transparent",
            },
          }}
        >
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.25, minWidth: 0 }}>
            {Icon && (
              <Icon
                aria-hidden="true"
                sx={{ color: "#c29b38", fontSize: "20px", flexShrink: 0 }}
              />
            )}
            <Typography
              variant="subtitle1"
              component="span"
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
          <ExpandMoreIcon
            aria-hidden="true"
            sx={{
              color: "#1b3b2b",
              flexShrink: 0,
              transform: expanded ? "rotate(180deg)" : "rotate(0deg)",
              transition: "transform 180ms ease",
              "@media (prefers-reduced-motion: reduce)": {
                transition: "none",
              },
            }}
          />
        </Button>
      ) : (
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 1.25,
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
      )}
      {collapsible ? (
        <Collapse in={expanded} unmountOnExit={false}>
          <Box id={contentId}>{children}</Box>
        </Collapse>
      ) : (
        children
      )}
    </Paper>
  );
};

export const MeasurementFormFields = () => {
  const translate = useTranslate();
  const isMobile = useMediaQuery((theme) => theme.breakpoints.down("md"));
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
      ...PARACLINICAL_FIELD_NAMES,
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
    ...watchedParaclinicals
  ] = watchedProtocolFields || [];

  const hasExistingLevel2Data = [
    wHeightSitting,
    wPrmHead,
    wPrmForearm,
    wDmBiacromial,
    wDmBiiliocristal,
  ].some((val) => !isEmptyValue(val) && Number(val) > 0);

  const hasAnyCustomTarget = [wTargetFat, wTargetImc, wTargetWeight].some(
    (v) => !isEmptyValue(v)
  );

  const hasAnyParaclinicalData = watchedParaclinicals.some(
    (v) => !isEmptyValue(v)
  );

  const [manualProtocolLevel, setManualProtocolLevel] = React.useState(null);
  const [targetsOverride, setTargetsOverride] = React.useState(null);
  const [paraclinicalsOverride, setParaclinicalsOverride] = React.useState(null);

  const targetsExpanded =
    !isMobile ||
    (targetsOverride !== null ? targetsOverride : hasAnyCustomTarget);
  const paraclinicalsExpanded =
    !isMobile ||
    (paraclinicalsOverride !== null
      ? paraclinicalsOverride
      : hasAnyParaclinicalData);

  // Auto-expand collapsible optional sections when voice dictation populates one of their fields
  React.useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const onVoiceFieldFocus = (event) => {
      const fieldName = event?.detail?.field;
      if (!fieldName) return;
      if (TARGET_FIELD_NAMES.includes(fieldName)) {
        setTargetsOverride(true);
      } else if (PARACLINICAL_FIELD_NAMES.includes(fieldName)) {
        setParaclinicalsOverride(true);
      }
    };
    window.addEventListener("atelier:voice-field-focus", onVoiceFieldFocus);
    return () =>
      window.removeEventListener("atelier:voice-field-focus", onVoiceFieldFocus);
  }, []);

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
    for (const key of TARGET_FIELD_NAMES) {
      formContext.setValue(key, null, {
        shouldDirty: true,
        shouldTouch: true,
        shouldValidate: true,
      });
    }
  };

  const jumpToSection = (sectionId) => {
    if (sectionId === "measurement-sec-targets") {
      setTargetsOverride(true);
    } else if (sectionId === "measurement-sec-f") {
      setParaclinicalsOverride(true);
    }
    if (typeof document === "undefined") return;
    window.requestAnimationFrame(() => {
      const el = document.getElementById(sectionId);
      if (el && typeof el.scrollIntoView === "function") {
        const reducedMotion =
          typeof window.matchMedia === "function" &&
          window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        el.scrollIntoView({
          behavior: reducedMotion ? "auto" : "smooth",
          block: "start",
        });
      }
    });
  };

  const validators = React.useMemo(
    () => createMeasurementValidators(translate),
    [translate]
  );

  const mobileNavSections = [
    {
      id: "measurement-sec-a",
      label: translate("measurement_form.nav_a", { _: "A. Datos" }),
    },
    {
      id: "measurement-sec-targets",
      label: translate("measurement_form.nav_targets", { _: "Metas" }),
    },
    ...(activeProtocolLevel === "level2"
      ? [
          {
            id: "measurement-sec-level2",
            label: translate("measurement_form.nav_level2", { _: "Nivel 2" }),
          },
        ]
      : []),
    {
      id: "measurement-sec-b",
      label: translate("measurement_form.nav_b", { _: "B. Pliegues" }),
    },
    {
      id: "measurement-sec-c",
      label: translate("measurement_form.nav_c", { _: "C. Perímetros" }),
    },
    {
      id: "measurement-sec-d",
      label: translate("measurement_form.nav_d", { _: "D. Diámetros" }),
    },
    {
      id: "measurement-sec-e",
      label: translate("measurement_form.nav_e", { _: "E. Somatotipo" }),
    },
    {
      id: "measurement-sec-f",
      label: translate("measurement_form.nav_f", { _: "F. Lab" }),
    },
  ];

  return (
    <Box
      sx={{
        width: "100%",
        maxWidth: 860,
        margin: "0 auto",
        minWidth: 0,
        boxSizing: "border-box",
        "& .MuiInputBase-root": {
          minHeight: { xs: 48, sm: "auto" },
        },
        "& .MuiInputBase-input, & .MuiSelect-select": {
          fontSize: { xs: "16px", sm: "0.95rem" },
        },
        "& .MuiFormControl-root": {
          scrollMarginTop: { xs: "76px", md: "160px" },
          scrollMarginBottom: { xs: "110px", md: "40px" },
        },
        "& .MuiFormHelperText-root": {
          lineHeight: 1.35,
          mt: 0.5,
        },
      }}
    >
      {voiceAssistantEnabled && <VoiceAssistantDock />}

      {/* Mobile Sticky Section Quick-Jump Bar */}
      <Box
        component="nav"
        aria-label={translate("measurement_form.protocol_selector_title", {
          _: "Secciones del formulario ISAK",
        })}
        sx={{
          display: { xs: "flex", md: "none" },
          position: "sticky",
          top: 0,
          zIndex: 15,
          alignItems: "center",
          gap: 0.75,
          overflowX: "auto",
          scrollbarWidth: "none",
          "&::-webkit-scrollbar": { display: "none" },
          py: 0.75,
          px: 0.75,
          mb: 2,
          backgroundColor: "#fcf9f4",
          borderTop: "1px solid rgba(3, 37, 23, 0.14)",
          borderBottom: "1px solid rgba(3, 37, 23, 0.2)",
          borderLeft: "1px solid rgba(3, 37, 23, 0.14)",
          borderRight: "1px solid rgba(3, 37, 23, 0.14)",
          borderRadius: "2px",
          boxShadow: "0 2px 6px rgba(3, 37, 23, 0.08)",
        }}
      >
        {mobileNavSections.map((sec) => (
          <Button
            key={sec.id}
            type="button"
            size="small"
            variant="outlined"
            onClick={() => jumpToSection(sec.id)}
            sx={{
              minHeight: 48,
              px: 1.5,
              flexShrink: 0,
              whiteSpace: "nowrap",
              borderRadius: "2px",
              borderColor: "rgba(3, 37, 23, 0.24)",
              backgroundColor: "#ffffff",
              color: "#1b3b2b",
              fontFamily: "'Inter', sans-serif",
              fontSize: "13px",
              fontWeight: 600,
              "&:hover": {
                backgroundColor: "rgba(27, 59, 43, 0.08)",
                borderColor: "#1b3b2b",
              },
            }}
          >
            {sec.label}
          </Button>
        ))}
      </Box>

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
              flex: { xs: "1 1 100%", sm: "1 1 240px" },
              minHeight: 48,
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
              flex: { xs: "1 1 100%", sm: "1 1 240px" },
              minHeight: 48,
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
        id="measurement-sec-a"
        title={translate("measurement_form.section_a", {
          _: "Sección A: Datos Administrativos & Generales",
        })}
        icon={AssignmentIcon}
      >
        <FieldGrid columns={2}>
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
              fullWidth
            />
          </ReferenceInput>
          <ReferenceInput
            source="referenced_somatotype_id"
            reference="referenced_somatotype"
            fullWidth
          >
            <AutocompleteInput filterToQuery={filterToQuery} fullWidth />
          </ReferenceInput>

          <NumberInput
            source="control"
            step={1}
            slotProps={numericHtmlInputSlotProps}
            fullWidth
          />
          {!isNutritionist && (
            <ReferenceInput
              source="nutritionist_id"
              reference="nutritionist"
              fullWidth
            />
          )}

          <TextInput source="training_period" fullWidth />
          <DateInput source="evaluation_date" fullWidth />
        </FieldGrid>

        <Box sx={{ mb: 2, "& .MuiFormControl-root": { my: 0 } }}>
          <TextInput source="notes" fullWidth multiline minRows={3} maxRows={6} />
        </Box>

        <FieldGrid columns={2} mb={0}>
          <NumberInput
            source="weight"
            validate={validators.weight}
            slotProps={decimalHtmlInputSlotProps}
            fullWidth
          />
          <NumberInput
            source="height"
            validate={validators.height}
            slotProps={decimalHtmlInputSlotProps}
            fullWidth
          />
        </FieldGrid>
      </SectionCard>

      {/* Personalized Clinical Targets (Optional) */}
      <SectionCard
        id="measurement-sec-targets"
        title={translate("measurement_form.section_targets", {
          _: "Metas Clínicas Personalizadas (Opcional)",
        })}
        icon={TrackChangesIcon}
        accentGold
        collapsible={isMobile}
        expanded={targetsExpanded}
        onToggle={() => setTargetsOverride(!targetsExpanded)}
      >
        <Typography
          variant="body2"
          sx={{
            display: "block",
            mb: 1.5,
            color: "#424843",
            fontFamily: "'Inter', sans-serif",
            fontSize: "13px",
            lineHeight: 1.45,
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
                  minHeight: { xs: 48, sm: 40 },
                  width: { xs: "100%", sm: "auto" },
                  borderRadius: "2px",
                  textTransform: "none",
                  fontFamily: "'Inter', sans-serif",
                  fontWeight: 600,
                  fontSize: "13px",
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
                minHeight: { xs: 48, sm: 40 },
                width: { xs: "100%", sm: "auto" },
                textTransform: "none",
                color: "#775a00",
                fontSize: "13px",
              }}
            >
              {translate("measurement_form.preset_clear", {
                _: "Limpiar metas",
              })}
            </Button>
          )}
        </Box>

        <FieldGrid columns={3} mb={0}>
          <NumberInput
            source="target_fat_pct"
            label={translate("resources.measurement.fields.target_fat_pct", {
              _: "% Grasa Objetivo (%)",
            })}
            validate={validators.targetFatPct}
            slotProps={decimalHtmlInputSlotProps}
            helperText={translate("measurement_form.helper_range_fat", {
              _: "Rango: 3–45 %",
            })}
            fullWidth
          />
          <NumberInput
            source="target_imc"
            label={translate("resources.measurement.fields.target_imc", {
              _: "IMC Objetivo (kg/m²)",
            })}
            validate={validators.targetImc}
            slotProps={decimalHtmlInputSlotProps}
            helperText={translate("measurement_form.helper_range_imc", {
              _: "Rango: 15–40 kg/m²",
            })}
            fullWidth
          />
          <NumberInput
            source="target_weight"
            label={translate("resources.measurement.fields.target_weight", {
              _: "Peso Corporal Objetivo (kg)",
            })}
            validate={validators.targetWeight}
            slotProps={decimalHtmlInputSlotProps}
            helperText={translate("measurement_form.helper_range_weight", {
              _: "Rango: 20–250 kg",
            })}
            fullWidth
          />
        </FieldGrid>
      </SectionCard>

      {/* Conditional ISAK Level 2 Card: Deborah Kerr (1988) 5-Way Fractionation Measures */}
      {activeProtocolLevel === "level2" && (
        <SectionCard
          id="measurement-sec-level2"
          title={translate("measurement_form.section_level2", {
            _: "Sección Nivel 2: Perfil Completo Kerr 5 Masas (Cefálico, Tronco & Antebrazo)",
          })}
          icon={ArchitectureIcon}
          accentGold
        >
          <Typography
            variant="body2"
            sx={{
              display: "block",
              mb: 2,
              pl: 1.5,
              py: 0.5,
              borderLeft: "3px solid #c29b38",
              color: "#775a00",
              fontFamily: "'Inter', sans-serif",
              fontSize: "12.5px",
              lineHeight: 1.45,
            }}
          >
            {translate("measurement_form.section_level2_notice", {
              _: "Requeridas para calcular el fraccionamiento anatómico de 5 componentes (Piel, Adiposa, Muscular, Ósea y Residual) de Deborah Kerr (1988).",
            })}
          </Typography>

          <FieldGrid columns={2} mb={0}>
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
              helperText={translate("measurement_form.helper_range_sitting_height", {
                _: "Rango: 40–160 cm",
              })}
              fullWidth
            />
            <NumberInput
              source="prm_head"
              label={translate("resources.measurement.fields.prm_head", {
                _: "Perímetro Cefálico / Cabeza (cm)",
              })}
              validate={validators.headPerimeter}
              slotProps={decimalHtmlInputSlotProps}
              helperText={translate("measurement_form.helper_range_head", {
                _: "Rango: 30–75 cm",
              })}
              fullWidth
            />
            <NumberInput
              source="prm_forearm"
              label={translate("resources.measurement.fields.prm_forearm", {
                _: "Perímetro Antebrazo (cm)",
              })}
              validate={validators.forearmPerimeter}
              slotProps={decimalHtmlInputSlotProps}
              helperText={translate("measurement_form.helper_range_forearm", {
                _: "Rango: 10–60 cm",
              })}
              fullWidth
            />
            <NumberInput
              source="dm_biacromial"
              label={translate("resources.measurement.fields.dm_biacromial", {
                _: "Diámetro Biacromial (cm)",
              })}
              validate={validators.trunkBreadth}
              slotProps={decimalHtmlInputSlotProps}
              helperText={translate("measurement_form.helper_range_trunk", {
                _: "Rango: 15–65 cm",
              })}
              fullWidth
            />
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
              helperText={translate("measurement_form.helper_range_trunk", {
                _: "Rango: 15–65 cm",
              })}
              fullWidth
            />
          </FieldGrid>
        </SectionCard>
      )}

      {/* Section B: Skinfolds */}
      <SectionCard
        id="measurement-sec-b"
        title={translate("measurement_form.section_b", {
          _: "Sección B: Pliegues Cutáneos Caliper (mm)",
        })}
        icon={StraightenIcon}
      >
        <FieldGrid columns={2} mb={0}>
          <NumberInput
            source="plg_triceps"
            validate={validators.skinfold}
            slotProps={decimalHtmlInputSlotProps}
            fullWidth
          />
          <NumberInput
            source="plg_bicep"
            validate={validators.skinfold}
            slotProps={decimalHtmlInputSlotProps}
            fullWidth
          />
          <NumberInput
            source="plg_subscapular"
            validate={validators.skinfold}
            slotProps={decimalHtmlInputSlotProps}
            fullWidth
          />
          <NumberInput
            source="plg_suprailiac"
            validate={validators.skinfold}
            slotProps={decimalHtmlInputSlotProps}
            fullWidth
          />
          <NumberInput
            source="plg_supraspinal"
            validate={validators.skinfold}
            slotProps={decimalHtmlInputSlotProps}
            fullWidth
          />
          <NumberInput
            source="plg_abdominal"
            validate={validators.skinfold}
            slotProps={decimalHtmlInputSlotProps}
            fullWidth
          />
          <NumberInput
            source="plg_thigh"
            validate={validators.skinfold}
            slotProps={decimalHtmlInputSlotProps}
            fullWidth
          />
          <NumberInput
            source="plg_calf"
            validate={validators.skinfold}
            slotProps={decimalHtmlInputSlotProps}
            fullWidth
          />
          <NumberInput
            source="plg_chest"
            validate={validators.skinfold}
            slotProps={decimalHtmlInputSlotProps}
            fullWidth
          />
          <NumberInput
            source="plg_armpit"
            validate={validators.skinfold}
            slotProps={decimalHtmlInputSlotProps}
            fullWidth
          />
        </FieldGrid>
      </SectionCard>

      {/* Section C: Perimeters */}
      <SectionCard
        id="measurement-sec-c"
        title={translate("measurement_form.section_c", {
          _: "Sección C: Perímetros Corporales (cm)",
        })}
        icon={FitnessCenterIcon}
      >
        <FieldGrid columns={2} mb={0}>
          <NumberInput
            source="prm_arm"
            validate={validators.perimeter}
            slotProps={decimalHtmlInputSlotProps}
            fullWidth
          />
          <NumberInput
            source="prm_arm_contracted"
            validate={validators.perimeter}
            slotProps={decimalHtmlInputSlotProps}
            fullWidth
          />
          <NumberInput
            source="prm_wrist"
            validate={validators.perimeter}
            slotProps={decimalHtmlInputSlotProps}
            fullWidth
          />
          <NumberInput
            source="prm_waist"
            validate={validators.perimeter}
            slotProps={decimalHtmlInputSlotProps}
            fullWidth
          />
          <NumberInput
            source="prm_hip"
            validate={validators.perimeter}
            slotProps={decimalHtmlInputSlotProps}
            fullWidth
          />
          <NumberInput
            source="prm_calf"
            validate={validators.perimeter}
            slotProps={decimalHtmlInputSlotProps}
            fullWidth
          />
          <NumberInput
            source="prm_chest"
            validate={validators.perimeter}
            slotProps={decimalHtmlInputSlotProps}
            fullWidth
          />
          <NumberInput
            source="prm_thigh"
            validate={validators.perimeter}
            slotProps={decimalHtmlInputSlotProps}
            fullWidth
          />
        </FieldGrid>
      </SectionCard>

      {/* Section D: Diameters */}
      <SectionCard
        id="measurement-sec-d"
        title={translate("measurement_form.section_d", {
          _: "Sección D: Diámetros Óseos (cm)",
        })}
        icon={StraightenIcon}
      >
        <FieldGrid columns={2} mb={0}>
          <NumberInput
            source="dm_elbow"
            validate={validators.diameter}
            slotProps={decimalHtmlInputSlotProps}
            fullWidth
          />
          <NumberInput
            source="dm_knee"
            validate={validators.diameter}
            slotProps={decimalHtmlInputSlotProps}
            fullWidth
          />
          <NumberInput
            source="dm_wrist"
            validate={validators.diameter}
            slotProps={decimalHtmlInputSlotProps}
            fullWidth
          />
        </FieldGrid>
      </SectionCard>

      {/* Section E: Somatotype & Coordenadas */}
      <SectionCard
        id="measurement-sec-e"
        title={translate("measurement_form.section_e", {
          _: "Sección E: Coordenadas & Condición Física",
        })}
        icon={ScienceIcon}
      >
        <FieldGrid columns={2} mb={0}>
          <NumberInput
            source="x"
            slotProps={decimalHtmlInputSlotProps}
            fullWidth
            helperText={translate("measurement_form.helper_x_coord", {
              _: "Coordenada X Somatotipo (opcional si calcula automático)",
            })}
          />
          <NumberInput
            source="y"
            slotProps={decimalHtmlInputSlotProps}
            fullWidth
            helperText={translate("measurement_form.helper_y_coord", {
              _: "Coordenada Y Somatotipo (opcional si calcula automático)",
            })}
          />
          <NumberInput
            source="fitness_level"
            validate={validators.fitnessLevel}
            slotProps={numericHtmlInputSlotProps}
            fullWidth
          />
        </FieldGrid>
      </SectionCard>

      {/* Section F: Exámenes Paraclínicos (Opcionales) */}
      <SectionCard
        id="measurement-sec-f"
        title={translate("measurement_form.section_f", {
          _: "Sección F: Exámenes Paraclínicos & Laboratorio (Opcionales)",
        })}
        icon={LocalPharmacyIcon}
        collapsible={isMobile}
        expanded={paraclinicalsExpanded}
        onToggle={() => setParaclinicalsOverride(!paraclinicalsExpanded)}
      >
        <Typography
          variant="body2"
          sx={{
            display: "block",
            mb: 2,
            pl: 1.5,
            py: 0.5,
            borderLeft: "3px solid #c29b38",
            color: "#775a00",
            fontFamily: "'Inter', sans-serif",
            fontSize: "12.5px",
            lineHeight: 1.45,
          }}
        >
          {translate("measurement_form.paraclinicals_notice", {
            _: "Nota clínica: Todos los exámenes paraclínicos son opcionales. Diligencie únicamente aquellos disponibles si el paciente cuenta con análisis de laboratorio recientes.",
          })}
        </Typography>

        <FieldGrid columns={2}>
          <TextInput
            source="blood_pressure"
            slotProps={codeParaclinicalSlotProps}
            fullWidth
            helperText={translate("measurement_form.helper_blood_pressure", {
              _: "Presión Arterial (Ej: 120/80 mmHg)",
            })}
          />
          <TextInput
            source="glucose"
            slotProps={decimalParaclinicalSlotProps}
            fullWidth
            helperText={translate("measurement_form.helper_glucose", {
              _: "Glucosa en ayunas (mg/dL)",
            })}
          />
          <TextInput
            source="hba1c"
            label="HbA1c (%)"
            slotProps={decimalParaclinicalSlotProps}
            fullWidth
            helperText={translate("measurement_form.helper_hba1c", {
              _: "Hemoglobina Glicosilada (%)",
            })}
          />
          <TextInput
            source="hemoglobin"
            label={translate("resources.measurement.fields.hemoglobin", {
              _: "Hemoglobina / Hematocrito (g/dL)",
            })}
            slotProps={decimalParaclinicalSlotProps}
            fullWidth
            helperText={translate("measurement_form.helper_hemoglobin", {
              _: "Hemoglobina / Hematocrito (g/dL)",
            })}
          />
          <TextInput
            source="cholesterol_total"
            slotProps={decimalParaclinicalSlotProps}
            fullWidth
            helperText={translate("measurement_form.helper_cholesterol_total", {
              _: "Colesterol Total (mg/dL)",
            })}
          />
          <TextInput
            source="cholesterol_hdl"
            slotProps={decimalParaclinicalSlotProps}
            fullWidth
            helperText={translate("measurement_form.helper_cholesterol_hdl", {
              _: "Colesterol HDL (mg/dL)",
            })}
          />
          <TextInput
            source="cholesterol_ldl"
            slotProps={decimalParaclinicalSlotProps}
            fullWidth
            helperText={translate("measurement_form.helper_cholesterol_ldl", {
              _: "Colesterol LDL (mg/dL)",
            })}
          />
          <TextInput
            source="triglycerides"
            slotProps={decimalParaclinicalSlotProps}
            fullWidth
            helperText={translate("measurement_form.helper_triglycerides", {
              _: "Triglicéridos (mg/dL)",
            })}
          />
          <TextInput
            source="creatinine"
            slotProps={decimalParaclinicalSlotProps}
            fullWidth
            helperText={translate("measurement_form.helper_creatinine", {
              _: "Creatinina Sérica (mg/dL)",
            })}
          />
          <TextInput
            source="uric_acid"
            slotProps={decimalParaclinicalSlotProps}
            fullWidth
            helperText={translate("measurement_form.helper_uric_acid", {
              _: "Ácido Úrico (mg/dL)",
            })}
          />
          <TextInput
            source="t3_t4"
            label={translate("measurement_form.t3_t4", {
              _: "T3 / T4 Tiroides",
            })}
            slotProps={codeParaclinicalSlotProps}
            fullWidth
            helperText={translate("measurement_form.helper_t3_t4", {
              _: "Perfil Tiroideo T3 / T4",
            })}
          />
        </FieldGrid>

        <Box sx={{ "& .MuiFormControl-root": { my: 0 } }}>
          <TextInput
            source="paraclinicals_notes"
            fullWidth
            multiline
            minRows={3}
            maxRows={6}
            helperText={translate("measurement_form.helper_paraclinicals_notes", {
              _: "Observaciones e interpretaciones paraclínicas adicionales",
            })}
          />
        </Box>
      </SectionCard>
    </Box>
  );
};
