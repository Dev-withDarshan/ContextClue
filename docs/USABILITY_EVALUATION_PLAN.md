# Usability Evaluation Plan — ContextClue

> **Status:** Corrected & Finalized for Milestone 1 Review.
>
> **Study Scope Notice:** This is designed as an **exploratory undergraduate usability study**. Small participant samples (`n < 20`) cannot establish broad population generalizations or definitive statistical significance. All findings must be reported honestly with sample-size limitations. **No participant data has been collected or fabricated.**

## 1. Research Questions & Hypotheses

- **RQ1 (Resumption Efficiency):** Does ContextClue (Mode B) reduce resumption lag compared to a conventional multi-step form (Mode A)?
  - *H1:* Observed resumption lag in Mode B < Mode A.
- **RQ2 (Error Reduction):** Does ContextClue's Change-Awareness Engine reduce post-interruption constraint errors (submitting outdated values after a simulated environment change)?
  - *H2:* Post-interruption constraint errors in Mode B <= Mode A.
- **RQ3 (Navigation Effort):** Does ContextClue reduce unnecessary post-interruption navigation interactions?
  - *H3:* Unnecessary interactions in Mode B < Mode A.
- **RQ4 (Workload & Usability):** Does ContextClue improve perceived usability (SUS) and reduce perceived cognitive workload (Raw NASA-TLX)?
  - *H4:* Mean SUS (Mode B) > Mean SUS (Mode A); Mean Raw TLX (Mode B) < Mean Raw TLX (Mode A).

*(Positive, neutral, and negative results will all be reported accurately.)*

## 2. Experimental Design & Full 4-Order Counterbalancing

- **Design:** Within-subjects controlled A/B comparative evaluation (each participant completes both Mode A and Mode B on different equivalent scenarios).
- **Controlled Constants (Identical Across Modes):**
  - Exact same task requirements (4 steps, matched field types/count)
  - Identical interruption duration & overlay behavior
  - Standardized interruption trigger point (Step 3 checkpoint after key field entry)
  - Identical available reference information in scenario instructions
  - Identical underlying synthetic environment change event during the interruption
- **Fair Baseline Rule:** Mode A is a **genuine, usable conventional form** — typed inputs remain saved across interruptions, validation messages are identical, and styling/contrast/accessibility match Mode B. Mode A is **never sabotaged or artificially slowed**.

### Balanced Four-Order Assignment Table

| Rotation Group | Example Participant IDs | Trial 1 | Trial 2 |
|---|---|---|---|
| **Order 1** | `P01`, `P05`, `P09`, ... | Mode A + `S1` (Travel) | Mode B + `S2` (Procurement) |
| **Order 2** | `P02`, `P06`, `P10`, ... | Mode B + `S1` (Travel) | Mode A + `S2` (Procurement) |
| **Order 3** | `P03`, `P07`, `P11`, ... | Mode A + `S2` (Procurement) | Mode B + `S1` (Travel) |
| **Order 4** | `P04`, `P08`, `P12`, ... | Mode B + `S2` (Procurement) | Mode A + `S1` (Travel) |

## 3. Pre-Study Pilot Evaluation (Scenario Equivalence Check)

Before running formal evaluation sessions:

1. Conduct a small **pilot evaluation** (`n = 2–4` non-study trials, tagged `isPilot: true` or exported separately and **excluded from formal study results**).
2. Verify that `S1` (Conference Travel Request) and `S2` (Equipment Procurement Request) are approximately equivalent in:
   - Completion time (baseline without interruption or same mode)
   - Comprehension clarity / wording ambiguity
   - Interruption trigger timing and difficulty of noticing the simulated change event
3. Fix any wording, validation, or timing imbalances discovered during the pilot before locking the formal study protocol.

## 4. Dependent Variables & Precise Metric Definitions

All metrics are recorded **separately** to prevent conflation:

