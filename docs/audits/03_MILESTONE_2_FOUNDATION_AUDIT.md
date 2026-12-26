# Audit 03 — Milestone 2 Foundation, Design System & Application Shell

- **Date:** 2026-12-26
- **Branch:** `feat/milestone-2-foundation` (kept separate from `main` pending independent review)
- **Baseline Tag Preserved:** `v0.0.1` → `b8e5f5aebc3383acd6d567d26c32616b67c9ee7b`
- **Local Toolchain:** Portable Node.js `v26.15.1` (`Lithium` LTS, SHA-256 verified) and `npm 11.21.3` installed solely inside `D:\ContextClue\.tools\node` (gitignored); cache inside `D:\ContextClue\.npm-cache`; temp inside `D:\ContextClue\.tmp`. No global `PATH`, execution policy, or OS changes made.

## 1. Actual Source File Tree

```text
.gitignore
.npmrc
eslint.config.js
index.html
package.json
package-lock.json
vite.config.js
src/
├── main.jsx
├── App.jsx
├── styles/
│   ├── tokens.css
│   ├── global.css
│   └── components.css
├── data/
│   └── scenarios.js
├── engine/
│   └── index.js
├── state/
│   └── storage.js
├── components/
│   ├── common/
│   │   ├── Button.jsx
│   │   ├── EmptyState.jsx
│   │   ├── NoticeBanner.jsx
│   │   └── StatusTag.jsx
│   └── layout/
│       └── AppShell.jsx
├── pages/
│   ├── HomePage.jsx
│   ├── RunTaskPage.jsx
│   ├── LabPage.jsx
│   └── MethodologyPage.jsx
└── test/
    ├── setup.js
    └── App.test.jsx
```

## 2. Dependency Inventory & Justification

| Package | Type | Version Spec | Purpose |
|---|---|---|---|
| `react` | runtime | `^19.1.0` | Component-based UI framework (approved stack) |
| `react-dom` | runtime | `^19.1.0` | Browser DOM renderer for React |
| `vite` | dev | `^6.3.5` (installed `6.4.6`) | Local dev server & production bundler (approved stack) |
| `@vitejs/plugin-react` | dev | `^4.5.0` | JSX transform & React Fast Refresh for Vite |
| `vitest` | dev | `^3.2.0` (installed `3.2.7`) | Lightweight Vite-native test runner |
| `jsdom` | dev | `^26.1.0` | Simulated browser DOM for Vitest component smoke tests |
| `@testing-library/react` | dev | `^16.3.0` | Accessible DOM-oriented component testing |
| `@testing-library/jest-dom` | dev | `^6.6.3` | Semantic DOM assertions (`toBeInTheDocument`, `toHaveAttribute`) |
| `eslint` | dev | `^9.28.0` (installed `9.39.5`) | Static code quality linting |
| `@eslint/js` | dev | `^9.28.0` | Recommended JS lint rules |
| `eslint-plugin-react-hooks` | dev | `^5.2.0` | React Hooks rule checks |
| `eslint-plugin-react-refresh` | dev | `^0.4.20` | Fast Refresh export hygiene |
| `globals` | dev | `^16.2.0` | Browser/Node globals for ESLint flat config |

*Intentionally deferred:* `recharts` is deferred to Milestone 5 (Evaluation Lab charts) so Milestone 2 keeps the minimum necessary dependencies. `package-lock.json` is retained.

## 3. Launch & Verification Commands (Local PowerShell)

```powershell
cd D:\ContextClue
$env:PATH = "D:\ContextClue\.tools\node;$env:PATH"
$env:npm_config_cache = "D:\ContextClue\.npm-cache"
$env:TEMP = "D:\ContextClue\.tmp"
$env:TMP = "D:\ContextClue\.tmp"

npm.cmd run dev      # Local server: http://127.0.0.1:5173/
npm.cmd run lint     # ESLint check
npm.cmd test         # Vitest smoke tests
npm.cmd run build    # Production build -> dist/
npm.cmd audit        # Read-only dependency audit (do NOT use --force)
```

