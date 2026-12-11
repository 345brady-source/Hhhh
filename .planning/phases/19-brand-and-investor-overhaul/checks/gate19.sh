#!/usr/bin/env bash
# gate: none
# The phase 19 gate (plan 19-24): gate18.sh's shape (its step code copied, not sourced, so phase 18's gate stays as it
# is), run from the root of the checkout to be judged:
#   GATE_OUT=<folder> bash .planning/phases/19-brand-and-investor-overhaul/checks/gate19.sh [--self-test | --only-phase19]
# GATE_OUT/base-commit.txt holds the commit the phase started from (PRE19); everything is written under GATE_OUT/gate/.
# When GATE_OUT/gate/base-commit.txt from an earlier run names another commit, the gate prints "NOTE base commit changed
# (<old> -> <new>): every step runs again" and runs with GATE_FRESH=1, so no step judged against the old base is kept.
#
# 1. The reference gate (.planning/checks/gate-reference.sh, whatever it holds on the day), as gate18 step 1: a copy in
#    which only its folder line and its output line are rewritten (to this checkout and GATE_OUT/gate) is run; each of
#    its "GATE ok" and "GATE FAIL" lines is passed through except its own server test count (step 2). If either line is
#    not there exactly once, the gate fails and runs nothing more. The base tree is extracted before it runs and it gets
#    P15_BASE=GATE_OUT/gate/base-tree (its MESSAGES FLOW and HONEST 14 read P14_BASE=<its O>/base-tree, ROLES FLOW P15_BASE).
# 2. The server test count: the tests on this tree must equal the tests measured on the base tree in this run plus the
#    "// gate: tests N" markers added since the base (markers at HEAD minus markers at the base, for the files git lists
#    as changed under server/test; +36 for phase 19): "GATE ok   server tests N = base B + D declared".
# 3. Phases 12, 13, 14, 15 and 16, always (gate18 step 3): every .js file directly in that phase's checks folder by the
#    marker rules of step 6, output in GATE_OUT/gate/p<NN>-<name>.txt. MOBILE SYNC (P16/mobile-sync.js) runs here.
# 4. PHONE LAYOUT desktop against the base tree (gate18 step 5) with PHONE_LAYOUT_18=1 and PHONE_LAYOUT_19=1: the base
#    run (neither set) writes the base geometry, then this tree's run must end exactly "PHONE LAYOUT: PASS (parts run: 4)":
#    "GATE ok   PHONE LAYOUT DESKTOP vs base".
# 5. Phase 18's checks (gate18 step 6): every .js file in .planning/phases/18-ui-overhaul/checks by the marker rules,
#    P18_BASE = the base tree; output in GATE_OUT/gate/p18-<name>.txt. Except the checks in OWNBASE18 (offerings-page):
#    they run with P18_BASE and P18_BASE_COMMIT both unset, so each takes its own base, the parent of the commit that
#    added it (offerings-page: 82d6fe1, 18-08's start tree; its steps part compares the review with that tree's, and
#    every tree from 18-08 on already holds the merged page). Orchestrator, 2026-12-08: offerings-steps-REPORT.md.
# 6. Every phase 19 check: each .js file in this folder; "// gate: none" is skipped; any other carries "// gate: node" or
#    "// gate: browser" and, on a later line within the first five, // last "<the exact last line of a full run>". It is
#    run with P19_BASE_COMMIT and P18_BASE_COMMIT set to the base commit, output in GATE_OUT/gate/p19-<name>.txt, and
#    its last line must equal the quoted line. A file with no marker fails the gate, and so does a run with no check.
#    Steps 3, 5 and 6 run each check with P18_BASE, P10_BASE .. P16_BASE and P11_ROOT set to GATE_OUT/gate/base-tree,
#    P10_ROOT unset, P6_OUT=GATE_OUT/gate/checks-out and P6_SHOTS=GATE_OUT/gate/shots; browser checks through heavy.sh.
# 7. STATUS MATH (phase 6 status-math.js; its last line must begin "STATUS MATH: PASS") and OWN FONTS
#    (.planning/checks/own-fonts.js; its last line must equal its own quoted // last line, "OWN FONTS: PASS (parts run: 9)"
#    on the day this gate was written).
# 8. SLOPLINT19 (sloplint19.sh, without --fall) over every CSS file changed since the base (git diff against the base
#    commit, deleted files left out, plus untracked stylesheets): each file no worse than sloplint-baseline.txt and each
#    new file clean; its last line must be exactly "SLOPLINT19: PASS (files: N)". No stylesheet changed: "GATE ok
#    SLOPLINT19 (no stylesheet changed since the base)". When sloplint.mjs is not installed (sloplint19.sh exits 2 with
#    "SLOPLINT19: NOT RUN (sloplint.mjs missing)") the gate prints "GATE NOT RUN SLOPLINT19 ..." and never passes: a run
#    with no failure but this one ends "GATE_EXIT=2 (SLOPLINT19 not run)" (orchestrator's ruling, 2026-12-08: the
#    orchestrator runs it where Hallmark is installed).
# --only-phase19 runs step 6 alone (the base tree is still extracted). A passing run ends exactly
#    "GATE_EXIT=0 (phase 19 checks only)", never "GATE_EXIT=0"; a failing one ends "GATE_EXIT=1".
# The last line is GATE_EXIT=0, GATE_EXIT=1, GATE_EXIT=2 (SLOPLINT19 not run) or the phase-19-only form. Once it is
# known, the base tree, phone-root, the screenshots, the checks' page captures and PDFs (checks-out), the reference copy
# and a server/node_modules link the gate made are removed.
# --self-test proves every step can fail, on stand-ins and with none of the long steps: the control passes and is not
# counted; each of the eleven faults (lastline, nomarker, reffail, count, p12, phone, p18, ownbase, p19, statusmath,
# sloplint) ends GATE FAIL and GATE_EXIT=1. Also checked, not counted: a sloplint that is not installed never passes, and
# --only-phase19 passes with its own line and fails on a failing phase 19 check. Last line "GATE19 SELF-TEST: PASS (11)".
#
# The GATE19_* variables are for the self-test's stand-ins only (GATE19_REF, GATE19_CHECKS, GATE19_CHECKS18,
# GATE19_PHASE_ROOT holding one folder per phase number 12..16, GATE19_COUNTS, GATE19_PHONE, GATE19_STATUSMATH,
# GATE19_OWNFONTS, GATE19_SLOPLINT, GATE19_CSS, GATE19_OWNBASE18). They are read only together with GATE19_STANDIN=1, and a stand-in run
# that passes ends "GATE_EXIT=0 (stand-in)", never the passing line of a real gate.
SELF="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/$(basename "${BASH_SOURCE[0]}")"
ROOT="$PWD"
. "$ROOT/.planning/checks/gate-lib.sh" || { echo "GATE FAIL $ROOT/.planning/checks/gate-lib.sh could not be loaded"; echo "GATE_EXIT=1"; exit 1; }
S=/tmp/claude-0/-home-user-Hhhh/718a3a12-5721-5a9e-a5ca-f390e1aa2396/scratchpad
P19=.planning/phases/19-brand-and-investor-overhaul
P=.planning/phases/18-ui-overhaul
P6=.planning/phases/06-onboarding-forms-w-9-and-w-8-collected-in-the-investor-onboa/checks
HEAVY="$S/exec-011/heavy.sh"
PHONE_PARTS=sample-desktop,firms-desktop,owner-desktop,editor-desktop
STANDIN=0
REF=.planning/checks/gate-reference.sh
CHECKS=$P19/checks
CHECKS18=$P/checks
PHONE=
COUNTS=
STATUSMATH=$P6/status-math.js
OWNFONTS=.planning/checks/own-fonts.js
SLOPLINT=$P19/checks/sloplint19.sh
OWNBASE18="offerings-page"
if [ "$GATE19_STANDIN" = 1 ]; then
  STANDIN=1
  REF="$GATE19_REF"
  CHECKS="$GATE19_CHECKS"
  CHECKS18="$GATE19_CHECKS18"
  COUNTS="$GATE19_COUNTS"
  PHONE="$GATE19_PHONE"
  STATUSMATH="$GATE19_STATUSMATH"
  OWNFONTS="$GATE19_OWNFONTS"
  SLOPLINT="$GATE19_SLOPLINT"
  OWNBASE18="${GATE19_OWNBASE18-$OWNBASE18}"
