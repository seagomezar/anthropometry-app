import "../../Utils/ensureBufferPolyfill";
import React from "react";
import * as ReactPDF from "@react-pdf/renderer";
import {
  useTranslate,
  Show,
  useShowContext,
  useDataProvider,
  usePermissions,
} from "react-admin";
import {
  Box,
  Typography,
  Button,
  Paper,
  Divider,
} from "@mui/material";
import DownloadIcon from "@mui/icons-material/Download";
import EditIcon from "@mui/icons-material/Edit";
import StraightenIcon from "@mui/icons-material/Straighten";
import MonitorWeightIcon from "@mui/icons-material/MonitorWeight";
import HeightIcon from "@mui/icons-material/Height";
import ShieldIcon from "@mui/icons-material/Shield";
import AnalyticsIcon from "@mui/icons-material/Analytics";
import LocalPharmacyIcon from "@mui/icons-material/LocalPharmacy";
import PostAddIcon from "@mui/icons-material/PostAdd";
import { Link as RouterLink } from "react-router-dom";

import { generateResults, isMaleGender } from "../../Providers/retultsProvider";
import { ExportablePDF } from "./ExportablePDF";
import { useFeaturePreferences } from "../../config/features";
import "./MeasurementShow.css";

const resolvePdfGenerator = () => {
  try {
    return typeof ReactPDF.pdf === "function" ? ReactPDF.pdf : null;
  } catch {
    return null;
  }
};

const isFiniteNum = (val) =>
  val !== null &&
  val !== undefined &&
  val !== "" &&
  typeof val !== "boolean" &&
  Number.isFinite(Number(val));

const parseDateMs = (val) => {
  if (!val || typeof val === "boolean") return null;
  const ms = Date.parse(String(val));
  return Number.isFinite(ms) ? ms : null;
};

const isStrictlyPriorMeasurement = (candidate, current) => {
  const candEval = parseDateMs(candidate?.evaluation_date);
  const currEval = parseDateMs(current?.evaluation_date);
  if (candEval !== null && currEval !== null && candEval !== currEval) {
    return candEval < currEval;
  }

  const candCtrl = Number(candidate?.control);
  const currCtrl = Number(current?.control);
  if (
    Number.isFinite(candCtrl) &&
    Number.isFinite(currCtrl) &&
    candCtrl > 0 &&
    currCtrl > 0 &&
    candCtrl !== currCtrl
  ) {
    return candCtrl < currCtrl;
  }

  const candCreated = parseDateMs(candidate?.created_at);
  const currCreated = parseDateMs(current?.created_at);
  if (
    candCreated !== null &&
    currCreated !== null &&
    candCreated !== currCreated
  ) {
    return candCreated < currCreated;
  }

  const candId = Number(candidate?.id);
  const currId = Number(current?.id);
  if (Number.isFinite(candId) && Number.isFinite(currId) && candId !== currId) {
    return candId < currId;
  }

  return String(candidate?.id ?? "") < String(current?.id ?? "");
};

const compareMeasurementsMostRecentFirst = (a, b) => {
  const aEval = parseDateMs(a?.evaluation_date);
  const bEval = parseDateMs(b?.evaluation_date);
  if (aEval !== null && bEval !== null && aEval !== bEval) {
    return bEval - aEval;
  }

  const aCtrl = Number(a?.control);
  const bCtrl = Number(b?.control);
  if (
    Number.isFinite(aCtrl) &&
    Number.isFinite(bCtrl) &&
    aCtrl > 0 &&
    bCtrl > 0 &&
    aCtrl !== bCtrl
  ) {
    return bCtrl - aCtrl;
  }

  const aCreated = parseDateMs(a?.created_at);
  const bCreated = parseDateMs(b?.created_at);
  if (aCreated !== null && bCreated !== null && aCreated !== bCreated) {
    return bCreated - aCreated;
  }

  const aId = Number(a?.id);
  const bId = Number(b?.id);
  if (Number.isFinite(aId) && Number.isFinite(bId) && aId !== bId) {
    return bId - aId;
  }

  return String(b?.id ?? "").localeCompare(String(a?.id ?? ""));
};

export const findPreviousMeasurement = (currentRecord, measurements = []) => {
  if (!currentRecord || !Array.isArray(measurements) || measurements.length === 0) {
    return null;
  }

  const priorCandidates = measurements.filter(
    (m) =>
      m &&
      String(m.id) !== String(currentRecord.id) &&
      (currentRecord.user_id == null ||
        m.user_id == null ||
        String(m.user_id) === String(currentRecord.user_id)) &&
      isStrictlyPriorMeasurement(m, currentRecord)
  );

  if (priorCandidates.length === 0) return null;
  return [...priorCandidates].sort(compareMeasurementsMostRecentFirst)[0] || null;
};

