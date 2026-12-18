import React from "react";
import { Create, SimpleForm, useTranslate, usePermissions } from "react-admin";
import { Box, Typography, Paper, Button } from "@mui/material";
import PostAddIcon from "@mui/icons-material/PostAdd";
import PersonIcon from "@mui/icons-material/Person";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import { useLocation, Link as RouterLink } from "react-router-dom";
import {
  MeasurementFormFields,
  MeasurementFormToolbar,
} from "./MeasurementFormFields";

export const MeasurementCreate = (props) => {
  const translate = useTranslate();
  const location = useLocation();
  const { permissions } = usePermissions();
  const isNutritionist = permissions?.role === "nutritionist";

  // Parse user_id from query search string, router state, or window hash
  let paramUserId = new URLSearchParams(location.search).get("user_id") || location.state?.user_id;
  if (!paramUserId && window.location.hash.includes("?")) {
    const hashSearch = window.location.hash.split("?")[1];
    paramUserId = new URLSearchParams(hashSearch).get("user_id");
  }
  const numericUserId = paramUserId ? parseInt(paramUserId, 10) : undefined;

  const defaultValues = {
    ...(isNutritionist && permissions?.nutritionistId ? { nutritionist_id: permissions.nutritionistId } : {}),
    ...(numericUserId ? { user_id: numericUserId } : {}),
  };

  const transform = (data) => {
    if (isNutritionist && permissions?.nutritionistId) {
      return {
        ...data,
        nutritionist_id: permissions.nutritionistId,
      };
    }
    return data;
  };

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
          mb: { xs: 2, sm: 3 },
          width: "100%",
          maxWidth: "100%",
          minWidth: 0,
          boxSizing: "border-box",
          backgroundColor: "#faf7f2",
          border: "1px solid rgba(3, 37, 23, 0.18)",
          borderTop: "4px solid #1b3b2b",
          borderRadius: "2px",
          display: "flex",
          alignItems: "flex-start",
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
          <PostAddIcon aria-hidden="true" fontSize="medium" />
        </Box>
        <Box sx={{ minWidth: 0, flex: 1 }}>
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
            {translate("measurement_form.create_title", {
              _: "Nuevo Protocolo de Evaluación ISAK",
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
          {numericUserId && (
            <Box
              sx={{
                mt: 1.25,
                pt: 1,
                borderTop: "1px solid rgba(3, 37, 23, 0.12)",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 1,
                flexWrap: "wrap",
                minWidth: 0,
              }}
            >
              <Typography
                variant="body2"
                sx={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 0.75,
                  color: "#1b3b2b",
                  fontWeight: 600,
                  fontSize: "13px",
                  fontFamily: "'JetBrains Mono', monospace",
                  overflowWrap: "anywhere",
                }}
              >
                <PersonIcon aria-hidden="true" fontSize="small" sx={{ color: "#1b3b2b", flexShrink: 0 }} />
                {`Paciente Seleccionado: ID #${numericUserId}`}
              </Typography>
              <Button
                component={RouterLink}
                to={`/user/${numericUserId}/show`}
                variant="text"
                size="small"
                startIcon={<ArrowBackIcon aria-hidden="true" fontSize="small" />}
                sx={{
                  minHeight: { xs: 48, sm: 38 },
                  color: "#775a00",
                  fontSize: "13px",
                  fontFamily: "'Inter', sans-serif",
                  fontWeight: 600,
                  textTransform: "none",
                  py: 0.75,
                  px: 1.25,
                  "&:hover": { textDecoration: "underline" },
                }}
              >
                Volver al expediente
              </Button>
            </Box>
          )}
        </Box>
      </Paper>

      <Create
        component="div"
        actions={false}
        transform={transform}
        sx={{
          width: "100%",
          maxWidth: "100%",
          minWidth: 0,
          "& .RaCreate-card, & .RaCreate-main": {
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
        <SimpleForm
          defaultValues={defaultValues}
          toolbar={<MeasurementFormToolbar />}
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
      </Create>
    </Box>
  );
};

