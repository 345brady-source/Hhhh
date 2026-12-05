---
phase: 18-ui-overhaul
plan: 05
status: in progress
---

# Phase 18 Plan 05: report builder in the regal look (in progress)

Start commit: e6e89912e1dd6e9c7e7b37a571d7ac98d887dc52 (wave 2: own-fonts + 18-02, merged with main bc37ad71 holding 13-09).
Output folder O = /tmp/claude-0/s/873681407571/scratchpad/exec-18-05.

## Evidence as produced

### Task 1, step 0: start server count

`npm test` in server/ on the start commit (O/st-base.txt): `# tests 623`, `# pass 623`, `# fail 0`. O/base-count.txt = 623
(the plan wrote 622 on main at e1bf3c3; this start commit carries one more test from the merged work; floor -ge 622 holds).

### Task 1, RED (O/red-1.txt, start tree, before any product change)

```
NOTE WebKit not run: Chromium with the iPhone profile stands in; the owner's iPhone check covers Safari
FAIL desktop desktop: the error line ("Choose at least one offering.") is drawn in --color-bad (rgb(161, 42, 42)) :: {"text":"Choose at least one offering.","color":"rgb(180, 35, 24)"}
FAIL desktop desktop: the saved reports (2) sit on 1px dotted --color-rule-dot rules (rgb(185, 195, 209)), none above the first or under the last :: [... {"top":"1px solid","color":"rgb(216, 222, 231)" ...}]
FAIL desktop desktop: the preview (.rb-pv) is one complete panel (lib18.panelOk; 1px --color-rule on four sides, --radius-panel 22px, the panel surface) :: {"panelOk":{"ok":false,"borders":false,"radius":false,"shadow":"none"} ...}
FAIL desktop desktop: field labels (10) are 14px 600 --color-ink-2 :: [{"el":"span \"Report type\"","size":"12px","weight":"500","color":"rgb(59, 74, 94)"} ...]
FAIL desktop desktop: primary actions (6) per §7.5: navy fill, on-night text, 600, radius --radius-inner :: [{"el":"button.cs-btn.cs-btn-primary \"Create\"", ... "weight":"500","radius":"999px" ...}]
FAIL desktop desktop: secondary actions (25) per §7.5: clear, 1px ink border, ink text, radius --radius-inner :: [{"el":"button.cs-btn \"Delete\"","bg":"rgb(255, 255, 255)", ... "radius":"999px", ... "bc":"rgb(216, 222, 231)" ...}]
FAIL desktop desktop: every rb- rule of reports.css outside the paper preview takes its colours from tokens (no literal colour or literal fallback) :: [".rb-msg { color: var(--cv-danger, #B42318) }",".rb-photo-wait { background: #EEF0F2 }",".rb-area { background: #FFFFFF }"]
FAIL phone phone: the error line ("Choose at least one offering.") is drawn in --color-bad (rgb(161, 42, 42)) :: {"text":"Choose at least one offering.","color":"rgb(180, 35, 24)"}
FAIL phone phone: the saved reports (2) sit on 1px dotted --color-rule-dot rules ...
FAIL phone phone: the preview (.rb-pv) is one complete panel ... {"panelOk":{"ok":false,"borders":false,"radius":false,"shadow":"none"} ...}
FAIL phone phone: field labels (10) are 14px 600 --color-ink-2 :: [{"el":"span \"Report type\"","size":"12px","weight":"500", ...}]
FAIL phone phone: primary actions (6) per §7.5: navy fill, on-night text, 600, radius --radius-inner ...
FAIL phone phone: secondary actions (25) per §7.5: clear, 1px ink border, ink text, radius --radius-inner ...
FAIL phone phone: fields (7) per §7.6: 1px --color-edge, radius --radius-inner, white, 44px or taller :: [{"el":"select#rb-type","size":"16px","h":42, ...}]
FAIL phone phone: every rb- rule of reports.css outside the paper preview takes its colours from tokens ...
FAIL phone phone: every button, link, select and option row in .rb (52, list and editor) is 44px tall or more :: [{"el":"select#rb-type ...","h":42}, ...]
REPORTS LOOK: FAIL (parts run: 2) - desktop, phone
```

Passing on the start tree already (kept as guards, not as proof of this plan): the form panel (the editor's cs-panel is a
complete panel through 18-02's base.css), the paper's computed values (base = base), accent-color navy (the console's
--cv-accent is --color-night), every text field 16px on the phone, one column, scrollWidth 390.

### Task 1, GREEN (O/t1.txt, after the reports.css restyle; fresh run, no part kept)

```
NOTE WebKit not run: Chromium with the iPhone profile stands in; the owner's iPhone check covers Safari
...
PASS phone phone: the document is 390px wide (scrollWidth 390) on the list and in the editor
PASS phone phone: no script error
PASS phone phone: zero requests left the origin
REPORTS LOOK: PASS (parts run: 2)
VERIFY_EXIT=0   (the plan's Task 1 <automated> block, run verbatim)
```

The first verify run printed VERIFY_EXIT=1: both parts were KEPT from the run before (same tree), and a kept part replays
its PASS lines but not the NOTE WebKit line, which lib18 prints at the first framedAt. Fixed in look-reports.js by
calling X.notePhone() once per run; the rerun above is fresh (the check's edit changed the tree key).
