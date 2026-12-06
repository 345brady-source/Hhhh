---
phase: 18-ui-overhaul
plan: 09
subsystem: ui
tags: [css, investor-portal, help-assistant, playwright-check]

requires:
  - phase: 18-06
    provides: the console's Ask me anything (help-entry markup, C3)
  - phase: 18-07
    provides: investor pages in the regal look (portal.js, portal.css)
provides:
  - the regal investor frame (top row, centred masthead, sticky tab row, navy footer) and NS.portalKit.askEntry
  - Ask me anything in the tab row (one element, a 44x44 magnifier at 900px and under) and in every header that had the footer Help
  - look-investor-frame.js (INVESTOR FRAME, 5 parts, gate: browser)
affects: [18-10, 18-11 (onboarding.js, portal.css, diy.css after this plan), 18-12 owner check]

tech-stack:
  added: []
  patterns:
    - "One Ask element per page restyled by width; at 900px and under the header's wrappers take display: contents so lockup, Ask and Menu share one bar"
    - "Sticky header with a negative top (-124px) so the rule, top row and masthead scroll away and the tab row stays"
    - "askEntry(t) only on render paths that draw NS.portalFooter() (headWith(ask) where a header constant is shared with a footerless branch)"

key-files:
  created:
    - .planning/phases/18-ui-overhaul/checks/look-investor-frame.js
  modified:
    - assets/js/portal.js
    - assets/js/onboarding.js
    - assets/js/diy.js
    - assets/js/coinvestor.js
    - assets/css/portal.css
    - assets/css/diy.css
    - .planning/phases/18-ui-overhaul/checks/same-screens.js
    - .planning/phases/07-help-chatbot/checks/help-chat.js
    - .planning/phases/07-help-chatbot/checks/help-preview.js
    - .planning/phases/06-onboarding-forms-w-9-and-w-8-collected-in-the-investor-onboa/checks/real-firm.js

key-decisions:
  - "Ask me anything is added to the sign-in page and the co-investor/invitation message pages too: measured on the start tree, each drew the footer Help (the plan's note said they had none)"
  - "Brand header option: the frame rows take --nav-bg; the current tab takes --nav-marker (pt-mast-brand) and the Ask control the header's text colours (help-entry-brand), so both stay legible (4.54:1 measured)"
  - "Sign out stays a link in both places (already A href #sign-in at the start commit); the desktop part asserts both"

requirements-completed: [UI-04, UI-05, UI-09, UI-10, UI-11]

duration: GATE_PENDING
completed: 2026-12-06
---

# Phase 18 Plan 09: Investor frame and Ask me anything Summary

GATE_PENDING
