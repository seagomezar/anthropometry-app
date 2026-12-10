# Settings

## Overview

Module and feature-flag configuration modal (`FeatureSettingsModal`). Provides a Material UI `Dialog` for applying preset workspace configurations, toggling individual feature modules, and resetting preferences to defaults via `useFeaturePreferences` (`../../config/features`).

## Interface

- `[FeatureSettingsModal.jsx:FeatureSettingsModal]` — Named React component `({ open, onClose }) => JSX.Element` rendering a `React.useId()`-labeled Material UI `Dialog` (`aria-labelledby={titleId}`, `maxWidth="md"`, `fullWidth`) for applying quick presets, toggling `role="switch"` feature flags, and resetting defaults.

## Invariants

- `[FeatureSettingsModal.jsx:ICON_MAP]` — Maps six icon keys (`folder_shared`, `straighten`, `groups`, `biotech`, `analytics`, `picture_as_pdf`) to `@mui/icons-material` elements, falling back to `<SettingsIcon />` when `def.icon` is not present in `ICON_MAP`.
- `[FeatureSettingsModal.jsx:FeatureSettingsModal]` — Renders `DialogTitle` with `component="div"` (`id={`${baseId}-header`}`) around `<Typography id={titleId} component="h2">`, derives each feature card's active styling, status badge class (`badge-active` vs `badge-inactive`), and `.brass-toggle` `<input type="checkbox" role="switch">` `checked` state strictly from `isFeatureEnabled(def.key)` (`useFeaturePreferences()`), programmatically links each switch `id` to its `<Typography component="label" htmlFor={toggleId}>` and `aria-describedby={descId}`, and sets `type="button"` on preset/reset/accept/close controls.
- `[FeatureSettingsModal.jsx:FeatureSettingsModal]` — Supplies explicit `{ _: ... }` fallback strings on every `translate(...)` call (`useTranslate()`), including the localized checkbox `aria-label` (`translate('features.toggle_module', { module: featureTitle, _: ... })`).

## Side Effects

- `[FeatureSettingsModal.jsx:FeatureSettingsModal]` — Subscribes to `{ isFeatureEnabled, toggleFeature, applyPreset, reset, definitions, presets }` via `useFeaturePreferences()` (`../../config/features`) and localization via `useTranslate()` (`react-admin`).
- `[FeatureSettingsModal.jsx:FeatureSettingsModal]` — Invokes `applyPreset(key)`, `toggleFeature(def.key)`, and `reset()` from `useFeaturePreferences()` immediately upon user interaction without waiting for dialog dismissal.
- `[FeatureSettingsModal.jsx:FeatureSettingsModal]` — Invokes the caller-provided `onClose` callback when dismissing the `Dialog`, clicking the header close `IconButton`, or clicking the footer accept `Button`.

## Verification

- Run: `npm run lint && npm test`
