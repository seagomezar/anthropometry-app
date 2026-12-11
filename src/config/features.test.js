import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import {
  getStoredFeaturePreferences,
  isFeatureEnabled,
  setFeatureEnabled,
  applyPreset,
  resetFeatures,
  useFeaturePreferences,
  FEATURE_DEFINITIONS,
  PRESETS,
  STORAGE_KEY,
} from './features';

describe('features configuration module', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    window.localStorage.clear();
  });

  it('has valid definitions without nonexistent radar chart mentions', () => {
    expect(FEATURE_DEFINITIONS.length).toBeGreaterThan(0);
    expect(PRESETS.all).toBeDefined();
    expect(PRESETS.clinical).toBeDefined();
    expect(PRESETS.minimal).toBeDefined();

    const analyticsDef = FEATURE_DEFINITIONS.find((f) => f.key === 'results_analytics');
    expect(analyticsDef).toBeDefined();
    expect(analyticsDef.description.toLowerCase()).not.toContain('radar');
  });

  it('reads default preferences when localStorage is empty', () => {
    const prefs = getStoredFeaturePreferences();
    expect(prefs.user).toBe(true);
    expect(prefs.measurement).toBe(true);
    expect(prefs.nutritionist).toBe(true);
    expect(prefs.voice_assistant).toBe(true);
    expect(isFeatureEnabled('user')).toBe(true);
    expect(isFeatureEnabled('voice_assistant')).toBe(true);
  });

  it('updates a specific feature preference', () => {
    setFeatureEnabled('nutritionist', false);
    expect(isFeatureEnabled('nutritionist')).toBe(false);
    expect(isFeatureEnabled('user')).toBe(true);

    const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY));
    expect(stored.nutritionist).toBe(false);
  });

  it('toggles feature via !isFeatureEnabled(key) including undefined keys', () => {
    const { result } = renderHook(() => useFeaturePreferences());

    expect(result.current.isFeatureEnabled('user')).toBe(true);
    act(() => {
      result.current.toggleFeature('user');
    });
    expect(result.current.isFeatureEnabled('user')).toBe(false);

    // Key absent from default JSON defaults to enabled (true), so toggling sets it to false
    expect(result.current.isFeatureEnabled('custom_flag')).toBe(true);
    act(() => {
      result.current.toggleFeature('custom_flag');
    });
    expect(result.current.isFeatureEnabled('custom_flag')).toBe(false);
  });

  it('applies preset configurations accurately', () => {
    applyPreset('clinical');
    expect(isFeatureEnabled('user')).toBe(true);
    expect(isFeatureEnabled('measurement')).toBe(true);
    expect(isFeatureEnabled('nutritionist')).toBe(false);
    expect(isFeatureEnabled('referenced_somatotype')).toBe(false);

    applyPreset('all');
    expect(isFeatureEnabled('nutritionist')).toBe(true);
    expect(isFeatureEnabled('referenced_somatotype')).toBe(true);

    expect(() => applyPreset('toString')).toThrow('Unknown preset: toString');
  });

  it('resets features to default', () => {
    setFeatureEnabled('user', false);
    expect(isFeatureEnabled('user')).toBe(false);

    resetFeatures();
    expect(isFeatureEnabled('user')).toBe(true);
  });
});
