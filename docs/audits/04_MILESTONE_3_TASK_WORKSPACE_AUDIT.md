# Audit 04 — Milestone 3 Dual Task Scenarios, Shared Form Engine & Mode A Baseline

- **Date:** 2026-12-26
- **Branch:** `feat/milestone-3-task-workspace` (branched from `main` `7c0697c`)
- **Baseline Tag Preserved:** `v0.0.1` → `b8e5f5aebc3383acd6d567d26c32616b67c9ee7b`
- **Scope:** Independent audit remediation (`IA-001`–`IA-006`), `S1` & `S2` 4-step workflows, shared form engine, validation, schema-validated draft persistence, fair Mode A baseline, and future Milestone 4/5 interfaces. No Interruption Simulator, Context Capsule, Change-Awareness Engine, Recovery Panel, or SUS/TLX analytics implemented yet.

## 1. Independent Audit Findings Remediation (`IA-001`–`IA-006`)

| ID | Finding | Resolution | Verification |
|---|---|---|---|
| `IA-001` | Skip-to-content link could interfere with hash routing | `handleSkipLink` calls `event.preventDefault()`, focuses `#main-content`, and scrolls to top without mutating `window.location.hash` | **PASS** (regression test in `src/test/App.test.jsx`) |
| `IA-002` | `resumptionLagMs` needed equivalent task-progress action in both modes | Redefined `resumptionLagMs = firstCorrectActionAt - resumedAt` using an equivalent task-progress action in both modes; Mode B recovery jump/focus/dismiss tracked separately as `recoveryNavTimeMs` across `DATA_MODEL.md`, `USABILITY_EVALUATION_PLAN.md`, `SYSTEM_ARCHITECTURE.md`, `ACCEPTANCE_CRITERIA.md`, `LabPage.jsx`, and `MethodologyPage.jsx` | **PASS** |
| `IA-003` | Illustrative SUS score in `DATA_MODEL.md` showed `82.5` instead of `77.5` | Corrected to `77.5` (`31 × 2.5`) and labeled sample record explicitly as an illustrative schema example (not collected data) | **PASS** |
| `IA-004` | Storage helper needed actual schema & shape validation | Implemented `validateDraftShape`, `loadScenarioDraft`, `saveScenarioDraft`, `writeStoredJson`, `removeStoredKey` handling corrupt JSON, invalid shapes, unsupported versions, scenario mismatch, unavailable storage, and write failures | **PASS** (5 unit tests in `src/test/storage.test.js`) |
| `IA-005` | Startup scripts should establish working directory from their own location | Added `pushd "%ROOT%"` / `popd` and clean exit codes in `start-dev.cmd` and `start-verify.cmd` | **PASS** |
| `IA-006` | Reconcile stale docs with implemented status | Updated `README.md`, `PROGRESS.md`, `CHANGELOG.md`, `docs/TEST_REPORT.md`, `docs/AUDIT_REPORT.md`, and `docs/ACCEPTANCE_CRITERIA.md` | **PASS** |

## 2. Scenario Parity Matrix (`S1` vs `S2`)

> **Equivalence Note:** Both scenarios share identical structural complexity. Approximate **experimental equivalence** is not claimed until a pre-study pilot evaluation (`n = 2–4`) is conducted.

| Dimension | `S1` — Conference Travel Request | `S2` — Equipment Procurement Request |
|---|---|---|
| Steps | 4 (`Trip Details`, `Transport & Lodging`, `Budget & Justification`, `Review & Submit`) | 4 (`Item Details`, `Vendor & Quantity`, `Budget & Justification`, `Review & Submit`) |
| Total fields | `11` (`10` required, `1` optional) | `11` (`10` required, `1` optional) |
| Step 1 fields | `text` (req), `text` (req), `date` (req + cutoff) | `text` (req), `text` (req), `date` (req + cutoff) |
| Step 2 fields | `select` (3 opts, req), `text` (req), `number` (`1–14`, int, req) | `select` (3 opts, req), `text` (req), `number` (`1–14`, int, req) |
| Step 3 fields | `number` (`unitCap`, req), `number` (`totalCap` & `>= qty × unitCost`, req), `textarea` (`minLength: 20`, req) | `number` (`unitCap`, req), `number` (`totalCap` & `>= qty × unitCost`, req), `textarea` (`minLength: 20`, req) |
| Step 4 fields | `checkbox` (req), `textarea` (optional) | `checkbox` (req), `textarea` (optional) |
| Decisions & navigation | Same Previous / Next / Review / Edit / Discard flow | Same Previous / Next / Review / Edit / Discard flow |
| Current constraints panel | Identical sticky/stacked reference panel | Identical sticky/stacked reference panel |
| Future M4 checkpoint | `stepIndex: 2`, `afterFieldId: 'unitCost'` | `stepIndex: 2`, `afterFieldId: 'unitCost'` |
| Future M4 env mutation | `unitCap: 220 → 180` | `unitCap: 220 → 180` |

## 3. Verification Results

