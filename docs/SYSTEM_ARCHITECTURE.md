# System Architecture — ContextClue

> **Status:** Draft (Milestone 1 — Planning Only). No code has been written or dependencies installed.

## 1. Architectural Style

ContextClue uses a **simple, client-side Single-Page Application (SPA)** architecture built with React and Vite.

- **No backend server or database:** Everything runs locally in the browser using React Hooks for in-memory state and `localStorage` for persistence.
- **Deterministic logic:** Change detection, telemetry calculation, and SUS/TLX scoring are pure JavaScript functions in `src/engine/` and `src/utils/` — easy to read, explain in a viva, and unit-test without mocking servers.
- **Strict experimental separation:** Mode A (Conventional) and Mode B (ContextClue) share the exact same task form shell (`TaskFormShell`) and validation rules. Context-resilience components (`ContextCapsule`, `ChangeAwarenessEngine`, `ContextRecoveryPanel`) are conditionally enabled **only in Mode B**.

## 2. High-Level System Architecture Diagram

```mermaid
flowchart TD
    subgraph UI["Presentation Layer (React Components)"]
        NAV["App Shell & Navigation"]
        HOME["Landing / Study Setup View"]
        TASK["Task Workspace (Mode A & Mode B)"]
        INT["Interruption Simulator Overlay"]
        REC["Context Recovery Panel (Mode B Only)"]
        QUEST["Post-Task Questionnaire (Raw TLX + SUS)"]
        LAB["HCI Evaluation Lab & Recharts Dashboard"]
    end

    subgraph STATE["State Layer (React Context + useReducer)"]
        SESS["SessionContext (active mode, scenario, participant)"]
        WORK["WorkspaceReducer (form data, step, focus, capsule)"]
        TELE["TelemetryReducer (timestamps, errors, nav counts)"]
    end

    subgraph ENGINE["Pure Logic Layer (src/engine & src/utils)"]
        SCEN["Scenario Definitions (S1 Travel / S2 Procurement)"]
        DIFF["Change-Awareness Engine (snapshot diff)"]
        SCORE["Scoring Utility (SUS, Raw TLX, resumption lag)"]
        CSV["CSV Exporter (RFC 4180 + formula-safe)"]
    end

    subgraph STORAGE["Local Persistence"]
        LS[("localStorage (versioned JSON)")]
    end

    NAV --> HOME & TASK & LAB
    TASK --> INT
    INT -->|"Return (Mode B)"| REC
    REC -->|"Jump to field/step"| TASK
    TASK -->|"Submit task"| QUEST
    QUEST -->|"Save session"| LAB

    HOME & TASK & INT & REC & QUEST --> SESS & WORK & TELE
    WORK --> DIFF
    SCEN --> TASK & DIFF
    TELE --> SCORE
    LAB --> SCORE & CSV
    SESS & WORK & TELE <--> LS
```

## 3. Planned Directory Structure

```text
D:\ContextClue\
├── index.html
├── package.json
├── vite.config.js
├── src/
│   ├── main.jsx
│   ├── App.jsx
│   ├── styles/
│   │   ├── tokens.css          # Color, typography, spacing, focus tokens
│   │   ├── global.css          # Base styles, layout, accessibility helpers
│   │   └── components.css      # Reusable UI styles
│   ├── data/
│   │   └── scenarios.js        # Synthetic S1 & S2 definitions + change events
│   ├── engine/
│   │   ├── changeEngine.js     # Pure snapshot diffing (Change-Awareness Engine)
│   │   ├── capsuleEngine.js    # Build/restore ContextCapsule snapshots
│   │   ├── scoring.js          # Resumption lag, SUS (0-100), Raw TLX (0-100)
│   │   └── csvExport.js        # Formula-safe CSV generator
│   ├── state/
│   │   ├── storage.js          # Versioned localStorage load/save/clear helpers
│   │   └── StudyContext.jsx    # React Context + useReducer state coordinator
│   ├── components/
│   │   ├── layout/             # Header, SkipLink, StatusBar
│   │   ├── task/               # TaskWorkspace, StepProgress, FormField
│   │   ├── interruption/       # InterruptionOverlay (timed pause + lookup prompt)
│   │   ├── recovery/           # ContextRecoveryPanel (Mode B only)
│   │   ├── evaluation/         # SetupForm, QuestionnaireForm, MetricsCharts
│   │   └── common/             # Button, AlertBanner, EmptyState, ConfirmDialog
│   └── pages/
│       ├── HomePage.jsx        # Overview & quick launch
│       ├── SessionPage.jsx     # Live Mode A / Mode B task runner
│       ├── LabPage.jsx         # Recorded sessions, charts & CSV export
│       └── AboutPage.jsx       # Methodology, fairness rules & metric formulas
└── tests/                      # Unit tests for pure engines (scoring, diff, CSV)
```

*Note: No `src/` files or `package.json` exist yet — this is the Milestone 1 blueprint.*

## 4. Component Responsibilities

