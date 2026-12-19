const PHANTOM_HEIGHT_CM = 170.18;

const n = (val) => {
  if (val === null || val === undefined || val === '') return 0;
  const num = Number(val);
  return Number.isFinite(num) ? num : 0;
};

const hasPositiveSkinfold = (val) => {
  if (val === null || val === undefined || val === '') return false;
  const num = Number(val);
  return Number.isFinite(num) && num > 0;
};

const hasPositiveMeasure = hasPositiveSkinfold;

const parseValidRange = (val, min, max) => {
  if (val === null || val === undefined || val === '') return null;
  const num = Number(val);
  if (!Number.isFinite(num) || num < min || num > max) return null;
  return num;
};

function parseCalendarDate(raw) {
  if (!raw) return null;
  if (raw instanceof Date && !Number.isNaN(raw.getTime())) {
    const year = raw.getUTCFullYear();
    const month = raw.getUTCMonth() + 1;
    const day = raw.getUTCDate();
    return {
      year,
      month,
      day,
      utcMs: Date.UTC(year, month - 1, day),
    };
  }
  if (typeof raw !== 'string') return null;
  const match = raw.trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const utc = new Date(Date.UTC(year, month - 1, day));
  if (
    utc.getUTCFullYear() !== year ||
    utc.getUTCMonth() !== month - 1 ||
    utc.getUTCDate() !== day
  ) {
    return null;
  }
  return {
    year,
    month,
    day,
    utcMs: utc.getTime(),
  };
}

export function resolveEvaluationAge(measurement, options = {}) {
  const directAge = parseValidRange(options?.age, 1, 125);
  if (directAge !== null) {
    return {
      ageYears: directAge,
      ageUsed: directAge,
      hasExactAge: true,
    };
  }

  const rawBirthday =
    options?.birthday ??
    measurement?.user?.birthday ??
    measurement?.birthday ??
    null;

  const birth = parseCalendarDate(rawBirthday);
  if (!birth) {
    return {
      ageYears: null,
      ageUsed: 25,
      hasExactAge: false,
    };
  }

  const rawEvalDate =
    options?.evaluationDate ?? measurement?.evaluation_date ?? null;
  let evalDate = parseCalendarDate(rawEvalDate);
  if (!evalDate) {
    const now = new Date();
    evalDate = {
      year: now.getFullYear(),
      month: now.getMonth() + 1,
      day: now.getDate(),
      utcMs: Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()),
    };
  }

  if (evalDate.utcMs < birth.utcMs || evalDate.year - birth.year > 125) {
    return {
      ageYears: null,
      ageUsed: 25,
      hasExactAge: false,
    };
  }

  const hadBirthday =
    evalDate.month > birth.month ||
    (evalDate.month === birth.month && evalDate.day >= birth.day);
  const completedYears = evalDate.year - birth.year - (hadBirthday ? 0 : 1);
  const lastAnnivYear = birth.year + completedYears;
  const lastAnnivMs = Date.UTC(lastAnnivYear, birth.month - 1, birth.day);
  const nextAnnivMs = Date.UTC(lastAnnivYear + 1, birth.month - 1, birth.day);
  const yearSpanMs = nextAnnivMs - lastAnnivMs;
  const fraction =
    yearSpanMs > 0
      ? Math.max(0, Math.min(1, (evalDate.utcMs - lastAnnivMs) / yearSpanMs))
      : 0;

  const ageDecimal = completedYears + fraction;
  return {
    ageYears: ageDecimal,
    ageUsed: ageDecimal,
    hasExactAge: true,
  };
}

export function isMaleGender(gender) {
  if (gender === false || gender === 0) return false;
  if (gender === true || gender === 1) return true;
  if (typeof gender === 'string') {
    const normalized = gender.trim().toLowerCase();
    if (
      normalized === 'f' ||
      normalized === 'femenino' ||
      normalized === 'female' ||
      normalized === 'false' ||
      normalized === '0' ||
      normalized === 'mujer'
    ) {
      return false;
    }
    if (
      normalized === 'm' ||
      normalized === 'masculino' ||
      normalized === 'male' ||
      normalized === 'true' ||
      normalized === '1' ||
      normalized === 'hombre'
    ) {
      return true;
    }
  }
  return true;
}

function siriFromDensity(density) {
  if (!Number.isFinite(density)) return null;
  const safeDensity = Math.min(1.105, Math.max(0.92, density));
  const rawPct = 495 / safeDensity - 450;
  return Math.min(75, Math.max(2, rawPct));
}

