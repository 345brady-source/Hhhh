---
phase: 19-brand-and-investor-overhaul
plan: 12
status: built; Task 1 and Task 2 verify exit 0; Task 3 verify exit 1 (pre-existing INVESTOR SIGNIN failures, SLOPLINT19 NOT RUN); owner check pending
requirements: [BR-19, BR-02, BR-17, BR-24, BR-25, BR-01]
base commit: 980631aa (origin/wip/19-integ: waves 1 and 2 except 19-11); server tests at start: 705 pass, 0 fail
---

# 19-12 SUMMARY: the sponsor's whole brand before sign-in

Owner check pending. Nothing here is ready until the owner has checked it on his iPhone (19-25).

## Failures and what was not run (first)
1. **INVESTOR SIGNIN: FAIL (parts run: 7) - two-step, preview. Pre-existing, not caused by this plan.** Both parts stop at
   `page.click('.pt-signout')` (investor-signin.js:340 and :562): 30 s timeout waiting for the old frame's Sign out link.
   Since 19-09 the self-serve investor frame draws Sign out as `a.ip-out` / `.pt-nav-out`, so `.pt-signout` is never on
   screen. The same two parts run on the start tree 980631a fail in exactly the same way:
   `INVESTOR SIGNIN: FAIL (parts run: 2) - two-step, preview` (scratchpad exec-19-12/si-base.txt). The other five parts pass
   on this tree. I did not change the clicks, because the plan allows no other change to that file and changing them would
   loosen a check. **Orchestrator decision needed:** re-point those two clicks at the 19-09 frame's Sign out link (19-09's owner).
2. **SLOPLINT19: NOT RUN (sloplint.mjs missing).** Hallmark is not installed in this container. The orchestrator runs it on
   assets/css/investor19.css; the sign-in section uses tokens only (no colour literal, spacing on --space-*).
3. **WebKit: NOT RUN.** SIGNIN19 prints the NOTE line once; Chromium with the iPhone 13 profile stands in.
4. Task 3's verify therefore exits 1, because of items 1 and 2. Every other line of it passes.

