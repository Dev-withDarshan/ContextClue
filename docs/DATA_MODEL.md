# Data Model & Local Storage Schema — ContextClue

> **Status:** Draft (Milestone 1 — Planning Only). All persistence uses browser `localStorage` with schema versioning and zero backend databases.

## 1. Storage Keys

All keys are namespaced under `contextclue_v1_` so future schema changes never silently corrupt older data:

| Key | Purpose | Lifecycle |
|---|---|---|
| `contextclue_v1_active_session` | Currently running Mode A or Mode B session draft (survives accidental page refresh) | Cleared when session completes or user discards |
| `contextclue_v1_sessions` | Array of completed evaluation sessions (including `isDemo` flag) | Persisted locally until user exports or clears |
| `contextclue_v1_meta` | `{ schemaVersion: 1, lastUpdatedAt: string }` | Updated on every write |

## 2. Entity Relationship Diagram

```mermaid
erDiagram
    SESSION ||--|| CONTEXT_CAPSULE : "captures (Mode B)"
    SESSION ||--o{ CHANGE_EVENT : "detects"
    SESSION ||--|| TELEMETRY : "records"
    SESSION ||--o| QUESTIONNAIRE : "collects"
    SESSION {
        string sessionId PK
        string participantId
        string mode
        string scenarioId
        boolean isDemo
        string status
        string startedAt
        string completedAt
    }
    CONTEXT_CAPSULE {
        string scenarioId
        number stepIndex
        string lastFieldId
        string intentionNote
        string capturedAt
    }
    CHANGE_EVENT {
        string id PK
        string fieldKey
        string label
        string severity
        string previousValue
        string newValue
        string reason
    }
    TELEMETRY {
        number totalElapsedMs
        number interruptionDurationMs
        number activeTaskTimeMs
        number resumptionTimeMs
        number validationErrors
        number postInterruptionConstraintErrors
        number unnecessaryInteractions
        boolean completedSuccessfully
        boolean changeAddressed
    }
    QUESTIONNAIRE {
        number rawTlxScore
        number susScore
        string comment
    }
```

## 3. Core JSON Structures (Plain JavaScript)

### A. `ScenarioDefinition` (Static Synthetic Data)

```js
{
  id: "S1", // or "S2"
  title: "Conference Travel Request",
  steps: [
    { id: "basics", label: "Trip Details", fields: [/* ... */] },
    { id: "logistics", label: "Transport & Lodging", fields: [/* ... */] },
    { id: "budget", label: "Budget & Justification", fields: [/* ... */] },
    { id: "review", label: "Review & Submit", fields: [/* ... */] }
  ],
  initialEnv: {
    lodgingCapPerNight: 220,
    submissionDeadline: "2027-02-15",
    requiresDeptNoteAbove: 150
  },
  interruptionTrigger: {
    stepIndex: 2,          // Step 3 (0-indexed)
    afterFieldId: "lodgingCost"
  },
  envMutation: {
    lodgingCapPerNight: 180,
    reason: "Department updated FY27 lodging reimbursement policy."
  }
}
```

*Parity requirement:* `S2` (Equipment Procurement Request) uses the exact same structure — 4 steps, matching field count, analogous checkpoint on Step 3, and equivalent numeric threshold change (e.g., unit price cap adjusted during interruption).

### B. `ContextCapsule` (Mode B Only)

```js
{
  scenarioId: "S1",
  stepIndex: 2,
  completedSteps: [0, 1],
  pendingSteps: [2, 3],
  formSnapshot: { /* key -> value copy */ },
  envSnapshot: { lodgingCapPerNight: 220, submissionDeadline: "2027-02-15" },
  lastFieldId: "lodgingCost",
  lastFieldLabel: "Estimated Lodging Cost (per night)",
  intentionNote: "Check hotel rate against department cap",
  capturedAt: "2027-01-10T10:14:22.410Z"
}
```

### C. `ChangeEvent` (Output of Change-Awareness Engine)

```js
{
  id: "chg_lodgingCapPerNight",
  fieldKey: "lodgingCapPerNight",
  targetStepIndex: 2,
  targetFieldId: "lodgingCost",
  label: "Lodging cap updated",
  severity: "action_required", // "info" | "warning" | "action_required"
  previousValue: "220",
  newValue: "180",
  reason: "Department updated FY27 lodging reimbursement policy.",
  suggestedAction: "Review your estimated lodging cost against the new cap of 180."
}
```

### D. `SessionRecord` (Illustrative Schema Example Only — NOT Collected Research Data)

> **Illustrative Example Notice:** The JSON below is a **schema example** only, not a real participant record or study result.

