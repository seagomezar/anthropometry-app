import "../../Utils/ensureBufferPolyfill";
import React from "react";
import * as ReactPDF from "@react-pdf/renderer";

import logo from "../../Components/logo.jpg";
import { isMaleGender } from "../../Providers/retultsProvider";
import { PdfSomatocartaSvg, hasValidCoord } from "./PdfSomatocartaSvg";

const resolvePdfPrimitive = (name, Fallback) => {
  try {
    const primitive = ReactPDF[name];
    if (primitive) return primitive;
  } catch {
    // Vitest partial vi.mock Proxy throws on unmocked exports (e.g. setupTests.js)
  }
  return Fallback;
};

const Document = resolvePdfPrimitive("Document", ({ children }) => (
  <div>{children}</div>
));
const Page = resolvePdfPrimitive("Page", ({ children }) => <div>{children}</div>);
const View = resolvePdfPrimitive("View", ({ children }) => <div>{children}</div>);
const Text = resolvePdfPrimitive("Text", ({ children }) => (
  <span>{children}</span>
));
const StyleSheet = resolvePdfPrimitive("StyleSheet", { create: (s) => s });
const Image = resolvePdfPrimitive("Image", () => null);
const Svg = resolvePdfPrimitive("Svg", ({ children, ...props }) => (
  <svg {...props}>{children}</svg>
));
const Polygon = resolvePdfPrimitive("Polygon", (props) => (
  <polygon {...props} />
));

const COLORS = Object.freeze({
  ivory: "#fcf9f4",
  surface: "#ffffff",
  zebra: "#faf7f2",
  forest: "#1b3b2b",
  forestDark: "#032517",
  gold: "#c29b38",
  goldLight: "#fed269",
  goldSoft: "#f5efe1",
  goldText: "#775a00",
  ink: "#1c1c19",
  muted: "#525853",
  subtle: "#7a7f7a",
  border: "#d5cfc2",
  hairline: "#e6e0d4",
});

