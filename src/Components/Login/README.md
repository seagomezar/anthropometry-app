# Login

## Overview

Authentication entry screen (`LoginPage`) and companion password-recovery assistance dialog (`ForgotPasswordModal`) for the React-Admin frontend. Validates non-empty credentials client-side before delegating sign-in to React-Admin's `useLogin` hook and non-enumerating password assistance requests to `authProvider.requestPasswordAssistance`.

## Interface

- `[Login.jsx:LoginPage]` — Default-exported React component `() => JSX.Element` rendering the full-viewport (`100vh` / `100dvh`) login card with `useId()`-labeled username (`name="username"`, `autoComplete="username"`) and password (`name="password"`, `autoComplete="current-password"`) fields, password visibility toggle, inline error `Alert` (`aria-describedby`), and `ForgotPasswordModal` trigger.
- `[ForgotPasswordModal.jsx:ForgotPasswordModal]` — Named React component `({ open, onClose }) => JSX.Element` rendering a `useId()`-labeled Material UI `Dialog` (`aria-labelledby={titleId}`) that displays honest Clinic Administrator password-reset instructions (`role="status"`) upon institutional email submission (`name="email"`, `type="email"`, `autoComplete="email"`).

## Invariants

- `[Login.jsx:handleSubmit]` — Requires both `username.trim()` and `password.trim()` to be non-empty before invoking `login`; otherwise sets localized `errorMessage` and aborts submission.
- `[Login.jsx:handleSubmit]` — Trims `username` and `password` (`{ username: username.trim(), password: password.trim() }`) prior to calling `login` and unconditionally resets `setLoading(false)` inside `.finally(...)` regardless of whether `login` resolves or rejects.
- `[Login.jsx:LoginPage]` — Disables the username `TextField`, password `TextField`, and submit `Button` while `loading` is `true`, clears `errorMessage` on input edits, syncs `aria-invalid` and `aria-describedby` via `slotProps.htmlInput` (`autoCapitalize: 'none'`, `autoCorrect: 'off'`, `spellCheck: false`, `enterKeyHint: 'next'` / `'done'`), and sets `type="button"` on password-visibility and forgot-password buttons.
- `[ForgotPasswordModal.jsx:handleSubmit]` — Requires `email.trim()` to be non-empty before calling `authProvider.requestPasswordAssistance(email)`; resets `setLoading(false)` inside `finally` and transitions `submitted` to `true` without exposing whether an account exists.
- `[ForgotPasswordModal.jsx:handleReset]` — Clears `email`, `errorMsg`, and `submitted` state before invoking `onClose()`.
- `[ForgotPasswordModal.jsx:ForgotPasswordModal]` — Renders `DialogTitle` with `component="div"` (`id={`${baseId}-header`}`) around `<Typography id={titleId} component="h2">`, disables dialog inputs and action buttons while `loading` is `true`, sets `type="button"` on close/cancel controls, and replaces the email input and submit button with Administrator contact guidance (`role="status"`) once `submitted` is `true`.

## Side Effects

- `[Login.jsx:handleSubmit]` — Calls `login({ username: username.trim(), password: password.trim() })` via `react-admin`'s `useLogin()` hook to authenticate the user.
- `[Login.jsx:handleSubmit]` — Dispatches an error notification toast via `notify(msg, { type: 'error' })` (`useNotify()`) if `login` rejects.
- `[ForgotPasswordModal.jsx:handleSubmit]` — Awaits `authProvider.requestPasswordAssistance(email)` (`../../Providers/authProvider`) and reads localization via `useTranslate()`.
- `[ForgotPasswordModal.jsx:handleReset]` — Invokes the caller-supplied `onClose()` callback after resetting modal state.

## Verification

- Run: `npm run lint && npm test`
