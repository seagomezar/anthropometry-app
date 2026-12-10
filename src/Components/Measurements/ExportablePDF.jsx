import React from "react";
import {
  Page,
  Text,
  View,
  Document,
  StyleSheet,
  Image,
} from "@react-pdf/renderer";

import logo from "../../Components/logo.jpg";
import { isMaleGender } from "../../Providers/retultsProvider";

const styles = StyleSheet.create({
  page: {
    flexDirection: "row",
    backgroundColor: "#E4E4E4",
  },
  section: {
    margin: 10,
    padding: 10,
    flexGrow: 1,
    width: "50%",
  },
  column: {
    fontSize: 12,
  },
  columnaCompleta: {
    border: "1px solid black",
    width: "100%",
    padding: "3px 3px 3px 3px",
    fontWeight: "bold",
  },
  row: {
    flexDirection: "row",
  },
  fondoAzul: {
    backgroundColor: "rgb(97, 161, 235)",
  },
  fondVerde: {
    backgroundColor: "rgb(38, 100, 38)",
  },
  fondoAmarillo: {
    backgroundColor: "rgb(252, 236, 147)",
  },
  borde: {
    border: "1px solid black",
    width: "80%",
    padding: "3px 3px 3px 3px",
    fontWeight: "bold",
  },
  bord: {
    border: "1px solid black",
    width: "70%",
    padding: "3px 3px 3px 3px",
    fontWeight: "bold",
  },
  valor: {
    width: "20%",
    padding: "3px 3px 3px 3px",
    fontWeight: "bold",
    border: "1px solid black",
    borderLeftColor: "rgb(97, 161, 235)",
    backgroundColor: "rgb(97, 161, 235)",
  },
  valores: {
    width: "30%",
    padding: "3px 3px 3px 3px",
    fontWeight: "bold",
    border: "1px solid black",
  },
  valore: {
    width: "30%",
    padding: "3px 3px 3px 3px",
    fontWeight: "bold",
    border: "1px solid black",
    borderLeftColor: "rgb(97, 161, 235)",
    backgroundColor: "rgb(97, 161, 235)",
  },
});

const ISO_CALENDAR_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