function yhaszFatPercentage(measurement, gender) {
  if (!measurement) return null;
  const plg_subscapular = measurement.plg_subscapular ?? measurement.subscapular;
  const plg_triceps = measurement.plg_triceps ?? measurement.triceps;
  const plg_supraspinal = measurement.plg_supraspinal ?? measurement.supraspinale;
  const plg_abdominal = measurement.plg_abdominal ?? measurement.abdominal;
  const plg_thigh = measurement.plg_thigh ?? measurement.front_thigh;
  const plg_calf = measurement.plg_calf ?? measurement.medial_calf;

  if (
    !hasPositiveSkinfold(plg_subscapular) ||
    !hasPositiveSkinfold(plg_triceps) ||
    !hasPositiveSkinfold(plg_supraspinal) ||
    !hasPositiveSkinfold(plg_abdominal) ||
    !hasPositiveSkinfold(plg_thigh) ||
    !hasPositiveSkinfold(plg_calf)
  ) {
    return null;
  }

  const sumOfMeasurements =
    n(plg_subscapular) +
    n(plg_triceps) +
    n(plg_supraspinal) +
    n(plg_abdominal) +
    n(plg_thigh) +
    n(plg_calf);

  const isMale = isMaleGender(gender);
  return isMale
    ? 0.1051 * sumOfMeasurements + 2.585
    : 0.1548 * sumOfMeasurements + 3.58;
}

function faulknerFatPercentage(measurement, gender) {
  if (!measurement) return null;
  const plg_subscapular = measurement.plg_subscapular ?? measurement.subscapular;
  const plg_triceps = measurement.plg_triceps ?? measurement.triceps;
  const plg_suprailiac = measurement.plg_suprailiac ?? measurement.iliac_crest;
  const plg_abdominal = measurement.plg_abdominal ?? measurement.abdominal;

  if (
    ![plg_subscapular, plg_triceps, plg_suprailiac, plg_abdominal].some(
      hasPositiveSkinfold
    )
  ) {
    return null;
  }

  const sumOfMeasurements =
    n(plg_subscapular) + n(plg_triceps) + n(plg_suprailiac) + n(plg_abdominal);

  const isMale = isMaleGender(gender);
  return isMale
    ? 0.153 * sumOfMeasurements + 5.783
    : 0.213 * sumOfMeasurements + 7.9;
}

function parizcovaFatPercentage(measurement) {
  if (!measurement) return null;
  const plg_subscapular = measurement.plg_subscapular ?? measurement.subscapular;
  const plg_triceps = measurement.plg_triceps ?? measurement.triceps;
  const plg_suprailiac = measurement.plg_suprailiac ?? measurement.iliac_crest;
  const plg_bicep = measurement.plg_bicep ?? measurement.biceps;

  if (
    ![plg_subscapular, plg_triceps, plg_suprailiac, plg_bicep].some(
      hasPositiveSkinfold
    )
  ) {
    return null;
  }

  return (
    2.745 +
    0.0008 * n(plg_triceps) +
    0.002 * n(plg_subscapular) +
    0.637 * n(plg_suprailiac) +
    0.809 * n(plg_bicep)
  );
}

function jacksonPollock3FatPct(measurement, isMale, ageYears) {
  if (!measurement) return null;
  const age = Number.isFinite(ageYears) ? ageYears : 25;

  if (isMale) {
    const chest = measurement.plg_chest ?? measurement.chest;
    const abdominal = measurement.plg_abdominal ?? measurement.abdominal;
    const thigh = measurement.plg_thigh ?? measurement.front_thigh;
    if (
      !hasPositiveSkinfold(chest) ||
      !hasPositiveSkinfold(abdominal) ||
      !hasPositiveSkinfold(thigh)
    ) {
      return null;
    }
    const rawS3 = n(chest) + n(abdominal) + n(thigh);
    // Clamp at quadratic parabola vertex b/(2c) ≈ 258.34 mm so extreme skinfolds stay monotonic
    const s3 = Math.min(rawS3, 0.0008267 / (2 * 0.0000016));
    const density =
      1.10938 - 0.0008267 * s3 + 0.0000016 * s3 * s3 - 0.0002574 * age;
    return siriFromDensity(density);
  }

  const triceps = measurement.plg_triceps ?? measurement.triceps;
  const suprailiac = measurement.plg_suprailiac ?? measurement.iliac_crest;
  const thigh = measurement.plg_thigh ?? measurement.front_thigh;
  if (
    !hasPositiveSkinfold(triceps) ||
    !hasPositiveSkinfold(suprailiac) ||
    !hasPositiveSkinfold(thigh)
  ) {
    return null;
  }
  const rawS3 = n(triceps) + n(suprailiac) + n(thigh);
  const s3 = Math.min(rawS3, 0.0009929 / (2 * 0.0000023));
  const density =
    1.0994921 - 0.0009929 * s3 + 0.0000023 * s3 * s3 - 0.0001392 * age;
  return siriFromDensity(density);
}

