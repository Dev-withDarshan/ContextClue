# ContextClue

> **Status:** Phase 1 — Repository prepared; awaiting project requirements, syllabus, and architecture approval before application implementation begins.

`ContextClue` is an academic software and Human-Computer Interaction (HCI) project being developed under strict engineering, usability, and audit governance.

## Project Summary

- **Title:** Design and Usability Evaluation of an Interruption-Resilient Interface for Multi-Step Digital Tasks
- **Subject:** Human-Computer Interaction (HCI)
- **Vision:** A context-preserving interface (`ContextClue`) paired with an HCI Evaluation Laboratory to measure whether Context Capsules and Change-Awareness reduce resumption lag, errors, unnecessary interactions, and cognitive workload compared to a conventional baseline.
- **Proposed Technology Stack:** React, Vite, JavaScript, CSS, React Hooks, `localStorage`, Recharts, CSV export, Figma, Git/GitHub. *(No packages installed yet — Milestone 1 is planning only.)*

## Repository Structure

```text
ContextClue/
├── .gitignore
├── AGENTS.md
├── CHANGELOG.md
├── PROGRESS.md
├── README.md
└── docs/
    ├── ACCEPTANCE_CRITERIA.md
    ├── ARCHITECTURE.md
    ├── AUDIT_REPORT.md
    ├── DATA_MODEL.md
    ├── DEVELOPMENT_ROADMAP.md
    ├── HCI_EVALUATION.md
    ├── HCI_SYLLABUS_MAPPING.md
    ├── PROJECT_SPECIFICATION.md
    ├── REQUIREMENTS.md
    ├── SYSTEM_ARCHITECTURE.md
    ├── TEST_REPORT.md
    ├── UI_UX_DESIGN_SPECIFICATION.md
    ├── USABILITY_EVALUATION_PLAN.md
    ├── USER_JOURNEY_AND_INTERACTION_FLOW.md
    └── audits/
        ├── 01_INITIAL_WORKSPACE_AUDIT.md
        └── 02_MILESTONE_1_PLANNING_AUDIT.md
```

## Development Phases

1. **Phase 1 — Requirements & Feasibility Audit:** Inspect workspace, gather project requirements/syllabus, map HCI concepts and course outcomes, confirm novelty and feasibility. *(In progress — awaiting project inputs)*
2. **Phase 2 — Solution Architecture:** Define the simplest effective architecture, tech stack, personas, user journeys, data flow, and acceptance criteria. *(Pending)*
3. **Phase 3 — UI/UX Design:** Design an accessible, consistent, low-cognitive-load interface grounded in HCI principles. *(Pending)*
4. **Phase 4 — Incremental Implementation:** Build and test verified functionality incrementally. *(Pending)*
5. **Phase 5 — HCI Evaluation:** Prepare and run a reproducible usability evaluation methodology without fabricated data. *(Pending)*
6. **Phase 6 — Independent Technical Audit:** Audit requirements coverage, code quality, security, accessibility, performance, and documentation. *(Pending)*
7. **Phase 7 — Verification Gate:** Run automated/E2E checks and reconcile every requirement (`PASS` / `FAIL` / `NOT VERIFIED`) with evidence. *(Pending)*
8. **Phase 8 — Documentation & Viva Preparation:** Finalize documentation and `VIVA_GUIDE.md`. *(Pending)*

## Setup & Installation

All tooling stays inside `D:\ContextClue` (portable Node.js in `.tools/node`, npm cache in `.npm-cache`). On Windows, run from any directory:

```cmd
start-dev.cmd        :: Starts local server at http://127.0.0.1:5173/
start-verify.cmd     :: Runs lint, tests, production build, and prod audit
```

Or run manually from PowerShell inside the repository root (`npm.cmd` avoids altering global execution policies):

```powershell
$env:PATH = "$PWD\.tools\node;$env:PATH"
$env:npm_config_cache = "$PWD\.npm-cache"
npm.cmd ci
npm.cmd run lint
npm.cmd test
npm.cmd run build
```

## Version Control & GitHub

- Local Git repository initialized on branch `main`.
- Remote GitHub repository: `https://github.com/Dev-withDarshan/ContextClue`
- Baseline milestone tag: `v0.0.1` *(governance and documentation baseline; no application code yet)*
