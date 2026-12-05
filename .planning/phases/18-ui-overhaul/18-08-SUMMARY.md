---
phase: 18-ui-overhaul
plan: 08
subsystem: sponsor console (Offerings, Offering intake)
tags: [ui, d-05, merge, offerings, intake, help-guide]
status: DRAFT (closing gate not yet run)
---

# Phase 18 Plan 08: Offerings and Offering intake on one page Summary (DRAFT)

Owner check pending.

## Evidence pasted as produced

### Start
- Start commit 82d6fe1ba0213cbf24667e78e2ddc9cc8c62f8ff (O/base-commit.txt).
- Start server tests: `# tests 623`, `# pass 623`, `# fail 0` (O/base-count.txt = 623; the plan's 622 was measured on an older main).

### RED, Task 1 (O/red-1.txt, start tree)
```
FAIL admin-desktop #console-intake shows one h1, Offerings (["Offering intake"]) :: ["Offering intake"]
FAIL admin-desktop the Offerings panel (today's ledger) comes first :: {"offPanel":false,"ledger":false,"offFirst":false}
FAIL admin-desktop then a panel whose h2 is Offering intake ( "") :: {"level":"","head":""}
FAIL admin-desktop the intake heading has tabindex -1 and is focused (active MAIN#main.cs-main) :: {"tab":null,"active":"MAIN#main.cs-main"}
FAIL admin-desktop the menu has no link to #console-intake (Overview | Notifications | Offerings | Offering intake | ...
FAIL admin-desktop on #console-intake the Offerings link is the current item (#console-intake) :: ["#console-intake"]
FAIL admin-phone ... (the same ten lines on the iPhone profile)
OFFERINGS PAGE: FAIL (parts run: 2) - admin-desktop, admin-phone
```

### GREEN, Task 1 verify (O/t1.txt)
```
PASS admin-phone #console-offerings is exactly 390 wide (scrollWidth 390)
PASS admin-phone no script error
PASS admin-phone zero requests left the origin
OFFERINGS PAGE: PASS (parts run: 2)
VERIFY-1 exit=0
```

### RED, Task 2 (O/red-2.txt, the tree Task 1 left)
```
FAIL steps reading step: its heading is focused and its top (3.5) lies within 8px under the top of the screen :: {"focused":false,"top":3.5}
FAIL steps console-offerings: when it ends the done step's line updates by itself ("Reading the subscription agreement found on pages 1 to 3 of …") :: Reading the subscription agreement found on pages 1 to 3 of check-agreement-console-offerings.pdf. Its fiel…
FAIL steps phone reading step: its heading is focused and its top (53.1) is at or below the pinned menu (49) and within 8px of it :: {"focused":false,"top":53.1,"pinVar":49,"navBottom":48}
NOTE owner set explicitly: this browser's role rule (app.can('configure'), true only for the edition's owner role 'admin') gives false, as on the start tree; roles.js is not loaded by diy.html
OFFERINGS PAGE: FAIL (parts run: 3) - steps
```
roles and managed passed on the Task 1 tree (Task 1's merge already drew them); only steps failed.

### GREEN, Task 2 verify (O/t2.txt)
```
PASS managed sponsor staff: #console-intake shows no intake panel (sent home as today: console)
PASS managed no script error
PASS managed zero requests left the origin
OFFERINGS PAGE: PASS (parts run: 5)
VERIFY-2 exit=0
```

### Help guide (Task 3)
- `node server/help/build.mjs` -> `wrote server/lib/help-guide.mjs (77662 bytes)`
- `node server/help/build.mjs --verify` -> `server/lib/help-guide.mjs is in sync with server/help/rules.md and server/help/guide.md`
- `sponsor guide bytes 45948` (limit 48,000; start tree 45,802)
- `node .planning/tools/preview/make-help-data.mjs` -> `wrote .planning/tools/preview/help-data.js (guide 132fddf4f430, 72419 bytes)`
