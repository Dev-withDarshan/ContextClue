# Results Interpretation Guide

> **Integrity Rule:** Never claim statistical significance, general population effects, or superiority of ContextClue without adequate real data and appropriate analysis.

## Reading ContextClue's Evaluation Lab
1. **Check sample integrity first:** Inspect `Total Records`, `Eligible Complete`, `Paired Participants`, `Excluded`, `Incomplete Pairs`, and `Invalid Pairs`.
2. **Matched subsets per metric (`IA-021`):** Every metric row displays `(n)` — the exact number of paired participants who had finite values in **both Mode A and Mode B**. Missing values (`null`) are **never** converted to `0`.
3. **Interpreting `Diff (B − A)`:**
   - For **time, errors, unnecessary interactions, and Raw NASA-TLX** (*lower is better*): a **negative** `B − A` means Mode B was lower in your sample.
   - For **SUS** (*higher is better*): a **positive** `B − A` means Mode B scored higher in your sample.
4. **Descriptive vs. inferential statistics:**
   - With small undergraduate samples (`n < 20`), report **mean, median, min, max, and individual paired differences** honestly as an *exploratory usability finding*.
   - Do **not** generalize to all users or claim "proven statistically significant" without sufficient power and appropriate paired non-parametric/parametric tests (e.g., Wilcoxon signed-rank or paired t-test after checking assumptions).

## Reporting Threats to Validity
Always disclose: small sample size, convenience student sample, controlled synthetic task simplicity, short single interruption duration, and novelty/expectancy effects.
