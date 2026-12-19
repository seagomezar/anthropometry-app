import { describe, it, expect } from 'vitest';
import {
  generateResults,
  isMaleGender,
  resolveEvaluationAge,
} from './retultsProvider';
import { v1EngineTranslations } from './translations/v1EngineTranslations';

const fullMeasurement = {
  plg_subscapular: 12,
  plg_triceps: 10,
  plg_bicep: 5,
  plg_suprailiac: 14,
  plg_supraspinal: 9,
  plg_abdominal: 16,
  plg_thigh: 18,
  plg_calf: 8,
  prm_arm_contracted: 35,
  prm_calf: 37,
  prm_waist: 80,
  prm_wrist: 17,
  dm_elbow: 7.0,
  dm_knee: 9.6,
};

const fullLevel2Measurement = {
  ...fullMeasurement,
  evaluation_date: '2026-06-15',
  plg_chest: 7,
  plg_armpit: 9,
  prm_arm: 32.5,
  prm_chest: 98.0,
  prm_thigh: 55.5,
  dm_wrist: 5.6,
  // 5 ISAK Level 2 Kerr measures
  height_sitting: 92.5,
  prm_head: 56.8,
  prm_forearm: 27.6,
  dm_biacromial: 40.4,
  dm_biiliocristal: 28.4,
};

const flattenKeys = (obj, prefix = '') =>
  Object.keys(obj).reduce((acc, k) => {
    const val = obj[k];
    if (val && typeof val === 'object' && !Array.isArray(val)) {
      return [...acc, ...flattenKeys(val, `${prefix}${k}.`)];
    }
    return [...acc, `${prefix}${k}`];
  }, []);

