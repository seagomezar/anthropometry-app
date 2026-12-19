---
name: review-changes
description: >-
  Structured 6-step AI code review workflow for Atelier Antropometría (large diffs,
  swarm merges, or pre-push audits). Use when the user asks to review changes, audit a PR,
  slice a large diff, run visual QA, generate a repo walkthrough, or create an audio review.
---

# Review Changes — 6-Step Layered Audit (Atelier Antropometría)

Use this workflow instead of reading large diffs linearly. It slices any git range (default `origin/main..HEAD`) across architectural risk layers, test coverage, visual QA, and multimodal outputs.

## Step 1: Slice the Diff & Generate Interactive Walkthrough
1. Run the walkthrough & diff slicer against the target range (default `origin/main..HEAD`):
   ```powershell
   npm run review:walkthrough
   ```
   Pass `--base <ref> --head <ref>` to target a specific branch or commit range, or `--json` for machine-readable layer data.
2. Inspect `.reviews/walkthrough.json` (or `.reviews/walkthrough.html` for the user) to obtain:
   - One-line summaries per changed file.
   - Risk-layered grouping:
     - **Layer 1 (Critical — Clinical & Security):** `retultsProvider.js`, `authProvider.js`, `cryptoUtils.js`, `workers/auth-gateway/`, `vite.config.js`.
     - **Layer 2 (High — Data, State & i18n):** `demoDataProvider.js`, `dataProvider.js`, `features.js`, `src/Providers/translations/`.
     - **Layer 3 (Medium — UI, Charts, PDF & Voice):** `src/Components/`, `src/theme/`, `index.html`.
     - **Layer 4 (Verification — Tests, Scripts & CI):** `*.test.*`, `cypress/`, `scripts/`, `.github/`.

## Step 2: Run Deterministic Quality & i18n Gates
Run these checks before deep manual review:
```powershell
npm run lint
npm test
npm run review:i18n
```
- Flag any `translate('...')` key missing from `es.js` or `en.js`.
- Check `TESTING.md` to confirm whether touched modules have unit, PBT, or E2E coverage and identify untested risk areas.

## Step 3: Parallel Multi-Axis Agent Audit
For medium/large diffs (>5 files or >300 lines), invoke specialized subagents in parallel scoped strictly to the touched files in the relevant layers:
- `code-reviewer`: Correctness, React 19 / MUI v9 patterns, ISAK math regressions, dead code.
- `security-auditor`: Only when Layer 1 or Layer 2 files changed (auth, RLS, PBKDF2/HMAC, env leakage, worker JWT).
- `accessibility-auditor`: Only when Layer 3 UI/CSS/modal/table files changed (touch targets >= 44–48px, ARIA labels, contrast, keyboard focus).
- `test-engineer`: Verify edge cases and check whether new behavior is backed by Vitest / PBT / Cypress assertions.

## Step 4: Multi-Viewport Visual QA (UI Changes)
When any file in `src/Components/`, `src/theme/`, or `index.html` changed:
```powershell
npm run qa:visual
```
- This launches the app in zero-network **Instant Demo Mode**, runs automated DOM geometry checks (overflow, touch targets, nested Datagrid scrollbars, SVG bounds, console errors) across `mobile (390x844)`, `tablet (768x1024)`, and `desktop (1440x900)`, and captures screenshots into `.reviews/visual-qa/screenshots/`.
- Pass `--critic` to also run the multimodal Gemini visual critic over the captured screenshots (uses Node HTTP + `.env` `GEMINI_API_KEY`, not `gemini-api.exe`).
- Inspect `.reviews/visual-qa/report.md` and `.reviews/visual-qa/report.html` (or read flagged screenshots directly with `read_file`).

## Step 5: Audio / Podcast Review (Optional for Large Merges)
When reviewing a large release or swarm merge asynchronously:
```powershell
npm run review:audio
```
- Generates an executive Spanish narration script (`.reviews/audio/review-script.md`) and synthesizes `.reviews/audio/review-podcast.wav` via `gemini-3.8-flash-tts` with disk caching in `.reviews/audio/cache/`.
- Pass `--script-only` to generate the narration script without invoking TTS.

## Step 6: Deliver Actionable Findings
Synthesize findings ordered by severity (`CRITICAL`, `HIGH`, `MEDIUM`, `LOW`) with exact `file:line` references, link the generated artifacts (`.reviews/walkthrough.html`, `.reviews/visual-qa/report.html`, `.reviews/audio/review-podcast.wav`), and list concrete follow-ups before approving or pushing.
