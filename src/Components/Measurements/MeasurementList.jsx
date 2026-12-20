import React from "react";
import {
  Datagrid,
  DateField,
  NumberField,
  ReferenceField,
  TextField,
  EditButton,
  DeleteButton,
  BulkDeleteButton,
  ExportButton,
  TopToolbar,
  TextInput,
  RecordContextProvider,
  useTranslate,
  useListContext,
  usePermissions,
  FunctionField,
} from "react-admin";
import { SafeList as List } from "../Layout/SafeList";
import { useMediaQuery, Box, Typography, Paper, Button } from "@mui/material";
import StraightenIcon from "@mui/icons-material/Straighten";
import LocalPharmacyIcon from "@mui/icons-material/LocalPharmacy";
import AnalyticsIcon from "@mui/icons-material/Analytics";
import EditIcon from "@mui/icons-material/Edit";
import AddIcon from "@mui/icons-material/Add";
import { Link as RouterLink } from "react-router-dom";
import { useFeaturePreferences } from "../../config/features";

const MeasurementListActions = ({ hasCreate = true }) => {
  const translate = useTranslate();

  return (
    <TopToolbar
      sx={{
        display: "flex",
        alignItems: "center",
        flexWrap: "wrap",
        gap: 1,
        p: 0,
        minHeight: "unset",
      }}
    >
      {hasCreate && (
        <Button
          component={RouterLink}
          to="/measurement/create"
          variant="contained"
          size="small"
          startIcon={<AddIcon aria-hidden="true" fontSize="small" />}
          sx={{
            minHeight: { xs: 48, sm: 38 },
            px: 1.75,
            backgroundColor: "#1b3b2b",
            color: "#fcf9f4",
            fontFamily: "'Inter', sans-serif",
            fontWeight: 600,
            fontSize: "13px",
            textTransform: "none",
            "&:hover": { backgroundColor: "#032517" },
          }}
        >
          {translate("ra.action.create", { _: "Crear" })}
        </Button>
      )}
      <ExportButton
        sx={{
          minHeight: { xs: 48, sm: 38 },
          px: 1.5,
          border: "1px solid rgba(3, 37, 23, 0.28)",
          backgroundColor: "#ffffff",
          color: "#1b3b2b",
          fontWeight: 600,
          "&:hover": { backgroundColor: "rgba(27, 59, 43, 0.06)" },
        }}
      />
    </TopToolbar>
  );
};

