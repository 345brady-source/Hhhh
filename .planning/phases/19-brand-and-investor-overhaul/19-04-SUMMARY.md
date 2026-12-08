---
phase: 19-brand-and-investor-overhaul
plan: 04
subsystem: server (pictures, brand endpoint, investor part)
status: complete (owner check pending)
requirements: [BR-07, BR-09, BR-19, BR-25, BR-28]
requires: []
provides:
  - "PUT /v1/workspace/files/pic-<16 hex>: 'configure', JPEG/PNG magic, no Exif/text chunks, id = pic- + sha256[0..16], 8 MB a file, 100 MB a firm"
  - "GET /v1/workspace/pictures/:id (console 'view'; investor only ids tenant.pictures lists, as id or small)"
  - "GET /v1/workspace/brand/picture?workspace=<id> (public, sign-in picture only, Q8)"
  - "GET /v1/workspace/brand: tagline, legalName, disclaimer, font, radius, nav, appearance, theme, signin.hasPicture/pictureAlt, pages.published.signin"
  - "workspaces.pictureBytes(workspaceId, id) -> { bytes, type } | null (for 19-10)"
  - "investor-view.js CONSOLE_ONLY_TENANT = ['ach', 'auditor', 'draft']"
key-files:
  created: [server/test/pictures.test.mjs]
  modified: [server/lib/workspace.mjs, server/index.mjs, server/lib/roles.mjs, assets/js/investor-view.js, server/test/workspace-investor.test.mjs]
plan_head_before: a47c2ba3
---

# 19-04 SUMMARY: the sponsor's pictures on the server

## Failures first
- **None outstanding.** Both verify blocks exit 0 on the final commit.
- On the way:
  1. The first full-suite run had **1 failure**: `brand` in `server/test/workspace-investor.test.mjs` (15-15). It asserts the brand
     endpoint's exact key list and its `signin` object; BR-19 adds keys by design. Fixed with the smallest change (two
     assertions name the new keys). This file is outside the plan's file list (build-session rule: a check broken only by
     the plan's intended change).
  2. The first WORKSPACE SERVER run gave **FAIL (parts run: 7) - preview-same**: `Error: no base tree: set P15_BASE or write
     the base commit to .../exec-15-17/base-commit.txt`. The part needs a base tree and this new machine has none. I re-ran it with
     `P15_BASE` = diy.html, index.html and assets/ of this plan's base commit a47c2ba3: **PASS (parts run: 7)**. The final verify
     ran with that `P15_BASE`.
  3. My first test JPEG (base64 pasted by hand) lost 3 bytes and did not decode. The tests still passed, because the server reads
     only the magic numbers and segments. I replaced it with a 633-byte 2x2 baseline JPEG written into the file by script and
     checked that Pillow decodes it. The first Exif stand-in was malformed TIFF. It is now a well-formed APP1 Exif (Pillow reads
     Software "CameraKit 9" and a GPS IFD). The PNGs built in the test decode too (Pillow).
- **NOT RUN: managed-same19.js.** `.planning/phases/19-brand-and-investor-overhaul/checks/` does not exist yet, because a wave-1
  sibling plan writes it. This plan's own verify checks that index.html is unchanged against the base commit, and it is.

## Verify lines (verbatim, final run on e4b6c49e)
Task 1:
```
# tests 10
# suites 0
# pass 10
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 9316.468061
VERIFY 1: exit 0
```
Task 2 (base-count.txt `# pass 676`; expected 686):
```
# tests 686
# suites 0
# pass 686
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 81469.065064
INVESTOR SIGNIN: PASS (parts run: 7)
SERVED PORTAL: PASS (parts run: 2)
WORKSPACE SERVER: PASS (parts run: 7)
VERIFY 2: exit 0
```
word.test.mjs (white label): `# pass 1` `# fail 0`.

RED (red-1.txt, before any route existed):
```
not ok 1 - 1 the Owner uploads a JPEG and reads it inline
not ok 2 - 2 Staff cannot upload a picture
not ok 3 - 3 camera and location data are refused
not ok 4 - 4 only JPEG or PNG bytes under their own content id
not ok 5 - 5 at most 8 MB a picture and 100 MB a firm
not ok 6 - 6 an investor reads the firm's listed pictures only
ok 7 - 7 another firm's investor or person reads none of them
not ok 8 - 8 only the sign-in picture is public
not ok 9 - 9 the brand endpoint carries the sign-in look and nothing private
not ok 10 - 10 the draft never reaches an investor
# pass 1
# fail 9
```
Test 7 passed in RED because the route did not exist yet, so every request got 404, which is the answer test 7 expects.

