# Changelog

All notable changes to this project will be documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project intends to adhere to [Semantic Versioning](https://semver.org/spec/v2.0.0.html) once releases begin.

## [1.1.0] - 2026-12-27

Merged to `main` from approved branch `feat/research-grade-v1.1` (`8327861`) and tagged `v1.1.0`. Includes all `RG-01`–`RG-10` research-grade enhancements plus two manual-acceptance fixes:

- Fixed `.interruption-backdrop[hidden]` CSS override, `.dialog-backdrop` `z-index` inversion (`200 → 400`), and `requestAnimationFrame` focus restoration in `ExitSessionDialog.jsx`.
- Moved focused `role="alert"` inline directly above **Save Questionnaire & Session**, named missing SUS item numbers, wrapped `onComplete` in `try/catch`, and scrolled to top on save success/failure.
- **Verification:** `74/74` automated tests passing across `17` suites, `0` ESLint errors/warnings, `0` npm vulnerabilities, and user-reported manual acceptance walkthrough **PASS** (two synthetic `TEST1` acceptance sessions forming one software-testing pair — **not** genuine participant research data). Genuine pilot and formal studies remain pending.

### Added / Changed (`RG-01`–`RG-10`)

- **RG-01 (Active Secondary Task):** Added matched 2-variant coordinator-message micro-task (`src/data/interruptions.js`: `V1` for Trial 1, `V2` for Trial 2) with 2 lookup items + `"Not sure"`, no embedded answer cues, required submission in Pilot/Formal (accuracy not required to return), and separate `secondaryTask` telemetry.
- **RG-02 (Checkpoint Enforcement):** Added pre-interruption `checkpointGuard` in Pilot/Formal with neutral inline feedback directing to `USD 200` (zero policy leak) and blocking Next Step from racing past the interruption.
- **RG-03 (Recovery UX Refinement):** Added collapsible `<details>` step summary, non-color-only `.field-recovery-anchor` label on jumped `unitCost`, and `Show Recovery Summary` reopen button in Mode B trial bar. Mode A `ConstraintsPanel` untouched.
- **RG-04 (Telemetry):** Preserved primary metric definitions unchanged; added secondary-task accuracy and latency to validation, Lab summary table, CSV, and JSON exports.
- **RG-05 (Accessibility Hardening):** Extracted `ExitSessionDialog.jsx` (`Tab`/`Shift+Tab` focus trap, `Escape`, scroll lock, focus restore, 3 choices, `role="alert"` errors). Kept `InterruptionOverlay` mounted with `paused={confirmEndOpen}` so cancelling exit preserves timer, responses, and variant.
- **RG-06 / RG-07 / RG-08 (Protocol Isolation & Exports):** Bumped `PROTOCOL_VERSION` to `'1.2'`, retained `SUPPORTED_PROTOCOL_VERSIONS = Set(['1.1', '1.2'])`, isolated counterbalancing/duplicates/Lab/exports by `protocolVersion`, defaulted exports to active filter + protocol version, and added separate `Backup All CSV` and `Export Legacy v1.1 Backup` buttons.
- **RG-09 (Package & CI Hygiene):** Bumped `package.json` and `package-lock.json` to `1.1.0`; updated `.github/workflows/deploy-pages.yml` to `node-version: '24'` with runtime version logging.
- **RG-10 (Academic Docs):** Added `docs/RESEARCH_ENHANCEMENT_AUDIT.md`, `docs/PROTOCOL_CHANGELOG.md`, `docs/EXPERIMENTAL_VALIDITY.md`, and updated `TEST_REPORT.md`, `AUDIT_REPORT.md`, `PROGRESS.md`, and `VIVA_GUIDE.md`.

## [1.0.0] - 2026-12-26

Final approved release merged to `main` from `feat/milestone-8-release-preparation` (`349a539`).

### Added / Fixed (Final Targeted Hardening — `FINAL-01`–`FINAL-04`)

- **FINAL-01:** Visible `role="alert"` error message (`cleanupWarning`) and `Retry Withdrawal` flow when active-session deletion throws during withdrawal.
- **FINAL-02:** Direct `localStorage.removeItem` deletion verification in `removeStoredKey` independent of write-availability probes; handles `unavailable` and `remove_failed` honestly without confirming unverified withdrawal.
- **FINAL-03:** Strict `validateSessionRecord` requirement that `status: 'completed'` records contain a completed questionnaire (`questionnaire.status === 'completed'`) with valid SUS & Raw NASA-TLX data, while allowing `incomplete`, `abandoned`, and `invalidated` records without completed questionnaires.
- **FINAL-04:** Checks restored `active_session.trialId` against finalized evaluation history to prevent reopening an already-saved trial/questionnaire and warns if stale key cleanup fails.
- Added `src/test/finalHardening.test.jsx` (`64/64` tests passing across `16` suites).
- User-reported manual acceptance walkthrough completed for Mode A, Mode B, Context Recovery Panel, questionnaires, Evaluation Lab, and browser checks with no issues observed. Demo records remain strictly excluded from formal research findings.

## [Unreleased]

### Added

- Initialized local Git repository on branch `main`.
- Added `.gitignore` covering secrets, `.env` files, dependencies, Python/Node build artifacts, caches, logs, local databases, OS metadata, IDE files, and generated test artifacts (e.g., `playwright-report/`, `test-results/`, Cypress screenshots/videos; `docs/TEST_REPORT.md` remains tracked).
- Created project governance and documentation scaffolding:
  - `README.md`
  - `AGENTS.md`
  - `PROGRESS.md`
  - `CHANGELOG.md`
  - `docs/REQUIREMENTS.md`
  - `docs/ARCHITECTURE.md`
  - `docs/HCI_EVALUATION.md`
  - `docs/TEST_REPORT.md`
  - `docs/AUDIT_REPORT.md`
  - `docs/audits/01_INITIAL_WORKSPACE_AUDIT.md`
- Completed Milestone 1 planning and architecture documentation (no application code or dependencies installed):
  - `docs/PROJECT_SPECIFICATION.md`
  - `docs/HCI_SYLLABUS_MAPPING.md`
  - `docs/SYSTEM_ARCHITECTURE.md`
  - `docs/USER_JOURNEY_AND_INTERACTION_FLOW.md`
  - `docs/UI_UX_DESIGN_SPECIFICATION.md`
  - `docs/DATA_MODEL.md`
  - `docs/USABILITY_EVALUATION_PLAN.md`
  - `docs/DEVELOPMENT_ROADMAP.md`
  - `docs/ACCEPTANCE_CRITERIA.md`
  - `docs/audits/02_MILESTONE_1_PLANNING_AUDIT.md`

### Changed

- Updated `.gitignore` to exclude project-local `.tools/`, `.npm-cache/`, and `.tmp/`.

### Added (Milestone 2 — `feat/milestone-2-foundation`)

- Scaffolded minimal React 19 + Vite 6 + ESLint 9 + Vitest 3 application inside `D:\ContextClue` with project-local `.npmrc` cache on `D:`.
- Added calm, accessible CSS design system (`src/styles/tokens.css`, `global.css`, `components.css`) with WCAG AA tokens, `:focus-visible`, and `prefers-reduced-motion`.
- Added reusable UI components (`Button`, `NoticeBanner`, `StatusTag`, `EmptyState`, `AppShell`) and 4-route hash navigation (`HomePage`, `RunTaskPage`, `LabPage`, `MethodologyPage`).
- Added storage/engine/scenario stubs (`src/state/storage.js`, `src/engine/index.js`, `src/data/scenarios.js`) and smoke tests (`src/test/App.test.jsx`).
- Added `docs/audits/03_MILESTONE_2_FOUNDATION_AUDIT.md`.
- Added repeatable project-local scripts `start-dev.cmd` and `start-verify.cmd` (auto-configures `D:\ContextClue\.tools\node`, `.npm-cache`, and `.tmp`).
- Added 6 verified headless Chrome screenshots in `docs/screenshots/`.
- Upgraded dev dependencies `vitest` (`^3.2.0` → `^5.1.2`) and `jsdom` (`^26.1.0` → `^31.3.0`) with zero `--force`; resolved all 5 dev-only vulnerabilities (`npm audit` and `npm audit --omit=dev` both report `0 vulnerabilities`).
- Fixed Vite watcher `EBUSY` crash (`server.watch.ignored` for `.tools`, `.npm-cache`, `.tmp`, `docs`) and narrow-viewport header/card wrapping in `src/styles/components.css`, `src/styles/global.css`, and `src/pages/RunTaskPage.jsx`.

### Added (Milestone 3 — `feat/milestone-3-task-workspace`)

- Implemented dual structurally matched 4-step synthetic scenarios `S1` (Conference Travel Request) and `S2` (Equipment Procurement Request) in `src/data/scenarios.js`.
- Implemented shared form engine (`TaskWorkspace`, `StepProgress`, `FormField`, `ConstraintsPanel`, `ReviewStep`, `ConfirmDialog`), pure validation engine (`src/engine/validation.js`), and interaction event interface (`src/engine/events.js`).
- Upgraded `src/state/storage.js` with full schema/shape validation, version checks, corrupt/unavailable/quota error handling, and per-scenario draft isolation (`IA-004`).
- Fixed skip-to-content link hash routing interference (`IA-001`) with regression test.
- Added `storage.test.js`, `validation.test.js`, and `TaskWorkspace.test.jsx` (`14/14` tests passing).
- Reconciled `resumptionLagMs` / `recoveryNavTimeMs` (`IA-002`), corrected illustrative SUS score `82.5 → 77.5` (`IA-003`), hardened `start-dev.cmd`/`start-verify.cmd` with `pushd`/`popd` (`IA-005`), and updated governance docs (`IA-006`).
- Added `docs/audits/04_MILESTONE_3_TASK_WORKSPACE_AUDIT.md` and 4 Milestone 3 screenshots in `docs/screenshots/`.
- Resolved independent audit regressions `IA-007`–`IA-012`: write-failure retry loop (`TaskWorkspace.jsx`), strict submitted-draft validation (`storage.js`), active scenario restore + reload counting + in-memory fallback (`RunTaskPage.jsx`), modal focus trap + focus restoration (`ConfirmDialog.jsx`), real calendar date validation (`validation.js`), and failed deletion handling (`TaskWorkspace.jsx`).
- Added matched `USD 200` initial quote, `field_commit` checkpoint spec, and `EVENT_CATEGORIES` / `isTaskProgressEvent` contracts for Milestone 4 readiness, plus 8 regression tests (`22/22` total passing).
- Finalized M3 audit fixes `IA-013`–`IA-015`: preserved active draft on failed deletion, reconciled dirty in-memory drafts over stale persisted records, and required `isValid && didChange && isUserInitiated` for valid task-progress events (`23/23` tests passing).

### Added (Milestone 4 — `feat/milestone-4-context-recovery`)

- Implemented deterministic pure engines: `src/engine/capsuleEngine.js` (deep frozen snapshot), `src/engine/changeEngine.js` (idempotent `220 → 180` mutation & diff detection), and `src/engine/trialEngine.js` (explicit trial state machine & monotonic duration math).
- Implemented `InterruptionOverlay` (hides/`inert`s background form, timed pause, synthetic check, idempotent return), 3-zone Mode B `ContextRecoveryPanel` (max 2 actions, focuses impacted field without auto-editing), and shared `TrialRunner` reusing `TaskWorkspace`.
- Added unit & integration tests `src/test/m4Engines.test.js` and `src/test/TrialRunner.test.jsx` (`29/29` total passing).
- Added `docs/audits/05_MILESTONE_4_CONTEXT_RECOVERY_AUDIT.md` and Milestone 4 screenshots in `docs/screenshots/`.

### Added (Milestone 5 — `feat/milestone-5-evaluation-lab`)

- Installed approved `recharts` dependency (`0` npm vulnerabilities).
- Implemented `src/engine/studyEngine.js`, `src/engine/scoring.js`, and `src/engine/csvExport.js` (RFC 4180 + formula-injection protection incl. leading whitespace & control chars).
- Extended `src/state/storage.js` with validated Evaluation Lab session persistence (`loadEvaluationSessions`, `saveEvaluationSession`, `deleteEvaluationSession`, `clearAllEvaluationSessions`).
- Implemented `src/components/evaluation/QuestionnaireForm.jsx`, upgraded `src/pages/LabPage.jsx` with Recharts comparisons + accessible tables + session filters + honest empty state, and wired `TrialRunner.jsx` for Demo/Pilot/Formal session setup, consent, and completion persistence.
- Added `scoring.test.js`, `csvExport.test.js`, `studyEngine.test.js`, and `EvaluationLab.test.jsx` (`40/40` total passing).
- Added `docs/audits/06_MILESTONE_5_EVALUATION_LAB_AUDIT.md`.

### Added (Milestone 6 — `feat/milestone-6-polish`)

- Resolved `M5-002`: implemented `computePostInterruptionMetrics` in `src/engine/trialEngine.js` deriving `postInterruptionConstraintErrors` and `unnecessaryInteractions` from deduplicated trial events (returns `null` when unmeasurable or invalidated); added `src/test/m6Metrics.test.js` (`43/43` tests passing).
- Resolved `M5-001`: lazy-loaded `LabPage` (Recharts) via `React.lazy` + `<Suspense>` in `src/App.jsx`, reducing initial JS chunk from `765.79 kB` to `302.38 kB` (`−60.5%`, zero Vite chunk warnings).
- Polished `HomePage.jsx` with calm research product layout and one-click Mode B / Mode A Quick Demo launches (strictly excluded from formal study stats).
- Added `docs/audits/07_MILESTONE_6_RESEARCH_READINESS_AUDIT.md` and 5 Milestone 6 screenshots in `docs/screenshots/`.

### Added (Milestone 7 — `feat/milestone-7-audit-remediation`)

- Remediated all 12 independent audit findings `IA-016`–`IA-027` and bumped `PROTOCOL_VERSION` to `1.1`.
- Enforced 4-order counterbalancing (`getNextRequiredTrial`), rejected same-scenario pairs, preserved corrupt session history on save failure, added Retry + JSON backup on save failure, added recomputed SUS/TLX validation, switched paired stats to identical matched subsets, added changed-policy-only error tracking + event-log JSON export, hardened `InterruptionOverlay` (focus trap, scrollable, withdraw action), added participant briefing & consent reset, added Quick Demo conflict handling, validated `ContextCapsule` step states, made `.npmrc` portable (`cache=.npm-cache`), and stabilized lazy `LabPage` tests.
- Added `src/test/m7Audit.test.jsx` (`50/50` ×2 consecutive Vitest runs passing).
- Added `docs/audits/08_MILESTONE_7_INDEPENDENT_AUDIT_REMEDIATION.md`.

### Added (Milestone 8 — `feat/milestone-8-release-preparation`)

- Configured `base: './'` in `vite.config.js` and manual `.github/workflows/deploy-pages.yml` for GitHub Pages subpath readiness.
- Added `src/test/m8EndToEnd.test.jsx` (`52/52` ×2 consecutive Vitest runs passing after clean `npm ci`).
- Added 5 research protocol documents (`docs/research/`) and 9 academic documentation files (`FINAL_PROJECT_REPORT.md`, `TECHNICAL_DOCUMENTATION.md`, `ALGORITHM_EXPLANATION.md`, `USER_MANUAL.md`, `DEMO_GUIDE.md`, `VIVA_GUIDE.md` with 52 Q&As, `PRESENTATION_OUTLINE.md`, `HCI_CONCEPTS_EXPLAINED.md`, `LIMITATIONS_AND_FUTURE_WORK.md`).
- Added `docs/audits/09_FINAL_PROJECT_AUDIT.md` with full `IA-001`–`IA-027` traceability matrix and refreshed `README.md`.
- Applied final release-candidate corrective patch (`RC-001`–`RC-009`): standardized `USD 200` checkpoint enforcement, 3-choice withdrawal dialog, comprehensive active-session validation & recovery screen, Quick Demo conflict handling, mounted `TrialRunner` across surface switches, strict status-specific record validation, canonical idempotent saves + ambiguous duplicate rejection, honest cleanup failure warnings, and explicit `errorCode` validation telemetry (`60/60` ×2 Vitest runs passing).

### Removed

- None.
