# Where the work stopped (paused by the owner, 2026-12-09 06:30 UTC)

Owner, 2026-12-09: "create an artifact with what you have now, then pause everything, be sure to save your exact place and
everything as it is ... it needs to be saved in case not used for 5-6 days".

Everything below is on GitHub (345brady-source/Hhhh). Nothing lives only in a container: scratchpads are lost when a
container is reclaimed, so every check run that was in progress must be run again on resume.

## The trees

| Branch | Commit | What it is |
|---|---|---|
| `claude/trusting-lovelace-14uut5` (main) | this file's commit | Main. Does NOT yet hold phase 17 or phase 19. Last product merge: 01.4 reader work. |
| `wip/final-merge` | `deaf145f` | **The final tree.** Main + `wip/19-integ-w12-cand` (e86fc8dd) merged as `7b1cecdc`, + the phone signature pad fix `ee691038`, + the CLOSING FLOW check fix (merge `deaf145f`, check file only). Server tests 756/0 on 7b1cecdc (measured). |
| `wip/19-integ-w12-cand` | `e86fc8dd` | Phase 19 + phase 17 + every fix of Dec 8-9, before the main merge. |
| `wip/19-integ-w12` | `f62a16be` | Older phase 19 integration (superseded by cand). |
| `wip/fix-closing-name` | `d8b2ca05` | CLOSING FLOW fix, merged into wip/final-merge. |
| `wip/19-25` | (see `19-25-PAUSED.md` there) | Final gate19 run, stopped part way; walk19 + walkthrough files. |
| `wip/final-checks17` | `dda87b65` | gate17 on 7b1cecdc finished: GATE_EXIT=1, 82 ok / 8 FAIL. Of the 8: CLOSING FLOW and sigpad (both fixed since, in deaf145f/ee691038); FORM MAPS, ROLES FLOW, WALK17 setup-only in that container (not re-judged); AGREEMENT NAME NOT RUN; TWO PERSONS, MEASURE, CSP PAGES ruled. Details in `FINAL-CHECKS-PAUSED.md`. |
| `wip/sigpad-delta-checks` | `fa7928a7` | 22 checks on ee691038 PASS (SAME SCREENS 11, SIGNIN19, LAYOUTS19 6, FLOWS19 8, ESIGN LOOK, NDA ESIGN, ...). Report: `SIGPAD-DELTA-CHECKS.md`. |
| `wip/19-45-shots-final` | `c3f3e6de` | 26 gallery screenshots + `OWNER-SHOTS.md` (index of 9 screenshot branches for the owner). |
| `wip/19-42` | `c2fa286f` | `19-LAYOUTS-OWNER.md` (ten-layout owner document) and owner-pack19.js. |
| `wip/17-07-shots` | `f4164adf` | CRM screenshots. |

The three PAUSED/DELTA files above are written by the sessions as they stop; if one is missing, that session stopped
before writing it and its run must simply be repeated.

## Preview link (owner)

https://claude.ai/artifact/6cRRq4nYpEQMKu23q3tbP6, version `1796797560-ef41`, built from `ee691038` with
`python3 .planning/tools/preview/build.py <out>`, reset key bumped to `b19-ee691038` (opens as a fresh sign-up once per
browser), font subsets cyrillic/greek/vietnamese/math/symbols left out (404 files). Loaded locally at 1280 and 390:
0 errors, 0 failed requests. The CLOSING FLOW fix changed only a check, so the preview's product files match deaf145f.

## Still failing or not run on the final tree (failures first)

1. **CLOSING FLOW**: FIXED in the check (merged, deaf145f). The name "Harbor Ridge Capital data <date>.json" is on
   purpose since 1c6b1d32 (a served firm's short name is built as sign-up builds it; NEW FIRM RELOAD requires it); the
   file-name rule of 15-20-PLAN line 79 is unchanged. RED/GREEN: CLOSING FLOW 3 parts PASS, NEW FIRM RELOAD 2, server 756/0.
2. **Full gate19 on the final tree**: not finished (stopped ~1 h 40 m in). Must be re-run on the final tree now (deaf145f). Restarts kill long runs: run it without GATE_FRESH after the first start (passed steps are reused on
   the same tree), launched with nohup + setsid, with a send_later relaunch every 40 minutes.
3. **Full gate17 on the final tree**: see `wip/final-checks17`. FORM MAPS failed only for a missing DejaVu font in
   that container (PASS standalone with it).
4. Ruled, not new: TWO PERSONS and MEASURE (reader side, held by the owner); CSP PAGES console-webkit/portal-webkit
   (WebKit not installed: NOT RUN); AGREEMENT NAME and TWO PERSONS are NOT RUN in a container without the confidential
   agreement (it is never fetched there).

5. **PHONE LAYOUT editor-desktop** (new, not ruled; on 7b1cecdc too, base bd6a7ed0 passes): in "field editor, a marked
   field's properties", line #51 is base "Filled in from onboarding" against plan "Letter boxes (0 for none)". Most likely
   main's 01.4-19 letter-box work (fieldeditor.js) entering phase 18/19's screen records through the merge, the way
   phase 17's CRM block did; not yet investigated. Next: find the commit, then add it to the records with the plan named
   (or fix the product if it is a side effect), RED/GREEN as for fix-p17-records.
6. FLOWS LOOK fails only when P18_BASE_COMMIT is unset (it then reports that as a failed check); with
   P18_BASE_COMMIT=bd6a7ed0 it passes 6/6. Run it with that env.
7. Not run on the final tree: help-screens.js (phase 7) and screen-edges.js (phase 6) (no gate marker).

## Passed on the final tree (measured)

- Server tests 756/0 (7b1cecdc).
- Phase 3 signatures 70/70 x3, phase 4 signing-step 75/75, phase 2 editor 104/104, SAME SCREENS investor desktop/phone
  (ee691038).
- Reader: PARTS COMB PASS, phase 1 classes 71/71, walk 20/20; phase 5 record-check 40/40 (7b1cecdc).
- INVESTOR SIGNIN PASS, FRAME19 PASS (ee691038). LAYOUTS19 was still running.

## Next steps on resume, in order

1. (Done: the CLOSING FLOW fix is merged onto `wip/final-merge`.)
2. (Preview: the CLOSING FLOW change is check-only, so the published preview already matches the product of deaf145f.)
3. Re-run, in parallel sessions: gate19 (base bd6a7ed0) and gate17 (GATE17_PHASES="13 15", base 3bad814f) on the
   final tree; LAYOUTS19; the post-gate list of 19-25 (preview build, walk19 with WALK19_PREVIEW, studio-preview idle
   rerun, walkthrough, JPEG shots on wip/19-25-shots). Each session needs VENDOR_DIR with pdfjs-dist 3.11.174, pdf-lib
   1.17.1, @pdf-lib/fontkit 1.1.1 and DejaVu fonts (npm pack into its scratchpad), and `npm ci` in server/.
4. When only ruled failures remain: move main to the final tree (fast-forward or merge), rebuild and republish the
   preview, and send the owner the phase 17 Task 3 steps (`.planning/phases/17-crm-connection/17-WALKTHROUGH.md`,
   "Task 3": iPhone A1-A3, live HubSpot B4-B13 with his own key on his own server) with a push notification.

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