| Check | Status | Evidence |
|---|---|---|
| ESLint (`npm.cmd run lint`) | **PASS** | `0` errors, `0` warnings (exit `0`) |
| Automated tests (`npm.cmd test`) | **PASS** | `vitest v5.1.2`: `4` test files passed, **`14 passed (14)`** in `1.22s` (exit `0`) |
| Production build (`npm.cmd run build`) | **PASS** | `vite v6.4.6`: `51` modules, `dist/assets/index-*.css 14.93 kB`, `dist/assets/index-*.js 259.03 kB`, `built in 485ms` (exit `0`) |
| Full dependency audit (`npm.cmd audit`) | **PASS** | `found 0 vulnerabilities` (exit `0`) |
| Desktop (`1440×900`) screenshots | **PASS** | `docs/screenshots/m3-desktop-overview.png`, `docs/screenshots/m3-desktop-task-s1.png` visually inspected |
| Tablet (`768×1024`) screenshot | **PASS** | `docs/screenshots/m3-tablet-task-s1.png` visually inspected |
| Narrow mobile (`500×900`) screenshot | **PASS** | `docs/screenshots/m3-narrow-task-s1.png` visually inspected |
| True `375px` interactive DevTools, live Tab walkthrough, live console stream | **NOT VERIFIED** | Windows headless Chrome enforces a `500px` minimum viewport width and `chrome_devtools` MCP is unavailable |

## 4. Remaining Limitations

- True `375px` interactive browser testing and live console inspection remain `NOT VERIFIED` (`M2-002`).
- Scenario parity is structurally verified (`validation.test.js`); empirical equivalence requires the planned pre-study pilot evaluation.
- Interruption Simulator, Context Capsule, Change-Awareness Engine, Recovery Panel, SUS/TLX questionnaires, and CSV export are scheduled for Milestones 4–5.

---

## 5. Targeted Remediation Pass (`IA-007`–`IA-012` + M4 Readiness)

| ID | Issue | Resolution | Verification |
|---|---|---|---|
| `IA-007` | Failed draft write triggered state update loop & contradictory messages | Separated persisted `draft` state from transient feedback (`storageWarning`, `saveMessage`); persistence effect depends only on `[scenario.id, draft, onMemoryDraftChange]`; clears `saveMessage` on write error and preserves in-memory entries | **PASS** (`regressions.test.jsx`: 1 write attempt, no retry loop, no contradictory banner) |
| `IA-008` | Incomplete/invalid `status: "submitted"` records could render completion screen | Strengthened `validateDraftShape` to validate allowed field keys, primitive value types (no nested objects/arrays), non-empty `submissionId`, valid ISO `submittedAt`, and full `validateAllSteps` pass for submitted records | **PASS** (`regressions.test.jsx`: metadata, invalid values, nested object, bogus key, UI fallback) |
| `IA-009` | Active scenario not restored on reload; switching inflated `refreshCount`; storage-unavailable drafts lost on switch | Added `loadActiveScenarioId`/`saveActiveScenarioId`, `seenDraftLoads` document-lifetime tracker + `navigation.type === 'reload'` check, and lifted `memoryDraftsRef` in `RunTaskPage` | **PASS** (`regressions.test.jsx`: S2 reload restore, `refreshCount === 0` on switch, in-memory draft retained) |
| `IA-010` | `ConfirmDialog` lacked focus trap, scroll lock, and focus restoration | Implemented `Tab`/`Shift+Tab` focus containment, `Escape` & backdrop cancel, body scroll lock, and focus restoration to trigger button on close | **PASS** (`regressions.test.jsx`: focus trap, Escape, focus restoration) |
| `IA-011` | Regex-only date check accepted impossible calendar dates | Added `isValidCalendarDate` using UTC round-trip check; rejects `2027-01-99`, `2027-02-30`, `2026-02-29`; accepts `2024-02-29`, `2028-02-29`; aligned cutoff wording in S1 & S2 | **PASS** (`regressions.test.jsx`) |
| `IA-012` | Failed `clearScenarioDraft` was ignored | Checks return value of `clearScenarioDraft`; displays honest warning if persistent removal fails instead of claiming deletion succeeded; clears in-memory state cleanly | **PASS** (`regressions.test.jsx`) |

### Experimental Readiness for Milestone 4

- **Matched synthetic initial quote:** Both `S1` and `S2` `referenceBrief` now specify an identical synthetic initial quote of **`USD 200`** (valid against initial `unitCap: 220`, invalidated by planned `220 → 180` cap change during interruption).
- **Committed-value checkpoint:** `interruptionCheckpoint` explicitly specifies `trigger: 'field_commit'`, `stepIndex: 2`, `afterFieldId: 'unitCost'` (fired on blur / commit, not arbitrary keystroke).
- **Event contract separation:** `src/engine/events.js` defines `EVENT_CATEGORIES`, `EVENT_TYPES`, and `isTaskProgressEvent()` separating genuine task-progress events (`field_change`, `field_commit`, `submit_success`) from focus (`field_focus`) and Mode B recovery navigation (`recovery_jump`, `recovery_dismiss`).

### Final Verification Results (Post-Remediation)

| Check | Status | Evidence |
|---|---|---|
| ESLint (`npm.cmd run lint`) | **PASS** | `0` errors, `0` warnings (exit `0`) |
| Automated tests (`npm.cmd test`) | **PASS** | `vitest v5.1.2`: `5` suites, **`22 passed (22)`** in `895ms` (exit `0` — 14 original + 8 new regression tests) |
| Production build (`npm.cmd run build`) | **PASS** | `vite v6.4.6`: `51` modules, `dist/assets/index-B58qUkbd.css 14.93 kB`, `dist/assets/index-BoZZEk3g.js 264.33 kB`, `built in 432ms` (exit `0`) |
| Full dependency audit (`npm.cmd audit`) | **PASS** | `found 0 vulnerabilities` (exit `0`) |
| Interactive `375px` mobile & live browser console | **NOT VERIFIED** | `chrome_devtools` MCP unavailable and Windows headless Chrome enforces `500px` min viewport |