const MetricItem = ({ label, value, unit = "", multiline = false }) => {
  const hasValue = value !== undefined && value !== null && value !== "";
  const formatted = hasValue ? `${value} ${unit}`.trim() : "-";
  const stackLayout = multiline || (typeof value === "string" && value.length > 34);

  return (
    <Box
      className="measurement-metric-row"
      sx={{
        display: "flex",
        flexDirection: stackLayout ? "column" : "row",
        justifyContent: "space-between",
        alignItems: stackLayout ? "flex-start" : "baseline",
        gap: stackLayout ? 0.5 : 1.5,
        minWidth: 0,
        py: 1,
        px: { xs: 1, sm: 1.5 },
        borderLeft: "3px solid transparent",
        borderBottom: "1px solid rgba(27, 59, 43, 0.08)",
        "&:last-child": { borderBottom: "none" },
        "&:nth-of-type(even)": { backgroundColor: "#faf7f2" },
        "&:hover": {
          backgroundColor: "rgba(245, 239, 230, 0.95) !important",
          borderLeftColor: "#c29b38",
        },
        transition: "background-color 0.15s ease, border-color 0.15s ease",
      }}
    >
      <Typography
        variant="body2"
        sx={{
          color: "#424843",
          fontSize: "13px",
          fontFamily: "'Inter', sans-serif",
          minWidth: 0,
          flex: stackLayout ? "0 0 auto" : "1 1 auto",
          overflowWrap: "anywhere",
        }}
      >
        {label}
      </Typography>
      <Typography
        variant="body2"
        sx={{
          fontWeight: stackLayout ? 500 : 600,
          fontFamily: stackLayout
            ? "'Inter', sans-serif"
            : "'JetBrains Mono', monospace",
          color: hasValue ? "#1c1c19" : "#5a605b",
          fontSize: "13.5px",
          lineHeight: stackLayout ? 1.5 : 1.35,
          fontVariantNumeric: stackLayout ? "normal" : "tabular-nums",
          minWidth: 0,
          flexShrink: stackLayout ? 1 : 0,
          maxWidth: "100%",
          width: stackLayout ? "100%" : "auto",
          textAlign: stackLayout ? "left" : "right",
          overflowWrap: "anywhere",
          wordBreak: "break-word",
        }}
      >
        {formatted}
      </Typography>
    </Box>
  );
};

