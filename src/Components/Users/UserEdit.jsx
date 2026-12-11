import React, { useMemo } from "react";
import {
  DateInput,
  Edit,
  NumberInput,
  SimpleForm,
  ReferenceInput,
  TextInput,
  PasswordInput,
  useTranslate,
  useRecordContext,
  SelectInput,
  usePermissions,
} from "react-admin";
import { Typography, Box, Paper, Button } from "@mui/material";
import ManageAccountsIcon from "@mui/icons-material/ManageAccounts";
import ShieldIcon from "@mui/icons-material/Shield";
import { Separator } from "../Separator/Separator";
import { hashPassword } from "../../Utils/cryptoUtils";
import { createMeasurementValidators } from "../Measurements/MeasurementFormFields";

const decimalInputSlotProps = {
  htmlInput: { inputMode: "decimal" },
};

export const validateUserEdit = (values, translate) => {
  const errors = {};
  const pwd = values?.password ? String(values.password) : "";
  const confirmPwd = values?.confirm_password ? String(values.confirm_password) : "";

  if (pwd || confirmPwd) {
    if (pwd !== confirmPwd) {
      const msg = translate
        ? translate("profile.password_mismatch", {
            _: "Las contraseñas nuevas no coinciden.",
          })
        : "Las contraseñas nuevas no coinciden.";
      errors.confirm_password = msg;
    }
  }

  return errors;
};

export const transformUserEdit = async (data) => {
  const payload = { ...data };
  delete payload.confirm_password;

  const rawPassword =
    typeof payload.password === "string" ? payload.password.trim() : "";

  if (rawPassword) {
    payload.password = await hashPassword(rawPassword);
  } else {
    delete payload.password;
  }

  return payload;
};

const UserTitle = () => {
  const record = useRecordContext();
  return (
    <span>{record ? `${record.firstname || ""} ${record.lastname || ""}` : ""}</span>
  );
};

