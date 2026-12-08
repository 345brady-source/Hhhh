---
phase: 19-brand-and-investor-overhaul
plan: 08
subsystem: browser (the sponsor's pictures)
status: built; both verify blocks exit 0; owner check pending
requirements: [BR-07, BR-08, BR-25, BR-24]
provides:
  - "assets/js/pictures.js: NS.pictures accept, remove, list, get, usedIn, img, hydrate, url, quality, SLOTS, LIMITS"
  - ".planning/phases/19-brand-and-investor-overhaul/checks/pictures19.js: PICTURES19: PASS (parts run: 6)"
base commit: origin/wip/19-integ (in $O/base-commit.txt); server tests at start 686 pass, 0 fail; no server file changed (+0 as declared)
---

# 19-08 SUMMARY: the sponsor's pictures in the browser

Owner check pending. Nothing here is on a screen yet: the Brand Studio's picture panel (19-14) and the blocks (19-13)
call this module. Do not count it as finished until those screens use it and you have checked them on your iPhone.

## Failures and what was not run (first)
- **No verify fails on the final commit.**
- **SLOPLINT19: NOT RUN.** The Hallmark sloplint is not installed here. This plan touches no CSS file, so the plan does
  not ask for a sloplint line. The orchestrator runs it at merge.
- **WebKit: NOT RUN** (the check prints the NOTE line). HEIC is accepted only where the browser can open it, which means
  Safari. In Chromium the HEIC refusal sentence is proven. **Whether a real iPhone HEIC photo is accepted and redrawn is
  NOT proven here.** The owner's iPhone check has to cover it.
- **How "full" is decided (read this).** A picture is refused when the firm's stored total plus the new picture's two
  files would pass 100 MB. gps.jpg's two files come to 84,362 bytes. At exactly 99.90 MB that picture still fits, so
  the check's firm holds 99.94 MB. The sentence still says "99.9 MB", because the total is shown rounded to 0.1 MB, the
  same way the server rounds it.
- My first full run failed in 4 parts. All four were faults in the check, not in pictures.js:
  1. The check opened IndexedDB 'cvp-documents' with no version before the portal did. That made an empty database
     with no 'files' store, so nothing could be kept. The check now opens it the way operations.js does.
  2. The check read `naturalWidth` and got 1160. With a srcset, the browser divides the width by the chosen candidate's
     density. The check now decodes the file the src names, and that file is 2400 px wide.
  3. The check filed the published custom page under the key 'about'. Pages are keyed 'custom:about'.

## Verify lines, verbatim
RED (`$O/red-1.txt`, start tree plus the check):
```
FAIL accept gps: accepted as cover :: NS.pictures.accept is not there
FAIL accept wide: accepted as cover :: NS.pictures.accept is not there
FAIL accept webp: accepted as cover :: NS.pictures.accept is not there
FAIL accept after a reload the records are still in tenant.pictures :: []
FAIL refuse huge.jpg (20 MB + 1 byte): refused with "This picture is larger than 20 MB. ..." :: NS.pictures.accept is not there
(one FAIL line for each refusal case, the same reason)
FAIL quality soft.jpg (1300 px) is accepted as cover :: NS.pictures.accept is not there
FAIL served the Owner uploads gps.jpg as cover on the served portal :: NS.pictures.accept is not there
FAIL usedIn three pictures accepted :: [...NS.pictures.accept is not there x3]
FAIL remove two pictures accepted :: [...NS.pictures.accept is not there x2]
PICTURES19: FAIL (parts run: 6) - accept, refuse, quality, served, usedIn, remove
```
Task 1 (`<automated>` block as written): `PICTURES19: PASS (parts run: 5)`, exit 0.

Task 2 (`<automated>` block as written), exit 0:
```
==> t2.txt <==
PASS remove no script error in the browser
PASS remove no request outside the page's origin
PICTURES19: PASS (parts run: 6)

==> ms.txt <==
diy stand-in FAIL diy investor overview
PASS selftest the diy stand-in compared with --edition diy FAILs naming its screen
MANAGED SAME 19: PASS (parts run: 4)

==> w.txt <==
# skipped 0
# todo 0
# duration_ms 69.800993
```
(The "diy stand-in FAIL" line is the self-test's planted failure. It is supposed to fail. word.test.mjs: `# pass 1`, `# fail 0`.)
PICTURES19 run: 92 PASS lines, 0 FAIL, and `NOTE WebKit not run: ...` printed once.

## Measured (Chromium, generated pictures from lib19.pictures; nothing from the internet)
| input | stored picture | 800 px rendition |
|-------|----------------|------------------|
| gps.jpg 2600x1700, Exif with GPS and "CameraKit 9" | 2400x1569 JPEG, 65,502 bytes | 800x523, 18,860 bytes |
| wide.png 2400x1000 | 2400x1000 JPEG, 39,492 bytes | 800x333, 13,990 bytes |
| webp.webp 1800x1200 | 1800x1200 JPEG, 43,785 bytes (never enlarged) | 800x533, 18,571 bytes |

Each upload adds 220 to 233 bytes to the tenant JSON. Neither file has Exif or a "CameraKit" byte. Each file's id is
pic- + 16 hex of its own sha256, and the served server accepted both under that id. The upload request names the file
by its id, never by gps.jpg.

## What was built
- **accept(file, slot)** checks in this order: the 20 MB limit; the type, read from the first bytes (JPEG, PNG, WebP, or
  a HEIC-family ftyp brand; SVG and anything else is refused as the wrong type); decoding (a HEIC that will not decode
  gets the HEIC sentence); the slot's minimum; the redraw; the firm's 100 MB total. It then stores both files through
  NS.ops.files.put, pushes the record into tenant.pictures and saves with `NS.app.save(true)`. When a canvas of the full
  size cannot be drawn, it halves the size and tries again, up to 6 times. Uploading the same bytes again returns the
  record already there.
- **quality, usedIn, remove, list, get, url, img, hydrate** as the plan's must_haves say. usedIn searches the
  published and draft page blocks, offerings (including draft.offerings), tenant.team, signin.picture, email.header,
  draft.fields and ws.notices[].picture. It finds the id at any depth, so `pictures: [id]`, `[{ id }]` and a
  background picture are all found.

## Deviations (each is my own choice; the orchestrator should look at 1 to 4)
1. **Records have a `smallBytes` field.** The 19-05 data contract does not list it. The plan's action computes the firm
   total from "tenant.pictures' bytes + smallBytes", so it is stored. The server counts its own file sizes and ignores it.
2. **NS.ops.files.put gets a Blob made from the bytes, not a Uint8Array.** put() calls `blob.arrayBuffer()`, so a
   Uint8Array would be kept in memory only. The IndexedDB store itself keeps `{ type, bytes }`, never a Blob, and the
   check proves that for both files of all three pictures.
3. **Sign-in is measured on the long edge** (19-UI-SPEC §10.1: "1,200 px long edge"). Every other slot is measured by
   width. Email also needs 400 px of height. SLOTS.signin has `edge: 'long'` and SLOTS.email has `minH: 400`. The
   "too small" sentence reports the number that was measured.
4. **usedIn labels use only stored words** (the offering's name, the team member's name, the notice's subject, the page
   key). Where there are none, the label is the key itself ('signin', 'email'). I added no new copy. The `where` keys
   are 'page:<pageKey>', 'draft:<pageKey>', 'offering:<id>', 'team', 'signin', 'email', 'notice:<id>'.
5. img() of an unknown id returns '', so there is nothing to draw. img('hero') draws tenant.home.hero with alt="", the
   way today's home banner does. In the preview, img() writes no src; hydrate adds the blob: URLs. On a served page,
   img() writes the URL and srcset itself, and hydrate fills only a data-pic img that has no src and has a record.
6. The check proves img() and hydrate() in the preview inside part accept, as well as on the served page, because the
   must_haves name both.
7. Commit trailers carry this session's link, which is the system's attribution, not the one in build-session.md.

## Commits (wip/19-08)
- 3459ba5 test(19-08): PICTURES19 check (RED: 6 of 6 parts fail on the start tree)
- 716d14b feat(19-08): NS.pictures accept, store, quality, usedIn, remove, img, hydrate
- (this SUMMARY)

## Screens
None. This plan draws no screen.