```js
{
  schemaVersion: 1,
  sessionId: "example_schema_only_001",
  participantId: "P00",             // anonymous placeholder label only
  consentGiven: true,               // explicit participant consent checkbox
  mode: "B",                        // "A" | "B"
  scenarioId: "S1",                 // "S1" | "S2"
  counterbalanceOrder: 2,           // 1 | 2 | 3 | 4
  interruptionType: "timed_lookup", // "timed" | "timed_lookup" | "manual"
  isDemo: false,                    // excluded from formal study aggregates
  isPilot: false,                   // excluded from formal study aggregates
  status: "completed",              // "completed" | "abandoned" | "incomplete" | "invalidated"
  exclusionReason: "",              // non-empty if excluded from analysis
  refreshCount: 0,                  // incremented on restore from localStorage
  startedAt: "...",
  interruptedAt: "...",
  resumedAt: "...",
  recoveryNavAt: "...",             // Mode B only: optional recovery panel action (tracked separately)
  firstCorrectActionAt: "...",      // Equivalent task-progress action in BOTH Mode A and Mode B
  completedAt: "...",
  telemetry: {
    totalElapsedMs: 142300,
    interruptionDurationMs: 18400,
    activeTaskTimeMs: 123900,
    recoveryNavTimeMs: 1450,        // Mode B only, tracked separately from resumptionLagMs
    resumptionLagMs: 3120,          // firstCorrectActionAt - resumedAt (equivalent across modes)
    validationErrors: 0,
    postInterruptionConstraintErrors: 0,
    unnecessaryInteractions: 1,
    completedSuccessfully: true,
    changeAddressed: true,
    interactionEvents: [
      // Chronological, deduplicated by unique eventId
      { eventId: "evt_001", type: "interruption_start", stepIndex: 2, timestamp: "..." }
    ]
  },
  questionnaire: {
    rawTlx: {
      mental: 30, physical: 10, temporal: 25,
      performance: 20,              // 0 = Perfect, 100 = Failure (standard NASA-TLX orientation)
      effort: 30, frustration: 15,
      meanScore: 21.67
    },
    sus: {
      responses: [4, 2, 4, 2, 4, 2, 5, 2, 4, 2], // 1..5 Likert
      totalScore: 77.5              // (3+3+3+3+3+3+4+3+3+3) = 31; 31 * 2.5 = 77.5
    },
    comment: ""
  }
}
```

## 4. Metric Calculation Formulas & Consistency Invariants

- **`activeTaskTimeMs`** = `totalElapsedMs - interruptionDurationMs` (clamped `>= 0`).
- **`resumptionLagMs`** = `firstCorrectActionAt - resumedAt`, where `firstCorrectActionAt` is the **first equivalent, objectively identifiable correct task-progress action** available in **both Mode A and Mode B** (e.g., entering/updating a valid value on the impacted or required pending task field, or navigating forward accurately to complete a pending required action). A Mode B recovery jump button, automatic focus movement, panel dismissal, or blank click does **not** stop the primary `resumptionLagMs` timer.
- **`recoveryNavTimeMs`** *(Mode B only, separate metric)* = `recoveryNavAt - resumedAt`, recorded independently when a participant clicks the Context Recovery Panel jump or dismiss button so orientation UI usage can be analyzed without biasing `resumptionLagMs`.
- **Internal Consistency Invariants (validated before save & export):**
  - `completedAt >= startedAt`
  - `resumedAt >= interruptedAt`
  - `firstCorrectActionAt >= resumedAt` (when both exist)
  - `activeTaskTimeMs >= 0`, `interruptionDurationMs >= 0`, `resumptionLagMs >= 0`
  - No duplicate `sessionId` entries in `contextclue_v1_sessions`
  - No duplicate `eventId` entries in `interactionEvents[]`
- **Schema Validation:** Every `localStorage` read checks `schemaVersion === 1` and required object/array shapes. Invalid/corrupt payloads are quarantined or cleanly reset with user notice.
- **SUS Score (0–100):**
  - Odd items (1, 3, 5, 7, 9): `response - 1`
  - Even items (2, 4, 6, 8, 10): `5 - response`
  - Sum all 10 contributions and multiply by `2.5`.
- **Raw NASA-TLX Score (0–100):**
  - Unweighted arithmetic mean of the 6 dimensions (`0–100` each; `Performance` uses `0 = Perfect, 100 = Failure`). Lower = lower perceived workload.
- **CSV Export Sanitization:**
  - Escape quotes (`"` → `""`), wrap fields containing commas/quotes/newlines in `"..."`.
  - Prefix any cell starting with `=`, `+`, `-`, `@`, `\t`, or `\r` with `'` to prevent spreadsheet formula injection.

## 5. Privacy & Data Hygiene

- No real names, email addresses, IP addresses, or student roll numbers are stored.
- Clear **"Delete Single Session"** and **"Clear All Local Data"** actions (both protected by confirmation dialogs).
- Demo runs (`isDemo: true`) and pilot runs (`isPilot: true`) are strictly separated and filtered out of formal Evaluation Lab summary averages by default.