const MeasurementMobileList = ({ embedded = false }) => {
  const { data, isPending } = useListContext();
  const translate = useTranslate();
  const { isFeatureEnabled } = useFeaturePreferences();
  const showResults = isFeatureEnabled("results_analytics");

  if (isPending || !Array.isArray(data)) {
    return null;
  }

  if (data.length === 0) {
    return (
      <Box
        sx={{
          p: 2.5,
          textAlign: "center",
          backgroundColor: embedded ? "transparent" : "#fcf9f4",
          border: embedded ? "none" : "1px solid rgba(3, 37, 23, 0.16)",
          borderRadius: "3px",
        }}
      >
        <Typography
          variant="subtitle1"
          sx={{
            fontFamily: "'EB Garamond', Georgia, serif",
            fontWeight: 700,
            color: "#032517",
          }}
        >
          {translate("measurement_list.empty_title", {
            _: "Sin evaluaciones antropométricas",
          })}
        </Typography>
        <Typography
          variant="body2"
          sx={{
            fontFamily: "'Inter', sans-serif",
            fontSize: "13px",
            color: "#424843",
            mt: 0.5,
          }}
        >
          {translate("measurement_list.empty_desc", {
            _: "No existen registros de protocolos ISAK capturados en el sistema.",
          })}
        </Typography>
      </Box>
    );
  }

  return (
    <Box
      component="ul"
      data-testid="measurement-mobile-list"
      sx={{
        listStyle: "none",
        p: 0,
        m: 0,
        width: "100%",
        maxWidth: "100%",
        minWidth: 0,
        display: "flex",
        flexDirection: "column",
        gap: embedded ? 0 : 1.5,
      }}
    >
      {data.map((record) => {
        const metricParts = [];
        if (record.weight != null && record.weight !== "") {
          metricParts.push(`${record.weight} kg`);
        }
        if (record.height != null && record.height !== "") {
          metricParts.push(`${record.height} cm`);
        }
        const dateSource = record.evaluation_date ? "evaluation_date" : "created_at";

        return (
          <RecordContextProvider key={record.id} value={record}>
            <Box
              component="li"
              sx={
                embedded
                  ? {
                      py: 1.5,
                      borderBottom: "1px solid rgba(3, 37, 23, 0.14)",
                      "&:last-child": { borderBottom: "none", pb: 0.5 },
                      minWidth: 0,
                    }
                  : {
                      backgroundColor: "#fcf9f4",
                      border: "1px solid rgba(3, 37, 23, 0.18)",
                      borderLeft: "4px solid #1b3b2b",
                      borderRadius: "3px",
                      p: 1.5,
                      minWidth: 0,
                      boxSizing: "border-box",
                    }
              }
            >
              {/* Primary card body link -> Show view (no nested interactive controls) */}
              <Box
                component={RouterLink}
                to={`/measurement/${record.id}/show`}
                sx={{
                  display: "block",
                  textDecoration: "none",
                  color: "inherit",
                  minHeight: 48,
                  minWidth: 0,
                  borderRadius: "2px",
                  "&:focus-visible": {
                    outline: "2px solid #1b3b2b",
                    outlineOffset: "2px",
                  },
                }}
              >
                <Box
                  sx={{
                    display: "flex",
                    alignItems: "baseline",
                    justifyContent: "space-between",
                    gap: 1,
                    mb: 0.5,
                    minWidth: 0,
                  }}
                >
                  <Typography
                    component="div"
                    sx={{
                      fontFamily: "'EB Garamond', Georgia, serif",
                      fontWeight: 700,
                      fontSize: "17px",
                      lineHeight: 1.25,
                      color: "#032517",
                      minWidth: 0,
                      overflowWrap: "anywhere",
                      "& span": {
                        fontFamily: "inherit",
                        fontWeight: "inherit",
                        fontSize: "inherit",
                        color: "inherit",
                      },
                    }}
                  >
                    <ReferenceField source="user_id" reference="user" link={false} />
                  </Typography>
                  <Typography
                    component="span"
                    sx={{
                      fontFamily: "'JetBrains Mono', monospace",
                      fontWeight: 700,
                      fontSize: "12px",
                      color: "#775a00",
                      whiteSpace: "nowrap",
                      flexShrink: 0,
                    }}
                  >
                    {`Control #${record.control || record.id}`}
                  </Typography>
                </Box>

                <Box
                  sx={{
                    display: "flex",
                    flexWrap: "wrap",
                    alignItems: "center",
                    gap: 1,
                    color: "#424843",
                    fontSize: "13px",
                    fontFamily: "'JetBrains Mono', monospace",
                    fontVariantNumeric: "tabular-nums",
                  }}
                >
                  {record[dateSource] && (
                    <Box component="span" sx={{ color: "#424843" }}>
                      <DateField record={record} source={dateSource} />
                    </Box>
                  )}
                  {metricParts.length > 0 && (
                    <Box
                      component="span"
                      sx={{ fontWeight: 600, color: "#032517" }}
                    >
                      {record[dateSource] ? `· ${metricParts.join(" · ")}` : metricParts.join(" · ")}
                    </Box>
                  )}
                </Box>

                {(record.training_period || record.notes) && (
                  <Box sx={{ mt: 0.75, minWidth: 0 }}>
                    {record.training_period && (
                      <Typography
                        variant="body2"
                        sx={{
                          fontFamily: "'Inter', sans-serif",
                          fontSize: "12.5px",
                          fontWeight: 600,
                          color: "#1b3b2b",
                          overflowWrap: "anywhere",
                        }}
                      >
                        {record.training_period}
                      </Typography>
                    )}
                    {record.notes && (
                      <Typography
                        variant="body2"
                        sx={{
                          fontFamily: "'Inter', sans-serif",
                          fontSize: "12.5px",
                          color: "#424843",
                          lineHeight: 1.4,
                          mt: 0.25,
                          overflowWrap: "anywhere",
                          display: "-webkit-box",
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: "vertical",
                          overflow: "hidden",
                        }}
                      >
                        {record.notes}
                      </Typography>
                    )}
                  </Box>
                )}
              </Box>

              {/* Sibling Action Row (48px touch targets) */}
              <Box
                sx={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: 1,
                  mt: 1.25,
                  pt: 1,
                  borderTop: "1px solid rgba(3, 37, 23, 0.1)",
                }}
              >
                {showResults && (
                  <Button
                    component={RouterLink}
                    to={`/results/${record.id}`}
                    variant="contained"
                    size="small"
                    startIcon={<AnalyticsIcon aria-hidden="true" fontSize="small" />}
                    sx={{
                      minHeight: 48,
                      flex: "1 1 140px",
                      backgroundColor: "#1b3b2b",
                      color: "#fed269",
                      fontFamily: "'EB Garamond', Georgia, serif",
                      fontWeight: 700,
                      fontSize: "14px",
                      textTransform: "none",
                      border: "1px solid #c29b38",
                      boxShadow: "none",
                      "&:hover": {
                        backgroundColor: "#032517",
                        color: "#fff",
                      },
                    }}
                  >
                    {translate("myroot.results", { _: "Ver Resultados" })}
                  </Button>
                )}
                <Button
                  component={RouterLink}
                  to={`/measurement/${record.id}`}
                  variant="outlined"
                  size="small"
                  startIcon={<EditIcon aria-hidden="true" fontSize="small" />}
                  sx={{
                    minHeight: 48,
                    minWidth: 48,
                    flex: showResults ? "0 1 auto" : "1 1 100%",
                    px: 1.75,
                    borderColor: "#1b3b2b",
                    color: "#1b3b2b",
                    backgroundColor: "#ffffff",
                    fontFamily: "'Inter', sans-serif",
                    fontWeight: 600,
                    fontSize: "13px",
                    textTransform: "none",
                    "&:hover": { backgroundColor: "rgba(27, 59, 43, 0.06)" },
                  }}
                >
                  {translate("ra.action.edit", { _: "Editar" })}
                </Button>
              </Box>
            </Box>
          </RecordContextProvider>
        );
      })}
    </Box>
  );
};