function jacksonPollock7FatPct(measurement, isMale, ageYears) {
  if (!measurement) return null;
  const age = Number.isFinite(ageYears) ? ageYears : 25;

  const chest = measurement.plg_chest ?? measurement.chest;
  const armpit =
    measurement.plg_armpit ?? measurement.midaxillary ?? measurement.axilla;
  const triceps = measurement.plg_triceps ?? measurement.triceps;
  const subscapular = measurement.plg_subscapular ?? measurement.subscapular;
  const abdominal = measurement.plg_abdominal ?? measurement.abdominal;
  const suprailiac = measurement.plg_suprailiac ?? measurement.iliac_crest;
  const thigh = measurement.plg_thigh ?? measurement.front_thigh;

  if (
    !hasPositiveSkinfold(chest) ||
    !hasPositiveSkinfold(armpit) ||
    !hasPositiveSkinfold(triceps) ||
    !hasPositiveSkinfold(subscapular) ||
    !hasPositiveSkinfold(abdominal) ||
    !hasPositiveSkinfold(suprailiac) ||
    !hasPositiveSkinfold(thigh)
  ) {
    return null;
  }

  const rawS7 =
    n(chest) +
    n(armpit) +
    n(triceps) +
    n(subscapular) +
    n(abdominal) +
    n(suprailiac) +
    n(thigh);

  if (isMale) {
    const s7 = Math.min(rawS7, 0.00043499 / (2 * 0.00000055));
    const density =
      1.112 - 0.00043499 * s7 + 0.00000055 * s7 * s7 - 0.00028826 * age;
    return siriFromDensity(density);
  }

  const s7 = Math.min(rawS7, 0.00046971 / (2 * 0.00000056));
  const density =
    1.097 - 0.00046971 * s7 + 0.00000056 * s7 * s7 - 0.00012828 * age;
  return siriFromDensity(density);
}

function getDurninWomersleyCoefficients(isMale, ageYears) {
  const age = Number.isFinite(ageYears) ? ageYears : 25;
  if (isMale) {
    if (age < 17) return { c: 1.1533, m: 0.0643 };
    if (age < 20) return { c: 1.162, m: 0.063 };
    if (age < 30) return { c: 1.1631, m: 0.0632 };
    if (age < 40) return { c: 1.1422, m: 0.0544 };
    if (age < 50) return { c: 1.162, m: 0.07 };
    return { c: 1.1715, m: 0.0779 };
  }
  if (age < 17) return { c: 1.1369, m: 0.0598 };
  if (age < 20) return { c: 1.1549, m: 0.0678 };
  if (age < 30) return { c: 1.1599, m: 0.0717 };
  if (age < 40) return { c: 1.1423, m: 0.0632 };
  if (age < 50) return { c: 1.1333, m: 0.0612 };
  return { c: 1.1339, m: 0.0645 };
}

function durninWomersleyFatPct(measurement, isMale, ageYears) {
  if (!measurement) return null;
  const bicep = measurement.plg_bicep ?? measurement.biceps;
  const triceps = measurement.plg_triceps ?? measurement.triceps;
  const subscapular = measurement.plg_subscapular ?? measurement.subscapular;
  const suprailiac = measurement.plg_suprailiac ?? measurement.iliac_crest;

  if (
    !hasPositiveSkinfold(bicep) ||
    !hasPositiveSkinfold(triceps) ||
    !hasPositiveSkinfold(subscapular) ||
    !hasPositiveSkinfold(suprailiac)
  ) {
    return null;
  }

  const s4 = n(bicep) + n(triceps) + n(subscapular) + n(suprailiac);
  if (s4 <= 0) return null;

  const { c, m } = getDurninWomersleyCoefficients(isMale, ageYears);
  const density = c - m * Math.log10(s4);
  return siriFromDensity(density);
}

function sumaPlieguesEndo(measurement) {
  if (!measurement) return null;
  const plg_subscapular = measurement.plg_subscapular ?? measurement.subscapular;
  const plg_triceps = measurement.plg_triceps ?? measurement.triceps;
  const plg_supraspinal = measurement.plg_supraspinal ?? measurement.supraspinale;

  if (
    !hasPositiveSkinfold(plg_subscapular) ||
    !hasPositiveSkinfold(plg_triceps) ||
    !hasPositiveSkinfold(plg_supraspinal)
  ) {
    return null;
  }

  return n(plg_subscapular) + n(plg_triceps) + n(plg_supraspinal);
}

function endoFactor(measurement, height) {
  const h = n(height);
  if (h <= 0) return null;
  const sumEndo = sumaPlieguesEndo(measurement);
  if (sumEndo === null) return null;
  return sumEndo * (PHANTOM_HEIGHT_CM / h);
}

function ponderalIndex(height, weight) {
  const h = n(height);
  const w = n(weight);
  if (h <= 0 || w <= 0) return null;
  return h / Math.cbrt(w);
}

function endomorph(measurement, height) {
  const factor = endoFactor(measurement, height);
  if (factor === null || factor <= 0) return null;
  const rawEndo =
    -0.7182 +
    0.1451 * factor -
    0.00068 * Math.pow(factor, 2) +
    0.0000014 * Math.pow(factor, 3);
  return Math.max(0.1, rawEndo);
}

