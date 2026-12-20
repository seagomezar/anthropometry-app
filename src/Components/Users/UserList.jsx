import React, { useMemo, useState } from "react";
import {
  TextInput,
  ReferenceField,
  Datagrid,
  TextField,
  EmailField,
  DateField,
  EditButton,
  DeleteButton,
  BulkDeleteButton,
  useTranslate,
  useListContext,
  usePermissions,
  ReferenceInput,
  SelectInput,
  FunctionField,
} from "react-admin";
import { SafeList as List } from "../Layout/SafeList";
import { useMediaQuery, Box, Typography, Paper, Button } from "@mui/material";
import FolderSharedIcon from "@mui/icons-material/FolderShared";
import UploadFileIcon from "@mui/icons-material/UploadFile";
import PostAddIcon from "@mui/icons-material/PostAdd";
import EditIcon from "@mui/icons-material/Edit";
import { Link as RouterLink } from "react-router-dom";
import { useFeaturePreferences } from "../../config/features";
import { UserImportModal } from "./UserImportModal";
import { createSafeCsvExporter } from "../../Utils/csvExportUtils";

export const USER_EXPORT_COLUMNS = [
  "id",
  "firstname",
  "lastname",
  "email",
  "phone",
  "address",
  "birthday",
  "gender",
  "sport_discipline",
  "default_target_fat_pct",
  "default_target_imc",
  "default_target_weight",
  "nutritionist_id",
  "created_at",
  "updated_at",
];

export const exportUsers = createSafeCsvExporter(USER_EXPORT_COLUMNS, "user");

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

const searchInputSlotProps = {
  htmlInput: {
    spellCheck: false,
    autoCorrect: "off",
    autoCapitalize: "none",
    inputMode: "search",
    enterKeyHint: "search",
  },
};

export const isMaleUserGender = (gender) => {
  if (typeof gender === "boolean") return gender;
  if (gender === null || gender === undefined) return false;
  const normalized = String(gender).trim().toLowerCase();
  return ["m", "male", "masculino", "true"].includes(normalized);
};

export const formatUserGender = (gender, translate) => {
  if (gender === null || gender === undefined || gender === "") {
    return "—";
  }
  if (typeof gender === "boolean") {
    return gender
      ? translate("myroot.male", { _: "Masculino" })
      : translate("myroot.female", { _: "Femenino" });
  }
  const normalized = String(gender).trim().toLowerCase();
  if (["f", "female", "femenino", "false"].includes(normalized)) {
    return translate("myroot.female", { _: "Femenino" });
  }
  if (["m", "male", "masculino", "true"].includes(normalized)) {
    return translate("myroot.male", { _: "Masculino" });
  }
  return String(gender);
};

const UserListHeader = ({ onOpenImport }) => {
  const translate = useTranslate();
  const { total, data } = useListContext();
  const { permissions } = usePermissions();
  const count =
    total !== undefined
      ? total
      : Array.isArray(data)
        ? data.length
        : data
          ? Object.keys(data).length
          : 0;
  const isNutritionist = permissions?.role === "nutritionist";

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
          <FolderSharedIcon fontSize="small" />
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
            {translate("user_list.title", { _: "Registro Histórico de Sujetos" })}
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
            {translate("user_list.total_badge", {
              count,
              _: `Expedientes Archivados: ${count}`,
            })}
            {isNutritionist
              ? ` · ${translate("auth.specialist_assigned", {
                  _: "Asignado a su consulta profesional",
                })}`
              : ""}
          </Typography>
        </Box>
      </Box>

      {onOpenImport && (
        <Box sx={{ display: "flex", alignItems: "center", width: { xs: "100%", sm: "auto" } }}>
          <Button
            variant="outlined"
            size="small"
            onClick={onOpenImport}
            startIcon={<UploadFileIcon aria-hidden="true" />}
            sx={{
              width: { xs: "100%", sm: "auto" },
              minHeight: { xs: 48, sm: 38 },
              borderColor: "#c29b38",
              color: "#032517",
              fontFamily: "'Inter', sans-serif",
              fontWeight: 600,
              fontSize: { xs: "14px", sm: "13px" },
              textTransform: "none",
              backgroundColor: "#fff",
              px: 2,
              "&:hover": {
                borderColor: "#032517",
                backgroundColor: "rgba(194, 155, 56, 0.15)",
              },
            }}
          >
            {translate("import_csv.button", { _: "Importar CSV" })}
          </Button>
        </Box>
      )}
    </Paper>
  );
};

