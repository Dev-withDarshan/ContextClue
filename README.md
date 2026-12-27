# ContextClue

**Design and Usability Evaluation of an Interruption-Resilient Interface for Multi-Step Digital Tasks**  
Course: `BITE311L` — Human Computer Interaction · Software Version: `v1.1.0` · Protocol Version: `1.2`

> **Status:** Released **`v1.1.0`** / Protocol **`1.2`** on `main` (prior release `v1.0.0` preserved) — **74/74 automated tests passing (17 suites)**, **0 ESLint errors/warnings**, **0 npm vulnerabilities**, and **user-reported manual acceptance walkthrough passed** across all Protocol `1.2` workflows (using synthetic `TEST1` software-testing runs only). *Demo, Pilot, and legacy Protocol `1.1` records remain strictly separated from Protocol `1.2` formal findings. Genuine pilot and formal participant evaluation remain pending.*

## Key Features

- **Dual Structurally Matched 4-Step Scenarios:** `S1` (Conference Travel Request) and `S2` (Equipment Procurement Request) sharing a single reusable form engine (`TaskWorkspace`), real calendar date validation, and schema-validated local draft persistence.
- **Controlled Interruption Simulator:** Standardized Step 3 `field_commit` checkpoint (`USD 200` initial quote with neutral inline guidance preventing premature bypass), focus-trapped scrollable overlay, matched 2-variant active coordinator-memo secondary task (`V1` Trial 1, `V2` Trial 2; required response submission in Pilot/Formal, accuracy not required to return), and idempotent `unitCap: 220 → 180` mutation.
- **Mode A (Fair Conventional Baseline) vs. Mode B (ContextClue):** Mode A preserves all inputs and shows updated constraints without recovery hints. Mode B adds a deeply frozen immutable **Context Capsule**, deterministic **Change-Awareness Engine**, and calm 3-zone **Context Recovery Panel** (*Where You Stopped*, *What Changed*, *Recommended Next Action*).
- **HCI Evaluation Laboratory:** Enforced 4-order counterbalancing, informed consent & briefing, `Demo` / `Pilot` / `Formal Study` separation, standardized 10-item **SUS** & 6-dimension **Raw NASA-TLX**, matched-subset paired statistics, lazy-loaded **Recharts** visualizations with accessible tables, RFC 4180 formula-safe **CSV export**, and anonymized **event-log JSON export**.

## Quick Start (Windows)

All tooling stays inside `D:\ContextClue` (portable Node.js `v26.15.1` LTS in `.tools/node`, cache in `.npm-cache`):

```cmd
start-dev.cmd        :: Starts local server at http://127.0.0.1:5173/
start-verify.cmd     :: Runs lint, tests, production build, and prod audit
```

## Documentation Index

- **Final & Technical:** [FINAL_PROJECT_REPORT.md](./docs/FINAL_PROJECT_REPORT.md) · [TECHNICAL_DOCUMENTATION.md](./docs/TECHNICAL_DOCUMENTATION.md) · [ALGORITHM_EXPLANATION.md](./docs/ALGORITHM_EXPLANATION.md) · [USER_MANUAL.md](./docs/USER_MANUAL.md) · [DEMO_GUIDE.md](./docs/DEMO_GUIDE.md)
- **Viva & Presentation:** [VIVA_GUIDE.md](./docs/VIVA_GUIDE.md) *(52 Q&As)* · [PRESENTATION_OUTLINE.md](./docs/PRESENTATION_OUTLINE.md) · [HCI_CONCEPTS_EXPLAINED.md](./docs/HCI_CONCEPTS_EXPLAINED.md) · [LIMITATIONS_AND_FUTURE_WORK.md](./docs/LIMITATIONS_AND_FUTURE_WORK.md)
- **Research Protocols:** [PARTICIPANT_BRIEFING.md](./docs/research/PARTICIPANT_BRIEFING.md) · [FACILITATOR_GUIDE.md](./docs/research/FACILITATOR_GUIDE.md) · [PILOT_EVALUATION_PROTOCOL.md](./docs/research/PILOT_EVALUATION_PROTOCOL.md) · [FORMAL_EVALUATION_PROTOCOL.md](./docs/research/FORMAL_EVALUATION_PROTOCOL.md) · [RESULTS_INTERPRETATION_GUIDE.md](./docs/research/RESULTS_INTERPRETATION_GUIDE.md)
- **Audits & Governance:** [09_FINAL_PROJECT_AUDIT.md](./docs/audits/09_FINAL_PROJECT_AUDIT.md) · [AUDIT_REPORT.md](./docs/AUDIT_REPORT.md) · [TEST_REPORT.md](./docs/TEST_REPORT.md) · [PROGRESS.md](./PROGRESS.md) · [CHANGELOG.md](./CHANGELOG.md)

## Storage & Privacy Note

Browser `localStorage` is **device-, browser-, and origin-specific** (`localhost` records do not sync to GitHub Pages). Zero external APIs, zero tracking, and zero personal data fields.