*(PowerShell `npm.cmd` is used instead of `npm.ps1` because the system PowerShell execution policy blocks unsigned `.ps1` scripts; global policy was left untouched.)*

## 4. Verification Results & Evidence

| Check | Status | Evidence |
|---|---|---|
| Clean dependency install | **PASS** | `added 241 packages in 32s` (`npm.cmd install --no-audit --no-fund`, exit `0`) |
| Dev server startup | **PASS** | `VITE v6.4.6 ready in 198 ms` at `http://127.0.0.1:5173/` |
| Production build | **PASS** | `✓ 41 modules transformed`, `dist/index.html 0.44 kB`, `dist/assets/index-*.css 9.10 kB`, `dist/assets/index-*.js 236.80 kB`, `built in 427ms` (exit `0`) |
| ESLint | **PASS** | `npm.cmd run lint` — 0 errors, 0 warnings (exit `0`) |
| Automated smoke tests | **PASS** | `Test Files 1 passed (1)`, `Tests 3 passed (3)` in `119ms` (overview scope notice, 4-route navigation + `aria-current`, corrupt `localStorage` fallback) |
| Navigation checks (automated DOM) | **PASS** | Verified in `src/test/App.test.jsx` via `jsdom` |
| Dependency audit (`npm.cmd audit`) | **FINDINGS (Dev-Only)** | `0` runtime vulnerabilities; `5` dev-only vulnerabilities (`1` moderate, `2` high, `2` critical) in `vitest@3.2.7` / `jsdom@26.1.0` transitive packages (`@vitest/mocker`, `tinypool`, `parse5`) — all require breaking upgrades (`vitest@5.1.2`, `jsdom@31.3.0`). **Not auto-fixed** per approval gate. |
| Desktop (`1440x900`) & mobile (`375x812`) visual checks & screenshots | **NOT VERIFIED** | `chrome_devtools` MCP server was unavailable in this session; no browser tools were exposed, so screenshots could not be captured. |
| Live keyboard Tab / focus visual check | **NOT VERIFIED** | Same reason (`chrome_devtools` MCP unavailable). CSS `:focus-visible`, skip link, and `tabIndex={-1}` on `<main>` are implemented and ready for manual browser check. |
| Browser console error inspection | **NOT VERIFIED** | Same reason (`chrome_devtools` MCP unavailable). |

## 5. Findings Classified by Severity

| ID | Severity | Area | Description & Impact | Root Cause | Recommended Solution | Status |
|---|---|---|---|---|---|---|
| `M2-001` | High (Dev-Only) | Dependencies | `npm.cmd audit` reported 5 vulnerabilities in dev-only test dependencies (`@vitest/mocker`: `GHSA-82fw-gwwq-j7x9`, `GHSA-qxg6-89mg-rqv8`; `parse5`: `GHSA-wp8c-jm64-5g84`; `tinypool`: `GHSA-5gmw-xhrv-c9v3`, `GHSA-85c8-ppgw-ccpr`). **Production bundle (`react`, `react-dom`, `dist/`) has 0 affected runtime packages.** | Current ranges pinned to `vitest@3.x` / `jsdom@26.x`. | Request explicit user approval before upgrading to breaking majors (`vitest@5.1.2`, `jsdom@31.3.0`). Do **not** run `npm audit fix --force`. | Open (Needs Approval) |
| `M2-002` | Medium | Verification | Live browser visual checks, desktop/mobile screenshots, keyboard focus visual check, and browser console inspection could not be executed. | `chrome_devtools` MCP server not available in session. | Perform manual check at `http://127.0.0.1:5173/` or re-run verifier once Chrome DevTools MCP is enabled. | Open (`NOT VERIFIED`) |
| `M2-003` | Low | Test Environment | Node `v26.15.1` logs `ExperimentalWarning: localStorage is not available because --localstorage-file was not provided` and shadows jsdom's `localStorage` if unshimmed. | Node 26 experimental global behavior. | Handled cleanly via test-only in-memory `Storage` shim in `src/test/setup.js`; production code untouched. | Resolved (Workaround) |
| `M2-004` | Informational | Dependencies | `npm` printed deprecation notices for `eslint@9.39.5` and `whatwg-encoding@3.1.1`, plus an `install-scripts` notice for `esbuild@0.25.12` (Vite build still succeeded cleanly). | Upstream package lifecycle notices. | Monitor during future approved dependency upgrades. | Open (Informational) |

