# Facilitator Guide — ContextClue Evaluation Sessions

> **Protocol Version:** `1.1` · **Do NOT coach participants on expected outcomes or upcoming policy changes.**

## Before Each Session
1. Launch ContextClue locally using `start-dev.cmd` (or the approved deployed URL).
2. Confirm browser zoom is `100%`, notifications are silenced, and you are on a clean browser profile (or have backed up & cleared prior test runs).
3. Verify the participant has read `PARTICIPANT_BRIEFING.md` and verbally confirmed voluntary participation.
4. Enter the next sequential anonymous ID (`P01`, `P02`, `P03`, `P04`, ...).

## Enforced Counterbalancing (Protocol v1.1)
ContextClue automatically locks Trial 1 and Trial 2 for Pilot and Formal sessions:

| Participant | Order | Trial 1 | Trial 2 |
|---|---|---|---|
| `P01`, `P05`, ... | Order 1 | Mode A + `S1` | Mode B + `S2` |
| `P02`, `P06`, ... | Order 2 | Mode B + `S1` | Mode A + `S2` |
| `P03`, `P07`, ... | Order 3 | Mode A + `S2` | Mode B + `S1` |
| `P04`, `P08`, ... | Order 4 | Mode B + `S2` | Mode A + `S1` |

## During the Session
- Do **not** mention that the unit-cost cap will change from `USD 220` to `USD 180` during the interruption.
- Remind participants to use the synthetic initial quote (`USD 200`) shown in the Reference & Policy panel.
- Do **not** point to the Context Recovery Panel or the updated `Current Constraints` panel after the interruption.
- If a participant refreshes accidentally, continue normally and note that the app automatically flags `timingInvalidated: true`.
- If a participant withdraws, use **End Session → Withdraw** (no record retained) or **Record as Abandoned** (counts toward attrition only).

## After Each Session
1. Confirm Trial 1 and Trial 2 both completed their questionnaires (skipping saves as `incomplete`, excluded from primary comparisons).
2. Open **Evaluation Lab → Export CSV** and **Export Events JSON** to save a local backup **outside the Git repository** (never commit participant exports).
