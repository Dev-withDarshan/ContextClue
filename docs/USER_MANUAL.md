# User Manual — ContextClue

## 1. Starting the Application Locally
Double-click or run `start-dev.cmd` inside `D:\ContextClue`, then open `http://127.0.0.1:5173/`.

## 2. Navigation
- **Overview (`#/`):** Product summary and one-click Quick Demo launches (Mode B / Mode A).
- **Run Task (`#/run`):** Switch between **Practice Form** (free exploration of `S1` & `S2` with auto-saved local drafts) and **Guided Session** (Demo / Pilot / Formal Study).
- **Evaluation Lab (`#/lab`):** View genuine locally recorded sessions, filter by `Formal Study` / `Pilot` / `Demo`, inspect paired comparisons & Recharts bar charts, export CSV / event-log JSON, or delete records with confirmation.
- **Methodology (`#/methodology`):** Evaluator-facing summary of fairness guarantees, 4-order counterbalancing, and exact metric definitions.

## 3. Running a Guided Session
1. Enter an anonymous Participant ID (e.g., `P01`). Do **not** enter real names or roll numbers.
2. Select Session Type (`Demonstration`, `Pilot Study`, or `Formal Study`).
3. For Pilot/Formal sessions, read the briefing and check informed consent (mode & scenario are auto-locked by counterbalancing).
4. Complete the 4-step request using the synthetic initial quote (`USD 200`). When you commit `unitCost` on Step 3, a brief controlled interruption occurs and the unit-cost cap updates (`220 → 180`).
5. Review & submit your request, then complete the SUS and Raw NASA-TLX questionnaire.

## 4. Exporting & Managing Data
- **Export CSV:** Downloads a formula-safe RFC 4180 CSV containing all recorded columns.
- **Export Events JSON:** Downloads anonymized interaction event logs for independent metric recomputation.
- **Note:** Browser `localStorage` is specific to your browser and origin (`localhost` vs. GitHub Pages). Export backups before clearing site data.
