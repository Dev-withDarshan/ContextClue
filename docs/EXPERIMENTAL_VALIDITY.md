# Experimental Design & Validity Analysis (Protocol `1.2`)

> **Course:** `BITE311L` — Human Computer Interaction  
> **Real Evaluation Status:** **Pending** (no human participant data collected yet)

## 1. Variables & Experimental Design

- **Design:** Within-subjects, counterbalanced paired comparison (2 modes × 2 scenarios across 4 orders).
- **Independent Variable:** Recovery interface mode — **Mode A** (fair conventional baseline with live `ConstraintsPanel`, no recovery panel) vs. **Mode B** (ContextClue with immutable Context Capsule, Change-Awareness Engine, and compact reopenable 3-zone Context Recovery Panel).
- **Primary Dependent Variables:**
  1. `resumptionLagMs` — time from `interruption_return` to first valid, changed, user-initiated committed task action on an impacted/required field (`unitCost`, `totalEstimate`, `justification`, `policyAck`) or submission.
  2. `activeTaskTimeMs` — `totalElapsedMs − interruptionDurationMs`.
  3. `postInterruptionConstraintErrors` — count of deduplicated `validation_error` events matching the changed constraint (`unitCap`) after return.
  4. `unnecessaryInteractions` — count of deduplicated user-initiated backward `step_nav` events to unrelated completed steps (`stepIndex < 2`).
- **Secondary Dependent Variables:** `totalElapsedMs`, `interruptionDurationMs`, `constraintCorrectionTimeMs`, `recoveryNavTimeMs` (Mode B, reported separately), `secondaryTask.accuracy`, `secondaryTask.responseTimeMs`, 10-item `SUS` (`0–100`), 6-dimension `Raw NASA-TLX` (`0–100`, lower = lower workload).

## 2. Four-Order Counterbalancing & Secondary-Task Variant Balance

| Order | Trial 1 (Mode / Scenario / Variant) | Trial 2 (Mode / Scenario / Variant) |
|---|---|---|
| **Order 1** (`P01, P05, P09…`) | `Mode A` / `S1` / `V1` | `Mode B` / `S2` / `V2` |
| **Order 2** (`P02, P06, P10…`) | `Mode B` / `S1` / `V1` | `Mode A` / `S2` / `V2` |
| **Order 3** (`P03, P07, P11…`) | `Mode A` / `S2` / `V1` | `Mode B` / `S1` / `V2` |
| **Order 4** (`P04, P08, P12…`) | `Mode B` / `S2` / `V1` | `Mode A` / `S1` / `V2` |

Across all 4 orders:
- `V1` appears in: **2× Mode A, 2× Mode B, 2× S1, 2× S2**.
- `V2` appears in: **2× Mode A, 2× Mode B, 2× S1, 2× S2**.
- Each participant sees `V1` once and `V2` once (eliminating within-participant repeated-question recall).
- **Documented mild confounding:** `V1` is paired with Trial 1 and `V2` with Trial 2 (variant × trial-order). Pilot evaluation should compare `V1` vs `V2` accuracy and response times to check approximate equivalence.

## 3. Sample Size & Statistical Discipline

- **Pilot study:** **2–4** consenting volunteers (excluded from formal analysis). Purpose: verify instruction clarity, `S1`/`S2` scenario equivalence, `V1`/`V2` secondary-task difficulty, checkpoint UX, and timing capture.
- **Formal exploratory study:** **8–12** consenting participants (prefer sample divisible by 4 for balanced counterbalancing). **12 participants = 24 individual trials = 12 paired observations** (NOT 24 independent pairs).
- **Inclusion criteria:** Informed consent confirmed (`consentGiven === true`), Protocol `1.2`, standardized `USD 200` checkpoint committed, interruption completed with submitted secondary-task responses, un-reloaded monotonic timings, completed SUS and Raw NASA-TLX questionnaires, unique valid mode/scenario pair.
- **Analysis:** Report descriptive statistics (`n`, mean, median, min, max, `B − A` paired differences), missing-data counts, and exclusions. Apply inferential paired tests only when sample size and assumptions are explicitly checked and justified.

## 4. Threats to Validity & Honest Limitations

- **Competing cognitive activity, not complete memory wipe:** The secondary coordinator check redirects attention for ≥10s and engages active reading/matching, but does not claim to fully erase working memory (cf. Altmann & Trafton, 2002; Monk et al., 2008).
- **Small exploratory sample:** An undergraduate sample of 8–12 participants cannot establish general population effects or high statistical power.
- **Single-task-domain synthetic forms:** Administrative procurement/travel forms may not generalize to creative, collaborative, or high-stakes clinical/safety-critical domains.
- **Order × variant pairing:** Documented above (`V1` always Trial 1, `V2` always Trial 2).
- **Hawthorne / demand effects:** Mitigated by neutral participant briefing, blind-neutral facilitator script, and hiding research hypotheses from task screens.

## 5. Genuine Results Reporting Template (Empty Until Data Collected)

| Metric | Mode A Mean (SD / Median) | Mode B Mean (SD / Median) | Paired Diff (B − A) | Paired `n` | Notes |
|---|---|---|---|---|---|
| Resumption lag (s) | *Pending* | *Pending* | *Pending* | *0* | — |
| Active task time (s) | *Pending* | *Pending* | *Pending* | *0* | — |
| Post-interruption constraint errors | *Pending* | *Pending* | *Pending* | *0* | — |
| Unnecessary backward interactions | *Pending* | *Pending* | *Pending* | *0* | — |
| Secondary-task accuracy (0–1) | *Pending* | *Pending* | *Pending* | *0* | Secondary check |
| Secondary-task response time (s) | *Pending* | *Pending* | *Pending* | *0* | Secondary check |
| SUS score (0–100) | *Pending* | *Pending* | *Pending* | *0* | Higher is better |
| Raw NASA-TLX (0–100) | *Pending* | *Pending* | *Pending* | *0* | Lower is better |

*Excluded / withdrawn / invalidated sessions:* **Pending**  
*Qualitative pilot observations & iterations:* **Pending**
