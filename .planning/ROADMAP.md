# Roadmap: Investor Portal E-signature Rebuild

## Overview

The portal's e-signature works but is not market ready. This roadmap rebuilds it in five phases, each fixing one thing the owner named: first the automatic placement of fields on subscription agreements, then the manual field editor, then the signatures themselves, then the investor and sponsor signing steps inside onboarding, and finally the legal-grade signed record. Signing stays a step of onboarding throughout; nobody is ever sent to a separate tool.

## Phases

**Phase Numbering:**
- Integer phases (1, 2, 3): Planned milestone work
- Decimal phases (2.1, 2.2): Urgent insertions (marked with INSERTED)

Decimal phases appear between their surrounding integers in numeric order.

- [ ] **Phase 1: Accurate Field Placement** - The portal finds what the client signs, fills in and initials on a subscription agreement, places the right field on the right line, and flags uncertain ones for the sponsor to confirm
- [ ] **Phase 01.1: Placement reads what the agreement has: fields only on its own blanks, boxes and signature lines**
- [ ] **Phase 01.2: Agreements that are pictures: the reader reads the owner's form**
- [ ] **Phase 01.3: The owner's text agreements are read 100 percent**
- [ ] **Phase 01.4: Every subscription agreement: the reader is trained and measured on a large set of real EDGAR subscription agreements**
- [ ] **Phase 2: Field Editor** - A smooth, polished editor where fields drag cleanly within and across pages
- [ ] **Phase 3: Signatures** - Cursive and other signature styles, a natural drawn signature, upload, adopt once
- [ ] **Phase 4: Signing Inside Onboarding** - A polished, guided signing step for investors and countersigning for sponsors, with no separate tool
- [ ] **Phase 5: Signed Record** - Final signed PDF with certificate page, audit trail and tamper evidence
- [ ] **Phase 6: Onboarding forms: W-9 and W-8 collected in the investor onboarding, plus investor-status questions (506(b) non-accredited count of 35, Reg A Tier 2 10 percent investment limit, ERISA 25 percent benefit-plan test)**
- [ ] **Phase 7: Help chatbot**
- [ ] **Phase 8: Verification package and ongoing compliance**
- [ ] **Phase 9: Filings tab: Form D and blue sky**
- [ ] **Phase 10: Investor tax documents and withholding**
- [ ] **Phase 11: Fund accounting and the CPA year-end package**

## Phase Details

### Phase 1: Accurate Field Placement
**Goal**: The portal reads a subscription agreement, works out what the client signs, what the client fills in and what needs initials, places each field correctly, and never passes off a guess as certain
**Depends on**: Nothing (first phase)
**Requirements**: PLACE-01, PLACE-02, PLACE-03, PLACE-04, PLACE-05, PLACE-06, PLACE-07
**Success Criteria** (what must be TRUE):
  1. On a set of real-style subscription agreements, signature, date and name fields sit on their printed lines
  2. Investor fields and sponsor countersignature fields are assigned to the right signer
  3. Signature lines become signature fields, initial lines become initials fields, and blanks to complete become fillable fields, all without the sponsor adding them
  4. Fill-in fields the portal already has answers for from onboarding arrive filled in
  5. Fields the portal is unsure about are flagged, and the agreement cannot be used until the sponsor confirms or moves them
**Plans**: 3 plans

Plans:
- [ ] 01-01-PLAN.md — Read the agreement from its printed lines: signature-block fields on their lines, for the right signer, each with a confidence level
- [ ] 01-02-PLAN.md — Initials, fill-in blanks and tick boxes become fields; unsure fields are marked and must be confirmed or moved before the agreement can be used
- [ ] 01-03-PLAN.md — Fill in from onboarding what the portal already knows; each investor gets the block for their kind of account; closing accuracy measurement

### Phase 01.1: Placement reads what the agreement has: fields only on its own blanks, boxes and signature lines (INSERTED)

**Built outside GSD planning (2026-11-13):** after the owner made GSD optional, this phase was built directly from its research, criteria and design contract (reader, field look, read again, co-investor), proven by an independent proof run and reviewer. No PLAN or SUMMARY files exist for it and GSD's verifier has not run on it.

