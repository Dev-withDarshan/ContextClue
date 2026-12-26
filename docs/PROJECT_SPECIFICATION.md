# Project Specification — ContextClue

> **Status:** Draft (Milestone 1 — Planning Only). Requires user approval before implementation begins.

## 1. Project Identity

| Field | Value |
|---|---|
| Project Name | ContextClue |
| Academic Title | Design and Usability Evaluation of an Interruption-Resilient Interface for Multi-Step Digital Tasks |
| Subject | Human-Computer Interaction (HCI) |
| Workspace | `D:\ContextClue` |
| Repository | `https://github.com/Dev-withDarshan/ContextClue` |
| Baseline Tag | `v0.0.1` |

## 2. Problem Statement

Modern knowledge workers and students frequently experience interruptions (messages, alerts, quick lookups, context switches) while performing multi-step digital tasks such as submitting travel requests, procurement forms, or applications. Conventional interfaces preserve raw form values at best, but they do not preserve the **user's mental context**: which stage they reached, what changed in the environment while they were away, what they intended to do next, and which pending constraints remain.

When returning after an interruption, users experience **resumption lag**, elevated cognitive load, redundant navigation (clicking back through earlier steps to re-orient), and avoidable errors (submitting outdated values after policy or deadline changes).

## 3. Project Vision & Objectives

Develop an **interruption-resilient interface prototype** paired with a built-in **HCI Evaluation Laboratory** to empirically compare:

- **Mode A (Conventional Baseline):** Standard multi-step form interface with normal input persistence but no context recovery capsule or change-awareness alerts.
- **Mode B (ContextClue):** Same multi-step form enhanced with Context Capsule capture, Change-Awareness Engine alerts, and a concise Context Recovery Interface.

### Primary Objectives

1. Reduce **resumption time** (time from returning to a task until the first productive task action) compared to the conventional baseline.
2. Reduce **post-interruption errors**, especially missed updates to policy/deadline constraints that changed during the interruption.
3. Reduce **unnecessary interactions** (redundant step-back checks and disoriented navigation) after interruptions.
4. Measure **perceived cognitive workload** and **usability** using standardized, self-reported instruments (Raw NASA-TLX and System Usability Scale).
5. Provide a reproducible, privacy-preserving, local-first evaluation workflow with CSV export and honest reporting (zero fabricated data).

## 4. Target Users

| User Group | Role in ContextClue | Needs |
|---|---|---|
| **Primary: Task Participants (Students / Knowledge Workers)** | Perform multi-step digital tasks under controlled interruptions in Mode A and Mode B | Clear task guidance, minimal friction, accessible layout, fair instructions |
| **Secondary: Student Researcher / Evaluator** | Sets up evaluation sessions, triggers/controls interruptions, inspects recorded metrics, exports CSV | Counterbalancing support, clean data separation, transparent formulas, zero manual spreadsheet errors |
| **Tertiary: Academic Reviewer / Professor** | Reviews HCI rigor, methodology, architecture, and reproducibility | Honest baseline, clear metrics, syllabus traceability, well-structured documentation |

## 5. Essential vs. Optional Scope

### Essential Features (MVP — Must Have)

| ID | Feature | Description |
|---|---|---|
| `F-01` | Dual Equivalent Task Scenarios | Two 4-step synthetic scenarios (S1: Conference Travel Request, S2: Equipment Procurement Request) with equivalent field counts, validation rules, and change triggers for counterbalanced testing. |
| `F-02` | Mode A (Conventional Baseline) | Standard 4-step wizard with normal input persistence and validation, **without** sabotaging the user (no artificial delays or data loss). |
| `F-03` | Context Capsule (Mode B) | Captures workflow stage, completed/pending actions, relevant form inputs, last focused field, timestamp, and optional user intention note. |
| `F-04` | Interruption Simulator | Controlled interruption overlay (timed pause + optional quick secondary lookup prompt) triggered at a defined task checkpoint or manually by evaluator. |
| `F-05` | Change-Awareness Engine | Deterministic diff comparing pre-interruption snapshot vs. live simulated environment state (e.g., budget cap change, deadline change, policy requirement update). |
| `F-06` | Context Recovery Interface (Mode B) | Compact, scannable summary on return showing: (1) Where you stopped, (2) What changed, (3) Recommended next action with focus-jump button. |
| `F-07` | HCI Evaluation Laboratory | Session setup (anonymous ID, mode/scenario pairing), automatic telemetry logging, Raw NASA-TLX + SUS forms, Recharts visual comparison (real data only), and CSV export. |
| `F-08` | Local Persistence (`localStorage`) | Safely stores active draft state, capsule snapshots, and completed evaluation sessions locally with schema versioning and reset controls. |
| `F-09` | Accessibility & Responsive UI | Keyboard navigation, visible focus states, WCAG AA contrast, semantic HTML, responsive desktop/tablet/mobile layouts, and clear loading/empty/error/success states. |

### Optional Enhancements (Post-MVP — Nice to Have)

| ID | Feature | Justification for Deferral |
|---|---|---|
| `O-01` | Figma interactive prototype link embedded in docs | Useful for Phase 3 design review; does not block core web app. |
| `O-02` | Custom evaluator-authored interruption scenarios | MVP ships with curated, equivalent S1/S2 scenarios to preserve experimental validity. |
| `O-03` | JSON session import/backup alongside CSV export | CSV satisfies analysis needs; JSON import is a convenience feature. |
| `O-04` | Additional statistical summaries (paired t-test / Wilcoxon helper) | Requires sufficient real sample size first; basic descriptive stats (mean, median, min, max) suffice for MVP. |

