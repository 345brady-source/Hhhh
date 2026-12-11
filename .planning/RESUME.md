# Where the work stands (2026-12-11 12:00 UTC)

Owner, 2026-12-11: "ok continue building the portal". Everything below is on GitHub (345brady-source/Hhhh).

## The trees

| Branch | Commit | What it is |
|---|---|---|
| `claude/trusting-lovelace-14uut5` (main) | this file's commit | **Now holds the final tree**: wip/final-merge (64a73752) merged as 7aa37cf4. Phases 17 and 19 are on main. |
| `wip/final-merge` | `64a73752` | The final tree as merged: deaf145f + the gate19 fixes (ff265c84, 12591352, ae75bf0c, 52f87ba7, 24de6cfd) + preview template utf-8 (72ea8fa0) + phone viewport and creator thumbnails (64a73752). |
| `wip/19-25-final` | `95a4b103` | gate19 report 19-25-FINAL.md; walk19.js and 19-WALKTHROUGH.md (e3a4d029). |
| `wip/final-checks17b` | `a68cc4c6` | gate17 on deaf145f: 86 ok / 4 FAIL, all ruled. |
| `wip/19-45-shots-final` | `c3f3e6de` | `OWNER-SHOTS.md`, index of every screenshot set for the owner. |

## Preview link (owner)

https://claude.ai/artifact/6cRRq4nYpEQMKu23q3tbP6, version `1796989999-9478`, built from ae75bf0c + the template lines
of 72ea8fa0/64a73752 + pagecreator.js of 64a73752 (the product files equal 64a73752). Build: `python3
.planning/tools/preview/build.py <out>`, key bumped to `b19-<commit>`, cyrillic/greek/vietnamese/math/symbols font files
left out, diy-portal.html also as index.html.

## Measured on the final tree

- gate19 on deaf145f: 156 ok / 13 FAIL; every FAIL fixed (re-run PASS on the fix commit) or ruled (TWO PERSONS, MEASURE,
  AGREEMENT NAME: NOT RUN without the confidential agreement or owner-set; CSP PAGES: WebKit not installed; SLOPLINT19:
  26 WARN, 0 FAIL, from the owner-approved mockup colours, kept for the owner to decide).
- gate17 on deaf145f: 86 ok / 4 FAIL, all ruled. Server tests 756/0.
- After the fixes: LAYOUTS19 12497/0 (full, in the gate) and atrium 1249/0; LAYOUT ATRIUM 849/0; PHONE LAYOUT 4; SAME
  SCREENS 11; SHOTS19 studio-preview 20/0; EDITOR19 10 parts PASS on 64a73752; walk19 preview 94 PASS / 0 FAIL on the
  built preview at 1280 and 390.

## Found, not fixed (needs the owner)

- Page creator, office layout: a block the layout does not draw (Home's Hero) gets a 24px light placeholder strip across
  the canvas, which overlaps the top of the page (the "Davis Family Trust" heading). The investor's own view is clean.
  No plan says how such blocks are shown; how it should look is a design decision.

## Next steps on resume

1. Owner's Task 3 (phase 17): `.planning/phases/17-crm-connection/17-WALKTHROUGH.md` "Task 3", sent to him 2026-12-11.
2. Everything else waits for the owner (below) or outside inputs.

## Owner decisions recorded

- PD-28 (Phone column in the CRM file) and PD-9 (joint holders without a portal email are not sent to the CRM): no answer
  within 15 minutes of the 04:29 UTC push; both kept as built (no new work; either can change on the owner's word).
- Cancelled deal stays Cancelled on re-invite (21:42 default, the plan's rule).
- Held by the owner: 01.4 reader plans 34-62. Blocked on outside inputs: 08-03, 09-08, 10-13. 18-12 is the owner's walk.

## Waiting for the owner (nothing here is called ready until he checks it)

- Screenshots: `OWNER-SHOTS.md` on `wip/19-45-shots-final` lists every set (19-45 final, 19-46, 19-49, 19-47, 19-48,
  19-51, fix-vit, 17-04-shots, 17-07-shots).
- Words to approve: 19-45 photo hint; 17-05 toast "Sync started."; 17-04 "Download CRM file", its hint, CSV header,
  toasts "The offering-email column shows the choices last read from your server." and "CRM file downloaded".
- Phase 17 Task 3 (iPhone and live HubSpot).
- Known narrow case left as reported: a sample firm seeded Nov 11-27, never reloaded, set to Follow device after seeding,
  opens in Light once (corners kept).
- The signature dialog's tab bar on desktop is back to its phase 3 style (9px shorter) since ee691038.

The running log of every decision and measurement is `.planning/AUTOPILOT.md`.
