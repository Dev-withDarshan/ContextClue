# Test Report

> **Status:** Released **`v1.1.0`** / Protocol **`1.2`** on `main`. Verified via clean `npm ci`, ESLint (`0` errors/warnings), Vitest (**`74/74` across 17 suites**), Vite production build (`0` warnings), full + `--omit=dev` `npm audit` (`0` vulnerabilities), and **user-reported manual acceptance walkthrough** (synthetic `TEST1` pair — not genuine participant research data).

## Summary (`v1.1.0` — `main`)

| Category | Status | Evidence |
|---|---|---|
| Clean `npm ci` | **PASS** | `added 252 packages in 11s`, exit `0` |
| ESLint (`npm.cmd run lint`) | **PASS** | `0` errors, `0` warnings (exit `0`) |
| Vitest (`npm.cmd test` on `main`) | **PASS** | `17` suites, **`74 passed (74)`** (`2.39s`, exit `0`) |
| Production build (`npm.cmd run build`) | **PASS** | `base: './'`, `673` modules (`index-Cko0tMqf.js 330.94 kB` gzip `99.99 kB`, lazy `LabPage-D_wOdXdB.js 466.60 kB` gzip `133.86 kB`, `0` warnings) |
| Full & prod-only `npm.cmd audit` | **PASS** | `found 0 vulnerabilities` on both (exit `0`) |
| Manual acceptance walkthrough (user-reported) | **PASS** | Verified `USD 200` checkpoint, mandatory secondary task, withdrawal dialog & keyboard a11y, response preservation on cancel, questionnaire save/persistence, counterbalanced `A/S1` + `B/S2` (`TEST1`), compact/reopenable Mode B recovery & field focus, paired analytics/charts, scoped CSV/JSON exports, and responsive layout |
| Genuine pilot & formal participant evaluation | **NOT VERIFIED (Pending)** | Zero real participant records collected or fabricated (`TEST1` is synthetic software testing only) |

*Note: Previous `v1.0.0` baseline verification (`64/64` tests + user-reported manual acceptance) is preserved on `main` and tag `v1.0.0`.*

## Requirement Reconciliation Matrix

See [09_FINAL_PROJECT_AUDIT.md](./audits/09_FINAL_PROJECT_AUDIT.md) and [ACCEPTANCE_CRITERIA.md](./ACCEPTANCE_CRITERIA.md).
