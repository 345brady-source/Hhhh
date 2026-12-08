# Phase 15 walkthrough (plan 15-11): security, for the owner

Built on wip/15-11 at 8ac17bc6 (main 6a97216d merged). Nothing in phase 15 is ready until you have checked it on your
iPhone. This report says only what each step measured.

## Failures (read first)

1. **The full phase gate ended GATE_EXIT=1.** 140 steps passed and 3 failed. None of the 3 comes from this plan:
   - **MEASURE**: the owner's measurement script fails because the pins.json backup is older than its recorded hash
     (`FAIL hashes: pins.json ... differs from its recorded hash`). This is known and is not phase 15's.
   - **MESSAGES FLOW**, part `managed` (phase 14): the managed edition's console menu and portal Home page no longer
     match 14-04's base tree (007ea0c2) byte for byte (`{"now":1079,"was":1124}`, `{"now":10465,"was":9674}`). I ran
     the same check on main 6a97216d and got exactly the same three lines and byte counts, so later plans changed those
     pages, not this one.
   - **CSP PAGES**: its two WebKit parts did not run because WebKit is not installed in this container (`Executable doesn't
     exist`). Its Chromium parts pass. Your iPhone check is what covers Safari.
2. **WebKit (Safari's engine) is not installed here.** Every "phone" result below ran in Chromium with an iPhone screen
   size (390 x 844, touch). Only your own iPhone shows how Safari draws these screens.
3. **The QR code has not been scanned by a real authenticator app.** The checks prove that the drawn code equals the
   encoder's output; only your scan proves that an app reads it (15-19).
4. **The managed edition (index.html) still shows its old sign-in sentences** ('sample-password' in the password field,
   'A password reset link would be emailed', 'Two-step verification On'). By the orchestrator's rule (15-09), that
   edition stays exactly as it was. The sweep covers the self-serve preview, which is the one you test.

Fixed in this plan, after the sweep found them (each one now passes on the final tree):
- The preview's investor sign-in page (after two-step is turned on) and the investor code screen did not say they are a
  demo. They now say 'Demo: sign-in and two-step codes are checked on this device only.'
- On a phone, the sign-up page's 'Security' and 'Report a security problem' links and the portal footer's 'Security'
  link were 16-19 px tall, smaller than the 24 px touch area. They are now 24 px.
- **A sentence changed for your check:** the Team page's hint in the preview now reads 'A live portal emails them a link
  to set a password and turn on two-step sign-in (simulated in this demo).' It used to read 'Simulated in this demo: a
  live portal emails them a link ...'. The change follows the rule that every simulated sentence ends with
  '(simulated in this demo)' (phase 13, C-18).

## The full gate: its last 40 lines, verbatim

```
GATE ok   REPORTS STARTERS
GATE ok   REPORTS SWEEP
GATE ok   REPORTS XLSX
GATE ok   EMAIL SENDING
GATE ok   EMAILS HONEST
GATE ok   EMAILS PAGE
GATE ok   EMAILS PARITY
GATE ok   INVITE MAIL
GATE ok   NOTICES MAIL
GATE ok   PORTAL MAIL
GATE ok   TAX NOTICE
GATE ok   DATAROOM FLOW
GATE ok   DATAROOM MODEL
GATE ok   INBOX MODEL
GATE FAIL MESSAGES FLOW
  messages-flow.js: the last line should be: MESSAGES FLOW: PASS (parts run: 7)
  messages-flow.js: the last line was:       MESSAGES FLOW: FAIL (parts run: 7) - managed
GATE ok   NDA ESIGN
GATE ok   RECORD EXPORT
GATE ok   ROOM SERVER FLOW
GATE ok   SERVER FLOW
GATE ok   WATERMARK
GATE ok   CLOSING FLOW
GATE FAIL CSP PAGES
  csp-pages.js: the last line should be: CSP PAGES: PASS (parts run: 4)
  csp-pages.js: the last line was:       CSP PAGES: FAIL (parts run: 4) - console-webkit, portal-webkit
GATE ok   INVESTOR SIGNIN
GATE ok   INVESTOR VIEW
GATE ok   PAGES
GATE ok   PHASE15 HONEST
GATE ok   QR SETUP
GATE ok   ROLES FLOW
GATE ok   ROLES TABLE
GATE ok   SECTIONS
GATE ok   SECURITY FLOW
GATE ok   SERVED PORTAL
GATE ok   SIGNIN FLOW
GATE ok   TOTP FRAME
GATE ok   WORKSPACE SERVER
GATE_EXIT=1
```

## The local server run, verbatim

This is the real server code, run on this machine with a fresh store and a stand-in for the mail server. The script made
every key and password itself and printed none of them.

```
Local server run (plan 15-11), 2026-12-08: server/index.mjs in-process with SERVE_PORTAL=1, a fresh temporary store, the SMTP stand-in.
 1. sign-up: PASS - firm and Owner created (201); stage before two-step: setup; the confirmation email reached the stand-in and its link confirmed the address
 2. two-step set-up with a code computed from the key: PASS - before the code the workspace answered 401; the code turned two-step on; recovery codes shown: 10
 3. sign-in with the next code: PASS - old session ended (401); wrong password refused (401); the password asked for the code (the workspace answered 401 meanwhile); the next code signed in
 4. the workspace saved with two test investors: PASS - saved (version 1); investors: 2
 5. Staff invited, accepted, two-step set: PASS - invited (the invitation email reached the stand-in); accepted (stage setup); two-step set; role: Staff
 6. Staff's bank change refused: PASS - bank numbers Staff reads are masked: yes; refused 403: "Only an Admin or the Owner can change bank accounts or release payments."
 7. the Owner's bank change after a fresh sign-in: PASS - password confirmed; accepted (version 2); change log: 1 'Bank account changed' entry, no bank digits in it
 8. the store file and blob folder searched: PASS - files searched: 3; test investors' names, account numbers and people's email addresses found: 0
 9. an investor's sign-in at the onboarding login step and their own part: PASS - invitation made; login step created the investor's sign-in (201, stage full); their part: their own record; other investors in it: 0
10. reset requested, the mail stand-in received it, new password set with a code: PASS - same answer for an unknown address: yes; the reset email reached the stand-in; the link asked for two-step (yes); new password set with a code; old password refused (401); the new one asks for the code; the earlier session ended (401)
11. DATA_KEY rotated with the re-seal tool: PASS - auditlog: 16; invitations: 1; maillog: 7; people: 8; blobs: 2
12. backup created and verified: PASS - one archive created; verify: Backup OK: 38 records, 2 blobs, 34356 bytes, made 2026-12-08T01:06:01.326Z
13. the test store wiped: PASS - store file and blob folder deleted
14. restored into an empty folder: PASS - store.json and 2 blob(s) restored
15. a server on the restored store opens the sealed invitation and the workspace: PASS - sealed invitation opened: yes; workspace opened: yes (2 investors, the changed bank account); the Owner's password signs in (stage code)
16. the change log verified: PASS - ok: true; entries: 17
SERVER RUN: 16 of 16 steps passed
```

## The walk on your path

The preview was built from 8ac17bc6 into the build folder b15 (page + 342 files). It ran in the same kind of sandboxed
frame the published preview uses, with every connection refused, at 390 x 844 with touch (Chromium with the iPhone
profile). There is one screenshot per step, in the folder b15-walk.
Fixtures added by the walk (they are not the product): one sample investor was given the invented bank account
500000005 / 000123456789, so masking could be shown. One investor was given a device sign-in through the same call the
login step makes, and one account was given a co-investor and a signed W-9.

```
PASS  1 sign-up form [01-sign-up-form.png] - the first-time sponsor sign-up
PASS  2 two-step set-up (typed key) [02-two-step-set-up-typed-key.png] - key in groups of four; demo line shown
PASS  3 recovery codes [03-recovery-codes.png] - ten codes with Download and Copy
PASS  4 console [04-console.png] - the person bar names the Owner
PASS  5 console sign-in page [05-console-sign-in-page.png] - after Sign out
PASS  6 code screen [06-code-screen.png] - the password asked for the code
PASS  7 console after the code [07-console-after-the-code.png] - the app’s next code signed in
PASS  8 Team page [08-team-page.png] - A live portal emails them a link to set a password and turn on two-step sign-in (simulated in this demo).
PASS  9 Team page, Accountant invited (simulated) [09-team-page-accountant-invited-simulated.png] - Ada Accountant ada@harborridge.example Admin Staff Read-only Accountant Until Mar 8, 2027 Invited Dec 8, 2026 Resend inv
PASS 10 Sign-in and security page [10-sign-in-and-security-page.png] - password, two-step, sessions, Your portal
PASS 11 Signed in as owner: Overview [11-signed-in-as-owner-overview.png] - menu: Overview, Notifications, Offerings, Investors, E-sign, Data room, Capital calls, Distributions, Requests, Notices, Messages, Documents, Tax documents, Accounting, Reports, Audit, AML/KYC, AML program, Filings, Integrat
PASS 12 Signed in as owner: Investors [12-signed-in-as-owner-investors.png] - bank shown as not on the row
PASS 13 Signed in as admin: Overview [13-signed-in-as-admin-overview.png] - menu: Overview, Notifications, Offerings, Investors, E-sign, Data room, Capital calls, Distributions, Requests, Notices, Messages, Documents, Tax documents, Accounting, Reports, Audit, AML/KYC, AML program, Filings, Integrat
PASS 14 Signed in as admin: Investors [14-signed-in-as-admin-investors.png] - bank shown as not on the row
PASS 15 Signed in as team: Overview [15-signed-in-as-team-overview.png] - menu: Overview, Notifications, Offerings, Investors, E-sign, Data room, Capital calls, Distributions, Requests, Notices, Messages, Documents, Tax documents, Accounting, Reports, Audit, AML/KYC, AML program, Filings, Emails
PASS 16 Signed in as team: Investors (masked, refused action) [16-signed-in-as-team-investors-masked-refused-action.png] - masked ****6789: yes; a disabled action says: (none)
PASS 17 Signed in as team: Distributions (payment file refused) [17-signed-in-as-team-distributions-payment-file-refused.png] - Build file disabled: yes; it says: Only an Admin or the Owner can change bank accounts or release payments.
PASS 18 Signed in as readonly: Overview [18-signed-in-as-readonly-overview.png] - menu: Overview, Notifications, Offerings, Investors, E-sign, Data room, Capital calls, Distributions, Requests, Notices, Messages, Documents, Tax documents, Accounting, Reports, Audit, AML/KYC, AML program, Filings, Emails
PASS 19 Signed in as readonly: Investors (masked, refused action) [19-signed-in-as-readonly-investors-masked-refused-action.png] - masked ****6789: yes; a disabled action says: Your role can look at this but not change it.
PASS 20 Signed in as accountant: Overview [20-signed-in-as-accountant-overview.png] - menu: Overview, Offerings, Investors, Capital calls, Distributions, Documents, Tax documents, Accounting, Reports, Audit, Filings
PASS 21 Signed in as accountant: Investors (masked, refused action) [21-signed-in-as-accountant-investors-masked-refused-action.png] - masked ****6789: yes; a disabled action says: Your role does not show investors’ personal details.
PASS 22 investor sign-in page [22-investor-sign-in-page.png] - password prefilled: no
PASS 23 investor Home [23-investor-home.png] - the two-step offer shown
PASS 24 investor Account's two-step row [24-investor-account-s-two-step-row.png] - Two-step sign-in Off Turn on | Password Change password
PASS 25 investor two-step set-up [25-investor-two-step-set-up.png] - demo line: yes
PASS 26 investor recovery codes [26-investor-recovery-codes.png]
PASS 27 investor Account after Turn on [27-investor-account-after-turn-on.png] - Two-step sign-in On Turn off
PASS 28 investors' Security page (from the footer) [28-investors-security-page-from-the-footer.png] - How Kestrel Bay protects your account
PASS 29 investor sign-in page (two-step on) [29-investor-sign-in-page-two-step-on.png] - demo line: yes
PASS 30 investor code screen [30-investor-code-screen.png] - demo line: yes
PASS 31 investor Home after the code [31-investor-home-after-the-code.png]
PASS 32 co-investor's Documents [32-co-investor-s-documents.png] - 'Tax form on file', nothing to open
PASS the walk tried no request (sent 0, refused 0)
PASS no page error
PASS 33 security.html [33-security-html.png] - "Security"; fits the width: yes; links: 4
PASS 34 disclosure.html [34-disclosure-html.png] - "Report a security problem"; fits the width: yes; links: 3
```

## Open points

- **The security contact address and the portal's domain (C-13).** They stay 'To be confirmed' until you give them.
  security.txt is then written with them.
- **Your iPhone check (Task 3).** Steps:
  1. Create a portal, add the key to your authenticator app by typing it (or scan the QR code), save the recovery
     codes, sign out, and sign in with a new code.
  2. Use 'Signed in as' to try each of the five roles; Staff should see bank numbers as **** plus the last four digits.
  3. Open an investor's sign-in and Account pages and turn two-step on.
  4. Open the co-investor's Documents ('Tax form on file').
  5. Read security.html, disclosure.html and the investors' Security page from the portal footer.
- **The QR code package (15-19).** It was added under your decision D-05 (qrcode-generator 2.0.4). Your scan is the
  proof that it works.
- **Counsel.** The disclosure page's numbers and its legal promise, and every line marked 'To be confirmed with counsel'
  (the Safeguards Rule and Regulation S-P), wait for counsel.
- **Live email.** The password reset is proven only through the stand-in mail server. Real email waits for 13-10's
  owner checkpoint (your sending account) and stays 'To be confirmed'.
- **security.html and disclosure.html are not in the preview build**, which copies assets only. The walk opened them
  from this tree at phone size. To read them on your phone, they must be published as well.
- **Choices the planner made that you may reverse** are recorded in each 15-NN plan's header.