const styles = StyleSheet.create({
  page: {
    flexDirection: "column",
    backgroundColor: COLORS.ivory,
    paddingTop: 16,
    paddingBottom: 14,
    paddingHorizontal: 20,
    fontFamily: "Helvetica",
    color: COLORS.ink,
  },
  masthead: {
    backgroundColor: COLORS.forest,
    borderBottomWidth: 2.5,
    borderBottomColor: COLORS.gold,
    borderRadius: 2,
    paddingVertical: 7,
    paddingHorizontal: 10,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  mastheadLeft: {
    flexDirection: "row",
    alignItems: "center",
    width: "56%",
  },
  logoBox: {
    width: 34,
    height: 34,
    borderRadius: 2,
    borderWidth: 1,
    borderColor: COLORS.gold,
    marginRight: 8,
    backgroundColor: COLORS.surface,
    overflow: "hidden",
  },
  logoImg: {
    width: "100%",
    height: "100%",
  },
  brandTextCol: {
    flexDirection: "column",
    flexShrink: 1,
  },
  clinicTitle: {
    fontFamily: "Times-Bold",
    fontSize: 12.5,
    color: COLORS.ivory,
    letterSpacing: 0.3,
  },
  clinicSubtitle: {
    fontFamily: "Helvetica",
    fontSize: 6.5,
    color: "#dfd8c8",
    marginTop: 1,
  },
  reportBadgeText: {
    fontFamily: "Courier-Bold",
    fontSize: 6.3,
    color: COLORS.goldLight,
    marginTop: 2,
  },
  mastheadRight: {
    width: "43%",
    flexDirection: "column",
    alignItems: "flex-end",
  },
  specialistLine: {
    fontFamily: "Helvetica-Bold",
    fontSize: 7.5,
    color: COLORS.ivory,
    textAlign: "right",
  },
  credentialsLine: {
    fontFamily: "Courier",
    fontSize: 6.3,
    color: COLORS.goldLight,
    marginTop: 1.5,
    textAlign: "right",
  },
  contactLine: {
    fontFamily: "Helvetica",
    fontSize: 6.2,
    color: "#dfd8c8",
    marginTop: 1.5,
    textAlign: "right",
  },
  dossierCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 0.75,
    borderColor: COLORS.border,
    borderLeftWidth: 2.5,
    borderLeftColor: COLORS.gold,
    borderRadius: 2,
    paddingVertical: 5,
    paddingHorizontal: 8,
    marginBottom: 6,
  },
  dossierRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 2.5,
  },
  dossierRowLast: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  dossierCell: {
    width: "24.5%",
    flexDirection: "column",
  },
  dossierLabel: {
    fontFamily: "Helvetica-Bold",
    fontSize: 5.7,
    color: COLORS.goldText,
    textTransform: "uppercase",
  },
  dossierValue: {
    fontFamily: "Helvetica-Bold",
    fontSize: 7.1,
    color: COLORS.forestDark,
    marginTop: 0.5,
  },
  evolutionCard: {
    backgroundColor: COLORS.goldSoft,
    borderWidth: 0.75,
    borderColor: COLORS.gold,
    borderRadius: 2,
    paddingVertical: 4.5,
    paddingHorizontal: 7,
    marginBottom: 6,
  },
  evolutionHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 3,
  },
  deltaIconSvg: {
    width: 7,
    height: 6.5,
    marginRight: 4,
  },
  evolutionTitle: {
    fontFamily: "Times-Bold",
    fontSize: 7.2,
    color: COLORS.forestDark,
    letterSpacing: 0.4,
  },
  evolutionGrid: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  evolutionCell: {
    width: "16.2%",
    backgroundColor: COLORS.surface,
    borderWidth: 0.5,
    borderColor: COLORS.border,
    borderRadius: 1.5,
    paddingVertical: 2.5,
    paddingHorizontal: 3.5,
  },
  evolutionMetricLabel: {
    fontFamily: "Helvetica",
    fontSize: 5.5,
    color: COLORS.muted,
  },
  evolutionMetricVal: {
    fontFamily: "Courier-Bold",
    fontSize: 6.6,
    color: COLORS.forestDark,
    marginTop: 1,
  },
  bodyColumns: {
    flexDirection: "row",
    justifyContent: "space-between",
    flexGrow: 1,
  },
  leftCol: {
    width: "45.5%",
    flexDirection: "column",
  },
  rightCol: {
    width: "52.8%",
    flexDirection: "column",
  },
  panel: {
    backgroundColor: COLORS.surface,
    borderWidth: 0.75,
    borderColor: COLORS.border,
    borderRadius: 2,
    marginBottom: 5.5,
    overflow: "hidden",
  },
  panelHeaderForest: {
    backgroundColor: COLORS.forest,
    borderBottomWidth: 1.2,
    borderBottomColor: COLORS.gold,
    paddingVertical: 3,
    paddingHorizontal: 6,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  panelHeaderTitle: {
    fontFamily: "Times-Bold",
    fontSize: 7.5,
    color: COLORS.ivory,
    letterSpacing: 0.35,
  },
  subGroupHeader: {
    backgroundColor: COLORS.goldSoft,
    borderBottomWidth: 0.5,
    borderBottomColor: COLORS.border,
    borderTopWidth: 0.5,
    borderTopColor: COLORS.border,
    paddingVertical: 2,
    paddingHorizontal: 6,
  },
  subGroupTitle: {
    fontFamily: "Helvetica-Bold",
    fontSize: 6.3,
    color: COLORS.goldText,
    textTransform: "uppercase",
  },
  metricRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 1.75,
    paddingHorizontal: 6,
    borderBottomWidth: 0.4,
    borderBottomColor: COLORS.hairline,
  },
  metricRowZebra: {
    backgroundColor: COLORS.zebra,
  },
  metricLabel: {
    fontFamily: "Helvetica",
    fontSize: 6.4,
    color: COLORS.ink,
    width: "70%",
  },
  metricValue: {
    fontFamily: "Courier-Bold",
    fontSize: 6.6,
    color: COLORS.forestDark,
    width: "30%",
    textAlign: "right",
  },
  compTableHead: {
    flexDirection: "row",
    backgroundColor: COLORS.goldSoft,
    borderBottomWidth: 0.6,
    borderBottomColor: COLORS.border,
    paddingVertical: 2,
    paddingHorizontal: 6,
  },
  compTableRow: {
    flexDirection: "row",
    paddingVertical: 1.75,
    paddingHorizontal: 6,
    borderBottomWidth: 0.4,
    borderBottomColor: COLORS.hairline,
  },
  compColName: {
    width: "46%",
    fontFamily: "Helvetica",
    fontSize: 6.3,
    color: COLORS.ink,
  },
  compColNum: {
    width: "18%",
    fontFamily: "Courier-Bold",
    fontSize: 6.4,
    color: COLORS.forestDark,
    textAlign: "right",
  },
  compHeadText: {
    fontFamily: "Helvetica-Bold",
    fontSize: 5.9,
    color: COLORS.goldText,
    textTransform: "uppercase",
  },
  twoColSubGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  halfMetricCell: {
    width: "50%",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 1.8,
    paddingHorizontal: 5,
    borderBottomWidth: 0.4,
    borderBottomColor: COLORS.hairline,
    borderRightWidth: 0.4,
    borderRightColor: COLORS.hairline,
  },
  halfMetricLabel: {
    fontFamily: "Helvetica",
    fontSize: 6.0,
    color: COLORS.ink,
    width: "66%",
  },
  halfMetricValue: {
    fontFamily: "Courier-Bold",
    fontSize: 6.3,
    color: COLORS.forestDark,
    width: "34%",
    textAlign: "right",
  },
  kerrStrip: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 3.5,
    paddingHorizontal: 5,
    backgroundColor: COLORS.zebra,
  },
  kerrBox: {
    width: "19%",
    backgroundColor: COLORS.surface,
    borderWidth: 0.5,
    borderColor: COLORS.border,
    borderTopWidth: 1.5,
    borderTopColor: COLORS.forest,
    borderRadius: 1.5,
    paddingVertical: 2,
    paddingHorizontal: 2.5,
    alignItems: "center",
  },
  kerrBoxLabel: {
    fontFamily: "Helvetica-Bold",
    fontSize: 5.3,
    color: COLORS.goldText,
    textAlign: "center",
  },
  kerrBoxKg: {
    fontFamily: "Courier-Bold",
    fontSize: 6.2,
    color: COLORS.forestDark,
    marginTop: 1,
  },
  kerrBoxPct: {
    fontFamily: "Courier",
    fontSize: 5.5,
    color: COLORS.muted,
  },
  footerBar: {
    marginTop: "auto",
    paddingTop: 4,
    borderTopWidth: 0.75,
    borderTopColor: COLORS.border,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  footerText: {
    fontFamily: "Helvetica",
    fontSize: 5.8,
    color: COLORS.subtle,
  },
  footerSigInline: {
    fontFamily: "Times-Italic",
    fontSize: 6.3,
    color: COLORS.forestDark,
  },
  paraclinicalGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  notesBox: {
    backgroundColor: COLORS.surface,
    borderWidth: 0.75,
    borderColor: COLORS.border,
    borderLeftWidth: 2.5,
    borderLeftColor: COLORS.forest,
    borderRadius: 2,
    padding: 8,
    marginTop: 6,
  },
  notesTitle: {
    fontFamily: "Times-Bold",
    fontSize: 8,
    color: COLORS.forestDark,
    marginBottom: 3,
  },
  notesBody: {
    fontFamily: "Helvetica",
    fontSize: 7.2,
    color: COLORS.ink,
    lineHeight: 1.35,
  },
  signatureSection: {
    marginTop: 28,
    alignItems: "flex-end",
    paddingRight: 14,
  },
  signatureBlock: {
    width: 215,
    borderTopWidth: 1,
    borderTopColor: COLORS.forestDark,
    paddingTop: 5,
    alignItems: "center",
  },
  signatureTitle: {
    fontFamily: "Times-Bold",
    fontSize: 8.5,
    color: COLORS.forestDark,
  },
  signatureMeta: {
    fontFamily: "Helvetica",
    fontSize: 6.8,
    color: COLORS.muted,
    marginTop: 1.5,
    textAlign: "center",
  },
  signatureCaption: {
    fontFamily: "Helvetica-Bold",
    fontSize: 6,
    color: COLORS.goldText,
    textTransform: "uppercase",
    marginTop: 3,
    letterSpacing: 0.5,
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
  if (
    input === null ||
    input === undefined ||
    input === "" ||
    typeof input === "boolean"
  ) {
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

const isFiniteMetric = (val) =>
  val !== null &&
  val !== undefined &&
  val !== "" &&
  typeof val !== "boolean" &&
  Number.isFinite(Number(val));

const fmt = (val, dec = 2) => {
  if (!isFiniteMetric(val)) return "—";
  return Number(val).toFixed(dec);
};

const fmtSignedDelta = (currentVal, prevVal, dec = 2, unit = "") => {
  if (!isFiniteMetric(currentVal) || !isFiniteMetric(prevVal)) return "—";
  const diff = Number(currentVal) - Number(prevVal);
  const sign = diff > 0 ? "+" : "";
  const formatted = `${sign}${diff.toFixed(dec)}`;
  return unit ? `${formatted} ${unit}` : formatted;
};

const resolvePrimarySkinfoldSum = (res) => {
  if (!res) return null;
  if (isFiniteMetric(res.sumOf8Plgs) && Number(res.sumOf8Plgs) > 0) {
    return Number(res.sumOf8Plgs);
  }
  if (isFiniteMetric(res.sumOfPlgs) && Number(res.sumOfPlgs) > 0) {
    return Number(res.sumOfPlgs);
  }
  return null;
};

const resolvePrimaryFatPct = (res) => {
  if (!res) return null;
  const candidates = [
    res.yhaszFatPercentage,
    res.jacksonPollock7FatPct,
    res.jacksonPollock3FatPct,
    res.durninWomersleyFatPct,
    res.faulknerFatPercentage,
    res.parizcovaFatPercentage,
  ];
  const found = candidates.find(isFiniteMetric);
  return found !== undefined ? Number(found) : null;
};

const resolvePrimaryLeanOrMuscleKg = (res) => {
  if (!res) return null;
  const candidates = [
    res.kerr5Way?.muscleKg,
    res.leeMuscleMassKg,
    res.freeFatWeight,
  ];
  const found = candidates.find(isFiniteMetric);
  return found !== undefined ? Number(found) : null;
};

/**
 * Ensures text passed to PDFKit standard WinAnsi fonts contains no unencodable >1-byte glyphs.
 */
const safeWinAnsi = (value) => {
  if (value === null || value === undefined || value === "") return "—";
  return String(value)
    .replace(/\u0394/g, "Var.")
    .replace(/\u2211/g, "Suma ")
    .replace(/[\u0158\u0159]/g, (m) => (m === "\u0158" ? "R" : "r"));
};

const LedgerRow = ({ label, value, index = 0 }) => (
  <View
    style={
      index % 2 === 1
        ? [styles.metricRow, styles.metricRowZebra]
        : styles.metricRow
    }
  >
    <Text style={styles.metricLabel}>{safeWinAnsi(label)}</Text>
    <Text style={styles.metricValue}>
      {value === null || value === undefined || value === ""
        ? "—"
        : safeWinAnsi(value)}
    </Text>
  </View>
);

export const ExportablePDF = React.memo(
  ({
    record,
    results,
    translate,
    user,
    nutritionist,
    referencedSomatotype,
    previousRecord = null,
    previousResults = null,
  }) => {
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

    const clinicName =
      nutritionist?.clinic_name ||
      t("pdf_report.default_clinic", { _: "Atelier Antropometría" });
    const clinicSubtitle =
      nutritionist?.specialty_tagline ||
      t("pdf_report.lab_subtitle", {
        _: "Laboratorio de Biometría, Cineantropometría & Somatotipo ISAK",
      });

    const specialistCredentials = [
      nutritionist?.professional_license
        ? `${t("pdf_report.license_prefix", { _: "Reg. Prof.:" })} ${nutritionist.professional_license}`
        : null,
      nutritionist?.isak_certification || null,
    ]
      .filter(Boolean)
      .join(" • ");

    const specialistContact = [nutritionist?.phone, nutritionist?.email]
      .filter(Boolean)
      .join(" • ");

    const isMale =
      user &&
      user.gender !== undefined &&
      user.gender !== null &&
      user.gender !== ""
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

    const ageAtEvaluation = record?.evaluation_date
      ? calculateAge(user?.birthday, record.evaluation_date)
      : "—";
    const resolvedAge =
      ageAtEvaluation !== "—" ? ageAtEvaluation : calculateAge(user?.birthday);

    const sportDisplay =
      referencedSomatotype?.sport || user?.sport_discipline || "—";
    const controlNumber = record?.control ?? record?.id ?? "—";
    const trainingPeriod =
      record?.training_period ?? record?.trainingPeriod ?? "—";

    const hasRefCoords =
      hasValidCoord(referencedSomatotype?.x) &&
      hasValidCoord(referencedSomatotype?.y);
    const hasPrevCoords =
      hasValidCoord(previousResults?.resultX) &&
      hasValidCoord(previousResults?.resultY);
    const hasPrevious = Boolean(previousRecord || previousResults);

    const prevControlBadge = previousRecord
      ? ` (#${previousRecord.control ?? previousRecord.id ?? "—"}${
          previousRecord.evaluation_date
            ? ` • ${previousRecord.evaluation_date}`
            : ""
        })`
      : "";

    const currSkinfoldSum = resolvePrimarySkinfoldSum(results);
    const prevSkinfoldSum = resolvePrimarySkinfoldSum(previousResults);
    const skinfoldDeltaText =
      currSkinfoldSum !== null && prevSkinfoldSum !== null
        ? fmtSignedDelta(currSkinfoldSum, prevSkinfoldSum, 1, "mm")
        : "—";

    const currFatPct = resolvePrimaryFatPct(results);
    const prevFatPct = resolvePrimaryFatPct(previousResults);
    const fatPctDeltaText =
      currFatPct !== null && prevFatPct !== null
        ? fmtSignedDelta(currFatPct, prevFatPct, 2, "%")
        : "—";

    const currLeanKg = resolvePrimaryLeanOrMuscleKg(results);
    const prevLeanKg = resolvePrimaryLeanOrMuscleKg(previousResults);
    const leanKgDeltaText =
      currLeanKg !== null && prevLeanKg !== null
        ? fmtSignedDelta(currLeanKg, prevLeanKg, 2, "kg")
        : "—";

    const somatotypeTripleDelta =
      isFiniteMetric(results?.endomorph) &&
      isFiniteMetric(previousResults?.endomorph) &&
      isFiniteMetric(results?.mesomorph) &&
      isFiniteMetric(previousResults?.mesomorph) &&
      isFiniteMetric(results?.ectomorph) &&
      isFiniteMetric(previousResults?.ectomorph)
        ? `${fmtSignedDelta(results.endomorph, previousResults.endomorph, 1)} / ${fmtSignedDelta(results.mesomorph, previousResults.mesomorph, 1)} / ${fmtSignedDelta(results.ectomorph, previousResults.ectomorph, 1)}`
        : "—";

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

    const basicRows = [
      {
        label: t("resources.measurement.fields.weight", { _: "Peso (kg)" }),
        value: record?.weight ?? "—",
      },
      {
        label: t("resources.measurement.fields.height", { _: "Altura (cm)" }),
        value: record?.height ?? "—",
      },
      ...(isFiniteMetric(record?.wingspan)
        ? [
            {
              label: t("pdf_report.wingspan", { _: "Envergadura (cm)" }),
              value: record.wingspan,
            },
          ]
        : []),
      ...(isFiniteMetric(record?.height_sitting)
        ? [
            {
              label: t("pdf_report.height_sitting", {
                _: "Talla Sentado (cm)",
              }),
              value: record.height_sitting,
            },
          ]
        : []),
    ];

    const skinfoldRows = [
      {
        label: t("resources.measurement.fields.plg_triceps", {
          _: "Pliegue Tríceps (mm)",
        }),
        value: record?.plg_triceps ?? record?.triceps ?? "—",
      },
      {
        label: t("resources.measurement.fields.plg_bicep", {
          _: "Pliegue Bíceps (mm)",
        }),
        value: record?.plg_bicep ?? record?.biceps ?? "—",
      },
      {
        label: t("resources.measurement.fields.plg_subscapular", {
          _: "Pliegue Subescapular (mm)",
        }),
        value: record?.plg_subscapular ?? record?.subscapular ?? "—",
      },
      {
        label: t("resources.measurement.fields.plg_suprailiac", {
          _: "Pliegue Suprailiaco (mm)",
        }),
        value: record?.plg_suprailiac ?? record?.iliac_crest ?? "—",
      },
      {
        label: t("resources.measurement.fields.plg_supraspinal", {
          _: "Pliegue Supraespinal (mm)",
        }),
        value: record?.plg_supraspinal ?? record?.supraspinale ?? "—",
      },
      {
        label: t("resources.measurement.fields.plg_abdominal", {
          _: "Pliegue Abdominal (mm)",
        }),
        value: record?.plg_abdominal ?? record?.abdominal ?? "—",
      },
      {
        label: t("resources.measurement.fields.plg_thigh", {
          _: "Pliegue Muslo (mm)",
        }),
        value: record?.plg_thigh ?? record?.front_thigh ?? "—",
      },
      {
        label: t("resources.measurement.fields.plg_calf", {
          _: "Pliegue Pantorrilla (mm)",
        }),
        value: record?.plg_calf ?? record?.medial_calf ?? "—",
      },
      {
        label: t("resources.measurement.fields.plg_chest", {
          _: "Pliegue Pecho (mm)",
        }),
        value: record?.plg_chest ?? "—",
      },
      {
        label: t("resources.measurement.fields.plg_armpit", {
          _: "Pliegue Axila (mm)",
        }),
        value: record?.plg_armpit ?? "—",
      },
    ];

    const perimeterRows = [
      {
        label: t("resources.measurement.fields.prm_arm", {
          _: "Perímetro Brazo (cm)",
        }),
        value: record?.prm_arm ?? record?.arm_relaxed ?? "—",
      },
      {
        label: t("resources.measurement.fields.prm_arm_contracted", {
          _: "Perímetro Brazo Contraído (cm)",
        }),
        value: record?.prm_arm_contracted ?? record?.arm_flexed ?? "—",
      },
      {
        label: t("resources.measurement.fields.prm_wrist", {
          _: "Perímetro Muñeca (cm)",
        }),
        value: record?.prm_wrist ?? record?.wrist ?? "—",
      },
      {
        label: t("resources.measurement.fields.prm_waist", {
          _: "Perímetro Cintura (cm)",
        }),
        value: record?.prm_waist ?? record?.waist ?? "—",
      },
      {
        label: t("resources.measurement.fields.prm_hip", {
          _: "Perímetro Cadera (cm)",
        }),
        value: record?.prm_hip ?? record?.hip ?? "—",
      },
      {
        label: t("resources.measurement.fields.prm_calf", {
          _: "Perímetro Pantorrilla (cm)",
        }),
        value: record?.prm_calf ?? record?.calf ?? "—",
      },
      {
        label: t("resources.measurement.fields.prm_chest", {
          _: "Perímetro Pecho (cm)",
        }),
        value: record?.prm_chest ?? record?.chest ?? "—",
      },
      {
        label: t("resources.measurement.fields.prm_thigh", {
          _: "Perímetro Muslo (cm)",
        }),
        value: record?.prm_thigh ?? record?.muslo ?? record?.thigh ?? "—",
      },
      ...(isFiniteMetric(record?.prm_head)
        ? [
            {
              label: t("pdf_report.prm_head", {
                _: "Perímetro Cefálico (cm)",
              }),
              value: record.prm_head,
            },
          ]
        : []),
      ...(isFiniteMetric(record?.prm_forearm)
        ? [
            {
              label: t("pdf_report.prm_forearm", {
                _: "Perímetro Antebrazo (cm)",
              }),
              value: record.prm_forearm,
            },
          ]
        : []),
    ];

    const diameterRows = [
      {
        label: t("resources.measurement.fields.dm_elbow", {
          _: "Diámetro Codo (cm)",
        }),
        value: record?.dm_elbow ?? record?.humerus ?? "—",
      },
      {
        label: t("resources.measurement.fields.dm_knee", {
          _: "Diámetro Rodilla (cm)",
        }),
        value: record?.dm_knee ?? record?.femur ?? "—",
      },
      {
        label: t("resources.measurement.fields.dm_wrist", {
          _: "Diámetro Muñeca (cm)",
        }),
        value: record?.dm_wrist ?? "—",
      },
      ...(isFiniteMetric(record?.dm_biacromial)
        ? [
            {
              label: t("pdf_report.dm_biacromial", {
                _: "Diámetro Biacromial (cm)",
              }),
              value: record.dm_biacromial,
            },
          ]
        : []),
      ...(isFiniteMetric(record?.dm_biiliocristal)
        ? [
            {
              label: t("pdf_report.dm_biiliocristal", {
                _: "Diámetro Biiliocristal (cm)",
              }),
              value: record.dm_biiliocristal,
            },
          ]
        : []),
    ];

    const indicesAndFatModels = [
      {
        label: t("resources.measurement.fields.imc", { _: "IMC" }),
        value: fmt(results?.imc),
      },
      {
        label: t("resources.measurement.fields.iaks", { _: "IAKS" }),
        value: fmt(results?.iaks),
      },
      {
        label: t("resources.measurement.fields.complexion", {
          _: "Compleción",
        }),
        value: fmt(results?.complexion),
      },
      {
        label: t("resources.measurement.fields.conicIndex", {
          _: "Índice Cónico",
        }),
        value: fmt(results?.conicIndex),
      },
      {
        label: t("resources.measurement.fields.sumOfPlgs", {
          _: "Suma de Pliegues",
        }),
        value: fmt(results?.sumOfPlgs),
      },
      ...(results?.sumOf8Plgs !== undefined
        ? [
            {
              label: t("pdf_report.sum_8_skinfolds", {
                _: "Suma 8 Pliegues ISAK (mm)",
              }),
              value: fmt(results?.sumOf8Plgs),
            },
          ]
        : []),
      {
        label: t("resources.measurement.fields.yhaszFatPercentage", {
          _: "% de Grasa Yuhasz",
        }),
        value: fmt(results?.yhaszFatPercentage),
      },
      {
        label: t("resources.measurement.fields.faulknerFatPercentage", {
          _: "% de Grasa Faulkner",
        }),
        value: fmt(results?.faulknerFatPercentage),
      },
      {
        label: t("resources.measurement.fields.parizcovaFatPercentage", {
          _: "% de Grasa Parizkova",
        }),
        value: fmt(results?.parizcovaFatPercentage),
      },
      ...(results?.jacksonPollock3FatPct !== undefined
        ? [
            {
              label: t("pdf_report.jp3_fat", {
                _: "% Grasa Jackson & Pollock (3P)",
              }),
              value: fmt(results?.jacksonPollock3FatPct),
            },
          ]
        : []),
      ...(results?.jacksonPollock7FatPct !== undefined
        ? [
            {
              label: t("pdf_report.jp7_fat", {
                _: "% Grasa Jackson & Pollock (7P)",
              }),
              value: fmt(results?.jacksonPollock7FatPct),
            },
          ]
        : []),
      ...(results?.durninWomersleyFatPct !== undefined
        ? [
            {
              label: t("pdf_report.dw4_fat", {
                _: "% Grasa Durnin & Womersley (4P)",
              }),
              value: fmt(results?.durninWomersleyFatPct),
            },
          ]
        : []),
    ];

    const bodyCompRows = [
      {
        label: t("resources.measurement.fields.fatWeight", {
          _: "Peso de Grasa",
        }),
        value: isFiniteMetric(results?.fatWeight)
          ? `${fmt(results.fatWeight)} kg`
          : "—",
      },
      {
        label: t("resources.measurement.fields.freeFatWeight", {
          _: "Peso Libre de Grasa",
        }),
        value: isFiniteMetric(results?.freeFatWeight)
          ? `${fmt(results.freeFatWeight)} kg`
          : "—",
      },
      ...(results?.leeMuscleMassKg !== undefined
        ? [
            {
              label: t("pdf_report.lee_muscle_mass", {
                _: "Masa Muscular Esquelética (Lee)",
              }),
              value: isFiniteMetric(results?.leeMuscleMassKg)
                ? `${fmt(results.leeMuscleMassKg)} kg${
                    isFiniteMetric(results?.leeMuscleMassPct)
                      ? ` (${fmt(results.leeMuscleMassPct, 1)}%)`
                      : ""
                  }`
                : "—",
            },
          ]
        : []),
      ...(results?.rochaBoneMassKg !== undefined
        ? [
            {
              label: t("pdf_report.rocha_bone_mass", {
                _: "Masa Ósea Estructural (Rocha)",
              }),
              value: isFiniteMetric(results?.rochaBoneMassKg)
                ? `${fmt(results.rochaBoneMassKg)} kg${
                    isFiniteMetric(results?.rochaBoneMassPct)
                      ? ` (${fmt(results.rochaBoneMassPct, 1)}%)`
                      : ""
                  }`
                : "—",
            },
          ]
        : []),
      ...(results?.imo !== undefined || results?.kerr5Way?.imo !== undefined
        ? [
            {
              label: t("pdf_report.imo_index", {
                _: "Índice Músculo-Óseo (IMO)",
              }),
              value: fmt(results?.imo ?? results?.kerr5Way?.imo),
            },
          ]
        : []),
    ];

    const kerrMasses = results?.kerr5Way
      ? [
          {
            label: t("pdf_report.kerr_skin", { _: "Masa de Piel" }),
            kg: fmt(results.kerr5Way.skinKg),
            pct: fmt(results.kerr5Way.skinPct, 1),
          },
          {
            label: t("pdf_report.kerr_adipose", { _: "Masa Adiposa" }),
            kg: fmt(results.kerr5Way.adiposeKg),
            pct: fmt(results.kerr5Way.adiposePct, 1),
          },
          {
            label: t("pdf_report.kerr_muscle", { _: "Masa Muscular" }),
            kg: fmt(results.kerr5Way.muscleKg),
            pct: fmt(results.kerr5Way.musclePct, 1),
          },
          {
            label: t("pdf_report.kerr_bone", { _: "Masa Ósea" }),
            kg: fmt(results.kerr5Way.boneKg),
            pct: fmt(results.kerr5Way.bonePct, 1),
          },
          {
            label: t("pdf_report.kerr_residual", { _: "Masa Residual" }),
            kg: fmt(results.kerr5Way.residualKg),
            pct: fmt(results.kerr5Way.residualPct, 1),
          },
        ]
      : null;

    const targetRows = [
      {
        label: t("resources.measurement.fields.sumaPlieguesEndo", {
          _: "Suma de Pliegues Endo",
        }),
        value: fmt(results?.sumaPlieguesEndo),
      },
      ...(results?.targetFatPercentage !== undefined
        ? [
            {
              label: `${t("pdf_report.target_fat_pct", { _: "% Grasa Objetivo" })}${
                results?.isCustomTarget
                  ? ` (${t("pdf_report.custom_target_badge", { _: "Meta Personalizada" })})`
                  : ""
              }`,
              value: isFiniteMetric(results?.targetFatPercentage)
                ? `${fmt(results.targetFatPercentage, 1)} %`
                : "—",
            },
          ]
        : []),
      {
        label: t("resources.measurement.fields.desiredIMC", {
          _: "IMC Deseado",
        }),
        value: fmt(results?.desiredIMC),
      },
      {
        label: t("resources.measurement.fields.desiredWeight", {
          _: "Peso Deseado",
        }),
        value: isFiniteMetric(results?.desiredWeight)
          ? `${fmt(results.desiredWeight)} kg`
          : "—",
      },
      {
        label: t("resources.measurement.fields.desiredFat2MethodPercentage", {
          _: "Peso Meta según % Graso",
        }),
        value: isFiniteMetric(results?.desiredFat2MethodPercentage)
          ? `${fmt(results.desiredFat2MethodPercentage)} kg`
          : "—",
      },
    ];

    const paraclinicalItems = [
      record?.blood_pressure
        ? {
            label: t("pdf_report.blood_pressure", { _: "Presión Arterial" }),
            value: record.blood_pressure,
          }
        : null,
      record?.glucose
        ? {
            label: t("pdf_report.glucose", {
              _: "Glucosa en Ayunas (mg/dL)",
            }),
            value: record.glucose,
          }
        : null,
      record?.hba1c
        ? {
            label: t("pdf_report.hba1c", {
              _: "Hemoglobina Glicosilada HbA1c (%)",
            }),
            value: record.hba1c,
          }
        : null,
      record?.hemoglobin
        ? {
            label: t("pdf_report.hemoglobin", {
              _: "Hemoglobina / Hematocrito (g/dL)",
            }),
            value: record.hemoglobin,
          }
        : null,
      record?.cholesterol_total
        ? {
            label: t("pdf_report.cholesterol_total", {
              _: "Colesterol Total (mg/dL)",
            }),
            value: record.cholesterol_total,
          }
        : null,
      record?.cholesterol_hdl
        ? {
            label: t("pdf_report.cholesterol_hdl", {
              _: "Colesterol HDL (mg/dL)",
            }),
            value: record.cholesterol_hdl,
          }
        : null,
      record?.cholesterol_ldl
        ? {
            label: t("pdf_report.cholesterol_ldl", {
              _: "Colesterol LDL (mg/dL)",
            }),
            value: record.cholesterol_ldl,
          }
        : null,
      record?.triglycerides
        ? {
            label: t("pdf_report.triglycerides", {
              _: "Triglicéridos (mg/dL)",
            }),
            value: record.triglycerides,
          }
        : null,
      record?.creatinine
        ? {
            label: t("pdf_report.creatinine", {
              _: "Creatinina Sérica (mg/dL)",
            }),
            value: record.creatinine,
          }
        : null,
      record?.uric_acid
        ? {
            label: t("pdf_report.uric_acid", { _: "Ácido Úrico (mg/dL)" }),
            value: record.uric_acid,
          }
        : null,
      record?.t3_t4
        ? {
            label: t("pdf_report.thyroid", {
              _: "Perfil Tiroideo (T3 / T4)",
            }),
            value: record.t3_t4,
          }
        : null,
    ].filter(Boolean);

    const MastheadBlock = () => (
      <View style={styles.masthead}>
        <View style={styles.mastheadLeft}>
          <View style={styles.logoBox}>
            <Image src={logo} style={styles.logoImg} />
          </View>
          <View style={styles.brandTextCol}>
            <Text style={styles.clinicTitle}>{safeWinAnsi(clinicName)}</Text>
            <Text style={styles.clinicSubtitle}>
              {safeWinAnsi(clinicSubtitle)}
            </Text>
            <Text style={styles.reportBadgeText}>
              {safeWinAnsi(
                `${t("pdf_report.control_badge", { _: "CONTROL #" })}${controlNumber} • ${
                  record?.evaluation_date ?? "—"
                }`
              )}
            </Text>
          </View>
        </View>
        <View style={styles.mastheadRight}>
          <Text style={styles.specialistLine}>
            {safeWinAnsi(
              `${t("resources.user.fields.nutritionist", {
                _: "Nutricionista",
              })}: ${nutritionistName}`
            )}
          </Text>
          {specialistCredentials ? (
            <Text style={styles.credentialsLine}>
              {safeWinAnsi(specialistCredentials)}
            </Text>
          ) : null}
          {specialistContact ? (
            <Text style={styles.contactLine}>
              {safeWinAnsi(specialistContact)}
            </Text>
          ) : null}
        </View>
      </View>
    );

    return (
      <Document>
        <Page size="A4" style={styles.page}>
          <MastheadBlock />

          {/* Athlete Identification Dossier */}
          <View style={styles.dossierCard}>
            <View style={styles.dossierRow}>
              <View style={styles.dossierCell}>
                <Text style={styles.dossierLabel}>
                  {safeWinAnsi(
                    t("resources.measurement.fields.user_id", { _: "Usuario" })
                  )}
                </Text>
                <Text style={styles.dossierValue}>{safeWinAnsi(userName)}</Text>
              </View>
              <View style={styles.dossierCell}>
                <Text style={styles.dossierLabel}>
                  {safeWinAnsi(
                    t(
                      "resources.measurement.fields.referenced_somatotype_id",
                      { _: "Deporte" }
                    )
                  )}
                </Text>
                <Text style={styles.dossierValue}>
                  {safeWinAnsi(sportDisplay)}
                </Text>
              </View>
              <View style={styles.dossierCell}>
                <Text style={styles.dossierLabel}>
                  {safeWinAnsi(
                    t("resources.measurement.fields.gender", { _: "Género" })
                  )}
                </Text>
                <Text style={styles.dossierValue}>
                  {safeWinAnsi(
                    isMale
                      ? t("myroot.male", { _: "Masculino" })
                      : t("myroot.female", { _: "Femenino" })
                  )}
                </Text>
              </View>
              <View style={styles.dossierCell}>
                <Text style={styles.dossierLabel}>
                  {safeWinAnsi(
                    t("resources.measurement.fields.age", { _: "Edad" })
                  )}
                </Text>
                <Text style={styles.dossierValue}>
                  {safeWinAnsi(
                    typeof resolvedAge === "number"
                      ? `${resolvedAge} ${t("pdf_report.years_unit", { _: "años" })}`
                      : resolvedAge
                  )}
                </Text>
              </View>
            </View>

            <View style={styles.dossierRowLast}>
              <View style={styles.dossierCell}>
                <Text style={styles.dossierLabel}>
                  {safeWinAnsi(
                    t("resources.measurement.fields.birthdayDate", {
                      _: "Fecha de Nacimiento",
                    })
                  )}
                </Text>
                <Text style={styles.dossierValue}>
                  {safeWinAnsi(user?.birthday || "—")}
                </Text>
              </View>
              <View style={styles.dossierCell}>
                <Text style={styles.dossierLabel}>
                  {safeWinAnsi(
                    t("resources.measurement.fields.evaluation_date", {
                      _: "Fecha de Evaluación",
                    })
                  )}
                </Text>
                <Text style={styles.dossierValue}>
                  {safeWinAnsi(record?.evaluation_date ?? "—")}
                </Text>
              </View>
              <View style={styles.dossierCell}>
                <Text style={styles.dossierLabel}>
                  {safeWinAnsi(
                    t("resources.measurement.fields.trainingPeriod", {
                      _: "Período de Entrenamiento",
                    })
                  )}
                </Text>
                <Text style={styles.dossierValue}>
                  {safeWinAnsi(trainingPeriod)}
                </Text>
              </View>
              <View style={styles.dossierCell}>
                <Text style={styles.dossierLabel}>
                  {safeWinAnsi(
                    t("resources.measurement.fields.modality", {
                      _: "Modalidad",
                    })
                  )}
                </Text>
                <Text style={styles.dossierValue}>
                  {safeWinAnsi(
                    hasRefGender
                      ? isMaleGender(referencedSomatotype.gender)
                        ? t("myroot.male", { _: "Masculino" })
                        : t("myroot.female", { _: "Femenino" })
                      : "—"
                  )}
                </Text>
              </View>
            </View>
          </View>

          {/* Longitudinal Evolution Bar (rendered when previousRecord / previousResults exists) */}
          {hasPrevious && (
            <View style={styles.evolutionCard}>
              <View style={styles.evolutionHeader}>
                <Svg viewBox="0 0 10 9" style={styles.deltaIconSvg}>
                  <Polygon
                    points="5,1 9,8 1,8"
                    fill="none"
                    stroke={COLORS.goldText}
                    strokeWidth={1.4}
                  />
                </Svg>
                <Text style={styles.evolutionTitle}>
                  {safeWinAnsi(
                    `${t("pdf_report.evolution_title", {
                      _: "EVOLUCIÓN LONGITUDINAL VS. CONTROL PREVIO",
                    })}${prevControlBadge}`
                  )}
                </Text>
              </View>
              <View style={styles.evolutionGrid}>
                <View style={styles.evolutionCell}>
                  <Text style={styles.evolutionMetricLabel}>
                    {safeWinAnsi(
                      t("pdf_report.delta_weight", { _: "Peso Corporal" })
                    )}
                  </Text>
                  <Text style={styles.evolutionMetricVal}>
                    {fmtSignedDelta(
                      record?.weight,
                      previousRecord?.weight,
                      2,
                      "kg"
                    )}
                  </Text>
                </View>
                <View style={styles.evolutionCell}>
                  <Text style={styles.evolutionMetricLabel}>
                    {safeWinAnsi(
                      t("pdf_report.delta_height", { _: "Estatura" })
                    )}
                  </Text>
                  <Text style={styles.evolutionMetricVal}>
                    {fmtSignedDelta(
                      record?.height,
                      previousRecord?.height,
                      1,
                      "cm"
                    )}
                  </Text>
                </View>
                <View style={styles.evolutionCell}>
                  <Text style={styles.evolutionMetricLabel}>
                    {safeWinAnsi(
                      t("pdf_report.delta_skinfolds", { _: "Sum. Pliegues" })
                    )}
                  </Text>
                  <Text style={styles.evolutionMetricVal}>
                    {skinfoldDeltaText}
                  </Text>
                </View>
                <View style={styles.evolutionCell}>
                  <Text style={styles.evolutionMetricLabel}>
                    {safeWinAnsi(
                      t("pdf_report.delta_fat_pct", { _: "% Masa Grasa" })
                    )}
                  </Text>
                  <Text style={styles.evolutionMetricVal}>
                    {fatPctDeltaText}
                  </Text>
                </View>
                <View style={styles.evolutionCell}>
                  <Text style={styles.evolutionMetricLabel}>
                    {safeWinAnsi(
                      t("pdf_report.delta_lean_muscle", {
                        _: "Masa Magra / Musc.",
                      })
                    )}
                  </Text>
                  <Text style={styles.evolutionMetricVal}>
                    {leanKgDeltaText}
                  </Text>
                </View>
                <View style={styles.evolutionCell}>
                  <Text style={styles.evolutionMetricLabel}>
                    {safeWinAnsi(
                      t("pdf_report.delta_somatotype", {
                        _: "Endo / Meso / Ecto",
                      })
                    )}
                  </Text>
                  <Text style={styles.evolutionMetricVal}>
                    {somatotypeTripleDelta}
                  </Text>
                </View>
              </View>
            </View>
          )}

          {/* Main Editorial Two-Column Workspace */}
          <View style={styles.bodyColumns}>
            {/* LEFT COLUMN: Direct Anthropometric ISAK Measurements */}
            <View style={styles.leftCol}>
              <View style={styles.panel}>
                <View style={styles.panelHeaderForest}>
                  <Text style={styles.panelHeaderTitle}>
                    {safeWinAnsi(
                      t("pdf_report.direct_measurements", {
                        _: "MEDICIONES ANTROPOMÉTRICAS ISAK",
                      })
                    )}
                  </Text>
                </View>

                <View style={styles.subGroupHeader}>
                  <Text style={styles.subGroupTitle}>
                    {safeWinAnsi(
                      t("myroot.mediciones", { _: "Mediciones" })
                    )}
                  </Text>
                </View>
                {basicRows.map((r, idx) => (
                  <LedgerRow
                    key={`basic-${idx}`}
                    label={r.label}
                    value={r.value}
                    index={idx}
                  />
                ))}

                <View style={styles.subGroupHeader}>
                  <Text style={styles.subGroupTitle}>
                    {safeWinAnsi(
                      t("myroot.pliegues", { _: "Pliegues (mm)" })
                    )}
                  </Text>
                </View>
                {skinfoldRows.map((r, idx) => (
                  <LedgerRow
                    key={`plg-${idx}`}
                    label={r.label}
                    value={r.value}
                    index={idx}
                  />
                ))}

                <View style={styles.subGroupHeader}>
                  <Text style={styles.subGroupTitle}>
                    {safeWinAnsi(
                      t("myroot.perímetros", { _: "Perímetros (cm)" })
                    )}
                  </Text>
                </View>
                {perimeterRows.map((r, idx) => (
                  <LedgerRow
                    key={`prm-${idx}`}
                    label={r.label}
                    value={r.value}
                    index={idx}
                  />
                ))}

                <View style={styles.subGroupHeader}>
                  <Text style={styles.subGroupTitle}>
                    {safeWinAnsi(
                      t("myroot.diametro", { _: "Diámetro (cm)" })
                    )}
                  </Text>
                </View>
                {diameterRows.map((r, idx) => (
                  <LedgerRow
                    key={`dm-${idx}`}
                    label={r.label}
                    value={r.value}
                    index={idx}
                  />
                ))}
              </View>
            </View>

            {/* RIGHT COLUMN: Vector Somatochart, Multi-Model Body Comp, Kerr & Targets */}
            <View style={styles.rightCol}>
              {/* 1. Vector Somatocarta + Current vs Reference Comparison */}
              <View style={styles.panel}>
                <View style={styles.panelHeaderForest}>
                  <Text style={styles.panelHeaderTitle}>
                    {safeWinAnsi(
                      t("pdf_report.somatochart_section", {
                        _: "SOMATOCARTA VECTORIAL HEATH-CARTER",
                      })
                    )}
                  </Text>
                </View>

                <View style={{ padding: 4 }}>
                  <PdfSomatocartaSvg
                    currentX={results?.resultX}
                    currentY={results?.resultY}
                    refX={hasRefCoords ? referencedSomatotype.x : null}
                    refY={hasRefCoords ? referencedSomatotype.y : null}
                    prevX={hasPrevCoords ? previousResults.resultX : null}
                    prevY={hasPrevCoords ? previousResults.resultY : null}
                    translate={t}
                  />
                </View>

                <View style={styles.compTableHead}>
                  <Text style={[styles.compColName, styles.compHeadText]}>
                    {safeWinAnsi(
                      t("myroot.somatotipo actual", { _: "Somatotipo Actual" })
                    )}
                  </Text>
                  <Text style={[styles.compColNum, styles.compHeadText]}>
                    {safeWinAnsi(
                      t("pdf_report.col_current", { _: "Actual" })
                    )}
                  </Text>
                  <Text style={[styles.compColNum, styles.compHeadText]}>
                    {safeWinAnsi(
                      t("pdf_report.col_reference", { _: "Ref." })
                    )}
                  </Text>
                  <Text style={[styles.compColNum, styles.compHeadText]}>
                    {safeWinAnsi(t("pdf_report.col_delta", { _: "Var." }))}
                  </Text>
                </View>

                <View style={styles.compTableRow}>
                  <Text style={styles.compColName}>
                    {safeWinAnsi(
                      t("resources.measurement.fields.endomorph", {
                        _: "Endomorfo",
                      })
                    )}
                  </Text>
                  <Text style={styles.compColNum}>
                    {fmt(results?.endomorph)}
                  </Text>
                  <Text style={styles.compColNum}>
                    {fmt(referencedSomatotype?.endomorph)}
                  </Text>
                  <Text style={styles.compColNum}>
                    {fmtSignedDelta(
                      results?.endomorph,
                      previousResults?.endomorph
                    )}
                  </Text>
                </View>

                <View style={[styles.compTableRow, styles.metricRowZebra]}>
                  <Text style={styles.compColName}>
                    {safeWinAnsi(
                      t("resources.measurement.fields.mesomorph", {
                        _: "Mesomorfo",
                      })
                    )}
                  </Text>
                  <Text style={styles.compColNum}>
                    {fmt(results?.mesomorph)}
                  </Text>
                  <Text style={styles.compColNum}>
                    {fmt(referencedSomatotype?.mesomorph)}
                  </Text>
                  <Text style={styles.compColNum}>
                    {fmtSignedDelta(
                      results?.mesomorph,
                      previousResults?.mesomorph
                    )}
                  </Text>
                </View>

                <View style={styles.compTableRow}>
                  <Text style={styles.compColName}>
                    {safeWinAnsi(
                      t("resources.measurement.fields.ectomorph", {
                        _: "Ectomorfo",
                      })
                    )}
                  </Text>
                  <Text style={styles.compColNum}>
                    {fmt(results?.ectomorph)}
                  </Text>
                  <Text style={styles.compColNum}>
                    {fmt(referencedSomatotype?.ectomorph)}
                  </Text>
                  <Text style={styles.compColNum}>
                    {fmtSignedDelta(
                      results?.ectomorph,
                      previousResults?.ectomorph
                    )}
                  </Text>
                </View>

                <View style={[styles.compTableRow, styles.metricRowZebra]}>
                  <Text style={styles.compColName}>
                    {safeWinAnsi(
                      `${t("resources.measurement.fields.resultX", {
                        _: "Resultado X",
                      })} / ${t("resources.measurement.fields.x", { _: "x" })}`
                    )}
                  </Text>
                  <Text style={styles.compColNum}>{fmt(results?.resultX)}</Text>
                  <Text style={styles.compColNum}>
                    {fmt(referencedSomatotype?.x)}
                  </Text>
                  <Text style={styles.compColNum}>
                    {fmtSignedDelta(results?.resultX, previousResults?.resultX)}
                  </Text>
                </View>

                <View style={styles.compTableRow}>
                  <Text style={styles.compColName}>
                    {safeWinAnsi(
                      `${t("resources.measurement.fields.resultY", {
                        _: "Resultado Y",
                      })} / ${t("resources.measurement.fields.y", { _: "y" })}`
                    )}
                  </Text>
                  <Text style={styles.compColNum}>{fmt(results?.resultY)}</Text>
                  <Text style={styles.compColNum}>
                    {fmt(referencedSomatotype?.y)}
                  </Text>
                  <Text style={styles.compColNum}>
                    {fmtSignedDelta(results?.resultY, previousResults?.resultY)}
                  </Text>
                </View>

                {(isFiniteMetric(results?.sdd) ||
                  isFiniteMetric(results?.sad)) && (
                  <View style={[styles.compTableRow, styles.metricRowZebra]}>
                    <Text style={styles.compColName}>
                      {safeWinAnsi(
                        t("pdf_report.sdd_distance", {
                          _: "Distancia Dispersión (SDD)",
                        })
                      )}
                    </Text>
                    <Text style={styles.compColNum}>{fmt(results?.sdd)}</Text>
                    <Text style={styles.compColNum}>
                      {isFiniteMetric(results?.sad)
                        ? `SAD ${fmt(results.sad)}`
                        : "—"}
                    </Text>
                    <Text style={styles.compColNum}>—</Text>
                  </View>
                )}
              </View>

              {/* 2. Anthropometric Indices & Multi-Model Fat % */}
              <View style={styles.panel}>
                <View style={styles.panelHeaderForest}>
                  <Text style={styles.panelHeaderTitle}>
                    {safeWinAnsi(
                      t("pdf_report.multimodel_fat_title", {
                        _: "ÍNDICES & MODELOS DE ADIPOSIDAD",
                      })
                    )}
                  </Text>
                </View>
                <View style={styles.twoColSubGrid}>
                  {indicesAndFatModels.map((item, idx) => (
                    <View
                      key={`fat-idx-${idx}`}
                      style={
                        Math.floor(idx / 2) % 2 === 1
                          ? [styles.halfMetricCell, styles.metricRowZebra]
                          : styles.halfMetricCell
                      }
                    >
                      <Text style={styles.halfMetricLabel}>
                        {safeWinAnsi(item.label)}
                      </Text>
                      <Text style={styles.halfMetricValue}>
                        {safeWinAnsi(item.value)}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>

              {/* 3. Body Composition, Structural Masses & Kerr 5-Way */}
              <View style={styles.panel}>
                <View style={styles.panelHeaderForest}>
                  <Text style={styles.panelHeaderTitle}>
                    {safeWinAnsi(
                      t("pdf_report.structural_masses_title", {
                        _: "COMPOSICIÓN CORPORAL & MASAS ESTRUCTURALES",
                      })
                    )}
                  </Text>
                </View>
                {bodyCompRows.map((r, idx) => (
                  <LedgerRow
                    key={`comp-${idx}`}
                    label={r.label}
                    value={r.value}
                    index={idx}
                  />
                ))}

                {kerrMasses && (
                  <>
                    <View style={styles.subGroupHeader}>
                      <Text style={styles.subGroupTitle}>
                        {safeWinAnsi(
                          t("pdf_report.kerr_title", {
                            _: "FRACCIONAMIENTO ANATÓMICO 5 MASAS (KERR 1988)",
                          })
                        )}
                      </Text>
                    </View>
                    <View style={styles.kerrStrip}>
                      {kerrMasses.map((km, idx) => (
                        <View key={`kerr-${idx}`} style={styles.kerrBox}>
                          <Text style={styles.kerrBoxLabel}>
                            {safeWinAnsi(km.label)}
                          </Text>
                          <Text style={styles.kerrBoxKg}>{km.kg} kg</Text>
                          <Text style={styles.kerrBoxPct}>{km.pct}%</Text>
                        </View>
                      ))}
                    </View>
                  </>
                )}
              </View>

              {/* 4. Clinical Targets & Expected Values */}
              <View style={styles.panel}>
                <View style={styles.panelHeaderForest}>
                  <Text style={styles.panelHeaderTitle}>
                    {safeWinAnsi(
                      t("pdf_report.targets_title", {
                        _: "METAS CLÍNICAS & VALORES ESPERADOS",
                      })
                    )}
                  </Text>
                </View>
                {targetRows.map((r, idx) => (
                  <LedgerRow
                    key={`target-${idx}`}
                    label={r.label}
                    value={r.value}
                    index={idx}
                  />
                ))}
              </View>
            </View>
          </View>

          {/* Page 1 Institutional Footer */}
          <View style={styles.footerBar}>
            <Text style={styles.footerText}>
              {safeWinAnsi(
                t("pdf_report.confidential_footer", {
                  _: "Documento Clínico Confidencial • Protocolo Internacional ISAK • Heath-Carter",
                })
              )}
            </Text>
            <Text style={styles.footerSigInline}>
              {safeWinAnsi(
                `${clinicName} • ${
                  nutritionistName !== "—"
                    ? nutritionistName
                    : t("pdf_report.signature_stamp", {
                        _: "Sello y Firma del Especialista",
                      })
                }`
              )}
            </Text>
          </View>
        </Page>

        {/* Conditional Page 2 A4: Paraclinical Biomarkers, Notes & Official Signature Block */}
        {hasParaclinicals && (
          <Page size="A4" style={styles.page}>
            <MastheadBlock />

            <View style={styles.panel}>
              <View style={styles.panelHeaderForest}>
                <Text style={styles.panelHeaderTitle}>
                  {safeWinAnsi(
                    t("pdf_report.paraclinicals_title", {
                      _: "EXÁMENES PARACLÍNICOS & MARCADORES DE LABORATORIO",
                    })
                  )}
                </Text>
              </View>
              <View style={styles.paraclinicalGrid}>
                {paraclinicalItems.map((item, idx) => (
                  <View
                    key={`para-${idx}`}
                    style={
                      Math.floor(idx / 2) % 2 === 1
                        ? [styles.halfMetricCell, styles.metricRowZebra]
                        : styles.halfMetricCell
                    }
                  >
                    <Text style={styles.halfMetricLabel}>
                      {safeWinAnsi(item.label)}
                    </Text>
                    <Text style={styles.halfMetricValue}>
                      {safeWinAnsi(item.value)}
                    </Text>
                  </View>
                ))}
              </View>
            </View>

            {kerrMasses && (
              <View style={styles.panel}>
                <View style={styles.panelHeaderForest}>
                  <Text style={styles.panelHeaderTitle}>
                    {safeWinAnsi(
                      t("pdf_report.kerr_title", {
                        _: "FRACCIONAMIENTO ANATÓMICO 5 MASAS (KERR 1988)",
                      })
                    )}
                  </Text>
                </View>
                {kerrMasses.map((km, idx) => (
                  <LedgerRow
                    key={`kerr-p2-${idx}`}
                    label={km.label}
                    value={`${km.kg} kg (${km.pct}%)`}
                    index={idx}
                  />
                ))}
              </View>
            )}

            {record?.paraclinicals_notes && (
              <View style={styles.notesBox}>
                <Text style={styles.notesTitle}>
                  {safeWinAnsi(
                    t("pdf_report.paraclinicals_notes", {
                      _: "Observaciones Bioquímicas & Clínicas",
                    })
                  )}
                </Text>
                <Text style={styles.notesBody}>
                  {safeWinAnsi(record.paraclinicals_notes)}
                </Text>
              </View>
            )}

            {record?.notes && (
              <View style={styles.notesBox}>
                <Text style={styles.notesTitle}>
                  {safeWinAnsi(
                    t("pdf_report.evaluation_notes", {
                      _: "Observaciones Antropométricas",
                    })
                  )}
                </Text>
                <Text style={styles.notesBody}>
                  {safeWinAnsi(record.notes)}
                </Text>
              </View>
            )}

            {/* Official Specialist Signature & Stamp Block */}
            <View style={styles.signatureSection}>
              <View style={styles.signatureBlock}>
                <Text style={styles.signatureTitle}>
                  {safeWinAnsi(
                    nutritionistName !== "—" ? nutritionistName : clinicName
                  )}
                </Text>
                {specialistCredentials ? (
                  <Text style={styles.signatureMeta}>
                    {safeWinAnsi(specialistCredentials)}
                  </Text>
                ) : null}
                <Text style={styles.signatureMeta}>
                  {safeWinAnsi(clinicName)}
                </Text>
                <Text style={styles.signatureCaption}>
                  {safeWinAnsi(
                    t("pdf_report.signature_stamp", {
                      _: "Sello y Firma del Especialista",
                    })
                  )}
                </Text>
              </View>
            </View>

            <View style={styles.footerBar}>
              <Text style={styles.footerText}>
                {safeWinAnsi(
                  t("pdf_report.confidential_footer", {
                    _: "Documento Clínico Confidencial • Protocolo Internacional ISAK • Heath-Carter",
                  })
                )}
              </Text>
              <Text style={styles.footerText}>
                {safeWinAnsi(
                  `${t("pdf_report.page_label", { _: "Página" })} 2 / 2`
                )}
              </Text>
            </View>
          </Page>
        )}
      </Document>
    );
  }
);

export default ExportablePDF;