## The ten tests (server/test/pictures.test.mjs, `// gate: tests 10`)
1. the Owner uploads a JPEG and reads it inline (and a PNG; a non-picture file and an unknown id answer 404 on the picture line)
2. Staff cannot upload a picture (403 REFUSALS.configure). An Admin can, a Read-only person reads with 'view', and Staff still store other files.
3. camera and location data are refused (JPEG APP1 Exif; PNG tEXt, iTXt, zTXt, eXIf: 400 code 'exif'; nothing stored)
4. only JPEG or PNG bytes under their own content id (SVG and HTML: 400 code 'type'; wrong or upper-case id: 400 code 'id')
5. at most 8 MB a picture and 100 MB a firm (8 MB + 1: 413; 12 x 8 MB stored, the same picture again costs nothing, the next one: 413 code 'storage-full', used, the §14 sentence)
6. an investor reads the firm's listed pictures only (id and small rendition 200; unlisted 404; no session 401)
7. another firm's investor or person reads none of them (404)
8. only the sign-in picture is public. Order: signin.picture, then the published home's first hero picture, then the reserved 'hero' (tenant.home.hero decoded), then home.hero when no home page is published. An SVG hero, none set or an unknown firm: 404. A named id in the request is ignored. Cache `public, max-age=3600`.
9. the brand endpoint carries the sign-in look and nothing private (no draft, ach, auditor, pictures, team, offerings, investors, home; no picture id; decorative gives pictureAlt '')
10. the draft never reaches an investor (the console still reads it)

## Headers measured on one picture response (GET /v1/workspace/pictures/pic-9d1fa9c91edc603b, Owner, 200)
```
cache-control: private, max-age=31536000, immutable
content-security-policy: default-src 'none'
content-type: image/jpeg
etag: "pic-9d1fa9c91edc603b"
x-content-type-options: nosniff
cross-origin-resource-policy: same-site   (server-wide, already there)
referrer-policy: no-referrer              (server-wide, already there)
```
No Content-Disposition is sent: the picture is inline, and the upload's file name is never stored for a pic- file (the stored name is the id, BR-25).

## Deviations and choices (recorded)
- **roles.mjs, 3 lines:** the route table answers 404 for any path it does not name, so the new paths need lines: `team GET
  WORKSPACE_PICTURE 'view'`, `investor GET WORKSPACE_PICTURE`, and `public GET /v1/workspace/brand/picture` with a reason. The pic-
  PUT stays on the existing file line ('operate'); 'configure' is checked inside workspace.mjs.
- **index.mjs:** the brand/picture line comes before the investor line, and the investor line's test excludes `/v1/workspace/brand*`.
  `/v1/workspace/pictures/` already passed that test.
- **Refusal sentences** come only from 19-UI-SPEC §14. Type, Exif and id refusals use "This file is not a picture the portal can use.
  Choose a JPG, PNG, WebP or HEIC file." **The over-8 MB refusal (413 code 'big') uses that same sentence**, because §14's
  "too large" sentence names 20 MB and would be false here. Only a client that skips the browser re-encode reaches it.
  Storage full fills {used} in MB to one decimal, for example "Your pictures use 96 MB of 100 MB. ...". The body's `used` is in bytes.
- **theme in the brand endpoint:** the stored strings direction, template, header, phoneNav, density, buttons and gallery, plus
  footer { layout, links (https only, at most 4, label at most 32) }. theme.nav is not sent: the plan says "strings and the footer
  links only", and the sign-in page has no navigation.
- **hasPicture** reflects tenant.signin.picture only, as the must-have says. The fallbacks (home hero) do not set it. 19-09 and
  19-18 should know this when they decide whether the served sign-in requests brand/picture.
- **logo** is cloned whole, as before. No key filter was added.
- **Removed before the end:** an If-None-Match → 304 branch I had added without the plan asking for it.
- **Commit trailers** carry this session's URL (session_01XxJmbiA2AtcaCCqJcdd1tr), not the one written in build-session.md.

## Commits (wip/19-04)
- 242318e2 test(19-04): pictures.test.mjs RED
- 30de7a90 feat(19-04): picture upload rules, inline picture line, public sign-in picture, brand fields, draft kept from investors
- f611388f test(19-04): a decodable baseline JPEG and a well-formed Exif segment
- bdcff795 test(19-04): 15-15's brand test names the brand fields BR-19 adds
- e4b6c49e fix(19-04): picture responses without an unrequested 304 branch; unused parameters removed

## Screens
None. This plan changes no screen; index.html is unchanged against the base commit.

## Owner check pending
Server-only plan. Nothing here is visible until 19-08 (the picture pipeline in the browser) and the sign-in and investor plans use
these routes. Nothing is called ready before the owner's iPhone check (19-25).
