# CLOSING FLOW download name: done before the pause

Status: FINISHED. Nothing is left to do on this branch except merge it.

## Found
- Failure: closing-flow.js (served part) expected "Harbor Ridge data <date>.json"; the product gives "Harbor Ridge Capital data <date>.json".
- Cause (git bisect run fa816a2a..e86fc8dd, served part): 1c6b1d32 "fix(diy): a firm that reloads before finishing two-step
  set-up keeps the sign-up's contact, setup and audit entry". It is not a phase 17 or 19 commit. Since 1c6b1d32, a served firm's
  first workspace is built the way sign-up builds it (diy.js firstWorkspace: a name of 24 characters or fewer is its own short name)
  instead of from the template, which used the first two words.
- The change is on purpose. new-firm-reload.js:134 requires that the short name after a reload equals the sign-up's. The file name
  rule '<firm short name> data <YYYY-MM-DD>.json' (15-20-PLAN.md line 79) is unchanged.

## Done (commit 86a74c5c)
- Only the check changed: it now expects `${FIRM} data <date>.json`, with a note naming the plan and 1c6b1d32. The product is unchanged.
- RED before the fix: `FAIL served the download is "Harbor Ridge data <date>.json" :: Harbor Ridge Capital data 2026-12-09.json`.
- Wrong-name proof: with 1c6b1d32's session.js change taken out, the check FAILs ("... :: Harbor Ridge data 2026-12-09.json") and
  NEW FIRM RELOAD fails (`FAIL (parts run: 2) - reload`). Changing the product back would therefore be the wrong fix.
- GREEN: `CLOSING FLOW: PASS (parts run: 3)`, `NEW FIRM RELOAD: PASS (parts run: 2)`, server `# tests 756 # pass 756 # fail 0`.
- No other check names this download (grep for the file-name pattern finds only closing-flow.js).

## Next step
Merge wip/fix-closing-name into wip/final-merge.
