#!/usr/bin/env bash
# gate: none
# SLOPLINT19 (plan 19-01): the Hallmark sloplint (--genre modern-minimal --scope app) on the named stylesheets, compared per
# file with the baseline the owner named (.planning/phases/19-brand-and-investor-overhaul/sloplint-baseline.txt).
#   bash sloplint19.sh [--fall a.css,b.css] <css files...>
#   bash sloplint19.sh --self-test
# How it runs: the baseline is one sloplint run over assets/css/*.css (its summary line: "across 12 file(s)"), where a
# stylesheet without a Hallmark stamp of its own takes base.css's. So the comparison is made the same way: this tree's
# assets/css/*.css, plus any named file outside assets/css, copied into a temporary folder under the same relative paths and
# linted in one run from there; each named file's section is then read. Counts per file: the lines of its section that begin
# with two spaces and FAIL, REFLEX or WARN; a line holding "+N more" counts N+1 (the baseline is parsed the same way).
# Per file one line: "SLOPLINT19 <file> FAIL a->b REFLEX c->d WARN e->f" (a, c, e: the baseline; a file absent from the
# baseline has 0/0/0 there, so it needs 0/0/0). A file is worse when any count rose; a --fall file also fails unless its FAIL
# count dropped (b < a). Last line "SLOPLINT19: PASS (files: N)" (exit 0) or "SLOPLINT19: FAIL (files: N) - <files>" (exit 1).
# --self-test: a temporary copy of the tree's stylesheets with one colour literal added to portal.css outside the tokens must
# be reported worse ("SLOPLINT19 SELF-TEST: PASS"), and the unchanged copy must not be.
# HALLMARK_SLOPLINT names sloplint.mjs (default /root/.claude/skills/hallmark/scripts/sloplint.mjs). Without it: "SLOPLINT19: NOT RUN
# (sloplint.mjs missing)", exit 2, never a pass.
set -u
ROOT="$(cd "$(dirname "$0")/../../../.." && pwd)"
BASE="$ROOT/.planning/phases/19-brand-and-investor-overhaul/sloplint-baseline.txt"
LINT="${HALLMARK_SLOPLINT:-/root/.claude/skills/hallmark/scripts/sloplint.mjs}"
cd "$ROOT" || exit 1

if [ ! -f "$LINT" ]; then
  # never a pass: the orchestrator runs it where Hallmark is installed (orchestrator's ruling, 2026-12-08)
  echo "NOTE no $LINT (Hallmark, github.com/Nutlope/hallmark at 04977e1, skills/hallmark)"
  if [ "${1:-}" = "--self-test" ]; then echo "SLOPLINT19 SELF-TEST: NOT RUN (sloplint.mjs missing)"; else echo "SLOPLINT19: NOT RUN (sloplint.mjs missing)"; fi
  exit 2
fi
[ -f "$BASE" ] || { echo "SLOPLINT19: FAIL (files: 0) - no baseline $BASE"; exit 1; }

