# Formal Evaluation Protocol

> **Protocol Version:** `1.2` · **Status:** Pending pilot completion and instructor approval (**no formal sessions collected yet**)

## Study Design
- **Design:** Within-subjects counterbalanced comparative experiment.
- **Independent Variable:** Interface Mode (`Mode A: Conventional Baseline` vs. `Mode B: ContextClue`).
- **Controlled Constants:** 4-step workflow, 11 fields, `USD 200` synthetic initial quote (enforced pre-interruption with neutral inline guidance), `10s` minimum interruption overlay, matched 2-variant active coordinator-memo secondary task (`V1` Trial 1, `V2` Trial 2; required response submission, accuracy not required to return), `unitCap: 220 → 180` mutation, identical design tokens, identical `ConstraintsPanel`.
- **Sample Framing:** Exploratory undergraduate usability study (recommended target `n = 8–12` paired participants, balanced across all 4 orders; `12` participants = `24` trials = `12` pairs).

## Inclusion / Exclusion Criteria
- **Included (Primary Paired Analysis):** `sessionType === 'formal'`, `protocolVersion === '1.2'`, `status === 'completed'`, `timingInvalidated === false`, `exclusionReason === ''`, `questionnaire.status === 'completed'`, and participant completed **both Mode A and Mode B on different scenarios**.
- **Excluded (Reported in Attrition / Exclusions):** Demo/Pilot runs, legacy Protocol `1.1` records, abandoned/withdrawn sessions, skipped questionnaires (`incomplete`), missed required interruption (`invalidated`), page reloads (`timingInvalidated: true`), and same-scenario pairs (`invalidPairs`).

## Standardized Metrics
| Metric | Exact Definition | Unit | Direction |
|---|---|---|---|
| `resumptionLagMs` | `firstCorrectActionMonoMs - resumedMonoMs` (equivalent valid, changed, user-initiated commit on impacted/required field in both modes) | ms / s | Lower |
| `recoveryNavTimeMs` | `recoveryNavMonoMs - resumedMonoMs` (Mode B only, tracked separately) | ms / s | Informational |
| `activeTaskTimeMs` | `max(0, totalElapsedMs - interruptionDurationMs)` | ms / s | Lower |
| `totalElapsedMs` | `completedMonoMs - startedMonoMs` | ms / s | Lower |
| `postInterruptionConstraintErrors` | Post-return `validation_error` events tied specifically to changed policy (`unitCap`) | count | Lower |
| `unnecessaryInteractions` | Post-return user-initiated backward `step_nav` to unrelated completed steps (`stepIndex < 2`) | count | Lower |
| `susScore` | Standard 10-item System Usability Scale | 0–100 | Higher |
| `rawTlxScore` | Unweighted 6-dimension Raw NASA-TLX (`Performance`: `0 = Perfect, 100 = Failure`) | 0–100 | Lower |

## Results
*Pending real consented participant data. Zero experimental findings claimed.*