const MeasurementListHeader = () => {
  const translate = useTranslate();
  const { total, data } = useListContext();
  const { permissions } = usePermissions();
  const count = total !== undefined ? total : (data ? Object.keys(data).length : 0);
  const isNutritionist = permissions?.role === "nutritionist";

  return (
    <Paper
      elevation={0}
      sx={{
        p: { xs: 1.5, sm: 2, md: 2.5 },
        mb: { xs: 2, sm: 2.5 },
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
        justifyContent: "space-between",
        flexWrap: "wrap",
        gap: { xs: 1.5, sm: 2 },
      }}
    >
      <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, minWidth: 0, flex: "1 1 240px" }}>
        <Box
          aria-hidden="true"
          sx={{
            width: 44,
            height: 44,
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
          <StraightenIcon aria-hidden="true" fontSize="small" />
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
            {translate("measurement_list.title", {
              _: "Índice de Evaluaciones Antropométricas",
            })}
          </Typography>
          <Typography
            variant="body2"
            sx={{
              fontFamily: "'Inter', sans-serif",
              color: "#424843",
              fontSize: "13px",
              lineHeight: 1.4,
              display: "block",
              mt: 0.35,
              overflowWrap: "anywhere",
            }}
          >
            {translate("measurement_list.subtitle", {
              _: "Registro Oficial de Protocolos ISAK y Somatocartas",
            })}
          </Typography>
        </Box>
      </Box>

      <Box
        sx={{
          display: "flex",
          flexDirection: { xs: "column", sm: "row" },
          alignItems: { xs: "flex-start", sm: "center" },
          gap: { xs: 0.5, sm: 2 },
          minWidth: 0,
          maxWidth: "100%",
        }}
      >
        {isNutritionist && (
          <Typography
            variant="body2"
            sx={{
              display: "inline-flex",
              alignItems: "center",
              gap: 0.6,
              color: "#1b3b2b",
              fontFamily: "'Inter', sans-serif",
              fontWeight: 600,
              fontSize: "12.5px",
              overflowWrap: "anywhere",
            }}
          >
            <LocalPharmacyIcon aria-hidden="true" sx={{ fontSize: 16, color: "#1b3b2b", flexShrink: 0 }} />
            {translate("auth.specialist_assigned", {
              _: "Asignado a su consulta profesional",
            })}
          </Typography>
        )}
        <Typography
          variant="body2"
          sx={{
            pl: { xs: 0, sm: 1.5 },
            borderLeft: { xs: "none", sm: "2px solid #c29b38" },
            color: "#775a00",
            fontFamily: "'JetBrains Mono', monospace",
            fontWeight: 700,
            fontSize: "12.5px",
            fontVariantNumeric: "tabular-nums",
          }}
        >
          {translate("measurement_list.total_evaluations", {
            count,
            _: `Evaluaciones Totales: ${count}`,
          })}
        </Typography>
      </Box>
    </Paper>
  );
};

