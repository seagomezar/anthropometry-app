import { describe, it, expect } from 'vitest';
import { buildGemmaAudioPrompt, parseGemmaResponse } from './gemmaPromptBuilder';

describe('gemmaPromptBuilder', () => {
  it('builds a compact schema prompt honoring role visibility', () => {
    const nutPrompt = buildGemmaAudioPrompt({
      locale: 'es',
      activeSection: 'B',
      suggestedNextKey: 'plg_subscapular',
      isNutritionist: true,
    });
    expect(nutPrompt).toContain('plg_triceps');
    expect(nutPrompt).toContain('blood_pressure');
    expect(nutPrompt).toContain('Active section: B.');
    expect(nutPrompt).toContain('Suggested next field: plg_subscapular.');
    expect(nutPrompt).not.toContain('nutritionist_id:');

    const adminPrompt = buildGemmaAudioPrompt({ locale: 'en', isNutritionist: false });
    expect(adminPrompt).toContain('nutritionist_id:');
  });

  it('parses strict JSON and markdown-wrapped JSON from Gemma 4 output', () => {
    const wrapped = [
      '<|thought|>checking audio<|/thought|>',
      '```json',
      '{"transcript":"tríceps 12.4 y cintura 80","updates":[{"field":"plg_triceps","value":12.4},{"field":"prm_waist","value":80},{"field":"invalid_key","value":1}],"lookups":{"user_query":"Mateo","sport_query":null},"command":null}',
      '```',
    ].join('\n');

    const res = parseGemmaResponse(wrapped, { isNutritionist: true });
    expect(res.transcript).toBe('tríceps 12.4 y cintura 80');
    expect(res.updates).toEqual([
      { field: 'plg_triceps', value: 12.4 },
      { field: 'prm_waist', value: 80 },
    ]);
    expect(res.lookups).toEqual({ user_query: 'Mateo' });
  });

  it('falls back to deterministic parser when Gemma 4 returns plain text or empty updates with transcript', () => {
    const plain = parseGemmaResponse('peso 74.5 y pliegue abdominal 18.2');
    expect(plain.updates).toEqual([
      { field: 'weight', value: 74.5 },
      { field: 'plg_abdominal', value: 18.2 },
    ]);

    const transcriptOnly = parseGemmaResponse(
      JSON.stringify({
        transcript: 'presión arterial 120 sobre 80 y glucosa 95',
        updates: [],
        lookups: {},
        command: null,
      })
    );
    expect(transcriptOnly.updates).toEqual([
      { field: 'blood_pressure', value: '120/80' },
      { field: 'glucose', value: 95 },
    ]);
  });

  it('propagates anatomical disambiguation emitted by Gemma 4', () => {
    const res = parseGemmaResponse(
      JSON.stringify({
        transcript: 'muslo 40',
        updates: [],
        lookups: {},
        command: null,
        ambiguous_term: 'muslo',
        ambiguous_value: 40,
      }),
      { activeSection: null }
    );
    expect(res.disambiguations).toHaveLength(1);
    expect(res.disambiguations[0].candidates).toEqual(['plg_thigh', 'prm_thigh']);
  });
});
