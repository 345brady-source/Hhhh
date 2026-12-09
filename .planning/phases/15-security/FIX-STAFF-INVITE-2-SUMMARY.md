# Fix 2: Staff's console save of a new invited investor still refused (esignTemplates)

## Gaps first
- CRM LEADS still prints its roles NOTE line: the check always prints it. It now reads "reached the server"
  (was "did not reach"). The line is part of the check, which this fix does not change.
- WALK17 (walk17.js, transcript17.js) is only on origin/wip/17-07-shots. I ran it from there and did not commit it.
  Its preview part needed the built preview: built with .planning/tools/preview/build.py into the scratchpad (P17_PREVIEW).
- ROLES FLOW ran with P15_BASE = the 535e75f8 tree. The owner has not checked this.

## The captured body (crm-leads.js --part roles, fresh served workspace, Staff adds invited lead Milo Prospect)
Keys sent that differ from the stored workspace although Staff changed nothing there:
- esignTemplates: [] (stored: absent). Filled in by assets/js/esign.js:85 tpls(ws) = (ws.esignTemplates = ws.esignTemplates || []),
  which writes while only reading. The invite path reads it through subscriptionTemplate (esign.js:88). Line 'configure' -> 403.
  THIS IS THE CAUSE.
- team: [owner, staff] with id, name, email, role, status, owner, endsOn: the server's own people list, which GET /v1/workspace
  adds (workspace.mjs people()); the console sends it back. Line write 'server': changesOf skips it and it is never stored. Not a cause.
- offerings[0].achOverride.companyId: "****9921", the masked value Staff was shown; restore() puts the stored number back. Not a cause.
Saved as server/test/fixtures/staff-invite-save.json (fixture data only: example addresses, the template firm).

## Choice: server side
changesOf: a known key the stored workspace lacks, sent back as an empty list, is no change. Unknown keys and any list
with an entry are unchanged rules. Why not the console: tpls() is used ~25 times for both reads and pushes, and the same
write-on-read pattern exists elsewhere (achrecord.js:26 fills achLog: [], a 'pay' key). An absent list and [] hold the
same nothing, so no role gains anything. Every console reader of esignTemplates already handles it absent or [].

## Results
- RED: 403 !== 200 {"error":"Only an Admin or the Owner can change this.","code":"section"} on the exact captured body.
- Still refused for Staff (tested): adding or editing a template when none is stored; adding, editing, emptying or deleting
  templates once stored. A team Staff sends is still ignored, never stored.
- Server: 756 pass, 0 fail (755 base + 1). ROLES FLOW PASS (7), INVITE MAIL PASS (9), CRM LEADS PASS (6), WALK17 PASS (4).
