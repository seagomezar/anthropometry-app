import { describe, it, expect } from 'vitest';
import { generateResults, isMaleGender } from './retultsProvider';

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

describe('retultsProvider — isMaleGender & Clinical Anthropometric Engine', () => {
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
      // Branch 1: HWR >= 40.75 (e.g. 185 cm, 64 kg -> HWR = 185 / 4 = 46.25)
      const tallLean = generateResults(fullMeasurement, 185, 64, true);
      expect(tallLean.ponderalIndex).toBeCloseTo(46.25, 5);
      expect(tallLean.ectomorph).toBeCloseTo(0.732 * 46.25 - 28.58, 5);

      // Exact boundary HWR = 40.75 (163 cm, 64 kg -> 163 / 4 = 40.75)
      const boundaryHigh = generateResults(fullMeasurement, 163, 64, true);
      expect(boundaryHigh.ponderalIndex).toBeCloseTo(40.75, 5);
      expect(boundaryHigh.ectomorph).toBeCloseTo(0.732 * 40.75 - 28.58, 5);

      // Branch 2: 38.25 < HWR < 40.75 (160 cm, 64 kg -> HWR = 40.0)
      const midHwr = generateResults(fullMeasurement, 160, 64, true);
      expect(midHwr.ponderalIndex).toBeCloseTo(40.0, 5);
      expect(midHwr.ectomorph).toBeCloseTo(0.463 * 40.0 - 17.63, 5);

      // Exact boundary HWR = 38.25 (153 cm, 64 kg -> HWR = 38.25)
      const boundaryLow = generateResults(fullMeasurement, 153, 64, true);
      expect(boundaryLow.ponderalIndex).toBeCloseTo(38.25, 5);
      expect(boundaryLow.ectomorph).toBe(0.1);

      // Branch 3: HWR < 38.25 (170 cm, 95 kg -> HWR ≈ 37.26) never goes negative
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

    it('returns 0 for somatotype components when required inputs are absent or non-positive', () => {
      const emptyRes = generateResults({}, 0, 0, true);
      expect(emptyRes.endomorph).toBe(0);
      expect(emptyRes.mesomorph).toBe(0);
      expect(emptyRes.ectomorph).toBe(0);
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

      expect(maleRes.faulknerFatPercentage).toBeNull();
      expect(femaleRes.faulknerFatPercentage).toBeNull();
      expect(maleRes.parizcovaFatPercentage).toBeNull();
      expect(maleRes.yhaszFatPercentage).toBeNull();

      // Propagated body-mass metrics must be null (never 1% fat = 0.7 kg / 99% lean = 69.3 kg)
      expect(maleRes.fatWeight).toBeNull();
      expect(maleRes.freeFatWeight).toBeNull();
      expect(maleRes.desiredFat2MethodPercentage).toBeNull();
      expect(maleRes.activeMass).toBeNull();
      expect(maleRes.iaks).toBeNull();

      // Height/weight-only metrics still evaluate cleanly
      expect(maleRes.imc).toBeCloseTo(70 / (1.72 * 1.72), 4);
      expect(maleRes.residualWeight).toBeCloseTo(70 * 0.241, 4);
      expect(femaleRes.residualWeight).toBeCloseTo(70 * 0.209, 4);
    });
  });
});