## 6. Acceptance Criteria Matrix (Milestone 2 Snapshot)

| ID | Status | Notes |
|---|---|---|
| `AC-01` – `AC-09` | `NOT VERIFIED` | Scheduled for Milestones 3–5 (not implemented in M2 shell) |
| `AC-10` | Partial (`NOT VERIFIED` full) | Safe `readStoredJson` corrupt-JSON fallback unit-tested; full draft/session persistence & dedup scheduled for M3–M5 |
| `AC-11` (Responsive) | `NOT VERIFIED` | CSS breakpoints implemented; live desktop/mobile screenshot check blocked on `M2-002` |
| `AC-12` (Keyboard & Reduced Motion) | `NOT VERIFIED` | Skip link, `:focus-visible`, and `prefers-reduced-motion` implemented; live keyboard walkthrough blocked on `M2-002` |
| `AC-13` (Contrast & Semantics) | `NOT VERIFIED` | WCAG AA palette tokens & semantic landmarks used; automated/live contrast check pending |
| `AC-14` (Build & Disk Hygiene) | Partial PASS | Clean `npm.cmd run build` and all files/deps/tools on `D:\ContextClue`; browser console check pending `M2-002` |
| `AC-15` (Privacy & Zero Fabrication) | **PASS (Shell)** | Zero external requests, zero personal data fields, honest empty state in Evaluation Lab |

---

## 7. Remediation & Verification Pass (2026-12-26)

### A. Dependency Security Audit (`M2-001`)

- **`npm.cmd audit --omit=dev`:** **`found 0 vulnerabilities`** (exit `0`; `prod: 4` packages — `react`, `react-dom`, and helpers).
- **Full `npm.cmd audit --json` (`5` dev-only findings out of `288` dev packages):**

| Package | Direct? | Severity | Advisory ID(s) & CWE | Practical Exposure | Patch Status |
|---|---|---|---|---|---|
| `vitest` (`3.2.7`) | Yes (dev) | Critical | `GHSA-82fw-gwwq-j7x9` (CWE-22) + via `@vitest/mocker`, `tinypool` | Zero in production (`dist/`). Local `vitest run` only executes repo-owned tests. | Requires breaking major `vitest@5.1.2` |
| `@vitest/mocker` | No (via `vitest`) | Moderate | `GHSA-82fw-gwwq-j7x9` (CWE-22), `GHSA-qxg6-89mg-rqv8` (CWE-94/116/306) | Zero in production. Not exposed to untrusted network. | Fixed in `vitest@5.1.2` (breaking) |
| `tinypool` | No (via `vitest`) | Critical | `GHSA-5gmw-xhrv-c9v3` (CWE-1321), `GHSA-85c8-ppgw-ccpr` (CWE-94/1321) | Zero in production. Requires malicious worker/run options. | Fixed in `vitest@5.1.2` (breaking) |
| `jsdom` (`26.1.0`) | Yes (dev) | High | via `parse5` | Zero in production. Runs only on local React tests. | Requires breaking major `jsdom@31.3.0` |
| `parse5` | No (via `jsdom`) | High | `GHSA-wp8c-jm64-5g84` (CWE-248) | DoS on crafted low-surrogate HTML; zero in production. | Fixed in `jsdom@31.3.0` (breaking) |

