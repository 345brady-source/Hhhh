---
phase: 15-security
plan: 08
subsystem: console by role (self-serve preview and served console)
tags: [roles, permissions, SE-05, SE-06, SE-13, masking, invitations]
status: built, owner check pending
requires: [15-05, 15-07, 15-12, 15-17]
key-files:
  created: [.planning/phases/15-security/checks/roles-flow.js]
  modified:
    - assets/js/app.js
    - assets/js/edition.js
    - assets/js/console.js
    - assets/js/session.js (deviation 1)
    - .planning/phases/06-onboarding-forms-w-9-and-w-8-collected-in-the-investor-onboa/checks/walk3-fixes.js (deviation 5)
    - .planning/phases/07-help-chatbot/checks/help-screens.js (deviation 5)
    - .planning/phases/18-ui-overhaul/checks/offerings-page.js (deviation 5)
base_commit: 72ffaaeab145ab6940c3cd0f1b4e2c6e0e4bd075
---
# 15-08 summary: the console by role

Nothing here is ready until the owner has checked it (the plan's human check, at 15-11): choose each of the five roles in
'Signed in as', open the menu, try an action on a page the role only reads, open the Investors page as Staff.

## Failures and what was not run (read first)
- **The full phase gate (gate15.sh) was NOT run** (orchestrator's standing order: only the steps Task 3's verify greps for).
  Those steps were run on their own and pass: ROLES FLOW all 7 parts, and the server test count this tree vs the base tree
  (669 = 669 + 0). So the verify line `GATE_EXIT=0` does not exist for this build. The full gate is needed on the merged tree.
- **Three older checks broke only because of this plan's intended change** and were given the smallest fix (deviation 5):
  WALK3 FIXES signedin-phone/desktop (the team role's label is now 'Staff'), HELP SCREENS console and OFFERINGS PAGE roles
  (a page the role does not open now shows "Your role does not open this page." instead of sending the role home). Measured
  before the fix: `WALK3 FIXES: FAIL (parts run: 2) - signedin-phone, signedin-desktop`, `HELP SCREENS: FAIL (parts run: 1) - console`,
  `OFFERINGS PAGE: FAIL (parts run: 5) - roles`. After: `WALK3 FIXES: PASS (parts run: 2)`, `HELP SCREENS: PASS (parts run: 4)`,
  `OFFERINGS PAGE: PASS (parts run: 1)` (roles; the other 4 parts passed in the run before).
- Other checks that select or set the 'team' role were run after the change and pass: `PACKAGE INVITE: PASS (parts run: 1)` (nocard),
  `WORKSPACE SERVER: PASS (parts run: 7)` (P15_BASE = the base commit), `SIGNIN FLOW: PASS (parts run: 6)`. holdings.js (phase 11)
  sets role 'team' to prove Staff cannot finalize books: still refused by can('configure'); not run.
- Checks of other phases that walk the self-serve console as the default role were not run: the demo's starting role is now
  the Owner (every permission), where it was the admin; a check whose text depends on the role's label may differ.
- The 'served' part passed already at its RED (red-3): the not-allowed view and the menu rule were built in Task 1.
- Phone parts ran in Chromium at 390 x 844 with touch (no WebKit here); the owner's iPhone check covers Safari.

## Verify lines (verbatim)
Task 1 (`O/p1.txt`; O = SCRATCH/exec-15-08):
```
PASS refused readonly console-offerings: 'off-add' put on the page shows "Your role can look at this but not change it."
PASS refused readonly console-offerings: 'off-add' put on the page changes nothing
PASS refused readonly: no page error
ROLES FLOW: PASS (parts run: 2)
```
Task 2 (`O/p2.txt`, every role, 324 PASS, 0 FAIL):
```
PASS accountant phone the Investors page still names the investor
PASS accountant phone AML/KYC reached by its address shows "Your role does not open this page."
PASS accountant phone no page error
ROLES FLOW: PASS (parts run: 4)
```
Task 3 (the steps its verify greps for, run on their own):
```
untouched-ok   (git diff --quiet <base> HEAD -- index.html server assets/js/diy.js filings-ui.js taxdocs-ui.js integrations.js esign.js)
PASS managed-same the managed edition's toasts, menus and pages (40) are byte-identical to the base tree's
PASS managed-same staff, sponsor and investor each had a menu
PASS managed-same no page error in the managed console
ROLES FLOW: PASS (parts run: 7)      (O/roles-flow-all.txt: 345 PASS, 0 FAIL)
server tests: this tree # tests 669 / # pass 669 / # fail 0; base tree # tests 669 / # pass 669 / # fail 0 → 669 = base 669 + 0 declared
base-tree-removed
```

## RED runs (as produced)
- red-1.txt: `FAIL menus ran to the end :: page.selectOption: Timeout 30000ms exceeded.` / `FAIL refused ran to the end :: page.selectOption: Timeout 30000ms exceeded.` / `ROLES FLOW: FAIL (parts run: 2) - menus, refused` ('readonly' was not a choice).
- red-2.txt: `FAIL refused admin billing's card shows "Only the Owner can do this."`, `FAIL refused team the payment file download shows "Only an Admin or the Owner can change bank accounts or release payments."`, `FAIL masked team: the distribution's payment preview shows ****6789 :: ... ACH · Checking ••6789 · PPD` (and the same for Read-only and the Accountant), `FAIL accountant the Investors page shows no investor's email or phone (23 investors) :: 23` … `ROLES FLOW: FAIL (parts run: 4) - refused, masked, accountant`.
- red-3.txt: `FAIL invite-investor mail: the investor's record says 'Not set up' and offers 'Send sign-in invitation' to Staff :: Avery Quinn` … `ROLES FLOW: FAIL (parts run: 3) - invite-investor` (served and managed-same passed, see above).

## What was built
- edition.js (self-serve only): roles owner, admin, team, readonly, accountant, investor; labels Owner, Admin, Staff,
  Read-only, Accountant, Investor (part menus compares them with roles.js LABELS); owner 'owner'; askWho 'an Admin or the Owner'.
  The managed edition's fields are unchanged.
- app.js: can() reads NS.roles.allows ('console' = view) in the self-serve edition; allowed() uses pageAccess for console
  pages and 'personal' for the investor preview; pageMode(); the one dispatcher (click, input, change, submit, and data-bind)
  refuses with NS.roles.REFUSALS[...] and the handler does not run; after each render, and on any redraw of the view or a
  dialog (a MutationObserver), refused controls are disabled (disabled, or aria-disabled and tabindex -1) with the sentence as
  title, and a read page's head shows 'You can look at this page but not change it.' once; a console page the role does not
  open, reached by its address, shows "Your role does not open this page." with a link to Overview; the demo bar lists
  Owner, Admin, Staff, Read-only, Accountant and the investor (and the co-investor as before). NS.app.pageMode and
  NS.app.roleRule ({ READ_ONLY_SAFE, ACTION_PERMISSION, refusalOf }) are exported for the check. Everything is behind E.diy.
- console.js (self-serve only): a role without pay sees bank numbers as '****' and the last four (Investors' 'Paid by', the
  distribution's payment preview, an international wire's ending, the call page's wire box); the payment file's lines were
  already masked by maskLine and Build file is now refused for those roles. A role without 'personal' (the Accountant) sees
  no contact line on Investors, no invitations list, and the contact report tab shows REFUSALS.personal (the distribution
  report's CSV leaves contact and email blank). Served console only: each investor row has 'Portal sign-in: Set up' or
  'Not set up' with 'Send sign-in invitation' (operate) → POST /v1/team/invite through NS.session.api → toast 'Sign-in
  invitation emailed to <email>.' or, when the server answered sent false, the link-once sentence with the link and 'Copy'.

## READ_ONLY_SAFE and ACTION_PERMISSION as built (every key scanned)
Scanned 580 keys (NS.actions 443, NS.forms 38, NS.changes 99) in assets/js/*.js.

- **ACTION_PERMISSION account** (3): pkg-card, pkg-card-remove, pkg-card-remove-confirm
- **ACTION_PERMISSION configure** (33): aml-add, aml-remove, cfg-copy, cfg-reset, es-agreement-edit, es-agreement-new, es-agreement-remove, es-agreement-remove-yes, es-agreement-save, es-save-tpl, es-tpl-del, es-tpl-del-yes, hero-remove, mark, off-add, off-del, preset, setup-remove, setup-restore, struct-edit, term-add, term-defaults, term-del, term-move, aml-save (form), es-agreement (form), es-save-tpl (form), ms-setup (form), diy-logo (change), hero-file (change), logo-file (change), ms-from (change), wh-reporting (change)
- **ACTION_PERMISSION pay** (17): ar-noc-ok, ar-repay-ach, ar-repay-check, ar-repay-copy, ar-repay-download, ar-repay-go, ar-repay-wire, dist-record, nacha-again, nacha-again-go, nacha-build, nacha-copy, nacha-download, prenote-build, prenote-copy, prenote-download, update-bank
- **ACTION_PERMISSION personal** (6): co-record, con-csv, con-emails, kyc-evidence, off-preview, view-as
- **ACTION_PERMISSION spend** (4): bs-order, bs-renew, flr-send, fd-signoff (form)
- **ACTION_PERMISSION team** (6): join-copy, join-link, team-remove, team-resend, team-invite (form), team-role (change)
- **READ_ONLY_SAFE** (99): aud-csv, aud-tab, aud-zip, bk-more, bs-form-close, call-back, call-open, close-dialog, dist-all, diy-start-over, doc-download, ea-form-close, eml-show, es-dl-cert, es-dl-orig, es-dl-signed, es-open-doc, es-open-mine, es-preview, es-sign-exit, es-tab, fe-next, fe-prev, fe-props-close, fe-zoom-in, fe-zoom-out, fl-form-close, fl-open, help-open, hist-all, inv-filter, inv8-bell, inv8-filter, inv8-ntf-filter, invite-tab, kyc-open, kyc-tab, msg-back, msg-file-dl, msg-filter, msg-open, msg-open-bc, nacha-line, nav-toggle, open-doc, prenote-line, rb-back, rb-dl-pdf, rb-dl-xlsx, rb-pdf, rb-pdf-close, rd-dl, rd-open, rep-csv, rep-tab, req-tab, session-reload, sf-doc-zoom, sf-zoom, signin-code-mode, signin-codes-copy, signin-codes-done, signin-codes-download, signin-copy-key, signin-firm, signin-out, signin-restart, toggle-pays, tx-row-close, tx-view, up-download, wh-add-close, ye-dl, ye-view, accept (form), help-ask (form), reset-confirm (form), reset-request (form), signin (form), signin-code (form), signin-setup (form), appearance-pref (change), bk-fund (change), client (change), demo-role (change), demo-sponsor (change), dist-off (change), dist-year (change), doc-cat (change), doc-off (change), eml-who (change), fe-page (change), fe-zoom (change), msg-q (change), t99-fund (change), t99-year (change), txw-fund (change), txw-year (change), viewer (change)
- **operate (default)** (412): activate, aml-export, ar-apply, ar-cols-cancel, ar-cols-go, ar-confirm, ar-confirm-go, ar-hand, ar-hand-go, ar-noc-no, ar-noc-no-go, bb-accept, bb-accept-all, bb-acct-add, bb-acct-save, bb-cancel, bb-layout-use, bb-mark, bb-more, bb-more-done, bb-move, bb-notthis, bb-open-edit, bb-open-save, bb-overlap-add, bb-overlap-new, bb-pending-cancel, bb-pick, bb-post, bb-split-add, bb-undo, bk-add, bk-cancel, bk-close, bk-inv-add, bk-inv-save, bk-line-add, bk-o-line-add, bk-o-save, bk-reopen, bk-reverse, bk-save, bk-val-open, bk-val-save, bs-form, call-issue, call-new, call-receive, call-receive-all, call-remind, co-add, co-link, co-link-copy, co-link-mailto, co-link-new, co-link-open, co-link-sent, co-none, co-none-undo, co-open-offering, co-remove, co-remove-yes, co-signin-retry, dist-cancel, dist-cancel-go, dist-load, dist-use-lp, diy-sample, docs-publish, docs-remove, ea-copy, ea-form, ea-new, ea-step, ea-undo, es-adopt, es-agreement-cancel, es-agreement-firm-sign, es-consent, es-create, es-decline, es-delete, es-delete-yes, es-fdel, es-finish, es-flag-go, es-flag-ok, es-new, es-new-cancel, es-next, es-page-ok, es-pages-retry, es-place-kb, es-remind, es-reread, es-reread-yes, es-review, es-sel-move, es-sig, es-sig-clear, es-sign-as, es-signer, es-tool, es-tpl-use, es-void, fd-amend, fd-edit, fd-go, fd-paste, fd-person-add, fd-person-rm, fd-rcpt-add, fd-rcpt-rm, fe-dup, fe-props, fe-redo, fe-undo, fl-cancel-order, fl-ended-clear, fl-first-clear, fl-form, fl-mode, fl-remove-notice, fl-remove-state, fl-silence, fl-unsilence, flr-check, forgot, ik-apply, ik-read, ik-restart, ik-row-add, ik-row-del, ik-sample, ik-stop, inv-signin-copy, inv-signin-invite, inv8-cancel, inv8-cancel-yes, inv8-check, inv8-copy, inv8-email, inv8-mailto, inv8-mark-sent, inv8-ntf-all, inv8-ntf-open, inv8-open-invite, inv8-open-link, inv8-reinvite, inv8-resend, invite-bulk-add, invite-preview, invite-toggle, iv-check, iv-conn-add, iv-conn-edit, iv-conn-remove, iv-conn-remove-confirm, iv-rescreen, iv-sandbox-finish, iv-save, iv-start, iv-upload, ivf-back, ivf-e8owner, ivf-leave, ivf-reload, ivf-rep, ivf-resign, ivf-retry, ivf-sign-later, ivf-taxanswers, ivf-taxedit, ivf-taxupload, ivf-taxwho, kyc-approve, kyc-clear, kyc-escalate, kyc-iv-approve, kyc-iv-decline, kyc-iv-file, kyc-iv-record, kyc-screen, kyc-screen-due, ms-check, ms-copy, msg-anyway, msg-bc-back, msg-bc-picker, msg-bc-send, msg-bc-unpick, msg-broadcast, msg-correct, msg-correct-cancel, msg-edit, msg-file, msg-new, msg-pick, msg-review, msg-send, msg-start, msg-unattach, msg-unpick, notice-call, notice-cancel, notice-dismiss, notice-open, notice-send, ob-back, ob-goto, open-activation, picker-clear, picker-remove, picker-toggle, rb-cmd, rb-create, rb-del, rb-del-no, rb-del-yes, rb-fig-add, rb-leave, rb-move, rb-open, rb-photo-del, rb-save, rb-save-back, rb-sec, rb-split-add, rb-split-clear, rb-split-save, rd-deliver, rd-gen, rd-mark, rd-paper, rd-stop, rd-tell, rd-wd, rd-wd-no, rd-wd-yes, remind, req-approve, req-cancel, req-decline, req-form, req-funded, req-paid, reverify-request, reverify-send, sf-hit, sg-clear, sg-file-pick, sg-file-remove, sg-tab, sg-undo, sub-doc, sub-start, t99-check, t99-confirm, t99-copies, t99-deliver, t99-deliver-cancel, t99-deliver-go, t99-exempt, t99-file, t99-filed, t99-interest, t99-lines, t99-payer, t99-split, t99-split-cancel, t99-split-open, t99-unexempt, t99-whole, t99-year-clear, tax-request, tx-aside, tx-bounce, tx-bounce-go, tx-confirm, tx-contact, tx-deliver, tx-deliver-cancel, tx-deliver-go, tx-import, tx-notice, tx-notice-copy, tx-paper, tx-range, tx-reopen, tx-single, tx-together, tx-withdraw, tx-withdraw-go, txi-cancel, txi-consent, txi-review, txi-withdraw, txl-open, txl-reload, txl-resend, txl-save, txw-deposit, txw-notice, txw-notice-end, txw-worksheet, unsub-stop, wh-add, wh-add-open, wh-confirm, wh-paper, wh-paper-undo, wh-remove, bs-formd (form), bs-result (form), co-save (form), diy-signup (form), ea-cik (form), es-decline (form), es-send (form), es-void (form), fl-ended (form), fl-filed (form), fl-first (form), fl-state (form), fl-states (form), invite-bulk (form), invite-manual (form), invite-one (form), iv-conn-save (form), ivf-step (form), join (form), new-client (form), ob-step (form), req-submit (form), sign-in (form), sub-submit (form), txl-open (form), bb-acct (change), bb-file (change), bs-add (change), bs-tick (change), dup-files (change), ea-issuer (change), ea-single (change), ea-typed (change), email-pref (change), es-agr-doc (change), es-agr-file (change), es-fprop (change), es-new (change), es-new-file (change), es-pick (change), es-q (change), es-seq (change), es-tpl-sub (change), es-type-text (change), es-val (change), fd-file (change), ik-files (change), ik-paste (change), ika-pages (change), inv8-file (change), inv8-rule (change), iv-use (change), ivc (change), ivc-check (change), ivc-connector (change), ivc-type (change), ivf-repfile (change), ivf-taxfile (change), kyc-note (change), msg-attach (change), msg-aud (change), msg-bc-pick (change), msg-bc-q (change), msg-draft (change), msg-email (change), ob-file (change), ob-idfile (change), picker-pick (change), picker-search (change), rb-chart (change), rb-cover (change), rb-draft (change), rb-field (change), rb-fig (change), rb-new (change), rb-on (change), rb-opt (change), rb-photo (change), rb-rte (change), rb-spec (change), rb-split (change), rb-tscope (change), rb-tscope-off (change), rd-by (change), rd-corr (change), rd-corr-run (change), rd-sent (change), rd-why (change), rec-verify (change), sf-tray (change), sg-file (change), sg-initials (change), sg-ink (change), sg-style (change), t99-nametype (change), tx-files (change), tx-pick (change), tx-replaces (change), wh-add-kind (change), wh-fx (change)
- **bound controls (data-bind scopes)**: bind:inv8:package → spend; bind:inv8b:package → spend; bind:off → configure; bind:tenant → configure; bind:ach → configure; bind:ik → configure; bind:ikt → configure; bind:ika → configure; bind:team → team; bind:rep → READ_ONLY_SAFE; bind:con → READ_ONLY_SAFE; bind:aud → READ_ONLY_SAFE; bind:ye → READ_ONLY_SAFE; every other scope: operate (default)

Listed keys the scan did not find as a handler: none

A key on neither list needs 'operate', and on a page the role only reads it is refused (with 'configure' for a role that
has operate, i.e. Staff on Offerings and AML program). A key needing a permission that only reads (view, personal, audit,
reports) is allowed on a read page when the role has it.

## Deviations
1. **session.js (not in the plan's file list):** role() mapped the server's Owner and Admin to the console's 'admin' and
   Staff, Read-only and Accountant to 'team', so a served Read-only person would have been offered Staff's actions and the
   Owner would have lost 'account'. It now returns the server's role when it is one of roles.js's five (an unknown one only
   reads). WORKSPACE SERVER 7/7 and SIGNIN FLOW 6/6 pass after it.
2. **The 'investor record' is the Investors page's row.** console.js has no single-investor page (the plan's "search
   console-investor" finds none). The masking and the Portal sign-in line are on the investor's row of Investors; the
   co-investor 'Account' dialog (coinvestor.js, not this plan's) is a 'personal' read, so the Accountant gets it disabled with
   REFUSALS.personal.
3. **'Set up' has no date:** the server's GET /v1/team view gives no set-up date (only invitedAt), so the line says
   'Portal sign-in: Set up' alone. For an investor whose invitation is not yet accepted the button sends it again
   (POST /v1/team/<id>/resend) instead of a second invite the server would refuse ('This investor already has a sign-in.').
4. **refused part, Offerings:** the Offerings list offers Read-only and Staff no action at all (its add and edit buttons are
   drawn only for configure); the part records that and puts the page's own 'off-add' on it, which is refused with the
   sentence. The payment file download (Staff) and billing's card (Admin) are put on the page the same way, since the page
   does not draw them for those roles.
5. **Three older checks** (walk3-fixes.js, help-screens.js, offerings-page.js): see Failures. Each change is the smallest:
   the label regex, and accepting the role table's sentence as "not opened" with the expected pages from roles.js.
6. The demo's starting role (E.owner) is now 'owner'. The change log names the Owner as before ('<name> (<firm> admin)'),
   so no change-log text changes.

## Screenshots (O/checks-out/roles-flow/)
menus-owner-desk.png, menus-admin-desk.png, menus-team-desk.png, menus-readonly-desk.png, menus-accountant-desk.png,
menus-readonly-phone.png, accountant-desk.png, accountant-phone.png (O = /tmp/claude-0/-home-user-Hhhh/718a3a12-5721-5a9e-a5ca-f390e1aa2396/scratchpad/exec-15-08).

## Commits
- 474af8e6 test(15-08): RED roles-flow parts menus and refused (Read-only)
- db616a21 feat(15-08): five console roles in the preview, the role rule in the one dispatcher
- 6b3efdee test(15-08): RED parts masked and accountant; menus and refused for every role
- eb853da4 feat(15-08): payments, orders, team and billing by permission; bank numbers masked; the Accountant's view
- b655c3e0 test(15-08): RED parts served, invite-investor and managed-same
- 08d2301f feat(15-08): the investor's portal sign-in on the served Investors page
- 10ce9a2a test(15-08): three older checks follow the five roles (Staff's label, the role table's page sentence)