| Metric | Field / Key | Precise Definition | Unit / Type |
|---|---|---|---|
| **Resumption lag** | `resumptionLagMs` | Interval between returning from the interruption (`resumedAt`) and performing the **first equivalent, objectively identifiable correct task-progress action** in **both Mode A and Mode B** (entering/updating a valid value on the impacted or required pending task field). A Mode B recovery jump button, automatic focus movement, panel dismissal, blank click, or unnecessary backtracking does **not** stop this primary timer. | `ms` (displayed in `s`) |
| **Recovery navigation time** *(Mode B only)* | `recoveryNavTimeMs` | Interval from `resumedAt` until clicking a Context Recovery Panel action (`recovery_jump` / `recovery_dismiss`), tracked **separately** so it does not bias `resumptionLagMs`. | `ms` (displayed in `s`) |
| **Active task completion time** | `activeTaskTimeMs` | `totalElapsedMs - interruptionDurationMs` (clamped `>= 0`). | `ms` (displayed in `s`) |
| **Total elapsed time** | `totalElapsedMs` | `completedAt - startedAt`. | `ms` (displayed in `s`) |
| **Interruption duration** | `interruptionDurationMs` | `resumedAt - interruptedAt`. | `ms` (displayed in `s`) |
| **Completion status** | `status` | `completed` \| `abandoned` \| `incomplete` \| `invalidated` | enum |
| **Validation errors** | `validationErrors` | Count of failed step/form validation attempts. | integer count |
| **Post-interruption constraint errors** | `postInterruptionConstraintErrors` | Count of submission/review attempts where a value violated the post-interruption changed policy. | integer count |
| **Interaction event log** | `interactionEvents[]` | Chronological timestamped events (`field_focus`, `field_change`, `step_nav`, `recovery_jump`, `recovery_dismiss`, `validation_error`, `interruption_start`, `interruption_end`, `submit_attempt`) with unique event IDs. | array |
| **Unnecessary interactions** | `unnecessaryInteractions` | Derived count of redundant post-return navigation clicks (e.g., revisiting already-completed steps unrelated to the change event). | integer count |
| **Perceived usability (SUS)** | `sus.totalScore` | Standard 10-item System Usability Scale (1–5 Likert). Odd: `r - 1`; Even: `5 - r`; sum × `2.5` = `0–100`. | `0–100` |
| **Cognitive workload (Raw TLX)** | `rawTlx.meanScore` | Unweighted mean of 6 NASA-TLX dimensions (Mental Demand, Physical Demand, Temporal Demand, Performance, Effort, Frustration; `0–100` each). Note: Performance uses standard NASA-TLX orientation (*0 = Perfect, 100 = Failure*) so lower always means lower workload! | `0–100` |

## 5. Data Hygiene, Exclusions & Edge-Case Documentation

Every trial record explicitly tracks status and anomaly flags:

- **Abandoned sessions:** Participant stops mid-task; logged with `status: "abandoned"` and excluded from completion-time averages (reported in attrition count).
- **Page refreshes:** Restored via versioned `localStorage` and flagged `refreshCount` so evaluators can verify whether a refresh affected resumption lag.
- **Duplicate records / duplicate events:** Prevented programmatically via unique `sessionId` and `eventId` keys plus idempotent reducer guards.
- **Incomplete trials:** Missing questionnaire or unsubmitted form marked `status: "incomplete"` and separated from complete paired comparisons.
- **Demo & Pilot separation:** `isDemo: true` and `isPilot: true` records are **strictly excluded** from formal experimental aggregates and charts by default.
- **Exclusion log:** Any session excluded from analysis must carry a short `exclusionReason` (never silently deleted).

## 6. Ethics, Consent & Privacy

- Display a clear **Participant Consent & Briefing** step before Trial 1 (voluntary participation, right to withdraw anytime, purpose of study, no graded stakes).
- Collect only **anonymous Participant IDs** (`P01`, `P02`, ...). Do **not** collect names, emails, roll numbers, phone numbers, or biometric data.
- Store all data locally in the browser (`localStorage`); provide one-click CSV export and confirmation-protected local deletion.

## 7. Expert & Accessibility Evaluation

- **Heuristic Evaluation:** Mode A and Mode B inspected against Nielsen's 10 Usability Heuristics (severity 0–4).
- **Accessibility Walkthrough:** Keyboard-only flow, focus restoration after interruption/recovery, WCAG 2.1 AA contrast (`>= 4.5:1` normal text), `aria-live` announcements, `@media (prefers-reduced-motion: reduce)`, and responsive checks at `1440px`, `768px`, and `375px`.
