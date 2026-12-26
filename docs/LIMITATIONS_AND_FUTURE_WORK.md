# Limitations & Future Work

## Current Limitations
1. **No real participant data collected yet:** Formal and pilot sessions remain pending; Evaluation Lab honestly displays empty states.
2. **Simulated single-change task scope:** MVP models two 4-step synthetic forms with one standardized policy update (`220 → 180`). Real-world workflows often involve multiple simultaneous changes and browser tab switching.
3. **Browser-local persistence:** `localStorage` is device/browser/origin-specific and does not sync across machines or between `localhost` and GitHub Pages.
4. **Interactive browser checks:** Windows headless Chrome enforces a `500px` minimum viewport and `chrome_devtools` MCP was unavailable in the build environment, so true `375px`/`390px` interactive Device Mode, live screen-reader testing, and live console streams require manual verification.
5. **Statistical scope:** Future undergraduate student samples (`n < 20`) should be framed as exploratory descriptive studies rather than population-level proofs.

## Future Work
- Run the approved pilot (`n = 2–4`) and formal counterbalanced evaluation (`n = 8–16+`).
- Explore multi-change interruption scenarios and non-numeric constraint drift (e.g., shifted deadlines).
- Build a lightweight browser extension proof-of-concept applying Context Capsules to real web forms.
- Add optional inferential statistical exports (e.g., Wilcoxon signed-rank test in R/Python from exported CSV + event logs).
- Conduct formal screen-reader (NVDA/VoiceOver) and WCAG 2.2 AA accessibility sessions.
