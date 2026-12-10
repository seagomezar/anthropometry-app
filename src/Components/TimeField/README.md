# TimeField

## Overview

React-Admin field component (`TimeField`) that reads a timestamp or `HH:MM[:SS]` wall-clock property from the current record context and renders it via `Intl.DateTimeFormat` (and `Temporal.PlainTime` when available) as a localized HTML `<time>` element, or renders a dash placeholder `<span>` when the value is absent, falsy, or not a valid time/date.

## Interface

- `[TimeField.jsx:TimeField]` — Named React component `({ source, locales = 'en-US', options = { hour: '2-digit', minute: '2-digit' } }) => JSX.Element` reading `record?.[source]` via `useRecordContext()` (`react-admin`) and rendering `<time className="time-field" dateTime={...} aria-label={...}>` when `record?.[source]` matches a wall-clock `HH:MM[:SS]` string (`WALL_CLOCK_TIME_RE`) or parses to a valid `Date`, or `<span className="placeholder" aria-label="No time available">—</span>` otherwise.

## Invariants

- `[TimeField.jsx:TimeField.propTypes]` — Declares `source` as `PropTypes.string.isRequired`, `locales` as optional `PropTypes.oneOfType([PropTypes.string, PropTypes.arrayOf(PropTypes.string)])`, and `options` as optional `PropTypes.object`.
- `[TimeField.jsx:WALL_CLOCK_TIME_RE]` / `[TimeField.jsx:formatWithIntl]` / `[TimeField.jsx:TimeField]` — Formats `HH:MM[:SS]` strings as location-agnostic local wall-clock times (`Temporal.PlainTime.from(...).toString(...)` when `globalThis.Temporal` is available or trimmed `HH:MM[:SS]` `dateTime`, formatted via `Intl.DateTimeFormat(locales, { ...options, timeZone: undefined })` with `'en-US'` fallback), guards `Date`/timestamp inputs with `if (rawValue)` and `if (!Number.isNaN(time.getTime()))` (`dateTime={time.toISOString()}`), and renders `'—'` (styled with `var(--vintage-ink-muted, #424843)` in `TimeField.css`) when `rawValue` is `0`, `''`, `null`, `undefined`, or unparseable.

## Side Effects

- `[TimeField.jsx:./TimeField.css]` — Imports `./TimeField.css` as a module-level stylesheet side effect; performs no runtime I/O, storage, or state mutations.

## Verification

- Run: `npm run lint && npm test`
