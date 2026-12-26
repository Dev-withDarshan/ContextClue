# User Journey & Interaction Flow

> **Status:** Draft (Milestone 1 — Planning Only).

## 1. User Personas

### Persona 1: Ananya — Undergraduate Student Participant (Primary)
- **Context:** Participating in an HCI lab study during class. Uses a laptop (or tablet) in a moderately distracting environment.
- **Goal:** Complete two short multi-step request forms accurately despite a mid-task interruption.
- **Pain points:** Forgets where she stopped, doesn't notice subtle rule/budget changes after returning, hates clunky or confusing research tools.

### Persona 2: Darshan — Student Researcher / Evaluator (Secondary)
- **Context:** Running comparative evaluations (Mode A vs. Mode B) for his HCI course project and defending results during viva.
- **Goal:** Run fair, counterbalanced trials, inspect clean metrics without manual stopwatch tracking, export CSV data, and avoid any data loss or accidental bias.
- **Pain points:** Manual timing is error-prone; complex backend setups waste time and break during live demos.

### Persona 3: Course Instructor / Viva Examiner (Tertiary)
- **Context:** Evaluating originality, HCI grounding, UI craft, and experimental fairness.
- **Goal:** Quickly understand how ContextClue differs from a normal form, test an interruption live, and verify that reported numbers are genuinely recorded.

## 2. Core User Journeys

### Journey A: Running a Comparative Evaluation Session

1. **Home / Study Launch:** Evaluator chooses "Start Evaluation Session".
2. **Session Setup:**
   - Enters anonymous Participant ID (e.g., `P01`).
   - Selects **Mode** (`Mode A — Conventional` or `Mode B — ContextClue`).
   - Selects **Scenario** (`S1 — Conference Travel Request` or `S2 — Equipment Procurement Request`).
   - System displays a subtle counterbalancing hint (e.g., *"If P01 used Mode A + S1 first, pair Mode B + S2 next"*).
   - Selects interruption style (`Timed Pause — 15s`, `Timed Pause + Quick Lookup Prompt`, or `Manual Evaluator Trigger`).
3. **Active Multi-Step Task (Steps 1 → 4):**
   - Step 1: Request / Trip / Item Basics
   - Step 2: Logistics / Transport / Vendor Details
   - Step 3: Budget & Justification *(checkpoint triggers controlled interruption after key field entry)*
   - Step 4: Review & Submit
4. **Controlled Interruption:**
   - Interruption overlay cleanly masks the form workspace (no peeking!).
   - Behind the scenes, a synthetic environment change occurs (e.g., updated per-diem/budget cap or adjusted approval deadline).
   - *In Mode B only*, a `ContextCapsule` snapshot was captured right before the interruption.
   - Participant completes the brief pause / quick lookup prompt and clicks **"Return to Task"**.
5. **Post-Interruption Resumption (Key Experimental Contrast):**
   - **Mode A:** Returns directly to the form. Previously typed inputs remain intact. No summary banner, no change diff, no jump button.
   - **Mode B:** Displays the compact 3-zone **Context Recovery Panel**:
     1. *Where You Stopped* (Step 3, completed steps, last focused field, optional intention note)
     2. *What Changed* (old value → new value with severity badge)
     3. *Next Action* (primary button jumps focus directly to the impacted field/step)
6. **Task Completion & Submission:**
   - Participant finishes Step 3, reviews Step 4, and submits.
   - System silently records completion status, total time, resumption lag, error count, unnecessary navigations, and whether the changed constraint was satisfied.
7. **Post-Task Questionnaires:**
   - Raw NASA-TLX (6 dimensions, 0–100 sliders)
   - System Usability Scale (10 items, 1–5 Likert)
   - Optional brief open-text comment (*"What helped or hindered you when returning?"*)
8. **Session Saved:** Confirmation screen offers:
   - Start next paired trial (automatically suggests opposite Mode & Scenario)
   - View results in **Evaluation Lab**

### Journey B: Reviewing Results & Exporting Data

1. Evaluator navigates to **Evaluation Lab**.
2. If no sessions exist, an honest empty state appears with zero placeholder numbers.
3. With recorded sessions, Evaluator can:
   - Inspect summary table (anonymous ID, mode, scenario, resumption time, total time, errors, unnecessary interactions, SUS, Raw TLX).
   - View side-by-side Recharts comparison bars for Mode A vs. Mode B.
   - Delete an accidental test run (with confirmation dialog).
   - Export all sessions (or filtered Mode A/B) to a formula-safe `.csv` file.

### Journey C: Quick Live Demo Mode (For Viva / Classroom)

1. From Home, presenter clicks **"Try Quick Demo (Mode B)"**.
2. Jumps into a pre-configured `S1` travel request with a one-click **"Trigger Interruption Now"** button so examiners can immediately experience the Context Capsule + Change-Awareness Engine without completing a full study setup.
3. Demo runs are tagged `isDemo: true` and **excluded from Evaluation Lab averages by default** so study data stays clean!

## 3. Interaction Flow Diagram

```mermaid
flowchart LR
    H["Home"] --> S["Study Setup"]
    H --> D["Quick Demo (tagged isDemo)"]
    H --> L["Evaluation Lab"]
    S --> T["4-Step Task Workspace"]
    D --> T
    T -->|"Checkpoint / Manual"| I["Interruption Overlay"]
    I -->|"Return (Mode A)"| T
    I -->|"Return (Mode B)"| R["Context Recovery Panel"]
    R -->|"Jump / Dismiss"| T
    T -->|"Submit"| Q["Raw TLX + SUS"]
    Q --> DONE["Session Saved"]
    DONE -->|"Pair Next Trial"| S
    DONE --> L
    L --> CSV["Export CSV"]
```

## 4. Key Screen Hierarchy

1. **Top Navigation Bar** (minimal, persistent, 4 links max — Hick's Law):
   - Brand (`ContextClue`) → Home
   - `Run Task` → Study Setup / Active Session
   - `Evaluation Lab` → Recorded Data & Charts
   - `Methodology` → Fair Comparison Rules & Metric Definitions
2. **Active Session Guard:** When a participant is mid-task, top navigation shows a subtle lock/warning confirmation if they try to leave, preventing accidental data loss and spoiled trials.
