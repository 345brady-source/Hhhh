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
