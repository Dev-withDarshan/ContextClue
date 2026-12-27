# Final Project Report — ContextClue

- **Title:** Design and Usability Evaluation of an Interruption-Resilient Interface for Multi-Step Digital Tasks
- **Course:** `BITE311L` — Human Computer Interaction (Syllabus Version `1.0`)
- **Software Version:** `v1.1.0` (Release Candidate) · **Protocol Version:** `1.2` (legacy `1.1` preserved separately)
- **Repository:** `https://github.com/Dev-withDarshan/ContextClue`
- **Status:** Release Candidate (pending final external audit & real participant data collection)

## 1. Abstract
Modern multi-step digital workflows are frequently interrupted by notifications, lookups, and task switches. Conventional forms preserve typed inputs, yet they discard the user's mental context—failing to summarize where the user stopped, what policy constraints changed during the interruption, and what requires attention next. **ContextClue** is a local-first React/Vite research application that pairs an interruption-resilient interface (**Mode B**) against an unsabotaged conventional baseline (**Mode A**) across two structurally matched synthetic 4-step scenarios (`S1`: Conference Travel Request, `S2`: Equipment Procurement Request). Built-in telemetry, enforced 4-order counterbalancing, standardized questionnaires (10-item SUS and unweighted 6-dimension Raw NASA-TLX), matched-subset paired statistics, and formula-safe CSV/event-log exports provide a reproducible undergraduate HCI evaluation platform. *No participant data has been collected or fabricated.*

## 2. Problem Statement & Motivation
When users resume an interrupted multi-step task, working memory decay produces **resumption lag**, redundant backtracking, elevated perceived cognitive workload, and post-interruption errors—particularly when underlying constraints (such as reimbursement or procurement caps) change while the user is away.

## 3. Research Gap & Defensible Novelty
Established HCI research documents task interruptions (Altmann & Trafton, 2002; Mark et al., 2008), resumption cues (Czerwinski et al., 2004), external cognition (Scaife & Rogers, 1996; Sharp et al., 2019), and context-aware interfaces (Dey, 2001). ContextClue does **not** claim to be the world's first interruption-recovery system. Its undergraduate contribution is an integrated, deterministic, zero-backend educational testbed uniting:
1. Immutable **Context Capsule** state capture with zero extra pre-interruption user effort.
2. Deterministic **Change-Awareness Engine** diffing pre- vs. post-interruption environment snapshots.
3. Calm 3-zone **Context Recovery Panel** (*Where You Stopped*, *What Changed*, *Recommended Next Action*).
4. Fair, reproducible **Mode A vs. Mode B Evaluation Lab** under protocol `v1.2` (with non-destructive coexistence for legacy `v1.1` records).

## 4. BITE311L Syllabus Alignment
Strongest alignment is with **Module 3 (Cognitive Aspects)** and **Module 7 (Evaluation)**, with full CO1–CO5 traceability documented in [HCI_SYLLABUS_MAPPING.md](./HCI_SYLLABUS_MAPPING.md).

## 5. System Architecture & Technology Stack
- **Frontend:** React 19, Vite 6 (`base: './'` for static hosting), plain CSS design tokens (WCAG 2.1 AA).
- **State & Storage:** React Hooks + versioned, schema-validated `localStorage` (`schemaVersion: 1`, `protocolVersion: '1.2'`; legacy `'1.1'` isolated).
- **Visualization & Export:** Lazy-loaded Recharts (`LabPage`) + RFC 4180 CSV with formula-injection protection + anonymized JSON event-log export.
- **Testing & Quality:** Vitest 5, jsdom 31, Testing Library, ESLint 9 (`0` errors/warnings, `0` npm vulnerabilities).

## 6. Evaluation Status
Evaluation methodology is finalized under `docs/research/`. **No real participant sessions have been conducted yet.** Results remain pending pilot testing and consented formal data collection.
