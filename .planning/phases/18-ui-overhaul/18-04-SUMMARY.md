---
phase: 18-ui-overhaul
plan: 04
status: in progress
---

# Phase 18 Plan 04: e-sign screens in the regal look (in progress)

Start commit: edfa3457c0365f678faca8c50ab97e88c2662b6d. Server tests on the start commit: 623 (O/base-count.txt; the plan's 622 floor was measured on an older main).

## Task 1 RED (O/red-1.txt, as produced; long lines cut at 330 characters)

```
NOTE WebKit not run: Chromium with the iPhone profile stands in; the owner's iPhone check covers Safari
FAIL sender desktop E-sign list (console-esign): table heads (5) in Ysabeau SC on a 1px solid --color-ink rule (rgb(15, 27, 42)) :: [{"text":"Document","family":"\"Ysabeau Office\", \"Segoe UI\", system-ui, sans-serif","rule":"1px solid rgb(216, 222, 231)"},{"text":"Recipients","family":"\"Ysabeau Office\", \"Segoe UI\", system-
FAIL sender desktop E-sign list (console-esign): body rows (2) on 1px dotted --color-rule-dot rules (rgb(185, 195, 209)), none under the last row :: [{"table":"Document","row":0,"last":false,"edges":["1px solid rgb(185, 195, 209)","1px solid rgb(185, 195, 209)","1px solid rgb(185, 195, 209)","1px solid rgb(185, 195, 209)","1px s
FAIL sender desktop E-sign list (console-esign): status badges (2: Out for signature, Completed) carry their word, a 1px border in their colour and a tint :: [{"text":"Out for signature","color":"rgb(59, 74, 94)","bg":"rgb(227, 234, 243)","border":["0px none rgb(59, 74, 94)","0px none rgb(59, 74, 94)","0px none rgb(59, 74, 94)",
FAIL sender desktop envelope page (console-envelope-<id>): table heads (9) in Ysabeau SC on a 1px solid --color-ink rule (rgb(15, 27, 42)) :: [{"text":"Order","family":"\"Ysabeau Office\", \"Segoe UI\", system-ui, sans-serif","rule":"1px solid rgb(216, 222, 231)"},{"text":"Signer","family":"\"Ysabeau Office\", \"Segoe UI\", syst
FAIL sender desktop envelope page (console-envelope-<id>): body rows (11) on 1px dotted --color-rule-dot rules (rgb(185, 195, 209)), none under the last row :: [{"table":"Order","row":0,"last":false,"edges":["1px solid rgb(185, 195, 209)","1px solid rgb(185, 195, 209)","1px solid rgb(185, 195, 209)","1px solid rgb(185, 195, 209)
FAIL sender desktop envelope page (console-envelope-<id>): status badges (2: Signed, Viewed) carry their word, a 1px border in their colour and a tint :: [{"text":"Signed","color":"rgb(31, 107, 74)","bg":"oklab(0.947241 -0.00857927 0.00305229)","border":["0px none rgb(31, 107, 74)","0px none rgb(31, 107, 74)","0px none rgb(31, 1
FAIL sender phone E-sign list (console-esign): table heads (5) in Ysabeau SC on a 1px solid --color-ink rule (rgb(15, 27, 42)) :: [{"text":"Document","family":"\"Ysabeau Office\", \"Segoe UI\", system-ui, sans-serif","rule":"1px solid rgb(216, 222, 231)"},{"text":"Recipients","family":"\"Ysabeau Office\", \"Segoe UI\", system-ui
FAIL sender phone E-sign list (console-esign): body rows (2) on 1px dotted --color-rule-dot rules (rgb(185, 195, 209)), none under the last row :: [{"table":"Document","row":0,"last":false,"edges":["1px solid rgb(185, 195, 209)","1px solid rgb(185, 195, 209)","1px solid rgb(185, 195, 209)","1px solid rgb(185, 195, 209)","1px sol
FAIL sender phone E-sign list (console-esign): status badges (2: Out for signature, Completed) carry their word, a 1px border in their colour and a tint :: [{"text":"Out for signature","color":"rgb(59, 74, 94)","bg":"rgb(227, 234, 243)","border":["0px none rgb(59, 74, 94)","0px none rgb(59, 74, 94)","0px none rgb(59, 74, 94)","0
FAIL sender phone envelope page (console-envelope-<id>): table heads (9) in Ysabeau SC on a 1px solid --color-ink rule (rgb(15, 27, 42)) :: [{"text":"Order","family":"\"Ysabeau Office\", \"Segoe UI\", system-ui, sans-serif","rule":"1px solid rgb(216, 222, 231)"},{"text":"Signer","family":"\"Ysabeau Office\", \"Segoe UI\", system
FAIL sender phone envelope page (console-envelope-<id>): body rows (11) on 1px dotted --color-rule-dot rules (rgb(185, 195, 209)), none under the last row :: [{"table":"Order","row":0,"last":false,"edges":["1px solid rgb(185, 195, 209)","1px solid rgb(185, 195, 209)","1px solid rgb(185, 195, 209)","1px solid rgb(185, 195, 209)",
FAIL sender phone envelope page (console-envelope-<id>): status badges (2: Signed, Viewed) carry their word, a 1px border in their colour and a tint :: [{"text":"Signed","color":"rgb(31, 107, 74)","bg":"oklab(0.947241 -0.00857927 0.00305229)","border":["0px none rgb(31, 107, 74)","0px none rgb(31, 107, 74)","0px none rgb(31, 107
FAIL signer desktop: the agreement's signing bar is --color-panel (rgb(255, 255, 255)) with a 1px solid --color-rule edge (rgb(216, 222, 231)) :: {"bg":"rgb(255, 254, 251)","edge":["0px none rgb(14, 31, 44)","0px none rgb(14, 31, 44)","0px none rgb(14, 31, 44)","0px none rgb(14, 31, 44)"]}
FAIL signer desktop: the bar's primary (Finish) fills with --brand-fill (rgb(0, 108, 149)), its text --brand-fill-ink (rgb(255, 255, 255)) :: [{"text":"Finish","bg":"rgb(0, 108, 149)","color":"rgb(252, 252, 249)"}]
BOXES w9 desktop 2
BOXES agreement desktop 14
BOXES countersign desktop 14
BOXES envelope desktop 14
FAIL signer phone: the agreement's signing bar is --color-panel (rgb(255, 255, 255)) with a 1px solid --color-rule edge (rgb(216, 222, 231)) :: {"bg":"rgb(255, 254, 251)","edge":["0px none rgb(14, 31, 44)","0px none rgb(14, 31, 44)","0px none rgb(14, 31, 44)","0px none rgb(14, 31, 44)"]}
FAIL signer phone: the bar's primary (Finish) fills with --brand-fill (rgb(0, 108, 149)), its text --brand-fill-ink (rgb(255, 255, 255)) :: [{"text":"Finish","bg":"rgb(0, 108, 149)","color":"rgb(252, 252, 249)"}]
BOXES w9 phone 2
BOXES agreement phone 14
BOXES countersign phone 14
BOXES envelope phone 14
ESIGN LOOK: FAIL (parts run: 2) - sender, signer
```

## Task 1 verify (O/t1.txt, tail -n 4, plus the BOXES lines)

```
BOXES w9 desktop 2
BOXES agreement desktop 14
BOXES countersign desktop 14
BOXES envelope desktop 14
BOXES w9 phone 2
BOXES agreement phone 14
BOXES countersign phone 14
BOXES envelope phone 14
PASS signer phone (base tree): zero requests left the origin
PASS signer phone: no script error
PASS signer phone: zero requests left the origin
ESIGN LOOK: PASS (parts run: 2)
```

The restyle itself is in save commit e66546bc (save rule 2 commits uncommitted work after each edit round).

## Task 2 RED (O/red-2.txt = the editor,signature run; long lines cut at 300 characters)

```
FAIL editor desktop: the editor's side sheets (aside.fe-rail, section.fe-stage, aside.fe-props) are --color-panel with a 1px solid --color-rule edge, in Ysabeau Office :: [{"el":"aside.fe-rail \"Fields for\nInvesto\"","bg":"rgb(255, 255, 255)","edge":["0px none rgb(15, 27, 42)","0px none rgb(15, 27,
FAIL editor desktop: the toolbars (div.fe-bar, div.fe-tools) in Ysabeau Office; the selected field's toolbar --color-panel, a --color-rule edge, --radius-inner :: [{"el":"div.fe-tools","bg":"rgb(255, 255, 255)","edge":["0px none rgb(15, 27, 42)","0px none rgb(15, 27, 42)","0px none rgb(15, 27, 42)",
FAIL editor desktop: the editor's controls (22) take --radius-inner (10px) :: [{"el":"button.es-tool \"Signature\"","radius":"999px"},{"el":"button.es-tool \"Initials\"","radius":"999px"},{"el":"button.es-tool \"Date signed\"","radius":"999px"},{"el":"button.es-tool \"Name\"","radius":"999px"},{"el"
BOXES editor desktop 14
FAIL editor desktop: the editor's 14 field boxes and Review markers (0 markers) each where the base tree draws them (within 0.5px of its page) :: []
FAIL editor phone: the editor's side sheets (aside.fe-rail, section.fe-stage) are --color-panel with a 1px solid --color-rule edge, in Ysabeau Office :: [{"el":"aside.fe-rail \"Fields for\nInvesto\"","bg":"rgb(255, 255, 255)","edge":["0px none rgb(15, 27, 42)","0px none rgb(15, 27, 42)","0px none rg
FAIL editor phone: the toolbars (div.fe-bar, div.fe-tools) in Ysabeau Office; the selected field's toolbar --color-panel, a --color-rule edge, --radius-inner :: [{"el":"div.fe-tools","bg":"rgb(255, 255, 255)","edge":["0px none rgb(15, 27, 42)","0px none rgb(15, 27, 42)","0px none rgb(15, 27, 42)","0
FAIL editor phone: the editor's controls (15) take --radius-inner (10px) :: [{"el":"button.es-signer.is-on \"Investor (each sub\"","radius":"999px"},{"el":"button.es-signer \"Co-investor (if an\"","radius":"999px"},{"el":"button.es-signer \"Kestrel Bay (count\"","radius":"999px"},{"el":"button.es-to
BOXES editor phone 14
FAIL editor phone: the editor's 14 field boxes and Review markers (0 markers) each where the base tree draws them (within 0.5px of its page) :: []
FAIL signature desktop: the dialog is a panel at elevation 2: --color-panel, a 1px solid --color-rule edge, --radius-panel (22px), --shadow-pop :: {"bg":"rgb(244, 243, 239)","edge":["0px none rgb(14, 31, 44)","0px none rgb(14, 31, 44)","0px none rgb(14, 31, 44)","0px none rgb(14, 31, 44)"],"radius":
FAIL signature phone: the dialog is a panel at elevation 2: --color-panel, a 1px solid --color-rule edge, --radius-panel (22px), --shadow-pop :: {"bg":"rgb(244, 243, 239)","edge":["0px none rgb(14, 31, 44)","0px none rgb(14, 31, 44)","0px none rgb(14, 31, 44)","0px none rgb(14, 31, 44)"],"radius":"2
ESIGN LOOK: FAIL (parts run: 2) - editor, signature
```

That run showed 0 Review markers on both trees (the one marked field, tf-name, is too low for the word to be drawn), so the editor part marks the signature line too; rerun of editor alone (O/red-2b.txt):

```
FAIL editor desktop: the editor's side sheets (aside.fe-rail, section.fe-stage, aside.fe-props) are --color-panel with a 1px solid --color-rule edge, in Ysabeau Office :: [{"el":"aside.fe-rail \"Fields for\nInvesto\"","bg":"rgb(255, 255, 255)","edge":["0px none rgb(15, 27, 42)","0px none rgb(15, 27,
FAIL editor desktop: the toolbars (div.fe-bar, div.fe-tools) in Ysabeau Office; the selected field's toolbar --color-panel, a --color-rule edge, --radius-inner :: [{"el":"div.fe-tools","bg":"rgb(255, 255, 255)","edge":["0px none rgb(15, 27, 42)","0px none rgb(15, 27, 42)","0px none rgb(15, 27, 42)",
FAIL editor desktop: the editor's controls (23) take --radius-inner (10px) :: [{"el":"button.es-tool \"Signature\"","radius":"999px"},{"el":"button.es-tool \"Initials\"","radius":"999px"},{"el":"button.es-tool \"Date signed\"","radius":"999px"},{"el":"button.es-tool \"Name\"","radius":"999px"},{"el"
BOXES editor desktop 15
FAIL editor phone: the editor's side sheets (aside.fe-rail, section.fe-stage) are --color-panel with a 1px solid --color-rule edge, in Ysabeau Office :: [{"el":"aside.fe-rail \"Fields for\nInvesto\"","bg":"rgb(255, 255, 255)","edge":["0px none rgb(15, 27, 42)","0px none rgb(15, 27, 42)","0px none rg
FAIL editor phone: the toolbars (div.fe-bar, div.fe-tools) in Ysabeau Office; the selected field's toolbar --color-panel, a --color-rule edge, --radius-inner :: [{"el":"div.fe-tools","bg":"rgb(255, 255, 255)","edge":["0px none rgb(15, 27, 42)","0px none rgb(15, 27, 42)","0px none rgb(15, 27, 42)","0
FAIL editor phone: the editor's controls (15) take --radius-inner (10px) :: [{"el":"button.es-signer.is-on \"Investor (each sub\"","radius":"999px"},{"el":"button.es-signer \"Co-investor (if an\"","radius":"999px"},{"el":"button.es-signer \"Kestrel Bay (count\"","radius":"999px"},{"el":"button.es-to
BOXES editor phone 15
ESIGN LOOK: FAIL (parts run: 1) - editor
```

## Task 2 verify (O/t2.txt: tail -n 4 and the BOXES lines; the verify command printed VERIFY2-OK)

```
BOXES w9 desktop 2
BOXES agreement desktop 14
BOXES countersign desktop 14
BOXES envelope desktop 14
BOXES w9 phone 2
BOXES agreement phone 14
BOXES countersign phone 14
BOXES envelope phone 14
BOXES editor desktop 15
BOXES editor phone 15
PASS signature phone: the six styles (formal Pinyon Script, flowing Mrs Saint Delafield, casual Caveat, quick Nothing You Could Do, neat Bad Script, bold Mr Dafoe) in the faces --es-hand-* names, as o
PASS signature phone: the two inks are #15357E and #17191D as on the base tree (rgb(21, 53, 126), rgb(23, 25, 29))
NOTE the tree changed while part signature ran; its result is not kept for a rerun
ESIGN LOOK: PASS (parts run: 4)
```

After that run the signature dialog head took the panel surface and rule (save commit after 4d8a1576); the closing gate reruns ESIGN LOOK on the final tree.
