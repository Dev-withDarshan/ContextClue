# Pilot Evaluation Protocol

> **Protocol Version:** `1.2` · **Status:** Pending execution (`n = 2–4` non-study participants; strictly excluded from formal statistics)

## Objectives
1. Verify that **S1 (Conference Travel Request)** and **S2 (Equipment Procurement Request)** are approximately equivalent in completion time, clarity, and difficulty.
2. Confirm the standardized `USD 200` initial quote reliably triggers the `field_commit` interruption checkpoint on Step 3 in both scenarios.
3. Check whether the `10s` minimum interruption duration and matched `V1`/`V2` coordinator-memo secondary tasks feel balanced, clear, and realistic without frustrating participants.
4. Catch any confusing wording in form labels, validation errors, SUS, or Raw NASA-TLX items.

## Procedure
1. Select Session Type: **`Pilot Study`**.
2. Run `n = 2–4` volunteers across `S1` and `S2` using the enforced counterbalancing orders.
3. Observe silently and record qualitative confusion points (do not coach).
4. Export pilot CSV separately and verify every column (`resumptionLagMs`, `totalElapsedMs`, `constraintCorrectionTimeMs`, `postInterruptionConstraintErrors`, `unnecessaryInteractions`, `susScore`, `rawTlxScore`) populates cleanly without unexpected `null`s or negative numbers.
5. Make any wording fixes before starting formal data collection. If protocol semantics change, bump `PROTOCOL_VERSION`.

## Results
*Pending actual pilot sessions. Zero pilot data fabricated.*