function mesomorph(measurement, height) {
  if (!measurement) return null;
  const h = n(height);
  if (h <= 0) return null;
  const rawElbow = measurement.dm_elbow ?? measurement.humerus;
  const rawKnee = measurement.dm_knee ?? measurement.femur;
  const rawPlgTriceps = measurement.plg_triceps ?? measurement.triceps;
  const rawPlgCalf = measurement.plg_calf ?? measurement.medial_calf;
  const rawPrmCalf = measurement.prm_calf ?? measurement.calf;
  const rawPrmArmContracted =
    measurement.prm_arm_contracted ?? measurement.arm_flexed;

  if (
    !hasPositiveMeasure(rawElbow) ||
    !hasPositiveMeasure(rawKnee) ||
    !hasPositiveMeasure(rawPrmArmContracted) ||
    !hasPositiveMeasure(rawPrmCalf) ||
    !hasPositiveSkinfold(rawPlgTriceps) ||
    !hasPositiveSkinfold(rawPlgCalf)
  ) {
    return null;
  }

  const dm_elbow = n(rawElbow);
  const dm_knee = n(rawKnee);
  const plg_triceps = n(rawPlgTriceps);
  const plg_calf = n(rawPlgCalf);
  const prm_calf = n(rawPrmCalf);
  const prm_arm_contracted = n(rawPrmArmContracted);

  const rawMeso =
    0.858 * dm_elbow +
    0.601 * dm_knee +
    0.188 * (prm_arm_contracted - plg_triceps / 10) +
    0.161 * (prm_calf - plg_calf / 10) -
    h * 0.131 +
    4.5;
  return Math.max(0.1, rawMeso);
}

function ectomorph(pIndexVal) {
  if (pIndexVal === null || pIndexVal === undefined) return null;
  const hwr = n(pIndexVal);
  if (hwr <= 0) return null;
  if (hwr >= 40.75) {
    return Math.max(0.1, 0.732 * hwr - 28.58);
  }
  if (hwr > 38.25) {
    return Math.max(0.1, 0.463 * hwr - 17.63);
  }
  return 0.1;
}

function resultX(ecto, endo) {
  if (ecto === null || endo === null) return null;
  return ecto - endo;
}

function resultY(ecto, endo, meso) {
  if (ecto === null || endo === null || meso === null) return null;
  return 2 * meso - (ecto + endo);
}

function computeReferenceDistances(endo, meso, ecto, resX, resY, ref) {
  if (!ref || typeof ref !== 'object') {
    return { sdd: null, sad: null, isSignificantSdd: null };
  }

  const rawRefEndo = ref.endomorph;
  const rawRefMeso = ref.mesomorph;
  const rawRefEcto = ref.ectomorph ?? ref.ectomortph;

  const hasComponents =
    rawRefEndo !== null &&
    rawRefEndo !== undefined &&
    rawRefEndo !== '' &&
    rawRefMeso !== null &&
    rawRefMeso !== undefined &&
    rawRefMeso !== '' &&
    rawRefEcto !== null &&
    rawRefEcto !== undefined &&
    rawRefEcto !== '' &&
    Number.isFinite(Number(rawRefEndo)) &&
    Number.isFinite(Number(rawRefMeso)) &&
    Number.isFinite(Number(rawRefEcto));

  const hasXY =
    ref.x !== null &&
    ref.x !== undefined &&
    ref.x !== '' &&
    ref.y !== null &&
    ref.y !== undefined &&
    ref.y !== '' &&
    Number.isFinite(Number(ref.x)) &&
    Number.isFinite(Number(ref.y));

  if (!hasXY && !hasComponents) {
    return { sdd: null, sad: null, isSignificantSdd: null };
  }

  let sad = null;
  let refX = hasXY ? Number(ref.x) : null;
  let refY = hasXY ? Number(ref.y) : null;

  if (hasComponents) {
    const rEndo = Number(rawRefEndo);
    const rMeso = Number(rawRefMeso);
    const rEcto = Number(rawRefEcto);
    if (endo !== null && meso !== null && ecto !== null) {
      sad = Math.sqrt(
        Math.pow(endo - rEndo, 2) +
          Math.pow(meso - rMeso, 2) +
          Math.pow(ecto - rEcto, 2)
      );
    }
    if (!hasXY) {
      refX = rEcto - rEndo;
      refY = 2 * rMeso - (rEcto + rEndo);
    }
  }

  const sdd =
    refX !== null && refY !== null && resX !== null && resY !== null
      ? Math.sqrt(3 * Math.pow(resX - refX, 2) + Math.pow(resY - refY, 2))
      : null;

  return {
    sdd,
    sad,
    isSignificantSdd: sdd !== null ? sdd >= 2.0 : null,
  };
}

function imc(weight, height) {
  const w = n(weight);
  const h = n(height);
  if (w <= 0 || h <= 0) return null;
  return w / (((h / 100) * h) / 100);
}

function activeMass(measurement, weight) {
  const w = n(weight);
  if (w <= 0) return null;
  const parizkova = parizcovaFatPercentage(measurement);
  if (parizkova == null) return null;
  return w - (parizkova * w) / 100;
}

function iaks(measurement, height, weight) {
  const h = n(height);
  const w = n(weight);
  if (h <= 0 || w <= 0) return null;
  const am = activeMass(measurement, w);
  if (am == null) return null;
  return (am * 100000) / (h * h * h);
}

function complexion(measurement, height) {
  const h = n(height);
  const rawWrist = measurement?.prm_wrist ?? measurement?.wrist;
  if (h > 0 && hasPositiveMeasure(rawWrist)) {
    return h / n(rawWrist);
  }
  return null;
}

function raizPT(weight, height) {
  const w = n(weight);
  const h = n(height);
  if (w <= 0 || h <= 0) return null;
  return Math.sqrt(w / (h / 100));
}

