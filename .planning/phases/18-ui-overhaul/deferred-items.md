# Phase 18 deferred items (found during execution, outside the plan that found them)

## From 18-03 (2026-12-05)

1. Console message "Permissions policy violation: focus-without-user-activation is not allowed in this document."
   fails every check part that counts console errors and moves focus inside the sandboxed frame. Measured on the
   start commit e6e89912 itself: OWN FONTS --only diy-desktop fails "no page or console error" with exactly this
   message, before any 18-03 change (scratchpad exec-18-03/fonts-base.txt). The same message fails parts in
   exec-18-02b's gate (srvmode, email, tax-request). Not caused by 18-03; not fixed there (outside its files).
2. Spec rule "Keeping a garish colour regal" promises --brand-fill-ink >= 4.5:1, but a primary the rule leaves
   unchanged (OKLCH C <= 0.15 and L <= 0.60) can sit where neither white nor ink reaches 4.5:1: of 17,856 untamed
   primaries sampled (L 0.30-0.60, C 0-0.15, every 10 degrees of hue) 1,394 measure below 4.5:1, worst 4.27:1
   (#A36C6C); e.g. #2E8B57 -> ink #0B1622 at 4.29:1, #8A6FB0 -> 4.32:1. 18-03 implements the rule exactly as its plan
   requires (the nine spec examples reproduce); changing the threshold is a spec decision for the owner.

## Found during 18-08 (2026-12-05)
1. WALK3 FIXES (9) fails part deliver-desktop on 18-08's start commit 82d6fe1b itself (18-06's finished code), with
   the same numbers as on 18-08's tree: "the reason is on screen where the button was pressed, not covered ::
   alert [721,767], button [673,705], screen 800, onScreen true, seen false" (scratchpad exec-18-08/walk3-base.txt).
   Not caused by 18-08 (none of its files draws the delivery page); not fixed there.
2. intake-server.js (phase 01.4) part unchanged fails on the start tree and on 18-08's tree alike: intake.js
   "NS.intake = {" hashes fcdbb87529440140, recorded 48f32cb9213f564a (the line was changed by ed1a1c8d, 06-31,
   after 01.4-64 recorded the hash). Its PDF parts are NOT RUN: SCRATCH/public-agreements is missing on this machine.