fi
ONLY=0
FAIL=0
NOTRUN=0
LINKED=0
G=
ok() { echo "GATE ok   $1"; }
bad() { echo "GATE FAIL $1"; FAIL=1; }
quote() { printf "'%s'" "$(printf '%s' "$1" | sed "s/'/'\\\\''/g")"; }
finish() {
  [ "$LINKED" = 1 ] && rm -f "$ROOT/server/node_modules"
  [ -n "$G" ] && rm -rf "$G/base-tree" "$G/phone-root" "$G/shots" "$G/reference-run.sh" "$G/checks-out" "$G/owner"
  # Neither the phase-19-only form nor a stand-in pass is ever the line of a full gate; a gate with a step not run
  # never passes.
  if [ "$ONLY" = 1 ] && [ "$FAIL" = 0 ]; then echo "GATE_EXIT=0 (phase 19 checks only)"; exit 0
  elif [ "$FAIL" = 0 ] && [ "$NOTRUN" = 1 ]; then echo "GATE_EXIT=2 (SLOPLINT19 not run)"; exit 2
  elif [ "$STANDIN" = 1 ] && [ "$FAIL" = 0 ]; then echo "GATE_EXIT=0 (stand-in)"
  else echo "GATE_EXIT=$FAIL"; fi
  exit $FAIL
}
# The checks folder of phase NN, or nothing. Stand-ins: GATE19_PHASE_ROOT/<NN>.
phase_dir() {
  local d
  if [ "$STANDIN" = 1 ]; then
    [ -d "$GATE19_PHASE_ROOT/$1" ] && printf '%s' "$GATE19_PHASE_ROOT/$1"
    return
  fi
  for d in .planning/phases/"$1"-*/checks; do
    [ -d "$d" ] && { printf '%s' "$d"; return; }
  done
}