export const MeasurementShowLayout = React.memo(() => {
  const translate = useTranslate();
  const { error, record, isLoading } = useShowContext();
  const { permissions } = usePermissions();
  const { isFeatureEnabled } = useFeaturePreferences();

  const [relData, setRelData] = React.useState({
    user: null,
    nutritionist: null,
    referencedSomatotype: null,
    previousRecord: null,
  });
  const [loadingRel, setLoadingRel] = React.useState(true);
  const [generatingPdf, setGeneratingPdf] = React.useState(false);
  const dataProvider = useDataProvider();

  React.useEffect(() => {
    if (!record) return;
    let cancelled = false;
    setLoadingRel(true);

    const nextRel = {
      user: null,
      nutritionist: null,
      referencedSomatotype: null,
      previousRecord: null,
    };
    const promises = [];

    if (record.user_id) {
      promises.push(
        dataProvider
          .getOne("user", { id: record.user_id })
          .then((res) => {
            nextRel.user = res.data || res;
          })
          .catch((e) => console.warn(e))
      );

      if (typeof dataProvider?.getList === "function") {
        promises.push(
          dataProvider
            .getList("measurement", {
              filter: { user_id: record.user_id },
              pagination: { page: 1, perPage: 50 },
              sort: { field: "evaluation_date", order: "DESC" },
            })
            .then((res) => {
              const list = Array.isArray(res?.data)
                ? res.data
                : Array.isArray(res)
                  ? res
                  : [];
              nextRel.previousRecord = findPreviousMeasurement(record, list);
            })
            .catch((e) => console.warn(e))
        );
      }
    }

    if (record.nutritionist_id) {
      promises.push(
        dataProvider
          .getOne("nutritionist", { id: record.nutritionist_id })
          .then((res) => {
            nextRel.nutritionist = res.data || res;
          })
          .catch((e) => console.warn(e))
      );
    }

    if (record.referenced_somatotype_id) {
      promises.push(
        dataProvider
          .getOne("referenced_somatotype", {
            id: record.referenced_somatotype_id,
          })
          .then((res) => {
            nextRel.referencedSomatotype = res.data || res;
          })
          .catch((e) => console.warn(e))
      );
    }

    Promise.allSettled(promises).finally(() => {
      if (!cancelled) {
        setRelData(nextRel);
        setLoadingRel(false);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [record, dataProvider]);

  if (isLoading || !record) {
    return (
      <Box sx={{ p: 4, textAlign: "center" }}>
        <Typography
          variant="h6"
          sx={{ fontFamily: "'EB Garamond', serif", color: "#1b3b2b" }}
        >
          {translate("measurement_show.loading", {
            _: "Cargando ficha de medición...",
          })}
        </Typography>
      </Box>
    );
  }

  if (error) {
    return (
      <Box role="alert" sx={{ p: 4, textAlign: "center", color: "#ba1a1a" }}>
        <Typography variant="h6">
          {translate("measurement_show.error", {
            _: "Error al cargar la evaluación.",
          })}
        </Typography>
      </Box>
    );
  }

  const isNutritionist = permissions?.role === "nutritionist";
  const isUnauthorized =
    isNutritionist &&
    (!record.nutritionist_id || Number(record.nutritionist_id) !== Number(permissions?.nutritionistId));

  if (isUnauthorized) {
    return (
      <Box sx={{ p: { xs: 1.5, sm: 4 }, maxWidth: 600, my: { xs: 2, sm: 5 }, mx: "auto", textAlign: "center" }}>
        <Paper
          role="alert"
          elevation={0}
          sx={{
            p: { xs: 2.5, sm: 4 },
            border: "3px double #ba1a1a",
            borderRadius: "2px",
            backgroundColor: "#fffaf9",
          }}
        >
          <ShieldIcon aria-hidden="true" sx={{ fontSize: 56, color: "#ba1a1a", mb: 1.5 }} />
          <Typography
            variant="h5"
            sx={{
              fontFamily: "'EB Garamond', serif",
              fontWeight: 700,
              color: "#ba1a1a",
              mb: 1,
            }}
          >
            {translate("auth.restricted_title", { _: "Acceso Restringido" })}
          </Typography>
          <Typography
            variant="body2"
            sx={{
              fontFamily: "'Inter', sans-serif",
              color: "#424843",
              mb: 3,
              lineHeight: 1.6,
            }}
          >
            {translate("auth.restricted_message", {
              _: "Esta evaluación confidencial pertenece a otro especialista. No tiene permisos para consultar o modificar esta información.",
            })}
          </Typography>
          <Button
            variant="contained"
            href="#/measurement"
            sx={{
              minHeight: 48,
              width: { xs: "100%", sm: "auto" },
              backgroundColor: "#1b3b2b",
              color: "#fcf9f4",
              fontFamily: "'EB Garamond', serif",
              fontSize: "15px",
              fontWeight: 700,
              "&:hover": { backgroundColor: "#032517" },
            }}
          >
            {translate("auth.return_to_list", { _: "Volver a Evaluaciones" })}
          </Button>
        </Paper>
      </Box>
    );
  }

  const user = relData.user || {};
  const nutritionist = relData.nutritionist || {};
  const referencedSomatotype = relData.referencedSomatotype || {};
  const isMale = relData.user ? isMaleGender(relData.user.gender) : true;
  const results = generateResults(
    record,
    record.height,
    record.weight,
    isMale,
    {
      birthday: relData.user?.birthday,
      evaluationDate: record.evaluation_date,
      userTargets: relData.user,
      referenceSomatotype: relData.referencedSomatotype,
    }
  );
  const previousRecord = relData.previousRecord || null;
  const previousResults = previousRecord
    ? generateResults(
        previousRecord,
        previousRecord.height,
        previousRecord.weight,
        isMale,
        {
          birthday: relData.user?.birthday,
          evaluationDate: previousRecord.evaluation_date,
          userTargets: relData.user,
          referenceSomatotype: relData.referencedSomatotype,
        }
      )
    : null;

  const weightDeltaVal =
    previousRecord &&
    isFiniteNum(record.weight) &&
    isFiniteNum(previousRecord.weight)
      ? Number(record.weight) - Number(previousRecord.weight)
      : null;

  const use8SkinfoldDelta =
    isFiniteNum(results?.sumOf8Plgs) &&
    Number(results.sumOf8Plgs) > 0 &&
    isFiniteNum(previousResults?.sumOf8Plgs) &&
    Number(previousResults.sumOf8Plgs) > 0;

  const skinfoldDeltaVal =
    previousRecord && previousResults
      ? use8SkinfoldDelta
        ? Number(results.sumOf8Plgs) - Number(previousResults.sumOf8Plgs)
        : isFiniteNum(results?.sumOfPlgs) &&
            Number(results.sumOfPlgs) > 0 &&
            isFiniteNum(previousResults?.sumOfPlgs) &&
            Number(previousResults.sumOfPlgs) > 0
          ? Number(results.sumOfPlgs) - Number(previousResults.sumOfPlgs)
          : null
      : null;

  const protocolSubtitle = String(
    translate("measurement_show.protocol", {
      control: record.control || record.id,
      _: `Protocolo ISAK · Control #${record.control || record.id}`,
    })
  ).replace(/\s*—\s*/g, " · ");

  const handleDownloadPdf = async () => {
    const pdfGenerator = resolvePdfGenerator();
    if (!pdfGenerator || generatingPdf || loadingRel) return;

    setGeneratingPdf(true);
    let objectUrl = null;
    try {
      const pdfElement = (
        <ExportablePDF
          record={record}
          results={results}
          translate={translate}
          user={relData.user}
          nutritionist={relData.nutritionist}
          referencedSomatotype={relData.referencedSomatotype}
          previousRecord={previousRecord}
          previousResults={previousResults}
        />
      );
      const blob = await pdfGenerator(pdfElement).toBlob();
      const baseName = `${user.firstname || "Atleta"} ${
        user.lastname || ""
      } - Control ${record.control || record.id}`
        .replace(/\s+/g, " ")
        .trim();
      const fileName = baseName.toLowerCase().endsWith(".pdf")
        ? baseName
        : `${baseName}.pdf`;

      if (
        typeof window !== "undefined" &&
        typeof window.URL?.createObjectURL === "function"
      ) {
        objectUrl = window.URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = objectUrl;
        link.download = fileName;
        link.rel = "noopener";
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }
    } catch (err) {
      console.error("Failed to generate anthropometric PDF", err);
    } finally {
      if (
        objectUrl &&
        typeof window !== "undefined" &&
        typeof window.URL?.revokeObjectURL === "function"
      ) {
        window.setTimeout(() => window.URL.revokeObjectURL(objectUrl), 1000);
      }
      setGeneratingPdf(false);
    }
  };

  return (
    <Box
      sx={{
        p: { xs: 0.5, sm: 2, md: 3 },
        width: "100%",
        maxWidth: 1280,
        minWidth: 0,
        boxSizing: "border-box",
        margin: "0 auto",
        overflowX: "clip",
      }}
    >
      {/* Header Ledger Banner matching Stitch Heritage Laboratory */}
      <Paper
        sx={{
          p: { xs: 1.5, sm: 3 },
          mb: { xs: 2, sm: 3 },
          width: "100%",
          maxWidth: "100%",
          minWidth: 0,
          boxSizing: "border-box",
          backgroundColor: "#f6f3ee",
          border: "1px solid rgba(3, 37, 23, 0.2)",
          borderTop: "4px solid #1b3b2b",
          borderRadius: 1,
        }}
      >
        <Box
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            flexWrap: "wrap",
            gap: 2,
            mb: 2,
            minWidth: 0,
          }}
        >
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, minWidth: 0 }}>
            <Box
              aria-hidden="true"
              sx={{
                bgcolor: "rgba(3, 37, 23, 0.1)",
                p: 1.1,
                borderRadius: 1,
                color: "#1b3b2b",
                display: "flex",
                flexShrink: 0,
              }}
            >
              <StraightenIcon aria-hidden="true" sx={{ fontSize: { xs: 26, sm: 32 } }} />
            </Box>
            <Box sx={{ minWidth: 0 }}>
              <Typography
                variant="h5"
                sx={{
                  fontFamily: "'EB Garamond', Georgia, serif",
                  fontWeight: 700,
                  color: "#032517",
                  fontSize: { xs: "20px", sm: "24px" },
                  lineHeight: 1.2,
                  overflowWrap: "anywhere",
                }}
              >
                {translate("measurement_show.title", {
                  _: "Ficha de Evaluación Antropométrica",
                })}
              </Typography>
              <Typography
                variant="body2"
                sx={{
                  fontFamily: "'JetBrains Mono', monospace",
                  color: "#775a00",
                  fontSize: "12.5px",
                  fontWeight: 600,
                  display: "block",
                  mt: 0.35,
                  overflowWrap: "anywhere",
                }}
              >
                {protocolSubtitle}
              </Typography>
            </Box>
          </Box>

          {/* Action Buttons */}
          <Box
            sx={{
              display: "flex",
              gap: 1.25,
              flexWrap: "wrap",
              width: { xs: "100%", sm: "auto" },
              minWidth: 0,
            }}
          >
            {isFeatureEnabled("pdf_export") && (
              <Button
                type="button"
                variant="contained"
                disabled={generatingPdf || loadingRel}
                onClick={handleDownloadPdf}
                startIcon={<DownloadIcon aria-hidden="true" />}
                sx={{
                  width: { xs: "100%", sm: "auto" },
                  minHeight: { xs: 48, sm: 40 },
                  backgroundColor: "#1b3b2b",
                  color: "#fcf9f4",
                  fontFamily: "'Inter', sans-serif",
                  fontWeight: 600,
                  "&:hover": { backgroundColor: "#032517" },
                }}
              >
                {generatingPdf
                  ? translate("measurement_show.generating_pdf", {
                      _: "Generando...",
                    })
                  : translate("measurement_show.download_pdf", {
                      _: "Descargar Ficha PDF",
                    })}
              </Button>
            )}

            {isFeatureEnabled("results_analytics") && (
              <Button
                component={RouterLink}
                to={`/results/${record.id}`}
                variant="contained"
                startIcon={<AnalyticsIcon aria-hidden="true" />}
                sx={{
                  width: { xs: "100%", sm: "auto" },
                  minHeight: { xs: 48, sm: 40 },
                  backgroundColor: "#c29b38",
                  color: "#032517",
                  fontFamily: "'Inter', sans-serif",
                  fontSize: { xs: "13.5px", sm: "14px" },
                  fontWeight: 700,
                  textTransform: "none",
                  justifyContent: "center",
                  textAlign: "center",
                  whiteSpace: "nowrap",
                  border: "1px solid #775a00",
                  boxShadow: "0 2px 6px rgba(194, 155, 56, 0.3)",
                  "&:hover": {
                    backgroundColor: "#b38a2e",
                    color: "#000",
                  },
                }}
              >
                {translate("measurement_show.view_analytics", {
                  _: "Ver Somatocarta & Gráficos",
                })}
              </Button>
            )}

            {record.id != null && (
              <Button
                component={RouterLink}
                to={`/measurement/${record.id}`}
                variant="outlined"
                startIcon={<EditIcon aria-hidden="true" />}
                sx={{
                  width: { xs: "100%", sm: "auto" },
                  minHeight: { xs: 48, sm: 40 },
                  borderColor: "#1b3b2b",
                  color: "#1b3b2b",
                  backgroundColor: "#ffffff",
                  fontFamily: "'Inter', sans-serif",
                  fontWeight: 600,
                  "&:hover": { backgroundColor: "rgba(27, 59, 43, 0.06)" },
                }}
              >
                {translate("ra.action.edit", { _: "Editar" })}
              </Button>
            )}
          </Box>
        </Box>

        {/* Clean Editorial Summary Metadata Strip */}
        <Box
          sx={{
            pt: 1.5,
            borderTop: "1px solid rgba(3, 37, 23, 0.14)",
            display: "flex",
            flexDirection: "column",
            gap: 1.25,
            minWidth: 0,
          }}
        >
          <Box
            sx={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "baseline",
              justifyContent: "space-between",
              gap: { xs: 0.75, sm: 2 },
              minWidth: 0,
            }}
          >
            <Typography
              variant="body2"
              sx={{
                fontFamily: "'Inter', sans-serif",
                fontWeight: 700,
                fontSize: "14px",
                color: "#032517",
                overflowWrap: "anywhere",
              }}
            >
              {user.firstname
                ? `${translate("measurement_show.athlete", { _: "Atleta" })}: ${user.firstname} ${user.lastname || ""}`.trim()
                : translate("measurement_show.registered_athlete", {
                    _: "Atleta registrado",
                  })}
            </Typography>
            {nutritionist.firstname && (
              <Typography
                variant="body2"
                sx={{
                  fontFamily: "'Inter', sans-serif",
                  fontWeight: 600,
                  fontSize: "13px",
                  color: "#775a00",
                  overflowWrap: "anywhere",
                }}
              >
                {`${translate("measurement_show.nutritionist", { _: "Nutricionista" })}: ${nutritionist.firstname} ${nutritionist.lastname || ""}`.trim()}
              </Typography>
            )}
          </Box>

          {(record.height ||
            record.weight ||
            weightDeltaVal !== null ||
            skinfoldDeltaVal !== null) && (
            <Box
              sx={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                columnGap: { xs: 2, sm: 2.5 },
                rowGap: { xs: 1.25, sm: 1.5 },
                minWidth: 0,
              }}
            >
              {record.height && (
                <Box
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    gap: 0.75,
                    pl: 1,
                    borderLeft: "2px solid rgba(3, 37, 23, 0.28)",
                    minWidth: 0,
                  }}
                >
                  <HeightIcon aria-hidden="true" sx={{ fontSize: 16, color: "#1b3b2b", flexShrink: 0 }} />
                  <Typography
                    variant="body2"
                    sx={{
                      fontFamily: "'JetBrains Mono', monospace",
                      fontWeight: 600,
                      fontSize: "13px",
                      color: "#1c1c19",
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    {`${record.height} cm`}
                  </Typography>
                </Box>
              )}
              {record.weight && (
                <Box
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    gap: 0.75,
                    pl: 1,
                    borderLeft: "2px solid rgba(3, 37, 23, 0.28)",
                    minWidth: 0,
                  }}
                >
                  <MonitorWeightIcon aria-hidden="true" sx={{ fontSize: 16, color: "#1b3b2b", flexShrink: 0 }} />
                  <Typography
                    variant="body2"
                    sx={{
                      fontFamily: "'JetBrains Mono', monospace",
                      fontWeight: 600,
                      fontSize: "13px",
                      color: "#1c1c19",
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    {`${record.weight} kg`}
                  </Typography>
                </Box>
              )}
              {weightDeltaVal !== null && (
                <Box
                  data-testid="delta-weight-chip"
                  sx={{
                    pl: 1,
                    borderLeft: "3px solid #1b3b2b",
                    minWidth: 0,
                  }}
                >
                  <Typography
                    variant="body2"
                    sx={{
                      fontFamily: "'JetBrains Mono', monospace",
                      fontWeight: 600,
                      fontSize: { xs: "11.5px", sm: "12.5px" },
                      color: "#032517",
                      fontVariantNumeric: "tabular-nums",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {`${translate("measurement_show.delta_weight", {
                      _: "Δ Peso",
                    })}: ${weightDeltaVal > 0 ? "+" : ""}${weightDeltaVal.toFixed(1)} kg`}
                  </Typography>
                </Box>
              )}
              {skinfoldDeltaVal !== null && (
                <Box
                  data-testid="delta-skinfolds-chip"
                  sx={{
                    pl: 1,
                    borderLeft: "3px solid #c29b38",
                    minWidth: 0,
                  }}
                >
                  <Typography
                    variant="body2"
                    sx={{
                      fontFamily: "'JetBrains Mono', monospace",
                      fontWeight: 600,
                      fontSize: { xs: "11.5px", sm: "12.5px" },
                      color: "#5f4700",
                      fontVariantNumeric: "tabular-nums",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {`${translate("measurement_show.delta_skinfolds", {
                      _: "Δ Pliegues",
                    })}: ${skinfoldDeltaVal > 0 ? "+" : ""}${skinfoldDeltaVal.toFixed(1)} mm`}
                  </Typography>
                </Box>
              )}
            </Box>
          )}
        </Box>
      </Paper>

      {/* Categorized Ledger Cards Grid */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "minmax(0, 1fr)",
            md: "repeat(2, minmax(0, 1fr))",
            lg: "repeat(2, minmax(0, 1fr))",
          },
          gap: { xs: 2, sm: 2.5 },
          minWidth: 0,
        }}
      >
        {/* Card 1: Datos Básicos & Generales */}
        <Paper
          sx={{
            p: { xs: 1.5, sm: 2.5 },
            width: "100%",
            maxWidth: "100%",
            minWidth: 0,
            boxSizing: "border-box",
            border: "1px solid rgba(3, 37, 23, 0.15)",
            borderTop: "3px solid #1b3b2b",
            borderRadius: 1,
            backgroundColor: "#fff",
          }}
        >
          <Typography
            variant="h6"
            sx={{
              fontFamily: "'EB Garamond', serif",
              fontWeight: 700,
              color: "#032517",
              mb: 1.5,
              pb: 0.5,
              borderBottom: "1px solid rgba(3, 37, 23, 0.12)",
            }}
          >
            {translate("measurement_show.section_a", {
              _: "Sección A: Datos Básicos & Evaluación",
            })}
          </Typography>
          <MetricItem
            label={translate("measurement_show.control_number", {
              _: "Número de Control",
            })}
            value={record.control}
          />
          <MetricItem
            label={translate("measurement_show.height", { _: "Talla" })}
            value={record.height}
            unit="cm"
          />
          <MetricItem
            label={translate("measurement_show.weight", { _: "Peso" })}
            value={record.weight}
            unit="kg"
          />
          <MetricItem
            label={translate("measurement_show.wingspan", { _: "Envergadura" })}
            value={record.wingspan}
            unit="cm"
          />
          <MetricItem
            label={translate("measurement_show.training_period", {
              _: "Período de Entrenamiento",
            })}
            value={record.training_period}
            multiline
          />
          <MetricItem
            label={translate("measurement_show.notes", {
              _: "Notas de Evaluación",
            })}
            value={record.notes}
            multiline
          />
        </Paper>

        {/* Card 2: Pliegues Cutáneos (ISAK) */}
        <Paper
          sx={{
            p: { xs: 1.5, sm: 2.5 },
            width: "100%",
            maxWidth: "100%",
            minWidth: 0,
            boxSizing: "border-box",
            border: "1px solid rgba(3, 37, 23, 0.15)",
            borderTop: "3px solid #c29b38",
            borderRadius: 1,
            backgroundColor: "#fff",
          }}
        >
          <Typography
            variant="h6"
            sx={{
              fontFamily: "'EB Garamond', serif",
              fontWeight: 700,
              color: "#775a00",
              mb: 1.5,
              pb: 0.5,
              borderBottom: "1px solid rgba(194, 155, 56, 0.2)",
            }}
          >
            {translate("measurement_show.section_b", {
              _: "Sección B: Pliegues Cutáneos (mm)",
            })}
          </Typography>
          <MetricItem
            label={translate("measurement_show.triceps", { _: "Tríceps" })}
            value={record.plg_triceps ?? record.triceps}
            unit="mm"
          />
          <MetricItem
            label={translate("measurement_show.biceps", { _: "Bíceps" })}
            value={record.plg_bicep ?? record.biceps}
            unit="mm"
          />
          <MetricItem
            label={translate("measurement_show.subscapular", {
              _: "Subescapular",
            })}
            value={record.plg_subscapular ?? record.subscapular}
            unit="mm"
          />
          <MetricItem
            label={translate("measurement_show.iliac_crest", {
              _: "Cresta Ilíaca",
            })}
            value={record.plg_suprailiac ?? record.iliac_crest}
            unit="mm"
          />
          <MetricItem
            label={translate("measurement_show.supraspinale", {
              _: "Supraespinal",
            })}
            value={record.plg_supraspinal ?? record.supraspinale}
            unit="mm"
          />
          <MetricItem
            label={translate("measurement_show.abdominal", { _: "Abdominal" })}
            value={record.plg_abdominal ?? record.abdominal}
            unit="mm"
          />
          <MetricItem
            label={translate("measurement_show.front_thigh", {
              _: "Muslo Anterior",
            })}
            value={record.plg_thigh ?? record.front_thigh}
            unit="mm"
          />
          <MetricItem
            label={translate("measurement_show.medial_calf", {
              _: "Pantorrilla Medial",
            })}
            value={record.plg_calf ?? record.medial_calf}
            unit="mm"
          />
          <MetricItem
            label={translate("measurement_show.chest_fold", {
              _: "Pectoral / Pecho",
            })}
            value={record.plg_chest}
            unit="mm"
          />
          <MetricItem
            label={translate("measurement_show.midaxillary_fold", {
              _: "Axilar Medio",
            })}
            value={record.plg_armpit}
            unit="mm"
          />
        </Paper>

        {/* Card 3: Perímetros Corporales */}
        <Paper
          sx={{
            p: { xs: 1.5, sm: 2.5 },
            width: "100%",
            maxWidth: "100%",
            minWidth: 0,
            boxSizing: "border-box",
            border: "1px solid rgba(3, 37, 23, 0.15)",
            borderTop: "3px solid #1b3b2b",
            borderRadius: 1,
            backgroundColor: "#fff",
          }}
        >
          <Typography
            variant="h6"
            sx={{
              fontFamily: "'EB Garamond', serif",
              fontWeight: 700,
              color: "#032517",
              mb: 1.5,
              pb: 0.5,
              borderBottom: "1px solid rgba(3, 37, 23, 0.12)",
            }}
          >
            {translate("measurement_show.section_c", {
              _: "Sección C: Perímetros Corporales (cm)",
            })}
          </Typography>
          <MetricItem
            label={translate("measurement_show.arm_relaxed", {
              _: "Brazo Relajado",
            })}
            value={record.prm_arm ?? record.arm_relaxed}
            unit="cm"
          />
          <MetricItem
            label={translate("measurement_show.arm_flexed", {
              _: "Brazo Flexionado",
            })}
            value={record.prm_arm_contracted ?? record.arm_flexed}
            unit="cm"
          />
          <MetricItem
            label={translate("measurement_show.wrist", { _: "Muñeca" })}
            value={record.prm_wrist ?? record.wrist}
            unit="cm"
          />
          <MetricItem
            label={translate("measurement_show.waist", { _: "Cintura" })}
            value={record.prm_waist ?? record.waist}
            unit="cm"
          />
          <MetricItem
            label={translate("measurement_show.hip", { _: "Cadera" })}
            value={record.prm_hip ?? record.hip}
            unit="cm"
          />
          <MetricItem
            label={translate("measurement_show.thigh", {
              _: "Muslo Superior",
            })}
            value={record.prm_thigh ?? record.thigh}
            unit="cm"
          />
          <MetricItem
            label={translate("measurement_show.calf", { _: "Pantorrilla" })}
            value={record.prm_calf ?? record.calf}
            unit="cm"
          />
          <MetricItem
            label={translate("measurement_show.chest", { _: "Tórax" })}
            value={record.prm_chest ?? record.chest}
            unit="cm"
          />
        </Paper>

        {/* Card 4: Diámetros Óseos & Somatotipo de Referencia */}
        <Paper
          sx={{
            p: { xs: 1.5, sm: 2.5 },
            width: "100%",
            maxWidth: "100%",
            minWidth: 0,
            boxSizing: "border-box",
            border: "1px solid rgba(3, 37, 23, 0.15)",
            borderTop: "3px solid #c29b38",
            borderRadius: 1,
            backgroundColor: "#fff",
          }}
        >
          <Typography
            variant="h6"
            sx={{
              fontFamily: "'EB Garamond', serif",
              fontWeight: 700,
              color: "#775a00",
              mb: 1.5,
              pb: 0.5,
              borderBottom: "1px solid rgba(194, 155, 56, 0.2)",
            }}
          >
            {translate("measurement_show.section_d", {
              _: "Sección D: Diámetros Óseos (cm)",
            })}
          </Typography>
          <MetricItem
            label={translate("measurement_show.humerus_elbow", {
              _: "Biepicondilar Húmero / Codo",
            })}
            value={record.dm_elbow}
            unit="cm"
          />
          <MetricItem
            label={translate("measurement_show.femur_knee", {
              _: "Biepicondilar Fémur / Rodilla",
            })}
            value={record.dm_knee}
            unit="cm"
          />
          <MetricItem
            label={translate("measurement_show.wrist_bistyloid", {
              _: "Biestiloideo Muñeca",
            })}
            value={record.dm_wrist}
            unit="cm"
          />

          {referencedSomatotype.sport && (
            <>
              <Divider sx={{ my: 1.5, borderColor: "rgba(3, 37, 23, 0.1)" }} />
              <MetricItem
                label={translate("measurement_show.ref_somatotype", {
                  _: "Deporte de Referencia",
                })}
                value={referencedSomatotype.sport}
              />
              <MetricItem
                label={translate("measurement_show.xy_coords", {
                  _: "Coordenadas Referencia (X, Y)",
                })}
                value={`X: ${referencedSomatotype.x}, Y: ${referencedSomatotype.y}`}
              />
            </>
          )}
        </Paper>

        {/* Card 5: Coordenadas, Somatotipo & Indicadores Calculados */}
        <Paper
          sx={{
            p: { xs: 1.5, sm: 2.5 },
            width: "100%",
            maxWidth: "100%",
            minWidth: 0,
            boxSizing: "border-box",
            border: "1px solid rgba(3, 37, 23, 0.15)",
            borderTop: "3px solid #1b3b2b",
            borderRadius: 1,
            backgroundColor: "#fff",
          }}
        >
          <Typography
            variant="h6"
            sx={{
              fontFamily: "'EB Garamond', serif",
              fontWeight: 700,
              color: "#032517",
              mb: 1.5,
              pb: 0.5,
              borderBottom: "1px solid rgba(3, 37, 23, 0.12)",
            }}
          >
            {translate("measurement_show.section_e", {
              _: "Sección E: Somatotipo & Composición Corporal",
            })}
          </Typography>
          {results && (
            <>
              <MetricItem
                label={translate("measurement_show.calculated_bmi", {
                  _: "IMC Calculado",
                })}
                value={results.imc != null ? results.imc.toFixed(2) : null}
                unit="kg/m²"
              />
              <MetricItem
                label={translate("measurement_show.endomorphy", {
                  _: "Endomorfia",
                })}
                value={results.endomorph != null ? results.endomorph.toFixed(2) : null}
              />
              <MetricItem
                label={translate("measurement_show.mesomorphy", {
                  _: "Mesomorfia",
                })}
                value={results.mesomorph != null ? results.mesomorph.toFixed(2) : null}
              />
              <MetricItem
                label={translate("measurement_show.ectomorphy", {
                  _: "Ectomorfia",
                })}
                value={results.ectomorph != null ? results.ectomorph.toFixed(2) : null}
              />
              <MetricItem
                label={translate("measurement_show.coord_x", {
                  _: "Coordenada X (Somatocarta)",
                })}
                value={results.resultX != null ? results.resultX.toFixed(2) : (record.x ?? null)}
              />
              <MetricItem
                label={translate("measurement_show.coord_y", {
                  _: "Coordenada Y (Somatocarta)",
                })}
                value={results.resultY != null ? results.resultY.toFixed(2) : (record.y ?? null)}
              />
              <MetricItem
                label={translate("measurement_show.fat_yuhasz", {
                  _: "Masa Grasa Estimada (Yuhasz)",
                })}
                value={results.yhaszFatPercentage != null ? results.yhaszFatPercentage.toFixed(1) : null}
                unit="%"
              />
              <MetricItem
                label={translate("measurement_show.fat_faulkner", {
                  _: "Masa Grasa Estimada (Faulkner)",
                })}
                value={results.faulknerFatPercentage != null ? results.faulknerFatPercentage.toFixed(1) : null}
                unit="%"
              />
              <MetricItem
                label={translate("measurement_show.sum_6_skinfolds", {
                  _: "Suma de 6 Pliegues",
                })}
                value={results.sumOfPlgs != null ? results.sumOfPlgs.toFixed(1) : null}
                unit="mm"
              />
            </>
          )}
          <MetricItem
            label={translate("measurement_show.fitness_level", {
              _: "Nivel de Condición Física",
            })}
            value={record.fitness_level}
          />
        </Paper>

        {/* Card 6: Exámenes Paraclínicos & Laboratorio */}
        <Paper
          sx={{
            p: { xs: 1.5, sm: 2.5 },
            width: "100%",
            maxWidth: "100%",
            minWidth: 0,
            boxSizing: "border-box",
            border: "1px solid rgba(3, 37, 23, 0.15)",
            borderTop: "3px solid #c29b38",
            borderRadius: 1,
            backgroundColor: "#fff",
            gridColumn: { xs: "1", md: "span 2" },
          }}
        >
          <Box
            sx={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              mb: 1.5,
              pb: 0.5,
              borderBottom: "1px solid rgba(194, 155, 56, 0.2)",
              flexWrap: "wrap",
              gap: 1,
            }}
          >
            <Typography
              variant="h6"
              sx={{
                fontFamily: "'EB Garamond', serif",
                fontWeight: 700,
                color: "#775a00",
                display: "flex",
                alignItems: "center",
                gap: 1,
              }}
            >
              <LocalPharmacyIcon aria-hidden="true" sx={{ color: "#775a00", fontSize: 20, flexShrink: 0 }} />
              {translate("measurement_show.section_f", {
                _: "Sección F: Exámenes Paraclínicos & Laboratorio (Opcionales)",
              })}
            </Typography>
          </Box>

          <Box
            className="measurement-paraclinicals-grid"
            sx={{
              display: "grid",
              gridTemplateColumns: {
                xs: "minmax(0, 1fr)",
                sm: "repeat(2, minmax(0, 1fr))",
                md: "repeat(3, minmax(0, 1fr))",
              },
              columnGap: { sm: 2.5 },
              rowGap: 0,
              minWidth: 0,
            }}
          >
            <MetricItem
              label={translate("measurement_show.blood_pressure", { _: "Presión Arterial" })}
              value={record.blood_pressure}
            />
            <MetricItem
              label={translate("measurement_show.glucose", { _: "Glucosa en Ayunas" })}
              value={record.glucose}
              unit="mg/dL"
            />
            <MetricItem
              label={translate("measurement_show.hba1c", { _: "Hemoglobina Glicosilada (HbA1c)" })}
              value={record.hba1c}
              unit="%"
            />
            <MetricItem
              label={translate("measurement_show.hemoglobin", { _: "Hemoglobina / Hto" })}
              value={record.hemoglobin}
              unit="g/dL"
            />
            <MetricItem
              label={translate("measurement_show.cholesterol_total", { _: "Colesterol Total" })}
              value={record.cholesterol_total}
              unit="mg/dL"
            />
            <MetricItem
              label={translate("measurement_show.cholesterol_hdl", { _: "Colesterol HDL" })}
              value={record.cholesterol_hdl}
              unit="mg/dL"
            />
            <MetricItem
              label={translate("measurement_show.cholesterol_ldl", { _: "Colesterol LDL" })}
              value={record.cholesterol_ldl}
              unit="mg/dL"
            />
            <MetricItem
              label={translate("measurement_show.triglycerides", { _: "Triglicéridos" })}
              value={record.triglycerides}
              unit="mg/dL"
            />
            <MetricItem
              label={translate("measurement_show.creatinine", { _: "Creatinina Sérica" })}
              value={record.creatinine}
              unit="mg/dL"
            />
            <MetricItem
              label={translate("measurement_show.uric_acid", { _: "Ácido Úrico" })}
              value={record.uric_acid}
              unit="mg/dL"
            />
            <MetricItem
              label={translate("measurement_show.thyroid_panel", { _: "Perfil Tiroideo (T3 / T4)" })}
              value={record.t3_t4}
            />
            <MetricItem
              label={translate("measurement_show.paraclinicals_notes", { _: "Notas Paraclínicas" })}
              value={record.paraclinicals_notes}
              multiline
            />
          </Box>
        </Paper>
      </Box>

      {/* Prominent Bottom Action Bar for Quick Navigation */}
      <Paper
        sx={{
          mt: { xs: 2.5, sm: 3.5 },
          p: { xs: 1.75, sm: 2.5 },
          width: "100%",
          maxWidth: "100%",
          minWidth: 0,
          boxSizing: "border-box",
          backgroundColor: "#faf7f2",
          border: "2px solid #1b3b2b",
          borderRadius: 1,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 2,
        }}
      >
        <Box sx={{ minWidth: 0 }}>
          <Typography
            variant="subtitle1"
            sx={{
              fontFamily: "'EB Garamond', serif",
              fontWeight: 700,
              color: "#032517",
              overflowWrap: "anywhere",
            }}
          >
            {translate("measurement_show.bottom_banner_title", {
              _: "Diagnóstico Morfológico & Análisis de Resultados",
            })}
          </Typography>
          <Typography
            variant="body2"
            sx={{
              color: "#424843",
              fontSize: "13px",
              fontFamily: "'Inter', sans-serif",
              overflowWrap: "anywhere",
            }}
          >
            {translate("measurement_show.bottom_banner_desc", {
              _: "Consulte la Somatocarta interactiva, distribución de masas corporales y gráficos comparativos.",
            })}
          </Typography>
        </Box>
        <Box sx={{ display: "flex", gap: 1.5, flexWrap: "wrap", width: { xs: "100%", sm: "auto" }, minWidth: 0 }}>
          {isFeatureEnabled("results_analytics") && (
            <Button
              component={RouterLink}
              to={`/results/${record.id}`}
              variant="contained"
              startIcon={<AnalyticsIcon aria-hidden="true" />}
              sx={{
                width: { xs: "100%", sm: "auto" },
                minHeight: { xs: 48, sm: 42 },
                backgroundColor: "#1b3b2b",
                color: "#fed269",
                fontFamily: "'EB Garamond', serif",
                fontSize: "15px",
                fontWeight: 700,
                border: "1px solid #c29b38",
                px: 2,
                py: 1,
                "&:hover": { backgroundColor: "#032517", color: "#fff" },
              }}
            >
              {translate("measurement_show.consult_analytics_btn", {
                _: "Consultar Diagnóstico & Somatocarta",
              })}
            </Button>
          )}
          {record.user_id && (
            <Button
              component={RouterLink}
              to={`/measurement/create?user_id=${record.user_id}`}
              variant="outlined"
              startIcon={<PostAddIcon aria-hidden="true" />}
              sx={{
                width: { xs: "100%", sm: "auto" },
                minHeight: { xs: 48, sm: 42 },
                borderColor: "#1b3b2b",
                color: "#1b3b2b",
                backgroundColor: "#fff",
                fontFamily: "'Inter', sans-serif",
                fontWeight: 600,
                "&:hover": { backgroundColor: "rgba(27, 59, 43, 0.05)" },
              }}
            >
              {translate("user_show.new_measurement_btn", {
                _: "Nueva Medición",
              })}
            </Button>
          )}
        </Box>
      </Paper>
    </Box>
  );
});

export const MeasurementShowPageTable = React.memo(() => {
  return (
    <Show
      component="div"
      actions={false}
      sx={{
        width: "100%",
        maxWidth: "100%",
        minWidth: 0,
        boxSizing: "border-box",
        "& .RaShow-card, & .RaShow-main": {
          width: "100%",
          maxWidth: "100%",
          minWidth: 0,
          backgroundColor: "transparent",
          border: "none",
          p: 0,
          m: 0,
        },
      }}
    >
      <MeasurementShowLayout />
    </Show>
  );
});
