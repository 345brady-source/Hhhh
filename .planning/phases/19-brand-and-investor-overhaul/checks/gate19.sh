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
#    not there exactly once, the gate fails and runs nothing more.
# 2. The server test count: the tests on this tree must equal the tests measured on the base tree in this run plus the
#    "// gate: tests N" markers added since the base (markers at HEAD minus markers at the base, for the files git lists
#    as changed under server/test; +36 for phase 19): "GATE ok   server tests N = base B + D declared".
# 3. Phases 12, 13, 14, 15 and 16, always (gate18 step 3): every .js file directly in that phase's checks folder by the
#    marker rules of step 6, output in GATE_OUT/gate/p<NN>-<name>.txt. MOBILE SYNC (P16/mobile-sync.js) runs here.
# 4. PHONE LAYOUT desktop against the base tree (gate18 step 5) with PHONE_LAYOUT_18=1 and PHONE_LAYOUT_19=1: the base
#    run (neither set) writes the base geometry, then this tree's run must end exactly "PHONE LAYOUT: PASS (parts run: 4)":
#    "GATE ok   PHONE LAYOUT DESKTOP vs base".
# 5. Phase 18's checks (gate18 step 6): every .js file in .planning/phases/18-ui-overhaul/checks by the marker rules,
#    P18_BASE = the base tree; output in GATE_OUT/gate/p18-<name>.txt.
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
# counted; each of the ten faults (lastline, nomarker, reffail, count, p12, phone, p18, p19, statusmath, sloplint) ends
# GATE FAIL and GATE_EXIT=1. Also checked, not counted: a sloplint that is not installed never passes, and
# --only-phase19 passes with its own line and fails on a failing phase 19 check. Last line "GATE19 SELF-TEST: PASS (10)".
#
# The GATE19_* variables are for the self-test's stand-ins only (GATE19_REF, GATE19_CHECKS, GATE19_CHECKS18,
# GATE19_PHASE_ROOT holding one folder per phase number 12..16, GATE19_COUNTS, GATE19_PHONE, GATE19_STATUSMATH,
# GATE19_OWNFONTS, GATE19_SLOPLINT, GATE19_CSS). They are read only together with GATE19_STANDIN=1, and a stand-in run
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
    && grep -q '^GATE ok   PHONE LAYOUT DESKTOP vs base$' "$C" && grep -q '^GATE ok   EIGHTEEN STAND IN$' "$C" && grep -q '^GATE ok   NINETEEN STAND IN$' "$C" \
    && grep -q '^GATE ok   STATUS MATH$' "$C" && grep -q '^GATE ok   OWN FONTS$' "$C" && grep -q '^GATE ok   SLOPLINT19 (files: 2)$' "$C"; then
    note 'control: every step passes on the good stand-ins (reference count line set aside, base tree and base commit passed to every check, phases 12..16 always, the phone comparison with PHONE_LAYOUT_18 and PHONE_LAYOUT_19, none files skipped; never the line of a real gate)' 1 control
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
  if [ -z "$BADS" ] && [ "$N" = 10 ]; then echo "GATE19 SELF-TEST: PASS ($N)"; exit 0; fi
  echo "GATE19 SELF-TEST: FAIL ($N)${BADS:+ -$BADS}"
  exit 1
}

# STEPS-BEGIN (RED: stubs)
reference() { :; }
count() { :; }
base_tree() { :; }
checks_always() { :; }
phone() { :; }
checks18() { :; }
checks19() { :; }
statusmath_ownfonts() { :; }
sloplint() { :; }
# STEPS-END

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
