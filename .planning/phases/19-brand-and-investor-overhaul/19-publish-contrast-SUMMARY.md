# 19-publish-contrast: Publish's contrast gate judges against the investor page's tokens (defect fix)

Base origin/wip/19-integ-w9 (cffcf15). Branch wip/19-publish-contrast. Defect from 19-21-SUMMARY failure 3.

## Failures and limits first
1. **EDITOR19 failed once, in the parallel run:** `FAIL layout-desktop light: the toolbar's icons on its ground are 4.5:1
   or more () :: null`. That run shared the machine with STUDIO19, SETTINGS19 and the server tests. The part alone passed
   (`EDITOR19: PASS (parts run: 1)`), and EDITOR19 in full, run alone, passed `EDITOR19: PASS (parts run: 9)` with 121 PASS lines and 0 FAIL.
   The measurement returned null instead of a ratio. Publish's hidden frame is removed in the same task that adds it, and the
   check shows the frame count unchanged after Publish. It is recorded as a failure under load, not proven unrelated.
2. **No sponsor colour reaches the line on this tree, so RED uses a planted layout ground.** Measured with the real guard on
   Ashwell Ridge, a text block on each role, console tokens vs investor page, in all ten layouts in light and dark (tenant
   appearance). The lowest investor value is atrium dark plate/rail 7.36, and Quarterly light tint is 8.98 (9.07 with #5B6CFF).
   The sponsor colour moves only tint, band and brand. Tint keeps L 0.92 and chroma 0.03 or less. Band and brand text are
   pushed to contrast by derive. So the RED case plants Quarterly's plate ground (`--lay-surface: #767676` on investor bodies
   only) as a layout ground close to the line, and a real sponsor colour (#5B6CFF) covers the case that should still publish.
3. **Appearance:** the gate judges the viewer's own appearance choice (the sponsor's, from the same storage), else the
   tenant's, else light. This is the same reference as the canvas (app.js applyAppearance). An investor who picks the other
   appearance is not judged separately. The task asked for the canvas's reference, and checking both appearances would be
   a separate decision.
4. A second gap closed by the same change: the console's guard used the **published** colours, so a draft colour change
   was never judged. Measured under Quarterly with draft #5B6CFF: brand 9.21 (console, published colour) vs 5.65 (investor
   page, draft colour). The hidden investor page uses the draft tenant.

## The fix (smallest correct)
- Publish can be pressed from the Brand Studio, where there is no canvas frame. So it cannot rely on the page creator's
  canvas, and the layout's tokens exist only as CSS on an investor body (investor19.css `body.edition-diy.lay:not(.mode-console)`
  and layout-*.css). `assets/js/studio.js` `investorBody(t)` builds, synchronously, a hidden same-origin about:blank frame holding:
  this page's stylesheets (cssRules, without #cv-brand-tokens); the draft tenant's tokens written as NS.brand.apply writes
  them; the body classes NS.frame.applyBody gives the tenant, without mode-console (applyBody runs on the console body, its classes are read, and the console's own
  are restored before any style is read, so nothing on screen recalculates); and the appearance. `publish()` passes that frame's body
  to NS.blocks.guard as `ctx.body` and removes the frame in a finally block. The frame is built only when a draft page has blocks and a guard exists.
- `assets/js/blocks.js`: `liveTokens(t, body)` reads `ctx.body`'s computed tokens when it is given (else document.body as before);
  guard passes `c.body`. Header line for ctx.body added.
- Faithfulness, measured: the hidden page gives 19-21's canvas numbers exactly. Quarterly paper 10.65, plate 11.32, rail
  11.32, tint 8.98. Office 16.29 / 17.85 / 17.85 / 13.94.

## The check: STUDIO19 part `guard` (19-11's check covering Publish's gate, checks/studio19.js)
Old lines changed (nothing loosened):
- header `//            NS.blocks.guard failing one block of the draft home page blocks it (n = 1); the guard passing: Publish proceeds`
  -> same line ending `Publish proceeds;` followed by six lines describing the two new cases.
- stage(): `window.__realSchema = window.__realSchema || NS.pageSchema || {};` kept; one line added after it keeping the real guard
  (`window.__realGuard`). Every stand-in assertion is unchanged.
New assertions (after the stand-ins; the real validator and real guard; the template's default home page plus the blocks):
- `the real guard, Quarterly in the draft, its plate planted at #767676 on investor pages: the console passes the plate block, the investor page fails it, Publish blocked with n = 1`
- `the real guard, the sponsor colour #5B6CFF under Quarterly, a block on every role: passes on the console and the investor page, Publish proceeds`
  (each of paper, plate, rail, tint, band, brand is 4.5 or more on both; published; theme.layout 'quarterly'; no frame left behind)

RED (commit 67c8e9a, check only, code as on the base):
```
FAIL guard the real guard, Quarterly in the draft, its plate planted at #767676 on investor pages: the console passes the plate block, the investor page fails it, Publish blocked with n = 1 :: {"err":"","published":true,"draft":false,"layout":"quarterly","pub":{"b-hero":15.93,"b-paper":15.93,"b-plate":16.64},"frames":0,"console":{"b-paper":15.93,"b-plate":16.64}}
PASS guard the real guard, the sponsor colour #5B6CFF under Quarterly, a block on every role: passes on the console and the investor page, Publish proceeds
STUDIO19: FAIL (parts run: 1) - guard
```
After the fix (a57aea1): plate 2.53 on the investor page, Publish refused with "1 blocks need attention before you can publish.";
the #5B6CFF case publishes (investor: paper 10.65, plate 11.32, rail 11.32, tint 9.07, band 14.99, brand 5.65).

## Verify lines (fixed tree)
```
STUDIO19: PASS (parts run: 9)              (174 PASS, 0 FAIL)
EDITOR19: PASS (parts run: 9)              (alone: 121 PASS, 0 FAIL; see failure 1 for the parallel run)
SETTINGS19: PASS (parts run: 5)            (200 PASS, 0 FAIL)
server: # pass 715  # fail 0               (cd server && npm test)
MANAGED SAME 19: PASS (parts run: 4)       (P19_BASE_COMMIT=cffcf15; 70 PASS, 0 FAIL)
```
gate19.sh not run whole (as ordered).

## Commits (wip/19-publish-contrast)
- 67c8e9a test(19-publish-contrast): STUDIO19 guard part ..., RED
- a57aea1 fix(19-publish-contrast): Publish's contrast gate reads the investor page's tokens
