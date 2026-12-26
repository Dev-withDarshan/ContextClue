# Acceptance Criteria — ContextClue

> **Status:** Draft (Milestone 1 — Planning Only). Every criterion will be evaluated as `PASS`, `FAIL`, or `NOT VERIFIED` during Phase 7 Verification Gate, backed by reproducible evidence.

## 1. Functional Acceptance Criteria

| ID | Requirement | Criterion (Testable & Measurable) | Current Status |
|---|---|---|---|
| `AC-01` | Dual Scenarios (`F-01`) | Both `S1` (Conference Travel) and `S2` (Equipment Procurement) have 4 steps, working validation, and synthetic environment change events with equivalent structure. | **PASS** (`validation.test.js`, `TaskWorkspace.test.jsx`) |
| `AC-02` | Mode A Fairness (`F-02`) | Mode A retains all entered form inputs across an interruption and displays no recovery capsule, change diff banner, or focus-jump button. | **PASS** (`TrialRunner.test.jsx`) |
| `AC-03` | Context Capsule (`F-03`) | Mode B captures scenario, current step, completed/pending steps, form snapshot, environment snapshot, last focused field, optional intention note, and timestamp prior to interruption. | **PASS** (`m4Engines.test.js` — note: optional pre-interruption intention note omitted to avoid biasing Mode B with extra user effort) |
| `AC-04` | Interruption Simulator (`F-04`) | Overlay hides the underlying task form during interruption, supports timed pause + optional lookup prompt + manual trigger, and logs exact `interruptedAt` and `resumedAt`. | **PASS** (`TrialRunner.test.jsx`) |
| `AC-05` | Change-Awareness Engine (`F-05`) | Pure JS diff engine accurately detects mutated environment fields and returns structured `ChangeEvent` objects with previous value, new value, severity, and suggested action. | **PASS** (`m4Engines.test.js`) |
| `AC-06` | Context Recovery UI (`F-06`) | On returning in Mode B, the 3-zone Context Recovery Panel displays *Where You Stopped*, *What Changed*, and *Recommended Next Action* (max 2 buttons), and primary CTA moves keyboard focus to the impacted field. | **PASS** (`TrialRunner.test.jsx`) |
| `AC-07` | Telemetry & Scoring (`F-07`) | Separately records `totalElapsedMs`, `interruptionDurationMs`, `activeTaskTimeMs`, `resumptionLagMs` (`firstCorrectActionAt - resumedAt` using an equivalent task-progress action in both modes; Mode B recovery jump/focus/dismiss tracked separately as `recoveryNavTimeMs`), completion status, errors, deduplicated `interactionEvents[]`, Raw NASA-TLX (0–100, standard Performance orientation), and valid SUS (0–100), enforcing non-negative timing consistency invariants — verified with unit tests. | **PASS** (`scoring.test.js`, `studyEngine.test.js`, `TrialRunner.test.jsx`; see `M5-002` for derived error/nav counts) |
| `AC-08` | Evaluation Lab & Separation (`F-07`) | Supports full 4-order counterbalancing (`A/S1→B/S2`, `B/S1→A/S2`, `A/S2→B/S1`, `B/S2→A/S1`), consent checkbox + anonymous ID, honest empty state when 0 sessions exist, Recharts comparison on real data only, and strict separation of `isDemo: true` and `isPilot: true` runs from formal experimental aggregates. | **PASS** (`EvaluationLab.test.jsx`, `studyEngine.test.js`) |
| `AC-09` | CSV Export (`F-07`) | Downloads valid RFC 4180 CSV containing all recorded columns; cells starting with `=`, `+`, `-`, `@`, `\t`, or `\r` are sanitized against formula injection — verified with unit tests. | **PASS** (`csvExport.test.js`) |
| `AC-10` | Local Persistence & Deduplication (`F-08`) | Active draft and saved sessions survive refresh via versioned, schema-validated `localStorage` (`schemaVersion: 1`, `refreshCount` incremented); prevents duplicate `sessionId` and `eventId` records; falls back gracefully on corrupt/unavailable storage without crashing. | **PASS (Drafts)** (`storage.test.js`, `TaskWorkspace.test.jsx`; full session dedup M5) |

## 2. UI/UX, Accessibility & Quality Criteria

| ID | Category | Criterion | Current Status |
|---|---|---|---|
| `AC-11` | Responsive Layout | Clean, usable layout with no horizontal overflow at `1440px` (desktop), `768px` (tablet), and `375px` (mobile). | `NOT VERIFIED` |
| `AC-12` | Keyboard Accessibility & Motion | Entire task flow is operable via keyboard only with visible focus indicators, proper focus restoration after interruption/recovery, and `@media (prefers-reduced-motion: reduce)` support. | `NOT VERIFIED` |
| `AC-13` | Contrast & Semantics | Text contrast meets WCAG 2.1 AA (`>= 4.5:1` normal text, `>= 3:1` large/UI); proper heading hierarchy, `<label>` associations, and `aria-live` announcements. | `NOT VERIFIED` |
| `AC-14` | Runtime & Disk Hygiene | Zero uncaught exceptions or console errors during end-to-end walkthrough; clean `npm run build`; dependencies and generated files remain inside `D:\ContextClue`. | `NOT VERIFIED` |
| `AC-15` | Privacy & Zero Fabrication | No external network calls, no personal data fields, no fake pre-seeded study results, and exploratory undergraduate framing for small samples. | `NOT VERIFIED` |

## 3. Milestone 1 Planning Exit Criteria

- [x] All 9 required planning documents created in `docs/`.
- [x] Zero application code generated and zero dependencies installed.
- [x] Official `BITE311L` v1.0 syllabus mapped verbatim (CO1–CO5 and Modules 1–8; strongest alignment Module 3 & Module 7; PDF excluded from public repo).
- [x] 4-order counterbalancing, pilot evaluation, precise resumption lag definition, separate event/status tracking, exploratory framing, and consent/privacy safeguards added.
- [x] Prior work & novelty assessment added without claiming "world's first".
- [x] Technical safeguards documented (schema validation, deduplication, timing invariants, CSV sanitization, keyboard/focus/reduced-motion, `D:` disk hygiene).
- [x] Findings-resolution matrix recorded in `docs/audits/02_MILESTONE_1_PLANNING_AUDIT.md`.
- [ ] Explicit user authorization granted to begin Milestone 2 implementation.
