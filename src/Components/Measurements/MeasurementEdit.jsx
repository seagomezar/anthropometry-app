import React from "react";
import { Edit, SimpleForm, useTranslate, usePermissions, useRecordContext } from "react-admin";
import { Box, Typography, Paper, Button } from "@mui/material";
import EditNoteIcon from "@mui/icons-material/EditNote";
import ShieldIcon from "@mui/icons-material/Shield";
import VisibilityIcon from "@mui/icons-material/Visibility";
import { Link as RouterLink } from "react-router-dom";
import {
  MeasurementFormFields,
  MeasurementFormToolbar,
} from "./MeasurementFormFields";

const MeasurementEditView = ({ isNutritionist, permissions }) => {
  const translate = useTranslate();
  const record = useRecordContext();

  if (!record) return null;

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
              _: "Este expediente confidencial pertenece a otro especialista. No tiene permisos para consultar o modificar esta información.",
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
            {translate("results.back_to_measurements", { _: "Volver a Mediciones" })}
          </Button>
        </Paper>
      </Box>
    );
  }

  return (
    <>
      {record?.id && (
        <Box sx={{ display: "flex", justifyContent: "flex-end", mb: 1.5 }}>
          <Button
            component={RouterLink}
            to={`/measurement/${record.id}/show`}
            variant="outlined"
            size="small"
            startIcon={<VisibilityIcon aria-hidden="true" fontSize="small" />}
            sx={{
              minHeight: { xs: 48, sm: 38 },
              width: { xs: "100%", sm: "auto" },
              borderColor: "#1b3b2b",
              color: "#1b3b2b",
              backgroundColor: "#ffffff",
              fontWeight: 600,
              "&:hover": { backgroundColor: "rgba(27, 59, 43, 0.06)" },
            }}
          >
            {translate("measurement_list.view_sheet", { _: "Ver Ficha ISAK" })}
          </Button>
        </Box>
      )}
      <SimpleForm
        toolbar={<MeasurementFormToolbar showDelete />}
        sx={{
          width: "100%",
          maxWidth: "100%",
          minWidth: 0,
          boxSizing: "border-box",
          p: 0,
          "& > .MuiCardContent-root, & .RaSimpleForm-form": {
            p: 0,
            px: 0,
            py: 0,
            width: "100%",
            maxWidth: "100%",
            minWidth: 0,
          },
          backgroundColor: "transparent",
          boxShadow: "none",
        }}
      >
        <MeasurementFormFields />
      </SimpleForm>
    </>
  );
};

export const MeasurementEdit = (props) => {
  const translate = useTranslate();
  const { permissions } = usePermissions();
  const isNutritionist = permissions?.role === "nutritionist";

  return (
    <Box
      sx={{
        p: { xs: 0.5, sm: 2.5, md: 3 },
        width: "100%",
        maxWidth: 920,
        minWidth: 0,
        boxSizing: "border-box",
        margin: "0 auto",
      }}
    >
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
          borderTop: "4px solid #c29b38",
          borderRadius: "2px",
          display: "flex",
          alignItems: "center",
          gap: { xs: 1.5, sm: 2 },
        }}
      >
        <Box
          aria-hidden="true"
          sx={{
            width: { xs: 42, sm: 48 },
            height: { xs: 42, sm: 48 },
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
          <EditNoteIcon aria-hidden="true" fontSize="medium" />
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
            {translate("measurement_form.edit_title", {
              _: "Edición de Evaluación Antropométrica",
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
              mt: 0.4,
              overflowWrap: "anywhere",
            }}
          >
            {translate("measurement_form.subtitle", {
              _: "Cuaderno Oficial de Registro Antropométrico & Biometría",
            })}
          </Typography>
        </Box>
      </Paper>

      <Edit
        component="div"
        actions={false}
        mutationMode="pessimistic"
        sx={{
          width: "100%",
          maxWidth: "100%",
          minWidth: 0,
          "& .RaEdit-card, & .RaEdit-main": {
            p: 0,
            m: 0,
            width: "100%",
            maxWidth: "100%",
            minWidth: 0,
            backgroundColor: "transparent",
            border: "none",
          },
        }}
        {...props}
      >
        <MeasurementEditView isNutritionist={isNutritionist} permissions={permissions} />
      </Edit>
    </Box>
  );
};

