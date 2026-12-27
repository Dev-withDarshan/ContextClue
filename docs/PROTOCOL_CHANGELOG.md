# Protocol Changelog

## Software Version vs. Research Protocol Version

ContextClue tracks two **separate** version numbers intentionally:

- **Software version (`package.json`, Git tag, e.g., `v1.1.0`):** Reflects application code, UI polish, bug fixes, accessibility improvements, and CI configuration.
- **Research protocol version (`PROTOCOL_VERSION`, e.g., `1.2`):** Reflects the **experimental procedure** experienced by participants (interruption task, checkpoint rules, timing/inclusion definitions, and data schema).

Two software releases can share the same protocol version if a bug fix does not alter the experimental manipulation (for example, `v1.0.0` used Protocol `1.1`). When the experimental manipulation changes materially—such as replacing an optional single lookup with a required matched two-item secondary task—a **new protocol version** must be issued so data from the two procedures are never silently pooled together.

---

## Protocol `1.2` (`v1.1.0` Release Candidate)

### Experimental Changes
- Replaced the optional single-question interruption check with a **matched 2-variant active secondary task** (`V1` for Trial 1, `V2` for Trial 2) consisting of a short synthetic coordinator memo and 2 code/location lookup items (3 options + `"Not sure"`, no embedded answer cues).
- Made secondary-task response submission **required** (alongside elapsed `minDurationSec`) to enable `Return to Task` in **Pilot** and **Formal** sessions. Correctness is **not** required—incorrect and `"Not sure"` answers are accepted cleanly.
- Added **pre-interruption checkpoint enforcement** (`checkpointGuard`) in Pilot and Formal sessions: neutral inline feedback directs participants to the synthetic quoted cost (`USD 200`) and blocks advancing past Step 3 until the standardized quote is committed and the interruption runs, without leaking the upcoming `220 → 180` cap change.
- Added separate secondary-task telemetry (`secondaryTask`: `variantId`, `attempted`, `itemsPresented`, `itemsAttempted`, `itemsCorrect`, `accuracy`, `responseTimeMs`). Primary metrics (`resumptionLagMs`, `activeTaskTimeMs`, `postInterruptionConstraintErrors`, `unnecessaryInteractions`) remain **unchanged**.

### Legacy `1.1` Record Compatibility & Migration Strategy
- `SUPPORTED_PROTOCOL_VERSIONS` includes both `'1.1'` and `'1.2'`.
- Existing genuine Protocol `1.1` records remain readable and valid **without** requiring `secondaryTask` fields.
- Protocol `1.1` records are **never** overwritten, silently discarded, or pooled into Protocol `1.2` comparisons.
- Participant assignment, four-order counterbalancing, duplicate-trial detection, Evaluation Lab tables/counts, and default CSV/JSON exports are strictly isolated by `protocolVersion`.
- The Evaluation Lab displays a clear notice when legacy `1.1` records are present and provides a separate **Export Legacy v1.1 Backup** button alongside **Backup All CSV**.

---

## Protocol `1.1` (`v1.0.0` Released Baseline)

- Four-order counterbalanced within-subjects design (`Mode A` vs `Mode B` × `S1` vs `S2`).
- Standardized `USD 200` initial quote and `unitCap: 220 → 180` mutation across both scenarios.
- Optional single-item interruption lookup check with `10s` minimum pause.
- Monotonic same-document timing (`performance.now()`), reload invalidation, matched-subset paired statistics, SUS, Raw NASA-TLX, RFC 4180 formula-safe CSV export, and anonymized JSON event-log export.
