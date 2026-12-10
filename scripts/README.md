# scripts

## Overview
Node.js CLI tooling (`configure-features.mjs`) for inspecting, enabling, disabling, resetting, and applying module presets to the build-time/default feature configuration file (`../src/config/features.json`).

## Interface
- `[configure-features.mjs:--status]` (alias `-s`, or default when invoked with no CLI arguments): Prints current enabled/disabled status of all modules, available presets, and CLI usage, then exits with code `0`.
- `[configure-features.mjs:--enable]` (alias `-e <feature>`): Enables a single module key (`true`) in `../src/config/features.json`.
- `[configure-features.mjs:--disable]` (alias `-d <feature>`): Disables a single module key (`false`) in `../src/config/features.json`.
- `[configure-features.mjs:--preset]` (alias `-p <preset>`): Replaces `../src/config/features.json` with a named preset map (`all`, `clinical`, `somatotype_only`, or `minimal`).
- `[configure-features.mjs:--reset]`: Resets `../src/config/features.json` so all `AVAILABLE_FEATURES` keys revert to their `default` (`true`).
- `[configure-features.mjs:--help]` (alias `-h`): Prints status, presets, and CLI usage via `printStatus()`, then exits with code `0`.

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
