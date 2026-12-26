# Technical Documentation — ContextClue

## 1. Repository Layout
- `src/App.jsx` — Hash-router shell (`#/`, `#/run`, `#/lab`, `#/methodology`), `React.lazy` boundary for `LabPage`, Quick Demo navigation state.
- `src/components/layout/AppShell.jsx` — Skip-to-content link (`IA-001` safe), sticky accessible header, main landmark, footer.
- `src/components/task/` — Shared 4-step form engine (`TaskWorkspace`, `FormField`, `StepProgress`, `ConstraintsPanel`, `ReviewStep`).
- `src/components/interruption/InterruptionOverlay.jsx` — Focus-trapped, scrollable controlled pause dialog with optional coordinator check and withdraw path.
- `src/components/recovery/ContextRecoveryPanel.jsx` — Mode B 3-zone recovery summary (max 2 actions).
- `src/components/trial/TrialRunner.jsx` — Shared Mode A/B session orchestrator, enforced 4-order counterbalancing, consent reset, reload flag, save-failure retry/backup.
- `src/components/evaluation/QuestionnaireForm.jsx` — Standardized 10-item SUS + 6-dimension Raw NASA-TLX (zero midpoint defaults).
- `src/pages/` — `HomePage`, `RunTaskPage`, `LabPage` (lazy-loaded with Recharts), `MethodologyPage`.
- `src/engine/` — Pure deterministic modules: `validation.js`, `events.js`, `capsuleEngine.js`, `changeEngine.js`, `trialEngine.js`, `scoring.js`, `studyEngine.js`, `csvExport.js`.
- `src/state/storage.js` — Versioned, schema-validated `localStorage` persistence with corrupt-history protection and idempotent saves.

## 2. State & Data Flow
- Practice form drafts live under `contextclue_v1_draft_S1` and `contextclue_v1_draft_S2` (strictly isolated from trial state).
- Active controlled trial lives under `contextclue_v1_active_session` (persists `liveEnv`, `capsule`, `events`, and flags `timingInvalidated: true` on reload).
- Completed/abandoned/incomplete/invalidated records live under `contextclue_v1_sessions` (validated with `validateSessionRecord` including recomputed SUS & Raw TLX scores).

## 3. Storage & Privacy
- `localStorage` is **device-, browser-, and origin-specific** — data stored on `http://127.0.0.1:5173` does **not** automatically sync to a deployed GitHub Pages URL.
- Zero external API calls, zero cookies, zero tracking, zero PII fields.

## 4. Security Controls
- React default text escaping everywhere (no `dangerouslySetInnerHTML`).
- RFC 4180 CSV export neutralizes leading whitespace and control characters before `=`, `+`, `-`, `@`.
- Full and `--omit=dev` `npm audit` report `0` vulnerabilities.

## 5. Build & Performance
- `vite.config.js` uses `base: './'` for clean relative asset loading on GitHub Pages subpaths.
- `LabPage` (and Recharts) is code-split via `React.lazy`, keeping initial JS around `315 kB` (gzip `~96 kB`) vs. `765 kB` pre-split.