- **Non-breaking check:** Latest `vitest@3.x` is `3.2.7` and latest `jsdom@26.x` is `26.1.0` — **no non-breaking patch versions exist**.
- **Safe remediation strategy (applied in §8 below):** Upgraded `vitest` to `^5.1.2` and `jsdom` to `^31.3.0` with user approval (no `--force`).

---

## 8. Controlled Security Upgrade Verification (`M2-001` Resolved)

- **Rollback checkpoint:** Commit `7a67424` (`vitest: ^3.2.0` / `jsdom: ^26.1.0`, `241` packages).
- **Compatibility verified before upgrading:**
  - `vitest@5.1.2`: `node: ^22.12.0 || ^24.0.0 || >=26.0.0` (matches `v26.15.1`), `vite: ^6.4.0 || ^7.0.0 || ^8.0.0` (matches `vite@6.4.6`).
  - `jsdom@31.3.0`: `node: ^22.22.2 || ^24.15.0 || >=26.0.0` (matches `v26.15.1`).
- **Command used (no `--force`):** `npm.cmd install -D vitest@^5.1.2 jsdom@^31.3.0 --no-audit --no-fund` (`added 11, removed 37, changed 23`; total `241 → 215` packages).
- **Verification suite results:**
  - `npm.cmd ci --no-audit --no-fund`: **PASS** (`added 215 packages in 7s`, exit `0`)
  - `npm.cmd run lint`: **PASS** (`0` errors, `0` warnings, exit `0`)
  - `npm.cmd test`: **PASS** (`RUN v5.1.2`, `Test Files 1 passed (1)`, `Tests 3 passed (3)` in `119ms`, exit `0`; Node 26 `localStorage` warning gone)
  - `npm.cmd run build`: **PASS** (`vite v6.4.6`, `41 modules`, `dist/assets/index-DLYXWpL-.css 9.56 kB`, `dist/assets/index-ljItITIM.js 236.62 kB`, `built in 717ms`, exit `0`)
  - Full `npm.cmd audit`: **PASS (`found 0 vulnerabilities`, exit `0`)**
  - Production `npm.cmd audit --omit=dev`: **PASS (`found 0 vulnerabilities`, exit `0`)**
- **Residual findings:** None (`0` vulnerabilities). Only informational notices remain (`eslint@9.39.5` deprecation and `esbuild@0.25.12` postinstall script notice; `whatwg-encoding@3.1.1` deprecation resolved by upgrade).
- **Interactive browser verification status:** `chrome_devtools` MCP remained unavailable, and Windows headless Chrome enforces a `500px` minimum viewport width. The following remain **`NOT VERIFIED`** pending quick manual verification:

### Manual Verification Checklist (Run `start-dev.cmd` → `http://127.0.0.1:5173/`)

1. Open Chrome DevTools Device Mode at **`375×812`** and **`390×812`**: check all 4 routes have no horizontal overflow and clean stacked header/buttons.
2. Press `Tab` from the address bar/top of page: verify **"Skip to main content"** appears visibly, then `Tab` across nav links and buttons checking visible blue focus outlines.
3. Navigate `Overview → Run Task → Evaluation Lab → Methodology`, click browser **Back** and **Forward** buttons, and verify route + active `aria-current="page"` update cleanly.
4. Enter an invalid hash URL (e.g., `http://127.0.0.1:5173/#/unknown`) and confirm it safely falls back to `Overview`.
5. Open Chrome DevTools **Console** tab and confirm `0` runtime errors.
6. Enable **"Emulate CSS media feature prefers-reduced-motion: reduce"** in DevTools Rendering tab and verify transitions drop to instant.

### B. Toolchain Verification (Official LTS Confirmed)

