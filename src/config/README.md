# config

## Overview
Runtime and default feature-flag configuration for the Atelier Antropometría application, combining static module defaults (`features.json`) with `localStorage`-backed preference persistence, custom DOM event broadcasting, named presets, and a reactive React hook (`features.js`).

## Interface
- `[features.json:user]`: Default boolean flag (`true`) for the patient records module.
- `[features.json:measurement]`: Default boolean flag (`true`) for the anthropometric evaluations module.
- `[features.json:nutritionist]`: Default boolean flag (`true`) for the nutritionist directory module.
- `[features.json:referenced_somatotype]`: Default boolean flag (`true`) for the reference somatotypes module.
- `[features.json:results_analytics]`: Default boolean flag (`true`) for the analytics, Heath-Carter somatochart, and charts module.
- `[features.json:pdf_export]`: Default boolean flag (`true`) for the PDF report export module.
- `[features.js:STORAGE_KEY]`: Constant string `'atelier_feature_preferences'` used as the `localStorage` key.
- `[features.js:PREFERENCES_EVENT]`: Constant string `'atelier_feature_preferences_changed'` used as the `window` `CustomEvent` name.
- `[features.js:FEATURE_DEFINITIONS]`: Array of 6 feature metadata objects (`{ key, name, description, icon, default }`).
- `[features.js:PRESETS]`: Map of preset keys (`all`, `clinical`, `somatotype_only`, `minimal`) to `{ name, features }`.
- `[features.js:getStoredFeaturePreferences]`: `() => Object` returning stored feature flags shallow-merged over `features.json` defaults.
- `[features.js:saveStoredFeaturePreferences]`: `(newPreferences) => Object` persisting preferences to `localStorage` and dispatching `PREFERENCES_EVENT`.
- `[features.js:isFeatureEnabled]`: `(featureKey) => boolean` evaluating whether the stored preference for `featureKey` is not strictly `false`.
- `[features.js:setFeatureEnabled]`: `(featureKey, isEnabled) => Object` updating a boolean-coerced feature flag and persisting preferences.
- `[features.js:applyPreset]`: `(presetKey) => Object` persisting `PRESETS[presetKey].features` or throwing `Error` if `presetKey` is unknown.
- `[features.js:resetFeatures]`: `() => Object` clearing `STORAGE_KEY` from `localStorage`, dispatching `PREFERENCES_EVENT` with defaults, and returning a copy of `features.json`.
- `[features.js:useFeaturePreferences]`: `() => { preferences, isFeatureEnabled, toggleFeature, setFeature, applyPreset, reset, definitions, presets }` React hook subscribing to same-window and cross-tab feature preference updates.

## Invariants
- `[features.js:isFeatureEnabled]` / `[features.js:useFeaturePreferences]`: Guard lookups via `Object.hasOwn(prefs, featureKey)` / `Object.hasOwn(preferences, key)` so `Object.prototype` keys never collide, evaluating flags to `true` unless the own property value is strictly `false` (`prefs[featureKey] !== false`), and delegating `toggleFeature(key)` to `setFeatureEnabled(key, !isFeatureEnabled(key))` under opt-out semantics.
- `[features.js:getStoredFeaturePreferences]`: Stored JSON preferences are shallow-merged onto `features.json` defaults (`{ ...defaults, ...parsed }`), falling back to `features.json` defaults when `window.localStorage` is unavailable, empty, or contains malformed JSON.
- `[features.js:setFeatureEnabled]`: Feature values are always coerced to boolean via `Boolean(isEnabled)` prior to persistence.
- `[features.js:applyPreset]`: Guards preset lookup via `Object.hasOwn(PRESETS, presetKey)` and throws `Error('Unknown preset: ' + presetKey)` when `presetKey` is not an own key of `PRESETS`.
- `[features.js:FEATURE_DEFINITIONS]`: All 6 feature metadata definitions declare `default: true`, matching the 6 keys in `features.json`.

## Side Effects
- `[features.js:getStoredFeaturePreferences]`: Reads `window.localStorage.getItem(STORAGE_KEY)` and logs warnings via `console.warn` on read/parse failures.
- `[features.js:saveStoredFeaturePreferences]`: Writes `window.localStorage.setItem(STORAGE_KEY, JSON.stringify(newPreferences))`, dispatches `window.dispatchEvent(new CustomEvent(PREFERENCES_EVENT, { detail: newPreferences }))`, and logs warnings via `console.warn` on failure (also triggered by `[features.js:setFeatureEnabled]` and `[features.js:applyPreset]`).
- `[features.js:resetFeatures]`: Calls `window.localStorage.removeItem(STORAGE_KEY)` and dispatches `CustomEvent(PREFERENCES_EVENT, { detail: defaultFeaturesJson })` on `window`.
- `[features.js:useFeaturePreferences]`: Subscribes and unsubscribes `window` event listeners for `PREFERENCES_EVENT` and `'storage'` inside `useEffect`.

## Verification
- Run: `npm run lint && npm test`