function conicIndex(measurement, weight, height) {
  const rawWaist = measurement?.prm_waist ?? measurement?.waist;
  const rPT = raizPT(weight, height);
  if (rPT === null || rPT <= 0 || !hasPositiveMeasure(rawWaist)) return null;
  return n(rawWaist) / 100 / (0.109 * rPT);
}

function sumOfPlgs(measurement) {
  if (!measurement) return null;
  const plg_subscapular = measurement.plg_subscapular ?? measurement.subscapular;
  const plg_triceps = measurement.plg_triceps ?? measurement.triceps;
  const plg_supraspinal = measurement.plg_supraspinal ?? measurement.supraspinale;
  const plg_abdominal = measurement.plg_abdominal ?? measurement.abdominal;
  const plg_thigh = measurement.plg_thigh ?? measurement.front_thigh;
  const plg_calf = measurement.plg_calf ?? measurement.medial_calf;

  if (
    !hasPositiveSkinfold(plg_subscapular) ||
    !hasPositiveSkinfold(plg_triceps) ||
    !hasPositiveSkinfold(plg_supraspinal) ||
    !hasPositiveSkinfold(plg_abdominal) ||
    !hasPositiveSkinfold(plg_thigh) ||
    !hasPositiveSkinfold(plg_calf)
  ) {
    return null;
  }

  return (
    n(plg_subscapular) +
    n(plg_triceps) +
    n(plg_supraspinal) +
    n(plg_abdominal) +
    n(plg_thigh) +
    n(plg_calf)
  );
}

function sumOf8Plgs(measurement) {
  if (!measurement) return null;
  const folds = [
    measurement.plg_triceps ?? measurement.triceps,
    measurement.plg_subscapular ?? measurement.subscapular,
    measurement.plg_bicep ?? measurement.biceps,
    measurement.plg_suprailiac ?? measurement.iliac_crest,
    measurement.plg_supraspinal ?? measurement.supraspinale,
    measurement.plg_abdominal ?? measurement.abdominal,
    measurement.plg_thigh ?? measurement.front_thigh,
    measurement.plg_calf ?? measurement.medial_calf,
  ];
  if (!folds.some(hasPositiveSkinfold)) {
    return null;
  }
  const rawSum = folds.reduce((acc, v) => acc + n(v), 0);
  return Math.round(rawSum * 1e6) / 1e6;
}

function fatWeight(measurement, weight, gender) {
  const w = n(weight);
  if (w <= 0) return null;
  const fatPercentage = yhaszFatPercentage(measurement, gender);
  if (fatPercentage == null) return null;
  return (fatPercentage * w) / 100;
}

function freeFatWeight(measurement, weight, gender) {
  const w = n(weight);
  if (w <= 0) return null;
  const fw = fatWeight(measurement, w, gender);
  if (fw == null) return null;
  return w - fw;
}

function residualWeight(weight, gender) {
  const w = n(weight);
  if (w <= 0) return null;
  return isMaleGender(gender) ? w * 0.241 : w * 0.209;
}

function computeRochaBoneMass(measurement, height, weight) {
  if (!measurement) {
    return { rochaBoneMassKg: null, rochaBoneMassPct: null };
  }
  const h = n(height);
  const w = n(weight);
  const rawKnee = measurement.dm_knee ?? measurement.femur;
  const rawWrist = measurement.dm_wrist ?? measurement.bistyloid;

  if (
    h <= 0 ||
    !hasPositiveMeasure(rawKnee) ||
    !hasPositiveMeasure(rawWrist)
  ) {
    return { rochaBoneMassKg: null, rochaBoneMassPct: null };
  }

  const hMeters = h / 100;
  const wristMeters = n(rawWrist) / 100;
  const kneeMeters = n(rawKnee) / 100;
  const product = hMeters * hMeters * wristMeters * kneeMeters * 400;
  if (product <= 0) {
    return { rochaBoneMassKg: null, rochaBoneMassPct: null };
  }

  const boneKg = 3.02 * Math.pow(product, 0.712);
  const bonePct = w > 0 ? (boneKg / w) * 100 : null;
  return {
    rochaBoneMassKg: boneKg,
    rochaBoneMassPct: bonePct,
  };
}

