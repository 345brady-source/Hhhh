#!/usr/bin/env bash
# The reference gate: the debug finish-notfound-safari gate grown by later fixes: HELP CHAT (10), REAL FIRM (9), SIGNING
# DOCUMENTS (8), PHONE LAYOUT (8), BANK STEP TYPING (2), RECORD AND LOST AGREEMENT (7), SCREEN EDGES (5), WALK3 FIXES (9), TITLES AND EDITOR (4), PRESS AND CO-INVESTOR (10), CO-INVESTOR SERVER (5), HELP PREVIEW (6), REPORTS FLOW (8), EMAILS PARITY (3), EMAILS HONEST (8), DELIVER FLOW (8), INDEPENDENT READER (6), NACHA BUILD (11), RETURNS MATCH (12), ACH FLOW (11), RETURNS FLOW (7), INVESTOR FLOW (6), PAYOUTS FLOW (7), MESSAGES FLOW (7), DATAROOM FLOW (8), SERVER FLOW (6), ROOM SERVER FLOW (6), HONEST 14 (6), SIGNIN FLOW (6), ROLES FLOW (7), INVESTOR SIGNIN (7), PHASE15 HONEST (6). The server test count is exact when GATE_SERVER_TESTS is given.
# two persons, owner walks and leak search, the owner's folder, phase-4 signing and phase-5 record checks on the base tree
# and on this tree) plus email-dialog, agreement-name, tax-request-leave and this plan's ways-out. Every step runs, but a
# rerun into the same output folder keeps each step that passed under exactly the same key (.planning/checks/gate-lib.sh:
# HEAD, the uncommitted changes, the base commit where compared, the command line) and prints its checks as
# "GATE ok   <name> (kept from <time>)"; a step killed part-way, a failed step or a changed tree runs again. GATE_FRESH=1
# runs every step. Each step's GATE lines print as soon as it ends.
cd "$(git rev-parse --show-toplevel)" || exit 9
S=/tmp/claude-0/-home-user-Hhhh/718a3a12-5721-5a9e-a5ca-f390e1aa2396/scratchpad
P=.planning/phases/06-onboarding-forms-w-9-and-w-8-collected-in-the-investor-onboa
Q=.planning/phases/01.4-every-subscription-agreement-the-reader-is-trained-and-measu/checks
O=$S/fix-walk-c/gate
mkdir -p $O
. .planning/checks/gate-lib.sh || { echo "GATE FAIL .planning/checks/gate-lib.sh could not be loaded"; echo "GATE_EXIT=1"; exit 1; }
gate_init $O
export P6_OUT=$O/checks-out P6_SHOTS=$O/shots
LINKED=0
[ -e server/node_modules ] || { ln -s /home/user/Hhhh/server/node_modules server/node_modules; LINKED=1; }
GN=$(npm root -g)
H="bash $S/exec-011/heavy.sh"
FAIL=0
ok() { gate_ok "$@"; }
gate_step server $O/server.txt -- npm --prefix server test
gate_tail $O/server.txt
ok 'server tests # fail 0' "grep -q '^# fail 0$' $O/server.txt"
N_TESTS=$(grep -Eo '^# tests [0-9]+$' $O/server.txt | grep -Eo '[0-9]+$')
# Exact when the caller states the expected count (GATE_SERVER_TESTS); otherwise the measured count is printed and must exist.
if [ -n "$GATE_SERVER_TESTS" ]; then ok "server tests $GATE_SERVER_TESTS" "[ \"$N_TESTS\" = \"$GATE_SERVER_TESTS\" ]"; else ok "server tests ${N_TESTS:-0}" "[ -n \"$N_TESTS\" ]"; fi
gate_end
gate_run math $O/math.txt 'STATUS MATH (13)' "grep -qx 'STATUS MATH: PASS (cases run: 13)' $O/math.txt" -- node $P/checks/status-math.js
gate_run maps $O/maps.txt 'FORM MAPS (3)' "grep -qx 'FORM MAPS: PASS (forms run: 3)' $O/maps.txt" -- node $P/checks/form-maps.js
gate_run forms $O/forms.txt 'FORMS FLOW (34)' "grep -qx 'FORMS FLOW: PASS (cases run: 34)' $O/forms.txt" -- env NODE_PATH=$GN $H node $P/checks/forms-flow.js
gate_run status $O/status.txt 'STATUS FLOW (26)' "grep -qx 'STATUS FLOW: PASS (parts run: 26)' $O/status.txt" -- env NODE_PATH=$GN $H node $P/checks/status-flow.js
# SERVER MODE: 16 parts since plan 06-14 (commit 8308ba89) added the logo part on purpose (the firm's drawn mark on the investor's device).
gate_run srvmode $O/srvmode.txt 'SERVER MODE (16)' "grep -qx 'SERVER MODE: PASS (parts run: 16)' $O/srvmode.txt" -- env NODE_PATH=$GN $H node $P/checks/server-mode.js
gate_run persons $O/persons.txt 'TWO PERSONS' "grep -q '^TWO PERSONS: PASS$' $O/persons.txt" -- env NODE_PATH=$GN $H node $Q/two-persons.js
# not through the queue: measure.js takes a place in it itself for each browser it starts
gate_step owner $O/owner.txt -- env NODE_PATH=$GN node $S/owner-set/measure.js --root "$PWD" --run walkA,walkB,walkC,leak
gate_tail $O/owner.txt
ok 'MEASURE' "grep -q '^MEASURE: PASS$' $O/owner.txt"
ok "owner's folder: index.txt and four signed PDFs" "test -s $O/owner/index.txt && test \$(ls $O/owner/*.pdf 2>/dev/null | wc -l) -ge 4"
gate_end
gate_run email $O/email.txt 'EMAIL DIALOG (3)' "grep -qx 'EMAIL DIALOG: PASS (parts run: 3)' $O/email.txt" -- env NODE_PATH=$GN $H node $P/checks/email-dialog.js
gate_run agrname $O/agrname.txt 'AGREEMENT NAME' "grep -qx 'AGREEMENT NAME: PASS' $O/agrname.txt" -- env NODE_PATH=$GN $H node $Q/agreement-name.js
gate_run taxleave $O/taxleave.txt 'TAX REQUEST LEAVE (5)' "grep -qx 'TAX REQUEST LEAVE: PASS (parts run: 5)' $O/taxleave.txt" -- env NODE_PATH=$GN $H node $P/checks/tax-request-leave.js
gate_run waysout $O/waysout.txt 'WAYS OUT (7)' "grep -qx 'WAYS OUT: PASS (parts run: 7)' $O/waysout.txt" -- env NODE_PATH=$GN $H node $P/checks/ways-out.js
gate_run nonet $O/nonet.txt 'NO NETWORK (3)' "grep -qx 'NO NETWORK: PASS (parts run: 3)' $O/nonet.txt" -- env NODE_PATH=$GN $H node $P/checks/no-network.js
gate_run embed $O/embed.txt 'EMBED DATA (3)' "grep -qx 'EMBED DATA: PASS (files: 3)' $O/embed.txt" -- node $P/checks/embed-data.js --verify
gate_run safari $O/safari.txt 'SAFARI FINISH (6)' "grep -qx 'SAFARI FINISH: PASS (parts run: 6)' $O/safari.txt" -- env NODE_PATH=$GN $H node $P/checks/safari-finish.js
gate_run bank $O/bank.txt 'BANK STEP TYPING (2)' "grep -qx 'BANK STEP TYPING: PASS (parts run: 2)' $O/bank.txt" -- env NODE_PATH=$GN $H node $P/checks/bank-step-typing.js
gate_run helpchat $O/helpchat.txt 'HELP CHAT (10)' "grep -qx 'HELP CHAT: PASS (parts run: 10)' $O/helpchat.txt" -- env NODE_PATH=$GN $H node .planning/phases/07-help-chatbot/checks/help-chat.js
gate_run realfirm $O/realfirm.txt 'REAL FIRM (9)' "grep -qx 'REAL FIRM: PASS (parts run: 9)' $O/realfirm.txt" -- env NODE_PATH=$GN $H node $P/checks/real-firm.js
gate_run sigdocs $O/sigdocs.txt 'SIGNING DOCUMENTS (8)' "grep -qx 'SIGNING DOCUMENTS: PASS (parts run: 8)' $O/sigdocs.txt" -- env NODE_PATH=$GN $H node $P/checks/signing-documents.js
gate_run phone $O/phone.txt 'PHONE LAYOUT (8)' "grep -qx 'PHONE LAYOUT: PASS (parts run: 8)' $O/phone.txt" -- env NODE_PATH=$GN $H node $P/checks/phone-layout.js
gate_run record $O/record.txt 'RECORD AND LOST AGREEMENT (7)' "grep -qx 'RECORD AND LOST AGREEMENT: PASS (parts run: 7)' $O/record.txt" -- env NODE_PATH=$GN $H node $P/checks/record-and-lost-agreement.js
gate_run edges $O/edges.txt 'SCREEN EDGES (5)' "grep -qx 'SCREEN EDGES: PASS (parts run: 5)' $O/edges.txt" -- env NODE_PATH=$GN $H node $P/checks/screen-edges.js
gate_run walk3 $O/walk3.txt 'WALK3 FIXES (9)' "grep -qx 'WALK3 FIXES: PASS (parts run: 9)' $O/walk3.txt" -- env NODE_PATH=$GN $H node $P/checks/walk3-fixes.js
gate_run titles $O/titles.txt 'TITLES AND EDITOR (4)' "grep -qx 'TITLES AND EDITOR: PASS (parts run: 4)' $O/titles.txt" -- env NODE_PATH=$GN $H node $P/checks/titles-and-editor.js
gate_run pressco $O/pressco.txt 'PRESS AND CO-INVESTOR (10)' "grep -qx 'PRESS AND CO-INVESTOR: PASS (parts run: 10)' $O/pressco.txt" -- env NODE_PATH=$GN $H node $P/checks/press-and-co-investor.js
gate_run coserver $O/coserver.txt 'CO-INVESTOR SERVER (5)' "grep -qx 'CO-INVESTOR SERVER: PASS (parts run: 5)' $O/coserver.txt" -- env NODE_PATH=$GN $H node $P/checks/co-investor-server.js
gate_run helpprev $O/helpprev.txt 'HELP PREVIEW (6)' "grep -qx 'HELP PREVIEW: PASS (parts run: 6)' $O/helpprev.txt" -- env NODE_PATH=$GN $H node .planning/phases/07-help-chatbot/checks/help-preview.js
gate_run emparity $O/emparity.txt 'EMAILS PARITY (3)' "grep -qx 'EMAILS PARITY: PASS (parts run: 3)' $O/emparity.txt" -- env NODE_PATH=$GN $H node .planning/phases/13-email-overhaul/checks/emails-parity.js
gate_run emhonest $O/emhonest.txt 'EMAILS HONEST (8)' "grep -qx 'EMAILS HONEST: PASS (parts run: 8)' $O/emhonest.txt" -- env NODE_PATH=$GN $H node .planning/phases/13-email-overhaul/checks/emails-honest.js
gate_run repflow $O/repflow.txt 'REPORTS FLOW (8)' "grep -qx 'REPORTS FLOW: PASS (parts run: 8)' $O/repflow.txt" -- env NODE_PATH=$GN $H node .planning/phases/12-report-builder/checks/reports-flow.js
gate_run delflow $O/delflow.txt 'DELIVER FLOW (8)' "grep -qx 'DELIVER FLOW: PASS (parts run: 8)' $O/delflow.txt" -- env NODE_PATH=$GN $H node .planning/phases/12-report-builder/checks/deliver-flow.js
# Phase 16 (plan 16-13): the independent reader (reader.js fails without the pinned binary, achcli.sh) and the payment
# file, returns and screens checks.
gate_run reader $O/reader.txt 'INDEPENDENT READER (6)' "grep -qx 'INDEPENDENT READER: PASS (cases run: 6)' $O/reader.txt" -- node .planning/phases/16-nacha-ach-and-the-zero-cost-money-path/checks/reader.js
gate_run nachabuild $O/nachabuild.txt 'NACHA BUILD (11)' "grep -qx 'NACHA BUILD: PASS (cases run: 11)' $O/nachabuild.txt" -- node .planning/phases/16-nacha-ach-and-the-zero-cost-money-path/checks/nacha-build.js
gate_run retmatch $O/retmatch.txt 'RETURNS MATCH (12)' "grep -qx 'RETURNS MATCH: PASS (cases run: 12)' $O/retmatch.txt" -- node .planning/phases/16-nacha-ach-and-the-zero-cost-money-path/checks/returns-match.js
gate_run achflow $O/achflow.txt 'ACH FLOW (11)' "grep -qx 'ACH FLOW: PASS (parts run: 11)' $O/achflow.txt" -- env NODE_PATH=$GN $H node .planning/phases/16-nacha-ach-and-the-zero-cost-money-path/checks/ach-flow.js
gate_run retflow $O/retflow.txt 'RETURNS FLOW (7)' "grep -qx 'RETURNS FLOW: PASS (parts run: 7)' $O/retflow.txt" -- env NODE_PATH=$GN $H node .planning/phases/16-nacha-ach-and-the-zero-cost-money-path/checks/returns-flow.js
gate_run invflow $O/invflow.txt 'INVESTOR FLOW (6)' "grep -qx 'INVESTOR FLOW: PASS (parts run: 6)' $O/invflow.txt" -- env NODE_PATH=$GN $H node .planning/phases/16-nacha-ach-and-the-zero-cost-money-path/checks/investor-flow.js
gate_run payflow $O/payflow.txt 'PAYOUTS FLOW (7)' "grep -qx 'PAYOUTS FLOW: PASS (parts run: 7)' $O/payflow.txt" -- env NODE_PATH=$GN $H node .planning/phases/16-nacha-ach-and-the-zero-cost-money-path/checks/payouts-flow.js
BASE=$(cat $O/base-commit.txt)
# The base tree is extracted before MESSAGES FLOW and HONEST 14 read it (P14_BASE), and again only when its stamp does not
# name this base commit.
gate_base_tree $O/base-tree $BASE
# Phase 14 (plan 14-11): the Messages and Data room phone flows, the server flows and the honesty check.
gate_run msg14 $O/msg14.txt 'MESSAGES FLOW (7)' "grep -qx 'MESSAGES FLOW: PASS (parts run: 7)' $O/msg14.txt" -- env P14_BASE=$O/base-tree NODE_PATH=$GN $H node .planning/phases/14-portal-messaging-and-data-room/checks/messages-flow.js
gate_run room14 $O/room14.txt 'DATAROOM FLOW (8)' "grep -qx 'DATAROOM FLOW: PASS (parts run: 8)' $O/room14.txt" -- env NODE_PATH=$GN $H node .planning/phases/14-portal-messaging-and-data-room/checks/dataroom-flow.js
gate_run srv14 $O/srv14.txt 'SERVER FLOW (6)' "grep -qx 'SERVER FLOW: PASS (parts run: 6)' $O/srv14.txt" -- env NODE_PATH=$GN $H node .planning/phases/14-portal-messaging-and-data-room/checks/server-flow.js
gate_run roomsrv14 $O/roomsrv14.txt 'ROOM SERVER FLOW (6)' "grep -qx 'ROOM SERVER FLOW: PASS (parts run: 6)' $O/roomsrv14.txt" -- env NODE_PATH=$GN $H node .planning/phases/14-portal-messaging-and-data-room/checks/room-server-flow.js
gate_run honest14 $O/honest14.txt 'HONEST 14 (6)' "grep -qx 'HONEST 14: PASS (parts run: 6)' $O/honest14.txt" -- env P14_BASE=$O/base-tree NODE_PATH=$GN $H node .planning/phases/14-portal-messaging-and-data-room/checks/phase14-honest.js
# Phase 15 (plan 15-11): the phase's browser flows: console sign-in, the roles, the investors' sign-in and the honesty and
# white-label sweep of every no-server path.
gate_run p15signin $O/p15signin.txt 'SIGNIN FLOW (6)' "grep -qx 'SIGNIN FLOW: PASS (parts run: 6)' $O/p15signin.txt" -- env NODE_PATH=$GN $H node .planning/phases/15-security/checks/signin-flow.js
gate_run p15roles $O/p15roles.txt 'ROLES FLOW (7)' "grep -qx 'ROLES FLOW: PASS (parts run: 7)' $O/p15roles.txt" -- env NODE_PATH=$GN $H node .planning/phases/15-security/checks/roles-flow.js
gate_run p15invsignin $O/p15invsignin.txt 'INVESTOR SIGNIN (7)' "grep -qx 'INVESTOR SIGNIN: PASS (parts run: 7)' $O/p15invsignin.txt" -- env NODE_PATH=$GN $H node .planning/phases/15-security/checks/investor-signin.js
gate_run p15honest $O/p15honest.txt 'PHASE15 HONEST (6)' "grep -qx 'PHASE15 HONEST: PASS (parts run: 6)' $O/p15honest.txt" -- env NODE_PATH=$GN $H node .planning/phases/15-security/checks/phase15-honest.js
# Phase 17 (plan 17-07, PD-36): the CRM connection's checks, added after the full gate17 run passed them on the same tree.
# Known failures of that run, not phase 17's (orchestrator rulings, 2026-12-09): TWO PERSONS and MEASURE / the owner's
# folder (reader-side fixtures, held by the owner; identical on any tree) and CSP PAGES console-webkit, portal-webkit
# (WebKit not installed: NOT RUN).
gate_run p17adapter $O/p17adapter.txt 'CRM ADAPTER (3)' "grep -qx 'CRM ADAPTER: PASS (cases run: 3)' $O/p17adapter.txt" -- node .planning/phases/17-crm-connection/checks/crm-adapter.js
gate_run p17map $O/p17map.txt 'CRM MAP (6)' "grep -qx 'CRM MAP: PASS (cases run: 6)' $O/p17map.txt" -- node .planning/phases/17-crm-connection/checks/crm-map.js
gate_run p17console $O/p17console.txt 'CRM CONSOLE (8)' "grep -qx 'CRM CONSOLE: PASS (parts run: 8)' $O/p17console.txt" -- env NODE_PATH=$GN $H node .planning/phases/17-crm-connection/checks/crm-console.js
gate_run p17leads $O/p17leads.txt 'CRM LEADS (6)' "grep -qx 'CRM LEADS: PASS (parts run: 6)' $O/p17leads.txt" -- env NODE_PATH=$GN $H node .planning/phases/17-crm-connection/checks/crm-leads.js
gate_run p17export $O/p17export.txt 'CRM EXPORT (4)' "grep -qx 'CRM EXPORT: PASS (parts run: 4)' $O/p17export.txt" -- env NODE_PATH=$GN $H node .planning/phases/17-crm-connection/checks/crm-export.js
gate_run p17walk $O/p17walk.txt 'WALK17 (4)' "grep -qx 'WALK17: PASS (parts run: 4)' $O/p17walk.txt" -- env NODE_PATH=$GN $H node .planning/phases/17-crm-connection/checks/walk17.js
HEADC=$(git rev-parse HEAD)
ok 'base is an ancestor of HEAD and HEAD moved' "git merge-base --is-ancestor $BASE HEAD && test '$BASE' != '$HEADC'"
# One phase-4 signing or phase-5 record run in a tree (the base tree or this one), on its own local server.
one() { # tree, signing|record
  local PT=$((20000 + RANDOM % 20000)) A
  (cd "$1" && exec python3 -m http.server $PT --bind 127.0.0.1 > /dev/null 2>&1) & A=$!
  sleep 1
  if [ "$2" = signing ]; then
    (cd "$1" && SIGN_PORT=$PT NODE_PATH=$GN bash $S/exec-011/heavy.sh node .planning/phases/04-signing-inside-onboarding/checks/signing-step.js)
  else
    (cd "$1" && PORT=$PT NODE_PATH=$GN bash $S/exec-011/heavy.sh node .planning/phases/05-signed-record/checks/record-check.js)
  fi
  kill $A
}
fails() { grep '^FAIL' "$1" | sed 's/ :: .*//' | sort -u; }
for c in signing record; do
  # Kept on a rerun: the base run when it has PASS lines; this tree's run when it also has no FAIL the base lacks.
  gate_step $c-base $O/$c-base.txt --base $BASE -- one $O/base-tree $c
  gate_end "grep -q '^PASS ' $O/$c-base.txt"
  gate_step $c-plan $O/$c-plan.txt --base $BASE -- one "$PWD" $c
  gate_end "grep -q '^PASS ' $O/$c-plan.txt && test -z \"\$(comm -13 <(fails $O/$c-base.txt) <(fails $O/$c-plan.txt))\""
done
for c in signing record; do
  ok "$c: base and plan each have PASS lines" "grep -q '^PASS ' $O/$c-base.txt && grep -q '^PASS ' $O/$c-plan.txt"
  fails $O/$c-base.txt > $O/$c-base.fail
  fails $O/$c-plan.txt > $O/$c-plan.fail
  N=$(comm -13 $O/$c-base.fail $O/$c-plan.fail)
  ok "$c: no FAIL the base lacks" "test -z \"$N\""
  [ -n "$N" ] && echo "NEW FAIL in $c: $N"
  echo "$c: base $(grep -c '^PASS ' $O/$c-base.txt) PASS / $(grep -c '^FAIL' $O/$c-base.txt) FAIL; plan $(grep -c '^PASS ' $O/$c-plan.txt) PASS / $(grep -c '^FAIL' $O/$c-plan.txt) FAIL"
done
grep -E '^# (tests|pass|fail)' $O/server.txt
[ "$LINKED" = 1 ] && rm server/node_modules
echo "GATE_EXIT=$FAIL"
exit $FAIL
