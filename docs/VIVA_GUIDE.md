# Viva Guide — ContextClue (52 Questions & Answers)

> Comprehensive preparation from beginner fundamentals to advanced engineering and HCI research-methodology defense.

## Section A — Project Fundamentals (Q1–Q10)

1. **What is ContextClue in one sentence?**
   A local-first React/Vite HCI research application that tests whether explicit task-state recovery and constraint change awareness reduce resumption lag, post-interruption errors, and cognitive workload during multi-step digital tasks.
2. **What real-world problem does it solve?**
   Users filling out multi-step forms (travel requests, procurement, applications) get interrupted by messages or lookups. Normal forms keep typed values, but users forget *where they stopped*, *what changed while away*, and *what to do next*.
3. **Why isn't this just another to-do or form app?**
   It combines an interruption-resilient interface (**Mode B**) with a fair baseline (**Mode A**), standardized interruption simulator, automated telemetry, counterbalancing, SUS/Raw NASA-TLX questionnaires, and formula-safe exports for empirical HCI evaluation.
4. **Who are the target users?**
   Primary: students and knowledge workers performing multi-step digital tasks. Secondary: HCI student researchers running controlled evaluations. Tertiary: faculty reviewers assessing methodology and reproducibility.
5. **What is a Context Capsule?**
   A deep, immutable snapshot of the user's task context (scenario, current step, validated completed/invalid/pending steps, form values, last active field, pre-interruption environment, capture timestamp) captured automatically before an interruption.
6. **What is the Change-Awareness Engine?**
   A deterministic JavaScript diff engine that compares pre-interruption vs. live environment snapshots and emits structured change alerts showing previous value, new value, severity, affected field, and recommended action.
7. **What are the two task scenarios?**
   `S1` (Conference Travel Request) and `S2` (Equipment Procurement Request), each having 4 steps, 11 fields (`10` required, `1` optional), identical validation rules, and identical `USD 200` synthetic initial quotes.
8. **Why do you need two different scenarios?**
   Because in a within-subjects study each participant uses both Mode A and Mode B. Using different structurally matched scenarios prevents participants from simply memorizing Trial 1 answers.
9. **Does ContextClue use AI, paid APIs, or a backend?**
   No. Deterministic JavaScript keeps logic transparent, reproducible, free, privacy-preserving, and easy for an undergraduate developer to defend.
10. **What is the current research result status?**
    Zero real participant sessions have been collected yet. All evaluation results are honestly marked pending; no usability scores or improvements have been fabricated.

## Section B — HCI Theory & BITE311L Syllabus (Q11–Q22)

11. **Which BITE311L modules align most strongly with ContextClue?**
    **Module 3 (Cognitive Aspects)** and **Module 7 (Evaluation)**, with supporting alignment to Modules 1, 2, 5, and 6.
12. **Which Course Outcomes (COs) are addressed?**
    All five (`CO1` principles, `CO2` cognitive theories/models, `CO3` UCD methodology & tools, `CO4` empirical evaluation & recommendations, `CO5` prior-work research & presentation).
13. **What is resumption lag?**
    The time between returning to an interrupted task and performing the first objectively valid task-progress action. ContextClue operationalizes it with monotonic `performance.now()` timing.
14. **How does Memory-for-Goals theory relate to your project?**
    Altmann & Trafton (2002) explain that suspended task goals decay in working memory during interruptions; retrieval cues (like Context Capsule summaries) help reinstate the goal faster.
15. **How is external cognition applied?**
    Instead of forcing users to mentally track completed steps and changed caps, the Context Recovery Panel externalizes that state onto the screen (Scaife & Rogers, 1996; Sharp et al., 2019).
16. **How do you bridge Norman's Gulfs of Execution and Evaluation?**
    Zone 2 (*What Changed*) bridges the **Gulf of Evaluation** (understanding the new system state). Zone 3 (*Recommended Next Action*) bridges the **Gulf of Execution** (acting directly on the impacted field).
17. **How is Recognition rather than Recall applied?**
    Showing `USD 220 → USD 180` and validated step checklists allows participants to recognize what changed rather than recalling prior values from memory.
18. **How is Hick's Law applied?**
    The Context Recovery Panel limits immediate choices to a maximum of **2 actions** (primary: review changed field; secondary: dismiss & continue).
19. **How is Fitts's Law applied?**
    Interactive targets use `min-height: 44px`, and the primary recovery CTA sits prominently inside the focused recovery panel.