function computeLeeMuscleMass(measurement, height, weight, isMale, ageYears) {
  if (!measurement) {
    return { leeMuscleMassKg: null, leeMuscleMassPct: null };
  }
  const h = n(height);
  const w = n(weight);
  if (h <= 0) {
    return { leeMuscleMassKg: null, leeMuscleMassPct: null };
  }

  const rawArm = measurement.prm_arm ?? measurement.arm;
  const rawThigh = measurement.prm_thigh ?? measurement.thigh;
  const rawCalf = measurement.prm_calf ?? measurement.calf;
  const rawPlgTriceps = measurement.plg_triceps ?? measurement.triceps;
  const rawPlgThigh = measurement.plg_thigh ?? measurement.front_thigh;
  const rawPlgCalf = measurement.plg_calf ?? measurement.medial_calf;

  if (
    !hasPositiveMeasure(rawArm) ||
    !hasPositiveMeasure(rawThigh) ||
    !hasPositiveMeasure(rawCalf) ||
    !hasPositiveSkinfold(rawPlgTriceps) ||
    !hasPositiveSkinfold(rawPlgThigh) ||
    !hasPositiveSkinfold(rawPlgCalf)
  ) {
    return { leeMuscleMassKg: null, leeMuscleMassPct: null };
  }

  const cag = n(rawArm) - Math.PI * (n(rawPlgTriceps) / 10);
  const ctg = n(rawThigh) - Math.PI * (n(rawPlgThigh) / 10);
  const ccg = n(rawCalf) - Math.PI * (n(rawPlgCalf) / 10);

  if (cag <= 0 || ctg <= 0 || ccg <= 0) {
    return { leeMuscleMassKg: null, leeMuscleMassPct: null };
  }

  const hMeters = h / 100;
  const sex = isMale ? 1 : 0;
  const age = Number.isFinite(ageYears) ? ageYears : 25;

  const rawSmm =
    hMeters * (0.00744 * cag * cag + 0.00088 * ctg * ctg + 0.00441 * ccg * ccg) +
    2.4 * sex -
    0.048 * age +
    7.8;

  const muscleKg = Math.max(0.5, rawSmm);
  const musclePct = w > 0 ? (muscleKg / w) * 100 : null;
  return {
    leeMuscleMassKg: muscleKg,
    leeMuscleMassPct: musclePct,
  };
}

/**
 * Deborah A. Kerr (1988) 5-Way Anatomical Fractionation (Phantom 170.18 cm model).
 * Requires complete ISAK Level 2 measurements + corresponding Level 1 skinfolds, girths, and breadths.
 * Adjusts predicted masses proportionally to real body weight so the 5 anatomical components sum to 100%.
 */
