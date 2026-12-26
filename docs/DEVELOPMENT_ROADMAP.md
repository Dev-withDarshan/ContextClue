# Development Roadmap — ContextClue

> **Status:** Draft (Milestone 1 — Planning Only). Each milestone requires verification, documentation updates, and clean Git commits before advancing.

## Milestone Overview

| Milestone | Scope | Key Deliverables | Exit Gate |
|---|---|---|---|
| **M0** | Repository & Governance | Git init, `.gitignore`, governance docs, GitHub sync, tag `v0.0.1` | **COMPLETED** (`3215801`) |
| **M1** | Requirements, HCI & Architecture | 9 planning docs, syllabus mapping, approval gate | **In Progress** (pending syllabus & approval) |
| **M2** | Project Scaffolding & Design System | Vite + React setup on `D:\ContextClue`, CSS design tokens, routing/nav shell, pure engine unit test setup | Clean build, responsive shell, passing smoke test |
| **M3** | Dual Task Scenarios & Mode A Baseline | `S1` & `S2` 4-step forms, validation, local draft persistence, Mode A complete flow | Manual + automated check of both scenarios |
| **M4** | Interruption Simulator & Mode B Core | `InterruptionOverlay`, `capsuleEngine`, `changeEngine`, `ContextRecoveryPanel` | Verified capsule capture, diff detection & focus jump |
| **M5** | HCI Evaluation Lab & Data Export | Telemetry hooks, Raw NASA-TLX + SUS forms, Recharts charts (real data only), formula-safe CSV export | Unit tests for scoring/CSV + full end-to-end trial |
| **M6** | Accessibility, Polish & Demo Mode | Keyboard/ARIA polish, responsive audit, Quick Demo (`isDemo: true`), empty/error/success states | Zero console errors, contrast & responsive pass |
| **M7** | Technical Audit & Verification Gate | Independent audit (`AUDIT_REPORT.md`), fix Critical/High issues, full `TEST_REPORT.md` reconciliation | All requirements `PASS` / documented |
| **M8** | Real Evaluation, Docs & Viva Prep | Conduct real usability sessions (if scheduled), update `HCI_EVALUATION.md`, write `docs/VIVA_GUIDE.md`, final GitHub release | Ready for academic submission & viva |

## Incremental Implementation Principle (Milestones 2–6)

For every implementation milestone:

1. Explain what is being built and why (in beginner-friendly language).
2. Identify affected files.
3. Implement genuine working functionality with minimal dependencies.
4. Run tests / build / interactive browser verification.
5. Fix discovered issues before moving forward.
6. Update `PROGRESS.md`, `CHANGELOG.md`, and audit records, then commit and push.

## Dependency Installation Rule

Only install dependencies explicitly approved in Milestone 1 (`react`, `react-dom`, `vite`, `@vitejs/plugin-react`, `recharts`, and a lightweight test runner such as `vitest` if approved in Milestone 2). Keep everything inside `D:\ContextClue\node_modules` — no global installs.
