# The help guide (the one source)

Everything above the first section is a note for authors and is not sent to the assistant.

- One section per page and per step of the self-serve portal, written from the screen itself. Run `node server/help/build.mjs` after every change; `npm --prefix server test` fails when a page has no section, when the generated module is stale, or when a quoted name is no longer in the portal's source.
- Fields sit directly under the heading: audience (sponsor, investor, both), kind (console, portal, step, page), title, menu (optional), and one or more anchor lines (a text the screen shows, verbatim in the file that registers the route). Then a blank line and the text.
- Put a name in straight double quotes only when it is exactly the text on the screen. Write nothing the screen does not show.
- No vendor, model or product name, no email address, no advice. Investor sections never mention the sponsor's side.
- Routes and steps left out go in the last section, skip, each with its reason.

## console
audience: sponsor
kind: console
title: Overview
menu: Overview, at the top
anchor: Needs attention
anchor: Recent distributions

The console's first page. The menu: Overview and Notifications at the top, then four groups, Raise, Operate, Report and Settings (each page's place is given with it). Portal and brand, Integrations, Team and the Offering intake panel are admin only; a team member does not see them and asks an admin.

Overview shows:
- "Setup": a new portal's checklist; "Start" or "Review" opens an item's page, "Remove" takes it off.
- Four totals: active offerings, investors, capital raised and distributed in the last 12 months.
- "Funds": each fund's net assets, investors, contributed and distributed, with a link to "Audit schedules".
- "Needs attention": what waits (unfinished activations, envelopes to countersign, requests to approve, screening matches to review); a line opens its page.
- "Recent distributions", with "All distributions".

## console-notifications
audience: sponsor
kind: console
title: Notifications
menu: Notifications, at the top
anchor: Investors opening their invitation, finishing onboarding and signing, verifications held for review and subscriptions accepted.
anchor: Mark all read

They tell the firm when an investor opens their invitation, starts or finishes onboarding or signs, a verification is held for review, or a subscription is accepted. The number beside Notifications counts unread ones.

- The bell atop the menu shows the latest; its "All notifications" opens this page.
- Filter with All and Unread.
- A notification opens its page and is marked read; "Mark all read" marks them all.

## console-offerings
audience: sponsor
kind: console
title: Offerings
menu: Raise, then Offerings
anchor: Each investment is configured separately: how exit is defined, how often it pays, and which terms investors see.
anchor: Set up from documents
anchor: Add offering

Each offering's type, closing date, amount raised, investors, distributions, exit and status (Raising, Active or Exited); its name opens its page.

To add one, choose "Add offering", then fill in "Offering details" and the other sections on its page.

For an admin, the Offering intake panel under the offerings fills in an offering from its documents ("Set up from documents" moves to it). A team member sees offerings read-only.

## console-offering
audience: sponsor
kind: console
title: Offering
menu: Raise, then Offerings, then the offering's name
anchor: Offering details
anchor: Exit timing
anchor: Remove offering

One offering's settings, ending with "What investors see", a preview:
- "Offering details": "Offering name", "Short name", "Type", "Status", "Closing date", "One-line description", "Minimum investment ($)", "Securities exemption", and "Tax reporting" (set by admins): Schedule K-1, Form 1099-INT, Form 1099-DIV or documents from the CPA. While unset, and for a partnership or other, distributions propose no backup withholding.
- "Investor eligibility", "Benefit plan investors": counts from investors' own answers, for the firm to judge.
- "Subscription agreement": "Add the subscription agreement" uploads it and places the fields investors fill in and sign; every investor invited to the offering signs it in onboarding. With co-investor places, the section says so and names accounts with no co-investor. "Edit fields", "Replace the PDF" and "Remove" change it.
- "Exit timing": "How exit is defined", its dates, "Note shown to investors".
- "Distributions": "Frequency", "Default payment type", "Target or rate shown to investors".
- "Fund accounting" and "Structure" ("Edit structure"): fees, carried interest, preferred return, auditor and waterfall, for the audit package.
- "Key terms shown to investors": tick "Show" for each term investors see; "Add term" adds one.
- "Latest update": text on the investor's investment page.
- "ACH originator for this offering": a company name and ID when it pays from its own bank account.
- "Remove offering": only for one with no investors.
At the top, "Investor sign-up link" gives a link for investors to sign up themselves; "Preview as investor" shows the offering in the portal.

## console-intake
audience: sponsor
kind: console
title: Offering intake
menu: Raise, then Offerings
anchor: Offering intake
anchor: Read documents

Admin only. The portal reads a fund's offering documents and sets up the offering, each term shown with its source passage for review before anything changes.

1. Under "Documents", upload the private placement memorandum, partnership or operating agreement, subscription documents or a term sheet (PDF, Word or text), or "Or paste the summary of terms". A scanned PDF with no text layer needs OCR first.
2. Under "Apply to", choose "A new offering" or the offering to update.
3. Optional: tick the box to share the uploaded documents with the offering's investors.
4. "Read documents", then review the terms filled in.

## console-investors
audience: sponsor
kind: console
title: Investors
menu: Raise, then Investors
anchor: Invite investors with one link, follow their progress, and see how each investor is paid.
anchor: Invite an investor

Every investor's type, amount invested, activation and payment method; filters: All, Not activated, Paid by check.

To invite one:
1. "Invite an investor" at the top; stay on "One investor" and fill in "First name", "Last name" and "Email".
2. Check "Investor type": it decides the tax form shown; the investor can correct it in onboarding.
3. Optional: "More options (optional)" sets the account name, offering, commitment or a personal note; with no offering, the investor only sets up their account.
4. "Send invitation". The investor gets one link for every step.

Several: "Import a list", upload a CSV or Excel file or paste it, "Check list", then send. "Add manually" adds one onboarded on paper as active, with no link.

"Invitations" tracks each (In progress, Completed, All); tick "Accept subscriptions automatically once the agreement is countersigned and the investor is verified" for that. One awaiting the firm's signature has "Countersign". In the table, "View portal" shows the portal as that investor sees it; one not activated has "Invitation" and "Send reminder" instead. With no integration server, the firm sends each invitation, prepared with its link, from its own email app.