function computeKerr5Way(measurement, height, weight, isMale, ageYears) {
  if (!measurement) return null;
  const h = n(height);
  const w = n(weight);
  if (h <= 0 || w <= 0) return null;

  // 5 Mandatory ISAK Level 2 inputs
  const rawHead = measurement.prm_head ?? measurement.head;
  const rawForearm = measurement.prm_forearm ?? measurement.forearm;
  const rawBiacromial = measurement.dm_biacromial ?? measurement.biacromial;
  const rawBiiliocristal =
    measurement.dm_biiliocristal ?? measurement.biiliocristal;
  const rawHeightSitting =
    measurement.height_sitting ?? measurement.sitting_height;

  if (
    !hasPositiveMeasure(rawHead) ||
    !hasPositiveMeasure(rawForearm) ||
    !hasPositiveMeasure(rawBiacromial) ||
    !hasPositiveMeasure(rawBiiliocristal) ||
    !hasPositiveMeasure(rawHeightSitting)
  ) {
    return null;
  }

  // Required Level 1 skinfolds, girths, and bone breadths for Kerr (1988)
  const rawPlgTriceps = measurement.plg_triceps ?? measurement.triceps;
  const rawPlgSubscapular =
    measurement.plg_subscapular ?? measurement.subscapular;
  const rawPlgSupraspinal =
    measurement.plg_supraspinal ?? measurement.supraspinale;
  const rawPlgAbdominal = measurement.plg_abdominal ?? measurement.abdominal;
  const rawPlgThigh = measurement.plg_thigh ?? measurement.front_thigh;
  const rawPlgCalf = measurement.plg_calf ?? measurement.medial_calf;

  const rawPrmArm = measurement.prm_arm ?? measurement.arm;
  const rawPrmChest = measurement.prm_chest ?? measurement.chest;
  const rawPrmWaist = measurement.prm_waist ?? measurement.waist;
  const rawPrmThigh = measurement.prm_thigh ?? measurement.thigh;
  const rawPrmCalf = measurement.prm_calf ?? measurement.calf;

  const rawDmElbow = measurement.dm_elbow ?? measurement.humerus;
  const rawDmKnee = measurement.dm_knee ?? measurement.femur;

  if (
    !hasPositiveSkinfold(rawPlgTriceps) ||
    !hasPositiveSkinfold(rawPlgSubscapular) ||
    !hasPositiveSkinfold(rawPlgSupraspinal) ||
    !hasPositiveSkinfold(rawPlgAbdominal) ||
    !hasPositiveSkinfold(rawPlgThigh) ||
    !hasPositiveSkinfold(rawPlgCalf) ||
    !hasPositiveMeasure(rawPrmArm) ||
    !hasPositiveMeasure(rawPrmChest) ||
    !hasPositiveMeasure(rawPrmWaist) ||
    !hasPositiveMeasure(rawPrmThigh) ||
    !hasPositiveMeasure(rawPrmCalf) ||
    !hasPositiveMeasure(rawDmElbow) ||
    !hasPositiveMeasure(rawDmKnee)
  ) {
    return null;
  }

  const armCorr = n(rawPrmArm) - Math.PI * (n(rawPlgTriceps) / 10);
  const chestCorr = n(rawPrmChest) - Math.PI * (n(rawPlgSubscapular) / 10);
  const waistCorr = n(rawPrmWaist) - Math.PI * (n(rawPlgAbdominal) / 10);
  const thighCorr = n(rawPrmThigh) - Math.PI * (n(rawPlgThigh) / 10);
  const calfCorr = n(rawPrmCalf) - Math.PI * (n(rawPlgCalf) / 10);

  if (
    armCorr <= 0 ||
    chestCorr <= 0 ||
    waistCorr <= 0 ||
    thighCorr <= 0 ||
    calfCorr <= 0
  ) {
    return null;
  }

  const phantomScale = PHANTOM_HEIGHT_CM / h;
  const phantomVolDivisor = Math.pow(phantomScale, 3);
  const age = Number.isFinite(ageYears) ? ageYears : 25;

  // 1. Skin Mass (Surface area Dubois/Kerr constant * thickness * 1.05 density)
  const saConstant = isMale
    ? age < 12
      ? 70.691
      : 68.308
    : age < 12
      ? 73.003
      : 73.074;
  const skinThicknessCm = isMale ? 0.207 : 0.196;
  const bodySurfaceAreaM2 =
    (saConstant * Math.pow(w, 0.425) * Math.pow(h, 0.725)) / 10000;
  const rawSkinKg = Math.max(
    0.3,
    bodySurfaceAreaM2 * skinThicknessCm * 1.05 * 10
  );

  // 2. Adipose Tissue Mass (Sum of 6 ISAK skinfolds, P = 115.41, s = 34.79; Pm = 25.60, sm = 5.85)
  const sum6Skinfolds =
    n(rawPlgTriceps) +
    n(rawPlgSubscapular) +
    n(rawPlgSupraspinal) +
    n(rawPlgAbdominal) +
    n(rawPlgThigh) +
    n(rawPlgCalf);
  const zAdipose = (sum6Skinfolds * phantomScale - 115.41) / 34.79;
  const rawAdiposeKg = Math.max(
    0.5,
    (zAdipose * 5.85 + 25.6) / phantomVolDivisor
  );

  // 3. Muscle Mass (Sum of 5 muscle girths, P = 207.21, s = 13.74; Pm = 24.50, sm = 5.40)
  const sumMuscleGirths =
    armCorr + n(rawForearm) + chestCorr + thighCorr + calfCorr;
  const zMuscle = (sumMuscleGirths * phantomScale - 207.21) / 13.74;
  const rawMuscleKg = Math.max(0.5, (zMuscle * 5.4 + 24.5) / phantomVolDivisor);

  // 4. Bone Mass (Head Bone [P=56.00, s=1.44; Pm=1.20, sm=0.18] + Body Bone [P=98.88, s=5.33; Pm=6.70, sm=1.34])
  const zHead = (n(rawHead) - 56.0) / 1.44;
  const headBoneKg = Math.max(0.25, zHead * 0.18 + 1.2);
  const sumBodyBreadths =
    n(rawBiacromial) +
    n(rawBiiliocristal) +
    2 * n(rawDmElbow) +
    2 * n(rawDmKnee);
  const zBodyBone = (sumBodyBreadths * phantomScale - 98.88) / 5.33;
  const bodyBoneKg = Math.max(
    0.5,
    (zBodyBone * 1.34 + 6.7) / phantomVolDivisor
  );
  const rawBoneKg = headBoneKg + bodyBoneKg;

  // 5. Residual Mass (Composite Trunk Z-score from sitting height, corrected waist, corrected chest, biiliocristal; Pm = 6.10, sm = 1.24)
  const zSit = (n(rawHeightSitting) * phantomScale - 89.92) / 4.5;
  const zWaistCorr = (waistCorr * phantomScale - 63.92) / 4.45;
  const zChestCorr = (chestCorr * phantomScale - 82.46) / 4.86;
  const zBiilio = (n(rawBiiliocristal) * phantomScale - 28.84) / 1.75;
  const zResidual = (zSit + zWaistCorr + zChestCorr + zBiilio) / 4;
  const rawResidualKg = Math.max(
    0.4,
    (zResidual * 1.24 + 6.1) / phantomVolDivisor
  );

  const structuredWeightKg =
    rawSkinKg + rawAdiposeKg + rawMuscleKg + rawBoneKg + rawResidualKg;
  if (!Number.isFinite(structuredWeightKg) || structuredWeightKg <= 0) {
    return null;
  }

  // Proportional adjustment to actual body weight so all 5 masses sum strictly to 100% of body mass
  const factor = w / structuredWeightKg;
  const skinKg = rawSkinKg * factor;
  const adiposeKg = rawAdiposeKg * factor;
  const muscleKg = rawMuscleKg * factor;
  const boneKg = rawBoneKg * factor;
  const residualKg = rawResidualKg * factor;

  return {
    skinKg,
    skinPct: (skinKg / w) * 100,
    adiposeKg,
    adiposePct: (adiposeKg / w) * 100,
    muscleKg,
    musclePct: (muscleKg / w) * 100,
    boneKg,
    bonePct: (boneKg / w) * 100,
    residualKg,
    residualPct: (residualKg / w) * 100,
    structuredWeightKg,
    totalKg: w,
    imo: boneKg > 0 ? muscleKg / boneKg : null,
  };
}

