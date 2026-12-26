# Algorithm Explanation — ContextClue

## 1. Context Capsule Algorithm (`src/engine/capsuleEngine.js`)
1. Receives `{ trialId, scenario, stepIndex, visitedMaxStep, values, lastFieldId, envSnapshot }`.
2. Evaluates each of the 4 steps with `validateStep(step, values, envSnapshot)` to classify:
   - `completedSteps` — passed validation
   - `invalidSteps` — visited (`idx <= visitedMaxStep && idx !== stepIndex`) but invalid/incomplete
   - `pendingSteps` — not yet completed
3. Deep-clones and freezes every nested object/array via `deepCloneAndFreeze` so post-interruption mutations cannot corrupt the historical snapshot.
- **Complexity:** `O(F)` where `F = 11` fields (instantaneous).

## 2. Change-Awareness Algorithm (`src/engine/changeEngine.js`)
1. `applyEnvironmentMutation(scenario, currentEnv, alreadyMutated)`: idempotently updates `unitCap: 220 → 180` exactly once identically in Mode A and Mode B.
2. `detectEnvironmentChanges(scenario, preEnv, postEnv)`: compares `unitCap`, `totalCap`, and `deadline` keys, emitting structured `ChangeEvent` objects (`id`, `constraintKey`, `label`, `previousValue`, `newValue`, `severity`, `affectedStepIndex`, `affectedFieldId`, `reason`, `recommendedAction`).

## 3. Trial State Machine (`src/engine/trialEngine.js`)
States: `active → interrupted → returned → completed`, with exits to `abandoned` or `invalidated` from any non-terminal state. Terminal states reject further transitions.

## 4. Resumption Lag & Post-Interruption Metrics
- **Monotonic clock:** Uses `performance.now()` (immune to wall-clock adjustments) for same-document durations:
  - `totalElapsedMs = completedMonoMs - startedMonoMs`
  - `interruptionDurationMs = resumedMonoMs - interruptedMonoMs`
  - `activeTaskTimeMs = max(0, totalElapsedMs - interruptionDurationMs)`
  - `resumptionLagMs = firstCorrectActionMonoMs - resumedMonoMs` (triggered by `isResumptionStopEvent`: valid, changed, user-initiated `field_commit` on impacted/required field in **both modes**)
  - `recoveryNavTimeMs = recoveryNavMonoMs - resumedMonoMs` (Mode B only, tracked separately)
- `computePostInterruptionMetrics(events, { affectedStepIndex, changedConstraintKeys, timingInvalidated })`:
  - Deduplicates by `eventId`, finds `interruption_return`, returns `null` if missing/invalidated.
  - Counts `postInterruptionConstraintErrors` only for errors tied to a constraint key that actually changed (`unitCap`).
  - Counts `unnecessaryInteractions` only for user-initiated backward `step_nav` events to unrelated completed steps (`stepIndex < affectedStepIndex`).

## 5. Four-Order Counterbalancing (`src/engine/studyEngine.js`)
Maps participant trailing number `k` (`P01`→1, `P02`→2, ...) via `(k - 1) % 4` to one of four balanced rotations (`A/S1→B/S2`, `B/S1→A/S2`, `A/S2→B/S1`, `B/S2→A/S1`), locking Trial 1 and Trial 2 in Pilot/Formal sessions while permitting retries of abandoned/invalidated trials.

## 6. Paired Descriptive Statistics (`IA-021`)
For every metric independently:
1. Keep only eligible `formal` records matching `PROTOCOL_VERSION = '1.1'` with completed questionnaires and `status === 'completed'`.
2. Pair Mode A and Mode B only when `scenarioId` differs (reject same-scenario pairs).
3. Filter to pairs with finite numeric values in **both** modes, then compute `n`, `mean`, `median`, `min`, `max` for Mode A, Mode B, and `B − A`.

## 7. SUS & Raw NASA-TLX (`src/engine/scoring.js`)
- **SUS (`0–100`):** Odd items `(r - 1)`, even items `(5 - r)`, sum × `2.5`. Rejects missing/out-of-range answers.
- **Raw NASA-TLX (`0–100`):** Unweighted arithmetic mean of 6 dimensions (`Performance`: `0 = Perfect, 100 = Failure`).
