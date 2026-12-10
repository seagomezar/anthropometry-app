import React from "react";
import {
  TextField,
  DateField,
  useTranslate,
  Show,
  SimpleShowLayout,
  useRecordContext,
} from "react-admin";
import { Box, Typography, Paper, Avatar } from "@mui/material";
import GroupsIcon from "@mui/icons-material/Groups";
import EmailIcon from "@mui/icons-material/Email";
import PhoneIcon from "@mui/icons-material/Phone";

const NutritionistHeader = () => {
  const record = useRecordContext();
  const translate = useTranslate();
  if (!record) return null;

  return (
    <Paper
      sx={{
        p: { xs: 2, sm: 3 },
        mb: 3,
        width: "100%",
        maxWidth: "100%",
        minWidth: 0,
        boxSizing: "border-box",
        backgroundColor: "#f6f3ee",
        border: "1px solid rgba(3, 37, 23, 0.2)",
        borderTop: "4px solid #c29b38",
        borderRadius: 1,
        display: "flex",
        alignItems: "center",
        gap: { xs: 2, sm: 2.5 },
        flexWrap: "wrap",
      }}
    >
      <Avatar
        sx={{
          width: { xs: 56, sm: 64 },
          height: { xs: 56, sm: 64 },
          flexShrink: 0,
          bgcolor: "#1b3b2b",
          color: "#fed269",
          fontWeight: 700,
          fontSize: "1.5rem",
          fontFamily: "'EB Garamond', serif",
          border: "2px solid #c29b38",
        }}
      >
        {record.firstname ? record.firstname[0] : <GroupsIcon aria-hidden="true" />}
      </Avatar>

      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
        <Typography
          variant="h5"
          sx={{
            fontFamily: "'EB Garamond', Georgia, serif",
            fontWeight: 700,
            color: "#032517",
            overflowWrap: "anywhere",
          }}
        >
          {record.firstname} {record.lastname}
        </Typography>
        <Typography
          variant="caption"
          sx={{
            fontFamily: "'JetBrains Mono', monospace",
            color: "#775a00",
            letterSpacing: "0.08em",
            display: "block",
            mt: 0.2,
            overflowWrap: "anywhere",
          }}
        >
          {translate("nutritionist_show.specialist", {
            _: "ESPECIALISTA EN NUTRICIÓN & ANTROPOMETRÍA",
          })}
        </Typography>

        <Box sx={{ display: "flex", gap: { xs: 1.25, sm: 2 }, mt: 1, flexWrap: "wrap", minWidth: 0 }}>
          {record.email && (
            <Typography
              variant="body2"
              sx={{
                display: "inline-flex",
                alignItems: "center",
                gap: 0.5,
                color: "#424843",
                fontSize: "13px",
                minWidth: 0,
                maxWidth: "100%",
                overflowWrap: "anywhere",
                wordBreak: "break-word",
              }}
            >
              <EmailIcon aria-hidden="true" fontSize="small" sx={{ color: "#775a00", flexShrink: 0 }} />{" "}
              {record.email}
            </Typography>
          )}
          {record.phone && (
            <Typography
              variant="body2"
              sx={{
                display: "inline-flex",
                alignItems: "center",
                gap: 0.5,
                color: "#424843",
                fontSize: "13px",
                minWidth: 0,
                maxWidth: "100%",
                overflowWrap: "anywhere",
              }}
            >
              <PhoneIcon aria-hidden="true" fontSize="small" sx={{ color: "#775a00", flexShrink: 0 }} />{" "}
              {record.phone}
            </Typography>
          )}
        </Box>
      </Box>
    </Paper>
  );
};