function resolveClinicalTargets(measurement, height, isMale, options = {}) {
  const customFatPct =
    parseValidRange(measurement?.target_fat_pct, 3, 45) ??
    parseValidRange(options?.userTargets?.default_target_fat_pct, 3, 45);
  const targetFatPercentage = customFatPct ?? (isMale ? 7.5 : 15.0);

  const customImc =
    parseValidRange(measurement?.target_imc, 15, 40) ??
    parseValidRange(options?.userTargets?.default_target_imc, 15, 40);
  const resolvedDesiredIMC = customImc ?? (isMale ? 23 : 20);

  const customWeight =
    parseValidRange(measurement?.target_weight, 20, 250) ??
    parseValidRange(options?.userTargets?.default_target_weight, 20, 250);

  const h = n(height);
  const resolvedDesiredWeight =
    customWeight ??
    (h > 0 ? resolvedDesiredIMC * ((h / 100) * (h / 100)) : 0);

  return {
    targetFatPercentage,
    desiredIMC: resolvedDesiredIMC,
    desiredWeight: resolvedDesiredWeight,
    isCustomTarget: Boolean(
      customFatPct !== null || customImc !== null || customWeight !== null
    ),
  };
}

function desiredFat2MethodPercentage(
  measurement,
  weight,
  isMale,
  targetFatPercentage
) {
  const ffw = freeFatWeight(measurement, weight, isMale);
  if (ffw == null) return null;
  if (ffw <= 0) return 0;
  return ffw / (1 - targetFatPercentage / 100);
}

export function generateResults(
  measurement,
  height,
  weight,
  gender,
  options = {}
) {
  const safeOptions = options && typeof options === 'object' ? options : {};
  const isMale = isMaleGender(gender);
  const pIndex = ponderalIndex(height, weight);
  const endo = endomorph(measurement, height);
  const meso = mesomorph(measurement, height);
  const ecto = ectomorph(pIndex);
  const resX = resultX(ecto, endo);
  const resY = resultY(ecto, endo, meso);

  const { ageYears, ageUsed, hasExactAge } = resolveEvaluationAge(
    measurement,
    safeOptions
  );
  const targets = resolveClinicalTargets(
    measurement,
    height,
    isMale,
    safeOptions
  );
  const refDistances = computeReferenceDistances(
    endo,
    meso,
    ecto,
    resX,
    resY,
    safeOptions.referenceSomatotype
  );
  const rocha = computeRochaBoneMass(measurement, height, weight);
  const lee = computeLeeMuscleMass(measurement, height, weight, isMale, ageUsed);
  const kerr5Way = computeKerr5Way(
    measurement,
    height,
    weight,
    isMale,
    ageUsed
  );

  const imo =
    kerr5Way && kerr5Way.imo !== null
      ? kerr5Way.imo
      : lee.leeMuscleMassKg !== null &&
          rocha.rochaBoneMassKg !== null &&
          rocha.rochaBoneMassKg > 0
        ? lee.leeMuscleMassKg / rocha.rochaBoneMassKg
        : null;

  return {
    gender: isMale,
    endomorph: endo,
    mesomorph: meso,
    ectomorph: ecto,
    resultX: resX,
    resultY: resY,
    imc: imc(weight, height),
    desiredIMC: targets.desiredIMC,
    iaks: iaks(measurement, height, weight),
    complexion: complexion(measurement, height),
    raizPT: raizPT(weight, height),
    conicIndex: conicIndex(measurement, weight, height),
    sumOfPlgs: sumOfPlgs(measurement),
    sumOf8Plgs: sumOf8Plgs(measurement),
    sumaPlieguesEndo: sumaPlieguesEndo(measurement),
    endoFactor: endoFactor(measurement, height),
    yhaszFatPercentage: yhaszFatPercentage(measurement, isMale),
    ponderalIndex: pIndex,
    faulknerFatPercentage: faulknerFatPercentage(measurement, isMale),
    parizcovaFatPercentage: parizcovaFatPercentage(measurement),
    jacksonPollock3FatPct: jacksonPollock3FatPct(measurement, isMale, ageUsed),
    jacksonPollock7FatPct: jacksonPollock7FatPct(measurement, isMale, ageUsed),
    durninWomersleyFatPct: durninWomersleyFatPct(measurement, isMale, ageUsed),
    fatWeight: fatWeight(measurement, weight, isMale),
    freeFatWeight: freeFatWeight(measurement, weight, isMale),
    activeMass: activeMass(measurement, weight),
    residualWeight: residualWeight(weight, isMale),
    desiredWeight: targets.desiredWeight,
    desiredFat2MethodPercentage: desiredFat2MethodPercentage(
      measurement,
      weight,
      isMale,
      targets.targetFatPercentage
    ),
    targetFatPercentage: targets.targetFatPercentage,
    isCustomTarget: targets.isCustomTarget,
    ageYears,
    ageUsed,
    hasExactAge,
    sdd: refDistances.sdd,
    sad: refDistances.sad,
    isSignificantSdd: refDistances.isSignificantSdd,
    leeMuscleMassKg: lee.leeMuscleMassKg,
    leeMuscleMassPct: lee.leeMuscleMassPct,
    rochaBoneMassKg: rocha.rochaBoneMassKg,
    rochaBoneMassPct: rocha.rochaBoneMassPct,
    imo,
    kerr5Way,
  };
}