### Out of Scope (Explicit Exclusions)

- Backend servers, authentication, or cloud databases (unnecessary complexity).
- Paid external APIs or AI/LLM API calls (deterministic logic is transparent, reproducible, and free).
- Real personal, financial, or institutional data (synthetic/anonymised data only).
- Manipulating or sabotaging Mode A to artificially inflate Mode B results.

## 6. Approved Proposed Technology Stack

| Layer | Technology | Beginner-Friendly Justification |
|---|---|---|
| UI Framework | React | Component-based structure keeps Mode A, Mode B, Recovery Capsule, and Eval Lab cleanly separated and easy to read. |
| Build Tool | Vite | Fast local dev server and simple zero-boilerplate build on Local Disk `D:`. |
| Language | JavaScript (ES Modules) | Directly understandable for an undergraduate developer without extra TypeScript configuration overhead. |
| Styling | Plain CSS (CSS Custom Properties) | Zero framework lock-in; complete control over design tokens, contrast, spacing, and responsiveness. |
| State Management | React Hooks (`useState`, `useEffect`, `useReducer`, `useContext`) | Built into React; avoids unnecessary external state libraries (Redux, Zustand). |
| Persistence | Browser `localStorage` | Free, local-first, privacy-preserving, no database setup required. |
| Visualization | Recharts | Simple React-friendly charting library for comparing Mode A vs. Mode B evaluation metrics. |
| Data Export | Custom RFC 4180 CSV utility | Zero dependencies; includes CSV formula-injection protection. |
| Design & Prototyping | Figma | Industry-standard tool for wireframing and reviewing layouts prior to coding. |
| Version Control | Git & GitHub | Already initialized and synchronized at `Dev-withDarshan/ContextClue`. |

## 7. Prior Work & Novelty Assessment

> **Claim Boundary:** ContextClue does **not** claim to be the world's first interruption-recovery or context-aware interface. The underlying cognitive concepts and resumption cues are well established in HCI literature.

### Comparison with Relevant Prior Work

| Research Area | Representative Established Concepts / Work | What Is Already Known | How ContextClue Builds on It |
|---|---|---|---|
| **Task interruptions & resumption lag** | Altmann & Trafton (2002), *Memory for Goals*; Mark, Gudith & Klocke (2008), cost of interrupted work | Interruptions disrupt prospective memory, causing measurable **resumption lag**, higher error rates, and increased cognitive strain on return. | Operationalizes a controlled, repeatable interruption overlay inside a realistic multi-step form to measure resumption lag directly in-browser. |
| **Resumption cues & task recovery** | Czerwinski, Horvitz & Wilhite (2004), diary study of task switching; Trafton et al. (2003), interruption cues | Visual cues and brief reminders prior to or after an interruption can aid re-orientation to suspended tasks. | Combines cue-based restoration (`ContextCapsule`: stage, completed/pending, last focused field, optional intention note) into a 3-zone summary panel. |
| **External & distributed cognition** | Scaife & Rogers (1996); Sharp, Rogers & Preece (2019), *Interaction Design* (BITE311L textbook) | Offloading mental state onto external representations reduces working memory burden. | Externalizes both *user state* and *changed task constraints* so users rely on recognition rather than recall. |
| **Context-aware interfaces** | Dey (2001), context-aware computing | Systems that model relevant context (state, environment changes) can adapt presentation to reduce manual effort. | Uses a lightweight, deterministic client-side **Change-Awareness Engine** (snapshot diffing) rather than opaque ML/AI or sensors. |

### ContextClue's Proposed Implementation Contribution (Undergraduate Scope)

1. **Unified, client-side educational testbed:** Integrates *Context Capsule capture*, *deterministic environment Change-Awareness diffing*, *3-zone Context Recovery UI*, and a *counterbalanced Mode A vs. Mode B Evaluation Laboratory* in one zero-backend React/Vite application.
2. **Focus on mid-interruption state drift:** Specifically pairs personal task resumption (*where I stopped*) with environment change awareness (*what policy/constraint changed while I was away*), evaluated fairly against an unsabotaged conventional baseline.
3. **Reproducible transparency:** Every metric formula, exclusion flag, SUS/Raw TLX calculation, and CSV export is inspectable and understandable by an undergraduate student and examiner.

## 8. Scientific Fairness & Integrity Rules

1. **No Mode A sabotage:** Mode A retains typed form values during interruptions just like a well-built conventional form.
2. **Equivalent task complexity:** `S1` and `S2` have identical step counts, comparable required fields, standardized trigger points, and analogous simulated change events (verified via pilot evaluation prior to formal study).
3. **Transparent telemetry:** Every metric formula is documented in `docs/USABILITY_EVALUATION_PLAN.md` and visible in the exported CSV.
4. **Exploratory framing & zero fabrication:** Small undergraduate samples are framed honestly as exploratory usability evaluations. Evaluation charts show an honest empty state until real participant sessions are recorded.

## 9. Key Assumptions & Constraints

- All development, packages, and builds remain on Local Disk `D:\ContextClue` wherever configurable.
- No global OS modifications or unnecessary global installations are made.
- Official course syllabus (`BITE311L`, Version `1.0`) is mapped in `docs/HCI_SYLLABUS_MAPPING.md`; the university PDF is **not** committed to the public GitHub repository.
