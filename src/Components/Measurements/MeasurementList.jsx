import React from "react";
import {
  Datagrid,
  DateField,
  NumberField,
  ReferenceField,
  TextField,
  EditButton,
  DeleteButton,
  SimpleList,
  TextInput,
  useTranslate,
  useListContext,
  usePermissions,
  FunctionField,
} from "react-admin";
import { SafeList as List } from "../Layout/SafeList";
import { useMediaQuery, Box, Typography, Paper, Chip, Button } from "@mui/material";
import StraightenIcon from "@mui/icons-material/Straighten";
import LocalPharmacyIcon from "@mui/icons-material/LocalPharmacy";
import AnalyticsIcon from "@mui/icons-material/Analytics";
import { Link as RouterLink } from "react-router-dom";
import { useFeaturePreferences } from "../../config/features";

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
        p: { xs: 2, md: 2.5 },
        mb: 2.5,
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
        gap: 2,
      }}
    >
      <Box sx={{ display: "flex", alignItems: "center", gap: 2, minWidth: 0 }}>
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
          <StraightenIcon fontSize="small" />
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
            {translate("measurement_list.subtitle", {
              _: "Registro Oficial de Protocolos ISAK y Somatocartas",
            })}
          </Typography>
        </Box>
      </Box>

      <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap", minWidth: 0, maxWidth: "100%" }}>
        {isNutritionist && (
          <Chip
            icon={<LocalPharmacyIcon fontSize="small" sx={{ color: "#1b3b2b !important", flexShrink: 0 }} />}
            label={translate("auth.specialist_assigned", {
              _: "Asignado a su consulta profesional",
            })}
            size="small"
            sx={{
              maxWidth: "100%",
              height: "auto",
              py: 0.4,
              backgroundColor: "rgba(27, 59, 43, 0.08)",
              border: "1px solid rgba(27, 59, 43, 0.3)",
              color: "#1b3b2b",
              fontFamily: "'Inter', sans-serif",
              fontWeight: 600,
              fontSize: "11.5px",
              "& .MuiChip-label": {
                whiteSpace: "normal",
                overflowWrap: "anywhere",
                display: "block",
                py: 0.2,
              },
            }}
          />
        )}
        <Chip
          label={translate("measurement_list.total_evaluations", {
            count,
            _: `Evaluaciones Totales: ${count}`,
          })}
          size="small"
          sx={{
            maxWidth: "100%",
            height: "auto",
            backgroundColor: "rgba(194, 155, 56, 0.15)",
            color: "#775a00",
            border: "1px solid rgba(194, 155, 56, 0.4)",
            fontFamily: "'JetBrains Mono', monospace",
            fontWeight: 700,
            fontSize: "12px",
            px: 1,
            py: 0.5,
            borderRadius: "2px",
            "& .MuiChip-label": {
              whiteSpace: "normal",
              overflowWrap: "anywhere",
            },
          }}
        />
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
      <Chip
        label={translate("measurement_list.active_entries", {
          count,
          _: `Total Registrados: ${count}`,
        })}
        size="small"
        sx={{
          fontFamily: "'JetBrains Mono', monospace",
          fontWeight: 700,
          fontSize: "11.5px",
          backgroundColor: "#fff",
          border: "1px solid rgba(27, 59, 43, 0.3)",
          color: "#032517",
          borderRadius: "2px",
        }}
      />
    </Box>
  );
};

export const MeasurementList = (props) => {
  const isSmall = useMediaQuery((theme) => theme.breakpoints.down("sm"));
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
        p: embedded ? 0 : { xs: 1, sm: 2 },
        width: "100%",
        maxWidth: "100%",
        minWidth: 0,
        boxSizing: "border-box",
      }}
    >
      <List
        {...listProps}
        hasCreate={embedded ? false : listProps.hasCreate}
        filters={measurementFilters}
        filter={mergedFilter}
        component="div"
      >
        {!embedded && <MeasurementListHeader />}
        {isSmall ? (
          <SimpleList
            sx={{
              width: "100%",
              maxWidth: "100%",
              minWidth: 0,
              "& .MuiListItemText-root": {
                minWidth: 0,
                overflowWrap: "anywhere",
                wordBreak: "break-word",
              },
            }}
            primaryText={() => (
              <ReferenceField source="user_id" reference="user" link={false} />
            )}
            secondaryText={(record) =>
              `Control #${record.control || record.id} • ${record.weight || 0} kg, ${record.height || 0} cm`
            }
            tertiaryText={(record) => (
              <DateField record={record} source="created_at" />
            )}
            rowStyle={() => ({
              backgroundColor: "#fcf9f4",
              border: "1px solid rgba(3, 37, 23, 0.18)",
              borderLeft: "4px solid #1b3b2b",
              borderRadius: "3px",
              margin: "10px 0",
              padding: "12px 14px",
              boxShadow: "0 1px 4px rgba(27, 59, 43, 0.05)",
            })}
            linkType="show"
          />
        ) : (
          <Paper
            elevation={0}
            sx={{
              width: "100%",
              maxWidth: "100%",
              boxSizing: "border-box",
              border: "2px solid #1b3b2b",
              borderRadius: "3px",
              overflow: "hidden",
              backgroundColor: "#fff",
              boxShadow: "0 2px 10px rgba(27, 59, 43, 0.08)",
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
                sx={{
                  width: "100%",
                  minWidth: 1100,
                  boxShadow: "none",
                "& .MuiTableCell-head": {
                  fontWeight: 700,
                  backgroundColor: "#1b3b2b",
                  color: "#fcf9f4",
                  fontFamily: "'EB Garamond', Georgia, serif",
                  fontSize: "14.5px",
                  letterSpacing: "0.05em",
                  borderBottom: "2px solid #c29b38",
                  borderRight: "1px solid rgba(252, 249, 244, 0.12)",
                  padding: "12px 14px",
                  textTransform: "uppercase",
                  "& .MuiTableSortLabel-root": {
                    color: "#fcf9f4 !important",
                    "& .MuiTableSortLabel-icon": {
                      color: "#fed269 !important",
                    },
                  },
                },
                "& .MuiTableCell-body": {
                  fontFamily: "'Inter', sans-serif",
                  fontSize: "13px",
                  color: "#1c1c19",
                  padding: "10px 14px",
                  borderBottom: "1px solid rgba(27, 59, 43, 0.09)",
                  borderRight: "1px solid rgba(27, 59, 43, 0.05)",
                  verticalAlign: "middle",
                },
                "& .MuiTableRow-root:hover": {
                  backgroundColor: "rgba(245, 239, 230, 0.95) !important",
                  borderLeft: "4px solid #c29b38",
                },
                "& .MuiTableRow-root:nth-of-type(even)": {
                  backgroundColor: "#faf7f2",
                },
                "& .column-id span": {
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
                "& .column-control span": {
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
                "& .column-height, & .column-weight": {
                  fontFamily: "'JetBrains Mono', monospace",
                  fontWeight: 600,
                  fontVariantNumeric: "tabular-nums",
                  color: "#032517",
                },
                "& .column-evaluation_date, & .column-created_at, & .column-updated_at": {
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
              <DeleteButton className="delete-button" />
            </Datagrid>
          </Box>
          <MeasurementListLedgerFooter />
        </Paper>
        )}
      </List>
    </Box>
  );
};