20. **How are Gestalt principles applied?**
    Proximity and figure-ground separation organize the recovery panel into three distinct bordered zones: *Where You Stopped*, *What Changed*, and *Recommended Next Action*.
21. **Which Nielsen heuristics are strongest here?**
    H1 (Visibility of System Status), H3 (User Control & Freedom), H4 (Consistency & Standards), H5 (Error Prevention), H6 (Recognition vs. Recall), and H8 (Aesthetic & Minimalist Design).
22. **Do you claim ContextClue is the world's first interruption-recovery system?**
    No. Prior work establishes interruption cues, external cognition, and context awareness. ContextClue's contribution is an integrated, transparent, zero-backend undergraduate evaluation testbed combining capsule capture, deterministic constraint diffing, and fair counterbalanced testing.

## Section C — Architecture & Engineering (Q23–Q35)

23. **Why React + Vite + plain CSS?**
    React keeps modular UI boundaries clean (`TaskWorkspace`, `InterruptionOverlay`, `ContextRecoveryPanel`, `LabPage`), Vite gives fast builds and easy code splitting, and plain CSS custom properties provide full control over WCAG AA tokens with zero framework bloat.
24. **How do Mode A and Mode B avoid duplicating form code?**
    Both modes render the exact same `TaskWorkspace` component with identical validation rules and `ConstraintsPanel`. Only `TrialRunner` conditionally enables `capsuleEngine`, `changeEngine`, and `ContextRecoveryPanel` in Mode B.
25. **Why is `ContextCapsule` deeply frozen (`Object.freeze`)?**
    So post-interruption form edits or environment mutations cannot accidentally mutate the historical pre-interruption snapshot through shared JavaScript object references.
26. **How does `capsuleEngine` decide if a step is completed?**
    It runs `validateStep()` on every step rather than trusting `stepIndex`, accurately classifying `completedSteps`, `invalidSteps` (visited with errors), and `pendingSteps` (`IA-026`).
27. **How do you guarantee the environment mutates only once?**
    `applyEnvironmentMutation` checks an `alreadyMutated` flag and compares the live value against the target value (`220 → 180`), making repeated calls idempotent.
28. **How do you handle bundle size from Recharts?**
    `LabPage` (which imports `recharts`) is lazy-loaded via `React.lazy` + `<Suspense>`, reducing initial JS from `765.79 kB` to `~315 kB` (`~96 kB` gzip) and eliminating Vite chunk warnings (`M5-001`).
29. **Why hash routing (`#/run`, `#/lab`) instead of BrowserRouter?**
    Hash routing works cleanly on free static hosts like GitHub Pages subpaths (`/ContextClue/`) without needing server-side rewrite rules, and adds zero extra dependencies.
30. **Why `base: './'` in `vite.config.js`?**
    Relative asset paths ensure JS/CSS chunks load properly both on `http://127.0.0.1:5173/` and under a GitHub Pages subpath (`/ContextClue/`).
31. **How is the skip-to-content link safe with hash routing (`IA-001`)?**
    `handleSkipLink` calls `event.preventDefault()`, moves focus directly to `#main-content`, and scrolls cleanly without mutating `window.location.hash`.
32. **How do you prevent write-failure retry loops (`IA-007`)?**
    Persisted `draft` state is strictly separated from transient feedback (`storageWarning`, `saveMessage`). The persistence `useEffect` does not depend on feedback state, so a failed write attempts once and stops.
33. **How do you protect against losing a completed session on save failure (`IA-019`)?**
    `ACTIVE_SESSION` is cleared only *after* `saveEvaluationSession` returns `{ ok: true }`. On failure, `TrialRunner` keeps the completed session in memory and offers **Retry Save** and **Download Local JSON Backup**.
34. **What happens if `localStorage` contains corrupt session history?**
    `saveEvaluationSession` checks `loadEvaluationSessions()` first and refuses to overwrite corrupt or unsupported JSON (`reason: 'corrupt_history'`), preserving existing data for recovery.
35. **Why is `localStorage` origin-specific important to document?**
    Data recorded on `localhost:5173` lives in a different browser origin than GitHub Pages, so they never sync automatically. Evaluators export CSV/JSON backups externally.

## Section D — Experimental Methodology & Validity (Q36–Q46)