**Goal:** The portal reads an uploaded subscription agreement and places a field only where the agreement itself has a place for one (a printed blank, a printed tick box, a printed signature line, or a form field the PDF already carries); every such place gets its field, of the right kind and for the right person; it recognises whether the agreement has an investor signature block and a countersignature block (both, one or neither) and sets up signing to match; it never invents a position, says what it read, and says so when it could not read
**Requirements**: PLACE-08, PLACE-09, PLACE-10, PLACE-11, PLACE-12, PLACE-13, PLACE-14, LOOK-03
**Depends on:** Phase 1
**Success Criteria** (what must be TRUE):
  1. On agreements made by several layout engines, on public real agreements and on the owner's held-out example, every printed tick box, blank and signature line has its field on it, and no automatic field is anywhere else, over printed words, inside the sponsor's bracketed text or overlapping another field, at any confidence
  2. Each field carries the agreement's own complete label and the right kind, belongs to the right person (the investor, the right kind of investor, or the firm), and arrives filled in where onboarding already holds the answer
  3. The portal recognises an investor signature block and a countersignature block separately (both, one or neither), tells the sponsor in a plain summary, sets up signers to match, and does not let an agreement with no investor signature field be used
  4. When a PDF or some of its pages cannot be read the sponsor is told exactly that, nothing is placed by guesswork, and the sponsor can have the PDF read again without losing fields they placed, moved or changed
  5. All of it works the same inside the published preview's sandbox, with storage and without, with no network request beyond the script loads; a 13-page agreement is read in seconds and a 60-page one shows progress
  6. An individual, an entity and the firm can each complete the agreement end to end, and the finished PDF shows every value on its own line, never a "?" and never a repeated currency sign
  7. Every field box shown on the agreement (sponsor's editor, investor's signing step, firm's countersigning) has rounded corners, an even edge and clear states, and no tag or mark covers the agreement's words, at desktop and phone widths, in light and dark, for each sample firm
  8. The earlier checks of phases 1 to 5 pass without having been loosened, and the owner has checked their own document in the republished preview
**Plans:** 0 plans
**UI hint**: yes

Plans:
- [ ] TBD (run /gsd-plan-phase 01.1 to break down)

### Phase 01.2: Agreements that are pictures: the reader reads the owner's form (INSERTED)

**Goal:** A sponsor can have a subscription agreement whose pages are pictures read by the portal: when the sponsor asks with one click, the portal finds every printed box and line a person completes on each picture, puts one field on each and none anywhere else, gives each field the right kind and the right person from the words printed with it, marks every such field for checking, and says truthfully what it read and what it could not; the owner's own 8-page form is read in full, and the owner has checked it in the preview
**Requirements**: READ-01, READ-02, READ-03, READ-04, READ-05
**Depends on:** Phase 01.1
**Success Criteria** (what must be TRUE):
  1. On the owner's form, through the real upload dialog and the offer, the independent scorer reports 241 of 241 printed places found, 0 stray fields, 0 overlaps, 0 kind differences and 0 owner differences, with the reading time; a field comes only from a box or line found on the picture, never from a recognised word
  2. Each field is the kind its place prints (tick box, initials, signature, date beside a signature, typed blank) and is named from the caption printed with its box as far as the print can be read; a box whose caption cannot be read still has its field, named by its shape and marked
  3. Each field is for the right person: the investor's are the investor's, a second investor's are signed by the co-investor, and a third party's are nobody's required field (optional, marked, named for that party, shown as for someone else, and handed to no signer); the read summary says whose signature lines were found and on which pages, and a third party's signature is never counted as the investor's
  4. Nothing is placed on a page with no text until the sponsor presses "Read these pages from their picture"; every field placed that way is marked for checking and is confirmed before the agreement is used, a page the sponsor has checked with one action and the few fields the portal could not name or whose owner it is unsure of one by one; pages read from their picture are named as such; when the words cannot be read the boxes still get their fields and the summary says exactly that
  5. The other picture documents hold: the scanned and the outlined copy of the example each give the 47 expected fields, the prose copies give none, and the scanned public binder and the completed booklet get no unclean field
  6. Normal PDFs are untouched: the owner's first agreement stays at exactly 47 fields with none marked and no recognition file loaded, prose stays at zero, and the proof run and the nine earlier check files pass
  7. A page is read from its picture in under 6 seconds with progress shown, and at the time limit the sponsor is told truthfully which pages' words were not read
  8. It works inside the hosted preview: the text reader starts from the portal's own files with no request under the preview's rules, every file is of a type the host serves, and where the host refuses the reader the boxes are still found and their fields named by shape
  9. One whole-page picture of each page of the owner's form from the portal's own editor has been looked at and shown to the owner, and the owner has checked their own form in the republished preview
**Plans:** 7 plans

Plans:
- [ ] 01.2-01-PLAN.md — The finder: boxes and lines from the picture's pixels alone, wired through the real upload dialog and proven alone at three ink levels on three documents
- [ ] 01.2-02-PLAN.md — The text reader starts with no request from the portal's own files, proven in the preview's frame, with a probe page for the real host
- [ ] 01.2-03-PLAN.md — Reading the caption bands: only the words round each found box and line, in seconds a page; one stated page shape for placement
- [ ] 01.2-04-PLAN.md — Kind, owner and summary: one field a place, the right kind and person, a third party's places through the owner Phase 01.3's plan 01.3-03 builds (which must be merged first), a truthful summary
- [ ] 01.2-05-PLAN.md — The other picture documents: the scanned and outlined copies, prose, the two public scans through the offer, and whole-page pictures
- [ ] 01.2-06-PLAN.md — What the sponsor does: seconds a page, progress, a truthful time limit, and one action that confirms a page they have checked
- [ ] 01.2-07-PLAN.md — Proof and the owner's check: everything in one run, inside the frame as well, the files to publish, then the owner

### Phase 01.3: The owner's text agreements are read 100 percent (INSERTED)

**Goal:** The three text agreements the owner supplied (document A, the 21-page subscription document; document B, the 32-page partnership agreement; document C, the subscription agreement with questionnaire supplied as a word-processing file and read as its PDF) are each read exactly: every printed place has its field, of the right kind, for the right person, under the document's own label, and nothing else has one; a place meant for somebody else is shown as theirs and asked of nobody; the read summary says truthfully who signs and who does not; a file that is not a PDF offered as an agreement is answered in plain words; and every document the reader already read correctly still is
**Requirements**: SET-01, SET-02, SET-03, SET-04
**Depends on:** Phase 01.1
**Success Criteria** (what must be TRUE):
  1. Through the real upload dialog, documents A, B and C each score 100% against an answer sheet made independently by looking at every page: every place found, no field anywhere else, no overlap, no field over printed words, kinds, owners, required and review marks right
  2. A place for somebody else (a custodian, an adviser, the writer of a letter and the like) is shown as theirs: optional, never filled in from the investor's onboarding, never counted as the investor's or the firm's signature line, asked of nobody at signing, and unmarked where the reader is sure
  3. The read summary counts printed places and says truthfully who signs: no place for the investor or the firm to sign (document A), only the firm signs (document B), an acceptance block in doubt (document C); a place left without a field is always said
  4. A document only the firm signs can be signed by the firm, is never offered to investors as the agreement they sign, and the sponsor is never told to add an investor signature field to it
  5. A word-processing file offered as an agreement is refused in plain, lasting words that name no product and say to save it as a PDF and upload that; nothing is stored
  6. An individual, an entity (where the document provides for one) and the firm complete each document end to end, and the finished PDF shows every value on its own place
  7. The owner's first agreement stays at exactly 47 fields with none marked and with every label unchanged, the seven public documents keep their pinned field counts (38, 0, 0, 64, 58, 0, 147) with zero unclean, the proof run and the nine check files stay green, and every rule is a convention class proved on a made-up page
  8. After the verifier passes and the preview is republished, the owner has checked the three documents in it
**Plans:** 9 plans

Plans:
- [ ] 01.3-01-PLAN.md — Pin what already works, tighten and hash the three scorers, and add the class-page runner with the pages for the owner "somebody else" and for documents A and B (no reader change)
- [ ] 01.3-02-PLAN.md — The made-up pages for document C's conventions, for labels and for a signature page that is not printed, the ordinary-table guard, and the dialog check for a file that is not a PDF (no reader change)
- [ ] 01.3-03-PLAN.md — The owner "somebody else" end to end on one convention: the tracer, and the shared contract Phase 01.2 waits for
- [ ] 01.3-04-PLAN.md — Every class document A needs and the label rule: document A's places all right
- [ ] 01.3-05-PLAN.md — Who completes a place on a form: captions that are not headings, a third party's section, the acceptance block in doubt, the two lists of initials, and the firm's block by its printed name (documents B and C)
- [ ] 01.3-06-PLAN.md — An empty ruled cell is named by the caption over it, with the guard for ordinary tables, and the smaller place-finding classes: document C's places all right
- [ ] 01.3-07-PLAN.md — The read summary counted from printed places, and the plain answer to a file that is not a PDF: documents A and C pass in full
- [ ] 01.3-08-PLAN.md — The way forward for a document only the firm signs: document B passes in full
- [ ] 01.3-09-PLAN.md — End-to-end walks on the three documents, the whole proof in one run, and the owner's check in the republished preview

### Phase 01.4: Every subscription agreement: the reader is trained and measured on a large set of real EDGAR subscription agreements (INSERTED)

**Goal:** A sponsor uploads any subscription agreement, in any format (typed, filed PDF, browser print in portrait or landscape, picture form, tinted form, scan), and it is ready to send with nothing else to do: every place a person completes is found, every field sits on its printed place and nowhere else, with the right kind and person (labels are shown plainly and not judged, D-24); the portal reads it automatically inside its own page with its own rules and small models trained on real EDGAR agreements, white-label, with no document leaving the sponsor's computer; the editor stays for optional changes
**Requirements**: ANY-01, ANY-02, ANY-03, ANY-04, ANY-05, ANY-06
**Depends on:** Phase 1
**Success Criteria** (what must be TRUE):
  1. Held-out A (39 real agreements with exact answer sheets, frozen before any work): 39 of 39 ready to send by the exact scorer: every place found, no stray field, no kind or person difference, no review mark (label differences reported for information only)
  2. Held-out B (63 agreements collected and frozen before work on them, scans, picture prints and broker-dealer forms included, never seen by any builder): at least 95 percent ready to send and at least 99.5 percent of places right first time (found, right kind and person, unmarked; labels not judged), scored once at the end
  3. The whole set of real EDGAR agreements (several hundred): at least 95 percent ready to send; no picture offer, no document with zero fields, unreadable or timed out, no missing signature field; review marks and strays each at most 0.5 percent of fields; at most 60 seconds a document at the 95th percentile with no console error
  4. The sponsor only uploads: no button, confirmation, install or page to check; everything runs in the portal (D-31: the agreement is read through the API from the portal's own server, white-labelled; the in-page reader is the fallback); no vendor or library name is visible anywhere
  5. Nothing that works today regresses: the owner's documents A 29 of 29, B 2 of 2 places, C 138 of 138, the picture form 241 of 241, the first agreement's 47 fields with none marked, the public documents' pins, the nine check files, the class pages and the walks
  6. After the reader is frozen, 100 fresh agreements and 50 more made picture-only (half clean, half with scan effects), drawn at random from EDGAR and new to every set, are read by the frozen reader and scored (the measure on all 150, exact scores on a random 20 and 10), and the results reach the owner failures first
  7. The owner has checked agreements the reader has never seen in the republished preview
**Plans:** 66 plans (4 dropped by D-28: 20, 21, 56, 57; 12 added: 59 to 69 and 71; 70 ran as a quick task)

Plans:
- [ ] 01.4-01-PLAN.md — The measure sees what it was blind to (fallback glyph boxes, letter boxes, dates in parts, shared lines, illustrations), calibrated
- [ ] 01.4-02-PLAN.md — One gate for the phase: exact scoring of every sheeted set with a ratchet, targets in one command; held-out A and B blind to builders by tooling (totals only, read seal, artifact guard)
- [ ] 01.4-03-PLAN.md — Answer-sheet tools and the stratified tranche of 36 train documents (batches of 6), proven on two
- [ ] 01.4-04-PLAN.md — Training environment outside the repository after a human checks every package
- [ ] 01.4-05-PLAN.md — The in-page model runtime, human-checked and vendored as scripts, proven inside the preview frame
- [ ] 01.4-06-PLAN.md — At least 300 more EDGAR agreements; held-out B (63) frozen from metadata; 15 added documents for full sheets, 50 for review
- [ ] 01.4-07-PLAN.md — Picture pages read automatically on upload: no button, nothing to press
- [ ] 01.4-08-PLAN.md — Tracer: a place model trained here runs in the page and turns snapped places into fields, end to end
- [ ] 01.4-09-PLAN.md — Full answer sheets for tranche batch TR01 (6 train documents)
- [ ] 01.4-10-PLAN.md — Full answer sheets for tranche batch TR02 (6 train documents)
- [ ] 01.4-11-PLAN.md — Full answer sheets for tranche batch TR03 (6 train documents)
- [ ] 01.4-12-PLAN.md — Full answer sheets for tranche batch TR04 (6 train documents)
- [ ] 01.4-13-PLAN.md — Full answer sheets for tranche batch TR05 (6 train documents)
- [ ] 01.4-14-PLAN.md — Full answer sheets for tranche batch TR06 (6 train documents)
- [ ] 01.4-15-PLAN.md — Full answer sheets for batch PS01 (5 added picture, scan or broker-dealer train documents)
- [ ] 01.4-16-PLAN.md — Full answer sheets for batch PS02 (5 added picture, scan or broker-dealer train documents)
- [ ] 01.4-17-PLAN.md — Full answer sheets for batch PS03 (5 added picture, scan or broker-dealer train documents)
- [ ] 01.4-18-PLAN.md — Biggest-yield vector classes: fallback-glyph boxes, missed squares, short-rule choices, shared lines, single lines, hyphen blanks
- [ ] 01.4-19-PLAN.md — Dates in parts and letter-box rows end to end (field model, editor, signing, PDF), fill-in cells, signature blocks
- [ ] 01.4-22-PLAN.md — Fast path: automatic labels for every typed train document, quality measured against hand sheets, a small review sample, trust by a fixed rule
- [ ] 01.4-23-PLAN.md — The meaning layer's blocks, features and evaluator in the page; features dumped for train documents
- [ ] 01.4-24-PLAN.md — Adjudicate bootstrap batch BT01 (about 36 train documents, disagreements only)
- [ ] 01.4-25-PLAN.md — Adjudicate bootstrap batch BT02 (about 36 train documents, disagreements only)
- [ ] 01.4-26-PLAN.md — Adjudicate bootstrap batch BT03 (about 36 train documents, disagreements only)
- [ ] 01.4-27-PLAN.md — Adjudicate bootstrap batch BT04 (about 36 train documents, disagreements only)
- [ ] 01.4-28-PLAN.md — Adjudicate review batch AS01 (25 added picture, scan or broker-dealer documents, disagreements only)
- [ ] 01.4-29-PLAN.md — Adjudicate review batch AS02 (25 added picture, scan or broker-dealer documents, disagreements only)
- [ ] 01.4-30-PLAN.md — Variants and the place model trained on one fold to choose, five folds for the chosen, capped detached runs
- [ ] 01.4-31-PLAN.md — The meaning models trained, calibrated and exported, identical in the page
- [ ] 01.4-32-PLAN.md — The trained place model ships and judges every unsure place on every page, inside the time target
- [ ] 01.4-33-PLAN.md — Kind, person and label decided by the models with the rules as guard, person per block
- [ ] 01.4-34-PLAN.md — Review marks as a last resort, no page confirmation, the checks moved to the owner's decision
- [ ] 01.4-35-PLAN.md — Bounded iteration I: corrected labels, both models retrained once, the top four residual classes fixed
- [ ] 01.4-36-PLAN.md — Held-out A sheets audited by an agent who builds nothing (the only audit-mode use)
- [ ] 01.4-37-PLAN.md — Bounded iteration II: the next four classes, models current, every target measured with the next step stated
- [ ] 01.4-38-PLAN.md — Every document within the time target with the same fields; the complete reading proven inside the preview frame
- [ ] 01.4-39-PLAN.md — Held-out B answer sheets, batch B01, by an agent who builds nothing
- [ ] 01.4-40-PLAN.md — Held-out B answer sheets, batch B02, by an agent who builds nothing
- [ ] 01.4-41-PLAN.md — Held-out B answer sheets, batch B03, by an agent who builds nothing
- [ ] 01.4-42-PLAN.md — Held-out B answer sheets, batch B04, by an agent who builds nothing
- [ ] 01.4-43-PLAN.md — Held-out B answer sheets, batch B05, by an agent who builds nothing
- [ ] 01.4-44-PLAN.md — Held-out B answer sheets, batch B06, by an agent who builds nothing
- [ ] 01.4-45-PLAN.md — Held-out B answer sheets, batch B07, by an agent who builds nothing
- [ ] 01.4-46-PLAN.md — Held-out B answer sheets, batch B08, by an agent who builds nothing
- [ ] 01.4-47-PLAN.md — Held-out B answer sheets, batch B09, by an agent who builds nothing
- [ ] 01.4-48-PLAN.md — Held-out B answer sheets, batch B10, by an agent who builds nothing
- [ ] 01.4-49-PLAN.md — Held-out B answer sheets, batch B11, by an agent who builds nothing
- [ ] 01.4-50-PLAN.md — Held-out B scored once, everything in one final run, and the reader frozen at a recorded commit
- [ ] 01.4-51-PLAN.md — Final check (D-25, D-28): 100 fresh typed or filed agreements drawn at random after the freeze, new to every set, read by the frozen reader and measured
- [ ] 01.4-52-PLAN.md — Fresh-check answer sheets, batch F01, by an agent who builds nothing
- [ ] 01.4-53-PLAN.md — Fresh-check answer sheets, batch F02, by an agent who builds nothing
- [ ] 01.4-54-PLAN.md — Fresh-check answer sheets, batch F03, by an agent who builds nothing
- [ ] 01.4-55-PLAN.md — Fresh-check answer sheets, batch F04, by an agent who builds nothing
- [ ] 01.4-58-PLAN.md — Exact scores of the fresh 20 against the D-28 bar, the owner's report failures first, fix and test again (D-27), and the owner's check
- [ ] 01.4-59-PLAN.md — Picture notice on upload and proof step 5 re-pinned at the frozen picture state (D-28)
- [ ] 01.4-60-PLAN.md — set-e: about 2,000 more typed and filed agreements, one shared rate limiter, lean storage, backed up to reader-data
- [ ] 01.4-61-PLAN.md — set-e labelled by three voters, the agreement rule and trust chosen on hand sheets, one review tranche sized
- [ ] 01.4-62-PLAN.md — set-e review tranche ET01 with spot checks of the automatic labels
- [ ] 01.4-63-PLAN.md — D-30: investor or sponsor only, no investor field mandatory, pre-filled investor fields editable; scorers judge two people
- [ ] 01.4-64-PLAN.md — D-31: the API reader from server/ (white-labelled, key on the server only), fields snapped to printed geometry, the in-page reader as fallback, leak row extended to provider and model names
- [ ] 01.4-65-PLAN.md — D-31: the API reader measured on gold and held-out A through the real upload, cost and seconds per agreement, failures first (needs CARROWVALE_API_KEY; NOT RUN without it)
- [ ] 01.4-66-PLAN.md — D-36: offering intake rerouted from the viewer's own model to POST /v1/intake on the owner's key (same prompt, same JSON, every intake function byte-identical); shared SDK install, client module and spend cap that plan 64 reuses; measuring tool proved without spending
- [ ] 01.4-67-PLAN.md — D-34/D-35/D-40/D-42: both blind PPMs, each read exactly once (ppm2.pdf text path, $3.00; ppm.pdf picture path with its frozen key, $8.00): ppm2 key by an agent who builds nothing, zero-spend worst-case probes, one run each by the orchestrator with the key, a score line each against the 90 percent bar, failures first (after 66, 68, 69)
- [ ] 01.4-68-PLAN.md — D-37/D-38: PDF fallback for PPMs whose extracted text is unreadable (readability test tuned on public PDFs; readable PDFs keep the exact D-36 request); PDFs over one request's limits (600 pages, 32 MB encoded, token count) read in page ranges and merged, never cut; measure part fits a test cap by max tokens first
- [ ] 01.4-69-PLAN.md — D-38: subscription API reader reads picture-only and broken-text pages from numbered page images with the picture reader's pixel candidates; long agreements read whole in ranges; silent retries; no dialog or allow step; a firm signature place guaranteed after every reading (walkC); walkA to two people (D-30); owner gate walk rows green; picture-pdf tool for plan 65
- [ ] 01.4-71-PLAN.md — D-44: one PPM upload with the subscription agreement inside does both: the PPM reader reports the agreement's pages, the portal cuts them into their own PDF, makes it the offering's agreement and reads it in the background with no question; review states the pages and lets the sponsor adjust them; fake-mode checks on a public combined PDF; one real run by the orchestrator on the blind combined file (zero-spend probe, $6.00 cap); starts after the queued blind readings

### Phase 2: Field Editor
**Goal**: A sponsor can adjust fields by hand quickly and without frustration, in an editor that looks professionally made
**Depends on**: Phase 1
**Requirements**: EDIT-01, EDIT-02, EDIT-03, EDIT-04, EDIT-05, EDIT-06, LOOK-01
**Success Criteria** (what must be TRUE):
  1. A field follows the pointer smoothly and can be dragged from one page to another in one movement
  2. Sponsor can add, resize, duplicate, delete, retype and reassign fields, with snapping, keyboard nudging and undo
  3. The editor is usable on a long document and on a touch screen, and matches the portal's design system
**Plans**: TBD
**UI hint**: yes

### Phase 3: Signatures
**Goal**: Signers can create a signature that looks like a real one
**Depends on**: Nothing (independent of Phases 1 and 2)
**Requirements**: SIG-01, SIG-02, SIG-03, SIG-04
**Success Criteria** (what must be TRUE):
  1. Signer can pick from several typed styles, including cursive handwriting
  2. A drawn signature looks smooth and natural, and an uploaded image can be used instead
  3. A signature and initials adopted once are applied to all of that signer's fields
**Plans**: TBD
**UI hint**: yes

### Phase 4: Signing Inside Onboarding
**Goal**: Signing is a seamless, good-looking step of onboarding for the investor and of the console for the sponsor
**Depends on**: Phase 2, Phase 3
**Requirements**: SIGN-01, SIGN-02, SIGN-03, SIGN-04, SIGN-05, LOOK-02
**Success Criteria** (what must be TRUE):
  1. An invited investor reaches and completes signing inside onboarding with no extra account, sign-up or tool, and no sponsor action after fields are set
  2. The investor is guided field to field and can see what remains, on a phone as well as a desktop
  3. The sponsor countersigns from the console, and investors see only the sponsor firm's brand
**Plans**: TBD
**UI hint**: yes

### Phase 5: Signed Record
**Goal**: A completed agreement is a document that stands on its own
**Depends on**: Phase 4
**Requirements**: REC-01, REC-02, REC-03, REC-04, REC-05
**Success Criteria** (what must be TRUE):
  1. Completing signing produces a final PDF with all signatures and values in place and a certificate page
  2. The audit trail lists each event with time and signer, including consent to sign electronically
  3. A later change to the signed PDF can be detected, and investor and sponsor can each download it
**Plans**: TBD

## Progress

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Accurate Field Placement | 0/3 | Not started | - |
| 2. Field Editor | 0/TBD | Not started | - |
| 3. Signatures | 0/TBD | Not started | - |
| 4. Signing Inside Onboarding | 0/TBD | Not started | - |
| 5. Signed Record | 0/TBD | Not started | - |

### Phase 6: Onboarding forms: W-9 and W-8 collected in the investor onboarding, plus investor-status questions (506(b) non-accredited count of 35, Reg A Tier 2 10 percent investment limit, ERISA 25 percent benefit-plan test)

**Goal:** An invited investor answers the investor-status questions their offering's exemption calls for and fills and e-signs the official IRS W-9 or W-8 inside onboarding, with nothing mandatory; the sponsor sees the Rule 506(b) non-accredited count against 35, Regulation A Tier 2 over-limit flags and the benefit-plan percentage per class against 25 percent, and receives the signed tax form
**Requirements**: STAT-01, STAT-02, STAT-03, STAT-04, FORM-01, FORM-02, FORM-03, FORM-04, FORM-05, FORM-06, FORM-07, FORM-08, FORM-09, WL-01
**Depends on:** Phase 5
**Plans:** 24 plans

Plans:
- [ ] 06-01-PLAN.md — Investor status step, Rule 506(b) slice: accredited or sophisticated non-accredited answers on the request, the forced "accredited" tick removed, sponsor's N of 35, console headings renamed "Offering details" (D-01, C-02, D-30)
- [ ] 06-02-PLAN.md — Every 506(b) case: the 36th warned and flagged never blocked, unanswered, other exemptions, 90-day note and 502(b) reminder, investor on file, corrections, purchaser representative's acknowledgment upload, managed edition proved unchanged (C-01, C-03)
- [ ] 06-03-PLAN.md — Regulation A Tier 1 / Tier 2 split (untiered = Tier 2), Tier 2 income and net worth (or revenue and net assets), the 10 percent limit, over-limit warning and sponsor flag (C-04, C-01)
- [ ] 06-04-PLAN.md — Benefit-plan (ERISA) questions for every offering, per-class percentage against 25 percent with if-accepted flags; every onboarding walker learns the new step
- [ ] 06-05-PLAN.md — The full 25 percent figure: sponsor's controlling-person and affiliate marks, plan-asset entities, several classes, value basis named, unanswered holders
- [ ] 06-06-PLAN.md — Server mode harness: status answers travel through /v1/invite/complete into the console and are counted as in local mode
- [ ] 06-07-PLAN.md — Server mode: the 506(b) warning by one snapshot boolean, the investor on file carries plan answers and basis both ways, the acknowledgment file through the allowlist; owner's screenshot set of the status step
- [ ] 06-08-PLAN.md — Gap (verifier 1, blocker; 4): the self-serve portal's own subscribe entry points go through the investor status step (no forced accredited tick, qual recorded, counted in N of 35); the owner gate renders fresh pictures each run
- [ ] 06-09-PLAN.md — Gap (verifier 2, deferred 1 and 2): server-mode import withdraws a self-certified ground on "not accredited" as local mode does; the console sets imported signedAt and signedBy
- [ ] 06-10-PLAN.md — Official IRS PDFs pinned (D-05 SHA-256), W-9 (23 fields) and W-8BEN (23 fields) maps from the real pdf-lib listing, fill engine with signature-field removal, form-maps check
- [ ] 06-11-PLAN.md — Gap (verifier 3, warnings): Regulation A Tier 2 total counts holdings; benefit plan figure per position class; unanswered Tier 2 subscribers named on the panel
- [ ] 06-12-PLAN.md — W-8BEN-E map (179 fields) from the real listing: Part I, treaty part, Active and Passive NFFE with owners, FFI GIIN, certification; every other part listed with its reason
- [ ] 06-13-PLAN.md — An official form signed through the portal's e-signature: browser fill, createFromPdf, signed-electronically caption, Tax listing, MM-DD-YYYY date
- [ ] 06-14-PLAN.md — Gap (server mode): the investor's committed amount carried in the snapshot so the device warns on a Tier 2 holding; the firm's drawn logo mark shown on the investor's device
- [ ] 06-15-PLAN.md — Investor onboarding screens cleaned per D-06: each item kept only if legally required or needed for the step (reasons recorded), steps folded only where it helps; walkers and checks updated
- [ ] 06-16-PLAN.md — W-9 in the tax step for a U.S. individual, pre-filled from onboarding (asks only what is left), signed on the page, sponsor row and download; every walker learns the step
- [ ] 06-17-PLAN.md — Not-signed state everywhere, taxpayer ID only in memory and the signed PDF, backup withholding on the form, foreign path unblocked
- [ ] 06-18-PLAN.md — W-8BEN for foreign individuals (pre-filled, MM-DD-YYYY, non-Latin names, validUntil); edited answers always rebuild the form
- [ ] 06-19-PLAN.md — W-9 for every U.S. account type (LLC with line 3b, corporation, trust, disregarded LLC, IRA, joint)
- [ ] 06-20-PLAN.md — W-8BEN-E for the supported statuses (Active and Passive NFFE with owners, FFIs with a GIIN, treaty part); routing for the rest
- [ ] 06-21-PLAN.md — Upload a completed form instead (W-8IMY, W-8ECI, W-8EXP, the IRA custodian's W-9), sponsor's download and review mark
- [ ] 06-22-PLAN.md — Tax forms in server mode: the signed form through the allowlist and vault into the console; forged envelopes dropped
- [ ] 06-23-PLAN.md — The device deletes every copy holding the full taxpayer ID after a confirmed send; uploads and W-8BEN in server mode
- [ ] 06-24-PLAN.md — Self-serve tax-form toggle; the owner's set of four real signed forms on unseen answers; the phase's final gate

### Phase 7: Help chatbot

**Goal:** A sponsor or an investor in the self-serve portal presses Help, asks how to do something in the portal and gets a short, correct answer drawn from the portal's own guide for the page they are on, through the server's own model connection; it gives no investment, legal or tax advice, repeats no personal data and names no vendor; when it cannot answer, or no server is connected, it says so plainly and shows the support contact; real answers are measured on unseen questions before launch
**Requirements**: HELP-01, HELP-02, HELP-03, HELP-04, HELP-05, HELP-06, HELP-07, HELP-08 (defined in 07-RESEARCH.md, "Phase Requirements"; each traces to a decision D-01 to D-06 of 07-CONTEXT.md)
**Depends on:** Phase 6
**Plans:** 4 plans

Plans:
- [ ] 07-01-PLAN.md — The help guide and rules written from the real screens (every route and flow step, or a skip reason), one generator, the generated module, and server tests that fail when a page has no entry or a quoted name is no longer on a screen (D-03, D-04, D-05)
- [ ] 07-02-PLAN.md — POST /v1/help on the server's own model connection: cached guide, the page as a server-written note, the asker decided by the credential, redaction, the answer guard, session and hourly limits, the daily help cap, price entries and the spend cap at this model's rate, numbers-only log (D-01 to D-05)
- [ ] 07-03-PLAN.md — One Help entry for sponsors (console bar) and one for investors (footer), the dialog, the conversation and a soft failure with the support contact, proven in a sandboxed frame that refuses connections at 1280x800 and 390x844 with touch; managed edition unchanged (D-01, D-03, D-04, D-05, D-30)
- [ ] 07-04-PLAN.md — The development question set, the runner and scorer proven with no spend, then a stop where the orchestrator runs the paid measurement under a $1.00 cap and the held-out set once (D-06, D-02)

### Phase 8: Verification package and ongoing compliance

**Goal:** A sponsor adds an optional identity, sanctions screening and accreditation package to an invitation with one tick box and pays for it from a card on file before the invitation is sent; the investor completes the checks inside onboarding and never pays; package investors are screened continuously, everyone else is re-screened against the free U.S. Treasury lists when due, the sponsor can ask an investor to re-verify accreditation, and the console holds an exportable record of the AML program
**Requirements**: VPK-01, VPK-02, VPK-03, VPK-04, VPK-05, VPK-06, VPK-07, VPK-08, VPK-09, VPK-10 (defined in 08-RESEARCH.md, "Phase Requirements")
**Depends on:** Phase 7
**Plans:** 20 plans

Waves: 1 = 08-01, 08-02, 08-03, 08-06 · 2 = 08-04, 08-11, 08-13 · 3 = 08-05, 08-14 · 4 = 08-15, 08-16 · 5 = 08-07, 08-17 · 6 = 08-18, 08-19 · 7 = 08-08, 08-09 · 8 = 08-20 · 9 = 08-10 (deferred, C-07) · 10 = 08-12 (the wave fields inside 08-10 and 08-12 still carry older numbers; their depends_on lines are current). Built and tested against recorded replies and stand-ins; nothing is called working before 08-12's real runs and the owner's check.

Plans:
- [ ] 08-01-PLAN.md — Sponsor accounts: per-sponsor tokens stored as hashes, every sponsor call pinned to the token's workspace, admin routes behind ADMIN_TOKEN; the shared token unchanged (wave 1)
- [ ] 08-02-PLAN.md — Identity and screening plug-in with neutral names: session, every status, several names with monitoring, both webhook schemes, against recorded fixtures (wave 1)
- [ ] 08-03-PLAN.md — Accreditation plug-in: order, the investor's page, result, the letter; starts once the provider's API reference is saved (wave 1, not autonomous)
- [ ] 08-04-PLAN.md — Card on file through an embedded field hosted by the server, server-side prices by tier, credit first, one charge for a list, no double charge, GET /v1/billing (wave 2)
- [ ] 08-05-PLAN.md — The package attached at create: paid before anything is stored, consume before the email with roll-back, one client id one package, the server's tier, claimed package connections stripped for accounts, rows and the investor's view (wave 3)
- [ ] 08-06-PLAN.md — The one tick box on the invite form, the flag and client id, the no-server line in the preview, the phase gate script and framed-check helpers (wave 1)
- [ ] 08-07-PLAN.md — The package end to end on the investor's side against stand-ins (the outside-world doubles), neutral step wording, refusals as the server sends them with the firm's contact, no price or vendor anywhere the investor looks (wave 5)
- [ ] 08-08-PLAN.md — Ongoing screening: changed-checks route, the console's pull that holds an investor on a new hit, monitored investors not due, "Run now" never reaching the package provider, the free Treasury re-screen by itself when due (wave 7)
- [ ] 08-09-PLAN.md — Ask an investor on file to re-verify accreditation: one button, a single-step link, the server's flag and reverify tier, the three guide lines (wave 7)
- [ ] 08-10-PLAN.md — Free methods built switched off: five-year written representation and the high-minimum method, re-checked by the console (wave 9, deferred by C-07)
- [ ] 08-11-PLAN.md — AML program record: one console page, compiled procedures and screening log, one-file export (wave 2)
- [ ] 08-12-PLAN.md — Real proofs run by the orchestrator with the owner's keys (sandbox identity, screening hit, monitoring alert, staging accreditation, test-mode card, charge, decline, refund), results failures first, the owner's walk (wave 10, not autonomous)
- [ ] 08-13-PLAN.md — The one console panel (prices, card, credit, charges), the card dialog, the list form's box with one payment for the list (wave 2)
- [ ] 08-14-PLAN.md — Payment deliveries with signature and read-back, full and partial refunds and disputes that make a package and its credit unusable, the hold while a check is starting (wave 3)
- [ ] 08-15-PLAN.md — The check gate on the investor's link, the package providers reserved from sponsor accounts, credit at the four places an invitation ends, the provider's own refusal and the operator's daily alert (wave 4)
- [ ] 08-16-PLAN.md — Settling unresolved payments from the provider's payment deliveries, the unresolved line in the billing view, the operator's card refund of an unused package, the operator's README section (wave 4)
- [ ] 08-17-PLAN.md — The console shows the server's package refusals word for word: package_used with a new local invitation (R7), tier_mismatch, the box switched off while an amount is owed, the returned resend (wave 5)
- [ ] 08-18-PLAN.md — The accreditation step through the package, the waiting line, the result days later, "Download letter" and its guide line (wave 6)
- [ ] 08-19-PLAN.md — R12: the investor's owners, control person and second holder screened through the package from the server's own store, at most 5; the screening reply's count shown in the console (wave 6)
- [ ] 08-20-PLAN.md — The package box on a re-verification request in every state (G6), the subscribe screen's offer of the open request, phone and the owner's preview (wave 8)

### Phase 9: Filings tab: Form D and blue sky

**Goal:** A self-serve sponsor opens a Filings tab and sees what is due and when (the first Form D within 15 days of the first sale, the annual amendment, state notices and renewals) and can silence any reminder; prepares, reviews and signs off Form D in the portal from what the offering already holds, follows the steps to EDGAR access, and orders the Form D filing or a state notice filing, with each order and its amount due recorded; Carrow & Vale staff receive each order, upload the portal-built Form D on EDGAR (a test first, never a live filing unless the server's explicit setting is on) and record the result, which the tab then shows with the accession number and the next annual date
**Requirements**: D-01, D-02, D-03, D-04, D-05 (the owner's decisions in 09-CONTEXT.md; this phase has no entries in REQUIREMENTS.md)
**Depends on:** Phase 8
**Plans:** 10 plans

Waves: 1 = 09-01, 09-02 · 2 = 09-03, 09-05 · 3 = 09-04, 09-06, 09-07, 09-08 · 4 = 09-09, 09-10. 09-08 (the EDGAR API route) waits for the owner: the SEC toolkit read and a second technical administrator. 09-10 (state fees) waits for the official fee matrix. Everything else is built and proven against the SEC's published schema, masked real filings and recorded replies; no filing is made, and nothing is called working before the owner's check.

Plans:
- [ ] 09-01-PLAN.md — The filings record and the due-date engine: first Form D in 15 days with the weekend and holiday roll, annual and change amendments by the Form D instructions' thresholds, silencing, prices and orders with the amount due; the phase gate script (D-04, D-05) (wave 1)
- [ ] 09-02-PLAN.md — The Form D builder: pre-fill, validation, the XML file and reading a filed notice back, proven against the SEC schema pinned by SHA-256, both SEC samples and twelve masked real filings (D-02) (wave 1)
- [ ] 09-03-PLAN.md — The Filings tab in the self-serve console: reminders, silencing, a notice the sponsor filed themselves, orders with the amount due; proven in the sandboxed frame at 390x844 touch and 1280x800; the managed edition untouched; the parts registry later plans plug into (D-01, D-04) (wave 2)
- [ ] 09-04-PLAN.md — Form D on screen: the pre-filled form by item, errors in plain words, in-page review, the admin's sign-off, the order ($100, amendment $50), an amendment from the last filing (D-02, D-05) (wave 3)
- [ ] 09-05-PLAN.md — The server filing module: orders, the issuer's CCC sealed, the file rebuilt and validated on the server, the staff upload route and a recorded route for tests, the guard that refuses LIVE, staff calls and the order email, state notice orders and results (D-02, D-03, D-05) (wave 2)
- [ ] 09-06-PLAN.md — EDGAR access for new issuers: the steps tracker and the Form ID answer sheet the sponsor completes on the SEC dashboard from, with the delegation step naming the filing agent (D-02) (wave 3)
- [ ] 09-07-PLAN.md — State notices: states picked from where investors live, the order ($100 any number of states, renewal $50, fees passed through at cost), the package staff file from by hand, per-state results, state and renewal reminders; no state fee shown until read from the official matrix (D-03, D-04, D-05) (wave 3)
- [ ] 09-08-PLAN.md — The EDGAR API route behind the same interface and guard: not autonomous; opens with the owner making the SEC toolkit readable and confirming two technical administrators; tokens only in the server's settings (D-02) (wave 3)
- [ ] 09-09-PLAN.md — The link between the tab and the server: a signed-off order is sent, staff's results come back, the filed notice shows its accession number and the annual reminder follows; state orders the same way (D-02, D-03) (wave 4)
- [ ] 09-10-PLAN.md — The state fee table read from the official matrix, each row with its source and date; needs the matrix file from the owner before it can start (D-03, D-04) (wave 4)

### Phase 10: Investor tax documents and withholding

**Goal:** A self-serve sponsor imports the K-1 file the fund's CPA prepared; the portal cuts it by investor and proposes a match, the sponsor confirms every match (nothing is delivered unconfirmed), and each K-1 reaches its one investor under the IRS's consent, notice and access rules, with opens tracked, a send-on-paper list, and delivery to the investor's own device through the server; Forms 1042-S and 8805 from the CPA travel the same path, with a worksheet for the CPA; every distribution stores what each investor was paid (gross, tax withheld, net), with backup withholding at 24% and 30% for a foreign investor proposed only where an IRS rule makes it mechanical and confirmed line by line, and every other kind an entered figure under "ask your CPA"; Forms 1099-INT and 1099-DIV are filled only from stored payments and figures the sponsor or CPA confirms, delivered as the official Copy B, and written to a file the sponsor uploads to the IRS's IRIS site with their own free code; full taxpayer numbers are never stored
**Requirements**: TAX-01, TAX-02, TAX-03, TAX-04, TAX-05, TAX-06, TAX-07, TAX-08, TAX-09, TAX-10, TAX-11, TAX-12, TAX-13, TAX-14, TAX-15, TAX-16, TAX-17, TAX-18 (defined in 10-RESEARCH.md, "Phase Requirements"; each traces to an owner decision D-01 to D-05 or an orchestrator choice C-01 to C-08 of 10-CONTEXT.md)
**Depends on:** Phase 6
**Plans:** 13 plans

Waves: 1 = 10-01, 10-02 · 2 = 10-03, 10-04, 10-05 · 3 = 10-06, 10-07, 10-08, 10-09 · 4 = 10-10, 10-12 · 5 = 10-11 · 6 = 10-13. Plans in one wave share no file. 10-01 owns the distribution record phase 11 builds on (its interfaces block is the contract). 10-03 puts the PDF libraries in the repository, so phase 11 adds none. 10-12 (another device) needs the server and cannot be seen in the no-server preview. 10-13 waits for the owner: real K-1 files from a CPA, the IRS's own upload template, a CPA's read. Measured so far only on files built from the IRS's blank forms; nothing is called working before real files are read and the owner has checked it.

Plans:
- [ ] 10-01-PLAN.md — The distribution record: each investor's gross, withheld and net stored when a distribution is recorded, one test for "is this run paid" (its date has arrived and it is not cancelled), runs saved earlier marked as not stored, every reader moved to it; the phase gate script and the browser-check helpers (TAX-14) (wave 1)
- [ ] 10-02-PLAN.md — The K-1 split and delivery record as pure functions: pages to packages, the one proposal rule, confirmation, consent text from Rev. Proc. 2012-17, notice words, access dates, paper, amended, withdrawn, opens; measured on files built from the IRS's blank 2025 K-1 (TAX-01 to TAX-06) (wave 1)
- [ ] 10-03-PLAN.md — The PDF reader, writer and font embedder shipped in the repository, pinned, and loaded first; signing, tax forms and viewing proven with both outside hosts refused (TAX-18) (wave 2)
- [ ] 10-04-PLAN.md — The Tax documents page: import, the two lists of C-06 (confirm together where number and name agree, one by one with the K-1's own picture otherwise), by-hand kinds and unreadable files; the parts later plans plug into; the help guide entry (TAX-01, TAX-02, TAX-03, TAX-13) (wave 2)
- [ ] 10-05-PLAN.md — Withholding rules as pure functions: the offering's tax reporting type, backup withholding on the IRS's listed conditions, 30% on an entered amount for a foreign investor, the "ask your CPA" stops, totals and deposits, the CPA worksheet (TAX-07, TAX-13, TAX-15, TAX-16, TAX-17) (wave 2)
- [ ] 10-06-PLAN.md — Delivery and the investor's side: deliver with the list of recipients, the separate optional consent, the send-on-paper list, a notice that came back, withdraw, amended, opens, the whole path with no outside host (TAX-03 to TAX-06) (wave 3)
- [ ] 10-07-PLAN.md — The distribution screen: tax reporting on the offering, proposed and entered withholding lines each confirmed, the net ACH file, the stored record, cancelling a recorded distribution (TAX-07, TAX-14, TAX-15, TAX-16) (wave 3)
- [ ] 10-08-PLAN.md — Tax withheld: by kind and year, deposits the sponsor marks, foreign investors' W-8 facts, the worksheet for the CPA, IRS notices about a payee (TAX-13, TAX-16, TAX-17) (wave 3)
- [ ] 10-09-PLAN.md — Form 1099-INT as pure functions: box 1 and box 4 from stored payments, leave-outs and stops, the number read from the signed W-9 and never kept, the official Copy B, the IRS file's rows checked against the published column rules (TAX-08, TAX-10, TAX-11, TAX-12) (wave 3)
- [ ] 10-10-PLAN.md — Form 1099-INT on screen: review and confirm, numbers in memory only, recipient copies through the consent path, the file the sponsor uploads to the IRS, the receipt (TAX-07, TAX-08, TAX-10, TAX-11, TAX-12) (wave 4)
- [ ] 10-11-PLAN.md — Form 1099-DIV from a split the sponsor or CPA enters for each distribution, its arithmetic, Copy B and IRS file; the help guide's lines for the withholding and 1099 screens (TAX-09, TAX-11, TAX-12) (wave 5)
- [ ] 10-12-PLAN.md — Delivery to the investor's own device through the server: one sealed document, one screen, the notice email, four digits before anything is shown, consent where missing, opens reported back, kept for the access period (TAX-04, TAX-05, TAX-06) (wave 4)
- [ ] 10-13-PLAN.md — The owner's inputs: the split measured on real K-1 files from a CPA, the IRS file's header pinned to the IRS's own template, a CPA's corrections; each task runs only when its input is there (TAX-02, TAX-12, TAX-16) (wave 6)

### Phase 11: Fund accounting and the CPA year-end package

**Goal:** Each fund keeps one double-entry journal in whole cents that every money event the portal already records posts to once (call payments, subscriptions, distributions with the general partner's share and tax withheld, redemptions, monthly fees), so the sponsor never enters the same thing twice; the sponsor's only new inputs are a bank statement file with a decision for each unmatched line, a fair value per investment at a date, and opening balances once for a fund that existed before; the capital-account engine takes each month's income and gains from the journal, so a real fund shows only recorded figures (sample funds keep theirs through the same ledger) and the journal ties to the capital accounts every month; the Audit page gains the trial balance, general ledger, cash flows, bank reconciliation and financial highlights; a month can be closed with its trial balance fingerprinted; one click gives the sponsor's CPA a workbook and a PDF holding everything for the return, usable without the portal; all in the browser with no server, proven in the owner's iPhone conditions; the statement formats wait on a CPA's read
**Requirements**: FA-01, FA-02, FA-03, FA-04, FA-05, FA-06, FA-07, FA-08, FA-09, FA-10, FA-11, FA-12, FA-13, FA-14 (defined in 11-RESEARCH.md, "Phase Requirements"; each traces to an owner decision D-01 to D-03 or an orchestrator choice C-01 to C-08 of 11-CONTEXT.md)
**Depends on:** Phase 10 (10-01's stored distribution record and 10-03's shipped PDF libraries; F-2 and C-02 are delivered there)
**Plans:** 17 plans

Waves: 1 = 11-01, 11-02, 11-03, 11-04 · 2 = 11-05, 11-06 · 3 = 11-07, 11-08 · 4 = 11-09, 11-10, 11-11 · 5 = 11-12, 11-13 · 6 = 11-14, 11-15 · 7 = 11-16 · 8 = 11-17. Plans in one wave share no file. Wave 1 is new files only and can start before phase 10's plans merge; 11-05 waits for 10-01 (gated by 10-14) and 11-06 for 10-03. 11-17 waits for the owner: a CPA's read of a sample package, Excel and Numbers, and a masked export from his bank. Nothing is called ready before the owner has checked it and a CPA has read a package.

Plans:
- [ ] 11-01-PLAN.md — The journal: chart of accounts by fund type, balanced entries in whole cents, reversal, trial balance and ledger reads (the report builder's), closing with a trial balance hash; hand-worked fund A written once as the fixture (FA-01, FA-07, FA-11, FA-13) (wave 1)
- [ ] 11-02-PLAN.md — Bank statement files read in the browser: CSV with a column map, OFX in both layouts, BAI2 with control totals; one statement in five formats and two real BAI2 samples (FA-06, FA-13) (wave 1)
- [ ] 11-03-PLAN.md — The workbook writer over the repository's zip writer, reopened in openpyxl and LibreOffice (FA-10) (wave 1)
- [ ] 11-04-PLAN.md — The phase gate script (reference gate, phase 10 and phase 11 checks, server count from the base tree) and the check that every sample fund's audit package stays byte-identical (FA-03, FA-13) (wave 1)
- [ ] 11-05-PLAN.md — Posting from records: one entry per call payment, subscription, distribution (gross, tax withheld as a liability, cash paid, the GP's share), redemption and monthly fee; open periods follow the records, closed periods report differences (FA-02, FA-07, FA-13, FA-14) (wave 2)
- [ ] 11-06-PLAN.md — The PDF writer for tables on the libraries 10-03 ships, read back by pdftotext, proven in the sandboxed frame (FA-10) (wave 2)
- [ ] 11-07-PLAN.md — The engine reads the ledger: journal income and gains for real funds, no unset fee or carry, the GP's share paid with a distribution (F-3), opening balances; journal ties to the capital accounts every month for hand-worked funds A to D (FA-03, FA-04, FA-05, FA-13, FA-14) (wave 3)
- [ ] 11-08-PLAN.md — Bank reconciliation in the books: lines stored once, matches suggested, unmatched lines decided by account (purchases, sales and split payments included), reconciliation to $0.00 (FA-04, FA-06, FA-13) (wave 3)
- [ ] 11-09-PLAN.md — Sample funds through the same ledger: one balancing sample entry a month, the journal tied to all 15 sample funds, storage measured (FA-01, FA-03, FA-13) (wave 4)
- [ ] 11-10-PLAN.md — Valuations, opening balances, finalizing and reopening a month (owner only, logged), a redemption fixed at its finalized month (FA-05, FA-07) (wave 4)
- [ ] 11-11-PLAN.md — Real funds' Audit statements from the journal with one line per missing input and no invented bank reference; net bank evidence (FA-03, FA-08) (wave 4)
- [ ] 11-12-PLAN.md — Trial balance, general ledger, cash flows, bank reconciliation and financial highlights on the Audit page; statement ties on every fund; the Audit page in the frame at both sizes and in the managed edition (FA-08, FA-12, FA-13) (wave 5)
- [ ] 11-13-PLAN.md — The Accounting page (self-serve): entries, investments and values, opening balances, close and reopen; roles; the help guide entry (FA-01, FA-04, FA-05, FA-07, FA-12) (wave 5)
- [ ] 11-14-PLAN.md — The year-end package's sheets: cover, trial balance, ledger, income and expenses, Schedule L balance sheet, roll-forward, ownership changes, tax details (last four only), distributions by type, fees and waterfall, property inputs, investments, bank reconciliation; the return crosswalk; the report builder's read interface (FA-09, FA-11, FA-13) (wave 6)
- [ ] 11-15-PLAN.md — The Accounting page's bank section: upload, CSV layout, suggestions, decisions, undo, reconcile, the file kept as evidence (FA-06, FA-12) (wave 6)
- [ ] 11-16-PLAN.md — The year-end package's files and button: workbook, PDF, README and manifest in one zip, signed tax forms only by the sponsor's tick, every sheet viewable in the page (FA-09, FA-10, FA-11, FA-12, FA-13) (wave 7)
- [ ] 11-17-PLAN.md — The owner's inputs: a CPA's read of a sample package, Excel and Numbers, a masked export from his bank; each applied when it arrives (FA-06, FA-08, FA-09, FA-10) (wave 8)

### Phase 12: Report builder

**Goal:** A premium report builder inside the portal: report templates per report type (investor statements, capital account statements, distribution notices, quarterly and annual investor letters, fund performance and holdings summaries, tax-season summaries), each built from the data the portal already holds (capital accounts, journal, distributions, calls, holdings, tax documents), highly customizable by the sponsor (sections on or off and reordered, the firm's branding, wording blocks, date range, per-fund or per-investor), previewed on screen and exported as PDF and spreadsheet with the shipped writers, and delivered to investors through the portal's documents; no outside API; all in the browser with no server, proven in the owner's iPhone conditions. Nothing is called ready before the owner has checked it.
**Requirements**: RB-01, RB-02, RB-03, RB-04, RB-05, RB-06, RB-07, RB-08, RB-09, RB-10, RB-11, RB-12, RB-13, RB-14, RB-15, RB-16 (defined in 12-RESEARCH.md Part 5; choices C-01 to C-14 of 12-CONTEXT.md)
**Depends on:** Phase 11 (journal, workbook and PDF writers), Phase 10 (investor documents delivery)
**Plans:** 9 plans

Waves: 1 = 12-01, 12-02, 12-03, 12-04 · 2 = 12-05, 12-06, 12-07 · 3 = 12-08 · 4 = 12-09. Plans in one wave share no file. Wave 1 is new files only plus two export lines in audit.js (C-14) and needs no phase 11 plan still merging; 12-02 and 12-03 build on the data and model shapes written into 12-01's and 12-02's plans, so all four run at once. In wave 2 merge 12-05, then 12-07, then 12-06. The spreadsheet writer is loaded on demand whether or not 11-16 has merged (C-10). 12-09 waits for 12-08 and ends with the owner's iPhone check; nothing is called ready before the owner has checked it.

Plans:
- [ ] 12-01-PLAN.md — The report figures: read-only adapters in whole cents from the engine (statements, consolidated per currency, distributions, performance net only, holdings, fees in the ILPA order, NOI, tax year and tax documents), closedPerformance and openPerformance exported; fund A by hand and every sample investor against the engine (RB-04, RB-05, RB-06, RB-08, RB-09) (wave 1)
- [ ] 12-02-PLAN.md — The report model: templates saved per firm or offering, the section catalogue, the rich-text block model, merge fields that refuse unknown names, the distribution split, one layout model per recipient with no other investor's data, the spreadsheet sheets (RB-02, RB-03, RB-11 and the model side of RB-04 to RB-09) (wave 1)
- [ ] 12-03-PLAN.md — The page composer: portrait PDFs in the firm's brand on the shipped writer and font (cover, text, tiles, tables across pages, vector charts, photos, page numbers), the firm's name in the file properties, identical bytes for the same model, proven in the phone frame; the shared check helpers (RB-10, RB-15) (wave 1)
- [ ] 12-04-PLAN.md — The delivery record as pure functions (runs with snapshot and hashes, delivery to Documents, the send-on-paper list, opens, withdraw, replace, the Notices draft) and the phase gate gate12.sh (RB-13, RB-16) (wave 1)
- [ ] 12-05-PLAN.md — Starter templates for the six report types and the fund types, run end to end with real figures on every sample firm and fund A; every report type's spreadsheet reopened to the cent (RB-01, RB-07, RB-11) (wave 2)
- [ ] 12-06-PLAN.md — The builder's screens: the Investor reports tab on the Reports page, the section and rich-text editor, cover, photos, chart, disclosures, period and audience, the preview equal to the PDF, the PDF drawn in the page, downloads; the full gate (RB-02, RB-03, RB-12, RB-14) (wave 2)
- [ ] 12-07-PLAN.md — Batch generation one file at a time with progress and stop, refused before anything is written when a report would be wrong, and archived files given back byte-identical (RB-13, RB-16) (wave 2)
- [ ] 12-08-PLAN.md — Generate, deliver and the archive on screen, the paper list, withdraw and replace, the Notices prefill, the investor's opens; speed measured on the phone frame; the full gate (RB-13, RB-14, RB-16) (wave 3)
- [ ] 12-09-PLAN.md — The white-label sweep, the owner-path walkthrough on four firms with screenshots, the two phone flows in the reference gate, the full gate on the merged tree, then the owner's iPhone check (RB-14, RB-15) (wave 4)

### Phase 13: Email overhaul

**Goal:** Every email the portal and its server send is reviewed and rebuilt into one system: one template set in the firm's branding (white label: the firm's name and colors, never the platform's or a vendor's), plain-text and HTML parts, clear subject lines, one action per message, the investor's or sponsor's name, mobile layout, unsubscribe and notification preferences where the law requires them (CAN-SPAM for non-transactional mail), deliverability set-up the sponsor's sending domain needs (SPF, DKIM, DMARC guidance), a preview of every message in the console, a sent log per investor, and the server's mail path (server/lib/mail.mjs) using it; no message holds a taxpayer number, password or bank number; works with the server's existing mail settings and stays honest in the no-server preview ("simulated in this demo"). Nothing is called ready before the owner has checked it.
**Requirements**: EM-01, EM-02, EM-03, EM-04, EM-05, EM-06, EM-07, EM-08, EM-09, EM-10, EM-11, EM-12, EM-13, EM-14 (defined in 13-RESEARCH.md, "Phase Requirements"; built on the choices C-01 to C-13 of 13-CONTEXT.md)
**Depends on:** Phase 6 (invitations and reminders), Phase 8 (verification emails), Phase 10 (tax document notices)
**Plans:** 12 plans

Waves: 1 = 13-01, 13-02 · 2 = 13-03, 13-05, 13-11 · 3 = 13-04, 13-07, 13-09, 13-12 · 4 = 13-06, 13-08 · 5 = 13-10. Ids are not the order: 13-11 and 13-12 were split out after 13-10 was fixed as the owner's checkpoint plan. Plans in one wave share no file. Waits on other phases: 13-01 starts after 08-09 merges (mail.mjs); 13-03 after 10-12 and 15-05 merge (wave 2 plan check B1) and while 08-08/08-19 are not running; 13-07 after 10-12 merges and while 10-13 is not running; plans editing invitations.js, integrations.js, console.js, portal.js, diy.html/portal.html or the help guide wait while a phase 8, 10, 11 or 12 plan that edits the same file is running (each plan's header names them). 13-02 can start now. Built and proven against local stand-ins (no account, no key); live sending stays "To be confirmed" until 13-10's owner checkpoint (his AWS account, a test domain, three real inboxes, his iPhone). Nothing is called ready before the owner has checked it.

Plans:
- [ ] 13-01-PLAN.md — The one template set: assets/js/emails.js with the shared layout and every message the server sends today, the wording rules for investor messages, sponsor texts byte-identical, mail.mjs builders delegating, goldens, patterns, banned words (EM-01 to EM-05, EM-14) (wave 1)
- [ ] 13-02-PLAN.md — Provider-neutral mail adapters (smtp, ses) and the sponsor-domain setup module against local stand-ins: signed calls, DKIM TXT records with no vendor name, status, verified delivery events; the phase gate gate13.sh (EM-06, EM-07, EM-14) (wave 1)
- [ ] 13-03-PLAN.md — The server sends as the sponsor from its own ready domain (held, never another domain), a sealed sent log with suppression, the events route, the sender and log routes, the note screen, the README (EM-03, EM-04, EM-06, EM-07, EM-08, EM-14) (wave 2)
- [ ] 13-04-PLAN.md — POST /v1/messages for notices, capital calls and e-sign notices, one-click unsubscribe and preferences, the postal-address rule for possibly commercial mail, the investor's confirmation email (EM-04, EM-06, EM-09, EM-10, EM-11, EM-14) (wave 3)
- [ ] 13-05-PLAN.md — Console invitations and co-investor emails on the renderer (the dialog equals the server's message), resends, sent-log entries, row lines for bounced/held/suppressed/unsubscribed, the note and postal checks, phase checks lib13, EMAILS PARITY, INVITE MAIL (EM-01, EM-02, EM-04, EM-08, EM-13, EM-14) (wave 2)
- [ ] 13-06-PLAN.md — Notices and capital calls emailed through the server or honestly simulated, the investors' choices, "News about a new offering", the given name; managed unchanged (EM-01, EM-02, EM-04, EM-09, EM-11, EM-13, EM-14) (wave 4)
- [ ] 13-07-PLAN.md — Tax document notices on the renderer, no empty slots, and a permanent bounce marks the notice as came back and starts the 30 days for paper (EM-01, EM-08, EM-09, EM-14) (wave 3)
- [ ] 13-08-PLAN.md — E-sign notices through the server or simulated, no false completed-copy promise, truthful Team and password toasts, the investor's Account email choices, the unsubscribe screen (EM-09 to EM-14) (wave 4)
- [ ] 13-09-PLAN.md — The console's Emails page (every message previewed at phone and desktop width and as text), the postal address field, the investor's sent log on the record, the guide entry (EM-03, EM-05, EM-08, EM-12, EM-14) (wave 3)
- [ ] 13-10-PLAN.md — Proof and the owner's check: EMAILS HONEST over every no-server path, both email checks in the reference gate, the guide brought up to the screens, the full gate, the preview built, the live run script; checkpoint: the owner's AWS account, a test domain, live sends to Gmail, Outlook.com and iCloud, his iPhone (EM-05, EM-13, EM-14) (wave 5, not autonomous)
- [ ] 13-11-PLAN.md — Every other message in the renderer: notices, calls, tax notice and consent, e-sign, confirmation, password reset and team templates, the staff filing order, the possibly commercial footer, and dispatch, the console's one hand-off (EM-01 to EM-04, EM-09 to EM-12, EM-14) (wave 2)
- [ ] 13-12-PLAN.md — Integrations "Email sending": from address, the DNS records, Check, an honest status and "Live sending: To be confirmed"; the api export the consoles use (EM-06, EM-07, EM-13, EM-14) (wave 3)

### Phase 14: Portal messaging and the data room

**Goal:** Secure investor and sponsor messaging inside the portal (threads per investor and offering, attachments, read status, sponsor broadcast, an email notice of new messages, everything kept for the record) and a data room for prospects (NDA-gated documents, view tracking, soft commitments), white label, working in the no-server preview. Nothing is called ready before the owner has checked it.
**Requirements**: MS-01, MS-02, MS-03, MS-04, MS-05, MS-06, MS-07, MS-08, MS-09, MS-10, MS-11, MS-12, MS-13, MS-14, MS-15, MS-16 (defined in 14-RESEARCH.md section 7.1; built on the owner's decisions D-01 to D-03 and the choices C-02 to C-18 of 14-CONTEXT.md)
**Depends on:** Phase 13 (email notices), Phase 6 (e-signature for the NDA), Phase 15 (sign-in, sessions and roles for the investor-facing server routes: 15-CONTEXT C-15)
**Plans:** 13 plans

Waves: 1 = 14-01, 14-02, 14-03, 14-13 · 2 = 14-04, 14-05 · 3 = 14-06, 14-08 · 4 = 14-07, 14-09 · 5 = 14-12 · 6 = 14-10 · 7 = 14-11. Ids are not the order: 14-12 and 14-13 were split out of the research's 14-09 and 14-08 to keep each plan within one executor's budget and because their waits differ. Plans in one wave share no file. 14-01, 14-02 and 14-03 can start now (new files only; the server modules take an authorized context and are not mounted). Waits on other phases: 14-13 after 13-01 and 13-11 merge, while no plan editing emails.js runs (15-04); 14-04 while no plan editing console.js, portal.js, diy.html or portal.html runs (08-09, 08-18, 08-20, 11-13, 11-16, 12-06, 13-05, 13-06, 13-08, 13-09, 15-07 to 15-10); 14-08 after 13-03, 13-04, 15-01, 15-04, 15-05 and 15-06 merge (phase 15's server sign-in merges before phase 14's investor-facing routes, which use its sessions and roles; no second sign-in scheme), while no plan editing index.mjs, store.mjs, README.md, roles.mjs or workspace.mjs runs; 14-07 after 13-08 merges, while 15-07 or 15-08 is not running; 14-09 after 15-07, 15-09, 13-05 and 13-11 merge; 14-12 after 13-08 and 15-07 merge, while no plan editing app.js runs; 14-10 after the guide-trim quick task merges and leaves at least 661 sponsor-guide bytes free (C-13: the cap is not raised; otherwise the orchestrator decides again). Investors read and write messages signed in through phase 15 (the inbox link of C-02 is replaced by phase 15's sign-in); prospects, who have no accounts, open a room with a personal link (90 days, revocable). Nothing is deleted; both records export with a chain check; legal sentences say "To be confirmed". 14-11 ends with the owner's iPhone check; nothing is called ready before the owner has checked it.

Plans:
- [ ] 14-01-PLAN.md — The message record as pure functions: threads per investor and offering, append-only messages with corrections, the hash chain and verify, broadcasts, read status, attachment and screening rules, one notice per unread thread per hour, the record export; the phase gate gate14.sh (MS-01, MS-02, MS-03, MS-04, MS-08, MS-09) (wave 1)
- [ ] 14-02-PLAN.md — The data room as pure functions and the one watermark stamp: rooms, NDA versions and assents, documents hidden never removed, prospects with the 506(b) relationship record, views, indications kept apart from capital, the invitation draft, the room record (MS-08, MS-10, MS-11, MS-12, MS-13, MS-14) (wave 1)
- [ ] 14-03-PLAN.md — The server's message record, not yet mounted: sealed, scoped, append-only threads, messages and events, updates for the 60-second merge, limits, screening and notices decided on an authorized context (MS-01, MS-02, MS-06, MS-07, MS-09) (wave 1)
- [ ] 14-04-PLAN.md — The two Messages pages in the preview and their wiring (menus, counts, Notifications), broadcast, attachments drawn in the page, screening, corrections, simulated notices; the first full gate (MS-02, MS-03, MS-04, MS-05, MS-06, MS-09, MS-16) (wave 2)
- [ ] 14-05-PLAN.md — The server's data room, not yet mounted: the 506(b) refusal, personal links, NDA before documents (click or e-signed), stamping per prospect on the server, views, indications, questions, the 25 MB stamp measured (MS-11, MS-12, MS-13, MS-14, MS-15) (wave 2)
- [ ] 14-06-PLAN.md — The Data room page and the prospect's room page in the preview: the 506(b) form, NDA, stamped documents drawn in the page, views, indications and the pipeline, Invite to subscribe, questions (MS-10, MS-11, MS-12, MS-13, MS-14, MS-16) (wave 3)
- [ ] 14-07-PLAN.md — The e-signed NDA through the built-in e-signature (a prospect is never an investor) and the 506(b) wording of the offering sign-up link (MS-11, MS-12, MS-16) (wave 4)
- [ ] 14-08-PLAN.md — Both server modules mounted on phase 15's sign-in and roles, room links for prospects, the workspace's message and room sections append-only, notices through phase 13's mailer and sent log, README (MS-06, MS-07, MS-15, MS-16) (wave 3)
- [ ] 14-09-PLAN.md — Messages on real devices: the console through the server with its 60-second merge, the investor's Messages page signed in on their own phone, the preview's notices rendered and marked simulated (MS-03, MS-04, MS-05, MS-06, MS-07, MS-09) (wave 4)
- [ ] 14-10-PLAN.md — "Download the message record" and "Download the data room record" on screen; the four guide entries within budget after the guide trim (MS-08, MS-16) (wave 6)
- [ ] 14-11-PLAN.md — Proof and the owner's check: HONEST 14, the gate lines, the full reference gate and gate14.sh on the merged tree, the preview built and the owner's path walked; checkpoint: the owner's iPhone (MS-05, MS-06, MS-08, MS-16) (wave 7, not autonomous)
- [ ] 14-12-PLAN.md — The data room on real devices: the console through the server, the prospect's link on their own phone (NDA click or e-signed, stamped documents, views, interest, questions), revoked links, the preview's room notices rendered (MS-11, MS-12, MS-13, MS-14, MS-15) (wave 5)
- [ ] 14-13-PLAN.md — The four notice emails in phase 13's renderer with goldens (message_notice, message_received, room_invite, room_activity), nothing private in any (MS-06, MS-16) (wave 1)

### Phase 15: Security

**Goal:** Two-factor sign-in, roles and permissions, an audit log, session protection, encryption of taxpayer and bank numbers at rest with backups, data minimization, a working password reset, a public security page and a responsible-disclosure page; honest claims only (no SOC 2 yet). Nothing is called ready before the owner has checked it.
**Requirements**: SE-01, SE-02, SE-03, SE-04, SE-05, SE-06, SE-07, SE-08, SE-09, SE-10, SE-11, SE-12, SE-13, SE-14, SE-15 (defined in 15-RESEARCH.md section 8.1; built on the owner's decisions D-01 to D-03 and the choices C-02 to C-16 of 15-CONTEXT.md)
**Depends on:** Phase 13 (13-01, 13-11 and 13-03 before 15-14: the password reset and team invitation messages and the mail path; 13-08 before 15-07, 15-09 and 15-16: app.js, diy.js and portal.js)
**Plans:** 20 plans

Waves: 1 = 15-01, 15-02, 15-03, 15-12, 15-13 · 2 = 15-04, 15-05 · 3 = 15-06, 15-14 · 4 = 15-15, 15-17 · 5 = 15-07, 15-18 · 6 = 15-08, 15-16 · 7 = 15-09, 15-20 · 8 = 15-10, 15-19 · 9 = 15-11. Ids are not the order: 15-12 to 15-20 were split out of the research's eleven plans so each fits one executor (15-01, 15-04 and 15-05 keep the meaning phase 14 relies on). Plans in one wave share no file. Waits on other phases: 15-14 starts after 13-01, 13-11 and 13-03 merge and while no plan editing assets/js/emails.js runs (phase 14's 14-13 waits for 15-14, not 15-04, for that file); 15-07, 15-09 and 15-16 after 13-08 merges; every plan editing server/index.mjs (15-01, 15-05, 15-06, 15-15, 15-18, 15-20), server/lib/store.mjs (15-03), server/README.md (15-03, 15-05, 15-06, 15-20), server/lib/invitations.mjs (15-05, 15-14), console.js (15-08), portal.js (15-09, 15-10), diy.js (15-16, 15-10), the pages (15-07, 15-17, 15-10) or the help guide (15-07, 15-16, 15-09, 15-10) runs only while no other phase's plan editing the same file runs (13-03, 13-04, 13-05, 13-06, 13-09, 13-10, 13-12, 14-04, 14-07, 14-08, 14-10, 14-12, the guide-trim task; each plan's header names them); 15-10 after the guide-trim task. Phase 14 waits on this phase (C-15): 14-08 after 15-01, 15-04, 15-05 and 15-06 (it then adds ROUTES lines in server/lib/roles.mjs and SECTIONS lines in server/lib/workspace.mjs, lines only); 14-09 and 14-12 after 15-07 and 15-09. 15-19 (the desktop QR code) waits for the owner's check of the package; nothing else waits for it. Built and proven against local stand-ins (no account, no key); the live reset email waits for 13-10's owner checkpoint; the security contact address stays "To be confirmed" until the owner gives it (C-13). Nothing is called ready before the owner has checked it on his iPhone (15-11).

Plans:
- [ ] 15-01-PLAN.md — Server sign-in core: people with scrypt passwords, the session cookie, sign-up that makes the firm and its Owner, sign-in stages, lockout and limits, the open server closed once anyone exists, the CSRF rule; POST /v1/invite/login routed to sign-in (SE-01, SE-09; D-02, C-07, C-08) (wave 1)
- [ ] 15-02-PLAN.md — The two-step code module (assets/js/totp.js, RFC 6238 and 4226 values, no replay, recovery codes, the preview's fallback HMAC) proven in the sandboxed frame in Chromium and WebKit; the phase gate gate15.sh (SE-02, SE-13, SE-14, SE-15) (wave 1)
- [ ] 15-03-PLAN.md — Keys and backups: several previous keys, the re-seal tool, the backup tool (create, verify, restore, prune) with its own BACKUP_KEY, the last write kept, the operator's README section (SE-10, SE-11; C-05, C-06) (wave 1)
- [ ] 15-12-PLAN.md — The one permission table for server and browser (assets/js/roles.js: five roles, ten permissions, pages) and the server's hash-chained change log (server/lib/auditlog.mjs) (SE-05, SE-08) (wave 1)
- [ ] 15-13-PLAN.md — The server serves the portal's pages from a fixed list (one origin), with a content security policy built from what the pages load, and builds security.txt from its settings (SE-09, SE-12, SE-14; C-07) (wave 1)
- [ ] 15-04-PLAN.md — Two-step on the server: set-up, the code at every console sign-in, recovery codes, resets by the firm and the operator, investors' optional two-step and the Owner's rule, investors' own sign-in at the onboarding login step (POST /v1/invite/login), the sessions list (SE-02, SE-03, SE-09; C-03) (wave 2)
- [ ] 15-05-PLAN.md — Roles on every server route (ROUTES with who team, investor, link, public or operator, the route walk, the guard, refusals in the change log), tokens for automation only once a firm has people, the Team routes (invite, accept, roles, remove, Accountant end date, transfer, investor access invitations), the change log routes (SE-05, SE-08, SE-11; C-09, C-10, C-11) (wave 2)
- [ ] 15-06-PLAN.md — The workspace held sealed on the server: versions, the SECTIONS table by role, the bank rule with a fresh sign-in, masking, the log that only grows, sealed files, no full taxpayer number; pages, security.txt and health mounted (SE-07, SE-09, SE-11, SE-12; C-04) (wave 3)
- [ ] 15-14-PLAN.md — The password reset by email (one answer for every address, 30 minutes, two-step not skipped, no readable link anywhere), password change, the Owner's email confirmation before investors are invited, security notices, team and investor access invitations emailed (SE-01, SE-04, SE-11, SE-14; C-16) (wave 3)
- [ ] 15-15-PLAN.md — The signed-in investor's own part of the workspace on the server (projection proven enough for every investor page, only the investor's own changes, the own bank account with a fresh sign-in and a notice, the co-investor's "Tax form on file", the firm's brand before sign-in) (SE-03, SE-07, SE-11; D-03) (wave 4)
- [ ] 15-17-PLAN.md — The console on a served page works from the server's workspace: loaded after sign-in, saved with its version, files on the server, no token or workspace in browser storage, refusals and conflicts shown truthfully; the preview and the managed edition unchanged (SE-07, SE-11, SE-13; W-03) (wave 4)
- [ ] 15-07-PLAN.md — The sign-in screens and the boot gate: sign-in, the code, two-step set-up with the typed key, recovery codes, the reset, invitation and confirmation pages, the person bar; the same on the device in the preview with the demo line (SE-01, SE-02, SE-04, SE-13, SE-14) (wave 5)
- [ ] 15-18-PLAN.md — HTTP hardening: security headers on every answer, CORS with no wildcard and no credentials, the proxy's real address, counters that evict, and every console and investor page proven under the page policy in Chromium and WebKit (SE-09, SE-14; W-04 to W-07) (wave 5)
- [ ] 15-08-PLAN.md — The console by role: five roles from the table, menus and read-only pages, every action guarded in one dispatcher with the table's sentence, bank numbers masked for roles without pay, the investor's portal sign-in invitation on the record; managed edition byte-identical (SE-05, SE-06, SE-13) (wave 6)
- [ ] 15-16-PLAN.md — The Sign-in and security page (password, two-step, recovery codes, sessions, the Owner's investor rule), the idle prompt, sign-up through the server into two-step, the Team page with five roles through the server, every hint true (SE-01, SE-02, SE-05, SE-09, SE-13; W-09, W-10) (wave 6)
- [ ] 15-09-PLAN.md — Investors' sign-in through the server with no prefilled password, the reset request, the Account page's two-step and password rows, the onboarding login step creating the investor's sign-in, the co-investor's "Tax form on file", the preview honest (SE-03, SE-04, SE-11, SE-13, SE-14; W-08, W-10, D-03) (wave 7)
- [ ] 15-20-PLAN.md — The Owner's export of all of the firm's data and closing the portal, 30 days to reopen, then deletion of the firm's data with the platform's billing and filing records kept (SE-05, SE-11) (wave 7)
- [ ] 15-10-PLAN.md — The public security page and responsible-disclosure page from one facts file, each claim tied to its test, banned claims refused, the investors' firm-branded Security page, security.txt written once the owner gives the contact, the guide entries within their limits (SE-12, SE-14; C-12, C-13) (wave 8)
- [ ] 15-19-PLAN.md — The desktop QR code on the two-step set-up screen, vendored only after the owner's check of the package (SE-02, SE-14) (wave 8, not autonomous)
- [ ] 15-11-PLAN.md — Proof and the owner's check: the honesty and white-label sweep, four reference-gate lines, the full gate on the merged tree, a local server run of every control pasted for him, the preview built and walked; checkpoint: his iPhone, the security contact address and domain (SE-13, SE-14, SE-15) (wave 9, not autonomous)

### Phase 16: NACHA/ACH upgrades and the $0 money path

**Goal:** The NACHA file builder fixed (holidays for any year, file ID modifier, SEC types, same-day limit warning), pre-notes, international payments (IAT or wire), and bank return and notification-of-change files read back and matched to investors; the sponsor uploads files to its own bank, no paid provider, Carrow & Vale never holds funds. Nothing is called ready before the owner has checked it.
**Requirements**: AC-01, AC-02, AC-03, AC-04, AC-05, AC-06, AC-07, AC-08, AC-09, AC-10, AC-11, AC-12, AC-13, AC-14, AC-15 (defined in 16-RESEARCH.md, "Phase Requirements"), AC-16 (redemption payment files, added at planning for the owner's D-06; defined in 16-07-PLAN.md); each traces to an owner decision D-01 to D-06 or an orchestrator choice C-01 to C-16 of 16-CONTEXT.md
**Depends on:** Phase 10 (net payments after withholding), Phase 11 (bank reconciliation)
**Plans:** 14 plans

Waves: 1 = 16-01, 16-02, 16-03, 16-04 · 2 = 16-05, 16-06, 16-07 · 3 = 16-08, 16-09, 16-10 · 4 = 16-11, 16-12 · 5 = 16-13 · 6 = 16-14. Plans in one wave share no file. F-7 (a second file for a paid distribution) and F-13 (banks' routing numbers in fixtures and sample data, mobile/src/core/tenants.js included) are fixed in wave 1 (16-02, 16-03). 16-01 builds the phase gate gate16.sh and makes the independent reader (moov-io/ach achcli v1.69.1, checks only, never shipped) reproducible by download at that exact version through Go's checksum database with the pinned module hash; without it every phase 16 check and the gate fail, never skip into a pass. Every change to nacha.js or data.js regenerates the mobile copies (F-18). Waits on other phases: the plans editing console.js (16-02, 16-09, 16-12) wait while 08-09, 08-18, 08-20, 11-13, 11-16, 12-06, 13-06, 13-09, 14-04 or 15-08 runs; the pages (16-02, 16-11) while 11-13, 11-16, 12-06, 13-05, 13-09, 14-04 or 15-07 runs; 16-03 while 11-14, 13-01, 13-06 or 13-09 runs; 16-10 while 08-09, 08-10, 08-20, 13-08, 14-04, 15-09 or 15-10 runs; 16-12's operations.js while 11-18, 13-06 or 15-06 runs; 16-13's guide and reference gate while a guide plan (08-09, 08-18, 08-20, 10-11, 11-13, 11-15, 11-16, 12-06, 12-08, 13-09, 13-10, 14-10, 15-10, the guide-trim task) or 12-09, 13-10, 14-11 or 15-11 runs. Phase 11's bank screens: 16-11 starts after 11-15 merges (its CSV layout form; 16-14's walk reconciles the return credit in its bank section). Phase 13's email notices: returned-payment and bank-change notices reach the investor's portal Notices now (C-16); 16-11 hands them to phase 13's dispatch (13-11) when present, proven against a stand-in, and 16-14's walk records the real path once 13-06 and 13-11 are merged. Phase 15's roles (15-CONTEXT C-10, Owner and Admin release payments): every payment release in phase 16 goes through one test, NS.achRecord.canPay() (today the admin; 15-08 points it at the pay permission); phase 16 adds no top-level workspace key (achLog, runs, requests, investors' payment, tenant.ach and notices only). 16-14 waits for the owner: his iPhone check, his bank's ACH guide and a masked return report from his bank ("To be confirmed" until they arrive). No paid provider (D-02), no ACH debits for capital calls (D-05) and no IAT files (D-04) at launch. Nothing is called ready before the owner has checked it.

Plans:
- [ ] 16-01-PLAN.md — The independent reader made reproducible (achcli v1.69.1 by exact version and checksum), the shared check helpers, the phase gate gate16.sh, and banking days for any year by rule, proven against the old table and an independent calendar (AC-01, AC-14) (wave 1)
- [ ] 16-02-PLAN.md — One file per payment: the sent file's record on the run (trace, amount, last four), History shows it instead of a new file, "Build again" only with a reason, file IDs used only on download or copy, Download and Copy closed while a check is red; both editions (AC-02, AC-05, AC-06) (wave 1)
- [ ] 16-03-PLAN.md — Fixture hygiene: every bank-issued routing number in fixtures, checks, the server test and sample data moved to a prefix no bank has (check digit and last digits kept), the mobile copies regenerated, the sample packages proven identical but for the swap (AC-13, AC-14) (wave 1)
- [ ] 16-04-PLAN.md — The books for a returned payment: cash back in and owed again (2000; a redemption's in 2200), cleared when paid again, gross, withheld and net untouched, the statement's return credit matched by phase 11's reconciliation (AC-10) (wave 1)
- [ ] 16-05-PLAN.md — The builder's refusals and warnings: the file ID checked, an entry with no SEC type left out with its reason, the dated same-day limit warning, settlement account, company ID and reserved descriptions, pre-note entries at $0, every check block, warn or ok (AC-02 to AC-05, AC-07, AC-14) (wave 2)
- [ ] 16-06-PLAN.md — The return and notice-of-change reader: NACHA addenda 99 and 98, a CSV report through a confirmed column map, one by hand; the codes in plain words; refusals in one sentence; fixtures synthesized from the portal's own files and read by the independent reader (AC-08, AC-14) (wave 2)
- [ ] 16-07-PLAN.md — The payee rules: account states and pre-notes with the three-banking-day wait, the entries a file may hold and every hold with its reason, international wire details (BIC, IBAN), the Wires list and Mark sent, each line's status, redemption payees (AC-03, AC-07, AC-11, AC-12, AC-16) (wave 2)
- [ ] 16-08-PLAN.md — Returns and changes matched and applied: by the bank's trace first, else one candidate a person confirms, never two; once only; the line, request and account changed by the code; a bank change only after an admin confirms, then a pre-note; the investor's notice (AC-09, AC-10, AC-14) (wave 3)
- [ ] 16-09-PLAN.md — The console's file and pre-note screens: held investors listed with reasons and dates, the pre-notes panel and file on ACH origination, the settlement account, company ID and description checks, the hook for the Returns screen (AC-02, AC-03, AC-05, AC-07, AC-12, AC-14) (wave 3)
- [ ] 16-10-PLAN.md — The investor's side: "International wire" in the bank step, new details pre-noted, "Returned by your bank" with the Account prompt, "Paid by wire"; the managed edition's onboarding slices untouched (AC-11, AC-12, AC-14) (wave 3)
- [ ] 16-11-PLAN.md — The Returns screen: upload the bank's file or CSV, matched items in words, apply, an admin confirms bank changes, "Owed again" paid by check, wire or a new file, the notice handed to phase 13's email when present (AC-08, AC-09, AC-11, AC-14) (wave 4)
- [ ] 16-12-PLAN.md — Redemption payment files on the Investor requests page with each payment recorded truthfully, and the Wires list on Distributions with copy, download and Mark sent (AC-05, AC-12, AC-14, AC-16) (wave 4)
- [ ] 16-13-PLAN.md — The guide's lines inside the caps, the leak and white-label scans over everything phase 16 writes, phase 16's checks in the reference gate, the mobile copies in step, the full gate on the merged tree, the preview built (AC-14, AC-15) (wave 5)
- [ ] 16-14-PLAN.md — The owner's path walked at phone size and written down failures first; checkpoint: the owner's iPhone check; his bank's ACH guide and masked return report applied when they arrive (AC-07 to AC-12, AC-14, AC-16) (wave 6, not autonomous)

### Phase 17: CRM connection (HubSpot)

**Goal:** A sponsor connects its own HubSpot account from the console's Integrations page: each investor becomes or matches a HubSpot contact, each commitment a deal, and onboarding progress (invited, signed, accredited, funded) keeps those records up to date; a lead in HubSpot can be invited to an offering from the console. Through the integration server's provider-neutral connectors; investors never see the CRM; no taxpayer or bank number ever leaves for the CRM. Nothing is called ready before the owner has checked it.
**Requirements**: defined in 17-RESEARCH.md
**Depends on:** Phase 13 (sending and the sent log), Phase 15 (roles, server-held data), Phase 16 (built after it, owner's decision)
**Plans:** to be planned

### Phase 18: UI overhaul (the regal look)

**Goal:** Every screen (sponsor console in both editions, investor portal, onboarding, e-signature, report builder, sign-in, dialogs) gets one new design: the classy, regal look of a Wall Street investment bank, from a firm that is financial services first. Layout may move (the help assistant becomes an "Ask me anything" search field top right; Offerings and Offering intake become one page); no process, rule, data or function changes; white label kept (sponsor's brand on the regal frame, never Carrow & Vale). Nothing is called ready before the owner has checked it.
**Requirements**: UI-01 to UI-12, defined here at planning from 18-UI-SPEC.md (no 18-RESEARCH.md was written; the UI-SPEC is the research) and traced to the owner's decisions D-01 to D-17 and C-01 of 18-CONTEXT.md: UI-01 one new design (tokens, the panel system, the components of §7) on every screen and dialog of both editions (D-03, D-06, D-09, D-13 to D-15, D-17); UI-02 Brygada 1918, Ysabeau Office and Ysabeau SC served from the portal's own origin with every subset, and the new standard type pair (D-14, C6, Q4); UI-03 the console frame: navy top bar holding Ask me anything and the bell, sticky rail, three phone rows (§6.1, C1); UI-04 the investor frame: masthead, tab row with Ask me anything at its right, the magnifier and Menu on phones, no footer Help, the same entry in the invitation, activation and join headers (§6.2, D-16, C2); UI-05 the same help assistant with the same rules, limits and fail-soft lines, its field reading Ask me anything, none in the managed edition (D-04, C3); UI-06 Offerings and Offering intake on one page, both routes, roles unchanged, the help guide updated (D-05, C4, C5); UI-07 ledger tables, figures, phone statement blocks and charts re-treated with the same data, columns and chart types (D-09, §7.3, §7.4, §7.11); UI-08 the 24 sponsor marks, old keys mapped with stored data untouched, the picker's labels, brand.js's mobile copy regenerated (D-10, C7); UI-09 white label and contrast-guarded sponsor colours (--brand-fill, the area rule, corner tokens; no Carrow & Vale, vendor or model name) (D-07); UI-10 D-02 made provable: SAME SCREENS shows each screen's words (apart from C1-C7, the merge and the chart rule) and actions identical between each plan's base tree and its tree, and every check family of §12 is updated deliberately, never loosened; UI-11 phone (390x844 touch) and desktop (1280) first-class with the accessibility floors (4.5:1, focus rings, 44px targets, reduced motion, the dark appearance) (§9, §10); UI-12 the owner's path walked failures first, the preview, the owner's iPhone check, nothing called ready before it
**Depends on:** 13-08, 15-14, 16-07, small-fixes-c merged first (owner D-08); own-fonts (fonts served from the portal's own origin); 13-09 and 13-06 (they edit console.js, tenants.js and the pages)
**Plans:** 12 plans

Waves: 1 = 18-01 · 2 = 18-02 · 3 = 18-03, 18-05 · 4 = 18-04, 18-06, 18-07 · 5 = 18-08, 18-09 · 6 = 18-10, 18-11 · 7 = 18-12 (18-04 moved after 18-03 at plan check, PC-18-04-1: its signing primaries use 18-03's --brand-fill). Plans in one wave share no file. The plan-check additions of 18-CONTEXT.md and the decisions C-02 to C-04 are written into each plan's own tasks, verify lines, files and waits. Every plan starts only after 13-08, 15-14, 16-07 and small-fixes-c have merged (D-08). own-fonts is not folded in: it merges first (it already waits for small-fixes-c and 13-09) and 18-02 adds the three new families as three rows of its build table, as the UI-SPEC says. 13-09 and 13-06 edit console.js, tenants.js and the pages, so every product plan (18-02 to 18-11) starts after both have merged (written into each depends_on); 18-01 changes no product file and may run beside them. Shared files, in order: console.js 18-03 (picker line) then 18-06 (frame) then 18-08 (merged page) then 18-10 (tables); console.css 18-02 then 18-03 then 18-06 then 18-08 then 18-10; portal.js 18-07 then 18-09; portal.css 18-02 then 18-07 then 18-09 then 18-11; diy.css 18-09 then 18-11; onboarding.js 18-09 then 18-11; help-chat.js and help-preview.js 18-06 then 18-09; real-firm.js 18-09 only; brand.js, tenants.js and their mobile copies 18-03 only; tokens.css, base.css, index.html, portal.html and diy.html 18-02 only; esign.css 18-04; reports.css 18-05; server/help/guide.md and the one routing line of intake.js 18-08 (not beside 13-10; C-02); phone-layout.js 18-02. console.js's intake step functions and the ik-read action stay byte-identical throughout (phase 01.4's intake-server.js hashes them). No phase 18 plan runs beside an open plan of another phase that edits one of its files (at planning: 14-04, 14-06, 14-07, 14-12, 15-07 to 15-10, 15-16, 15-17, 16-09 to 16-13 among them); a screen another phase adds after a phase 18 plan merges is built on phase 18's tokens and classes (C-04). Server tests: 622 on main at e1bf3c3 (605 at planning, before small-fixes-c, 15-14 and 13-08); every phase 18 plan adds 0 server tests, measures its start commit's count (floor 622) and its gate must read exactly `server tests N = base N + 0 declared` with that N (PC-18-01-2). Every plan closes with gate18.sh (the reference gate, phases 12 to 16, the server count, the PHONE LAYOUT desktop comparison against the base tree and the phase 18 checks, SAME SCREENS among them). 18-12 also runs SAME SCREENS against the tree before phase 18 as a pass/fail check (every difference an allowed rule or another phase's commit) and ends with the owner's iPhone check (not autonomous); nothing is called ready before it.

Plans:
- [ ] 18-01-PLAN.md — The proof tools: SAME SCREENS (every screen and the 34 dialogs, both editions, both sizes, base tree against plan tree, only C1-C7, the merge and the chart rule allowed; a self-test of each fault) and gate18.sh with its self-test (UI-10) (wave 1)
- [ ] 18-02-PLAN.md — The foundation: Brygada 1918, Ysabeau Office and Ysabeau SC from the portal's own origin (rows in own-fonts' build), the tokens of B's palette and A's type, the base CSS, the one complete panel with its underlay, and PHONE LAYOUT's deliberate phase 18 desktop entry (UI-01, UI-02, UI-10, UI-11) (wave 2)
- [ ] 18-03-PLAN.md — The sponsor's brand on the regal frame: the 24 marks with the old keys mapped, the contrast-guarded --brand-fill, the corner tokens, the new standard pair Brygada & Ysabeau, brand.js's and tenants.js's mobile copies (UI-08, UI-09, UI-02, UI-10) (wave 3)
- [ ] 18-04-PLAN.md — E-sign in the regal look: sender lists and envelopes, signer views and bar, the field editor's chrome, the signature dialog; field geometry unchanged to the half pixel; after 18-03 (UI-01, UI-07, UI-10, UI-11) (wave 4)
- [ ] 18-05-PLAN.md — The report builder in the regal look; generated files unchanged (UI-01, UI-10, UI-11) (wave 3)
- [ ] 18-06-PLAN.md — The console frame: navy top bar with Ask me anything and the bell, the sticky rail, the phone rows and strip, the managed edition and its bars; HELP CHAT's console parts (UI-03, UI-05, UI-01, UI-10, UI-11) (wave 4)
- [ ] 18-07-PLAN.md — The investor pages and sign-in: Home with the capital ladder and figure row, ledgers and phone statement blocks, the annotated Distributions chart, the garish-colour guard (UI-01, UI-07, UI-09, UI-10, UI-11) (wave 4)
- [ ] 18-08-PLAN.md — Offerings and Offering intake on one page (D-05, C4, C5), roles unchanged, the help guide and preview help data updated (UI-06, UI-10, UI-11) (wave 5)
- [ ] 18-09-PLAN.md — The investor frame: masthead and tab row with Ask me anything at its right, the magnifier and Menu on phones, no footer Help, the entry in the invitation, activation and join headers; HELP CHAT's investor parts (UI-04, UI-05, UI-09, UI-10, UI-11) (wave 5)
- [ ] 18-10-PLAN.md — Every console page: heads, figures, ledgers and statement blocks, the Setup agenda, forms, buttons, badges, Accounting, Tax documents, Filings, the Brand Studio preview (UI-01, UI-07, UI-09, UI-10, UI-11) (wave 6)
- [ ] 18-11-PLAN.md — Onboarding, invitations, the sign-up and join pages, all 34 dialogs and the toasts (UI-01, UI-09, UI-10, UI-11) (wave 6)
- [ ] 18-12-PLAN.md — The owner's path walked at 390 and 1280 failures first, sloplint and the §13 checklist, every §12 check family on the merged tree, the preview built and walked; checkpoint: the owner's iPhone check (UI-12 and all) (wave 7, not autonomous)

### Phase 19: Brand and investor overhaul

**Goal:** The sponsor's branding on the portal becomes encompassing and thorough (every custom option the research finds worth offering), and the investor side is overhauled to look nothing like it does now: a very professional, modern yet regal look with many more of the sponsor's own pictures. Owner's request of 2026-12-07, recorded verbatim in 19-CONTEXT.md.
**Requirements**: BR-01, BR-02, BR-03, BR-04, BR-05, BR-06, BR-07, BR-08, BR-09, BR-10, BR-11, BR-12, BR-13, BR-14, BR-15, BR-16, BR-17, BR-18, BR-19, BR-20, BR-21, BR-22, BR-23, BR-24, BR-25, BR-26, BR-27, BR-28, BR-29, BR-30 (19-UI-SPEC.md section 18)
**Depends on:** phase 18 (the regal look), its order to be settled with the owner
**Plans:** 43 plans in 8 waves; 41 to build (19-06 dropped by the orchestrator: not asked for by the owner; 19-16 and 19-22 superseded for the look by the ten layouts, 19-26 to 19-44, owner's order of 2026-12-08)

Plans:
- [ ] 19-01-PLAN.md — proof tools: lib19, SLOPLINT19, MANAGED SAME 19, SHOTS19 (W1)
- [ ] 19-02-PLAN.md — SAME SCREENS phase 19 rules, PHONE_LAYOUT_19 (W1)
- [ ] 19-03-PLAN.md — brand engine: directions, tokens, Q15, logo variants, Bona Nova, default B (W1)
- [ ] 19-04-PLAN.md — server picture store and serving, brand endpoint fields (W1)
- [ ] 19-05-PLAN.md — routes, permissions, page links, module contracts (W1)
- [ ] 19-07-PLAN.md — page model and server validation (W2)
- [ ] 19-08-PLAN.md — picture pipeline (W2)
- [ ] 19-09-PLAN.md — investor frame in both directions (W2)
- [ ] 19-10-PLAN.md — email header picture and accent (W2)
- [ ] 19-11-PLAN.md — Brand Studio shell, draft and Theme (W2)
- [ ] 19-24-PLAN.md — phase gate gate19.sh with self-test (W2)
- [ ] 19-12-PLAN.md — sign-in, served brand, invitations (W3)
- [ ] 19-13-PLAN.md — the 13 blocks and custom pages (W3)
- [ ] 19-14-PLAN.md — Brand assets: logo, color, pictures (W3)
- [ ] 19-15-PLAN.md — See it across the portal, Preview as an investor (W3)
- [ ] 19-16-PLAN.md — investor Home, investments, offerings (superseded by 19-29, 19-43, 19-44 and 19-32 to 19-41)
- [ ] 19-19-PLAN.md — invitation, activation, join in the theme (W4)
- [ ] 19-17-PLAN.md — drag-and-drop page creator (W5)
- [ ] 19-20-PLAN.md — e-sign signer, data room, co-investor, tax link in the theme (W5)
- [ ] 19-22-PLAN.md — distributions, documents, updates, messages, account (superseded for the look by 19-43 and 19-44)
- [ ] 19-18-PLAN.md — Pages panels: templates, navigation, custom pages, sign-in, emails (W6)
- [ ] 19-21-PLAN.md — block settings, team, offering pictures (W6)
- [ ] 19-23-PLAN.md — help guide entries within the caps (W7)
- [ ] 19-25-PLAN.md — closing walk, gate, preview, owner's iPhone check (W8)

Ten investor layouts (owner, 2026-12-08: "create 10 different layouts in total and include them"):
- [ ] 19-26-PLAN.md — the ten layouts' data: tokens, defaults, server fields (W1)
- [ ] 19-27-PLAN.md — self-hosted type for the ten layouts (W1)
- [ ] 19-28-PLAN.md — SAME SCREENS words-and-figures guard for the layouts (W1)
- [ ] 19-29-PLAN.md — the Home engine, one file per layout (W2)
- [ ] 19-30-PLAN.md — the layout picker in the Brand Studio (W2)
- [ ] 19-43-PLAN.md — frame plumbing: body classes and header per layout (W3)
- [ ] 19-44-PLAN.md — every investor-frame page follows the layout, blocks between sections (W3)
- [ ] 19-32-PLAN.md — Private Office layout, mockup h (W4)
- [ ] 19-33-PLAN.md — Cinematic layout, mockup i (W4)
- [ ] 19-34-PLAN.md — Bento layout, mockup j (W4)
- [ ] 19-35-PLAN.md — Quarterly layout, mockup k (W4)
- [ ] 19-36-PLAN.md — Split Screen layout, mockup l (W4)
- [ ] 19-37-PLAN.md — Monolith layout, mockup m (W4)
- [ ] 19-38-PLAN.md — Atrium layout, mockup n (W4)
- [ ] 19-39-PLAN.md — Gallery layout, mockup o (W4)
- [ ] 19-40-PLAN.md — Night Desk layout, mockup p (W4)
- [ ] 19-41-PLAN.md — Timeline layout, mockup q (W4)
- [ ] 19-31-PLAN.md — retire looks A and B (W5)
- [ ] 19-42-PLAN.md — the ten layouts proved together, owner's walk (W7)
