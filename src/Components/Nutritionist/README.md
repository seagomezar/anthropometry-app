# Nutritionist

## Overview

React-Admin CRUD and profile inspection package for nutritionist specialist accounts (`nutritionist` resource). Provides PBKDF2-hashed specialist creation, optional administrator password-reset editing, responsive localized directory listing, and detail views for specialist contact and account metadata.

## Interface

- `[NutritionistCreate.jsx:NutritionistCreate]`: Named export component `(props)` forwarded to React-Admin `<Create component="div" transform={transform} {...props}>`; renders a MUI v9 `<Grid size={{ ... }}>` `<SimpleForm>` with localized `firstname` (`autoComplete="given-name"`), `lastname` (`autoComplete="family-name"`), `email` (`type="email"`, `autoComplete="email"`, `inputMode="email"`), `phone` (`type="tel"`, `autoComplete="tel"`, `inputMode="tel"`), `address` (`multiline`, `autoComplete="street-address"`), and `password` (`PasswordInput`, `autoComplete="new-password"`) inputs.
- `[NutritionistEdit.jsx:NutritionistEdit]`: Named export component `(props)` forwarded to React-Admin `<Edit component="div" mutationMode="pessimistic" transform={transform} {...props}>`; renders `<SimpleForm validate={validateForm}>` with `firstname`, `lastname`, `email` (`type="email"`), `phone` (`type="tel"`), `address` (`multiline`), and optional password-reset fields `new_password` and `confirm_password` (`PasswordInput`, `autoComplete="new-password"`).
- `[NutritionistList.jsx:NutritionistList]`: Zero-prop named export component `()` rendering React-Admin `<List filters={nutricionistaFilters} component="div">` with localized `firstname@_ilike` search (`inputMode="search"`) and responsive `<SimpleList linkType="show">` (`sm` and down) vs keyboard-scrollable `<Datagrid rowClick="show">` (`role="region"`, `tabIndex={0}`: `id`, `firstname`, `lastname`, `email`, `phone`, `address`, `created_at`, `updated_at`, `EditButton`, `DeleteButton`).
- `[NutritionistShow.jsx:NutritionistShowLayout]`: Zero-prop named export component `()` consuming an active React-Admin `RecordContext` to render `NutritionistHeader` and `<SimpleShowLayout>` (`firstname`, `lastname`, `email`, `phone`, `address`, `created_at`, `updated_at`).
- `[NutritionistShow.jsx:NutritionistShow]`: Zero-prop named export component `()` rendering React-Admin `<Show component="div">` wrapping `<NutritionistShowLayout />`.

## Invariants

- `[NutritionistCreate.jsx:NutritionistCreate]`: Enforces React-Admin `required()` validation (`validate={required()}`) on `firstname`, `lastname`, `email`, and `password`; `[NutritionistCreate.jsx:transform]` hashes non-empty `payload.password` via `hashPassword` (`../../Utils/cryptoUtils`) before persisting; `CleanFormControl` root slots strip legacy `InputProps`/`inputProps`/`InputLabelProps` props for MUI v9 compatibility.
- `[NutritionistEdit.jsx:validateForm]` / `[NutritionistEdit.jsx:transform]`: Whenever `new_password` or `confirm_password` is non-empty, requires `values.new_password === values.confirm_password`; `transform(data)` always deletes `new_password` and `confirm_password`, and hashes trimmed non-empty `new_password` into `payload.password` via `hashPassword` (preserving the existing stored password when left blank).
- `[NutritionistList.jsx:NutritionistList]`: Uses localized always-on filter `source="firstname@_ilike"` (`translate("ra.action.search", { _: "Buscar" })`) and switches between `<SimpleList linkType="show">` and `<Datagrid rowClick="show">` at `theme.breakpoints.down("sm")`.
- `[NutritionistShow.jsx:NutritionistHeader]`: Guards against missing `RecordContext` via `if (!record) return null;`.

## Side Effects

- `[NutritionistCreate.jsx:NutritionistCreate]`: Hashes `password` via Web Crypto / PBKDF2 `hashPassword` (`../../Utils/cryptoUtils`), submits React-Admin `create` mutations via `dataProvider`, renders `<Separator />` (`../Separator/Separator`), and resolves i18n strings via `useTranslate()`.
- `[NutritionistEdit.jsx:NutritionistEdit]`: Queries the current record (`dataProvider.getOne`), hashes optional `new_password` via `hashPassword` (`../../Utils/cryptoUtils`), submits pessimistic `dataProvider.update` mutations on form save, renders `<Separator />` (`../Separator/Separator`), and resolves i18n strings via `useTranslate()`.
- `[NutritionistList.jsx:NutritionistList]`: Queries paginated/sorted records (`dataProvider.getList`) with filter `firstname@_ilike`, subscribes to viewport breakpoints via `useMediaQuery`, triggers `dataProvider.delete` via `DeleteButton`, and navigates via `CreateButton`, `EditButton`, `rowClick="show"`, and `linkType="show"`.
- `[NutritionistShow.jsx:NutritionistShow]`: Queries a single record (`dataProvider.getOne`) to populate `RecordContext` for `NutritionistShowLayout` and `NutritionistHeader`, and resolves i18n strings via `useTranslate()`.

## Verification

- Run: `npm run lint && npm test`