36. **Why is Mode A not sabotaged?**
    Sabotaging the baseline (e.g., wiping form inputs or adding delays) invalidates scientific comparison. Mode A preserves all inputs, shares identical styling, shows updated constraints, and suffers the exact same interruption & mutation.
37. **How does 4-order counterbalancing work?**
    Participants rotate across `A/S1→B/S2`, `B/S1→A/S2`, `A/S2→B/S1`, and `B/S2→A/S1` via `(participantNumber - 1) % 4`, controlling both learning/order effects and scenario differences.
38. **Why is `resumptionLagMs` NOT stopped by clicking the Mode B Recovery Panel button?**
    Stopping Mode B's timer on a recovery click would unfairly reward an orientation click unavailable in Mode A. Both modes stop the primary timer only on an equivalent valid, changed, user-initiated `field_commit` on an impacted/required field (`IA-002` / `IA-022`). Mode B recovery clicks are recorded separately as `recoveryNavTimeMs`.
39. **Why use `performance.now()` instead of only `Date.now()`?**
    `performance.now()` is monotonic (never jumps backward or forward if the system clock adjusts), producing reliable same-document duration measurements.
40. **What happens if a participant refreshes mid-trial?**
    The restored trial is flagged `timingInvalidated: true` (`exclusionReason: 'page_reload_during_trial'`) instead of inventing or restarting timings.
41. **Why must missing metrics remain `null` instead of `0`?**
    Treating a missing timing or error count as `0` falsely implies instantaneous performance or zero errors and biases group averages downward.
42. **How do paired statistics avoid subset bias (`IA-021`)?**
    For every metric independently, `buildEvaluationSummary` includes only paired participants who have finite numeric observations in **both Mode A and Mode B**, computing Mode A mean, Mode B mean, and `B − A` from that identical subset.
43. **Why exclude skipped questionnaires from eligible completed trials (`IA-018`)?**
    Skipping SUS/Raw TLX marks the session `incomplete` (`questionnaire_skipped`) so primary paired comparisons analyze only fully completed trials.
44. **How are Demo, Pilot, and Formal records separated?**
    Every session record carries `sessionType: 'demo' | 'pilot' | 'formal'`, and `Evaluation Lab` / `buildEvaluationSummary` filter strictly to a single type and `PROTOCOL_VERSION = '1.1'`.
45. **Why standardize the initial quote at `USD 200` without mentioning the cap change?**
    Because `200` is valid before the interruption (`<= 220`) and becomes invalid after (`> 180`), ensuring every formal trial genuinely experiences the policy-change recovery task without spoiling it upfront (`IA-017`).
46. **Why can't a small undergraduate sample prove statistical significance?**
    Small convenience samples (`n < 20`) lack statistical power and generalizability. Results must be framed honestly as exploratory descriptive findings.

## Section E — Security, Accessibility & Testing (Q47–Q52)

47. **What is CSV formula injection and how do you prevent it?**
    Spreadsheets execute cells starting with `=`, `+`, `-`, or `@` as formulas. `sanitizeCsvCell` prefixes any cell starting with those triggers—even after leading whitespace or control characters—with `'`, then applies RFC 4180 quoting.
48. **How do you prevent XSS?**
    React automatically escapes interpolated text, and `dangerouslySetInnerHTML` is never used.
49. **How is the Interruption Overlay made accessible (`IA-023`)?**
    `role="alertdialog"`, `aria-modal="true"`, focus containment (`Tab`/`Shift+Tab`), `inert` + `aria-hidden` on background trial bar & form, scrollable container for short screens, safe Withdraw button, and focus restoration on return.
50. **How is SUS scored?**
    Odd items (1, 3, 5, 7, 9): `r - 1`. Even items (2, 4, 6, 8, 10): `5 - r`. Sum all 10 contributions and multiply by `2.5` to get `0–100`. Stored scores are **recomputed and verified** during validation (`IA-020`).
51. **Why is Raw NASA-TLX Performance oriented `0 = Perfect, 100 = Failure`?**
    That follows the standard NASA-TLX orientation so lower numeric values consistently represent lower perceived workload across all 6 dimensions.
52. **What testing strategy verifies the application?**
    Automated Vitest + Testing Library regression suites covering pure engines (`capsuleEngine`, `changeEngine`, `trialEngine`, `validation`, `scoring`, `csvExport`, `studyEngine`), storage resilience, modal focus traps, all 4 Mode × Scenario end-to-end combinations, ESLint, Vite production build, and `npm audit` (full + `--omit=dev`).
