import React from "react";
import {
  TextInput,
  Datagrid,
  DateField,
  EmailField,
  TextField,
  EditButton,
  DeleteButton,
  ExportButton,
  TopToolbar,
  useTranslate,
  useListContext,
} from "react-admin";
import { SafeList as List } from "../Layout/SafeList";
import { useMediaQuery, Box, Typography, Paper, Button, FormControl } from "@mui/material";
import BadgeIcon from "@mui/icons-material/Badge";
import PersonAddAlt1Icon from "@mui/icons-material/PersonAddAlt1";
import EditIcon from "@mui/icons-material/Edit";
import { Link as RouterLink } from "react-router-dom";
import { createSafeCsvExporter } from "../../Utils/csvExportUtils";

export const NUTRITIONIST_EXPORT_COLUMNS = [
  "id",
  "firstname",
  "lastname",
  "email",
  "phone",
  "address",
  "clinic_name",
  "professional_license",
  "isak_certification",
  "specialty_tagline",
  "created_at",
  "updated_at",
];

export const exportNutritionists = createSafeCsvExporter(
  NUTRITIONIST_EXPORT_COLUMNS,
  "nutritionist"
);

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

const filterInputStyles = {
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
};

const NutritionistListActions = () => (
  <TopToolbar>
    <ExportButton />
  </TopToolbar>
);

const NutritionistListHeader = () => {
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
        borderTop: "4px solid #c29b38",
        borderRadius: "2px",
        display: "flex",
        flexDirection: { xs: "column", sm: "row" },
        alignItems: { xs: "stretch", sm: "center" },
        justifyContent: "space-between",
        flexWrap: "wrap",
        gap: { xs: 1.5, sm: 2 },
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
          <BadgeIcon fontSize="small" />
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
            {translate("nutritionist_list.title", {
              _: "Directorio del Cuerpo de Especialistas",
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
            {translate("nutritionist_list.specialists_count", {
              count,
              _: `Especialistas Activos: ${count}`,
            })}
          </Typography>
        </Box>
      </Box>

      <Box sx={{ display: "flex", alignItems: "center", width: { xs: "100%", sm: "auto" } }}>
        <Button
          component={RouterLink}
          to="/nutritionist/create"
          variant="contained"
          size="small"
          startIcon={<PersonAddAlt1Icon aria-hidden="true" fontSize="small" />}
          sx={{
            width: { xs: "100%", sm: "auto" },
            minHeight: { xs: 48, sm: 40 },
            backgroundColor: "#1b3b2b",
            color: "#fcf9f4",
            border: "1px solid #c29b38",
            borderRadius: "2px",
            fontFamily: "'EB Garamond', serif",
            fontWeight: 700,
            fontSize: { xs: "15px", sm: "14px" },
            letterSpacing: "0.02em",
            px: 2,
            boxShadow: "none",
            "&:hover": {
              backgroundColor: "#032517",
              borderColor: "#fed269",
            },
          }}
        >
          {translate("auth.create_specialist", { _: "Nuevo Especialista" })}
        </Button>
      </Box>
    </Paper>
  );
};

const NutritionistListLedgerFooter = () => {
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
        {translate("nutritionist_list.ledger_folio", {
          _: "Directorio del Cuerpo Profesional · Cuadro Médico Oficial",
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
        {translate("nutritionist_list.active_entries", {
          count,
          _: `Especialistas Activos: ${count}`,
        })}
      </Typography>
    </Box>
  );
};

const MobileNutritionistCardList = () => {
  const { data } = useListContext();
  const translate = useTranslate();
  const records = Array.isArray(data) ? data : data ? Object.values(data) : [];

  if (!records.length) return null;

  return (
    <Box
      component="ul"
      aria-label={translate("nutritionist_list.title", {
        _: "Directorio del Cuerpo de Especialistas",
      })}
      sx={{
        listStyle: "none",
        m: 0,
        p: 0,
        pb: 4,
        display: "flex",
        flexDirection: "column",
        gap: 1.5,
        width: "100%",
        maxWidth: "100%",
        minWidth: 0,
      }}
    >
      {records.map((record) => {
        const fullName = `${record.firstname || ""} ${record.lastname || ""}`.trim();
        const contactParts = [record.email, record.phone].filter(
          (val) => typeof val === "string" && val.trim().length > 0
        );

        return (
          <Box
            component="li"
            key={record.id}
            sx={{
              backgroundColor: "#fcf9f4",
              border: "1px solid rgba(3, 37, 23, 0.18)",
              borderLeft: "4px solid #c29b38",
              borderRadius: "3px",
              overflow: "hidden",
              boxShadow: "0 1px 4px rgba(27, 59, 43, 0.05)",
              minWidth: 0,
            }}
          >
            <Box
              component={RouterLink}
              to={`/nutritionist/${record.id}/show`}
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
                {fullName || `#${record.id}`}
              </Typography>
              {contactParts.length > 0 && (
                <Typography
                  variant="body2"
                  sx={{
                    fontFamily: "'Inter', sans-serif",
                    fontSize: "13.5px",
                    color: "#424843",
                    mt: 0.35,
                    overflowWrap: "anywhere",
                    wordBreak: "break-word",
                  }}
                >
                  {contactParts.join(" · ")}
                </Typography>
              )}
              {record.created_at && (
                <Box
                  sx={{
                    mt: 0.6,
                    fontFamily: "'JetBrains Mono', monospace",
                    fontSize: "12px",
                    color: "#775a00",
                    fontWeight: 600,
                  }}
                >
                  <DateField record={record} source="created_at" />
                </Box>
              )}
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
                to={`/nutritionist/${record.id}`}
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

export const NutritionistList = () => {
  const translate = useTranslate();
  const isSmall = useMediaQuery((theme) => theme.breakpoints.down("md"));

  const nutricionistaFilters = [
    <TextInput
      key="search"
      label={translate("ra.action.search", { _: "Buscar" })}
      source="firstname@_ilike"
      alwaysOn
      slots={muiV9InputSlots}
      slotProps={{
        htmlInput: {
          inputMode: "search",
          spellCheck: false,
          autoCapitalize: "none",
          autoCorrect: "off",
          enterKeyHint: "search",
        },
      }}
      sx={filterInputStyles}
    />,
  ];

  return (
    <Box sx={{ p: { xs: 0.75, sm: 2 }, width: "100%", maxWidth: "100%", minWidth: 0, boxSizing: "border-box" }}>
      <List
        filters={nutricionistaFilters}
        actions={<NutritionistListActions />}
        exporter={exportNutritionists}
        component="div"
      >
        <NutritionistListHeader />
        {isSmall ? (
          <MobileNutritionistCardList />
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
              aria-label={translate("nutritionist_list.title", {
                _: "Directorio del Cuerpo de Especialistas",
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
                bulkActionButtons={false}
                sx={{
                  width: "100%",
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
                  "& .MuiTableCell-body.column-phone, & .MuiTableCell-body.column-created_at, & .MuiTableCell-body.column-updated_at": {
                    fontFamily: "'JetBrains Mono', monospace",
                    fontSize: "12.5px",
                  },
                }}
              >
                <TextField source="id" />
                <TextField source="firstname" />
                <TextField source="lastname" />
                <EmailField source="email" />
                <TextField source="phone" />
                <TextField source="address" />
                <DateField source="created_at" />
                <DateField source="updated_at" />
                <EditButton />
                <DeleteButton mutationMode="pessimistic" />
              </Datagrid>
            </Box>
            <NutritionistListLedgerFooter />
          </Paper>
        )}
      </List>
    </Box>
  );
};

