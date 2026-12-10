# Tour

## Overview

Guided 6-step onboarding modal (`AtelierTour`) introducing core workflows of the anthropometry workspace and persisting user completion state in `localStorage` under `TOUR_STORAGE_KEY`.

## Interface

- `[AtelierTour.jsx:TOUR_STORAGE_KEY]` — Named string constant `'atelier_tour_completed'` identifying the `localStorage` key used for onboarding completion state.
- `[AtelierTour.jsx:AtelierTour]` — Named React component `({ open, onClose, isAutomatic = false }) => JSX.Element` rendering a `useId()`-labeled 6-step localized Material UI `Dialog` (`aria-labelledby={titleId}`) tour.

## Invariants

- `[AtelierTour.jsx:AtelierTour]` — When `open` transitions to a truthy value (`useEffect([open])`), resets `currentStep` to `0` and initializes `dontShowAgain` to `localStorage.getItem(TOUR_STORAGE_KEY) === 'true'`; renders `DialogTitle` with `component="div"` (`id={`${baseId}-header`}`), labels the progress `<LinearProgress aria-label={...}>`, and renders `step.highlights` inside `<Box component="ul" role="list">`.
- `[AtelierTour.jsx:handleNext]` — Bounds `currentStep` to `[0, 5]` (`steps.length === 6`): increments `currentStep` while `currentStep < totalSteps - 1` and invokes `handleFinish()` on the final step; `[AtelierTour.jsx:handlePrevious]` decrements `currentStep` only when `currentStep > 0`; pagination indicator `<Box component="button" type="button">` buttons (`>= 28x28px`, `36x36px` on `@media (pointer: coarse)`, `aria-current="step"` on active step, reduced-motion-safe pill width transition) allow direct step selection in `[0, 5]` via `onClick={() => setCurrentStep(index)}`.
- `[AtelierTour.jsx:handleFinish]` / `[AtelierTour.jsx:handleSkip]` — Both `handleFinish` and `handleSkip` (bound to `Dialog` `onClose` and the header close button) persist completion to `localStorage` whenever `dontShowAgain || isAutomatic` is truthy so dismissing an auto-opened initial tour prevents repeated popups, while closing a manually opened tutorial without checking `dontShowAgain` preserves existing state; both unconditionally call `onClose()`.

## Side Effects

- `[AtelierTour.jsx:AtelierTour]` — Reads `localStorage.getItem(TOUR_STORAGE_KEY)` inside `useEffect` whenever `open` becomes truthy and resolves i18n strings via `useTranslate()`.
- `[AtelierTour.jsx:handleFinish]` / `[AtelierTour.jsx:handleSkip]` — Call `localStorage.setItem(TOUR_STORAGE_KEY, 'true')` when `dontShowAgain || isAutomatic` is truthy, then invoke `onClose()`.

## Verification

- Run: `npm run lint && npm test`
