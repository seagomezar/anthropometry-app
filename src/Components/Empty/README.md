# Empty

## Overview

Stateless empty-state placeholder component (`Empty`) for React-Admin resource views, rendering a localized message region alongside a `CreateButton` action.

## Interface

- `[Empty.jsx:Empty]` — Named React functional component `() => JSX.Element` generating `headingId = useId()` (`React.useId`) and rendering a `@mui/material` `Box` (`role="region"`, `aria-labelledby={headingId}`) with a localized `Typography` heading (`variant="h6"`, `component="h2"`, `id={headingId}`, `sx={{ mb: 2 }}`, `translate('myroot.empty')`) and a `react-admin` `<CreateButton />`.

## Invariants

- `[Empty.jsx:Empty]` — Generates a unique `useId()` heading ID per mounted instance so `aria-labelledby` never collides across co-rendered empty-state regions.

## Side Effects

- `[Empty.jsx:Empty]` — Reads React-Admin internationalization context via `useTranslate()` (`react-admin`) to localize `"myroot.empty"`.

## Verification

- Run: `npm test`
