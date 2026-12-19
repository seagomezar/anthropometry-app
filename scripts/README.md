# scripts

## Overview
Node.js CLI utilities for repository operations and the 6-step AI code-review pipeline:
- `configure-features.mjs`: Inspects, enables, disables, resets, and applies module presets to `./src/config/features.json`.
- `apply-hasura-v1-migration.mjs`: Idempotent Hasura Cloud v1.0 schema & Row-Level Security migration helper.
- `review/`: Self-contained code review & QA toolkit (`checkI18n.mjs`, `diffAnalyzer.mjs`, `generateWalkthrough.mjs`, `runVisualQa.mjs`, `generateAudioReview.mjs`, `geminiClient.mjs`) covered by `review/reviewTooling.test.mjs`.

## Interface
- `[configure-features.mjs:--status]` (alias `-s`, or default when invoked with no CLI arguments): Prints current enabled/disabled status of all modules, available presets, and CLI usage, then exits with code `0`.
- `[configure-features.mjs:--enable]` (alias `-e <feature>`): Enables a single module key (`true`) in `../src/config/features.json`.
- `[configure-features.mjs:--disable]` (alias `-d <feature>`): Disables a single module key (`false`) in `../src/config/features.json`.
- `[configure-features.mjs:--preset]` (alias `-p <preset>`): Replaces `../src/config/features.json` with a named preset map (`all`, `clinical`, `somatotype_only`, or `minimal`).
- `[configure-features.mjs:--reset]`: Resets `../src/config/features.json` so all `AVAILABLE_FEATURES` keys revert to their `default` (`true`).
- `[configure-features.mjs:--help]` (alias `-h`): Prints status, presets, and CLI usage via `printStatus()`, then exits with code `0`.
- `[review/checkI18n.mjs]` (`npm run review:i18n`): Audits bilingual `es.js`/`en.js` key parity and unresolved static `translate(...)` references in `src/` (`--json`, `--strict`).
- `[review/generateWalkthrough.mjs]` (`npm run review:walkthrough`): Slices a git diff (default `origin/main..HEAD`, or `--base`/`--head`) into 4 architectural risk layers and renders `.reviews/walkthrough.html` (with SVG module impact graph + interactive checklist) and `.reviews/walkthrough.json`.
- `[review/runVisualQa.mjs]` (`npm run qa:visual`): Serves `dist/` offline, runs `cypress/visual/VisualQA.cy.js` across `mobile`/`tablet`/`desktop` in Instant Demo Mode, writes `.reviews/visual-qa/report.{md,html}`, and optionally runs a Gemini multimodal visual critic (`--critic`, `--rebuild`, `--strict`).
- `[review/generateAudioReview.mjs]` (`npm run review:audio`): Generates a grounded Spanish executive review script (`.reviews/audio/review-script.md`) and synthesizes `.reviews/audio/review-podcast.wav` via Gemini TTS (`--script-only`, `--enhance`, `--base`, `--head`, `--voice`).

## Invariants
- `[configure-features.mjs:AVAILABLE_FEATURES]`: Valid feature keys for `--enable`/`-e` and `--disable`/`-d` are strictly `user`, `measurement`, `nutritionist`, `referenced_somatotype`, `results_analytics`, and `pdf_export` (all `default: true`); missing or unknown keys exit with code `1`.
- `[configure-features.mjs:PRESETS]`: Valid preset keys for `--preset`/`-p` are strictly `all`, `clinical`, `somatotype_only`, and `minimal`; missing or unknown preset keys exit with code `1`.
- `[configure-features.mjs:args]`: Unrecognized CLI flags are rejected and terminate execution with exit code `1`.
- `[configure-features.mjs:readConfig]`: Falls back to mapping every `AVAILABLE_FEATURES` key to `default` (`true`) if `../src/config/features.json` does not exist or fails JSON parsing.
- `[configure-features.mjs:printStatus]`: Treats any feature whose value is not strictly `false` (`config[f.key] !== false`) as active.
- `[configure-features.mjs:--reset]`: Writes the fresh default map to disk without mutating the in-memory `currentConfig` variable used by subsequent flags in the same CLI invocation.

## Side Effects
- `[configure-features.mjs:readConfig]`: Performs synchronous filesystem reads (`fs.existsSync`, `fs.readFileSync`) against `../src/config/features.json` on startup and after argument processing.
- `[configure-features.mjs:writeConfig]`: Synchronously overwrites `../src/config/features.json` via `fs.writeFileSync` (UTF-8, 2-space indented JSON with trailing newline) on `--enable`/`-e`, `--disable`/`-d`, `--preset`/`-p`, or `--reset`.
- `[configure-features.mjs:printBanner]`: Writes ANSI-colored banners, status tables (via `printStatus`), and diagnostics to `stdout` (`console.log`) and `stderr` (`console.error`).
- `[configure-features.mjs:args]`: Reads `process.argv.slice(2)` at module top level and terminates the process via `process.exit(0)` or `process.exit(1)`.

## Verification
- Run: `npm test`
