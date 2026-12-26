# Live Classroom / Viva Demo Guide (5 Minutes)

1. **Overview (`#/`, 30s):** Explain the problem (interruption resumption lag & mid-task constraint changes) and point out that Evaluation Lab shows an honest empty state with zero fabricated data.
2. **Launch Mode B Demo (2 min):**
   - Click **Launch Mode B Demo** → **Start Session**.
   - Complete Step 1 (`LAB-104`, `HCI Symposium`, `2027-02-10`) and Step 2 (`Rail`, `Campus Hotel`, `2`).
   - On Step 3, enter **`200`** in Estimated Lodging Cost and click out (`blur`) → **Interruption Overlay** masks the form (`10s` pause + optional coordinator check).
   - Click **Return to Task** → show the **3-zone Context Recovery Panel** (*Where You Stopped*, *What Changed: USD 220 → USD 180*, *Recommended Next Action*).
   - Click **Review Lodging Cap per Night** → jumps focus straight to `unitCost` **without auto-editing `200`**.
   - Update to **`180`**, set total **`400`**, enter justification, submit, and show the standardized **SUS + Raw NASA-TLX** questionnaire.
3. **Compare with Mode A Demo (1 min):**
   - Click **Launch Mode A Demo** to demonstrate fair baseline treatment: identical form, identical interruption, identical `USD 180` update in `Current Constraints`, **no** recovery panel.
4. **Evaluation Lab (`#/lab`, 1 min):**
   - Switch filter tab to **`Demo`** to show the real session just recorded (strictly separated from `Formal Study`), and mention **Export CSV** / **Export Events JSON**.
5. **Code & Tests (30s):** Mention `start-verify.cmd` (`ESLint`, Vitest regression suite, production build, `0` npm vulnerabilities).