# lint <tree dir> <out file> <named files...>: one sloplint run over the tree's assets/css/*.css and the named files
lint() {
  local tree="$1" out="$2"
  shift 2
  local extra=()
  for f in "$@"; do case "$f" in assets/css/*.css) ;; *) extra+=("$f") ;; esac; done
  (cd "$tree" && node "$LINT" assets/css/*.css ${extra[@]+"${extra[@]}"} --genre modern-minimal --scope app) > "$out" 2>&1
  grep -Eq '^sloplint: .* across [0-9]+ file\(s\)\.$' "$out"
}
# tree <dir> <named files...>: this tree's stylesheets and the named files copied into dir
tree() {
  local dir="$1"
  shift
  mkdir -p "$dir/assets/css"
  cp assets/css/*.css "$dir/assets/css/"
  for f in "$@"; do
    [ -f "$f" ] || continue
    mkdir -p "$dir/$(dirname "$f")"
    cp "$f" "$dir/$f"
  done
}
# compare <lint output> <fall list> <named files...>: the per-file lines and the last line; exit 0 on PASS
compare() {
  local out="$1" fall="$2"
  shift 2
  FALL="$fall" node - "$BASE" "$out" "$@" <<'NODE'
const fs = require('fs');
const [base, out, ...files] = process.argv.slice(2);
const fall = String(process.env.FALL || '').split(',').map((x) => x.trim()).filter(Boolean);
const counts = (text) => {
  const by = {};
  let cur = '';
  for (const l of text.split('\n')) {
    if (/^sloplint: /.test(l)) { cur = ''; continue; }
    if (/^\S/.test(l)) { cur = l.trim(); by[cur] = by[cur] || { FAIL: 0, REFLEX: 0, WARN: 0 }; continue; }
    const m = /^  (FAIL|REFLEX|WARN) /.exec(l);
    if (!m || !cur) continue;
    const more = / \+(\d+) more /.exec(l);
    by[cur][m[1]] += more ? Number(more[1]) + 1 : 1;
  }
  return by;
};
const B = counts(fs.readFileSync(base, 'utf8'));
const N = counts(fs.readFileSync(out, 'utf8'));
const zero = { FAIL: 0, REFLEX: 0, WARN: 0 };
const bad = [];
for (const f of files) {
  const b = B[f] || zero;
  const n = N[f] || zero;
  const worse = ['FAIL', 'REFLEX', 'WARN'].filter((k) => n[k] > b[k]);
  const noDrop = fall.indexOf(f) >= 0 && !(n.FAIL < b.FAIL);
  console.log(`SLOPLINT19 ${f} FAIL ${b.FAIL}->${n.FAIL} REFLEX ${b.REFLEX}->${n.REFLEX} WARN ${b.WARN}->${n.WARN}${B[f] ? '' : ' (not in the baseline)'}${worse.length ? ` - worse: ${worse.join(', ')}` : ''}${noDrop ? ' - FAIL did not drop' : ''}`);
  if (worse.length || noDrop) bad.push(f);
}
const missing = fall.filter((f) => files.indexOf(f) < 0);
missing.forEach((f) => console.log(`SLOPLINT19 ${f} named in --fall but not linted`));
console.log(bad.length || missing.length ? `SLOPLINT19: FAIL (files: ${files.length}) - ${bad.concat(missing).join(' ')}` : `SLOPLINT19: PASS (files: ${files.length})`);
process.exit(bad.length || missing.length ? 1 : 0);
NODE
}

TMP="$(mktemp -d "${TMPDIR:-/tmp}/sloplint19-XXXXXX")"
trap 'rm -rf "$TMP"' EXIT

if [ "${1:-}" = "--self-test" ]; then
  ok=1
  tree "$TMP/same"
  lint "$TMP/same" "$TMP/same.txt" || { echo "FAIL sloplint did not finish on the unchanged copy"; ok=0; }
  if [ $ok = 1 ]; then
    compare "$TMP/same.txt" "" assets/css/portal.css > "$TMP/same-cmp.txt"
    if [ $? -eq 0 ]; then echo "PASS the unchanged portal.css is not worse: $(head -n 1 "$TMP/same-cmp.txt")"; else echo "FAIL the unchanged portal.css is reported worse: $(head -n 1 "$TMP/same-cmp.txt")"; ok=0; fi
  fi
  tree "$TMP/standin"
  printf '\n.sl19-standin { color: #13579b; }\n' >> "$TMP/standin/assets/css/portal.css"
  lint "$TMP/standin" "$TMP/standin.txt" || { echo "FAIL sloplint did not finish on the stand-in"; ok=0; }
  if [ $ok = 1 ]; then
    compare "$TMP/standin.txt" "" assets/css/portal.css > "$TMP/standin-cmp.txt"
    if [ $? -ne 0 ] && grep -q '^SLOPLINT19 assets/css/portal.css .*worse: .*FAIL' "$TMP/standin-cmp.txt"; then
      echo "PASS the stand-in with one added colour literal is reported worse: $(head -n 1 "$TMP/standin-cmp.txt")"
    else
      echo "FAIL the stand-in with one added colour literal is not reported worse: $(head -n 1 "$TMP/standin-cmp.txt")"
      ok=0
    fi
  fi
  if [ $ok = 1 ]; then echo "SLOPLINT19 SELF-TEST: PASS"; exit 0; fi
  echo "SLOPLINT19 SELF-TEST: FAIL"
  exit 1
fi

FALL=""
if [ "${1:-}" = "--fall" ]; then
  FALL="${2:-}"
  shift 2 || true
fi
[ $# -ge 1 ] || { echo "SLOPLINT19: FAIL (files: 0) - no stylesheet named"; exit 1; }
for f in "$@"; do
  [ -f "$f" ] || { echo "SLOPLINT19: FAIL (files: $#) - no file $f"; exit 1; }
done
tree "$TMP/t" "$@"
if ! lint "$TMP/t" "$TMP/lint.txt" "$@"; then
  echo "FAIL sloplint did not finish (no summary line):"
  tail -n 5 "$TMP/lint.txt"
  echo "SLOPLINT19: FAIL (files: $#) - sloplint did not finish"
  exit 1
fi
compare "$TMP/lint.txt" "$FALL" "$@"
