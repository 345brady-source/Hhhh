# Guide pass: help-guide lines held back by plans (to add after the guide trim)

The guide trim is merged (sponsor guide 44,641 of 48,000 bytes on 2026-11-27). Lines below were written by their plans' executors and held back so the guide never overflowed. One small guide-pass task adds them all, rebuilds help-guide.mjs and help-data.js, and reruns HELP CHAT and HELP PREVIEW. Each line names its control exactly as on screen.

## 11-15 (Bank section), after step 4 of `## console-books` (313 bytes)
- `anchor: Accept all suggestions`
- `5. "Add bank account": a name and the last four digits of its number.`
- `6. "Statement file": choose the file downloaded from the bank.`
- `7. "Accept all suggestions", then choose an account for each line and "Post".`
- `8. "Mark reconciled" at a statement date once the difference is $0.00.`

## 17-05 (CRM, after "Email sending" in `## console-integrations`) (467 bytes)
Held back: the sponsor guide is 47,995 of 48,000 bytes on 17-05's start tree (47,999 with fix-gate19a's restored Filings lines); with this bullet it measured 48,462 and help-guide.test.mjs refused it. It names no vendor (CRM-14).
- `- "CRM": on a portal opened from your integration server, paste the "Access key" and "Connect", choose the pipeline and the stage for each step, then "Start syncing". Names, email addresses, phone numbers, offerings, amounts and stages are sent; never taxpayer, bank, ID or accreditation details. People with access to your CRM see these fields whatever their role here. Deleting an investor here does not delete them in your CRM. "Live connection: To be confirmed".`

## 17-04 (CRM file and lead picker: `## console-integrations` CRM bullet; `## console-investors` invite steps) (231 bytes)
Held back: 17-05's CRM bullet, which the first line extends, is itself held back above, and the sponsor guide is 47,995 of 48,000 bytes on 17-04's start tree (47,999 with fix-gate19a). Neither line names a vendor (CRM-14).
- Appended to the end of 17-05's CRM bullet (100 bytes): ` "Download CRM file" saves the same fields as a spreadsheet file for any CRM, also without a server.`
- Added to the invite steps of `## console-investors` (17-06's control) (131 bytes): ` With a CRM connected on a portal opened from your integration server, "Choose from your CRM" fills the name and email from a lead.`

## From other plans' SUMMARYs (copy the exact lines from each "Guide lines for the guide pass" section when it merges)
- 08-09 (211 bytes): `## console-investors`: `"Ask to re-verify", then "Send request", asks the investor to verify again.`; `## invite/accreditation`: `A re-verification link holds this step and the done screen only.`; `## investments`: `"Verify your accreditation" opens the firm's re-verification request.`
- 12-08 (178 bytes), at the end of the report builder entry: `In a report, choose who it is for, then "Generate". Type your name and "Deliver": each investor finds it in Documents. "Tell investors" fills in a notice on Notices; you send it.`
- 16-05 (four lines): 16-05-SUMMARY.md
- 16-06: 16-06-SUMMARY.md ("Guide lines for the guide pass")
- Co-investor "Signed <date>" state on the Investors row (guide lines 121, 123 never mention it): write one line from the coMerge fix (AUTOPILOT 2026-11-27).

## small-fixes-a (merged becfd21)
- Documents: "Remove" hides a document from investors' portals; it stays in the list marked "Hidden from investors", with its file.
- Offering structure: "Capital call notice (days)" takes a whole number of days, 1 or more.

## 08-20 (merged)
- `## investments`: "With no request open, the subscribe page says the firm will send a link." (73 bytes)

## 15-05 (merged e703292)
- Proposed guide lines: see .planning/phases/15-security/15-05-SUMMARY.md (no guide bytes written).

## 15-04 (merged)
- Four proposed guide lines in .planning/phases/15-security/15-04-SUMMARY.md, for when the screens exist.

## report-fixes (merged)
- console-reports: If every file of a report is withdrawn, "Tell investors" says so and fills in nothing. (87 bytes)

## portal-report-hash (merged)
- portal-documents: a report opens or downloads only when it is exactly the file on record; otherwise the portal says the original is not kept. (143 bytes)

## 15-06 (merged)
- Proposed guide lines: see .planning/phases/15-security/15-06-SUMMARY.md.

## 13-05 (merged)
- Four proposed guide lines in .planning/phases/13-email-overhaul/13-05-SUMMARY.md.

## fix-gate19a (room for the three "under an offering" lines WALK3 FIXES quotes)
Restoring the three console-filings lines as they were before 19-23 (20931dc2^) added 207 bytes; the sponsor guide was 47,995 of 48,000. Moved out of `## console` (its facts kept: every entry's own `menu:` line gives its place, and each admin-only entry starts "Admin only."); the replacement sentence there is "A team member does not see what is marked admin only and asks an admin." Add back when the guide has room:
- `The menu: Overview and Notifications at the top, then four groups, Raise, Operate, Report and Settings (each page's place is given with it). Portal and brand, Integrations, Team and the Offering intake panel are admin only; a team member does not see them and asks an admin.`
