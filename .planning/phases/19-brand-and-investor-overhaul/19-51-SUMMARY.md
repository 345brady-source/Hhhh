# 19-51 SUMMARY: Split Screen and Monolith draw each investment's photo on Home

Owner default (2026-12-08 16:34 UTC): draw each investment's photo in both layouts, in each layout's own look.

## Plan (short, two layouts: built directly)
1. RED: LAYOUTS19 photos expects investment photos in l (split) and m (monolith) rows; their mockups show none, so the
   check places mockup h's row images (with h's alt) as their investment photos (layoutlib19 ROWS_FROM, SLOTS_BY_MOCK).
2. JS: both layouts call the parts with `pic: true` (P.investment / P.investments: `[data-slot="investment"]`, NS.pictures,
   the sponsor's alt) and no longer force ip-nopic; an investment without a photo gets ip-nopic from the parts, and a broken
   one from NS.layout.after, so the no-photo row is drawn exactly as before.
3. CSS (tokens only): Split a 3:2 square-edged picture (--ls-thumb 7.5rem, phones --ls-thumb-phone 6rem) beside the name
   and kind, the figures under both, only on `.ip-inv:not(.ip-nopic)`; Monolith a 4:5 greyscale picture (as its cover,
   --lay-m-thumb 5rem, phones 4.5rem) standing on the baseline of the name's line.

## Not done
- The Investments page (portal.js, shared by all ten layouts) draws no investment photo in any layout; nothing changed there.

## Checks (final tree before the w12-cand merge, then after it)
- LAYOUTS19 photos split,monolith: RED on 025ae47b+check (4 FAIL: photos 0 of 3), then PASS.
- LAYOUTS19 all ten: own PASS (60); screens PASS (eight layouts in the first run, nightdesk and timeline re-run after the
  browser crashed at the 2-hour mark); photos, facts+honours and contrast PASS in separate runs.
- SAME SCREENS investor-desktop,investor-phone vs bd6a7ed0: PASS for all ten layouts; after the merge PASS for split and monolith.
- FRAME19 PASS (7), MANAGED SAME 19 PASS (4), server 716/0; after the merge server 718/0.
- VARIANTS19 default,home split,monolith after the merge: PASS (2).
- SLOPLINT19: only bento WARN 4, nightdesk WARN 5, office WARN 13; split and monolith 0.
