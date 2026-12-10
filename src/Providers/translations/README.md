# translations

## Overview
English (`en.js`) and Spanish (`es.js`) React-Admin internationalization dictionaries combining upstream `ra-language-english` and `@blackbox-vision/ra-language-spanish` base messages with domain-specific Atelier Antropometría UI, authentication, somatotype profile classifications, clinical resource, physiological validation, guided tour, and CSV import copy.

## Interface
- `[en.js:en]`: Named export of the English translation dictionary spreading `englishMessages` (`ra-language-english`) and defining domain translation namespaces (`app`, `common`, `auth`, `features`, `measurement_show`, `user_show`, `nutritionist_show`, `results`, `somatotype`, `myroot`, `resources`, `user_list`, `measurement_list`, `nutritionist_list`, `referenced_somatotype_list`, `measurement_form`, `tour`, `profile`, `forgot_password`, `import_csv`, plus the refresh-token fallback key).
- `[es.js:es]`: Named export of the Spanish translation dictionary spreading `spanishMessages` (`@blackbox-vision/ra-language-spanish`) and defining the aligned Spanish domain translation namespaces.

## Invariants
- `[en.js:en]` / `[es.js:es]`: Mirror the same 20 top-level domain namespaces and aligned `resources.*` field keys (including `resources.physical_test.fields.cmj` and `legger`, `somatotype.profiles.*`, and `measurement_form.validation.*`), unifying application branding as `'Anthropometry Atelier'` (`en`) and `'Atelier Antropometría'` (`es`).

## Side Effects
- None

## Verification
- Run: `npm run lint && npm test`
