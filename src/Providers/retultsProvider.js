const n = (val) => {
  if (val === null || val === undefined || val === '') return 0;
  const num = Number(val);
  return Number.isNaN(num) ? 0 : num;
};

const hasPositiveSkinfold = (val) => {
  if (val === null || val === undefined || val === '') return false;
  const num = Number(val);
  return !Number.isNaN(num) && num > 0;
};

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

function sumaPlieguesEndo(measurement) {
  if (!measurement) return 0;
  const plg_subscapular = measurement.plg_subscapular ?? measurement.subscapular;
  const plg_triceps = measurement.plg_triceps ?? measurement.triceps;
  const plg_supraspinal = measurement.plg_supraspinal ?? measurement.supraspinale;

  return n(plg_subscapular) + n(plg_triceps) + n(plg_supraspinal);
}

function endoFactor(measurement, height) {
  const h = n(height);
  if (h <= 0) return 0;
  return sumaPlieguesEndo(measurement) * (170.18 / h);
}

function ponderalIndex(height, weight) {
  const h = n(height);
  const w = n(weight);
  if (h <= 0 || w <= 0) return 0;
  return h / Math.cbrt(w);
}

function endomorph(measurement, height) {
  const factor = endoFactor(measurement, height);
  if (factor <= 0) return 0;
  const rawEndo =
    -0.7182 +
    0.1451 * factor -
    0.00068 * Math.pow(factor, 2) +
    0.0000014 * Math.pow(factor, 3);
  return Math.max(0.1, rawEndo);
}

function mesomorph(measurement, height) {
  if (!measurement) return 0;
  const h = n(height);
  if (h <= 0) return 0;
  const dm_elbow = n(measurement.dm_elbow ?? measurement.humerus);
  const dm_knee = n(measurement.dm_knee ?? measurement.femur);
  const plg_triceps = n(measurement.plg_triceps ?? measurement.triceps);
  const plg_calf = n(measurement.plg_calf ?? measurement.medial_calf);
  const prm_calf = n(measurement.prm_calf ?? measurement.calf);
  const prm_arm_contracted = n(
    measurement.prm_arm_contracted ?? measurement.arm_flexed
  );

  if (
    dm_elbow <= 0 &&
    dm_knee <= 0 &&
    prm_arm_contracted <= 0 &&
    prm_calf <= 0
  ) {
    return 0;
  }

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
  const hwr = n(pIndexVal);
  if (hwr <= 0) return 0;
  if (hwr >= 40.75) {
    return Math.max(0.1, 0.732 * hwr - 28.58);
  }
  if (hwr > 38.25) {
    return Math.max(0.1, 0.463 * hwr - 17.63);
  }
  return 0.1;
}

function resultX(ecto, endo) {
  return n(ecto) - n(endo);
}

function resultY(ecto, endo, meso) {
  return 2 * n(meso) - (n(ecto) + n(endo));
}

function imc(weight, height) {
  const w = n(weight);
  const h = n(height);
  if (w <= 0 || h <= 0) return 0;
  return w / (((h / 100) * h) / 100);
}

function activeMass(measurement, weight) {
  const w = n(weight);
  if (w <= 0) return 0;
  const parizkova = parizcovaFatPercentage(measurement);
  if (parizkova == null) return null;
  return w - (parizkova * w) / 100;
}

function iaks(measurement, height, weight) {
  const h = n(height);
  const w = n(weight);
  if (h <= 0 || w <= 0) return 0;
  const am = activeMass(measurement, w);
  if (am == null) return null;
  return (am * 100000) / (h * h * h);
}

function complexion(measurement, height) {
  const h = n(height);
  const prm_wrist = n(measurement?.prm_wrist ?? measurement?.wrist);
  if (prm_wrist > 0 && h > 0) {
    return h / prm_wrist;
  }
  return 0;
}

function raizPT(weight, height) {
  const w = n(weight);
  const h = n(height);
  if (w <= 0 || h <= 0) return 0;
  return Math.sqrt(w / (h / 100));
}

