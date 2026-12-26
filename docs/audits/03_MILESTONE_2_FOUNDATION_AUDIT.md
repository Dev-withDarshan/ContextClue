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