describe('retultsProvider — isMaleGender & Clinical Anthropometric Engine v2', () => {
  describe('isMaleGender()', () => {
    it('resolves female booleans, codes, Spanish, and English strings case-insensitively to false', () => {
      expect(isMaleGender(false)).toBe(false);
      expect(isMaleGender(0)).toBe(false);
      expect(isMaleGender('F')).toBe(false);
      expect(isMaleGender('f')).toBe(false);
      expect(isMaleGender('Femenino')).toBe(false);
      expect(isMaleGender('femenino')).toBe(false);
      expect(isMaleGender('FEMENINO')).toBe(false);
      expect(isMaleGender('Female')).toBe(false);
      expect(isMaleGender('female')).toBe(false);
      expect(isMaleGender('  Female  ')).toBe(false);
      expect(isMaleGender('false')).toBe(false);
    });

    it('resolves male booleans, codes, Spanish, and English strings case-insensitively to true', () => {
      expect(isMaleGender(true)).toBe(true);
      expect(isMaleGender(1)).toBe(true);
      expect(isMaleGender('M')).toBe(true);
      expect(isMaleGender('m')).toBe(true);
      expect(isMaleGender('Masculino')).toBe(true);
      expect(isMaleGender('masculino')).toBe(true);
      expect(isMaleGender('MASCULINO')).toBe(true);
      expect(isMaleGender('Male')).toBe(true);
      expect(isMaleGender('male')).toBe(true);
      expect(isMaleGender('  Masculino ')).toBe(true);
      expect(isMaleGender('true')).toBe(true);
      expect(isMaleGender(undefined)).toBe(true);
      expect(isMaleGender(null)).toBe(true);
    });
  });

  describe('Male vs Female Differentiated Equations', () => {
    it('normalizes gender onto results.gender and applies distinct male vs female equations', () => {
      const maleRes = generateResults(fullMeasurement, 175, 75, 'Masculino');
      const femaleBoolRes = generateResults(fullMeasurement, 175, 75, false);
      const femaleStrRes = generateResults(fullMeasurement, 175, 75, 'Femenino');

      expect(maleRes.gender).toBe(true);
      expect(femaleBoolRes.gender).toBe(false);
      expect(femaleStrRes.gender).toBe(false);

      // Boolean false and 'Femenino' must produce identical female evaluations
      expect(femaleBoolRes).toEqual(femaleStrRes);

      // Sum of 6 Yuhasz skinfolds = 12 + 10 + 9 + 16 + 18 + 8 = 73
      expect(maleRes.sumOfPlgs).toBe(73);
      // Sum of 8 ISAK skinfolds = 73 + 5 (bicep) + 14 (suprailiac) = 92
      expect(maleRes.sumOf8Plgs).toBe(92);
      expect(maleRes.yhaszFatPercentage).toBeCloseTo(0.1051 * 73 + 2.585, 5);
      expect(femaleBoolRes.yhaszFatPercentage).toBeCloseTo(0.1548 * 73 + 3.58, 5);

      // Sum of 4 Faulkner skinfolds = 12 + 10 + 14 + 16 = 52
      expect(maleRes.faulknerFatPercentage).toBeCloseTo(0.153 * 52 + 5.783, 5);
      expect(femaleBoolRes.faulknerFatPercentage).toBeCloseTo(0.213 * 52 + 7.9, 5);

      // Würch (1974) residual weight: 0.241 male, 0.209 female
      expect(maleRes.residualWeight).toBeCloseTo(75 * 0.241, 5);
      expect(femaleBoolRes.residualWeight).toBeCloseTo(75 * 0.209, 5);

      // Desired BMI: 23 male, 20 female
      expect(maleRes.desiredIMC).toBe(23);
      expect(femaleBoolRes.desiredIMC).toBe(20);
      expect(maleRes.desiredWeight).toBeCloseTo(23 * 1.75 * 1.75, 5);
      expect(femaleBoolRes.desiredWeight).toBeCloseTo(20 * 1.75 * 1.75, 5);

      // Target body mass via desired fat %: 7.5% male vs 15.0% female
      expect(maleRes.desiredFat2MethodPercentage).toBeCloseTo(
        maleRes.freeFatWeight / (1 - 0.075),
        5
      );
      expect(femaleBoolRes.desiredFat2MethodPercentage).toBeCloseTo(
        femaleBoolRes.freeFatWeight / (1 - 0.15),
        5
      );
    });
  });

  describe('Heath-Carter (1990) Ectomorphy & Component Floor Clamps', () => {
    it('evaluates all 3 HWR branches accurately and clamps HWR <= 38.25 to 0.1', () => {
      const tallLean = generateResults(fullMeasurement, 185, 64, true);
      expect(tallLean.ponderalIndex).toBeCloseTo(46.25, 5);
      expect(tallLean.ectomorph).toBeCloseTo(0.732 * 46.25 - 28.58, 5);

      const boundaryHigh = generateResults(fullMeasurement, 163, 64, true);
      expect(boundaryHigh.ponderalIndex).toBeCloseTo(40.75, 5);
      expect(boundaryHigh.ectomorph).toBeCloseTo(0.732 * 40.75 - 28.58, 5);

      const midHwr = generateResults(fullMeasurement, 160, 64, true);
      expect(midHwr.ponderalIndex).toBeCloseTo(40.0, 5);
      expect(midHwr.ectomorph).toBeCloseTo(0.463 * 40.0 - 17.63, 5);

      const boundaryLow = generateResults(fullMeasurement, 153, 64, true);
      expect(boundaryLow.ponderalIndex).toBeCloseTo(38.25, 5);
      expect(boundaryLow.ectomorph).toBe(0.1);

      const heavyBuild = generateResults(fullMeasurement, 170, 95, true);
      expect(heavyBuild.ponderalIndex).toBeLessThan(38.25);
      expect(heavyBuild.ectomorph).toBe(0.1);
    });

    it('clamps endomorph and mesomorph to minimum 0.1 when valid anthropometric inputs exist', () => {
      const ultraLeanTall = {
        plg_subscapular: 1.0,
        plg_triceps: 1.0,
        plg_supraspinal: 1.0,
        plg_calf: 20.0,
        dm_elbow: 5.0,
        dm_knee: 7.0,
        prm_arm_contracted: 21.0,
        prm_calf: 26.0,
      };
      const res = generateResults(ultraLeanTall, 210, 72, true);
      expect(res.endomorph).toBe(0.1);
      expect(res.mesomorph).toBe(0.1);
      expect(res.resultX).toBeCloseTo(res.ectomorph - 0.1, 6);
      expect(res.resultY).toBeCloseTo(2 * 0.1 - (res.ectomorph + 0.1), 6);
    });

    it('returns null for somatotype components, coordinates, and derived indices when required inputs are absent or non-positive (BUG-004)', () => {
      const emptyRes = generateResults({}, 0, 0, true);
      expect(emptyRes.endomorph).toBeNull();
      expect(emptyRes.mesomorph).toBeNull();
      expect(emptyRes.ectomorph).toBeNull();
      expect(emptyRes.resultX).toBeNull();
      expect(emptyRes.resultY).toBeNull();
      expect(emptyRes.imc).toBeNull();
      expect(emptyRes.ponderalIndex).toBeNull();
      expect(emptyRes.complexion).toBeNull();
      expect(emptyRes.conicIndex).toBeNull();
      expect(emptyRes.sumOfPlgs).toBeNull();
      expect(emptyRes.sumaPlieguesEndo).toBeNull();
      expect(emptyRes.endoFactor).toBeNull();
    });

    it('returns valid IMC and Ectomorphy with height & weight only while keeping missing Endo/Meso/X/Y/indices strictly null (RES-10)', () => {
      const res = generateResults(
        { height: 175, weight: 70 },
        175,
        70,
        true,
        {
          referenceSomatotype: {
            endomorph: 2.2,
            mesomorph: 5.4,
            ectomorph: 2.8,
            x: 0.6,
            y: 5.8,
          },
        }
      );

      expect(res.imc).toBeCloseTo(22.8571, 3);
      expect(res.ponderalIndex).toBeCloseTo(175 / Math.cbrt(70), 5);
      expect(res.ectomorph).toBeCloseTo(2.50, 2);

      expect(res.endomorph).toBeNull();
      expect(res.mesomorph).toBeNull();
      expect(res.resultX).toBeNull();
      expect(res.resultY).toBeNull();
      expect(res.sumaPlieguesEndo).toBeNull();
      expect(res.endoFactor).toBeNull();
      expect(res.sumOfPlgs).toBeNull();
      expect(res.complexion).toBeNull();
      expect(res.conicIndex).toBeNull();
      expect(res.sdd).toBeNull();
      expect(res.sad).toBeNull();
      expect(res.isSignificantSdd).toBeNull();
    });
  });

  describe('Missing Skinfold Guards & Null Propagation', () => {
    it('returns null instead of regression intercepts or 1% fat when caliper skinfolds are missing', () => {
      const noCaliperRecord = {
        height: 172,
        weight: 70,
        plg_triceps: null,
        plg_subscapular: undefined,
        plg_bicep: '',
        plg_suprailiac: null,
        plg_supraspinal: null,
        plg_abdominal: null,
        plg_thigh: null,
        plg_calf: null,
      };

      const maleRes = generateResults(noCaliperRecord, 172, 70, true);
      const femaleRes = generateResults(noCaliperRecord, 172, 70, false);

      expect(maleRes.sumOf8Plgs).toBeNull();
      expect(maleRes.faulknerFatPercentage).toBeNull();
      expect(femaleRes.faulknerFatPercentage).toBeNull();
      expect(maleRes.parizcovaFatPercentage).toBeNull();
      expect(maleRes.yhaszFatPercentage).toBeNull();
      expect(maleRes.jacksonPollock3FatPct).toBeNull();
      expect(maleRes.jacksonPollock7FatPct).toBeNull();
      expect(maleRes.durninWomersleyFatPct).toBeNull();

      expect(maleRes.fatWeight).toBeNull();
      expect(maleRes.freeFatWeight).toBeNull();
      expect(maleRes.desiredFat2MethodPercentage).toBeNull();
      expect(maleRes.activeMass).toBeNull();
      expect(maleRes.iaks).toBeNull();

      expect(maleRes.imc).toBeCloseTo(70 / (1.72 * 1.72), 4);
      expect(maleRes.residualWeight).toBeCloseTo(70 * 0.241, 4);
      expect(femaleRes.residualWeight).toBeCloseTo(70 * 0.209, 4);
    });
  });

  describe('ISAK v2: Exact Age, Custom Clinical Targets, Multi-Model Fat, SDD/SAD, Lee/Rocha & Kerr 5-Way', () => {
    it('computes exact evaluation age from birthday & evaluation_date and falls back safely to 25', () => {
      expect(resolveEvaluationAge({ evaluation_date: '2026-06-15' }, {})).toEqual({
        ageYears: null,
        ageUsed: 25,
        hasExactAge: false,
      });

      const exact30 = resolveEvaluationAge(
        { evaluation_date: '2026-06-15' },
        { birthday: '1996-06-15' }
      );
      expect(exact30.hasExactAge).toBe(true);
      expect(exact30.ageYears).toBe(30);
      expect(exact30.ageUsed).toBe(30);

      const midYear = resolveEvaluationAge(
        { evaluation_date: '2026-12-15', user: { birthday: '1996-06-15' } },
        {}
      );
      expect(midYear.hasExactAge).toBe(true);
      expect(midYear.ageYears).toBeGreaterThan(30.48);
      expect(midYear.ageYears).toBeLessThan(30.52);

      // Future birthday or invalid date string safely falls back to 25
      const futureBday = resolveEvaluationAge(
        { evaluation_date: '2026-01-01' },
        { birthday: '2030-01-01' }
      );
      expect(futureBday).toEqual({ ageYears: null, ageUsed: 25, hasExactAge: false });
    });

    it('resolves measurement-level and athlete-default personalized targets with physiological range checks', () => {
      // 1. Athlete default targets via options.userTargets
      const athleteDefaults = {
        default_target_fat_pct: 10.5,
        default_target_imc: 22.0,
        default_target_weight: null,
      };
      const resFromUserDefaults = generateResults(fullMeasurement, 180, 78, true, {
        userTargets: athleteDefaults,
      });
      expect(resFromUserDefaults.isCustomTarget).toBe(true);
      expect(resFromUserDefaults.targetFatPercentage).toBe(10.5);
      expect(resFromUserDefaults.desiredIMC).toBe(22.0);
      expect(resFromUserDefaults.desiredWeight).toBeCloseTo(22.0 * 1.8 * 1.8, 5);
      expect(resFromUserDefaults.desiredFat2MethodPercentage).toBeCloseTo(
        resFromUserDefaults.freeFatWeight / (1 - 0.105),
        5
      );

      // 2. Per-control overrides beat athlete defaults & explicit target_weight overrides BMI-derived weight
      const controlOverride = {
        ...fullMeasurement,
        target_fat_pct: 8.5,
        target_imc: 21.5,
        target_weight: 71.2,
      };
      const resOverride = generateResults(controlOverride, 180, 78, true, {
        userTargets: athleteDefaults,
      });
      expect(resOverride.isCustomTarget).toBe(true);
      expect(resOverride.targetFatPercentage).toBe(8.5);
      expect(resOverride.desiredIMC).toBe(21.5);
      expect(resOverride.desiredWeight).toBe(71.2);

      // 3. Out-of-range targets (e.g. 1% fat or 90% fat) are ignored in favor of safe baselines
      const invalidTargets = {
        ...fullMeasurement,
        target_fat_pct: 1.2,
        target_imc: 60,
        target_weight: 5,
      };
      const resInvalid = generateResults(invalidTargets, 170, 62, false);
      expect(resInvalid.isCustomTarget).toBe(false);
      expect(resInvalid.targetFatPercentage).toBe(15.0);
      expect(resInvalid.desiredIMC).toBe(20);
    });

    it('calculates Jackson & Pollock (3P & 7P) and Durnin & Womersley (4P) + Siri accurately across sexes and ages', () => {
      const male30 = generateResults(fullLevel2Measurement, 178, 76, true, {
        birthday: '1996-06-15',
        evaluationDate: '2026-06-15',
      });
      // Male 3P: chest (7) + abdominal (16) + thigh (18) = 41, age = 30
      const s3Male = 41;
      const d3Male =
        1.10938 - 0.0008267 * s3Male + 0.0000016 * s3Male * s3Male - 0.0002574 * 30;
      expect(male30.jacksonPollock3FatPct).toBeCloseTo(495 / d3Male - 450, 5);

      // Male 7P: chest(7) + armpit(9) + triceps(10) + subscapular(12) + abdominal(16) + suprailiac(14) + thigh(18) = 86
      const s7 = 86;
      const d7Male =
        1.112 - 0.00043499 * s7 + 0.00000055 * s7 * s7 - 0.00028826 * 30;
      expect(male30.jacksonPollock7FatPct).toBeCloseTo(495 / d7Male - 450, 5);

      // Male Durnin & Womersley 30-39 bracket (c=1.1422, m=0.0544): bicep(5)+triceps(10)+subscapular(12)+suprailiac(14)=41
      const dDwMale30 = 1.1422 - 0.0544 * Math.log10(41);
      expect(male30.durninWomersleyFatPct).toBeCloseTo(495 / dDwMale30 - 450, 5);

      // Female 22 yrs
      const female22 = generateResults(fullLevel2Measurement, 168, 61, false, {
        birthday: '2004-06-15',
        evaluationDate: '2026-06-15',
      });
      // Female 3P: triceps(10) + suprailiac(14) + thigh(18) = 42, age = 22
      const s3Female = 42;
      const d3Female =
        1.0994921 -
        0.0009929 * s3Female +
        0.0000023 * s3Female * s3Female -
        0.0001392 * 22;
      expect(female22.jacksonPollock3FatPct).toBeCloseTo(495 / d3Female - 450, 5);

      const d7Female =
        1.097 - 0.00046971 * s7 + 0.00000056 * s7 * s7 - 0.00012828 * 22;
      expect(female22.jacksonPollock7FatPct).toBeCloseTo(495 / d7Female - 450, 5);

      // Female Durnin & Womersley 20-29 bracket (c=1.1599, m=0.0717)
      const dDwFemale22 = 1.1599 - 0.0717 * Math.log10(41);
      expect(female22.durninWomersleyFatPct).toBeCloseTo(495 / dDwFemale22 - 450, 5);

      // Check remaining Durnin & Womersley age brackets (<17, 17-19, 40-49, 50+)
      for (const age of [15, 18, 45, 56]) {
        const mRes = generateResults(fullMeasurement, 175, 72, true, { age });
        const fRes = generateResults(fullMeasurement, 165, 58, false, { age });
        expect(mRes.durninWomersleyFatPct).toBeGreaterThan(2);
        expect(fRes.durninWomersleyFatPct).toBeGreaterThan(mRes.durninWomersleyFatPct);
      }
    });

    it('computes Heath-Carter SDD and SAD against reference somatotypes', () => {
      const base = generateResults(fullMeasurement, 175, 75, true);
      expect(base.sdd).toBeNull();
      expect(base.sad).toBeNull();
      expect(base.isSignificantSdd).toBeNull();

      // Identical reference yields SDD = 0 and SAD = 0 (not significant)
      const selfRef = generateResults(fullMeasurement, 175, 75, true, {
        referenceSomatotype: {
          endomorph: base.endomorph,
          mesomorph: base.mesomorph,
          ectomorph: base.ectomorph,
          x: base.resultX,
          y: base.resultY,
        },
      });
      expect(selfRef.sdd).toBeCloseTo(0, 8);
      expect(selfRef.sad).toBeCloseTo(0, 8);
      expect(selfRef.isSignificantSdd).toBe(false);

      // Distant reference yields SDD >= 2.0 -> isSignificantSdd = true
      const distantRef = generateResults(fullMeasurement, 175, 75, true, {
        referenceSomatotype: {
          endomorph: 1.5,
          mesomorph: 6.8,
          ectomorph: 3.2,
        },
      });
      const expectedRefX = 3.2 - 1.5;
      const expectedRefY = 2 * 6.8 - (3.2 + 1.5);
      expect(distantRef.sdd).toBeCloseTo(
        Math.sqrt(
          3 * Math.pow(base.resultX - expectedRefX, 2) +
            Math.pow(base.resultY - expectedRefY, 2)
        ),
        6
      );
      expect(distantRef.sad).toBeCloseTo(
        Math.sqrt(
          Math.pow(base.endomorph - 1.5, 2) +
            Math.pow(base.mesomorph - 6.8, 2) +
            Math.pow(base.ectomorph - 3.2, 2)
        ),
        6
      );
      expect(distantRef.isSignificantSdd).toBe(true);
    });

    it('computes Level 1 Rocha bone mass, Lee skeletal muscle mass, and Level 2 Kerr 5-way fractionation', () => {
      // Level 1 only (without the 5 Level 2 fields)
      const level1Record = {
        ...fullMeasurement,
        prm_arm: 32.5,
        prm_thigh: 55.5,
        dm_wrist: 5.6,
      };
      const lvl1 = generateResults(level1Record, 178, 76, true, { age: 26 });
      expect(lvl1.kerr5Way).toBeNull();
      expect(lvl1.rochaBoneMassKg).toBeCloseTo(
        3.02 * Math.pow(1.78 * 1.78 * 0.056 * 0.096 * 400, 0.712),
        5
      );
      expect(lvl1.rochaBoneMassPct).toBeCloseTo(
        (lvl1.rochaBoneMassKg / 76) * 100,
        5
      );
      expect(lvl1.leeMuscleMassKg).toBeGreaterThan(25);
      expect(lvl1.leeMuscleMassKg).toBeLessThan(45);
      expect(lvl1.imo).toBeCloseTo(
        lvl1.leeMuscleMassKg / lvl1.rochaBoneMassKg,
        6
      );

      // Level 2 complete -> unlocks Deborah Kerr (1988) 5-Way Phantom Fractionation
      const lvl2 = generateResults(fullLevel2Measurement, 178, 76, true, {
        age: 26,
      });
      expect(lvl2.kerr5Way).not.toBeNull();
      const k = lvl2.kerr5Way;
      expect(k.skinKg).toBeGreaterThan(2);
      expect(k.adiposeKg).toBeGreaterThan(8);
      expect(k.muscleKg).toBeGreaterThan(25);
      expect(k.boneKg).toBeGreaterThan(6);
      expect(k.residualKg).toBeGreaterThan(5);

      // Strict conservation of adjusted body mass and 100% percentage total
      expect(
        k.skinKg + k.adiposeKg + k.muscleKg + k.boneKg + k.residualKg
      ).toBeCloseTo(76, 6);
      expect(
        k.skinPct + k.adiposePct + k.musclePct + k.bonePct + k.residualPct
      ).toBeCloseTo(100, 6);

      // IMO upgrades automatically to Kerr muscle / Kerr bone when Level 2 is complete
      expect(k.imo).toBeCloseTo(k.muscleKg / k.boneKg, 6);
      expect(lvl2.imo).toBeCloseTo(k.imo, 6);
    });

    it('maintains 100% key parity between Spanish and English in v1EngineTranslations', () => {
      const esKeys = flattenKeys(v1EngineTranslations.es).sort();
      const enKeys = flattenKeys(v1EngineTranslations.en).sort();
      expect(esKeys).toEqual(enKeys);
      expect(esKeys.length).toBeGreaterThan(30);
    });
  });
});