function conicIndex(measurement, weight, height) {
  const prm_waist = n(measurement?.prm_waist ?? measurement?.waist);
  const rPT = raizPT(weight, height);
  if (rPT <= 0 || prm_waist <= 0) return 0;
  return prm_waist / 100 / (0.109 * rPT);
}

function sumOfPlgs(measurement) {
  if (!measurement) return 0;
  const plg_subscapular = measurement.plg_subscapular ?? measurement.subscapular;
  const plg_triceps = measurement.plg_triceps ?? measurement.triceps;
  const plg_supraspinal = measurement.plg_supraspinal ?? measurement.supraspinale;
  const plg_abdominal = measurement.plg_abdominal ?? measurement.abdominal;
  const plg_thigh = measurement.plg_thigh ?? measurement.front_thigh;
  const plg_calf = measurement.plg_calf ?? measurement.medial_calf;

  return (
    n(plg_subscapular) +
    n(plg_triceps) +
    n(plg_supraspinal) +
    n(plg_abdominal) +
    n(plg_thigh) +
    n(plg_calf)
  );
}

function fatWeight(measurement, weight, gender) {
  const w = n(weight);
  if (w <= 0) return 0;
  const fatPercentage = yhaszFatPercentage(measurement, gender);
  if (fatPercentage == null) return null;
  return (fatPercentage * w) / 100;
}

function freeFatWeight(measurement, weight, gender) {
  const w = n(weight);
  if (w <= 0) return 0;
  const fw = fatWeight(measurement, w, gender);
  if (fw == null) return null;
  return w - fw;
}

function residualWeight(weight, gender) {
  const w = n(weight);
  if (w <= 0) return 0;
  return isMaleGender(gender) ? w * 0.241 : w * 0.209;
}

function desiredIMC(gender) {
  return isMaleGender(gender) ? 23 : 20;
}

function desiredWeight(height, gender) {
  const h = n(height);
  if (h <= 0) return 0;
  return desiredIMC(gender) * ((h / 100) * (h / 100));
}

function desiredFatPercentage(gender) {
  return isMaleGender(gender) ? 7.5 : 15.0;
}

function desiredFat2MethodPercentage(measurement, weight, gender) {
  const ffw = freeFatWeight(measurement, weight, gender);
  if (ffw == null) return null;
  if (ffw <= 0) return 0;
  return ffw / (1 - desiredFatPercentage(gender) / 100);
}

export function generateResults(measurement, height, weight, gender) {
  const isMale = isMaleGender(gender);
  const pIndex = ponderalIndex(height, weight);
  const endo = endomorph(measurement, height);
  const meso = mesomorph(measurement, height);
  const ecto = ectomorph(pIndex);

  return {
    gender: isMale,
    endomorph: endo,
    mesomorph: meso,
    ectomorph: ecto,
    resultX: resultX(ecto, endo),
    resultY: resultY(ecto, endo, meso),
    imc: imc(weight, height),
    desiredIMC: desiredIMC(isMale),
    iaks: iaks(measurement, height, weight),
    complexion: complexion(measurement, height),
    raizPT: raizPT(weight, height),
    conicIndex: conicIndex(measurement, weight, height),
    sumOfPlgs: sumOfPlgs(measurement),
    sumaPlieguesEndo: sumaPlieguesEndo(measurement),
    endoFactor: endoFactor(measurement, height),
    yhaszFatPercentage: yhaszFatPercentage(measurement, isMale),
    ponderalIndex: pIndex,
    faulknerFatPercentage: faulknerFatPercentage(measurement, isMale),
    parizcovaFatPercentage: parizcovaFatPercentage(measurement),
    fatWeight: fatWeight(measurement, weight, isMale),
    freeFatWeight: freeFatWeight(measurement, weight, isMale),
    activeMass: activeMass(measurement, weight),
    residualWeight: residualWeight(weight, isMale),
    desiredWeight: desiredWeight(height, isMale),
    desiredFat2MethodPercentage: desiredFat2MethodPercentage(
      measurement,
      weight,
      isMale
    ),
  };
}