## Verify lines (verbatim)
Task 1 RED ($O/red-1.txt, the start tree's cleanFirm with the new tests):
```
not ok 1 - 1 cleanFirm keeps the type pair, corners, header colour, appearance and tagline only in their known values
not ok 2 - 2 the theme is kept key by key with the enums of 19-05 as corrected by 19-09
not ok 3 - 3 logoDark and logoMark follow the logo rule, at most 600 KB each
not ok 4 - 4 the header picture and the offering cover: JPEG data URLs only, at most 600 KB
not ok 5 - 5 the stored invitation returns the kept fields to the token holder
ok 6 - 6 a firm without the new fields cleans exactly as the start commit cleaned it
# pass 1
# fail 5
```
(Test 6 passes on the start tree by design: it is the golden made by that tree's cleanFirm.)

Task 1 verify, exit 0 (base-count.txt `# pass 705`; expected 711):
```
# pass 711
# fail 0
STATUS MATH: PASS (cases run: 13)
VERIFY1=0
```

Task 2 RED ($O/red-2.txt, signin19.js run in a worktree of 980631a):
```
SIGNIN19: FAIL (parts run: 6) - layout-a, layout-b, variants, phone, served, screens
```
(70 FAIL lines. The causes: no .ip-si / si-* classes; the picture hidden on phones; the served page shows no picture and has
no header colour; the signin.js screens have no ip-hc class.)

Task 2 verify, exit 0:
```
PASS screens screens: no page error
PASS screens screens: no request to another origin
SIGNIN19: PASS (parts run: 6)
VERIFY2=0
```
`NOTE WebKit not run: ...` appears exactly once.

Task 3 verify, exit 1:
```
SAME SCREENS: PASS (parts run: 3)
MANAGED SAME 19: PASS (parts run: 4)
SLOPLINT19: NOT RUN (sloplint.mjs missing)
SHOTS19: PASS (screens: 2)
INVESTOR SIGNIN: FAIL (parts run: 7) - two-step, preview
SERVED PORTAL: PASS (parts run: 2)
SIGNIN FLOW: PASS (parts run: 6)
VERIFY3=1
```
SAME SCREENS ran with P18_BASE_COMMIT=980631a. That covers 27 investor-desktop screens (the diy and managed sign-in among
them), investor-phone and flows-desktop (23 screens).

## Commits (wip/19-12)
- 7a5df39 test(19-12): invitation brand tests and the start commit's clean-firm golden (RED)
- eaf4379 feat(19-12): the firm's whole brand reaches served sign-in and server-opened invitations
- b3b53bc test(19-12): SIGNIN19 check, 6 parts (RED: all six fail on the start tree)
- 2835158 feat(19-12): the sign-in look in both directions, the sponsor's sign-in picture on every width
- 0f8c932 test(19-12): INVESTOR SIGNIN's platform-name checks also search img alt, aria-label and Lib.VENDORS
- docs(19-12): this SUMMARY

## What was built
- **server/lib/invitations.mjs cleanFirm** keeps `font` (the keys of brand.js FONTS, bonanova included), `radius`
  (sharp/soft/round), `nav` (light/brand/graphite), `appearance` (light/dark/auto) and `tagline` (up to 120 characters).
  `theme` is kept key by key: direction a/b, template, header rail/band/top/centered, nav as a string, phoneNav, density,
  buttons and gallery. `navItems` is kept as entries `{ route, label up to 24, shown: boolean }`. The footer keeps a layout
  of columns or single, and links that are https only, at most 4, labels up to 32. `logoDark` and `logoMark` follow the
  logo's rule (400 when not an image, 413 above 600 KB, the field named). `headerPicture` must be a JPEG data URL of at most
  600 KB. **cleanOffering** keeps `cover` under the same JPEG rule. Every other value is dropped silently.
- **assets/js/invitations.js**, self-serve only (`E.diy`; the managed console sends what it sent before):
  - firmOf adds the fields already in memory: font, radius, nav, appearance, tagline, theme, and logoDark and logoMark
    from tenant.logo.darkImage and markImage.
  - snapshot() sets `firm.headerPicture` from the first Hero picture of the published invitation page, and
    `offering.cover` from the offering's first picture. Each is read with `getFile(record.small || record.id)` and is
    sent only when the file is image/jpeg and its data URL is at most 600 KB.
  - The other firmOf callers are unchanged.
- **assets/js/onboarding.js**: `brandFromFirm(tenant, firm)` runs in the tenant built from an invitation. It is outside
  every MANAGED_SLICES slice (STATUS MATH passes). It copies those fields onto the tenant: the logos go to
  tenant.logo.darkImage and markImage, the header picture to `tenant.headerPicture`, and the cover to the offering's
  `cover`. Those are the names 19-19 reads.
- **assets/js/portal.js**:
  - siFirm applies every brand endpoint key over TENANT_TEMPLATE. pages.published comes from the endpoint, and home is
    the template's (no longer emptied).
  - The self-serve sign-in (the SELF() branch only; managedSignIn is untouched) has:
    - body classes through NS.frame.applyBody;
    - a header row in the header colour (`ip-hc-<nav>`), with the dark lockup on a dark header;
    - the picture placed by the published signin page's form variant (`si-left`/`si-right`/`si-above`), and the form on
      paper or a plate (`si-on-paper`/`si-on-plate`; defaults: A paper, B plate).
  - Which picture: tenant.signin.picture, else the published home's first Hero picture, else home.hero (the same order
    as the server's public picture line). In the preview it is drawn through NS.pictures.img; on the served page through
    `/v1/workspace/brand/picture?workspace=<id>`, with the alt text from the brand endpoint. When that picture cannot be
    read, the engraved ground is drawn instead.
  - The served page also shows the disclosure and the legal line.
  - `NS.signinFirm` is exposed so that signin.js can read the same firm.
- **assets/js/signin.js**: class tokens only (`ip-si ip-hc-<nav>` on `.sg-investor`, plus the body classes). No word,
  field or step changed.
- **assets/css/investor19.css**: a new sign-in section, ported from the mockups' SIGN_CSS with tokens only:
  - A: the picture 4:5 at 7fr. B: the picture 3:2, and the form on a plate in a graphite (`--band`) column.
  - The variants; phones show the picture above the form (A 3:2, B 4:3; portal.css:651 hid it); dark through the tokens.
  - The primary button is 48px tall. The support email line is 44px tall on phones.
  - On the header colour: the signin.js screens' "Sign out" button, and the hover states.
- **investor-signin.js** (BR-27): the platform-name checks of the code, request and new-password screens, and judge(),
  now also search every img alt and every aria-label, using Lib.VENDORS beside /Carrow/. A 'Phase 19 (19-12)' comment
  at the top. No part added or removed.

## Measured
- Ashwell Ridge (preview): `firmOf` JSON 810 bytes with the new fields (font franklin, radius, nav, appearance, tagline;
  no theme stored).
- Header picture or offering cover as a data URL of the 800 px rendition (lib19 generated pictures):

  | picture | data URL |
  |---|---|
  | gps.jpg | 25,171 characters |
  | wide.png | 18,679 characters |
  | webp.webp | 24,787 characters |
  | soft.jpg | 33,375 characters |

  All are far under the 600 KB cap. Ashwell Ridge ships no pictures, so its snapshot carries none until the sponsor
  uploads them.
- Served sign-in (SIGNIN19 served part): --font-display, --radius-panel and the header background are equal before and
  after the investor signs in. Exactly 1 picture request, to /v1/workspace/brand/picture. No other origin.

## Deviations and choices (recorded)
- Owner Q8, the planner's choice (as the plan states): the sign-in picture is the only public picture. Invitation pages
  carry their header picture and offering cover in the snapshot, as JPEG data URLs of the 800 px rendition, at most
  600 KB each. No new public picture line was added.
- These choices were mine:
  - A tagline over 120 characters is dropped, not cut.
  - navItems and footer labels are cut to 24 and 32 characters, as the brand endpoint's themeOf cuts them.
  - The theme also keeps the other lookOf strings (direction, template, phoneNav, density, buttons, gallery).
- The firmOf additions and the snapshot pictures are self-serve only (`NS.EDITION.diy`), so the managed console's
  invitations do not change (BR-01).
- The support email stays text, not a link: BR-17 allows no new link. The 44px phone floor is measured on its line
  (`.si-mail`).
- The served sign-in footer has no Security link, because there is no session to open it.
- The "above" variant's picture is 5:2 (the plan gives no ratio). On desktop the picture is sticky. In B, the paper under
  the 3:2 picture stays visible beside the taller graphite column.
- Commit trailers name this session (session_01XxJmbfk9...), not the session URL written in build-session.md.

## Screenshots for the owner
- SHOTS19: scratchpad exec-19-12/shots19/: signin-a-desktop, signin-a-phone, signin-b-desktop, signin-b-phone,
  invite-a-desktop, invite-a-phone, invite-b-desktop, invite-b-phone (each also -full).
- SIGNIN19: scratchpad exec-19-12/checks-out/signin19/:
  - the sign-in in each direction: a-signin and b-signin at 1280, 1440, 390 and 375;
  - the variants: right-paper and above-plate, in A and B;
  - the served page: served-signin-1280;
  - the signin.js screens: reset request, reset link not valid, invitation link not valid, two-step code, two-step set-up.

Owner check pending.