export const NutritionistShowLayout = () => {
  const translate = useTranslate();

  return (
    <Box
      sx={{
        p: { xs: 1, sm: 2, md: 3 },
        width: "100%",
        maxWidth: 800,
        minWidth: 0,
        boxSizing: "border-box",
        margin: "0 auto",
        overflowX: "hidden",
      }}
    >
      <NutritionistHeader />

      <Paper
        sx={{
          p: { xs: 2, sm: 3 },
          width: "100%",
          maxWidth: "100%",
          minWidth: 0,
          boxSizing: "border-box",
          border: "1px solid rgba(3, 37, 23, 0.15)",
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
            mb: 2,
            pb: 0.5,
            borderBottom: "1px solid rgba(3, 37, 23, 0.12)",
          }}
        >
          {translate("nutritionist_show.dossier_title", {
            _: "Ficha de Registro Profesional",
          })}
        </Typography>

        <SimpleShowLayout sx={{ p: 0, width: "100%", maxWidth: "100%", minWidth: 0 }}>
          <Box sx={{ display: { xs: "block", sm: "flex" }, width: "100%", gap: 2, mb: 1.5 }}>
            <Box sx={{ flex: 1, minWidth: 0, overflowWrap: "anywhere", mb: { xs: 1.5, sm: 0 } }}>
              <Typography variant="caption" sx={{ color: "#424843", fontWeight: 600, display: "block" }}>
                {translate("resources.nutritionist.fields.firstname")}
              </Typography>
              <TextField source="firstname" />
            </Box>
            <Box sx={{ flex: 1, minWidth: 0, overflowWrap: "anywhere" }}>
              <Typography variant="caption" sx={{ color: "#424843", fontWeight: 600, display: "block" }}>
                {translate("resources.nutritionist.fields.lastname")}
              </Typography>
              <TextField source="lastname" />
            </Box>
          </Box>

          <Box sx={{ display: { xs: "block", sm: "flex" }, width: "100%", gap: 2, mb: 1.5 }}>
            <Box sx={{ flex: 1, minWidth: 0, overflowWrap: "anywhere", wordBreak: "break-word", mb: { xs: 1.5, sm: 0 } }}>
              <Typography variant="caption" sx={{ color: "#424843", fontWeight: 600, display: "block" }}>
                {translate("resources.nutritionist.fields.email")}
              </Typography>
              <TextField source="email" />
            </Box>
            <Box sx={{ flex: 1, minWidth: 0, overflowWrap: "anywhere" }}>
              <Typography variant="caption" sx={{ color: "#424843", fontWeight: 600, display: "block" }}>
                {translate("resources.nutritionist.fields.phone")}
              </Typography>
              <TextField source="phone" />
            </Box>
          </Box>

          <Box sx={{ mb: 1.5, minWidth: 0, overflowWrap: "anywhere", wordBreak: "break-word" }}>
            <Typography variant="caption" sx={{ color: "#424843", fontWeight: 600, display: "block" }}>
              {translate("resources.nutritionist.fields.address")}
            </Typography>
            <TextField source="address" />
          </Box>

          <Box sx={{ display: { xs: "block", sm: "flex" }, width: "100%", gap: 2 }}>
            <Box sx={{ flex: 1, minWidth: 0, mb: { xs: 1.5, sm: 0 } }}>
              <Typography variant="caption" sx={{ color: "#424843", fontWeight: 600, display: "block" }}>
                {translate("nutritionist_show.created_at", {
                  _: "Fecha de Alta",
                })}
              </Typography>
              <DateField source="created_at" />
            </Box>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography variant="caption" sx={{ color: "#424843", fontWeight: 600, display: "block" }}>
                {translate("nutritionist_show.updated_at", {
                  _: "Última Actualización",
                })}
              </Typography>
              <DateField source="updated_at" />
            </Box>
          </Box>
        </SimpleShowLayout>
      </Paper>
    </Box>
  );
};

export const NutritionistShow = () => {
  return (
    <Show
      component="div"
      sx={{
        width: "100%",
        maxWidth: "100%",
        minWidth: 0,
        boxSizing: "border-box",
      }}
    >
      <NutritionistShowLayout />
    </Show>
  );
};