A co-investor is one second person on an account, such as a spouse investing jointly, who signs their own places on its agreements with their own sign-in. To add one: "Account" beside the investor, "Add co-investor", fill in "First name", "Last name" and "Email" (their own, not the investor's), then "Add co-investor". The "Co-investor sign-in email" opens with their link (it opens only their places): send it with "Open in your email app" (or "Copy link"), then "Mark as sent"; until then the row says "Sign-in link ready to send". "Sign-in link" in the "Account" window reopens it. A changed email gives a new link and stops the old. With the integration server nothing is sent by hand: the sign-in is emailed once the investor has signed and the row says "Sign-in emailed" with the date (before, "Sign-in is emailed once" the investor "has signed"); a changed email or "Remove co-investor" cancels the link sent.

An agreement still out for signature with co-investor places adds the co-investor as signer after the investor and before the firm, without the investor signing again; fully signed ones stay as they are. The "Account" window also has "Change co-investor". If an offering's agreement has co-investor places but the account has none, the row says "Agreement has places for a co-investor" and the "Account" window "This investor has no co-investor".

An admin records a W-9 signed on paper, or an uploaded completed one showing the taxpayer number's last four digits, with "W-9 signed on paper" under the investor's activation; "Undo" removes it. Without it, distributions of an offering set to notes or a corporation or REIT propose backup withholding for that investor.

## console-esign
audience: sponsor
kind: console
title: E-sign
menu: Raise, then E-sign
anchor: New envelope
anchor: Continue to place fields

Send PDFs for e-signature, track who viewed and signed, keep the signed copy with a certificate of completion. Two lists: Envelopes and Templates.

To send for signature:
1. "New envelope".
2. Under "Document", "Upload a PDF" (one PDF, up to 25 MB), "Use a template" or "Published document".
3. Enter a "Title" and, if it belongs to one, the offering.
4. Under "Signers from the investor roster", pick the signers; tick "Add a sponsor countersigner" if the firm signs too.
5. Choose the "Signing order": "In order" or "Any order".
6. "Continue to place fields", then place fields and send on the envelope's page.

In Envelopes: "Open", "Remind" those who have not signed, "Void" cancels one out for signature; a completed one has "Signed PDF" and "Certificate". From an open envelope, countersign ("Sign as sponsor") or make a template ("Save as template").

## console-envelope
audience: sponsor
kind: console
title: Envelope
menu: Raise, then E-sign, then Open beside an envelope
anchor: Recipients
anchor: Review and send
anchor: Save as template

One envelope's document, signers and status.
- "Recipients": each signer's order, role, status and when they viewed and signed.
- "Details": status, file, signing order and dates sent and completed.
- "Document": Show pages previews each signer's fields and what is filled.
- A completed envelope has "Signed PDF" and "Certificate" at the top, "Signed record" (record ID and SHA-256 of the original and signed PDF), "Verify a signed copy" ("Choose a PDF" checks a file against the stored record, read in the browser only) and "Audit trail", every event.

In a draft, place each signer's fields, then "Review and send"; "Save as template" keeps the PDF and fields for reuse. At the firm's turn, "Sign as sponsor" opens the document to countersign.

## console-calls
audience: sponsor
kind: console
title: Capital calls
menu: Operate, then Capital calls
anchor: New capital call
anchor: Issue call and notify investors

Call capital from drawdown fund investors, pro rata to commitments. Investors get the notice and wire instructions in their portal; payments are tracked until funded. "Commitments" shows each fund's committed, contributed, called and unfunded amounts; "Calls" lists every call and its status.

To issue a call:
1. "New capital call" (shown only when a fund has unfunded commitments).
2. Choose the "Fund"; enter "Percent of commitments" or "Total amount ($)", "Due date" and "Purpose".
3. Check "Allocation by investor".
4. "Issue call and notify investors".

To record money received, open the call in "Calls": "Record payment" beside an investor or "Record all as received"; the contribution goes to the investor's capital account. From there a reminder goes to those who have not paid.

## console-distributions
audience: sponsor
kind: console
title: Distributions
menu: Operate, then Distributions
anchor: Allocate a payment pro rata by amount invested, then generate the NACHA file for the bank.
anchor: Generate NACHA file
anchor: Record distribution
anchor: Build again
anchor: Held from this file
anchor: Mark sent

Allocate a payment to an offering's investors pro rata by amount invested, then make the bank's NACHA file.

Under "New distribution":
1. Choose the "Offering" and "Payment type", and the "Payment (effective) date", banking days only (most banks need files 1 to 2 banking days ahead).
2. Under "Amount", choose "Annualized rate" or "Total amount" and enter the figure.
3. Optional: change "Bank statement description (10)", up to 10 characters.
4. Check the table: each investor's share, amount and payment method (ACH or check).
5. "Generate NACHA file" builds the bank's file; "Record distribution" records it.

"History" lists past distributions; "ACH file" shows the file sent or builds one; "Build again" makes a second file, with a reason (a second upload pays everyone again). An admin's "Cancel" there cancels one recorded by mistake, with a reason: it reads "Cancelled" and pays nothing.

"Held from this file" lists who is left out: an account awaiting its pre-note or new details, or a foreign investor (paid under "Wires" with "Mark sent"). "Returns" reads the bank's return or change file, or one typed in: a returned payment goes under "Owed again", a change waits for an admin.

Under the table, "Tax withheld" proposes lines (investor, reason, rate, amount): backup withholding at 24% when the offering's "Tax reporting" is notes or a corporation or REIT, and for a foreign investor 30% of the "Amount subject to withholding" you enter, or the "Rate from your CPA (%)". Nothing is withheld until you "Confirm"; "Remove" takes a line off; "Add tax withheld" enters a CPA figure for other kinds, with a reason. The two buttons wait until every line is confirmed or removed; the file then pays each investor net. Changing the offering, date or amount clears the decisions.

## console-requests
audience: sponsor
kind: console
title: Requests
menu: Operate, then Requests
anchor: Investor requests
anchor: Approve
anchor: Decline
anchor: Redemption payments

Headed "Investor requests": redemptions and subscriptions investors submit and e-sign in their portal; the number beside Requests counts those waiting.

1. Filter with Open or All above the list.
2. "Approve" or "Decline" beside a request.
3. Once approved, a row has "Record payment" (a redemption) or "Record funding" (a subscription to an open-ended fund): choose it once the money has moved. A commitment whose agreement awaits the firm's signature has "Countersign", to sign it as the firm; once signed, the commitment goes on the investor register. The register, capital accounts and audit schedules then update automatically.

"Redemption payments" builds the NACHA file for approved redemptions; "Record payment" records each, paid by ACH, wire or check.

Redemptions are paid at net asset value on the dealing date, after the notice period and lock-up; the payment is recorded once that month's valuation is final.

## console-notices
audience: sponsor
kind: console
title: Notices
menu: Operate, then Notices
anchor: Email investors when reports or documents are posted.
anchor: New notice
anchor: Sent notices

Email investors when reports or documents are posted. Each is personalized and also a notice in the investor's portal; without an integration server it is simulated in this demo. Investors' email choices apply.

Under "New notice":
1. Choose a "Template": "Quarterly report available", "New documents uploaded" or "Custom message".
2. Under "Send to", all investors or one offering's, or pick people under "Specific investors".
3. Optional: tick "Include investors who have not activated their accounts"; their email links to activation, not sign-in.
4. Check "Subject" and "Message"; the words in braces listed under it are filled in per investor. For "Custom message", tick "News about a new offering" to invite investors to one (it needs your postal address).
5. Read the preview, then the send button (it names the number of investors).

"Sent notices" lists what was sent, to whom, by whom.

## console-messages
audience: sponsor
kind: console
title: Messages
menu: Operate, then Messages
anchor: New message
anchor: New broadcast

One conversation per investor and offering. "New message" writes to one investor; "New broadcast" to all or some, each reply in that investor's conversation. "Read" shows once opened. Messages cannot be changed or deleted; "Correct" adds a correction. "Download the message record" saves them.

## console-dataroom
audience: sponsor
kind: console
title: Data room
menu: Raise, then Data room
anchor: Invite a prospect
anchor: Invite to subscribe

A room for a Rule 506(b) or 506(c) offering, opened with "Open a data room". Prospects agree to the NDA to see the documents; "Change NDA" asks again. Under Rule 506(b), record how you know each person before "Invite". "Activity" shows views and indications, then "Invite to subscribe". "Download the data room record" saves it all.

## console-docs
audience: sponsor
kind: console
title: Documents
menu: Operate, then Documents
anchor: Publish documents
anchor: Match investor IDs in file names

Publish quarterly reports, capital account statements, tax documents and notices to investors' portals.

Under "Publish documents":
1. Under "Files", choose the files: PDF preferred, up to 25 MB each.
2. Choose the "Type" (Reports, Statements, Tax, Legal, Notices or Other) and "Fund".
3. Under "Who receives each file", "All investors", or "Match investor IDs in file names" to send each file only to the investor whose ID it names.
4. Enter a "Title" and "Document date".
5. Optional: tick "Notify recipients that new documents are in their portal".
6. "Publish".

"Published" lists every document and its recipients; "Remove" takes one out of investors' portals (they see them on Documents).

## console-taxdocs
audience: sponsor
kind: console
title: Tax documents
menu: Operate, then Tax documents
anchor: Confirm together
anchor: Not this one

Take in the CPA's tax documents and confirm whose each is. A confirmed one shows "Not delivered": investors do not see it yet.

To import: under "Import", choose the "Fund", "Type" and "Tax year"; under "Files", the CPA's PDF files, up to 25 MB each; then "Import". The file is listed under "Imports" with the number to confirm; open it from there. A Schedule K-1 (Form 1065) file is cut into one package per K-1, each proposed to the fund's investor whose name or last four taxpayer number digits agree; any other type is one package per file.

To confirm:
1. Under "Confirm together", check each row ("Not this one" moves a row to the others), then "Confirm" with the count.
2. Under "One by one", compare the picture with the investor proposed, change the "Investor" if needed, then "Confirm". "View pages" shows every page; "Set aside" parks a package, "Reopen" brings it back.
3. A file with no text: type the "First page" and "Last page", then "Make package".
"Pages with no package" and "No K-1 in this file" list what is left.

"Tax withheld": "Mark deposited" records a deposit, "Download worksheet for your CPA" the worksheet, "Record notice" an IRS notice.

"Form 1099": "Confirm" each form, give the numbers, then "Create recipient copies", "Download the IRS file" and "Record the IRS receipt". A corporation or REIT first needs your CPA's split of each distribution ("Save split"); none is proposed.

To deliver: under "Contact for tax documents", enter the "Mailing address" and "Save"; in the import, "Deliver", check the list, then "Deliver to these". "Notice" on a delivered row gives the notice to copy or email.

"Send on paper" lists documents owed on paper: enter the date, then "Mark sent on paper"; "Notice came back" on a row adds one there. An admin withdraws one with "Withdraw", a "Reason" and "Withdraw document". For an amended one, tick "This replaces the document delivered on" before delivering.

## console-books
audience: sponsor
kind: console
title: Accounting
menu: Operate, then Accounting
anchor: Add entry
anchor: Enter value

The fund's manual inputs: entries the bank does not show, investment values, opening balances and month closing.

1. Choose the "Fund".
2. "Add entry": a date, a memo and lines; it saves only when debits equal credits.
3. "Enter value" records an investment's fair value at a date.
4. An owner closes a month with "Close through".

## console-reports
audience: sponsor
kind: console
title: Reports
menu: Report, then Reports
anchor: Distribution reports for any period and investor contact lists.
anchor: Download CSV

Distribution reports for any period and investor contact lists, downloaded as CSV files.

1. "Distributions", "Contacts" or "Investor reports" at the top.
2. For distributions, the "Period" (such as "This quarter", "Year to date" or "Custom dates"), "Offering" and "View" ("By investor", "By payment" or "By offering"); "Include scheduled payments" adds payments not yet made.
3. "Download CSV".
4. In "Investor reports", choose the "Report type" and "Start from", then "Create"; turn sections on or off, "Move up", check the preview; "See the PDF" shows the file, "Download PDF" saves it.

## console-audit
audience: sponsor
kind: console
title: Audit
menu: Report, then Audit
anchor: Download audit package
anchor: Audit readiness
anchor: Download year-end package

Audit-ready records per fund: financial statements, capital accounts, investor register, capital activity, schedule of investments, fees, performance and a change log.

1. Choose the "Fund" and "Period".
2. "Audit readiness": each check says Pass or lists exceptions, such as an investor with no tax form on file.
3. Under "Audit package", "Preview" shows a schedule on the page; each file also downloads alone.
4. "Download audit package": one .zip with every schedule as a CSV, a README and a SHA-256 manifest; every download goes in the change log.
5. Owners: "Download year-end package" gives the CPA one .zip for the "Year" (workbook, PDF, CSVs); "View" shows each sheet.

## console-kyc
audience: sponsor
kind: console
title: AML/KYC
menu: Report, then AML/KYC
anchor: AML/KYC
anchor: Review match
anchor: Re-screen

Identity verification, sanctions and PEP screening and accredited investor checks run automatically through the Integrations page's connections (which also sets how often investors are re-screened). What is flagged or waiting on the team is here; the number beside AML/KYC counts it.

- Four totals: Cleared, Needs review, Re-screening due, and In progress or not started.
- Filter the table with "Needs attention" or "All investors".
- "Review match" beside an investor opens a potential screening match for the team to decide.
- "Re-screen" beside an investor screens again; the one at the top re-screens all due.
- "Download letter" in an investor's details saves the reviewer's accreditation letter (only while connected to the integration server).

## console-aml
audience: sponsor
kind: console
title: AML program
menu: Report, then AML program
anchor: AML program
anchor: Sanctions records are kept for ten years.

The firm's AML program on record, to show a bank, fund administrator, auditor or investor who asks. Eight sections:
- "Policy": "Statement", "Scope", "Adopted on" and "Approved by".
- "Responsible person": "Name", "Title" and "Designated on".
- "Risk assessment": "Investor types, countries and offerings".
- "Procedures in force": the connections running each check and the approval rules, from the Integrations page and changed there.
- "Screening log": every screening and possible-match review from the change log, newest first: date, investor, what happened and who.
- "Escalation": "Who is told of a possible match and what is reported".
- "Training and independent review": "Training" and "Independent reviews" entries.
- "Retention": "Sanctions records are kept for ten years."

"Save" keeps what was typed. Only an admin changes it; a team member sees it read-only. "Export" saves it as one file that opens in any browser and prints; each export goes in the change log.

## console-filings
audience: sponsor
kind: console
title: Filings
menu: Report, then Filings
anchor: First Form D notice
anchor: Silence
anchor: I filed this myself

Each Rule 506(b) or 506(c) offering with its Form D and state notices due, with date and reason; one under another exemption or none (set in the offering's settings) is not listed. The number beside Filings counts what is due or overdue and not silenced. Nothing here is required; the page charges and files nothing.
- "First Form D notice" shows after the first sale, due 15 days after; "Form D annual amendment" once a notice is on record, due a year after the latest. Each state with a sale shows a state notice with its first sale date; several show as one row, "State notices", that opens.
- "Silence" turns a reminder off (greyed with its date, not counted); "Turn back on" restores it; "Silence all" and "Turn all back on" do all the offering's.
- "I filed this myself" records a Form D the firm filed (date and, if known, accession number); "Filed" beside a state records its notice; "Record all as filed" records all with one date.
Under each offering:
- "Options": "First sale" confirms another first sale date, "Offering ended" records the end date, "Recorded as filed" lists what the firm recorded, each with "Remove"; "Not filing for this offering" stops its reminders until "Turn reminders back on".
- "Form D" opens the notice by item, pre-filled (total offering amount, minimum investment, amount sold, number of investors and of non-accredited investors, date of first sale), each marked "From the offering" or "From the subscriptions"; a value you change is kept. "Review" shows the whole notice and, under "To fix before it can be signed off", what EDGAR would refuse, each with "Go to it". An admin signs off with name and title under the SEC's Terms of Submission; "Sign off" records an order ($100 for a Form D, $50 for an amendment); "Sending it to be filed needs the portal connected to its server." "Make changes" starts a new draft from a signed notice; once filed, "Start an amendment" begins one from it, or from the file or text of a notice filed elsewhere.
- "EDGAR access" tracks an issuer with no EDGAR account through seven steps: each person's sign-in, Form ID on the SEC dashboard, the notarized printout, the upload, the CIK, delegation to the filing agent and its acceptance. "Done" dates a step, "Undo" takes it back. "Open the answer sheet" lays out the Form ID answers, each with "Copy", to enter on the SEC dashboard yourself: the portal files no Form ID and never asks for a password, tax number or Social Security number. "The issuer already has a CIK" records the CIK and EDGAR's name, skipping the application; both fill the Form D. "Ready to file" shows once the delegation is accepted.
- "State filings" ticks each state where its investors live, with its first sale date; untick one or "Add a state". Investors with no state on file are counted in one line. A U.S. territory other than Puerto Rico gets a reminder but cannot be ordered. State notices are filed from the filed Form D (with none on record, enter its date and accession number). Every state fee and the filing system fee shows "To be confirmed" until confirmed. An admin's "Order state filings" records one order: $100 for any number of states, plus confirmed state fees. "Record result" enters a state's filing date, filing ID, fee paid and renewal date; "Order renewal" records a $50 renewal.
- An order shows its lines, amount due and status; an admin cancels it with "Cancel order".

## console-brand
audience: sponsor
kind: console
title: Portal and brand
menu: Settings, then Portal and brand
anchor: How your portal looks to investors, and what onboarding asks of them.
anchor: Support and disclosures

Admin only. "Portal and brand" is your "Brand Studio": how every investor-facing page looks, and what onboarding asks. Changes stay a draft investors never see; the top bar counts the "changes not yet published". "Preview as an investor" picks whose portal the previews show; "Discard changes" drops the draft; "Publish changes" makes it live (blocks needing attention stop it). Four sections, "Brand assets", "Theme", "Pages", "Preview"; panels end with "Shows on" (where it appears) and "See it across the portal".
- "Brand assets": "Identity" ("Firm name", "Short name", "Logo tagline", "Legal entity", "Portal name", "Custom domain"). "Logo": "Upload image" (PNG, SVG, JPG or WebP under 400 KB), "Mark only", "Logo for dark backgrounds", "Browser tab icon", "Monogram letters", "Place the logo on a white tile", or a mark ("No logo file yet? Use a mark"). "Color": "Primary", "Accent", "Suggest colors from my logo"; the "Accessibility check" gives each contrast; "Investor portal preview" shows the result. "Pictures": "Upload image" adds photos (JPG, PNG, WebP or HEIC, up to 20 MB; resized, camera and location details removed), placed from "Pages". "Investment photos": "Upload photo" per investment, shown on the investor home page.
- "Theme": "Layout", one of "Private Office", "Cinematic", "Bento", "Quarterly", "Split Screen", "Monolith", "Atrium", "Gallery", "Night Desk", "Timeline". What the layout decides shows its name and "sets this.": always the header's shape ("Header"); "Header color" shows only with a header band. "Type and layout": "Typeface" ("The layout's own type" or a pair), "Appearance". "Header and navigation": "Navigation on phones". "Footer and links": "Footer layout", up to four "Footer links" ("Label", "Address", "Add link"). "Buttons, corners and density": "Buttons", "Corners", "Density".
- "Pages": the page list ("Arrange this page" opens the page creator for "Investor home page", "Offering pages", "Sign-in and invitations"). "Every investor page": each menu item's "Label", "Shown", "Move up", "Move down". "Custom pages": "Page name", "Add a page". "Sign-in and invitations": "Sign-in picture" ("Choose from your pictures"). "Investor home page": "About your firm", up to three headline figures. "Investor onboarding": "Ask for accreditation", "Require consent to electronic delivery", "Direct deposit" ("Required" or "Optional (check allowed)"). "E-sign signer view": which "Theme" or "Brand assets" setting sets each part. "Emails": "Email header picture", "Email accent". "Support and disclosures": the support "Team name", "Email", "Phone" and "Hours" investors see, "Sign-in heading", "Sign-in text", "Footer disclosure", and the "Postal address" in your emails' footer.
- "Preview": "See it across the portal", every investor page and email in the unpublished theme; "Open" shows one.
- "Configuration": "Copy JSON" copies the configuration for backup.

## console-page
audience: sponsor
kind: console
title: Page creator
menu: Portal and brand, Pages, then Arrange this page
anchor: Add a block
anchor: Required on this page

Admin only. Builds an investor page from blocks. "Brand Studio" goes back; "Page" picks the page ("Add a page" adds one); "Desktop" and "Phone" set the canvas width.
- "Add a block": drag a block onto the page, or choose it to add it after the selected one. Groups: "Pictures" ("Hero", "Picture gallery", "Single picture with caption", "Picture and text", "Property map picture", "Logo strip"), "Text" ("Text section", "Quote from the sponsor", "Key facts strip"), "People" ("Team grid with photos"), "Layout" ("Divider", "Spacer"), "Actions" ("Call to action"). Up to 30 blocks a page.
- "Required on this page": the page's own areas (on Home, "Account and notices" to "Recent documents"); they move and restyle but cannot be removed or changed.
- A selected block's toolbar: "Move up", "Move down", "Duplicate", "Delete block" (no Duplicate or Delete on a required area); or drag its handle. Keyboard: Tab to a block, Enter selects it; Space lifts it, the Arrow keys move it, Space drops it, Escape cancels and leaves it in place.
- "Undo" and "Redo" (Ctrl+Z, Shift+Ctrl+Z) keep 50 steps; Undo brings back a deleted block.
- Block settings: "Layout" (its variants); pictures ("Choose from your pictures", "Focal point and description"); text; "Background" ("None", "Color", "Picture", "Tint"); "Spacing"; "Width"; "Alignment"; "Show on" ("Phones", "Desktops"); "Text on this background", the contrast (4.5:1 needed).
- Changes save as a draft by themselves; "Save draft" saves now. "Preview as an investor" shows the page as an investor sees it ("Back to the page creator" returns). "Publish" publishes the whole draft, as "Publish changes" does. "Revert to published" drops this page's draft after asking.
- On a phone: a bottom bar with "Add block", "Preview", "Publish"; a chosen block's settings open as a sheet from the bottom, "Move up", "Move down", "Duplicate" and "Delete block" on top.

## console-emails
audience: sponsor
kind: console
title: Emails
menu: Settings, then Emails
anchor: Every email your portal sends, in your brand. Open a preview to see it as your investors and your team receive it.
anchor: To your team

Every email the portal and your integration server send, branded, under "To investors" and "To your team". Each line shows the subject; "Phone", "Desktop" and "Text" preview it as sent, with sample investor details.
- "Password reset" and "Team invitation" say "Sent once sign-in accounts are connected."
- "Before you send" shows what is missing, such as your postal address, needed before invitations to a new offering (to be confirmed with counsel); add it as "Postal address" on Portal and brand.
- A logo not in PNG, JPEG or GIF appears as your firm's name in emails; the page says so.
- "Sent" lists the latest 200 emails: when, to whom and what happened ("Simulated in this demo", "Sent from your email app", "Sent", "Delivered" or "Came back"); "Investor" shows one investor's, also on their "Account" record.

## console-integrations
audience: sponsor
kind: console
title: Integrations
menu: Settings, then Integrations
anchor: Add a connection
anchor: Approval rules
anchor: Check connection

Admin only. Which verification services check investors during onboarding, and the approval rules. "Save" at the top after a change.
- "What runs for each check": the connections on for "Identity verification", "Sanctions and PEP screening" and "Accredited investor verification".
- "Connections": "Add a connection" adds a verification service. Two built in can be turned off, not removed: "Sandbox" (simulated results for trying the flow; turn it off before inviting real investors) and "Upload for your team to review" (investors upload an ID or verification letter; the team records the result on the AML/KYC page).
- "Approval rules": "Approve investors automatically when every check passes", "Require verified accreditation", "Accreditation valid for (days)", "Re-screen investors every (days)" and "Hold politically exposed persons for enhanced due diligence".
- "Integration server": enter the "Server address" and any "Access token", then "Check connection". Once connected, the server emails invitations and investors can onboard on any device.
- "Email sending": enter the "From address", "Set up", add the records shown, then "Check"; until "Ready", emails wait. "Live sending: To be confirmed": real delivery is not yet confirmed.
- "Verification package": once connected, the prices of the checks a sponsor can add to invitations, the card charged ("Add card", "Replace card" or "Remove"), any credit and each charge.

## console-ach
audience: sponsor
kind: console
title: ACH origination
menu: Settings, then ACH origination
anchor: Bank details used to build NACHA files for distributions.
anchor: Paying entity by offering
anchor: Pre-notes

The bank details for distribution NACHA files, from the bank's ACH origination agreement. Once complete: "Ready to generate files".
- "Originating bank (ODFI)": "Bank name" and "Routing number".
- "File header": "Immediate destination routing" (usually the ODFI routing number), "Immediate destination name", "Immediate origin" (assigned by the bank) and "Immediate origin name".
- "Batch defaults": "Company name" (shown on investors' bank statements), "Company ID" and "Entry description".
- "SEC codes": PPD for individuals, joint accounts and trusts; CCD for entities and IRA custodians. Files get one batch per code.
- "Balanced files": adds an offsetting debit to each batch; some banks require it, most do not.
- "Paying entity by offering": the company name and ID each offering pays under, set by "ACH originator for this offering" on its page.
- "Pre-notes": a $0 file checking new accounts, paid from the third banking day after unless returned.

## console-team
audience: sponsor
kind: console
title: Team
menu: Settings, then Team
anchor: Who can sign in to your console, and what each person can do.
anchor: Invite someone

Admin only. Who can sign in to the console, with role and status.

To add a person, under "Invite someone":
1. Enter "First name", "Last name" and "Email".
2. Choose the "Role".
3. "Send invitation": they get an email to set a password and turn on two-step sign-in.

Roles: "Owner" has everything, billing included; "Admin" everything but billing; "Staff" runs day-to-day work (an Admin or the Owner releases payments); "Read-only" sees everything, changes nothing; "Accountant" sees reports, the audit file and tax documents until the date set.

## console-security
audience: sponsor
kind: console
title: Sign-in and security
anchor: Sign-in and security

Your "Password", "Two-step sign-in" (recovery codes) and "Where you are signed in". Lost phone: a recovery code, or an Admin or the Owner uses "Reset two-step" on Team. Owner only: "Your portal".

## diy-start
audience: sponsor
kind: page
title: Create your portal
anchor: Create your portal
anchor: Create my portal

A firm's sign-up page.
1. Enter "Firm name", "First name", "Last name", "Work email" and a "Password" of at least 10 characters.
2. Answer "What do you raise?".
3. Choose a "Brand color" and, if wanted, upload a logo (PNG, JPG or SVG); both can change later.
4. "Create my portal". No card is needed to start.

"Explore a sample portal" opens a sample firm's portal. Investors only ever see the firm's own brand.

## overview
audience: investor
kind: portal
title: Home
menu: Home
anchor: Capital calls due
anchor: Recent documents

The first page after signing in. The menu: Home, Investments, Distributions, Documents, Updates, Messages, Account, "Sign out"; the firm's contact details are at the foot of every page. Home shows the account's name and number, then:
- "Capital calls due": calls awaiting payment, if any.
- "Portfolio": amounts contributed, committed and distributed, and current value (unaudited).
- "Investments": each one's amount invested, distributions, value and time to exit; "All investments" opens Investments.
- "Latest updates" and "Recent documents", with "All updates" and "All documents".
- "Your requests": requests made and their status, if any.

A notice at the top, such as new documents, has "View documents" and "Dismiss".

## investments
audience: investor
kind: portal
title: Investments
menu: Investments
anchor: Current investments
anchor: Completed investments

Every investment in the account; three totals at the top: invested, distributions received to date and this year.
- "Current investments": each one's amount invested, distributions received, date invested and time to redemption or exit; its name opens it.
- "Completed investments": investments that have ended.
- "Your requests": requests in progress and their status.
- "Recent distributions": the last and next distribution of each investment, with "All distributions".

## investment
audience: investor
kind: portal
title: Investment
menu: Investments, then the investment's name
anchor: Your capital account
anchor: Liquidity
anchor: Distributions from this investment

One investment: amount invested, distributions received, how often it pays and the projected exit. Below:
- "Your capital account": the value at the latest valuation, unaudited; the quarterly capital account statement is in Documents.
- "Capital calls": each call's notice date, due date, amount and status.
- "Key terms" and "Latest update" from the firm.
- "Liquidity", on funds that offer it: choose "Request a redemption" or "Add to this investment", enter the amount, type your full name to sign, then "Sign and submit request". The firm then reviews it; its status is under "Your requests".
- "Distributions from this investment" and "Documents" for this investment.

## distributions
audience: investor
kind: portal
title: Distributions
menu: Distributions
anchor: Received by year
anchor: Payment history

Every payment received. The line under the heading says how they are paid, such as by ACH to the bank account on file (last four digits). Totals: total received, received this year and scheduled. "Received by year" is a chart. Under "Payment history", filter with "Year" and "Investment"; each row: payment date, investment, type, amount and status.

The bank account is changed on Account with "Update bank account".

A payment with tax withheld also shows "Tax withheld" and "Amount paid" (what reached you). Total received counts payments before tax withheld; the tax withheld is on the line under it.

## documents
audience: investor
kind: portal
title: Documents
menu: Documents
anchor: Reports, tax documents, statements and agreements for your account
anchor: Offering documents

Reports, tax documents, statements and agreements for the account, including what the firm publishes.

To open or download one: narrow the list with "Investment" and "Type" if needed, then "View" beside it: it opens in a window, where "Download" saves it.

"Waiting for your signature" lists documents the firm sent to sign; a name opens one to sign. "Signed documents" lists what is signed.

"Electronic delivery of tax documents" is optional: without it, tax documents come on paper; all else is the same. To receive them here, choose "Review and consent", read the terms, then "I consent"; any tax document waiting then appears in the list. An opened tax document shows the date it leaves the portal. To stop, "Withdraw consent": the date is shown; "Consent again" restarts it.

The firm adds a second signer, such as a joint owner, as the account's co-investor: ask the firm's team. The co-investor has their own sign-in and signs only their own places, under "Waiting for your signature".

## updates
audience: investor
kind: portal
title: Updates
menu: Updates
anchor: News, notices and reports from
anchor: View investment

News, notices and reports from the firm, newest first. A notice about documents has "View documents"; an investment update has "View investment", opening its page.

## messages
audience: investor
kind: portal
title: Messages
menu: Messages
anchor: Email me when a message arrives

Write to the firm about an offering or in general, and add PDF or image files with "Attach files". An email says a message is waiting, without its text; untick "Email me when a message arrives" to stop it.

## room
audience: investor
kind: page
title: Documents
anchor: Agree and open the documents

Agree to the NDA with "Agree and open the documents" to see the offering's documents; the firm sees which are opened. An indication of interest is not a commitment: change or withdraw it at any time. "Ask a question" writes to the firm.

## account
audience: investor
kind: portal
title: Account
menu: Account
anchor: Tax and accreditation
anchor: Update bank account
anchor: Sign-in and delivery

- "Investor": account title, type, primary contact, email, phone and mailing address; to change them, contact the firm's team named there.
- "Distribution payments": the payment method and the bank account on file; to change it, choose "Update bank account", enter the new one, then "Save bank account". A payment your bank returns is sent again once you give new details.
- "Tax and accreditation": the tax form, the last digits of the taxpayer ID and the accreditation on file. If a verification expired, "Verify again" starts a new one.
- "Sign-in and delivery": electronic delivery, "Two-step sign-in", "Password" and the activation date. "Turn on" shows a key to type into your authenticator app; enter its 6-digit code and save the recovery codes. "Change password" asks for the current password and the new one twice.
- "Email": switches for "New documents", "Quarterly reports" and "Invitations to new offerings". Where the last is not listed, use the link at the foot of any such email. Notices you must receive, such as capital calls and tax documents, are always emailed.
- "Appearance": "Light", "Dark" or "Match this device", saved in this browser.

## security
audience: investor
kind: portal
title: Security
anchor: protects your account
anchor: How long records are kept

From "Security" at the foot of the page: what the firm does and who to contact.

## preferences
audience: investor
kind: portal
title: Settings
anchor: Preferences for this device
anchor: Appearance

Preferences for this device. "Appearance": "Light", "Dark" or "Match this device" (follows the device's setting), saved in this browser only.

## subscribe
audience: investor
kind: portal
title: Subscribe
anchor: Continue your subscription
anchor: Subscription documents signed

Subscribing to an offering: the offering and one button. "Continue your subscription" goes to the offering's documents and the subscription agreement; "Continue account setup" shows instead while setup is unfinished, since the subscription is its last step. After signing, the page says "Subscription documents signed". No money is due at signing: the firm reviews the subscription, and a notice with the amount and wire instructions follows when it is due.

## sign
audience: investor
kind: portal
title: Sign a document
anchor: Decline to sign
anchor: Finish

A document the firm sent to sign.
1. Open it from the notice on Home, or from "Waiting for your signature" on the Documents page.
2. "Start": it goes to each field that needs you, a signature, initials, a date or a blank.
3. "Finish" when the fields are done.

"Decline to sign" tells the firm you will not sign. The signed copy is under "Signed documents" on the Documents page.

## sign-in
audience: investor
kind: portal
title: Sign in
anchor: Need help signing in?
anchor: Forgot your password?

Enter "Email" and "Password", then "Sign in". With two-step sign-in on, enter the 6-digit code from your authenticator app or choose "Use a recovery code". For a forgotten password, choose "Forgot your password?", enter your email, then "Send link"; the emailed link lets you choose a new password. If that does not help, contact the firm's team, listed under "Need help signing in?". "First time here? Activate your account" shows for an account not yet active and starts the account setup.

## join
audience: investor
kind: page
title: Investor sign-up
anchor: Investor sign-up
anchor: Create my account

Opened by an offering's sign-up link; it shows the offering and its key terms.
1. Enter "First name", "Last name" and "Email".
2. Choose "Investing as": an individual, a joint account, a trust, a company or an IRA.
3. Tick the box to agree to receive account notices and documents electronically.
4. "Create my account".

The account setup then opens, from the login to the subscription documents.

## invite
audience: investor
kind: page
title: Account setup
anchor: Your progress is saved. You can come back with your invitation link at any time.
anchor: This invitation has expired
anchor: This invitation was cancelled

The account setup opens from the invitation email's link, one step at a time; the top lists the steps and which is open (such as Step 3 of 10). The steps depend on the invitation: an investor already on file is asked only for what is new, and a tax form request holds only the tax step. "Back" returns a step. Progress is saved; the invitation link reopens the setup where it stopped.

When the link does not open the setup, the page says why:
- "This invitation link does not work here" or "We could not find this invitation": reopen the link from the invitation email, or contact the firm.
- "This invitation link no longer works", "This invitation was cancelled" or "This invitation has expired": ask the firm for a new link.
- "We could not open your invitation": check the connection and try again.

## invite/welcome
audience: investor
kind: step
title: Welcome
anchor: Consent to electronic records and signatures
anchor: Get started

The first step names the firm that sent the invitation and the offering, then shows "Consent to electronic records and signatures": what signing electronically means, how to ask for paper copies and how to withdraw consent. Tick the box agreeing to electronic records and signatures and, if shown, the box about receiving statements and notices electronically, then "Get started".

## invite/login
audience: investor
kind: step
title: Create your login
anchor: Confirm password
anchor: At least 15 characters

Check "First name", "Last name" and "Email", enter a "Password" of at least 15 characters, enter it again under "Confirm password", then "Continue". This creates your sign-in; when the firm requires two-step sign-in, it is set up next.

## invite/profile
audience: investor
kind: step
title: Investor information
anchor: Investing as
anchor: Country of mailing address

1. Choose "Investing as": an individual, a joint account, a trust, a company or an IRA. The fields below change with the choice.
2. Enter the legal name as on the government ID, the "Country of mailing address", the address and "Phone". A joint account asks for "Your first name", "Your last name", "Second owner’s first name", "Second owner’s last name" and "How you hold the account".
3. For a person, enter the "Date of birth" and "Citizenship". A trust, company or IRA is asked for its own details instead.
4. Enter the taxpayer number the page asks for: "Social Security number", "Employer ID number (EIN)" for a company or IRA, or "Taxpayer ID (SSN or EIN of the trust)". Type the nine digits, with or without dashes or spaces: only digits count, up to 11 characters. Fewer digits show "Enter all nine digits." Where the field says "Only if you have one.", leave it empty or give all nine digits. A number on file shows its last four digits; leave the field empty to keep it.
5. Answer the question about senior political figures, then "Continue".

## invite/identity
audience: investor
kind: step
title: Identity verification
anchor: Identity verification

Choose "Verify my identity" and follow the check: a photo of a government-issued ID and a quick selfie, about two minutes. "Identity check" shows the result. Then choose "Continue".

## invite/accreditation
audience: investor
kind: step
title: Accreditation
anchor: Accredited investor verification

This step is named "Accredited investor verification" when the offering needs a verification. Choose "Verify my accreditation" and follow the check; "Accreditation check" shows the result. It can be shown by income, net worth, a letter from a CPA, attorney or adviser, or an existing verification. Tick the box confirming the information is accurate, then "Continue". Whether a person qualifies is for the investor's own adviser or the firm, not this help.

## invite/status
audience: investor
kind: step
title: Investor status
anchor: Investor status
anchor: Benefit plans

It asks whether the investor is an accredited investor, "Yes" or "No", and may ask more depending on the answer. Under "Benefit plans" it asks whether the investor is a benefit plan investor, with three kinds of "Yes" and "No". Answer, then "Continue". Whether a person or an account qualifies is for the investor's own adviser or the firm, not this help.

## invite/tax
audience: investor
kind: step
title: Tax certification
anchor: Change your answers
anchor: Continue to the form

The step names the tax form, filled in from the earlier answers.
1. "Continue to the form": the filled form opens on the page.
2. Check it, sign it on the page, then "Finish".

When the taxpayer number is not yet known, the step asks for it ("Social Security number" or "Employer identification number"): nine digits, with or without dashes or spaces. It may be left empty; fewer than nine digits shows "Enter all nine digits, or leave this empty." On the form for foreign investors, a U.S. taxpayer number is optional and also nine digits, and "Foreign tax identifying number" is the number as the country of residence issued it.

"Change your answers" goes back to correct what the form was filled from. Beside "Already have a completed form?", "Upload it instead" takes one. Beside "Not a U.S. person for tax purposes?", "Use the form for foreign investors" switches to it. Which form or tax status applies is for the firm or the investor's own tax adviser, not this help.

## invite/payment
audience: investor
kind: step
title: Distribution payments
anchor: Routing number
anchor: Confirm account number
anchor: International wire

The bank account distributions are paid to, by direct deposit (ACH) to a U.S. bank account; for one outside the United States, choose "International wire".
1. Enter the account holder's first and last name, exactly as the bank has it.
2. Enter the "Routing number": nine digits, printed at the bottom left of a check.
3. Choose the "Account type", "Checking" or "Savings", and enter the "Account number" twice.
4. Tick the authorization, then "Continue".

## invite/subscribe
audience: investor
kind: step
title: Subscription
anchor: Offering documents
anchor: Continue to the agreement

It shows the offering and its "Offering documents" to read. Enter the commitment; the page shows the minimum, and an amount set by the firm cannot be changed. Tick the boxes confirming you have received and read the offering documents and, where shown, that your investor status remains accurate, then "Continue to the agreement".

## invite/agreement
audience: investor
kind: step
title: Subscription agreement
anchor: Subscription agreement
anchor: Select Start to go to each field that needs you, then Finish.

The subscription agreement opens on the page with the investor's name and commitment filled in.
1. "Start": it goes to each field, a signature, initials, a tick box or a blank.
2. "Finish".

The firm signs the fields marked for it afterwards. "Decline to sign" tells the firm you will not sign.

## invite/done
audience: investor
kind: step
title: Done
anchor: What happens next
anchor: Go to your portal

The last step: the account is active. "What happens next" says the firm reviews the subscription and countersigns the agreement, its status shows under Investments, the signed agreement is in Documents (the fully signed copy added once countersigned), and no money is due now: when capital is called, a portal notice gives the amount, due date and wire instructions. "Go to your portal" opens it.

## onboarding
audience: investor
kind: page
title: Update bank account
anchor: Update bank account
anchor: Save bank account

Changes the bank account distributions are paid to. "Update bank account" on the Account page opens it; its one step is Distribution payments. "Cancel" leaves without a change.

## onboarding/payment
audience: investor
kind: step
title: Distribution payments
anchor: Update your bank account
anchor: Save bank account

The heading is "Update your bank account".
1. Enter the account holder's first and last name, exactly as the bank has it.
2. Enter the "Routing number", choose the "Account type" and enter the "Account number" twice.
3. Tick the authorization, then "Save bank account".

## taxdoc
audience: investor
kind: page
title: Your tax document
anchor: Last four digits of the tax number you gave
anchor: Open document

Opened by the link in a tax document email, on any device. Enter the last four digits of the tax number you gave the firm, then "Open document". If asked, first read how electronic delivery works and tick the box to consent. The pages then show; "Save" keeps a printable copy. After five wrong tries the link locks: ask the firm for a new one.

## skip
custom-page: a page the sponsor builds from blocks in Portal and brand, Pages; every word on it is the sponsor's own
co: the co-investor's sign-in link; it signs the co-investor in and opens their agreement on its signing page, with no screen of its own beyond two plain messages for a link that does not work
console-new-client: the managed edition's page for adding a client; the self-serve edition does not have it
confirm: the page an email confirmation link opens; it says the address is confirmed, before any console or portal page opens, where Help is not offered
accept: the page a team invitation link opens; the person chooses a password there and goes on to two-step set-up before the console opens, where Help is not offered
reset: the page for a forgotten password and the page its emailed link opens, shown before the console or the portal opens, where Help is not offered
onboarding/login: a step of the typed activation; a self-serve investor activates through the invitation flow, so this route only updates a bank account
onboarding/profile: a step of the typed activation; a self-serve investor activates through the invitation flow, so this route only updates a bank account
onboarding/identity: a step of the typed activation; a self-serve investor activates through the invitation flow, so this route only updates a bank account
onboarding/accreditation: a step of the typed activation; a self-serve investor activates through the invitation flow, so this route only updates a bank account
onboarding/review: a step of the typed activation; a self-serve investor activates through the invitation flow, so this route only updates a bank account
unsubscribe: the page an unsubscribe link in an offering email opens; one button to stop invitations to new offerings and a link back to the portal
signin: the console's sign-in page, shown before the console opens, where Help is not offered
signin-code: the two-step code screen of a sign-in, shown before the console or the portal opens, where Help is not offered
signin-codes: the recovery codes shown once after two-step set-up, before the console or the portal opens, where Help is not offered
signin-setup: the two-step set-up screen, shown before the console or the portal opens, where Help is not offered
two-step: an investor's two-step set-up from Account or the login step, and the recovery codes shown once; its steps are in the account entry
console-closed: the page a closed portal shows instead of the console or the portal: the closed sentence, with Reopen and the download for the Owner and Sign out for everyone, where Help is not offered