const UserEditView = ({ isNutritionist, permissions }) => {
  const translate = useTranslate();
  const record = useRecordContext();

  const validators = useMemo(
    () => createMeasurementValidators(translate),
    [translate]
  );

  const sanitizedRecord = useMemo(
    () => (record ? { ...record, password: "", confirm_password: "" } : record),
    [record]
  );

  if (!record) return null;

  const isUnauthorized =
    isNutritionist &&
    (!record.nutritionist_id ||
      Number(record.nutritionist_id) !== Number(permissions?.nutritionistId));

  if (isUnauthorized) {
    return (
      <Box sx={{ p: 4, maxWidth: 600, margin: "40px auto", textAlign: "center" }}>
        <Paper
          elevation={0}
          sx={{
            p: 4,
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
            href="#/user"
            sx={{
              backgroundColor: "#1b3b2b",
              color: "#fcf9f4",
              fontFamily: "'EB Garamond', serif",
              fontSize: "15px",
              fontWeight: 700,
              "&:hover": { backgroundColor: "#032517" },
            }}
          >
            {translate("auth.return_to_list", { _: "Volver a Mis Pacientes" })}
          </Button>
        </Paper>
      </Box>
    );
  }

  return (
    <SimpleForm
      record={sanitizedRecord}
      validate={(values) => validateUserEdit(values, translate)}
      sx={{
        width: "100%",
        maxWidth: "100%",
        minWidth: 0,
        boxSizing: "border-box",
        backgroundColor: "#fff",
        border: "1px solid rgba(3, 37, 23, 0.16)",
        borderLeft: "4px solid #c29b38",
        borderRadius: "2px",
        p: { xs: 2, sm: 3 },
      }}
    >
      <Typography
        variant="subtitle1"
        sx={{
          fontFamily: "'EB Garamond', Georgia, serif",
          fontWeight: 700,
          color: "#032517",
          fontSize: "17px",
          mb: 1.5,
        }}
      >
        {translate("myroot.identity")}
      </Typography>
      <Box sx={{ display: { xs: "block", md: "flex" }, width: "100%", gap: 2 }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <TextInput
            source="firstname"
            autoComplete="given-name"
            isRequired
            fullWidth
          />
        </Box>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <TextInput
            source="lastname"
            autoComplete="family-name"
            isRequired
            fullWidth
          />
        </Box>
      </Box>
      <Box sx={{ display: { xs: "block", md: "flex" }, width: "100%", gap: 2 }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <SelectInput
            source="gender"
            fullWidth
            choices={[
              { id: true, name: translate("myroot.male") },
              { id: false, name: translate("myroot.female") },
            ]}
          />
        </Box>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <TextInput
            type="email"
            source="email"
            autoComplete="email"
            isRequired
            fullWidth
            slotProps={{
              htmlInput: {
                inputMode: "email",
                spellCheck: false,
                autoCapitalize: "none",
                autoCorrect: "off",
              },
            }}
          />
        </Box>
      </Box>
      <Box sx={{ display: { xs: "block", md: "flex" }, width: "100%", gap: 2 }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <DateInput source="birthday" autoComplete="bday" fullWidth />
        </Box>
        {!isNutritionist && (
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <ReferenceInput
              source="nutritionist_id"
              reference="nutritionist"
              fullWidth
            />
          </Box>
        )}
      </Box>
      <Separator />

      <Typography
        variant="subtitle1"
        sx={{
          fontFamily: "'EB Garamond', Georgia, serif",
          fontWeight: 700,
          color: "#032517",
          fontSize: "17px",
          mb: 1.5,
        }}
      >
        {translate("user_form.athletic_profile_and_targets", {
          _: "Perfil Deportivo & Metas Antropométricas por Defecto (Opcional)",
        })}
      </Typography>
      <TextInput
        source="sport_discipline"
        label={translate("resources.user.fields.sport_discipline", {
          _: "Disciplina Deportiva",
        })}
        helperText={translate("user_form.sport_discipline_helper", {
          _: "Ej. Ciclismo de Ruta, Natación 100m, Triatlón, Atletismo Fondo",
        })}
        fullWidth
      />
      <Box sx={{ display: { xs: "block", md: "flex" }, width: "100%", gap: 2 }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <NumberInput
            source="default_target_fat_pct"
            label={translate("resources.user.fields.default_target_fat_pct", {
              _: "% Grasa Objetivo por Defecto (%)",
            })}
            validate={validators.targetFatPct}
            slotProps={decimalInputSlotProps}
            helperText="3–45 %"
            fullWidth
          />
        </Box>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <NumberInput
            source="default_target_imc"
            label={translate("resources.user.fields.default_target_imc", {
              _: "IMC Objetivo por Defecto (kg/m²)",
            })}
            validate={validators.targetImc}
            slotProps={decimalInputSlotProps}
            helperText="15–40 kg/m²"
            fullWidth
          />
        </Box>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <NumberInput
            source="default_target_weight"
            label={translate("resources.user.fields.default_target_weight", {
              _: "Peso Objetivo por Defecto (kg)",
            })}
            validate={validators.targetWeight}
            slotProps={decimalInputSlotProps}
            helperText="20–250 kg"
            fullWidth
          />
        </Box>
      </Box>
      <Separator />

      <Typography
        variant="subtitle1"
        sx={{
          fontFamily: "'EB Garamond', Georgia, serif",
          fontWeight: 700,
          color: "#032517",
          fontSize: "17px",
          mb: 1.5,
        }}
      >
        {translate("myroot.addressAndPhone")}
      </Typography>
      <TextInput
        source="address"
        autoComplete="street-address"
        multiline
        fullWidth
        helperText={false}
      />
      <TextInput
        type="tel"
        source="phone"
        autoComplete="tel"
        fullWidth
        helperText={false}
        slotProps={{
          htmlInput: {
            inputMode: "tel",
          },
        }}
      />
      <Separator />

      <Typography
        variant="subtitle1"
        sx={{
          fontFamily: "'EB Garamond', Georgia, serif",
          fontWeight: 700,
          color: "#032517",
          fontSize: "17px",
          mb: 1.5,
        }}
      >
        {translate("myroot.password")}
      </Typography>
      <Box sx={{ display: { xs: "block", md: "flex" }, width: "100%", gap: 2 }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <PasswordInput source="password" autoComplete="new-password" fullWidth />
        </Box>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <PasswordInput source="confirm_password" autoComplete="new-password" fullWidth />
        </Box>
      </Box>
    </SimpleForm>
  );
};

export const UserEdit = (props) => {
  const translate = useTranslate();
  const { permissions } = usePermissions();
  const isNutritionist = permissions?.role === "nutritionist";

  return (
    <Box
      sx={{
        p: { xs: 1, sm: 3 },
        width: "100%",
        maxWidth: 800,
        minWidth: 0,
        boxSizing: "border-box",
        margin: "0 auto",
      }}
    >
      <Paper
        elevation={0}
        sx={{
          p: { xs: 2, md: 2.5 },
          mb: 3,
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
          gap: 2,
        }}
      >
        <Box
          sx={{
            width: 48,
            height: 48,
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
          <ManageAccountsIcon aria-hidden="true" fontSize="medium" />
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
              overflowWrap: "anywhere",
            }}
          >
            {translate("user_show.title", { _: "Expediente del Atleta" })}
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
            {translate("user_list.subtitle", {
              _: "Catálogo Oficial de Expedientes Biométricos & Atletas",
            })}
          </Typography>
        </Box>
      </Paper>

      <Edit
        title={<UserTitle />}
        component="div"
        transform={transformUserEdit}
        {...props}
      >
        <UserEditView isNutritionist={isNutritionist} permissions={permissions} />
      </Edit>
    </Box>
  );
};