const MeasurementListLedgerFooter = () => {
  const translate = useTranslate();
  const { total, data } = useListContext();
  const count = total !== undefined ? total : (data ? Object.keys(data).length : 0);

  return (
    <Box
      sx={{
        px: 2.5,
        py: 1.5,
        backgroundColor: "#faf7f2",
        borderTop: "2px solid #c29b38",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        flexWrap: "wrap",
        gap: 1.5,
      }}
    >
      <Typography
        variant="caption"
        sx={{
          fontFamily: "'EB Garamond', Georgia, serif",
          fontStyle: "italic",
          fontSize: "13.5px",
          color: "#424843",
          letterSpacing: "0.02em",
        }}
      >
        {translate("measurement_list.ledger_folio", {
          _: "Registro Oficial del Cuaderno Antropométrico • Folio de Archivo Activo",
        })}
      </Typography>
      <Typography
        variant="body2"
        sx={{
          fontFamily: "'JetBrains Mono', monospace",
          fontWeight: 700,
          fontSize: "12px",
          color: "#032517",
          fontVariantNumeric: "tabular-nums",
        }}
      >
        {translate("measurement_list.active_entries", {
          count,
          _: `Total Registrados: ${count}`,
        })}
      </Typography>
    </Box>
  );
};

export const MeasurementList = (props) => {
  const isSmall = useMediaQuery((theme) => theme.breakpoints.down("md"));
  const { permissions } = usePermissions();
  const translate = useTranslate();
  const { isFeatureEnabled } = useFeaturePreferences();

  const measurementFilters = React.useMemo(
    () => [
      <TextInput
        key="search"
        label={translate("ra.action.search", { _: "Buscar" })}
        source="notes@_ilike"
        alwaysOn
        slotProps={{
          htmlInput: {
            spellCheck: false,
            autoCorrect: "off",
            autoCapitalize: "none",
            inputMode: "search",
            enterKeyHint: "search",
          },
        }}
        sx={{
          "& .MuiOutlinedInput-root": {
            backgroundColor: "#fcf9f4",
            borderRadius: "2px",
            fontFamily: "'Inter', sans-serif",
            minHeight: { xs: 48, sm: "auto" },
            "& fieldset": {
              borderColor: "rgba(3, 37, 23, 0.25)",
            },
            "&:hover fieldset": {
              borderColor: "#1b3b2b",
            },
            "&.Mui-focused fieldset": {
              borderColor: "#c29b38",
            },
          },
          "& .MuiInputBase-input": {
            fontSize: { xs: "16px", sm: "0.95rem" },
          },
        }}
      />,
    ],
    [translate]
  );

  const { embedded = false, ...listProps } = props;
  const isNutritionist = permissions?.role === "nutritionist";
  const mergedFilter =
    isNutritionist && permissions?.nutritionistId
      ? { ...(listProps.filter || {}), nutritionist_id: permissions.nutritionistId }
      : listProps.filter;

  return (
    <Box
      sx={{
        p: embedded ? 0 : { xs: 0.5, sm: 2 },
        width: "100%",
        maxWidth: "100%",
        minWidth: 0,
        boxSizing: "border-box",
      }}
    >
      <List
        {...listProps}
        hasCreate={embedded ? false : listProps.hasCreate}
        actions={
          embedded
            ? false
            : listProps.actions ?? (
                <MeasurementListActions hasCreate={listProps.hasCreate !== false} />
              )
        }
        filters={embedded ? undefined : measurementFilters}
        filter={mergedFilter}
        component="div"
      >
        {!embedded && <MeasurementListHeader />}
        {isSmall ? (
          <MeasurementMobileList embedded={embedded} />
        ) : (
          <Box
            component={embedded ? "div" : Paper}
            {...(embedded ? {} : { elevation: 0 })}
            sx={{
              width: "100%",
              maxWidth: "100%",
              boxSizing: "border-box",
              border: embedded ? "1px solid rgba(3, 37, 23, 0.14)" : "2px solid #1b3b2b",
              borderRadius: "3px",
              overflow: "hidden",
              backgroundColor: "#fff",
              boxShadow: embedded ? "none" : "0 2px 10px rgba(27, 59, 43, 0.08)",
            }}
          >
            <Box
              role="region"
              tabIndex={0}
              aria-label={translate("measurement_list.title", {
                _: "Índice de Evaluaciones Antropométricas",
              })}
              className="vintage-table-container"
              sx={{
                width: "100%",
                maxWidth: "100%",
                overflowX: "auto",
                WebkitOverflowScrolling: "touch",
              }}
            >
              <Datagrid
                rowClick="show"
                bulkActionButtons={<BulkDeleteButton mutationMode="pessimistic" />}
                sx={{
                  width: "100%",
                  boxShadow: "none",
                "& .MuiTableCell-head": {
                  fontWeight: 700,
                  backgroundColor: "#1b3b2b",
                  color: "#fcf9f4",
                  fontFamily: "'EB Garamond', Georgia, serif",
                  fontSize: "12px",
                  letterSpacing: "0.03em",
                  borderBottom: "2px solid #c29b38",
                  borderRight: "1px solid rgba(252, 249, 244, 0.12)",
                  padding: "10px 7px",
                  textTransform: "uppercase",
                  whiteSpace: "nowrap",
                  "& .MuiTableSortLabel-root": {
                    color: "#fcf9f4 !important",
                    "& .MuiTableSortLabel-icon": {
                      color: "#fed269 !important",
                    },
                  },
                },
                "& .MuiTableCell-body": {
                  fontFamily: "'Inter', sans-serif",
                  fontSize: "12.5px",
                  color: "#1c1c19",
                  padding: "9px 7px",
                  borderBottom: "1px solid rgba(27, 59, 43, 0.09)",
                  borderRight: "1px solid rgba(27, 59, 43, 0.05)",
                  verticalAlign: "middle",
                },
                "& .MuiTableCell-body.column-notes, & .MuiTableCell-body.column-training_period": {
                  maxWidth: 140,
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                },
                "& .MuiTableCell-body.column-referenced_somatotype_id": {
                  maxWidth: 140,
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                },
                "& .MuiTableRow-root:hover": {
                  backgroundColor: "rgba(245, 239, 230, 0.95) !important",
                  borderLeft: "4px solid #c29b38",
                },
                "& .MuiTableRow-root:nth-of-type(even)": {
                  backgroundColor: "#faf7f2",
                },
                "& .MuiTableCell-body.column-id span": {
                  display: "inline-block",
                  fontFamily: "'JetBrains Mono', monospace",
                  fontWeight: 700,
                  fontSize: "12px",
                  backgroundColor: "#fcf9f4",
                  border: "1px solid #1b3b2b",
                  boxShadow: "1px 1px 0px rgba(27, 59, 43, 0.7)",
                  px: 0.8,
                  py: 0.2,
                  borderRadius: "1px",
                  color: "#032517",
                },
                "& .MuiTableCell-body.column-control span": {
                  display: "inline-block",
                  fontFamily: "'JetBrains Mono', monospace",
                  fontWeight: 700,
                  fontSize: "12px",
                  backgroundColor: "rgba(194, 155, 56, 0.15)",
                  border: "1px solid #c29b38",
                  color: "#775a00",
                  px: 0.8,
                  py: 0.2,
                  borderRadius: "1px",
                },
                "& .MuiTableCell-body.column-height, & .MuiTableCell-body.column-weight": {
                  fontFamily: "'JetBrains Mono', monospace",
                  fontWeight: 600,
                  fontVariantNumeric: "tabular-nums",
                  color: "#032517",
                },
                "& .MuiTableCell-body.column-evaluation_date, & .MuiTableCell-body.column-created_at, & .MuiTableCell-body.column-updated_at": {
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: "12.5px",
                  color: "#424843",
                },
              }}
            >
              <TextField source="id" />
              <ReferenceField source="user_id" reference="user" />
              <ReferenceField
                source="referenced_somatotype_id"
                reference="referenced_somatotype"
              />
              <ReferenceField source="nutritionist_id" reference="nutritionist" />
              <NumberField source="control" />
              <NumberField source="height" />
              <NumberField source="weight" />
              <DateField source="evaluation_date" />
              <TextField source="notes" />
              <TextField source="training_period" />
              <DateField source="created_at" />
              {isFeatureEnabled("results_analytics") && (
                <FunctionField
                  label={translate("myroot.results", { _: "Resultados" })}
                  render={(record) => (
                    <Button
                      component={RouterLink}
                      to={`/results/${record.id}`}
                      variant="contained"
                      size="small"
                      startIcon={<AnalyticsIcon fontSize="small" />}
                      onClick={(e) => e.stopPropagation()}
                      sx={{
                        backgroundColor: "#1b3b2b",
                        color: "#fed269",
                        fontFamily: "'EB Garamond', Georgia, serif",
                        fontWeight: 700,
                        fontSize: "12.5px",
                        textTransform: "none",
                        whiteSpace: "nowrap",
                        py: 0.3,
                        px: 1.2,
                        border: "1px solid #c29b38",
                        boxShadow: "none",
                        "&:hover": {
                          backgroundColor: "#032517",
                          color: "#fff",
                        },
                      }}
                    >
                      {translate("myroot.results", { _: "Resultados" })}
                    </Button>
                  )}
                />
              )}
              <EditButton />
              <DeleteButton className="delete-button" mutationMode="pessimistic" />
            </Datagrid>
          </Box>
          {!embedded && <MeasurementListLedgerFooter />}
        </Box>
        )}
      </List>
    </Box>
  );
};