| Component / Module | Responsibility | Mode A vs Mode B |
|---|---|---|
| `StudyContext.jsx` | Holds active session config, current task form state, interruption status, capsule snapshot, telemetry events, and saved sessions. | Shared |
| `TaskWorkspace` | Renders the active 4-step synthetic form, validates step inputs, tracks field focus and navigation clicks. | Shared shell |
| `capsuleEngine.js` | Captures `{ scenarioId, stepIndex, completedSteps, pendingSteps, formSnapshot, envSnapshot, lastFieldId, intentionNote, capturedAt }`. | **Mode B only** |
| `InterruptionOverlay` | Hides the workspace during a controlled interruption (configurable duration + optional quick secondary question) and records exact `interruptedAt` and `resumedAt` timestamps. | Shared |
| `changeEngine.js` | Compares pre-interruption `envSnapshot` with post-interruption `liveEnv` and emits structured `ChangeEvent[]` (`info` / `warning` / `action_required`). | **Mode B UI** *(simulated change itself occurs in BOTH modes for fairness!)* |
| `ContextRecoveryPanel` | Displays *Where You Stopped*, *What Changed*, and *Recommended Next Action* with direct focus-jump. | **Mode B only** |
| `QuestionnaireForm` | Collects post-task Raw NASA-TLX (6 sliders) and SUS (10 Likert items) from the participant. | Shared |
| `LabPage` & `MetricsCharts` | Displays real recorded sessions, Recharts comparative charts (empty state when no data), descriptive stats, and CSV download. | Shared |
| `storage.js` | Reads/writes `localStorage` under namespaced key `contextclue_v1_*` with safe `try/catch` handling for corrupt JSON or quota errors. | Shared |

## 5. Data Flow for an Interrupted Task

```mermaid
sequenceDiagram
    participant U as Participant
    participant W as TaskWorkspace
    participant C as CapsuleEngine (Mode B)
    participant I as InterruptionOverlay
    participant E as Environment & ChangeEngine
    participant R as RecoveryPanel (Mode B)
    participant T as Telemetry

    U->>W: Works on Steps 1-2 & enters Step 3
    W->>T: Log active start & field interactions
    W->>C: Capture ContextCapsule + envSnapshot (Mode B)
    I->>W: Trigger controlled interruption (checkpoint reached)
    I->>T: Record interruptedAt timestamp
    E->>E: Apply scenario change event (e.g., budget cap updated)
    Note over U,I: Workspace hidden during interruption task/pause
    U->>I: Click "Return to Task"
    I->>T: Record resumedAt timestamp
    alt Mode B (ContextClue)
        E->>R: Compute diff(envSnapshot, liveEnv)
        R->>U: Show 3-zone Context Recovery summary
        U->>R: Click "Review Change & Continue" (first task action)
        R->>W: Jump focus to affected field/step
    else Mode A (Conventional)
        W->>U: Return directly to form (no capsule or diff banner)
        U->>W: First meaningful field/step interaction
    end
    W->>T: Compute resumptionLagMs = firstCorrectActionAt - resumedAt (equivalent task action in both modes)
    Note over R,T: Mode B recovery jump/dismiss tracked separately as recoveryNavTimeMs
    U->>W: Fix/complete remaining steps & submit
    W->>T: Validate timing invariants, deduplicate events & log completion
```

## 6. Key Edge Cases & Technical Safeguards

| Edge Case | Planned Handling |
|---|---|
| Browser refresh mid-session | Restore active session state from `localStorage`, increment `refreshCount`, and show clear prompt to resume or discard session. |
| Corrupt or outdated `localStorage` payload | Validate `schemaVersion === 1` and object shapes; catch `JSON.parse` errors or mismatch; notify user and reset cleanly without crashing. |
| `localStorage` quota exceeded or disabled (private browsing) | Gracefully fall back to in-memory React state and show a persistent non-blocking warning banner ("Local storage unavailable — export CSV before closing"). |
| Duplicate sessions or duplicate event records | Assign unique `sessionId` and `eventId` keys; enforce idempotent insert/append guards in `StudyContext` reducer. |
| Internal timing inconsistencies | Validate `completedAt >= startedAt`, `resumedAt >= interruptedAt`, `firstCorrectActionAt >= resumedAt`, and non-negative durations before saving/exporting. |
| Double-clicking "Submit" or "Return to Task" | Disable buttons immediately on transition and guard reducer actions idempotently. |
| Zero recorded sessions in Evaluation Lab | Render honest empty state ("No evaluation sessions recorded yet") with CTA to start a session — never placeholder charts or fake numbers. |
| Demo / pilot contamination | Separate `isDemo: true` and `isPilot: true` records from formal experimental summaries by default. |
| Disk & OS hygiene | Keep dependencies (`node_modules`) and build output (`dist`) on `D:\ContextClue`; no unnecessary global installs or OS config changes. |

## 7. Security & Privacy Design

- **100% local execution:** No network requests, analytics trackers, or external API calls.
- **Anonymous participant IDs:** Only labels like `P01`, `P02` are accepted; UI explicitly instructs users not to enter real names, emails, or student IDs.
- **CSV formula injection mitigation:** Exported string cells starting with `=`, `+`, `-`, `@`, `\t`, or `\r` are safely prefixed with `'` before RFC 4180 quoting.
- **XSS safety:** React's default text escaping is used everywhere; `dangerouslySetInnerHTML` is prohibited.
