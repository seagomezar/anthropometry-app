import { describe, it, expect } from 'vitest';
import { parseDeterministicTranscript } from './deterministicVoiceParser';

describe('deterministicVoiceParser', () => {
  it('extracts multiple free-form measurements across sections A through F in one Spanish utterance', () => {
    const res = parseDeterministicTranscript(
      'peso 72,5, talla 1.78, pliegue tríceps 12.4 y bíceps 8.1, perímetro cintura 81.5, diámetro codo 6.8, presión arterial 120 sobre 80, glucosa 92'
    );

    expect(res.command).toBeNull();
    expect(res.updates).toEqual([
      { field: 'weight', value: 72.5 },
      { field: 'height', value: 1.78 },
      { field: 'plg_triceps', value: 12.4 },
      { field: 'plg_bicep', value: 8.1 },
      { field: 'prm_waist', value: 81.5 },
      { field: 'dm_elbow', value: 6.8 },
      { field: 'blood_pressure', value: '120/80' },
      { field: 'glucose', value: 92 },
    ]);
  });

  it('parses English anthropometric dictation accurately', () => {
    const res = parseDeterministicTranscript(
      'weight 70.5, height 175, triceps 10.2, contracted arm 34.8, waist 78, blood pressure 118 over 76'
    );

    expect(res.updates).toEqual([
      { field: 'weight', value: 70.5 },
      { field: 'height', value: 175 },
      { field: 'plg_triceps', value: 10.2 },
      { field: 'prm_arm_contracted', value: 34.8 },
      { field: 'prm_waist', value: 78 },
      { field: 'blood_pressure', value: '118/76' },
    ]);
  });

  it('uses active section context to resolve repeated anatomical names and emits disambiguation when unclear', () => {
    const skinfoldCtx = parseDeterministicTranscript('tríceps 11.2, muslo 15.4, pantorrilla 9.8');
    expect(skinfoldCtx.updates).toEqual([
      { field: 'plg_triceps', value: 11.2 },
      { field: 'plg_thigh', value: 15.4 },
      { field: 'plg_calf', value: 9.8 },
    ]);

    const perimeterCtx = parseDeterministicTranscript('cintura 80, muslo 55, pantorrilla 37');
    expect(perimeterCtx.updates).toEqual([
      { field: 'prm_waist', value: 80 },
      { field: 'prm_thigh', value: 55 },
      { field: 'prm_calf', value: 37 },
    ]);

    const ambiguous = parseDeterministicTranscript('muslo 40');
    expect(ambiguous.updates).toEqual([]);
    expect(ambiguous.disambiguations).toHaveLength(1);
    expect(ambiguous.disambiguations[0].candidates).toEqual(['plg_thigh', 'prm_thigh']);

    // BUG-022 / MED-19: standalone "muslo 18" must ask instead of silently guessing skinfold
    const ambiguous18 = parseDeterministicTranscript('muslo 18');
    expect(ambiguous18.updates).toEqual([]);
    expect(ambiguous18.disambiguations).toHaveLength(1);
    expect(ambiguous18.disambiguations[0].candidates).toEqual(['plg_thigh', 'prm_thigh']);

    // Bare "brazo 34" also triggers disambiguation between relaxed and contracted arm
    const ambiguousArm = parseDeterministicTranscript('brazo 34');
    expect(ambiguousArm.updates).toEqual([]);
    expect(ambiguousArm.disambiguations).toHaveLength(1);
    expect(ambiguousArm.disambiguations[0].candidates).toEqual(['prm_arm', 'prm_arm_contracted']);
  });

  it('extracts patient and sport reference queries and hides nutritionist_id for nutritionists', () => {
    const adminRes = parseDeterministicTranscript(
      'paciente María López, deporte natación femenino, nutricionista Ana Ruiz, control 4',
      { isNutritionist: false }
    );
    expect(adminRes.lookups).toEqual({
      user_query: 'María López',
      sport_query: 'natación femenino',
      nutritionist_query: 'Ana Ruiz',
    });
    expect(adminRes.updates).toEqual([{ field: 'control', value: 4 }]);

    const nutRes = parseDeterministicTranscript(
      'paciente María López, nutricionista Ana Ruiz',
      { isNutritionist: true }
    );
    expect(nutRes.lookups.user_query).toBe('María López, nutricionista Ana Ruiz');
    expect(nutRes.lookups.nutritionist_query).toBeUndefined();
  });

  it('preserves full clinical prose inside multiline notes even when anatomical words appear', () => {
    const res = parseDeterministicTranscript(
      'notas atleta reporta fatiga leve en muslo y pantorrilla derecha'
    );
    expect(res.updates).toEqual([
      {
        field: 'notes',
        value: 'atleta reporta fatiga leve en muslo y pantorrilla derecha',
      },
    ]);
  });

  it('recognizes standalone voice commands in Spanish and English', () => {
    expect(parseDeterministicTranscript('deshacer').command).toBe('undo');
    expect(parseDeterministicTranscript('undo').command).toBe('undo');
    expect(parseDeterministicTranscript('pausar dictado').command).toBe('pause');
    expect(parseDeterministicTranscript('qué falta').command).toBe('status');
    expect(parseDeterministicTranscript('repetir').command).toBe('repeat');
    expect(parseDeterministicTranscript('borrar tríceps')).toMatchObject({
      command: 'clear_field',
      targetField: 'plg_triceps',
    });
  });
});
