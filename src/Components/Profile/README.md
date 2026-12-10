# Profile

## Overview

Specialist profile and credential management modal (`NutritionistProfileModal`). Loads the active nutritionist's profile and assigned patient count via `authProvider.getNutritionistProfile` (or populates read-only environment metadata for `'super-admin'`) and submits contact updates and optional strength-validated password changes via `authProvider.updateNutritionistProfile`.

## Interface

- `[NutritionistProfileModal.jsx:NutritionistProfileModal]` — Named React component `({ open, onClose }) => JSX.Element` rendering a `useId()`-labeled Material UI v9 `Dialog` (`aria-labelledby={titleId}`, `Grid size={{ ... }}`) for viewing specialist identity metadata and updating autofill-annotated contact details (`firstname`, `lastname`, `phone`, `address`) and password credentials (`current-password`, `new-password`).

## Invariants

- `[NutritionistProfileModal.jsx:NutritionistProfileModal]` — Computes `isNutritionist` strictly as `permissions?.role === 'nutritionist'`, resolves `nutritionistId` as `permissions?.nutritionistId || identity?.id`, derives `isSuperAdmin = profileData.id === 'super-admin'`, renders `DialogTitle` with `component="div"` (`id={`${baseId}-header`}`) around `<Typography id={titleId} component="h2">`, sets `type="button"` on close controls, and labels the password-strength `<LinearProgress aria-label={...}>` and `successMsg` `<Alert role="status">`.
- `[NutritionistProfileModal.jsx:NutritionistProfileModal]` — When `open` is truthy and `nutritionistId` is absent, `'super-admin'`, or `'admin'`, skips remote profile loading, populates `'super-admin'` metadata (`assignedCount: 'Todos'`), renders an informational `Alert` (`profile.super_admin_env_notice`), disables all editable inputs and the save button (`inputsDisabled = saving || isSuperAdmin`), and returns early in `handleSave`.
- `[NutritionistProfileModal.jsx:handleSave]` — Allows specialists to save `firstname`, `lastname`, `phone`, and `address` updates without entering `currentPassword`; whenever trimmed `newPassword` or `confirmPassword` is non-empty, requires `newPassword === confirmPassword`, non-empty `currentPassword.trim()`, and `evaluatePasswordStrength(newPassword).score >= 40` (`../../Utils/cryptoUtils`).
- `[NutritionistProfileModal.jsx:NutritionistProfileModal]` — Keeps the institutional `email` `TextField` permanently `disabled` (excluded from update payloads) and passes `currentPassword: trimmedNewPassword ? currentPassword : undefined` and `newPassword: trimmedNewPassword || undefined` to `authProvider.updateNutritionistProfile`.

## Side Effects

- `[NutritionistProfileModal.jsx:NutritionistProfileModal]` — Reads React-Admin i18n, permission, identity, and notification contexts via `useTranslate()`, `usePermissions()`, `useGetIdentity()`, and `useNotify()`.
- `[NutritionistProfileModal.jsx:loadProfile]` — Triggered by `useEffect([open, nutritionistId, identity?.email])` when `open` is truthy for non-admin specialist IDs; awaits `authProvider.getNutritionistProfile(id)` (`../../Providers/authProvider`) and logs errors via `console.error`.
- `[NutritionistProfileModal.jsx:handleSave]` — Awaits `authProvider.updateNutritionistProfile(...)` (`../../Providers/authProvider`) for specialist profiles, dispatches `notify('profile.save_success', { type: 'success' })`, schedules a `1500` ms `setTimeout` calling `onClose()`, and logs errors via `console.error` (mapping `err.message === 'profile.current_password_invalid'` to a dedicated message).

## Verification

- Run: `npm run lint && npm test`
