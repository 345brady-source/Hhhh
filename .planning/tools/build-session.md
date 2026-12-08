# Building one plan in a cloud session (orchestrator's standing instructions, Dec 7)

You build ONE existing GSD plan directly yourself (owner's orders: build the existing plans, plan nothing new, no GSD
executor agents, speed first). The orchestrator merges your branch into `claude/trusting-lovelace-14uut5`; you never do.
ID below is the plan id your prompt names (e.g. 15-16); PLANFILE is .planning/phases/<phase>/<ID>-PLAN.md.

## Setup (fresh machine; the checks hard-code a test-file folder S)
```
cd <repo root> && git fetch -q origin && git checkout -B build/ID origin/claude/trusting-lovelace-14uut5
S=/tmp/claude-0/-home-user-Hhhh/718a3a12-5721-5a9e-a5ca-f390e1aa2396/scratchpad
mkdir -p $S/vendor/pdfjs $S/vendor/pdflib $S/vendor/fontkit $S/vendor/dejavu $S/exec-011
for p in "pdfjs pdfjs-dist@3.11.174" "pdflib pdf-lib@1.17.1" "fontkit @pdf-lib/fontkit@1.1.1" "dejavu dejavu-fonts-ttf@2.37.3"; do set -- $p; (cd $S/vendor/$1 && npm pack -q $2 >/dev/null && tar xzf *.tgz && rm -f *.tgz); done
cp .planning/tools/heavy.sh $S/exec-011/heavy.sh
git fetch -q origin reader-data && git archive origin/reader-data owner-set real-agreement public-agreements build | tar -x -C $S
(cd server && npm install --no-audit --no-fund)
```
If the repo is not at /home/user/Hhhh: `mkdir -p /home/user && ln -s "$(pwd)" /home/user/Hhhh`. Chromium + Playwright
are preinstalled (require('playwright') works); never run `playwright install`. WebKit is not available: a WebKit part
is reported NOT RUN (orchestrator decision, as 15-06 and 15-18; the owner's iPhone check covers Safari).

## What to do
- Read the plan in full and the SUMMARY.md of each plan it depends on, then build exactly what it says, task by task:
  RED first, then the code, then the plan's own verify blocks.
- Speed: run the plan's own checks and phase-only steps. Do NOT run a full phase gate or the reference gate unless the
  verify strictly needs a line from it; then run only the steps it greps for. A count in a verify that later plans
  changed: report measured vs expected, never loosen a check.
- Commit and push every step to `wip/ID` (normal push, never force). Every commit message ends with:
  ```
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01XxJmbi2QWiNQt8zy19uBWG
  ```
- Write ID-SUMMARY.md: failures first, verify lines verbatim, deviations, screenshot paths if the plan changes screens.
- Read .planning/AUTOPILOT.md's latest lines. Phase 18's new look (18-01..18-06, 18-08) is on main; if a check compares
  against screens phase 18 changed, report it rather than loosening the check.

## Data hand-back (reader plans; orchestrator, Dec 8)
A cloud machine's $S is lost when the machine is reclaimed. If the plan wrote data under $S (sheets, state, labels,
runs, models, manifests, collected sets), before you stop push it to `data/ID` (never to reader-data, never force):
1. `git fetch -q origin reader-data && git worktree add -q --no-checkout -B data/ID $S/../handback-ID origin/reader-data && git -C $S/../handback-ID reset -q`
   (no checkout: reader-data holds sealed held-out files, and checking them out breaks their seal. The tree stays
   empty; stage only your own files by path with `git add <paths>`, never `git add -A`, `.` or `commit -a`.)
2. The sealed list without reading any sealed file: `cd $S/edgar/train && python3 -I -c "import sys; sys.path.insert(0,'.'); import guard; print('\n'.join(sorted(str(p) for p in guard.sealed_paths(None))))" > $S/../sealed-ID.txt`
3. Candidates: files under $S/edgar and $S/build the plan created or changed (`find -newer` a setup-extracted file you
   never touched). Exclude every sealed path; any path with /heldout/, /blind/, real-agreement/, owner-set/; any
   held-out id; any file over 50 MB (list those). Never open a sealed file.
4. Copy into the worktree at the same relative path; `guard.py --artifacts --root <worktree>` where it applies (its
   seal part may name sealed files as absent from this empty tree: that is expected, report it); `git add` the copied
   paths; check `git diff --cached --stat` lists only them; commit `data(ID): ...` with the trailer lines; push.
   Report file count, MB, folders, size exclusions and the guard line. Leave out reruns you replaced (a crashed run)
   and regenerable caches unless the plan needs them later; list what you left out.
The orchestrator merges `data/ID` into reader-data.

## Known, not yours
- The owner's confidential agreement comes from origin/reader-data (setup above); never quote its text in committed files.
- Owner MEASURE fails on pins.json's hash: the backup is older than the recorded hash. Report "stale pins.json backup".
- Chromium 158's "Permissions policy violation: focus-without-user-activation" line is filtered by the harness.

## Rules
No paid API calls; no API key is ever used. Never open any SCRATCH/blind/ folder. Never glob or grep a folder that
holds held-out ids (truth/*, measure/*, set-*/): read your own ids by name only (a glob broke 39 seals on Dec 8). Never commit real-agreement/ or
owner-set/ files, or personal data. Do not edit files outside the plan's file list unless a check breaks only because
of the plan's intended change; then make the smallest fix and record it in the SUMMARY. If a dependency is missing or
the plan needs an outside input (owner file, API key, account), write that in the SUMMARY, push, and stop.

## Finish
Push wip/ID with the SUMMARY, then send the orchestrator (send_message to session @parent) a short message: verify
lines, commits, failures/blockers first.
