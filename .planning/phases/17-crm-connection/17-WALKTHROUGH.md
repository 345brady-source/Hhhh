# Phase 17 walkthrough (plan 17-07): what was seen, failures first

Tree walked: wip/17-07 from origin/wip/17-on-w12 at ffd9e9f8 (phase 19 integration tree + phase 17 17-01..17-06 +
fix-staff-invite + fix-gate19b), walked again after merging origin/wip/17-on-w12 80da480e (fix-gate19a ab307b4a) at
d7ddc589, with the same result. Server tests on the merged tree: 755 pass, 0 fail. Everything ran on the CRM stand-in and the SMTP stand-in only: no real CRM account, no
key, no paid call, never-issued fixture values. Nothing here is ready, working or done until the owner has checked it
(Task 3 below).

Check: `.planning/phases/17-crm-connection/checks/walk17.js`. Last line of the full run:
`WALK17: FAIL (parts run: 4) - flow, white-label, phone` (128 PASS lines, 3 FAIL lines, all three the same finding 1; the same on both trees).
The preview part passed.

## Failures and findings (first)

1. **FAIL: Staff's console save of a new invited investor still does not reach the server** (flow, white-label and phone
   parts: the same line). Staff picks the lead with "Choose from your CRM", sends, and the investor IS emailed
   ("Invitation emailed to Lena Lead."), but the console also shows "Only an Admin or the Owner can change this." and the
   server's workspace has no investor. Staff's Investors list then reads "No investors yet". With no investor in the
   workspace, the CRM gets no deal for that invitation. The investor has the email; the firm has no record of them.
   Cause, measured on the server's refusal (403 `{"error":"Only an Admin or the Owner can change this.","code":"section"}`):
   Staff's console sends `esignTemplates: []` and `team: [...]`, which the stored workspace does not have. The server
   counts that as a change to a 'configure' section and refuses the whole save. The wip/fix-staff-invite fix (the
   payment default) is in this tree. This is a second cause it did not cover. CRM LEADS' roles part on this tree still prints
   `NOTE roles: Staff's console save of the new investor did not reach the server (toasts: [])`. Not fixed here: the plan
   edits no product file. The owning plan (15, workspace rules or the console's save) fixes it through the orchestrator.
   So the rest of the path could still be proven, the walk then has the Owner send the same invitation and carries on.
   Every later step below ran after that fallback, so the investor got two invitation emails in the walk.
2. Observation, not a failed check: the investor's "Stop invitations to new offerings" does not start a CRM run by
   itself. The opt-out did not reach the CRM within 8 s on its own. It reached the CRM after the Owner pressed "Sync now".
   Without that press it would go at the next save of the workspace or the hourly run. This should be decided by the
   owner or the owning plan.
3. Observation: "within 5 s" is measured from the investor's login (POST /v1/invite/login), as the plan says. The deal
   reached the Started stage 3.9 to 4.0 s after the login. Opening the invitation link already records the first step,
   and the server's touch waits 5 s from that first step.
4. Observation (not phase 17): on a firm that just signed up, the invitation email and the portal footer show
   "investors@newclient.com" as Investor Relations (the firm's support address default) until the firm sets its own.
5. Observation: the server refuses full taxpayer numbers in a workspace (400 "A full taxpayer number cannot be saved in the
   workspace."), so those 9 planted values can never reach the CRM. The other 21 never-issued values were stored on the
   investor's record, and none of them reached the stand-in.
6. Not run here (standing ruling): WebKit is not installed on this machine, so the CSP PAGES WebKit parts are NOT RUN. The
   owner's iPhone check covers Safari.

## Every screen walked (screenshots on branch wip/17-07-shots, JPEG)

flow (1280x800) and phone (390x844, every press a tap). The phone part has the same 21 screens plus approve-again, with
no horizontal overflow on any of them and a way out on screen:
- flow-01: Integrations, CRM panel, not connected: the "Access key" field.
- flow-02: Connected: "Connected to HubSpot account 990001 (crm-standin.example)." The suggested map is preselected:
  Invited Appointment Scheduled, Started Qualified To Buy, Signed Presentation Scheduled, Accredited Contract Sent,
  Funded Closed Won, Cancelled Closed Lost. The key is nowhere in the page.
- flow-03: "Start syncing" pressed: Save, Stop syncing, Sync now, Disconnect.
- flow-04: Staff (Team Person), invite dialog: "Choose from your CRM" lists the lead Lena Lead. Picking it fills Lena / Lead /
  lena.lead@investor.example.
- flow-05: Staff after Send: "Invitation emailed to Lena Lead." plus the refusal toast. The list reads "No investors yet"
  (finding 1).
- flow-06, 07: the Owner sends the same invitation from the lead picker. The investor is saved on the server. The server
  invitation holds the lead's CRM id.
- flow-08: the investor opens the emailed link: "Step 1 of 9: Welcome", the e-sign consent.
- flow-09: "Step 2 of 9: Create your login".
- flow-10: the next onboarding step after the login. In the CRM: one contact for the address (the lead's own, linked, not
  duplicated) and one deal, "Open Fund · Lena Lead", at Qualified To Buy (Started), associated with that contact.
- flow-11..13: Investors, "Account", "Add co-investor": Cora Coinvest, cora.coinvest@coinvestor.example. In the CRM: a
  second contact, associated with the same deal (D-05).
- flow-14, 15: the stop link from the caught invitation: "Stop invitations to new offerings", then "Done. Invitations to new
  offerings will no longer be emailed to you." In the CRM: the contact's "Offering emails turned off in the portal" is
  true (after Sync now, finding 2).
- flow-16..18: Requests: the investor's subscription ($250,000). Approve asks to be pressed again ("not fully verified ...
  Click Approve again"), then "Record funding", then "Subscription funded". In the CRM: the deal is at Closed Won,
  amount 250000.00.
- flow-19: the sync log has 8 entries, all "Sent": Contact Linked, Deal Created, Contact Updated (phone), Deal Stage changed,
  Contact Created (Cora Coinvest), Contact Updated (portal_offering_emails_off), Deal Updated (amount), Deal Stage changed.
  "Download CRM file" gives crm-contacts-<date>.csv with Lena Lead ("yes" in "Offering emails off") and Cora Coinvest.
- flow-20: after "Disconnect" (confirmed): the Access key field and "Forget this CRM's records".
- flow-21: after Forget (confirmed): GET /v1/crm counts are 0 contacts, 0 deals, 0 removed, 0 failed. No link and no log
  entry of the firm is left on the server.

white-label: the same path up to the funded deal, then:
- the stand-in held the investor's contact, the co-investor's contact and a deal before the absence test ran. No request
  body (26) holds any planted value.
- every console menu page (24) and every investor portal page (7) named no vendor and had no forbidden word, outside the
  CRM panel. The console's own "Resend" buttons were checked apart: they read exactly "Resend".
- every caught email (6, 2 of them to the investor) named no vendor, and neither did the help guide.

preview (390x844, the built preview `build/b17` in a sandboxed frame with no connections): Integrations reads "Connecting
your CRM needs your integration server." "Download CRM file" downloads a file with the eight columns. The invite dialog
has no "Choose from your CRM". There were zero /v1/ requests, zero policy refusals and no page error.

## What the CRM receives (the owner's transcript)

`transcript17.js` (gate: none) invites one test investor with a co-investor, starts and funds them on the stand-in
through the server's own routes, and prints every request that left the server. Last lines:
```
19 requests, 2 contact creates, 1 deal upserts
TRANSCRIPT17: no planted value sent
```
Sent: contact email, first name, last name, phone, "offering emails off"; deal name, amount, pipeline, stage, portal
reference; the deal-to-contact links (ids only); and, at Connect, the two custom properties and the permission checks
(a change to record 0, which does not exist). The transcript for the owner is kept outside the repository (scratch
folder `owner-17/transcript.txt`) and sent with the push notification.

## Task 3: the owner's checks (not done; the owner's own)

Nothing in phase 17 is called ready until these pass. The panel keeps saying "Live connection: To be confirmed" until then.

### A. On your iPhone (the preview link from the push notification, opened in the Claude app)
1. Open Settings, then Integrations. The CRM section should read "Connecting your CRM needs your integration server." and
   show a "Download CRM file" button. Tap it: a file downloads. Open it: the columns should be First name, Last name,
   Email, Phone, Offering, Commitment amount, Stage, Offering emails off, with no taxpayer, bank or ID numbers.
   Decide: keep the Phone column or remove it (PD-28).
2. Open Investors, then "Invite an investor": there should be NO "Choose from your CRM" (it needs your server).
3. Every screen should fit the phone with a way back.
   Question (PD-9): the second holder of a joint account has no email in the portal, so they are not sent to the CRM. A
   co-investor with an email is sent. Keep it that way, or ask joint holders for an email?

### B. The live run on your own server with a free HubSpot account (example data only, never a real investor)
Your key is made and pasted by you only, into your own server's portal. Never send it to anyone or to any agent, and
never put it in a chat, a file or the repository.
4. In HubSpot, find where a service key (or private app token) is made on the free plan. Make one with these six
   permissions: read and change contacts, read and change deals, add deal properties, add contact properties. Write down
   the exact menu path, or that the free plan has none.
5. On your server's portal, signed in as Owner: Integrations, CRM. Paste the key in "Access key" and press "Connect". You
   should see "Connected to HubSpot account <id> (<domain>)" and get an email saying a CRM account was connected to your
   console. In HubSpot, Settings, Properties: the deal property "Portal reference" and the contact property "Offering
   emails turned off in the portal" should be there. Write down how many custom properties the free plan allows and how
   many are used.
6. Before inviting anyone, create a contact by hand in HubSpot with your test investor's email.
7. Keep or change the stage map and press "Start syncing". Invite the test investor with that same email. Or first create
   a lead in HubSpot and use "Choose from your CRM", and write down how long the lead takes to appear in the list.
8. In HubSpot: there should still be ONE contact for that email (the one you made, now linked, no second one) and one deal
   "<offering> · <account name>" with the amount at the Invited stage, the contact shown on the deal. No field should be
   sent other than name, email, phone, the opt-out checkbox and the portal reference.
9. Move the test investor through Started, Signed, Accredited and Funded in the portal. The deal should move each time
   (within a minute). From the investor's invitation email, use the link to stop invitations to new offerings. The
   contact's "Offering emails turned off in the portal" should become ticked. If it does not within a minute, press
   "Sync now" and note it (finding 2).
10. Add about 10 more example investors with commitments and let them sync. Report any sync-log line that says "Waiting"
    or "Failed", and whether a "Waiting" came from HubSpot asking to slow down.
11. In HubSpot, remove one permission from the key (or revoke it), then press "Sync now". The panel should say "Needs
    attention" with one sentence. Then delete the deal in HubSpot and change the investor in the portal: the log should
    say "Removed in your CRM", and nothing should be re-created until you press "Link again".
12. Read the whole sync log and report every line other than "Sent", word for word (a screenshot helps).
13. Press "Disconnect", then "Forget this CRM's records".
Report each of 1-13 as passed, or what you saw instead (screenshots help), and answer the Phone column and PD-9
questions. Each difference becomes a fix before anything is called ready. Once every item passes, you set CRM_LIVE=1 on
your server and the "Live connection: To be confirmed" line goes away.