- **Runtime check:** `process.version === "v26.15.1"`, `process.release.lts === "Lithium"`, `npm 11.21.3` (`win32` / `x64`).
- **Official `https://nodejs.org/dist/index.json` check:** Confirmed `version: "v26.15.1"`, `date: "2026-12-17"`, `lts: "Lithium"`, `npm: "11.21.3"`, `v8: "14.6.202.34"`, `openssl: "3.5.10"`.
- **Download source:** `https://nodejs.org/dist/v26.15.1/node-v26.15.1-win-x64.zip`
- **SHA-256 verified:** `d2547f11d5f9b9d227c73ae32ce7c47ea9acfdf1fe77421268909c5e0c37de1e` (matched official `SHASUMS256.txt`).
- **Engine compatibility:** `react@19.3.1` (`>=0.10.0`), `vite@6.4.6` (`^18 || ^20 || >=22`), `@vitejs/plugin-react@4.7.0` (`^14.18 || >=16`), `vitest@3.2.7` (`^18 || ^20 || >=22`), `jsdom@26.1.0` (`>=18`), `eslint@9.39.5` (`^18.18 || ^20.9 || >=21.1`), `@testing-library/react@16.3.3` (`>=18`) — all satisfied.
- **Repeatable project-local scripts added:** `start-dev.cmd` and `start-verify.cmd` configure session-local `PATH`, `npm_config_cache`, `TEMP`, and `TMP` inside `D:\ContextClue` automatically (no global env var or execution policy changes).

### C. Browser Verification & Screenshots (`M2-002`)

Using local Google Chrome (`C:\Program Files\Google\Chrome\Application\chrome.exe --headless=new`), genuine screenshots of the running app were captured and visually inspected:

- `docs/screenshots/desktop-overview.png` (`1440×900`, `87,980` bytes) — **PASS**
- `docs/screenshots/desktop-run-task.png` (`1440×900`, `80,118` bytes) — **PASS**
- `docs/screenshots/desktop-lab.png` (`1440×900`, `66,331` bytes) — **PASS**
- `docs/screenshots/desktop-methodology.png` (`1440×900`, `68,572` bytes) — **PASS**
- `docs/screenshots/mobile-overview.png` (`500×812`, `50,328` bytes) — **PASS** *(after CSS fix)*
- `docs/screenshots/mobile-run-task.png` (`500×812`, `44,008` bytes) — **PASS** *(after CSS fix)*

**Bugs caught and fixed during screenshot verification:**
1. **`vite.config.js` watcher `EBUSY` crash (`M2-005`, Resolved):** Vite watched `D:\ContextClue\.tmp`, crashing when Chrome created a locked cache DB inside `.tmp`. Added `server.watch.ignored` for `.tools/**`, `.npm-cache/**`, `.tmp/**`, and `docs/**`.
2. **Narrow-viewport header & flex wrapping (`M2-006`, Resolved):** Stacked `<header>` nav cleanly below the brand on `<= 639px`, added `min-width: 0` on flex/grid containers, and wrapped scenario card header rows (`.panel-header-row`) so status pills never clip.

**Still `NOT VERIFIED` (requires interactive DevTools / manual check):**
- True `375×812` viewport check *(Windows headless Chrome enforces a 500px minimum layout viewport and crops smaller `--window-size` requests)*.
- Interactive keyboard `Tab` / `Shift+Tab` focus-ring walkthrough, skip-link reveal on focus, browser back/forward history, and live browser console error stream.

### D. Build Reproducibility (`npm ci`)

- Stopped background dev server (which held `esbuild.exe` lock) and ran full clean `npm.cmd ci --no-audit --no-fund`: **PASS** (`added 241 packages in 6s`, exit `0`).
- `npm.cmd run lint`: **PASS** (`0` errors, `0` warnings, exit `0`).
- `npm.cmd test`: **PASS** (`3 passed (3)` in `160ms`, exit `0`; Node 26 `ExperimentalWarning` noted).
- `npm.cmd run build`: **PASS** (`41 modules`, `dist/assets/index-*.css 9.56 kB`, `dist/assets/index-*.js 236.62 kB`, `built in 662ms`, exit `0`).
- `npm.cmd audit --omit=dev`: **PASS** (`found 0 vulnerabilities`, exit `0`).
