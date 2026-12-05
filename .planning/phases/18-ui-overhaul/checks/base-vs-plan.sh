#!/usr/bin/env bash
# Plan 18-04: one SIGN_PORT check (a phase 2 or phase 3 check served by python's http.server) run on the start commit's
# tree and on this checkout, the way .planning/checks/gate-reference.sh runs the phase 4 and phase 5 checks. Not a gate
# check (no "// gate:" marker: it is a shell helper the plan's verify calls).
#   bash base-vs-plan.sh <check path, from the repository root> <output folder> <short name>
# The output folder holds base-commit.txt (the start commit). The base tree is `git archive` of that commit, extracted into
# <out>/base-tree. Each tree is served from its root with `python3 -m http.server <random 20000-39999> --bind 127.0.0.1`;
# the check runs from that root with SIGN_PORT, SIGN_OUT=<out>/<name>-<tree>-out and NODE_PATH=$(npm root -g) through
# SCRATCH/exec-011/heavy.sh, its output in <out>/<name>-base.txt and <out>/<name>-plan.txt. Each server is stopped and
# <out>/base-tree removed. Exits non-zero when a run did not start (no server, no output) or the base tree cannot be made.
set -u
S=/tmp/claude-0/-home-user-Hhhh/718a3a12-5721-5a9e-a5ca-f390e1aa2396/scratchpad
CHECK="${1:?check path}"
OUT="${2:?output folder}"
NAME="${3:?short name}"
ROOT="$(git rev-parse --show-toplevel)" || exit 2
OUT="$(cd "$OUT" && pwd)" || exit 2
BASE="$(cat "$OUT/base-commit.txt" 2>/dev/null)"
[ -n "$BASE" ] || { echo "base-vs-plan: $OUT/base-commit.txt is missing or empty"; exit 2; }
GN="$(npm root -g)"
BT="$OUT/base-tree"
rm -rf "$BT" && mkdir -p "$BT" || exit 2
git -C "$ROOT" archive "$BASE" | tar -x -C "$BT" || { echo "base-vs-plan: the base tree of $BASE could not be extracted"; rm -rf "$BT"; exit 2; }
# the base tree's checks are the start commit's own (the check judged is the same file on both trees unless the plan
# changed it; this plan changes no phase 2 or 3 check)
run() { # tree root, tree name
  local PT=$((20000 + RANDOM % 20000)) A RC
  (cd "$1" && exec python3 -m http.server $PT --bind 127.0.0.1 > /dev/null 2>&1) &
  A=$!
  for _ in 1 2 3 4 5 6 7 8 9 10; do
    (exec 3<> /dev/tcp/127.0.0.1/$PT) 2> /dev/null && break
    sleep 0.5
  done
  if ! (exec 3<> /dev/tcp/127.0.0.1/$PT) 2> /dev/null; then
    echo "base-vs-plan: the $2 tree's server on port $PT did not start"
    kill $A 2> /dev/null
    return 3
  fi
  (cd "$1" && SIGN_PORT=$PT SIGN_OUT="$OUT/$NAME-$2-out" NODE_PATH="$GN" bash "$S/exec-011/heavy.sh" node "$CHECK") > "$OUT/$NAME-$2.txt" 2>&1
  RC=$?
  kill $A 2> /dev/null
  wait $A 2> /dev/null
  [ -s "$OUT/$NAME-$2.txt" ] || { echo "base-vs-plan: the $2 run wrote nothing"; return 3; }
  echo "base-vs-plan: $NAME $2: exit $RC, $(grep -c '^PASS ' "$OUT/$NAME-$2.txt") PASS / $(grep -c '^FAIL' "$OUT/$NAME-$2.txt") FAIL, last line: $(tail -n 1 "$OUT/$NAME-$2.txt")"
  return 0
}
E=0
run "$BT" base || E=1
run "$ROOT" plan || E=1
rm -rf "$BT"
exit $E
