---
phase: 19-brand-and-investor-overhaul
plan: 20
status: built; SURFACES19 7/7 on the final tree; every regression run here passes or fails identically on the start tree; SLOPLINT19 NOT RUN (orchestrator runs it); owner check pending
requirements: [BR-17, BR-02, BR-04, BR-11, BR-24, BR-25, BR-27, BR-01]
start: origin/wip/19-integ-w10 289d985e (orchestrator's base); server tests at start 715 pass, 0 fail (+0 declared; 715 after)
branch: wip/19-20
files:
  modified: [assets/js/dataroom-ui.js, assets/js/coinvestor.js, assets/js/taxlink.js, assets/css/flows19.css, assets/js/frame.js (deviation 2)]
  added: [.planning/phases/19-brand-and-investor-overhaul/checks/surfaces19.js]
  unchanged from the plan's list: [assets/js/esign.js (deviation 1), .planning/phases/18-ui-overhaul/checks/look-esign.js (nothing to re-base)]
  CSS files changed (for SLOPLINT19): assets/css/flows19.css
---

# 19-20 SUMMARY: the signer view, data room, co-investor page and tax link in the sponsor's theme

Owner check pending. Nothing here is ready until the owner has checked it on his iPhone (19-25).

## Failures and what was not run (first)

1. **SLOPLINT19: NOT RUN** (sloplint.mjs is not on this machine; the orchestrator runs `sloplint19.sh assets/css/flows19.css`).
   The one new rule (end of flows19.css) uses tokens only (no colour literal, no length), and states `:focus-visible` and
   `:active` with the same values. Its two selectors carry `:root:not([data-theme="light"])` / `:root[data-theme="dark"]`
   (specificity 0,8,1); they only set `color` and `text-decoration-color` from the layout's own `--lay-ink` / `--lay-accent`,
   so each layout's dark token block still decides the values. investor19.css is not touched.
2. **SAME SCREENS with P19_LAYOUT=quarterly: FAIL (parts run: 2) - investor-desktop, investor-phone. Pre-existing.** 3 lines,
   all on investor Home (`a base figure is missing: base "$701,312" plan "0 of 1"`). The start tree 289d985e gives the same
   3 lines (`$O/ss-quarterly-start.txt`). Not a screen of this plan. With P19_LAYOUT=office: PASS (parts run: 2).
3. **NDA ESIGN first run: FAIL - signup, managed** with `set P14_BASE (the base tree) or write exec-14-07/base-commit.txt`:
   a set-up gap, not a product failure. I wrote 14-07's own base (`base_commit: dee9a266`, 14-07-SUMMARY.md) to
   `$S/exec-14-07/base-commit.txt` (fetched; the clone is shallow). Then: `NDA ESIGN: PASS (parts run: 5)`; signup and
   managed also PASS on the start tree.
4. **A server gap found, not fixed (not this plan's file):** GET /v1/workspace/brand returns `theme.layout` but not
   `theme.nav` (server/lib/workspace.mjs THEME_WORDS), and the Brand Studio stores the Header color as `theme.nav`. So on a
   served page with no workspace (the served sign-in and now the tax link) a Studio-set Header color is lost; only the older
   top-level `nav` arrives. SURFACES19's served case stores the top-level `nav`, as SIGNIN19 does. Fix: add 'nav' to
   THEME_WORDS (one word, plus its server test). Orchestrator's call.
5. **The data room on a prospect's own device (#room-<token>, served) is not themed.** The room's link carries no
   `?tenant=` and GET /v1/room returns only the firm's name, so the page cannot know the firm's look. Its header row now
   has the theme's header class, and shows the firm's logo only when the device holds that firm's workspace; otherwise the
   name, as before. Theming it on any device needs the room link to carry `?tenant=` (as I did for the tax link,
   deviation 3). Not done: outside this plan's two header rows. Orchestrator's call.
6. **WebKit: NOT RUN.** The NOTE line is printed once; Chromium with the iPhone 13 profile stands in.

## Verify lines (verbatim)

RED, in a clean worktree of the start commit 289d985e with only surfaces19.js added (`$O/start`):
```
red-1.txt  SURFACES19: FAIL (parts run: 7) - signer, dataroom, coinvestor, taxdoc, floors      (the first version of the check)
red-2.txt  SURFACES19: FAIL (parts run: 7) - signer, dataroom, coinvestor, taxdoc               (the final check's floors option)
red-3.txt  SURFACES19: FAIL (parts run: 1) - taxdoc                                             (the final check, taxdoc part)
```
FAIL lines on the start tree (red-2): signer 1 (prefers-color-scheme dark: `the dark lockup :: {"dark":false}`), dataroom
10, coinvestor 9, taxdoc 14 (including `served: the server emailed the tax link, naming the firm (?tenant=kestrel-bay)`).
geometry 13/13 PASS and words 8/8 PASS on the start tree, by design. floors: the plan expected it to fail on the start tree;
measured, it passes there (112/112): no floors item depends on this plan's change. red-1's floors lines (2, quarterly 375/390
esign, `input "on" 4.77x4.77 (24px inside a 44px row allowed)`) came from the check's own option, not the product (deviation 6).

Task 1 and Task 2 (final tree; Task 1's six parts are inside this run):
```
SURFACES19: PASS (parts run: 7)            signer 25, geometry 13, dataroom 28, coinvestor 25, taxdoc 36, words 8, floors 112 PASS; 0 FAIL
NOTE WebKit not run: Chromium with the iPhone profile stands in; the owner's iPhone check covers Safari   (once)
ESIGN LOOK: PASS (parts run: 4)
NDA ESIGN: PASS (parts run: 5)             (with 14-07's base, Failure 3)
PRESS AND CO-INVESTOR: PASS (parts run: 10)
CO-INVESTOR SERVER: PASS (parts run: 5)
MANAGED SAME 19: PASS (parts run: 4)
SLOPLINT19: NOT RUN                        (Failure 1)
SHOTS19: PASS (screens: 4)                 (--directions a,b; and --layouts office,quarterly light, and dark)
DATAROOM FLOW: PASS (parts run: 8)
ROOM SERVER FLOW: PASS (parts run: 6)
```
BOXES (ESIGN LOOK's walk inside part geometry), final tree and start tree the same: w9 2, agreement 14, countersign 14, at
1280 and on the phone profile; every box within 0.5px of the start commit.

Orchestrator's extra runs (final tree unless named):
```
signing-step.js: 75/75 passed              (python3 -m http.server 8791 from the repo root)
editor.js: 104/104 passed                  (http.server 8822, SIGN_PORT=8822)
server: # tests 715 / # pass 715 / # fail 0
SAME SCREENS: PASS (parts run: 2)          P19_LAYOUT=office --only investor-desktop,investor-phone
SAME SCREENS: FAIL (parts run: 2) - investor-desktop, investor-phone   P19_LAYOUT=quarterly (Failure 2: same 3 lines on the start tree)
TAXLINK FLOW: PASS (parts run: 6)          (taxlink.js changed)
FRAME19: PASS (parts run: 1)               (--only dark; frame.js changed)
LAYOUTS19: PASS (parts run: 3)             (--only own,honours,contrast)
FLOWS19: PASS (parts run: 8)               (flows19.css changed)
```

## Negative cases (the new check refuses a defect)

| Part | Defect | Refused line |
|---|---|---|
| signer, dataroom, coinvestor, taxdoc | the start tree (heads without the theme's header class, no logo for dark grounds, the OS-dark case, no ?tenant= on the tax link) | red-2 / red-3 above |
| geometry | a scratch worktree `$O/mut` (never committed) of the final tree with `body.edition-diy .es-page .es-f { translate: 1px 0; }` | `SURFACES19: FAIL (parts run: 1) - geometry` (all six views and `ESIGN LOOK: FAIL (parts run: 1) - signer`) |
| taxdoc (preview) | the first version of this plan's own tax link code, which drew the open workspace's logo on a link that names no firm | SAME SCREENS office: `frame lines 0 gone, 1 added: base "(none)" plan "Kestrel BayCapital"`; fixed in d82c784e, and the check now asserts no logo there |

No existing check was changed. look-esign.js needed no re-base: the signing bar's surface and primary are unchanged on the
final tree (ESIGN LOOK 4/4), so its signer part's look values stay as they are.

## What was built

- **frame.js** (deviation 2): `NS.frame.headDark(t)`: the header row of a page outside the frame sits on a dark ground when the
  Header color Brand color or Graphite fills a layout's header surface (LAYOUTS mastSurface: the body's lay-hc-<nav>), the
  layout's own scheme is dark (Night Desk, unless data-theme is light), or the page is dark. "The page is dark" now also
  covers prefers-color-scheme dark with no data-theme (the rule brand.js apply() writes its dark tokens under), so the
  investor frame (and the signer view in it) draws the dark lockup there too; the investor page is drawn again when the
  system's scheme changes (matchMedia change, self-serve, not console).
- **dataroom-ui.js**: the room page's header row (`roomPage`) is `.pt-head.ip-fl-head` with
  `NS.brand.lockup(t, { dark: NS.frame.headDark(t) })`; the prospect's own-device page (`remotePage`) gets the class and the
  logo only when this device holds the named firm's workspace (Failure 5).
- **coinvestor.js**: the co-investor page head as the room's, self-serve only (`E.diy`; the managed string is unchanged).
- **taxlink.js**: the page reads the firm's look as the signed-out sign-in reads it: the workspace on this device when it is
  the firm the link names (`?tenant=`), else the fields of **GET /v1/workspace/brand?workspace=<?tenant=>** on the link's
  server merged over NS.TENANT_TEMPLATE exactly as portal.js siFirm merges them (19-12's NS.signinFirm reads only the brand
  the sign-in view itself loaded, so it is not used); then NS.brand.apply and NS.frame.applyBody. The header row is
  `.ip-fl-head`; the logo appears only where the page knows the firm (the link's ?tenant=, or the server's firm name equals
  the workspace's). The console's tax link now carries `?tenant=<workspace id>` (deviation 3).
- **flows19.css**: section "Signer view, data room, co-investor, tax link (19-20)": the comment saying what draws these
  screens, and one rule: in the dark appearance the data room's link buttons take `--lay-ink` with the underline in
  `--lay-accent`. Measured before: office dark "Download this agreement" 4.47:1 (`rgb(178, 118, 124)` on the panel
  `rgb(23, 32, 51)`); every other text/ground pair on the four screens (office Graphite and White, office dark, quarterly
  light and dark) was already 4.5:1 or more (scratch probe). The header rows, type, colours and corners come from 19-43's
  token contract and the layouts' .pt-auth rules; nothing else was needed, so nothing else was added. No rule sizes or
  places `.es-page` or `.es-f`.
- **surfaces19.js** (SURFACES19, 7 parts, as its header says). It reuses SHOTS19's openers, ESIGN LOOK's walk (run as a
  child: `look-esign.js --only signer`), TAXLINK FLOW's served set-up, and 19-15's Preview › Across the portal (the "E-sign
  signer view" and "Data room" tiles with the draft Graphite over a published White).

## Deviations (each for the orchestrator to overrule)

1. **esign.js is not changed.** Under the layouts the investor's signing view is drawn inside NS.frame.shell (19-09): its
   header row and lockup are the frame's, already in the theme. The lockup at esign.js 2722 (2724 today) is the firm's
   countersign view in the console, not an investor screen; theming it would change the console. What the plan wanted for
   the signer view (the dark lockup with the dark appearance, including prefers-color-scheme dark) is done in frame.js.
2. **frame.js edited (not in the file list)**: headDark and the system dark scheme (above). Smallest change that gives the
   four screens and the signer view the plan's dark-lockup rule. FRAME19 dark, LAYOUTS19 own/honours/contrast and MANAGED SAME
   19 pass with it.
3. **taxlink.js beyond the head**: `portalPage(ws)` adds `?tenant=<id>` to the link the server emails (as the invitation and
   co-investor links already do). Without it a tax link opened on another device cannot know the firm, and the plan's
   "served: head and type per theme" cannot hold. TAXLINK FLOW 6/6 with it.
4. **A/B readings (orchestrator note 1)**: every "direction A / B" reads layouts quarterly / office. SURFACES19's head parts
   run under office (the layout with a header surface, so the three Header colors differ); floors under quarterly and office
   at 375, 390, 1280, 1440 and office dark at 1280; SHOTS19 `--directions a,b` (lookOf maps a -> quarterly, b -> office) plus
   `--layouts office,quarterly` light and dark. The dark-lockup rule "Header color Brand color or Graphite" reads "where the
   layout draws a header surface" (the Header color does nothing on quarterly).
5. **Noticed, not changed (onboarding.js, 19-19's flowHead)**: the invitation/activation/join head still decides the dark
   logo by `nav !== 'light'` alone; on a layout with no header surface (quarterly) and a stored Graphite it would put the
   dark logo on a light header. headDark is now available for it (one line). Orchestrator's call.
6. **The check's floors option**: SURFACES19 first allowed every checkbox the "24px box in a 44px row"; the e-sign document's
   own checkboxes (`data-fid`) are now excluded from that allowance, so they pass only by 19-floors' stricter rule (a 44px
   `.sf-hit` holding the field's centre and topmost there). This is not a loosening: those fields now meet the 44px rule.
7. **Preview tiles**: the "E-sign signer view" tile needs a signature waiting; the part makes one (SHOTS19's esign opener)
   before opening the Brand Studio. The "Data room" tile shows "This page is not available." (19-15 Failure 3), drawn in
   the room page, so its header row is the theme's; the tile now shows the draft header colour and the dark lockup.
8. **Commit trailers** carry this session's id (session_01XxJmbiKuz5raXZP9iGs9kJ), not the one in build-session.md.

## Owner pictures (owner check pending)

Folder: /tmp/claude-0/-home-user-Hhhh/718a3a12-5721-5a9e-a5ca-f390e1aa2396/scratchpad/exec-19-20/owner-shots/
`<screen>-<layout>[-dark]-<phone|desktop>.png` (+ `-full.png`), screens esign, dataroom, coinvestor, taxdoc, layouts office
and quarterly, light and dark, 390x844 and 1280x800; index-light.txt and index-dark.txt say what each shows (Kestrel Bay as
Davis Family Trust). SHOTS19 a/b set: `.../exec-19-20/shots19/`. The check's own pictures (each Header color, dark, served
tax link): `.../exec-19-20/checks-out/surfaces19/` (their logo for dark grounds is a 1x1 test picture, so it is not visible).

## Commits (wip/19-20)

- a5b6b96 test(19-20): SURFACES19 (RED run on the start tree in a clean worktree)
- c267b97 feat(19-20): data room, co-investor and tax link heads in the theme; the frame's dark appearance follows the system
- d82c784e fix(19-20): the tax link shows the firm's logo only where it knows the firm
- (this commit) docs(19-20): SUMMARY
