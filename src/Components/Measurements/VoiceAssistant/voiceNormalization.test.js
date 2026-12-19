import { describe, it, expect } from 'vitest';
import {
  MEASUREMENT_FIELDS,
  FIELD_MAP,
  resolveAmbiguousTerm,
  getSuggestedNextField,
  computeFormProgress,
} from './measurementFieldSchema';
import {
  parseSpokenNumber,
  parseBloodPressure,
  parseSpokenDate,
  normalizeAndValidateField,
} from './voiceNormalization';
import { i18nProvider } from '../../../Providers/i18nProvider';

const translate = (key, opts) => i18nProvider.translate(key, opts);

describe('measurementFieldSchema & voiceNormalization', () => {
  it('catalogs all 45 measurement form fields across sections A through F', () => {
    expect(MEASUREMENT_FIELDS.length).toBe(45);
    expect(FIELD_MAP.weight.section).toBe('A');
    expect(FIELD_MAP.plg_triceps.section).toBe('B');
    expect(FIELD_MAP.prm_arm_contracted.section).toBe('C');
    expect(FIELD_MAP.dm_wrist.section).toBe('D');
    expect(FIELD_MAP.fitness_level.section).toBe('E');
    expect(FIELD_MAP.paraclinicals_notes.section).toBe('F');
  });

  it('parses Spanish and English spoken numbers, comma decimals, height idioms, and negatives', () => {
    expect(parseSpokenNumber('12,4')).toBe(12.4);
    expect(parseSpokenNumber('doce punto cuatro')).toBe(12.4);
    expect(parseSpokenNumber('doce coma cinco')).toBe(12.5);
    expect(parseSpokenNumber('uno setenta y cinco')).toBe(1.75);
    expect(parseSpokenNumber('ciento setenta y ocho')).toBe(178);
    expect(parseSpokenNumber('menos dos punto tres')).toBe(-2.3);
    expect(parseSpokenNumber('twelve point five')).toBe(12.5);
    expect(parseSpokenNumber('74.2 kg')).toBe(74.2);
    expect(parseSpokenNumber('punto cero cinco')).toBeNull();
    expect(parseSpokenNumber('cero punto cero cinco')).toBe(0.05);
  });

  it('normalizes blood pressure and spoken dates', () => {
    expect(parseBloodPressure('120 sobre 80')).toBe('120/80');
    expect(parseBloodPressure('118/76 mmHg')).toBe('118/76');
    expect(parseBloodPressure('ciento veinte sobre ochenta')).toBe('120/80');
    expect(parseBloodPressure('130 85')).toBe('130/85');

    const fixedNow = new Date(2026, 11, 10); // 2026-12-10
    expect(parseSpokenDate('hoy', fixedNow)).toBe('2026-12-10');
    expect(parseSpokenDate('ayer', fixedNow)).toBe('2026-12-09');
    expect(parseSpokenDate('10 de diciembre de 2026', fixedNow)).toBe('2026-12-10');
    expect(parseSpokenDate('2026-11-05', fixedNow)).toBe('2026-11-05');
  });

  it('auto-converts meter-scale height to cm and enforces physiological validators', () => {
    const heightMeters = normalizeAndValidateField('height', 'uno setenta y cinco', translate);
    expect(heightMeters).toEqual({
      valid: true,
      field: 'height',
      value: 175,
      convertedFromMeters: true,
    });

    const heightCm = normalizeAndValidateField('height', 180, translate);
    expect(heightCm.valid).toBe(true);
    expect(heightCm.value).toBe(180);
    expect(heightCm.convertedFromMeters).toBe(false);

    expect(normalizeAndValidateField('weight', 5, translate).valid).toBe(false);
    expect(normalizeAndValidateField('plg_triceps', 125, translate).valid).toBe(false);
    expect(normalizeAndValidateField('prm_waist', 3, translate).valid).toBe(false);
    expect(normalizeAndValidateField('dm_elbow', 70, translate).valid).toBe(false);
    expect(normalizeAndValidateField('fitness_level', -1, translate).valid).toBe(false);

    const bp = normalizeAndValidateField('blood_pressure', '120 sobre 80', translate);
    expect(bp).toEqual({ valid: true, field: 'blood_pressure', value: '120/80' });

    const gluc = normalizeAndValidateField('glucose', '92,5 mg/dL', translate);
    expect(gluc).toEqual({ valid: true, field: 'glucose', value: '92.5' });
  });

  it('disambiguates repeated anatomical terms strictly by unique active section and requests confirmation when standalone (BUG-022)', () => {
    expect(resolveAmbiguousTerm('muslo', 14.5, 'B')).toEqual({ resolvedKey: 'plg_thigh' });
    expect(resolveAmbiguousTerm('muslo', 54, 'C')).toEqual({ resolvedKey: 'prm_thigh' });
    expect(resolveAmbiguousTerm('muneca', 5.4, 'D')).toEqual({ resolvedKey: 'dm_wrist' });
    expect(resolveAmbiguousTerm('muneca', 17.5, 'C')).toEqual({ resolvedKey: 'prm_wrist' });

    // Standalone terms (activeSection = null) must never silently guess by numeric range
    const ambWrist = resolveAmbiguousTerm('muneca', 5.4, null);
    expect(ambWrist.ambiguous).toBe(true);
    expect(ambWrist.candidates).toEqual(['dm_wrist', 'prm_wrist']);

    const ambThigh = resolveAmbiguousTerm('muslo', 18, null);
    expect(ambThigh.ambiguous).toBe(true);
    expect(ambThigh.candidates).toEqual(['plg_thigh', 'prm_thigh']);

    // Multiple candidates within the same section (arm relaxed vs flexed in Section C) remain ambiguous
    const ambArm = resolveAmbiguousTerm('brazo', 34, 'C');
    expect(ambArm.ambiguous).toBe(true);
    expect(ambArm.candidates).toEqual(['prm_arm', 'prm_arm_contracted']);
  });

  it('tracks progress and suggests the next empty ISAK measurement', () => {
    const nextFirst = getSuggestedNextField({}, true);
    expect(nextFirst.key).toBe('weight');

    const nextAfterBasics = getSuggestedNextField({ weight: 72, height: 175 }, true);
    expect(nextAfterBasics.key).toBe('plg_triceps');

    const stats = computeFormProgress({ weight: 72, height: 175, plg_triceps: 12 }, true);
    expect(stats.filled).toBe(3);
    expect(stats.total).toBe(44); // excludes admin-only nutritionist_id
    expect(stats.sections.A.filled).toBe(2);
    expect(stats.sections.B.filled).toBe(1);
  });
});
