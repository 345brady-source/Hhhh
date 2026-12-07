---
phase: 18-ui-overhaul
plan: 07
subsystem: ui
tags: [css, investor-portal, charts, playwright-check]

requires:
  - phase: 18-02
    provides: tokens, panel system in base.css
  - phase: 18-03
    provides: --brand-fill / --brand-fill-ink (garish primary deepened)
provides:
  - investor pages in the regal look (Home ladder and figure row, ledgers and phone statement blocks, annotated chart, list panels, settings panels, sign-in panel, subscribe and link pages as panels)
  - look-investor-pages.js (INVESTOR PAGES LOOK, 5 parts, gate: browser)
affects: [18-09 investor frame, 18-12 owner check]

tech-stack:
  added: []
  patterns:
    - "Phone statement blocks: td[data-label] grid with ::before label (Ysabeau SC) and ::after dotted leader"
    - "Investor links/fills on --brand-fill only; --pt-link scoped to .pt/.dlg"

key-files:
  created:
    - .planning/phases/18-ui-overhaul/checks/look-investor-pages.js
  modified:
    - assets/css/portal.css
    - assets/js/charts.js
    - assets/js/portal.js

key-decisions:
  - "Chart: cfg.color kept only as the fallback inside var(--brand-fill, cfg.color) for the latest column"
  - "Tax document and co-investor link pages: words compared with the base tree inside look-investor-pages (pages part), not in SAME SCREENS"

requirements-completed: [UI-01, UI-07, UI-09, UI-10, UI-11]

duration: GATE_PENDING
completed: 2026-12-05
---

# Phase 18 Plan 07: Investor pages in the regal look Summary

GATE_PENDING
