# HCI Syllabus & Concept Mapping — BITE311L

> **Source:** Official course syllabus PDF supplied by the student (not committed to this public repository per copyright/permission policy).
>
> **Course Metadata:**
> - **Course Code:** `BITE311L`
> - **Course Title:** `Human Computer Interaction` (`L-T-P-C: 3-0-0-3`, Total Lecture Hours: `45`)
> - **Syllabus Version:** `1.0`
> - **Approval:** Recommended by Board of Studies (`12-10-2022`); Approved by Academic Council No. 68 (`19-12-2022`)
> - **Primary Textbook:** Sharp, Rogers & Preece, *Interaction Design: Beyond Human-Computer Interaction*, 5th Edition, Wiley, 2019.
> - **Reference Books:** Kim (CRC Press, 2015); Shneiderman, Plaisant, Cohen & Jacobs (5th Ed., Pearson, 2009); Dix, Finlay, Abowd & Beale (3rd Ed., Pearson, 2003).

---

## 1. Course Outcome (CO) Alignment

| CO | Official Course Outcome (Verbatim) | ContextClue Alignment | Evidence / Artifact |
|---|---|---|---|
| **CO1** | Apply the principles and guidelines of human-computer interaction that must be considered when designing interactive systems | **Strong** — Applies visibility of system status, consistency, recognition over recall, error prevention, accessibility, usability goals, and UX goals across both modes and the Context Recovery Panel. | `UI_UX_DESIGN_SPECIFICATION.md`, `PROJECT_SPECIFICATION.md` |
| **CO2** | Analyse the design process, theories, models and interaction types for the problem statement | **Strong** — Applies cognitive frameworks (attention, working memory, external cognition, mental models, Gulfs of Execution & Evaluation) and form-based/dialog interaction types to interruption recovery. | `PROJECT_SPECIFICATION.md`, `USER_JOURNEY_AND_INTERACTION_FLOW.md` |
| **CO3** | Formulate suitable methodology for the problem statement using appropriate methods, procedures and tools for the various phases of product development life cycle process | **Strong** — Uses structured UCD lifecycle: requirements (`M1`), personas & journeys (`M1`), wireframing/prototyping (`M1`/Figma), incremental React/Vite construction (`M2`–`M6`), and verification (`M7`). | `DEVELOPMENT_ROADMAP.md`, `SYSTEM_ARCHITECTURE.md`, `ACCEPTANCE_CRITERIA.md` |
| **CO4** | Predict, assess, evaluate and recommend the appropriate design to the target users | **Strong** — Built-in counterbalanced A/B Evaluation Lab measuring resumption lag, active time, errors, unnecessary interactions, SUS, and Raw NASA-TLX, plus heuristic evaluation and walkthroughs. | `USABILITY_EVALUATION_PLAN.md`, `HCI_EVALUATION.md` |
| **CO5** | Learn the current state of research and development in human-computer interaction and make an effective study on any computer-based application and present for the assessments as an individual or team | **Moderate–Strong** — Grounds the project in established prior work on interruptions, resumption lag, external cognition, and context awareness; documents reproducible findings honestly for viva presentation. | `PROJECT_SPECIFICATION.md` (§ Prior Work & Novelty), `docs/VIVA_GUIDE.md` *(scheduled M8)* |

---

## 2. Official Module Alignment (Honest Coverage)

> **Coverage Note:** ContextClue does **not** claim complete coverage of all 8 modules. Its **strongest alignment** is with **Module 3 (Cognitive Aspects)** and **Module 7 (Evaluation)**.

| Module | Official Title & Hours | Coverage | Mapped Syllabus Topics | ContextClue Feature / Deliverable |
|---|---|---|---|---|
| **Module 1** | Human Computer Interaction (6 hrs) | **Strong** | Good and Poor Design, Interaction Design, UX, Understanding Users, Accessibility & Inclusiveness, Usability Goals, UX Goals, Design Principles | Mode A vs. Mode B comparison, WCAG AA design tokens, keyboard/focus accessibility, reduced-motion support (`UI_UX_DESIGN_SPECIFICATION.md`) |
| **Module 2** | Interaction Design Process and Conceptualizing Interaction (6 hrs) | **Moderate** | Design Process, Conceptualizing Interaction, Conceptual Models, Interface Metaphors (*"Context Capsule"*), Interaction Types (instructing/form-based) | `ContextCapsule` metaphor, conceptual model of interruption recovery, shared `TaskFormShell` (`SYSTEM_ARCHITECTURE.md`) |
| **Module 3** | **Cognitive Aspects (6 hrs)** | **Primary / Strongest** | Attention, Perception, Memory, Problem-Solving, Planning, Reasoning & Decision-Making, Cognitive Frameworks, Mental Models, Gulfs of Execution & Evaluation, Information Processing, Distributed Cognition, External Cognition | **Core focus:** targets attention switching, working memory decay, resumption lag, offloading state via external cognition (`ContextCapsule` + `ChangeDiff`), bridging Gulf of Evaluation (*what changed?*) and Gulf of Execution (*what to do next?*) |
| **Module 4** | Social and Emotional Interaction (6 hrs) | **Minimal / Partial** | Emotions and the User Experience, Expressive and Annoying Interfaces | Calm, non-alarming warning styling to reduce frustration during interruptions (assessed via Raw NASA-TLX frustration item). Social/co-presence/emotional AI/anthropomorphism topics are **not** in scope. |
| **Module 5** | Discovering Requirements (6 hrs) | **Moderate** | Interfaces Types, Ethical Design Concerns, Data Gathering for Requirements, Personas, Capturing Interaction with Use Cases | Anonymous participant IDs, informed consent, zero unnecessary personal data, 3 user personas, structured user journeys (`USER_JOURNEY_AND_INTERACTION_FLOW.md`) |
| **Module 6** | Interaction Design Process (7 hrs) | **Moderate–Strong** | Prototyping (low-fidelity wireframes → high-fidelity working prototype), Conceptual Design, Concrete Design, Construction | ASCII wireframes & Figma plan (`UI_UX_DESIGN_SPECIFICATION.md`), concrete React/Vite implementation roadmap (`DEVELOPMENT_ROADMAP.md`) |
| **Module 7** | **Evaluation (6 hrs)** | **Primary / Strongest** | Why/What/Where/When Evaluation, Usability Testing (Methods, Tasks, Users), Labs & Equipment, Conducting Experiments, Heuristic Evaluation, Walk throughs, A/B Testing, Fitts's Law | **Core focus:** counterbalanced within-subjects A/B Evaluation Lab, pilot study, Mode A vs. Mode B telemetry, SUS & Raw NASA-TLX, Nielsen's heuristics, keyboard walkthrough, Fitts's Law sized primary recovery CTAs (`USABILITY_EVALUATION_PLAN.md`) |
| **Module 8** | Contemporary Issues (2 hrs) | **Not Directly Covered** | *(No subtopics specified in syllabus PDF)* | Context-resilient UI design is relevant to modern multitasking workflows, but no syllabus-specific Module 8 subtopics are claimed. |

## 3. Supporting Foundational Principles (External to Official Syllabus List)

- **Nielsen's 10 Usability Heuristics** (H1 Visibility of System Status, H3 User Control, H4 Consistency, H5 Error Prevention, H6 Recognition vs. Recall, H8 Minimalist Design)
- **Hick's Law** (maximum 2 primary/secondary actions in the Context Recovery Panel)
- **Gestalt Principles** (figure-ground separation and proximity across the 3 recovery zones)
- **SUS** (Brooke, 1996) & **Raw NASA-TLX** (Hart, 2006 unweighted variant)