const UserListLedgerFooter = () => {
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
        {translate("user_list.ledger_folio", {
          _: "Registro Oficial del Cuaderno Antropométrico · Folio de Archivo Activo",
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
        {translate("user_list.active_entries", {
          count,
          _: `Total Registrados: ${count}`,
        })}
      </Typography>
    </Box>
  );
};

const MobileUserCardList = ({ showMeasurementAction }) => {
  const { data } = useListContext();
  const translate = useTranslate();
  const records = Array.isArray(data) ? data : data ? Object.values(data) : [];

  if (!records.length) {
    return null;
  }

  return (
    <Box
      component="ul"
      aria-label={translate("user_list.title", { _: "Registro Histórico de Sujetos" })}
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
        const isMale = isMaleUserGender(record.gender);
        const fullName = `${record.firstname || ""} ${record.lastname || ""}`.trim();
        const genderLabel = formatUserGender(record.gender, translate);
        const contactLine = record.email || record.phone || "";
        const metaParts = [
          genderLabel !== "—" ? genderLabel : null,
          record.birthday || null,
        ].filter(Boolean);

        return (
          <Box
            component="li"
            key={record.id}
            sx={{
              backgroundColor: "#fcf9f4",
              border: "1px solid rgba(3, 37, 23, 0.18)",
              borderLeft: isMale ? "4px solid #1b3b2b" : "4px solid #c29b38",
              borderRadius: "3px",
              overflow: "hidden",
              boxShadow: "0 1px 4px rgba(27, 59, 43, 0.05)",
              minWidth: 0,
            }}
          >
            <Box
              component={RouterLink}
              to={`/user/${record.id}/show`}
              sx={{
                display: "block",
                p: 1.75,
                textDecoration: "none",
                color: "inherit",
                minHeight: 48,
                "&:hover": {
                  backgroundColor: "rgba(27, 59, 43, 0.04)",
                },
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
              {contactLine && (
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
                  {contactLine}
                </Typography>
              )}
              {metaParts.length > 0 && (
                <Typography
                  variant="body2"
                  sx={{
                    fontFamily: "'JetBrains Mono', monospace",
                    fontSize: "12px",
                    fontWeight: 600,
                    color: "#775a00",
                    mt: 0.6,
                  }}
                >
                  {metaParts.join(" · ")}
                </Typography>
              )}
            </Box>

            <Box
              sx={{
                display: "flex",
                gap: 1,
                px: 1.5,
                pb: 1.25,
                pt: 0.75,
                borderTop: "1px solid rgba(3, 37, 23, 0.1)",
                backgroundColor: "#faf7f2",
              }}
            >
              {showMeasurementAction && (
                <Button
                  component={RouterLink}
                  to={`/measurement/create?user_id=${record.id}`}
                  variant="contained"
                  size="small"
                  startIcon={<PostAddIcon aria-hidden="true" fontSize="small" />}
                  sx={{
                    flex: 1,
                    minHeight: 48,
                    backgroundColor: "#1b3b2b",
                    color: "#fed269",
                    fontFamily: "'Inter', sans-serif",
                    fontWeight: 600,
                    fontSize: "13px",
                    textTransform: "none",
                    border: "1px solid #c29b38",
                    boxShadow: "none",
                    "&:hover": {
                      backgroundColor: "#032517",
                      color: "#fff",
                    },
                  }}
                >
                  {translate("user_list.add_measurement", { _: "+ Medición" })}
                </Button>
              )}
              <Button
                component={RouterLink}
                to={`/user/${record.id}`}
                variant="outlined"
                size="small"
                startIcon={<EditIcon aria-hidden="true" fontSize="small" />}
                sx={{
                  flex: showMeasurementAction ? "0 0 auto" : 1,
                  minHeight: 48,
                  px: 2,
                  borderColor: "rgba(3, 37, 23, 0.3)",
                  color: "#1b3b2b",
                  backgroundColor: "#fff",
                  fontFamily: "'Inter', sans-serif",
                  fontWeight: 600,
                  fontSize: "13px",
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

export const UserList = (props) => {
  const isSmall = useMediaQuery((theme) => theme.breakpoints.down("md"));
  const { isFeatureEnabled } = useFeaturePreferences();
  const { permissions } = usePermissions();
  const translate = useTranslate();
  const [importOpen, setImportOpen] = useState(false);

  const searchLabel = translate("ra.action.search", { _: "Buscar" });
  const filterSpecialistLabel = translate("auth.filter_by_nutritionist", {
    _: "Filtrar por Especialista",
  });

  const userFilters = useMemo(
    () => [
      <TextInput
        key="search"
        label={searchLabel}
        source="firstname@_ilike"
        alwaysOn
        slotProps={searchInputSlotProps}
        sx={filterInputStyles}
      />,
    ],
    [searchLabel]
  );

  const adminUserFilters = useMemo(
    () => [
      <TextInput
        key="search"
        label={searchLabel}
        source="firstname@_ilike"
        alwaysOn
        slotProps={searchInputSlotProps}
        sx={filterInputStyles}
      />,
      <ReferenceInput
        key="nutritionist_filter"
        label={filterSpecialistLabel}
        source="nutritionist_id"
        reference="nutritionist"
        sx={{ minWidth: { xs: 0, sm: 200 }, ...filterInputStyles }}
      >
        <SelectInput
          optionText={(r) => `${r.firstname || ""} ${r.lastname || ""}`}
        />
      </ReferenceInput>,
    ],
    [searchLabel, filterSpecialistLabel]
  );

  const isNutritionist = permissions?.role === "nutritionist";
  const permanentFilter =
    isNutritionist && permissions?.nutritionistId
      ? { nutritionist_id: permissions.nutritionistId }
      : undefined;

  return (
    <Box sx={{ p: { xs: 0.75, sm: 2 }, width: "100%", maxWidth: "100%", minWidth: 0, boxSizing: "border-box" }}>
      <List
        {...props}
        filters={permissions?.role === "admin" ? adminUserFilters : userFilters}
        filter={permanentFilter}
        exporter={exportUsers}
        component="div"
      >
        <UserListHeader onOpenImport={() => setImportOpen(true)} />
        {isSmall ? (
          <MobileUserCardList showMeasurementAction={isFeatureEnabled("measurement")} />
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
              aria-label={translate("user_list.title", {
                _: "Registro Histórico de Sujetos",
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
                    fontSize: "12.5px",
                    letterSpacing: "0.03em",
                    borderBottom: "2px solid #c29b38",
                    borderRight: "1px solid rgba(252, 249, 244, 0.12)",
                    padding: "10px 8px",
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
                    padding: "9px 8px",
                    borderBottom: "1px solid rgba(27, 59, 43, 0.09)",
                    borderRight: "1px solid rgba(27, 59, 43, 0.05)",
                    verticalAlign: "middle",
                  },
                  "& .MuiTableCell-body.column-email, & .MuiTableCell-body.column-address": {
                    maxWidth: 165,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  },
                  "& .MuiTableCell-body.column-phone, & .MuiTableCell-body.column-birthday": {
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
                  "& .MuiTableCell-body.column-phone, & .MuiTableCell-body.column-birthday, & .MuiTableCell-body.column-created_at, & .MuiTableCell-body.column-updated_at": {
                    fontFamily: "'JetBrains Mono', monospace",
                    fontSize: "12.5px",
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
                }}
              >
                <TextField source="id" />
                <TextField source="firstname" />
                <TextField source="lastname" />
                <EmailField source="email" />
                <TextField source="phone" />
                <TextField source="address" />
                <TextField source="birthday" />
                <FunctionField
                  source="gender"
                  render={(record) => formatUserGender(record?.gender, translate)}
                />
                {isFeatureEnabled("nutritionist") && (
                  <ReferenceField source="nutritionist_id" reference="nutritionist" />
                )}
                <DateField source="created_at" />
                {isFeatureEnabled("measurement") && (
                  <FunctionField
                    label={translate("user_list.evaluation", { _: "Evaluación" })}
                    render={(record) => (
                      <Button
                        component={RouterLink}
                        to={`/measurement/create?user_id=${record.id}`}
                        variant="contained"
                        size="small"
                        startIcon={<PostAddIcon aria-hidden="true" fontSize="small" />}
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
                        {translate("user_list.add_measurement", { _: "+ Medición" })}
                      </Button>
                    )}
                  />
                )}
                <EditButton />
                <DeleteButton mutationMode="pessimistic" />
              </Datagrid>
            </Box>
            <UserListLedgerFooter />
          </Paper>
        )}
      </List>

      <UserImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
      />
    </Box>
  );
};