# ---------- --self-test ----------
self_test() {
  mkdir -p "$GATE_OUT" || { echo "GATE19 SELF-TEST: FAIL - GATE_OUT cannot be created"; exit 1; }
  T=$(mktemp -d "$GATE_OUT/gate19-selftest.XXXXXX") || { echo "GATE19 SELF-TEST: FAIL - no temporary folder"; exit 1; }
  # Stand-in references. The good one also prints a failing count line of its own, which the gate must set aside.
  printf '%s\n' '#!/usr/bin/env bash' 'cd /nonexistent/fixed/folder || exit 9' 'O=/nonexistent/out' 'mkdir -p $O' 'test -s $O/base-commit.txt && echo "GATE ok   stand-in step"' 'echo "GATE FAIL server tests 197"' 'echo "GATE_EXIT=1"' 'exit 1' > "$T/ref-good.sh"
  sed 's/^echo "GATE FAIL server tests 197"$/echo "GATE FAIL stand-in step two"/' "$T/ref-good.sh" > "$T/ref-fail.sh"
  # Stand-in phase 19 checks: the good one passes only with P19_BASE_COMMIT and P18_BASE_COMMIT set to the base commit
  # ("stand-in" here) and the base tree as P18_BASE.
  mkdir -p "$T/p19-good" "$T/p19-lastline" "$T/p19-nomarker" "$T/p19-fail" "$T/p19-only"
  printf '%s\n' '// gate: node' '// last "NINETEEN STAND IN: PASS (parts run: 1)"' 'if (process.env.P19_BASE_COMMIT !== "stand-in" || process.env.P18_BASE_COMMIT !== "stand-in") { console.log("FAIL P19_BASE_COMMIT or P18_BASE_COMMIT is not the base commit"); process.exit(1); }' 'if (!/\/gate\/base-tree$/.test(process.env.P18_BASE || "")) { console.log("FAIL P18_BASE is not the base tree"); process.exit(1); }' 'if (process.env.P10_ROOT !== undefined) { console.log("FAIL P10_ROOT is set"); process.exit(1); }' 'console.log("NINETEEN STAND IN: PASS (parts run: 1)");' > "$T/p19-good/stand-in19.js"
  printf '%s\n' '// gate: none' 'throw new Error("a file marked none must not be run");' > "$T/p19-good/lib19.js"
  printf '%s\n' '// gate: node' '// last "NINETEEN STAND IN: PASS (parts run: 2)"' 'console.log("NINETEEN STAND IN: PASS (parts run: 1)");' > "$T/p19-lastline/stand-in19.js"
  cp "$T/p19-good/stand-in19.js" "$T/p19-nomarker/stand-in19.js"
  printf '%s\n' 'console.log("OTHER: PASS (cases run: 1)");' > "$T/p19-nomarker/other.js"
  printf '%s\n' '// gate: node' '// last "NINETEEN STAND IN: PASS (parts run: 1)"' 'console.log("FAIL part one");' 'console.log("NINETEEN STAND IN: FAIL (parts run: 1) - part one");' 'process.exit(1);' > "$T/p19-fail/stand-in19.js"
  # --only-phase19: one passing check and one failing check in one folder
  cp "$T/p19-good/stand-in19.js" "$T/p19-only/stand-in19.js"
  printf '%s\n' '// gate: node' '// last "NINETEEN OTHER: PASS (parts run: 1)"' 'console.log("NINETEEN OTHER: FAIL (parts run: 1)");' 'process.exit(1);' > "$T/p19-only/other19.js"
  # Stand-in phase 18 checks: the good one passes only when the base tree reaches it as P18_BASE.
  mkdir -p "$T/p18-good" "$T/p18-lastline"
  printf '%s\n' '// gate: node' '// last "EIGHTEEN STAND IN: PASS (parts run: 1)"' 'if (!/\/gate\/base-tree$/.test(process.env.P18_BASE || "")) { console.log("FAIL P18_BASE is not the base tree"); process.exit(1); }' 'console.log("EIGHTEEN STAND IN: PASS (parts run: 1)");' > "$T/p18-good/stand-in18.js"
  printf '%s\n' '// gate: none' 'throw new Error("a file marked none must not be run");' > "$T/p18-good/lib18.js"
  # Stand-in for a phase 18 check that runs against its own base (offerings-page): it passes only when the gate gives it
  # neither P18_BASE nor P18_BASE_COMMIT, while stand-in18.js beside it still needs the base tree as P18_BASE.
  printf '%s\n' '// gate: node' '// last "OFFERINGS STAND IN: PASS (parts run: 1)"' 'if (process.env.P18_BASE !== undefined || process.env.P18_BASE_COMMIT !== undefined) { console.log("FAIL the gate gave its base (P18_BASE " + process.env.P18_BASE + ", P18_BASE_COMMIT " + process.env.P18_BASE_COMMIT + ") to a check that runs against its own"); console.log("OFFERINGS STAND IN: FAIL (parts run: 1) - own base"); process.exit(1); }' 'console.log("OFFERINGS STAND IN: PASS (parts run: 1)");' > "$T/p18-good/offerings-page.js"
  printf '%s\n' '// gate: node' '// last "EIGHTEEN STAND IN: PASS (parts run: 2)"' 'console.log("EIGHTEEN STAND IN: PASS (parts run: 1)");' > "$T/p18-lastline/stand-in18.js"
  # Stand-in phase folders 12..16 (GATE19_PHASE_ROOT/<NN>), always run; each good one needs its base variable.
  for n in 12 13 14 15 16; do
    mkdir -p "$T/root-good/$n"
    V="P${n}_BASE"
    printf '%s\n' '// gate: node' "// last \"PHASE $n STAND IN: PASS (cases run: 1)\"" "if (!/\\/gate\\/base-tree\$/.test(process.env.$V || '')) { console.log('FAIL $V is not set by the gate'); process.exit(1); }" "console.log('PHASE $n STAND IN: PASS (cases run: 1)');" > "$T/root-good/$n/stand-in-$n.js"
    printf '%s\n' '// gate: none' 'throw new Error("a file marked none must not be run");' > "$T/root-good/$n/lib-$n.js"
  done
  cp -r "$T/root-good" "$T/root-p12"
  printf '%s\n' '// gate: node' '// last "PHASE 12 STAND IN: PASS (cases run: 2)"' 'console.log("PHASE 12 STAND IN: PASS (cases run: 1)");' > "$T/root-p12/12/stand-in-12.js"
  # Stand-in PHONE LAYOUT: the base run (no PHONE_LAYOUT_BASE, no PHONE_LAYOUT_18/19) writes its geometry; the run on
  # this tree passes only with that folder as PHONE_LAYOUT_BASE, PHONE_LAYOUT_18=1, PHONE_LAYOUT_19=1 and the four
  # desktop parts asked for.
  printf '%s\n' 'const fs = require("fs"), path = require("path");' 'const only = process.argv[process.argv.indexOf("--only") + 1];' 'if (only !== "sample-desktop,firms-desktop,owner-desktop,editor-desktop") { console.log("PHONE LAYOUT: FAIL (parts run: 0) - wrong parts " + only); process.exit(1); }' 'if (!process.env.PHONE_LAYOUT_BASE) { if (process.env.PHONE_LAYOUT_18 || process.env.PHONE_LAYOUT_19) { console.log("PHONE LAYOUT: FAIL (parts run: 4) - base run with an overhaul entry"); process.exit(1); } const d = path.join(process.env.P6_OUT, "phone-layout"); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, "geometry-sample-desktop.json"), "{}"); console.log("PHONE LAYOUT: PASS (parts run: 4)"); process.exit(0); }' 'if (process.env.PHONE_LAYOUT_18 !== "1" || process.env.PHONE_LAYOUT_19 !== "1" || !fs.existsSync(path.join(process.env.PHONE_LAYOUT_BASE, "geometry-sample-desktop.json"))) { console.log("PHONE LAYOUT: FAIL (parts run: 4) - no base, or PHONE_LAYOUT_18 or PHONE_LAYOUT_19 unset"); process.exit(1); }' 'console.log("PHONE LAYOUT: PASS (parts run: 4)");' > "$T/phone-good.js"
  sed 's/^console.log("PHONE LAYOUT: PASS (parts run: 4)");$/console.log("PHONE LAYOUT: FAIL (parts run: 4) - sample-desktop");/' "$T/phone-good.js" > "$T/phone-fail.js"
  # Stand-in STATUS MATH and OWN FONTS.
  printf '%s\n' 'console.log("PASS one");' 'console.log("STATUS MATH: PASS (cases run: 13)");' > "$T/statusmath-good.js"
  printf '%s\n' 'console.log("FAIL one");' 'console.log("STATUS MATH: FAIL (cases run: 13)");' 'process.exit(1);' > "$T/statusmath-fail.js"
  printf '%s\n' '// gate: browser' '// last "OWN FONTS: PASS (parts run: 9)"' 'console.log("OWN FONTS: PASS (parts run: 9)");' > "$T/ownfonts-good.js"
  # Stand-in sloplint19.sh: passes only when every named file is given and no --fall; a failing one and one that is
  # not installed (exit 2, as sloplint19.sh without sloplint.mjs).
  printf '%s\n' '#!/usr/bin/env bash' '[ "$1" = --fall ] && { echo "SLOPLINT19: FAIL (files: 0) - --fall given"; exit 1; }' '[ "$*" = "assets/css/a19.css assets/css/new19.css" ] || { echo "SLOPLINT19: FAIL (files: $#) - wrong files: $*"; exit 1; }' 'echo "SLOPLINT19: PASS (files: $#)"' > "$T/sloplint-good.sh"
  printf '%s\n' '#!/usr/bin/env bash' 'echo "SLOPLINT19 assets/css/new19.css FAIL 0->1 REFLEX 0->0 WARN 0->0 (not in the baseline) - worse: FAIL"' 'echo "SLOPLINT19: FAIL (files: $#) - assets/css/new19.css"' 'exit 1' > "$T/sloplint-fail.sh"
  printf '%s\n' '#!/usr/bin/env bash' 'echo "NOTE no sloplint.mjs"' 'echo "SLOPLINT19: NOT RUN (sloplint.mjs missing)"' 'exit 2' > "$T/sloplint-notrun.sh"
  # run <name> [VAR=value ...] [-- gate argument]: the gate on the good stand-ins, with the variables given overriding.
  run() {
    local name="$1" arg=
    shift
    mkdir -p "$T/out-$name"
    echo stand-in > "$T/out-$name/base-commit.txt"
    local v=(GATE19_STANDIN=1 GATE19_REF="$T/ref-good.sh" GATE19_CHECKS="$T/p19-good" GATE19_CHECKS18="$T/p18-good" GATE19_COUNTS="197 161 36" GATE19_PHASE_ROOT="$T/root-good" GATE19_PHONE="$T/phone-good.js" GATE19_STATUSMATH="$T/statusmath-good.js" GATE19_OWNFONTS="$T/ownfonts-good.js" GATE19_SLOPLINT="$T/sloplint-good.sh" GATE19_CSS="assets/css/a19.css assets/css/new19.css")
    while [ $# -gt 0 ]; do
      if [ "$1" = -- ]; then arg="$2"; break; fi
      v+=("$1")
      shift
    done
    env P10_ROOT=/nonexistent/caller-root "${v[@]}" GATE_OUT="$T/out-$name" bash "$SELF" ${arg:+"$arg"} > "$T/$name.txt" 2>&1
  }
  BADS=
  N=0
  note() { if [ "$2" = 1 ]; then echo "SELF-TEST ok   $1"; else echo "SELF-TEST FAIL $1"; sed 's/^/    /' "$T/$3.txt"; BADS="$BADS $3"; fi; }
  fails() { # name, what, text: the run must hold a GATE FAIL line with the text given and end GATE_EXIT=1
    N=$((N + 1))
    if grep -q "^GATE FAIL .*$3" "$T/$1.txt" && [ "$(tail -n 1 "$T/$1.txt")" = 'GATE_EXIT=1' ]; then note "$2" 1 "$1"; else note "$2" 0 "$1"; fi
  }
  # The control (not counted): every step passes on the good stand-ins, so each failure below is the fault it names.
  run control
  C="$T/control.txt"
  if [ "$(tail -n 1 "$C")" = 'GATE_EXIT=0 (stand-in)' ] && ! grep -q '^GATE FAIL' "$C" && grep -q '^GATE ok   stand-in step$' "$C" \
    && grep -q '^GATE ok   server tests 197 = base 161 + 36 declared$' "$C" && ! grep -qE '^GATE (ok|FAIL) +server tests [0-9]+$' "$C" \
    && grep -q '^GATE ok   PHASE 12 STAND IN$' "$C" && grep -q '^GATE ok   PHASE 13 STAND IN$' "$C" && grep -q '^GATE ok   PHASE 14 STAND IN$' "$C" && grep -q '^GATE ok   PHASE 15 STAND IN$' "$C" && grep -q '^GATE ok   PHASE 16 STAND IN$' "$C" \
    && grep -q '^GATE ok   PHONE LAYOUT DESKTOP vs base$' "$C" && grep -q '^GATE ok   EIGHTEEN STAND IN$' "$C" && grep -q '^GATE ok   OFFERINGS STAND IN$' "$C" && grep -q '^GATE ok   NINETEEN STAND IN$' "$C" \
    && grep -q '^GATE ok   STATUS MATH$' "$C" && grep -q '^GATE ok   OWN FONTS$' "$C" && grep -q '^GATE ok   SLOPLINT19 (files: 2)$' "$C"; then
    note 'control: every step passes on the good stand-ins (reference count line set aside, base tree and base commit passed to every check but offerings-page, which gets neither, phases 12..16 always, the phone comparison with PHONE_LAYOUT_18 and PHONE_LAYOUT_19, none files skipped; never the line of a real gate)' 1 control
  else note 'control: every step passes on the good stand-ins' 0 control; fi
  run lastline GATE19_CHECKS="$T/p19-lastline"
  fails lastline "a phase 19 check whose last line differs from its marker" 'NINETEEN STAND IN'
  run nomarker GATE19_CHECKS="$T/p19-nomarker"
  fails nomarker "a phase 19 check file with no marker" 'other.js has no gate marker'
  run reffail GATE19_REF="$T/ref-fail.sh"
  fails reffail "a reference that prints one GATE FAIL line" 'stand-in step two'
  run count GATE19_COUNTS="196 161 36"
  fails count "a tree whose test count differs from the base plus the markers" 'server tests 196 = base 161 + 36 declared'
  run p12 GATE19_PHASE_ROOT="$T/root-p12"
  fails p12 "a phase 12 check (run without being named) whose last line differs from its marker" 'PHASE 12 STAND IN'
  run phone GATE19_PHONE="$T/phone-fail.js"
  fails phone "a PHONE LAYOUT desktop comparison whose last line is not PHONE LAYOUT: PASS (parts run: 4)" 'PHONE LAYOUT DESKTOP vs base'
  run p18 GATE19_CHECKS18="$T/p18-lastline"
  fails p18 "a phase 18 check whose last line differs from its marker" 'EIGHTEEN STAND IN'
  run ownbase GATE19_OWNBASE18=
  fails ownbase "offerings-page given the gate's base tree instead of its own base (own-base list emptied)" 'OFFERINGS STAND IN'
  run p19 GATE19_CHECKS="$T/p19-fail"
  fails p19 "a phase 19 check that fails (prints its FAIL line, exit 1)" 'NINETEEN STAND IN'
  run statusmath GATE19_STATUSMATH="$T/statusmath-fail.js"
  fails statusmath "a STATUS MATH whose last line is not STATUS MATH: PASS" 'STATUS MATH'
  run sloplint GATE19_SLOPLINT="$T/sloplint-fail.sh"
  fails sloplint "a stylesheet changed since the base that sloplint finds worse" 'SLOPLINT19'
  # Not counted: a sloplint that is not installed is never a pass, and the phase-19-only form.
  run notrun GATE19_SLOPLINT="$T/sloplint-notrun.sh"
  if grep -q '^GATE NOT RUN SLOPLINT19' "$T/notrun.txt" && ! grep -q '^GATE ok   SLOPLINT19' "$T/notrun.txt" && [ "$(tail -n 1 "$T/notrun.txt")" = 'GATE_EXIT=2 (SLOPLINT19 not run)' ] && ! grep -qE '^GATE_EXIT=0' "$T/notrun.txt"; then
    note "sloplint.mjs missing: 'GATE NOT RUN SLOPLINT19' and 'GATE_EXIT=2 (SLOPLINT19 not run)', never a pass" 1 notrun
  else note "sloplint.mjs missing is never a pass" 0 notrun; fi
  run only GATE19_CHECKS="$T/p19-good" -- --only-phase19
  run onlyfail GATE19_CHECKS="$T/p19-only" -- --only-phase19
  if [ "$(tail -n 1 "$T/only.txt")" = 'GATE_EXIT=0 (phase 19 checks only)' ] && grep -q '^GATE ok   NINETEEN STAND IN$' "$T/only.txt" && ! grep -q '^GATE FAIL' "$T/only.txt" && ! grep -qE 'stand-in step|server tests|PHASE 1[2-6] STAND IN|PHONE LAYOUT|EIGHTEEN|STATUS MATH|OWN FONTS|SLOPLINT19' "$T/only.txt" && ! grep -qx 'GATE_EXIT=0' "$T/only.txt" \
    && grep -q '^GATE ok   NINETEEN STAND IN$' "$T/onlyfail.txt" && grep -q '^GATE FAIL NINETEEN OTHER' "$T/onlyfail.txt" && [ "$(tail -n 1 "$T/onlyfail.txt")" = 'GATE_EXIT=1' ]; then
    note "--only-phase19 ends 'GATE_EXIT=0 (phase 19 checks only)' with step 6 alone, and 'GATE_EXIT=1' when one of its checks fails" 1 only
  else
    note "--only-phase19" 0 only
    echo "    -- onlyfail.txt:"
    sed 's/^/    /' "$T/onlyfail.txt"
  fi
  rm -rf "$T"
  if [ -z "$BADS" ] && [ "$N" = 11 ]; then echo "GATE19 SELF-TEST: PASS ($N)"; exit 0; fi
  echo "GATE19 SELF-TEST: FAIL ($N)${BADS:+ -$BADS}"
  exit 1
}

# ---------- 1. the reference gate (gate18 step 1) ----------
reference() {
  [ -f "$REF" ] || { bad "the reference gate $REF is missing; nothing was run"; finish; }
  NCD=$(grep -cE '^cd .+ \|\| exit [0-9]+$' "$REF")
  NOUT=$(grep -cE '^O=' "$REF")
  if [ "$NCD" != 1 ] || [ "$NOUT" != 1 ]; then
    bad "the reference gate's folder line was found $NCD times and its output line $NOUT times (each must be there exactly once); nothing was run"
    finish
  fi
  CDL="cd $(quote "$ROOT") || exit 9" OL="O=$(quote "$G")" awk '/^cd .+ \|\| exit [0-9]+$/ { print ENVIRON["CDL"]; next } /^O=/ { print ENVIRON["OL"]; next } { print }' "$REF" > "$G/reference-run.sh"
  # The base tree first: the reference gate's MESSAGES FLOW and HONEST 14 read P14_BASE=$O/base-tree, which the reference
  # gate itself extracts only after them, and ROLES FLOW needs P15_BASE; both get the same base tree as steps 3, 5 and 6.
  base_tree
  P15_BASE="$G/base-tree" bash "$G/reference-run.sh" > "$G/reference.txt" 2>&1
  # Its GATE lines and its counts, without its own server test count (step 2) and without its GATE_EXIT line.
  grep -E '^(GATE (ok|FAIL)|NEW FAIL|signing: |record: |# (tests|pass|fail) )' "$G/reference.txt" | grep -vE '^GATE (ok|FAIL) +server tests [0-9]+( \(kept from [^)]*\))?$'
  if grep -E '^GATE FAIL' "$G/reference.txt" | grep -qvE '^GATE FAIL +server tests [0-9]+( \(kept from [^)]*\))?$'; then FAIL=1; fi
  grep -qE '^GATE_EXIT=[01]$' "$G/reference.txt" || bad "the reference gate did not run to its end (no GATE_EXIT line; see $G/reference.txt)"
  grep -E '^GATE ok' "$G/reference.txt" | grep -qvE '^GATE ok +server tests [0-9]+( \(kept from [^)]*\))?$' || bad "the reference gate passed no step (see $G/reference.txt)"
}

# ---------- 2. the server test count (gate18 step 2) ----------
tests_in() { sed -nE 's/^# tests ([0-9]+)$/\1/p' "$1" 2>/dev/null | tail -n 1; }
marker() { head -n 3 | sed -nE 's#^// gate: tests ([0-9]+)$#\1#p' | head -n 1; }
base_tests() {
  local BL=0
  [ -e "$G/base-tree/server/node_modules" ] || { ln -s "$(readlink -f "$ROOT/server/node_modules")" "$G/base-tree/server/node_modules"; BL=1; }
  npm --prefix "$G/base-tree/server" test
  [ "$BL" = 1 ] && rm -f "$G/base-tree/server/node_modules"
}
count() {
  if [ -n "$COUNTS" ]; then
    set -- $COUNTS
    TREE=$1 BASEN=$2 DELTA=$3
  else
    TREE=$(tests_in "$G/server.txt")
    BASEN=
    BASE=$(cat "$GATE_OUT/base-commit.txt")
    base_tree
    if [ -d "$G/base-tree/server" ]; then
      gate_step base-server-tests "$G/server-base.txt" --base "$BASE" -- base_tests
      gate_end "[ -n \"\$(tests_in '$G/server-base.txt')\" ]"
      BASEN=$(tests_in "$G/server-base.txt")
    fi
    DELTA=0
    while IFS= read -r f; do
      [ -n "$f" ] || continue
      H=$(git show "HEAD:$f" 2>/dev/null | marker)
      B=$(git show "$BASE:$f" 2>/dev/null | marker)
      DELTA=$((DELTA + ${H:-0} - ${B:-0}))
    done < <(git diff --name-only "$BASE" HEAD -- server/test)
  fi
  if [ -z "$TREE" ] || [ -z "$BASEN" ]; then bad "server tests could not be counted (this tree: ${TREE:-none}; base tree: ${BASEN:-none}; see $G/server.txt and $G/server-base.txt)"; return; fi
  if [ "$TREE" = "$((BASEN + DELTA))" ]; then ok "server tests $TREE = base $BASEN + $DELTA declared"; else bad "server tests $TREE = base $BASEN + $DELTA declared"; fi
}
# The base tree (git archive of the base commit), kept while its stamp names this base commit. Stand-ins have none.
base_tree() {
  [ "$STANDIN" = 1 ] && return 0
  gate_base_tree "$G/base-tree" "$(cat "$GATE_OUT/base-commit.txt")" > /dev/null || bad "the base tree of $(cat "$GATE_OUT/base-commit.txt") could not be extracted"
}

# ---------- 3, 5 and 6. the phase 12..16, phase 18 and phase 19 checks ----------
check_env() { # the settings every check runs with; with "own", neither P18_BASE nor P18_BASE_COMMIT (OWNBASE18)
  local B="$G/base-tree"
  if [ "$1" = own ]; then
    printf '%s\n' env -u P10_ROOT -u P18_BASE -u P18_BASE_COMMIT P10_BASE="$B" P11_BASE="$B" P12_BASE="$B" P13_BASE="$B" P14_BASE="$B" P15_BASE="$B" P16_BASE="$B" P11_ROOT="$B" P6_OUT="$G/checks-out" P6_SHOTS="$G/shots"
    return
  fi
  printf '%s\n' env -u P10_ROOT P18_BASE="$B" P10_BASE="$B" P11_BASE="$B" P12_BASE="$B" P13_BASE="$B" P14_BASE="$B" P15_BASE="$B" P16_BASE="$B" P11_ROOT="$B" P6_OUT="$G/checks-out" P6_SHOTS="$G/shots"
}
run_checks() { # folder, prefix of the output files, extra VAR=value settings...; sets RAN
  local dir="$1" pre="$2" f NAME KIND LAST OUTF GOT OWN
  shift 2
  GN=$(npm root -g 2>/dev/null)
  BASEC=$(cat "$GATE_OUT/base-commit.txt")
  RAN=0
  for f in "$dir"/*.js; do
    [ -e "$f" ] || continue
    NAME=$(basename "$f" .js)
    KIND=$(head -n 5 "$f" | sed -nE 's#^// gate: (node|browser|none)$#\1#p' | head -n 1)
    [ "$KIND" = none ] && continue
    LAST=$(head -n 5 "$f" | sed -nE 's#^// last "(.*)"$#\1#p' | head -n 1)
    if [ -z "$KIND" ] || [ -z "$LAST" ]; then
      bad "$NAME.js has no gate marker (\"// gate: node\", \"// gate: browser\" or \"// gate: none\", then // last \"<last line>\")"
      continue
    fi
    RAN=$((RAN + 1))
    OUTF="$G/$pre$NAME.txt"
    OWN=
    if [ "$pre" = p18- ] && [[ " $OWNBASE18 " == *" $NAME "* ]]; then OWN=own; echo "NOTE $NAME.js runs against its own base (P18_BASE and P18_BASE_COMMIT unset)"; fi
    if [ "$KIND" = browser ]; then
      gate_step "check-$pre$NAME" "$OUTF" --base "$BASEC" -- $(check_env $OWN) "$@" NODE_PATH="$GN" bash "$HEAVY" node "$f"
    else
      gate_step "check-$pre$NAME" "$OUTF" --base "$BASEC" -- $(check_env $OWN) "$@" node "$f"
    fi
    GOT=$(tail -n 1 "$OUTF")
    if ! gate_ok "${LAST%%:*}" "test $(quote "$GOT") = $(quote "$LAST")"; then
      echo "  $NAME.js: the last line should be: $LAST"
      echo "  $NAME.js: the last line was:       $GOT"
    fi
    gate_end
  done
}
# Step 3: phases 12 to 16, always (MOBILE SYNC is phase 16's mobile-sync.js).
checks_always() {
  local nn dir
  for nn in 12 13 14 15 16; do
    dir=$(phase_dir "$nn")
    if [ -z "$dir" ] || [ ! -d "$dir" ]; then ok "phase $nn checks: none in this tree"; continue; fi
    run_checks "$dir" "p$nn-"
  done
}
# Step 5: phase 18's checks.
checks18() {
  run_checks "$CHECKS18" "p18-"
  [ "$RAN" -ge 1 ] || bad "no phase 18 check was run (none found in $CHECKS18)"
}
# Step 6: phase 19's checks, with the base commit as P19_BASE_COMMIT and P18_BASE_COMMIT.
checks19() {
  local BC
  BC=$(cat "$GATE_OUT/base-commit.txt")
  run_checks "$CHECKS" "p19-" P19_BASE_COMMIT="$BC" P18_BASE_COMMIT="$BC"
  [ "$RAN" -ge 1 ] || bad "no phase 19 check was run (none found in $CHECKS)"
}

# ---------- 4. PHONE LAYOUT desktop against the base tree (gate18 step 5, with PHONE_LAYOUT_19=1) ----------
in_dir() { # folder, command...: the command run from that folder
  local d="$1"
  shift
  (cd "$d" && "$@")
}
phone() {
  local BASEC PR PHB PH GOT GN
  GN=$(npm root -g 2>/dev/null)
  BASEC=$(cat "$GATE_OUT/base-commit.txt")
  PR="$G/phone-root"
  if [ "$STANDIN" = 1 ]; then
    PHB="$PHONE"
    PH="$PHONE"
    mkdir -p "$PR"
  else
    if ! gate_base_tree "$PR" "$BASEC" > /dev/null; then bad "PHONE LAYOUT DESKTOP vs base: the base commit could not be extracted into $PR"; return; fi
    # the base tree's product with this tree's phase 6 checks (the comparison's own code is this tree's)
    rm -rf "${PR:?}/$P6" && mkdir -p "$PR/$P6" && cp -r "$ROOT/$P6/." "$PR/$P6/" || { bad "PHONE LAYOUT DESKTOP vs base: this tree's phase 6 checks could not be copied into $PR"; return; }
    PHB="$PR/$P6/phone-layout.js"
    PH="$ROOT/$P6/phone-layout.js"
  fi
  gate_step phone-base "$G/phone-base.txt" --base "$BASEC" -- in_dir "$PR" env -u PHONE_LAYOUT_BASE -u PHONE_LAYOUT_18 -u PHONE_LAYOUT_19 NODE_PATH="$GN" P6_OUT="$G/phone-base" P6_SHOTS="$G/shots" bash "$HEAVY" node "$PHB" --only "$PHONE_PARTS"
  gate_end
  gate_step phone-19 "$G/phone19.txt" --base "$BASEC" -- env NODE_PATH="$GN" P6_OUT="$G/checks-out" P6_SHOTS="$G/shots" PHONE_LAYOUT_BASE="$G/phone-base/phone-layout" PHONE_LAYOUT_18=1 PHONE_LAYOUT_19=1 bash "$HEAVY" node "$PH" --only "$PHONE_PARTS"
  GOT=$(tail -n 1 "$G/phone19.txt" 2>/dev/null)
  if ! gate_ok "PHONE LAYOUT DESKTOP vs base" "test $(quote "$GOT") = 'PHONE LAYOUT: PASS (parts run: 4)'"; then
    echo "  phone-layout.js against the base: the last line should be: PHONE LAYOUT: PASS (parts run: 4)"
    echo "  phone-layout.js against the base: the last line was:       $GOT (base run: $(tail -n 1 "$G/phone-base.txt" 2>/dev/null))"
  fi
  gate_end
  rm -rf "$PR"
  [ -d "$G/phone-base" ] && find "$G/phone-base" -name '*.png' -delete
}

# ---------- 7. STATUS MATH and OWN FONTS ----------
statusmath_ownfonts() {
  local BASEC GN GOT LAST
  BASEC=$(cat "$GATE_OUT/base-commit.txt")
  GN=$(npm root -g 2>/dev/null)
  gate_step status-math "$G/status-math.txt" --base "$BASEC" -- env NODE_PATH="$GN" node "$STATUSMATH"
  GOT=$(tail -n 1 "$G/status-math.txt" 2>/dev/null)
  if ! gate_ok "STATUS MATH" "printf '%s' $(quote "$GOT") | grep -q '^STATUS MATH: PASS'"; then
    echo "  status-math.js: the last line should begin: STATUS MATH: PASS"
    echo "  status-math.js: the last line was:         $GOT"
  fi
  gate_end
  LAST=$(head -n 5 "$OWNFONTS" 2>/dev/null | sed -nE 's#^// last "(.*)"$#\1#p' | head -n 1)
  if [ -z "$LAST" ]; then bad "OWN FONTS: $OWNFONTS has no // last \"<last line>\" line"; return; fi
  gate_step own-fonts "$G/own-fonts.txt" --base "$BASEC" -- $(check_env) NODE_PATH="$GN" bash "$HEAVY" node "$OWNFONTS"
  GOT=$(tail -n 1 "$G/own-fonts.txt" 2>/dev/null)
  if ! gate_ok "OWN FONTS" "test $(quote "$GOT") = $(quote "$LAST")"; then
    echo "  own-fonts.js: the last line should be: $LAST"
    echo "  own-fonts.js: the last line was:       $GOT"
  fi
  gate_end
}

# ---------- 8. SLOPLINT19 over every stylesheet changed since the base ----------
css_changed() { # every CSS file changed since the base commit (committed or not, deleted ones left out) and untracked ones
  if [ "$STANDIN" = 1 ]; then printf '%s\n' $GATE19_CSS; return; fi
  { git diff --name-only --diff-filter=d "$(cat "$GATE_OUT/base-commit.txt")" -- '*.css' ':!.planning'; git ls-files --others --exclude-standard -- '*.css' ':!.planning'; } | sort -u
}
sloplint() {
  local files=() f GOT RC
  while IFS= read -r f; do [ -n "$f" ] && files+=("$f"); done < <(css_changed)
  if [ "${#files[@]}" = 0 ]; then ok "SLOPLINT19 (no stylesheet changed since the base)"; return; fi
  printf '%s\n' "${files[@]}" > "$G/sloplint19-files.txt"
  bash "$SLOPLINT" "${files[@]}" > "$G/sloplint19.txt" 2>&1
  RC=$?
  GOT=$(tail -n 1 "$G/sloplint19.txt")
  if [ "$RC" = 2 ] && [ "$GOT" = 'SLOPLINT19: NOT RUN (sloplint.mjs missing)' ]; then
    echo "GATE NOT RUN SLOPLINT19 (sloplint.mjs missing; files: ${#files[@]}: ${files[*]}); the orchestrator runs it where Hallmark is installed"
    NOTRUN=1
  elif [ "$RC" = 0 ] && [ "$GOT" = "SLOPLINT19: PASS (files: ${#files[@]})" ]; then
    ok "SLOPLINT19 (files: ${#files[@]})"
  else
    bad "SLOPLINT19 (files: ${#files[@]}): $GOT"
    grep '^SLOPLINT19 ' "$G/sloplint19.txt" | grep -E ' - ' | sed 's/^/  /'
  fi
}

# ---------- run ----------
[ -n "$GATE_OUT" ] || { bad "GATE_OUT is not set"; finish; }
case "$GATE_OUT" in *[[:space:]]*) bad "GATE_OUT must be a path without spaces"; finish ;; esac
[ "$1" = --self-test ] && self_test
case "$1" in
  '') ;;
  --only-phase19) ONLY=1 ;;
  *) bad "unknown argument $1 (none, --self-test or --only-phase19)"; finish ;;
esac
mkdir -p "$GATE_OUT/gate" || { bad "GATE_OUT/gate cannot be created"; finish; }
GATE_OUT=$(cd "$GATE_OUT" && pwd)
G="$GATE_OUT/gate"
[ -s "$GATE_OUT/base-commit.txt" ] || { bad "no base commit: $GATE_OUT/base-commit.txt is missing or empty; nothing was run"; finish; }
if [ -s "$G/base-commit.txt" ] && ! cmp -s "$GATE_OUT/base-commit.txt" "$G/base-commit.txt"; then
  echo "NOTE base commit changed ($(cat "$G/base-commit.txt") -> $(cat "$GATE_OUT/base-commit.txt")): every step runs again"
  export GATE_FRESH=1
fi
cp "$GATE_OUT/base-commit.txt" "$G/base-commit.txt"
gate_init "$G" || { bad "GATE_OUT/gate/.gate-steps cannot be created"; finish; }
if [ "$ONLY" = 1 ]; then
  # Step 6 alone: the base tree, then phase 19's checks. No reference step, no server test count.
  base_tree
  checks19
  finish
fi
if [ "$STANDIN" = 0 ] && [ ! -e server/node_modules ]; then
  ln -s /home/user/Hhhh/server/node_modules server/node_modules
  LINKED=1
fi
reference
count
checks_always
phone
checks18
checks19
statusmath_ownfonts
sloplint
finish
