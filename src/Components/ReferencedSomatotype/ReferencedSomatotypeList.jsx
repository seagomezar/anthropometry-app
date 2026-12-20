import React, { useMemo } from "react";
import {
  Datagrid,
  DateField,
  NumberField,
  TextField,
  SelectField,
  useTranslate,
  EditButton,
  DeleteButton,
  BulkDeleteButton,
  TextInput,
  useListContext,
} from "react-admin";
import { SafeList as List } from "../Layout/SafeList";
import { useMediaQuery, Box, Typography, Paper, Button } from "@mui/material";
import TimelineIcon from "@mui/icons-material/Timeline";
import EditIcon from "@mui/icons-material/Edit";
import { Link as RouterLink } from "react-router-dom";
import { hasNumericValue, resolveSomatotypeNumber } from "./SomatocartaSVG";

const ReferencedSomatotypeListHeader = () => {
  const translate = useTranslate();
  const { total, data } = useListContext();
  const count =
    total !== undefined
      ? total
      : Array.isArray(data)
        ? data.length
        : data
          ? Object.keys(data).length
          : 0;

  return (
    <Paper
      elevation={0}
      sx={{
        p: { xs: 1.75, sm: 2.25, md: 2.5 },
        mb: { xs: 1.75, sm: 2.5 },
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
        gap: 1.5,
      }}
    >
      <Box sx={{ display: "flex", alignItems: "center", gap: 1.75, minWidth: 0 }}>
        <Box
          aria-hidden="true"
          sx={{
            width: { xs: 40, sm: 44 },
            height: { xs: 40, sm: 44 },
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
          <TimelineIcon fontSize="small" />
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
            {translate("referenced_somatotype_list.title", {
              _: "Catálogo de Somatotipos de Referencia",
            })}
          </Typography>
          <Typography
            variant="body2"
            sx={{
              fontFamily: "'Inter', sans-serif",
              color: "#424843",
              fontSize: { xs: "12.5px", sm: "13px" },
              mt: 0.25,
              overflowWrap: "anywhere",
            }}
          >
            {translate("referenced_somatotype_list.catalog_count", {
              count,
              _: `Perfiles Catalogados: ${count}`,
            })}
          </Typography>
        </Box>
      </Box>
    </Paper>
  );
};

const ReferencedSomatotypeListLedgerFooter = () => {
  const translate = useTranslate();
  const { total, data } = useListContext();
  const count =
    total !== undefined
      ? total
      : Array.isArray(data)
        ? data.length
        : data
          ? Object.keys(data).length
          : 0;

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
        {translate("referenced_somatotype_list.ledger_folio", {
          _: "Catálogo Canónico Internacional · Somatotipos de Élite",
        })}
      </Typography>
      <Typography
        variant="caption"
        sx={{
          fontFamily: "'JetBrains Mono', monospace",
          fontWeight: 700,
          fontSize: "12px",
          color: "#032517",
        }}
      >
        {translate("referenced_somatotype_list.active_entries", {
          count,
          _: `Perfiles Canónicos: ${count}`,
        })}
      </Typography>
    </Box>
  );
};

const MobileSomatotypeCardList = () => {
  const { data } = useListContext();
  const translate = useTranslate();
  const records = Array.isArray(data) ? data : data ? Object.values(data) : [];

  if (!records.length) return null;

  return (
    <Box
      component="ul"
      aria-label={translate("referenced_somatotype_list.title", {
        _: "Catálogo de Somatotipos de Referencia",
      })}
      sx={{
        listStyle: "none",
        m: 0,
        p: 0,
        pb: 10,
        display: "flex",
        flexDirection: "column",
        gap: 1.5,
        width: "100%",
        maxWidth: "100%",
        minWidth: 0,
      }}
    >
      {records.map((record) => {
        const endo = resolveSomatotypeNumber(record.endomorph, 0);
        const meso = resolveSomatotypeNumber(record.mesomorph, 0);
        const ecto = hasNumericValue(record.ectomorph)
          ? Number(record.ectomorph)
          : resolveSomatotypeNumber(record.ectomortph, 0);
        const genderLabel = record.gender
          ? translate("myroot.male", { _: "Masculino" })
          : translate("myroot.female", { _: "Femenino" });

        return (
          <Box
            component="li"
            key={record.id}
            sx={{
              backgroundColor: "#fcf9f4",
              border: "1px solid rgba(3, 37, 23, 0.18)",
              borderLeft: record.gender ? "4px solid #1b3b2b" : "4px solid #c29b38",
              borderRadius: "3px",
              overflow: "hidden",
              boxShadow: "0 1px 4px rgba(27, 59, 43, 0.05)",
              minWidth: 0,
            }}
          >
            <Box
              component={RouterLink}
              to={`/referenced_somatotype/${record.id}/show`}
              sx={{
                display: "block",
                p: 1.75,
                textDecoration: "none",
                color: "inherit",
                minHeight: 48,
                "&:hover": { backgroundColor: "rgba(27, 59, 43, 0.04)" },
                "&:focus-visible": {
                  outline: "2px solid #1b3b2b",
                  outlineOffset: "-2px",
                },
              }}
            >
              <Typography
                variant="subtitle1"
                sx={{
                  fontFamily: "'EB Garamond', Georgia, serif",
                  fontWeight: 700,
                  fontSize: "18px",
                  lineHeight: 1.25,
                  color: "#032517",
                  overflowWrap: "anywhere",
                }}
              >
                {record.sport || `#${record.id}`}
              </Typography>
              <Typography
                variant="body2"
                sx={{
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: "12.5px",
                  fontWeight: 600,
                  color: "#032517",
                  mt: 0.5,
                  overflowWrap: "anywhere",
                }}
              >
                {`Endo ${endo.toFixed(1)} · Meso ${meso.toFixed(1)} · Ecto ${ecto.toFixed(1)}`}
              </Typography>
              <Box
                sx={{
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  gap: 1,
                  mt: 0.5,
                  fontFamily: "'Inter', sans-serif",
                  fontSize: "12.5px",
                  color: "#775a00",
                  fontWeight: 600,
                }}
              >
                <span>{genderLabel}</span>
                {record.created_at && (
                  <>
                    <span aria-hidden="true">·</span>
                    <DateField record={record} source="created_at" />
                  </>
                )}
              </Box>
            </Box>

            <Box
              sx={{
                display: "flex",
                px: 1.5,
                pb: 1.25,
                pt: 0.75,
                borderTop: "1px solid rgba(3, 37, 23, 0.1)",
                backgroundColor: "#faf7f2",
              }}
            >
              <Button
                component={RouterLink}
                to={`/referenced_somatotype/${record.id}`}
                variant="outlined"
                size="small"
                startIcon={<EditIcon aria-hidden="true" fontSize="small" />}
                sx={{
                  width: "100%",
                  minHeight: 48,
                  borderColor: "rgba(3, 37, 23, 0.3)",
                  color: "#1b3b2b",
                  backgroundColor: "#fff",
                  fontFamily: "'Inter', sans-serif",
                  fontWeight: 600,
                  fontSize: "13.5px",
                  textTransform: "none",
                  "&:hover": {
                    backgroundColor: "rgba(27, 59, 43, 0.05)",
                    borderColor: "#032517",
                  },
                }}
              >
                {translate("ra.action.edit", { _: "Editar" })}
              </Button>
            </Box>
          </Box>
        );
      })}
    </Box>
  );
};

export const ReferencedSomatotypeList = () => {
  const isSmall = useMediaQuery((theme) => theme.breakpoints.down("md"));
  const translate = useTranslate();
  const searchLabel = translate("ra.action.search", { _: "Buscar" });

  const somatotypeFilters = useMemo(
    () => [
      <TextInput
        key="search"
        label={searchLabel}
        source="sport@_ilike"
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
          "& .MuiInputBase-input": {
            fontSize: { xs: "16px", sm: "0.9375rem" },
          },
        }}
      />,
    ],
    [searchLabel]
  );

  return (
    <Box sx={{ p: { xs: 0.75, sm: 2 }, width: "100%", maxWidth: "100%", minWidth: 0, boxSizing: "border-box" }}>
      <List filters={somatotypeFilters} component="div">
        <ReferencedSomatotypeListHeader />
        {isSmall ? (
          <MobileSomatotypeCardList />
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
              aria-label={translate("referenced_somatotype_list.title", {
                _: "Catálogo de Somatotipos de Referencia",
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
                    fontSize: "11.5px",
                    letterSpacing: "0.02em",
                    borderBottom: "2px solid #c29b38",
                    borderRight: "1px solid rgba(252, 249, 244, 0.12)",
                    padding: "9px 6px",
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
                    fontSize: "12px",
                    color: "#1c1c19",
                    padding: "8px 6px",
                    borderBottom: "1px solid rgba(27, 59, 43, 0.09)",
                    borderRight: "1px solid rgba(27, 59, 43, 0.05)",
                    verticalAlign: "middle",
                  },
                  "& .MuiTableCell-body.column-sport": {
                    maxWidth: 165,
                  },
                  "& .MuiTableCell-head.column-created_at, & .MuiTableCell-body.column-created_at": {
                    display: { xs: "none", xl: "table-cell" },
                  },
                  "& .MuiTableCell-body.column-x, & .MuiTableCell-body.column-y, & .MuiTableCell-body.column-updated_at, & .MuiTableCell-body.column-created_at": {
                    whiteSpace: "nowrap",
                  },
                  "& .MuiTableRow-root:hover": {
                    backgroundColor: "rgba(245, 239, 230, 0.95) !important",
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
                  "& .MuiTableCell-body.column-gender span": {
                    display: "inline-block",
                    px: 1,
                    py: 0.2,
                    borderRadius: "1px",
                    fontSize: "11px",
                    fontFamily: "'Inter', sans-serif",
                    fontWeight: 600,
                    textTransform: "uppercase",
                    letterSpacing: "0.05em",
                    border: "1px solid rgba(194, 155, 56, 0.5)",
                    backgroundColor: "rgba(194, 155, 56, 0.12)",
                    color: "#775a00",
                  },
                  "& .MuiTableCell-body.column-endomorph, & .MuiTableCell-body.column-mesomorph, & .MuiTableCell-body.column-ectomorph": {
                    fontFamily: "'JetBrains Mono', monospace",
                    fontWeight: 600,
                    fontVariantNumeric: "tabular-nums",
                    color: "#032517",
                  },
                  "& .MuiTableCell-body.column-x span, & .MuiTableCell-body.column-y span": {
                    display: "inline-block",
                    fontFamily: "'JetBrains Mono', monospace",
                    fontWeight: 700,
                    color: "#1b3b2b",
                    backgroundColor: "rgba(27, 59, 43, 0.08)",
                    border: "1px solid rgba(27, 59, 43, 0.2)",
                    px: 0.8,
                    py: 0.2,
                    borderRadius: "1px",
                  },
                  "& .MuiTableCell-body.column-created_at, & .MuiTableCell-body.column-updated_at": {
                    fontFamily: "'JetBrains Mono', monospace",
                    fontSize: "12.5px",
                    color: "#424843",
                  },
                }}
              >
                <TextField source="id" />
                <TextField source="sport" />
                <SelectField
                  source="gender"
                  choices={[
                    { id: true, name: translate("myroot.male") },
                    { id: false, name: translate("myroot.female") },
                  ]}
                />
                <NumberField source="endomorph" />
                <NumberField source="mesomorph" />
                <NumberField source="ectomorph" />
                <NumberField source="x" />
                <NumberField source="y" />
                <DateField source="updated_at" />
                <DateField source="created_at" />
                <EditButton />
                <DeleteButton mutationMode="pessimistic" />
              </Datagrid>
            </Box>
            <ReferencedSomatotypeListLedgerFooter />
          </Paper>
        )}
      </List>
    </Box>
  );
};
