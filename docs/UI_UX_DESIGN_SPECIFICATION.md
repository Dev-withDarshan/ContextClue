# UI/UX Design Specification — ContextClue

> **Status:** Draft (Milestone 1 — Planning Only). Intended to guide both Figma wireframing and Phase 4 CSS implementation.

## 1. Visual Identity & Design Principles

ContextClue should look like a **calm, credible, real-world civic/enterprise workflow tool** — not a flashy AI demo or cluttered dashboard.

### Anti-Clutter Guardrails

- **No** excessive gradients, glowing cards, decorative badges, or meaningless animations.
- **No** fake dashboard statistics or placeholder charts.
- **Every element serves a task or research purpose.**

## 2. Color System (Design Tokens)

Designed for **WCAG 2.1 AA contrast (`>= 4.5:1` for normal text, `>= 3:1` for large text and UI borders)**:

| Token | Value | Role | Contrast / Usage |
|---|---|---|---|
| `--color-bg` | `#F7F8FA` | Page background | Calm, neutral off-white reduces eye fatigue |
| `--color-surface` | `#FFFFFF` | Cards, forms, modals | Clear figure-ground separation (Gestalt) |
| `--color-surface-subtle` | `#EEF1F5` | Sidebar, table headers, Mode A subtle grouping | Low-contrast structural tint |
| `--color-border` | `#D0D7DE` | Input and card borders | Clean separation without heavy shadows |
| `--color-text` | `#18212B` | Primary body & headings | High contrast (`> 15:1` on white) |
| `--color-text-muted` | `#4A5568` | Helper text, metadata, captions | `> 7:1` on white |
| `--color-primary` | `#1D4ED8` | Primary actions, active step, focus accents | Calm trustworthy blue (`> 6.5:1` with white text) |
| `--color-primary-hover` | `#1E40AF` | Hover state for primary controls | Clear interactive feedback |
| `--color-warning-bg` | `#FEF3C7` | Change-awareness warning background | Scannable without harsh alarm |
| `--color-warning-text` | `#92400E` | Warning text / icon | `> 6.5:1` on `#FEF3C7` |
| `--color-danger` | `#B91C1C` | Validation errors, destructive actions | Clear error signaling (`> 6:1` on white) |
| `--color-success` | `#0F766E` | Completed steps, saved state | Calm teal-green (`> 5:1` on white) |
| `--color-focus-ring` | `#1D4ED8` | 2px outline + 2px offset | Visible keyboard focus everywhere |

## 3. Typography & Spacing Scale

- **Font stack:** System-first clean sans-serif for instant load and zero external font tracking:
  `Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`
- **Monospace (for IDs, timestamps, diff values):**
  `ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`
- **Type scale:**
  - Page title (`h1`): `28px / 1.25` (weight 600–700)
  - Section heading (`h2`): `20px / 1.35` (weight 600)
  - Card/panel title (`h3`): `16px / 1.4` (weight 600)
  - Body text: `15px / 1.55` (weight 400)
  - Labels / helper text: `13px / 1.45` (weight 500 for labels, 400 for help)
- **Spacing scale (4px base unit):** `4, 8, 12, 16, 24, 32, 48px`.
- **Interactive target minimum:** `min-height: 44px` for primary buttons and key recovery actions (**Fitts's Law**).

## 4. Layout & Wireframe Blueprints

### A. Context Recovery Panel (Mode B — Appears After Interruption)

Positioned as a focused, calm, non-blocking top banner/panel (or centered dialog on small screens) with **3 scannable Gestalt zones**:

```text
+-----------------------------------------------------------------------+
|  Welcome back — Context Recovered                         [Dismiss]   |
+-----------------------------------------------------------------------+
|  1. WHERE YOU STOPPED                                                 |
|     Conference Travel Request  •  Step 3 of 4: Budget & Justification |
|     Last active field: Estimated Lodging Cost                         |
|     Your note: "Check hotel rate against department cap"              |
|     [✓] Trip Details   [✓] Transport   [●] Budget   [ ] Review        |
+-----------------------------------------------------------------------+
|  2. WHAT CHANGED WHILE YOU WERE AWAY  (1 action required)             |
|     ! Lodging cap updated:  $220/night  →  $180/night                 |
|       Reason: Updated policy threshold during session.                |
+-----------------------------------------------------------------------+
|  3. RECOMMENDED NEXT ACTION                                           |
|     [ Review Lodging Cap & Resume ]     [ Continue Without Jumping ]  |
+-----------------------------------------------------------------------+
```

*Notice:*
- Maximum **2 action buttons** (**Hick's Law**).
- Clear **old → new** comparison (**Recognition rather than Recall**).
- Single obvious primary CTA with generous click target (**Fitts's Law**).
- Zero clutter, zero emojis in final UI (use crisp accessible inline SVG icons with `aria-hidden="true"`).

### B. Interruption Overlay

```text
+-----------------------------------------------------------------------+
|  Interruption in Progress                         Remaining: 00:12    |
|                                                                       |
|  Quick check from your coordinator:                                   |
|  "Please select which code represents FY27 Academic Travel."          |
|   ( ) TRV-26    ( ) TRV-27    ( ) OPS-27                              |
|                                                                       |
|  Your task progress is preserved.                                     |
|                        [ Return to Task ]                             |
+-----------------------------------------------------------------------+
```

*(Note: Background task form is hidden via `aria-hidden` and CSS visibility so participants cannot visually scan the form during the interruption.)*

### C. Responsive Breakpoints

| Breakpoint | Target | Layout Adaptation |
|---|---|---|
| `>= 1024px` | Desktop / Laptop | Centered max-width `1080px` workspace; horizontal 4-step progress bar; side-by-side Evaluation Lab charts |
| `768px – 1023px` | Tablet | Single-column charts; compact horizontal step bar; comfortable touch targets |
| `< 768px` | Mobile | Stacked vertical step summary; full-width stacked recovery CTA buttons; scrollable data table wrapper |

## 5. Standard UI States (Every View Must Support)

| State | Expected Behavior |
|---|---|
| **Empty** | Clear explanation + single primary CTA (e.g., Evaluation Lab with 0 runs explains how to start a session). |
| **Loading / Transition** | Brief subtle transition or disabled button label (`Saving...`, `Exporting...`) — no fake long spinners. |
| **Error** | Inline plain-language message naming the problem and how to fix it (e.g., *"Estimated lodging cost exceeds the updated cap of 180. Enter 180 or less, or add an exception note."*). |
| **Success** | Clear non-blocking confirmation (e.g., *"Session P01 (Mode B) saved locally."*). |

## 6. Keyboard & Accessibility Checklist

- Skip-to-content link at top of page.
- Full Tab / Shift+Tab navigation across all inputs, step buttons, dialogs, and charts.
- Escape key dismisses non-blocking recovery banner (but **does not** accidentally abort an active timed interruption without confirmation).
- Focus moves cleanly to the Recovery Panel heading on return (Mode B) and to the first impacted input when clicking **"Review Change & Resume"**.
- `aria-live="polite"` region announces step changes, draft saves, and interruption returns for screen-reader users.
- Respects `@media (prefers-reduced-motion: reduce)`.