const isLeapCalendarYear = (year) =>
  (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;

const getDaysInCalendarMonth = (year, month) => {
  if (month === 2) return isLeapCalendarYear(year) ? 29 : 28;
  if (month === 4 || month === 6 || month === 9 || month === 11) return 30;
  return 31;
};

const extractCalendarDateParts = (input) => {
  if (input === null || input === undefined || input === "" || typeof input === "boolean") {
    return null;
  }

  if (typeof input === "string") {
    const trimmed = input.trim();
    if (!trimmed) return null;

    const isoMatch = ISO_CALENDAR_DATE_RE.exec(trimmed);
    if (isoMatch) {
      const year = Number(isoMatch[1]);
      const month = Number(isoMatch[2]);
      const day = Number(isoMatch[3]);
      if (
        month < 1 ||
        month > 12 ||
        day < 1 ||
        day > getDaysInCalendarMonth(year, month)
      ) {
        return null;
      }
      return { year, month, day };
    }

    const parsed = new Date(trimmed);
    if (Number.isNaN(parsed.getTime())) return null;
    return {
      year: parsed.getFullYear(),
      month: parsed.getMonth() + 1,
      day: parsed.getDate(),
    };
  }

  if (input instanceof Date) {
    if (Number.isNaN(input.getTime())) return null;
    return {
      year: input.getFullYear(),
      month: input.getMonth() + 1,
      day: input.getDate(),
    };
  }

  if (typeof input === "number" && Number.isFinite(input)) {
    const parsed = new Date(input);
    if (Number.isNaN(parsed.getTime())) return null;
    return {
      year: parsed.getFullYear(),
      month: parsed.getMonth() + 1,
      day: parsed.getDate(),
    };
  }

  return null;
};

export const calculateAge = (birthday, referenceDate) => {
  const birth = extractCalendarDateParts(birthday);
  if (!birth) return "—";

  const TemporalApi = globalThis.Temporal;
  if (
    TemporalApi &&
    typeof TemporalApi.PlainDate?.from === "function" &&
    typeof TemporalApi.Now?.plainDateISO === "function"
  ) {
    const birthPlain = TemporalApi.PlainDate.from({
      year: birth.year,
      month: birth.month,
      day: birth.day,
    });
    let todayPlain;
    if (referenceDate !== undefined) {
      const ref = extractCalendarDateParts(referenceDate);
      if (!ref) return "—";
      todayPlain = TemporalApi.PlainDate.from({
        year: ref.year,
        month: ref.month,
        day: ref.day,
      });
    } else {
      todayPlain = TemporalApi.Now.plainDateISO();
    }
    const elapsed = todayPlain.since(birthPlain, { largestUnit: "year" });
    return elapsed.sign < 0 ? 0 : elapsed.years;
  }

  let today;
  if (referenceDate !== undefined) {
    today = extractCalendarDateParts(referenceDate);
    if (!today) return "—";
  } else {
    const now = new Date();
    today = {
      year: now.getFullYear(),
      month: now.getMonth() + 1,
      day: now.getDate(),
    };
  }

  if (
    today.year < birth.year ||
    (today.year === birth.year &&
      (today.month < birth.month ||
        (today.month === birth.month && today.day < birth.day)))
  ) {
    return 0;
  }

  const hasHadBirthdayThisYear =
    today.month > birth.month ||
    (today.month === birth.month && today.day >= birth.day);

  return today.year - birth.year - (hasHadBirthdayThisYear ? 0 : 1);
};

const fmt = (val, dec = 2) => {
  if (val === null || val === undefined || val === "") return "—";
  const num = Number(val);
  if (Number.isNaN(num)) return "—";
  return num.toFixed(dec);
};

export const ExportablePDF = React.memo(
  ({ record, results, translate, user, nutritionist, referencedSomatotype }) => {
    const t =
      typeof translate === "function"
        ? translate
        : (_key, opts) => opts?._ ?? _key;

    const nutritionistName =
      [nutritionist?.firstname, nutritionist?.lastname]
        .filter(Boolean)
        .join(" ") || "—";
    const userName =
      [user?.firstname, user?.lastname].filter(Boolean).join(" ") || "—";

    const isMale =
      user && user.gender !== undefined && user.gender !== null && user.gender !== ""
        ? isMaleGender(user.gender)
        : results?.gender !== undefined
          ? isMaleGender(results.gender)
          : user
            ? isMaleGender(user.gender)
            : true;

    const hasRefGender =
      referencedSomatotype &&
      referencedSomatotype.gender !== undefined &&
      referencedSomatotype.gender !== null &&
      referencedSomatotype.gender !== "";

    const hasParaclinicals = Boolean(
      record &&
        (record.blood_pressure ||
          record.glucose ||
          record.hba1c ||
          record.cholesterol_total ||
          record.cholesterol_hdl ||
          record.cholesterol_ldl ||
          record.triglycerides ||
          record.creatinine ||
          record.uric_acid ||
          record.hemoglobin ||
          record.t3_t4 ||
          record.paraclinicals_notes)
    );

    return (
      <Document>
        <Page size="A4" style={styles.page}>
          <View style={styles.section}>
            <View style={{ ...styles.row, ...styles.fondoAzul }}>
              <Text style={styles.column}>
                {t("resources.user.fields.nutritionist", {
                  _: "Nutricionista",
                })}
                : {nutritionistName}
              </Text>
            </View>

            <View style={styles.row}>
              <Text
                style={{
                  ...styles.column,
                  ...styles.bord,
                  ...styles.columnaCompleta,
                }}
              >
                {t("resources.measurement.fields.user_id", { _: "Usuario" })}:{" "}
                {userName}
              </Text>
            </View>

            <View style={styles.row}>
              <Text
                style={{
                  ...styles.column,
                  ...styles.bord,
                  ...styles.columnaCompleta,
                }}
              >
                {t("resources.measurement.fields.referenced_somatotype_id", {
                  _: "Deporte",
                })}
                : {referencedSomatotype?.sport || "—"}
              </Text>
            </View>

            <View style={styles.row}>
              <Text style={{ ...styles.column, ...styles.bord }}>
                {t("resources.measurement.fields.modality", {
                  _: "Modalidad",
                })}
              </Text>
              <Text
                style={{
                  ...styles.column,
                  ...styles.fondoAzul,
                  ...styles.valore,
                }}
              >
                {hasRefGender
                  ? isMaleGender(referencedSomatotype.gender)
                    ? t("myroot.male", { _: "Masculino" })
                    : t("myroot.female", { _: "Femenino" })
                  : "—"}
              </Text>
            </View>

            <View style={styles.row}>
              <Text style={{ ...styles.column, ...styles.bord }}>
                {t("resources.measurement.fields.trainingPeriod", {
                  _: "Período de Entrenamiento",
                })}
              </Text>
              <Text
                style={{
                  ...styles.column,
                  ...styles.fondoAzul,
                  ...styles.valore,
                }}
              >
                {record?.training_period ?? record?.trainingPeriod ?? "—"}
              </Text>
            </View>

            <View style={styles.row}>
              <Text style={{ ...styles.column, ...styles.bord }}>
                {t("resources.measurement.fields.evaluation_date", {
                  _: "Fecha de Evaluación",
                })}
              </Text>
              <Text
                style={{
                  ...styles.column,
                  ...styles.fondoAzul,
                  ...styles.valore,
                }}
              >
                {record?.evaluation_date ?? "—"}
              </Text>
            </View>

            <View style={styles.row}>
              <Text style={{ ...styles.column, ...styles.bord }}>
                {t("resources.measurement.fields.birthdayDate", {
                  _: "Fecha de Nacimiento",
                })}
              </Text>
              <Text
                style={{
                  ...styles.column,
                  ...styles.fondoAzul,
                  ...styles.valore,
                }}
              >
                {user?.birthday || "—"}
              </Text>
            </View>

            <View style={styles.row}>
              <Text style={{ ...styles.column, ...styles.bord }}>
                {t("resources.measurement.fields.gender", { _: "Género" })}
              </Text>
              <Text
                style={{
                  ...styles.column,
                  ...styles.fondoAzul,
                  ...styles.valore,
                }}
              >
                {isMale
                  ? t("myroot.male", { _: "Masculino" })
                  : t("myroot.female", { _: "Femenino" })}
              </Text>
            </View>

            <View style={styles.row}>
              <Text style={{ ...styles.column, ...styles.bord }}>
                {t("resources.measurement.fields.age", { _: "Edad" })}
              </Text>
              <Text
                style={{
                  ...styles.column,
                  ...styles.fondoAzul,
                  ...styles.valore,
                }}
              >
                {calculateAge(user?.birthday)}
              </Text>
            </View>

            <View style={styles.row}>
              <Text
                style={{
                  ...styles.column,
                  ...styles.bord,
                  ...styles.fondVerde,
                  ...styles.columnaCompleta,
                }}
              >
                {t("myroot.mediciones", { _: "Mediciones" })}
              </Text>
            </View>

            <View style={styles.row}>
              <Text style={{ ...styles.column, ...styles.bord }}>
                {t("resources.measurement.fields.weight", { _: "Peso (kg)" })}
              </Text>
              <Text
                style={{
                  ...styles.column,
                  ...styles.fondoAzul,
                  ...styles.valore,
                }}
              >
                {record?.weight ?? "—"}
              </Text>
            </View>

            <View style={styles.row}>
              <Text style={{ ...styles.column, ...styles.bord }}>
                {t("resources.measurement.fields.height", { _: "Altura (cm)" })}
              </Text>
              <Text
                style={{
                  ...styles.column,
                  ...styles.fondoAzul,
                  ...styles.valore,
                }}
              >
                {record?.height ?? "—"}
              </Text>
            </View>

            <View style={styles.row}>
              <Text
                style={{
                  ...styles.column,
                  ...styles.fondoAmarillo,
                  ...styles.bord,
                }}
              >
                {t("myroot.pliegues", { _: "Pliegues (mm)" })}
              </Text>
              <Text style={{ ...styles.column, ...styles.valores }}></Text>
            </View>

            <View style={styles.row}>
              <Text style={{ ...styles.column, ...styles.bord }}>
                {t("resources.measurement.fields.plg_triceps", {
                  _: "Pliegue Tríceps (mm)",
                })}
              </Text>
              <Text
                style={{
                  ...styles.column,
                  ...styles.fondoAzul,
                  ...styles.valore,
                }}
              >
                {record?.plg_triceps ?? record?.triceps ?? "—"}
              </Text>
            </View>

            <View style={styles.row}>
              <Text style={{ ...styles.column, ...styles.bord }}>
                {t("resources.measurement.fields.plg_bicep", {
                  _: "Pliegue Bíceps (mm)",
                })}
              </Text>
              <Text
                style={{
                  ...styles.column,
                  ...styles.fondoAzul,
                  ...styles.valore,
                }}
              >
                {record?.plg_bicep ?? record?.biceps ?? "—"}
              </Text>
            </View>

            <View style={styles.row}>
              <Text style={{ ...styles.column, ...styles.bord }}>
                {t("resources.measurement.fields.plg_subscapular", {
                  _: "Pliegue Subescapular (mm)",
                })}
              </Text>
              <Text
                style={{
                  ...styles.column,
                  ...styles.fondoAzul,
                  ...styles.valore,
                }}
              >
                {record?.plg_subscapular ?? record?.subscapular ?? "—"}
              </Text>
            </View>

            <View style={styles.row}>
              <Text style={{ ...styles.column, ...styles.bord }}>
                {t("resources.measurement.fields.plg_suprailiac", {
                  _: "Pliegue Suprailiaco (mm)",
                })}
              </Text>
              <Text
                style={{
                  ...styles.column,
                  ...styles.fondoAzul,
                  ...styles.valore,
                }}
              >
                {record?.plg_suprailiac ?? record?.iliac_crest ?? "—"}
              </Text>
            </View>

            <View style={styles.row}>
              <Text style={{ ...styles.column, ...styles.bord }}>
                {t("resources.measurement.fields.plg_supraspinal", {
                  _: "Pliegue Supraespinal (mm)",
                })}
              </Text>
              <Text
                style={{
                  ...styles.column,
                  ...styles.fondoAzul,
                  ...styles.valore,
                }}
              >
                {record?.plg_supraspinal ?? record?.supraspinale ?? "—"}
              </Text>
            </View>

            <View style={styles.row}>
              <Text style={{ ...styles.column, ...styles.bord }}>
                {t("resources.measurement.fields.plg_abdominal", {
                  _: "Pliegue Abdominal (mm)",
                })}
              </Text>
              <Text
                style={{
                  ...styles.column,
                  ...styles.fondoAzul,
                  ...styles.valore,
                }}
              >
                {record?.plg_abdominal ?? record?.abdominal ?? "—"}
              </Text>
            </View>

            <View style={styles.row}>
              <Text style={{ ...styles.column, ...styles.bord }}>
                {t("resources.measurement.fields.plg_thigh", {
                  _: "Pliegue Muslo (mm)",
                })}
              </Text>
              <Text
                style={{
                  ...styles.column,
                  ...styles.fondoAzul,
                  ...styles.valore,
                }}
              >
                {record?.plg_thigh ?? record?.front_thigh ?? "—"}
              </Text>
            </View>

            <View style={styles.row}>
              <Text style={{ ...styles.column, ...styles.bord }}>
                {t("resources.measurement.fields.plg_calf", {
                  _: "Pliegue Pantorrilla (mm)",
                })}
              </Text>
              <Text
                style={{
                  ...styles.column,
                  ...styles.fondoAzul,
                  ...styles.valore,
                }}
              >
                {record?.plg_calf ?? record?.medial_calf ?? "—"}
              </Text>
            </View>

            <View style={styles.row}>
              <Text style={{ ...styles.column, ...styles.bord }}>
                {t("resources.measurement.fields.plg_chest", {
                  _: "Pliegue Pecho (mm)",
                })}
              </Text>
              <Text
                style={{
                  ...styles.column,
                  ...styles.fondoAzul,
                  ...styles.valore,
                }}
              >
                {record?.plg_chest ?? "—"}
              </Text>
            </View>

            <View style={styles.row}>
              <Text style={{ ...styles.column, ...styles.bord }}>
                {t("resources.measurement.fields.plg_armpit", {
                  _: "Pliegue Axila (mm)",
                })}
              </Text>
              <Text
                style={{
                  ...styles.column,
                  ...styles.fondoAzul,
                  ...styles.valore,
                }}
              >
                {record?.plg_armpit ?? "—"}
              </Text>
            </View>

            <View style={styles.row}>
              <Text
                style={{
                  ...styles.column,
                  ...styles.fondoAmarillo,
                  ...styles.bord,
                }}
              >
                {t("myroot.perímetros", { _: "Perímetros (cm)" })}
              </Text>
              <Text style={{ ...styles.column, ...styles.valores }}></Text>
            </View>

            <View style={styles.row}>
              <Text style={{ ...styles.column, ...styles.bord }}>
                {t("resources.measurement.fields.prm_arm", {
                  _: "Perímetro Brazo (cm)",
                })}
              </Text>
              <Text
                style={{
                  ...styles.column,
                  ...styles.fondoAzul,
                  ...styles.valore,
                }}
              >
                {record?.prm_arm ?? record?.arm_relaxed ?? "—"}
              </Text>
            </View>

            <View style={styles.row}>
              <Text style={{ ...styles.column, ...styles.bord }}>
                {t("resources.measurement.fields.prm_arm_contracted", {
                  _: "Perímetro Brazo Contraído (cm)",
                })}
              </Text>
              <Text
                style={{
                  ...styles.column,
                  ...styles.fondoAzul,
                  ...styles.valore,
                }}
              >
                {record?.prm_arm_contracted ?? record?.arm_flexed ?? "—"}
              </Text>
            </View>

            <View style={styles.row}>
              <Text style={{ ...styles.column, ...styles.bord }}>
                {t("resources.measurement.fields.prm_wrist", {
                  _: "Perímetro Muñeca (cm)",
                })}
              </Text>
              <Text
                style={{
                  ...styles.column,
                  ...styles.fondoAzul,
                  ...styles.valore,
                }}
              >
                {record?.prm_wrist ?? record?.wrist ?? "—"}
              </Text>
            </View>

            <View style={styles.row}>
              <Text style={{ ...styles.column, ...styles.bord }}>
                {t("resources.measurement.fields.prm_waist", {
                  _: "Perímetro Cintura (cm)",
                })}
              </Text>
              <Text
                style={{
                  ...styles.column,
                  ...styles.fondoAzul,
                  ...styles.valore,
                }}
              >
                {record?.prm_waist ?? record?.waist ?? "—"}
              </Text>
            </View>

            <View style={styles.row}>
              <Text style={{ ...styles.column, ...styles.bord }}>
                {t("resources.measurement.fields.prm_hip", {
                  _: "Perímetro Cadera (cm)",
                })}
              </Text>
              <Text
                style={{
                  ...styles.column,
                  ...styles.fondoAzul,
                  ...styles.valore,
                }}
              >
                {record?.prm_hip ?? record?.hip ?? "—"}
              </Text>
            </View>

            <View style={styles.row}>
              <Text style={{ ...styles.column, ...styles.bord }}>
                {t("resources.measurement.fields.prm_calf", {
                  _: "Perímetro Pantorrilla (cm)",
                })}
              </Text>
              <Text
                style={{
                  ...styles.column,
                  ...styles.fondoAzul,
                  ...styles.valore,
                }}
              >
                {record?.prm_calf ?? record?.calf ?? "—"}
              </Text>
            </View>

            <View style={styles.row}>
              <Text style={{ ...styles.column, ...styles.bord }}>
                {t("resources.measurement.fields.prm_chest", {
                  _: "Perímetro Pecho (cm)",
                })}
              </Text>
              <Text
                style={{
                  ...styles.column,
                  ...styles.fondoAzul,
                  ...styles.valore,
                }}
              >
                {record?.prm_chest ?? record?.chest ?? "—"}
              </Text>
            </View>

            <View style={styles.row}>
              <Text style={{ ...styles.column, ...styles.bord }}>
                {t("resources.measurement.fields.prm_thigh", {
                  _: "Perímetro Muslo (cm)",
                })}
              </Text>
              <Text
                style={{
                  ...styles.column,
                  ...styles.fondoAzul,
                  ...styles.valore,
                }}
              >
                {record?.prm_thigh ?? record?.muslo ?? record?.thigh ?? "—"}
              </Text>
            </View>

            <View style={styles.row}>
              <Text
                style={{
                  ...styles.column,
                  ...styles.fondoAmarillo,
                  ...styles.bord,
                }}
              >
                {t("myroot.diametro", { _: "Diámetro (cm)" })}
              </Text>
              <Text style={{ ...styles.column, ...styles.valores }}></Text>
            </View>
            <View style={styles.row}>
              <Text style={{ ...styles.column, ...styles.bord }}>
                {t("resources.measurement.fields.dm_elbow", {
                  _: "Diámetro Codo (cm)",
                })}
              </Text>
              <Text
                style={{
                  ...styles.column,
                  ...styles.fondoAzul,
                  ...styles.valore,
                }}
              >
                {record?.dm_elbow ?? record?.humerus ?? "—"}
              </Text>
            </View>

            <View style={styles.row}>
              <Text style={{ ...styles.column, ...styles.bord }}>
                {t("resources.measurement.fields.dm_knee", {
                  _: "Diámetro Rodilla (cm)",
                })}
              </Text>
              <Text
                style={{
                  ...styles.column,
                  ...styles.fondoAzul,
                  ...styles.valore,
                }}
              >
                {record?.dm_knee ?? record?.femur ?? "—"}
              </Text>
            </View>

            <View style={styles.row}>
              <Text style={{ ...styles.column, ...styles.bord }}>
                {t("resources.measurement.fields.dm_wrist", {
                  _: "Diámetro Muñeca (cm)",
                })}
              </Text>
              <Text
                style={{
                  ...styles.column,
                  ...styles.fondoAzul,
                  ...styles.valore,
                }}
              >
                {record?.dm_wrist ?? "—"}
              </Text>
            </View>
          </View>

          <View style={styles.section}>
            <View style={styles.row}>
              <Image src={logo} style={{ width: "100%" }} />
            </View>

            <View style={styles.row}>
              <Text
                style={{
                  ...styles.column,
                  ...styles.fondoAmarillo,
                  ...styles.borde,
                }}
              >
                {t("myroot.somatotipo actual", { _: "Somatotipo Actual" })}
              </Text>
              <Text
                style={{
                  ...styles.column,
                  ...styles.fondoAzul,
                  ...styles.valore,
                }}
              >
                {" "}
              </Text>
            </View>

            <View style={styles.row}>
              <Text style={{ ...styles.column, ...styles.borde }}>
                {t("resources.measurement.fields.endomorph", {
                  _: "Endomorfo",
                })}
              </Text>
              <Text style={{ ...styles.column, ...styles.valores }}>
                {fmt(results?.endomorph)}
              </Text>
            </View>

            <View style={styles.row}>
              <Text style={{ ...styles.column, ...styles.borde }}>
                {t("resources.measurement.fields.mesomorph", {
                  _: "Mesomorfo",
                })}
              </Text>
              <Text style={{ ...styles.column, ...styles.valores }}>
                {fmt(results?.mesomorph)}
              </Text>
            </View>

            <View style={styles.row}>
              <Text style={{ ...styles.column, ...styles.borde }}>
                {t("resources.measurement.fields.ectomorph", {
                  _: "Ectomorfo",
                })}
              </Text>
              <Text style={{ ...styles.column, ...styles.valores }}>
                {fmt(results?.ectomorph)}
              </Text>
            </View>

            <View style={styles.row}>
              <Text style={{ ...styles.column, ...styles.borde }}>
                {t("resources.measurement.fields.resultX", {
                  _: "Resultado X",
                })}
              </Text>
              <Text style={{ ...styles.column, ...styles.valores }}>
                {fmt(results?.resultX)}
              </Text>
            </View>

            <View style={styles.row}>
              <Text style={{ ...styles.column, ...styles.borde }}>
                {t("resources.measurement.fields.resultY", {
                  _: "Resultado Y",
                })}
              </Text>
              <Text style={{ ...styles.column, ...styles.valores }}>
                {fmt(results?.resultY)}
              </Text>
            </View>

            <View style={styles.row}>
              <Text>{" "}</Text>
            </View>

            <View style={styles.row}>
              <Text
                style={{
                  ...styles.column,
                  ...styles.fondoAmarillo,
                  ...styles.columnaCompleta,
                }}
              >
                {t("myroot.somatotipo de referencia", {
                  _: "Somatotipo de Referencia",
                })}
              </Text>
            </View>

            <View style={styles.row}>
              <Text style={{ ...styles.column, ...styles.borde }}>
                {t("resources.measurement.fields.x", { _: "x" })}
              </Text>
              <Text style={{ ...styles.column, ...styles.valores }}>
                {fmt(referencedSomatotype?.x)}
              </Text>
            </View>

            <View style={styles.row}>
              <Text style={{ ...styles.column, ...styles.borde }}>
                {t("resources.measurement.fields.y", { _: "y" })}
              </Text>
              <Text style={{ ...styles.column, ...styles.valores }}>
                {fmt(referencedSomatotype?.y)}
              </Text>
            </View>

            <View style={styles.row}>
              <Text>{" "}</Text>
            </View>

            <View style={styles.row}>
              <Text
                style={{
                  ...styles.column,
                  ...styles.fondoAmarillo,
                  ...styles.columnaCompleta,
                }}
              >
                {t("myroot.fatPercentageIndices", {
                  _: "Índices de % de grasa",
                })}
              </Text>
            </View>

            <View style={styles.row}>
              <Text style={{ ...styles.column, ...styles.borde }}>
                {t("resources.measurement.fields.imc", { _: "IMC" })}
              </Text>
              <Text style={{ ...styles.column, ...styles.valores }}>
                {fmt(results?.imc)}
              </Text>
            </View>

            <View style={styles.row}>
              <Text style={{ ...styles.column, ...styles.borde }}>
                {t("resources.measurement.fields.iaks", { _: "IAKS" })}
              </Text>
              <Text style={{ ...styles.column, ...styles.valores }}>
                {fmt(results?.iaks)}
              </Text>
            </View>

            <View style={styles.row}>
              <Text style={{ ...styles.column, ...styles.borde }}>
                {t("resources.measurement.fields.complexion", {
                  _: "Compleción",
                })}
              </Text>
              <Text style={{ ...styles.column, ...styles.valores }}>
                {fmt(results?.complexion)}
              </Text>
            </View>

            <View style={styles.row}>
              <Text style={{ ...styles.column, ...styles.borde }}>
                {t("resources.measurement.fields.conicIndex", {
                  _: "Índice Cónico",
                })}
              </Text>
              <Text style={{ ...styles.column, ...styles.valores }}>
                {fmt(results?.conicIndex)}
              </Text>
            </View>

            <View style={styles.row}>
              <Text style={{ ...styles.column, ...styles.borde }}>
                {t("resources.measurement.fields.sumOfPlgs", {
                  _: "Suma de Pliegues",
                })}
              </Text>
              <Text style={{ ...styles.column, ...styles.valores }}>
                {fmt(results?.sumOfPlgs)}
              </Text>
            </View>

            <View style={styles.row}>
              <Text style={{ ...styles.column, ...styles.borde }}>
                {t("resources.measurement.fields.yhaszFatPercentage", {
                  _: "% de Grasa Yuhasz",
                })}
              </Text>
              <Text style={{ ...styles.column, ...styles.valores }}>
                {fmt(results?.yhaszFatPercentage)}
              </Text>
            </View>

            <View style={styles.row}>
              <Text style={{ ...styles.column, ...styles.borde }}>
                {t("resources.measurement.fields.faulknerFatPercentage", {
                  _: "% de Grasa Faulkner",
                })}
              </Text>
              <Text style={{ ...styles.column, ...styles.valores }}>
                {fmt(results?.faulknerFatPercentage)}
              </Text>
            </View>

            <View style={styles.row}>
              <Text style={{ ...styles.column, ...styles.borde }}>
                {t("resources.measurement.fields.parizcovaFatPercentage", {
                  _: "% de Grasa Parizkova",
                })}
              </Text>
              <Text style={{ ...styles.column, ...styles.valores }}>
                {fmt(results?.parizcovaFatPercentage)}
              </Text>
            </View>

            <View style={styles.row}>
              <Text
                style={{
                  ...styles.column,
                  ...styles.fondoAmarillo,
                  ...styles.columnaCompleta,
                }}
              >
                {t("myroot.bodyComposition", { _: "Composición corporal" })}
              </Text>
            </View>

            <View style={styles.row}>
              <Text style={{ ...styles.column, ...styles.borde }}>
                {t("resources.measurement.fields.fatWeight", {
                  _: "Peso de Grasa",
                })}
              </Text>
              <Text style={{ ...styles.column, ...styles.valores }}>
                {fmt(results?.fatWeight)}
              </Text>
            </View>

            <View style={styles.row}>
              <Text style={{ ...styles.column, ...styles.borde }}>
                {t("resources.measurement.fields.freeFatWeight", {
                  _: "Peso Libre de Grasa",
                })}
              </Text>
              <Text style={{ ...styles.column, ...styles.valores }}>
                {fmt(results?.freeFatWeight)}
              </Text>
            </View>

            <View style={styles.row}>
              <Text
                style={{
                  ...styles.column,
                  ...styles.fondoAmarillo,
                  ...styles.columnaCompleta,
                }}
              >
                {t("myroot.ExpectedValues", { _: "Valores Esperados" })}
              </Text>
            </View>

            <View style={styles.row}>
              <Text style={{ ...styles.column, ...styles.borde }}>
                {t("resources.measurement.fields.sumaPlieguesEndo", {
                  _: "Suma de Pliegues Endo",
                })}
              </Text>
              <Text style={{ ...styles.column, ...styles.valore }}>
                {fmt(results?.sumaPlieguesEndo)}
              </Text>
            </View>

            <View style={styles.row}>
              <Text style={{ ...styles.column, ...styles.borde }}>
                {t(
                  "resources.measurement.fields.yhaszFatPercentageSumaPliegues",
                  { _: "% de Grasa Yuhasz Suma de Pliegues" }
                )}
              </Text>
              <Text style={{ ...styles.column, ...styles.valores }}>
                {fmt(results?.yhaszFatPercentage)}
              </Text>
            </View>

            <View style={styles.row}>
              <Text style={{ ...styles.column, ...styles.borde }}>
                {t("resources.measurement.fields.desiredIMC", {
                  _: "IMC Deseado",
                })}
              </Text>
              <Text style={{ ...styles.column, ...styles.valore }}>
                {fmt(results?.desiredIMC)}
              </Text>
            </View>

            <View style={styles.row}>
              <Text style={{ ...styles.column, ...styles.borde }}>
                {t("resources.measurement.fields.desiredWeight", {
                  _: "Peso Deseado",
                })}
              </Text>
              <Text style={{ ...styles.column, ...styles.valores }}>
                {fmt(results?.desiredWeight)}
              </Text>
            </View>

            <View style={styles.row}>
              <Text style={{ ...styles.column, ...styles.borde }}>
                {t("resources.measurement.fields.desiredFat2MethodPercentage", {
                  _: "Peso Meta según % Graso",
                })}
              </Text>
              <Text style={{ ...styles.column, ...styles.valores }}>
                {fmt(results?.desiredFat2MethodPercentage)}
              </Text>
            </View>
          </View>
        </Page>
        {hasParaclinicals && (
          <Page size="A4" style={styles.page}>
            <View style={{ ...styles.section, width: "100%" }}>
              <View
                style={{
                  ...styles.row,
                  ...styles.fondVerde,
                  ...styles.columnaCompleta,
                  marginBottom: 8,
                }}
              >
                <Text style={{ ...styles.column, color: "#ffffff" }}>
                  EXÁMENES PARACLÍNICOS & MARCADORES DE LABORATORIO
                </Text>
              </View>

              {record.blood_pressure && (
                <View style={styles.row}>
                  <Text style={{ ...styles.column, ...styles.bord }}>
                    Presión Arterial
                  </Text>
                  <Text
                    style={{
                      ...styles.column,
                      ...styles.fondoAzul,
                      ...styles.valore,
                    }}
                  >
                    {record.blood_pressure}
                  </Text>
                </View>
              )}
              {record.glucose && (
                <View style={styles.row}>
                  <Text style={{ ...styles.column, ...styles.bord }}>
                    Glucosa en Ayunas (mg/dL)
                  </Text>
                  <Text
                    style={{
                      ...styles.column,
                      ...styles.fondoAzul,
                      ...styles.valore,
                    }}
                  >
                    {record.glucose}
                  </Text>
                </View>
              )}
              {record.hba1c && (
                <View style={styles.row}>
                  <Text style={{ ...styles.column, ...styles.bord }}>
                    Hemoglobina Glicosilada HbA1c (%)
                  </Text>
                  <Text
                    style={{
                      ...styles.column,
                      ...styles.fondoAzul,
                      ...styles.valore,
                    }}
                  >
                    {record.hba1c}
                  </Text>
                </View>
              )}
              {record.hemoglobin && (
                <View style={styles.row}>
                  <Text style={{ ...styles.column, ...styles.bord }}>
                    Hemoglobina / Hematocrito (g/dL)
                  </Text>
                  <Text
                    style={{
                      ...styles.column,
                      ...styles.fondoAzul,
                      ...styles.valore,
                    }}
                  >
                    {record.hemoglobin}
                  </Text>
                </View>
              )}
              {record.cholesterol_total && (
                <View style={styles.row}>
                  <Text style={{ ...styles.column, ...styles.bord }}>
                    Colesterol Total (mg/dL)
                  </Text>
                  <Text
                    style={{
                      ...styles.column,
                      ...styles.fondoAzul,
                      ...styles.valore,
                    }}
                  >
                    {record.cholesterol_total}
                  </Text>
                </View>
              )}
              {record.cholesterol_hdl && (
                <View style={styles.row}>
                  <Text style={{ ...styles.column, ...styles.bord }}>
                    Colesterol HDL (mg/dL)
                  </Text>
                  <Text
                    style={{
                      ...styles.column,
                      ...styles.fondoAzul,
                      ...styles.valore,
                    }}
                  >
                    {record.cholesterol_hdl}
                  </Text>
                </View>
              )}
              {record.cholesterol_ldl && (
                <View style={styles.row}>
                  <Text style={{ ...styles.column, ...styles.bord }}>
                    Colesterol LDL (mg/dL)
                  </Text>
                  <Text
                    style={{
                      ...styles.column,
                      ...styles.fondoAzul,
                      ...styles.valore,
                    }}
                  >
                    {record.cholesterol_ldl}
                  </Text>
                </View>
              )}
              {record.triglycerides && (
                <View style={styles.row}>
                  <Text style={{ ...styles.column, ...styles.bord }}>
                    Triglicéridos (mg/dL)
                  </Text>
                  <Text
                    style={{
                      ...styles.column,
                      ...styles.fondoAzul,
                      ...styles.valore,
                    }}
                  >
                    {record.triglycerides}
                  </Text>
                </View>
              )}
              {record.creatinine && (
                <View style={styles.row}>
                  <Text style={{ ...styles.column, ...styles.bord }}>
                    Creatinina Sérica (mg/dL)
                  </Text>
                  <Text
                    style={{
                      ...styles.column,
                      ...styles.fondoAzul,
                      ...styles.valore,
                    }}
                  >
                    {record.creatinine}
                  </Text>
                </View>
              )}
              {record.uric_acid && (
                <View style={styles.row}>
                  <Text style={{ ...styles.column, ...styles.bord }}>
                    Ácido Úrico (mg/dL)
                  </Text>
                  <Text
                    style={{
                      ...styles.column,
                      ...styles.fondoAzul,
                      ...styles.valore,
                    }}
                  >
                    {record.uric_acid}
                  </Text>
                </View>
              )}
              {record.t3_t4 && (
                <View style={styles.row}>
                  <Text style={{ ...styles.column, ...styles.bord }}>
                    Perfil Tiroideo (T3 / T4)
                  </Text>
                  <Text
                    style={{
                      ...styles.column,
                      ...styles.fondoAzul,
                      ...styles.valore,
                    }}
                  >
                    {record.t3_t4}
                  </Text>
                </View>
              )}
              {record.paraclinicals_notes && (
                <View style={{ ...styles.row, marginTop: 6 }}>
                  <Text style={{ ...styles.column, ...styles.columnaCompleta }}>
                    Observaciones Paraclínicas: {record.paraclinicals_notes}
                  </Text>
                </View>
              )}
            </View>
          </Page>
        )}
      </Document>
    );
  }
);
