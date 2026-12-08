# Phase 19: Brand and investor overhaul - Research

**Researched:** 2026-12-07 (tree 32ebf8d6, main after the 14-10 merge)
**Domain:** white-label brand engine, sponsor pictures (upload, storage, serving), the investor side's look, and the proofs that guard them
**Confidence:** HIGH for what the code does today (every claim read from the tree, file:line); MEDIUM for picture handling in browsers; MEDIUM for what a "thorough" branding system holds in the market (folded in from the parallel market study 19-MARKET-RESEARCH.md, whose vendor evidence is partly second-hand, see section 5).

<user_constraints>
## User Constraints (from 19-CONTEXT.md)

19-CONTEXT.md has no "Decisions / Claude's Discretion / Deferred" sections. Its content is copied here verbatim; nothing beyond it is a decision.

### The owner's words (verbatim, 2026-12-07, the only source of scope)
> ok we have to overhaul the portal branding, right now its kind of cheap, it needs to be very encompassing and
> thorough, use claude deep research and super powers as well as gsd to plan all of custom options it can, the investor
> side needs to be overhauled as well, it needs more possible pictures from the sponsor and a very professional modern
> but yet regal look, use ui/ux pro max, hallmark, and any other ui tool you would like to get that you think would
> help, the investor should look nothing like it does now, use the same approach building after planning build the
> plans your self with as many builders/agents/cloudsessions in tandom as possible

### What the request names
1. The portal's branding (the sponsor's own brand on the portal) is overhauled: "very encompassing and thorough", "all of custom options it can".
2. The investor side is overhauled: "more possible pictures from the sponsor", "a very professional modern but yet regal look", "the investor should look nothing like it does now".
3. Tools: Claude deep research, Superpowers, GSD (research, plan, plan check), UI UX Pro Max, Hallmark (installed 2026-12-07 from github.com/Nutlope/hallmark at 04977e1 into /root/.claude/skills/hallmark; the owner's earlier "not until I say" is answered by this request).
4. Building: after planning, the orchestrator builds the plans itself with as many builders, agents and cloud sessions in parallel as possible.

### Standing rules that still hold (the researcher and planner must not reverse them)
- White label: the sponsor's brand, never Carrow & Vale, a vendor or a model name, on investor-facing screens.
- Nothing is called ready before the owner has checked it on his iPhone; failures reported first.
- No paid API calls; no API key is given to any agent.
- The managed edition (index.html) has been kept unchanged by every self-serve phase so far. Whether phase 19 changes it is an OPEN QUESTION for the owner, not a default.
- Phase 18 (the regal look) is built through 18-11; 18-12 (its closing gate and owner check) is not built.

### Open questions for the owner (to be asked, never assumed)
The researcher and planner list every decision the request does not settle (for example: the managed edition; whether phase 18-12 still runs before phase 19; where sponsor pictures are stored and their size limits; stock imagery or sponsor-supplied only) as questions with a recommended default each. Section 6 below lists them.
</user_constraints>

## Project Constraints (from CLAUDE.md)

Binding on every plan of this phase:
- GSD for all work: research, plan, plan check, build (GSD executors in isolated copies), verifier, owner checks. General-purpose agents only for menial tasks.
- Test on real documents and real screens; show the owner the real result; never call anything ready, working or done before the owner has checked it (on his iPhone, per 19-CONTEXT).
- Report failures first and plainly. Never give a time that was not measured.
- No paid API calls, no API keys to agents (19-CONTEXT). If an outside service would do a task better, present it to the owner with cost, accuracy, speed and trade-offs before building in-house (applies to picture hosting, section 3.6).
- "Do not add shit on your own, do not assume, do not infer" (owner, 2026-12-05): every option added beyond the owner's words must be traceable to "all of custom options it can" and confirmed through the open questions; nothing is invented on investor screens (no invented metrics, testimonials, logos).
- Whenever the owner is asked a question: push notification; no answer in 15 minutes: choose, record the choice and why, carry on.
- Do not stop work needed for launch; work economically; nothing is cut short.

## Summary

The sponsor today has 22 brand settings, all in one tenant object, edited on one console page (Portal and brand, `assets/js/console.js:4380-4454`) and turned into CSS custom properties at run time by `assets/js/brand.js` (`derive` 210-421, `apply` 591-614). Two colours, seven type pairs, a 24-mark logo picker or one uploaded logo, one hero picture, a header style, a corner style, an appearance, the sign-in words, the support lines and the footer disclosure are the whole system. Pictures are a single logo (stored as a data URL, at most 400 KB, never re-encoded) and a single hero (re-encoded in the browser to a JPEG data URL of at most 520,000 characters, `console.js:4516-4556`), both kept inside the tenant JSON. There is no offering picture, gallery, team photo, sign-in picture separate from the hero, email header picture or per-page picture anywhere on the investor side. The report builder alone already has a real picture pipeline (12 photos per template, canvas re-encode to 1,600 px JPEG, stored in the browser's IndexedDB or the server's sealed file store), but its pictures never reach the portal.

Three places already lose the firm's brand: the served sign-in page receives only name, colours and logo from `GET /v1/workspace/brand` (`server/lib/workspace.mjs:687-702`) and then sets `home: {}` (`portal.js:1716`), so a firm's type pair, corners, header style and hero never show there; a server-opened invitation carries the same narrow set (`invitations.js:536-543`, `server/lib/invitations.mjs:86-110`, `onboarding.js:1060-1076`); emails carry only the primary colour and a PNG/JPEG/GIF logo (`emails.js:161-171`). The Brand Studio's "Corners" control offers two of the three corner styles brand.js knows (`console.js:4426` vs `brand.js:184-189`), and the hero hint promises a primary-colour band that the portal never draws (`console.js:4414` vs `portal.js:761-762`).

The investor side is one stylesheet family shared by both editions (`portal.css`, `diy.css`, `esign.css`, `inbox.css`, `tax.css`, `signin.css` on `tokens.css`/`base.css`), drawn by `portal.js` and nine other files. A complete re-look collides head-on with phase 18's proofs, which were built to prove that nothing but the look changed: SAME SCREENS (words and actions identical), INVESTOR FRAME and INVESTOR PAGES LOOK (pixel geometry of today's masthead, tabs, ladder, ledgers, chart), BRAND MARKS ("only brand-fill and brand-fill-ink are new"), STATUS MATH's MANAGED_SLICES (hashes of the managed onboarding code), the managed-same parts, PHONE LAYOUT's desktop comparison, and the help guide's byte caps (sponsor guide 46,267 of 48,000 bytes). Each must be replaced or extended by name, never loosened.

**Primary recommendation:** Build the pictures as files, not tenant JSON: reuse the existing file store (`NS.ops.files`, IndexedDB in the browser, sealed blobs on the server) with a canvas re-encode to JPEG, add one investor read line and one public sign-in-picture line on the server, extend `brand.js` with new options as additive tokens, scope the new investor look under `body.edition-diy` so the managed edition stays byte-identical unless the owner says otherwise, and get the owner's approval of mockups before any plan builds the new look (phase 18 needed four rounds, D-09 to D-17).

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Brand settings form (Brand Studio) | Browser (console.js) | API (workspace save, `configure` permission) | The console edits the tenant; the server checks the section permission (`workspace.mjs:98`). |
| Token derivation (colours, contrast guard, type, corners) | Browser (brand.js) | Mobile copy (sync-core) | One engine for web and iOS (`mobile/scripts/sync-core.js:9`). |
| Picture resize and metadata strip | Browser (canvas) | none | No image library on the server; the existing hero and report pipelines already do it in the browser (`console.js:4516`, `reports-ui.js:614`). |
| Picture storage | Database/Storage (server sealed blobs `wsf-*`; browser IndexedDB `cvp-documents`) | none | Already built for documents and report photos (`workspace.mjs:541-600`, `operations.js:491, 588-594`). |
| Picture serving to investors | API (new investor read line; new public sign-in picture line) | Browser (blob URL, CSP `img-src 'self' data: blob:`) | Today an investor may fetch only document files (`investor-view.js:221-225`). |
| Investor look | Browser (CSS + render functions) | none | Static vanilla JS; no SSR. |
| Email brand | API (server/lib/mail.mjs MIME, inline parts) | Browser (emails.js, shared template) | Templates are shared (`emails.js:2-24`); MIME assembly is server-only (`mail.mjs:102-140`). |
| Documents and PDFs | Browser (documents.js, reports-pdf.js) | none | Generated client-side. |

## Standard Stack

### Core (all already in the tree; phase 19 needs no new package)
| Component | Where | Purpose | Why |
|-----------|-------|---------|-----|
| brand.js derive/apply | `assets/js/brand.js:210-614` | tokens per firm, contrast guard, marks, lockup, favicon | The one white-label engine; mobile copies it. |
| Canvas re-encode to JPEG | `console.js:4516-4528`, `reports-ui.js:615-651` | downscale, strip EXIF, bounded size | Proven on the owner's iPhone path; JPEG avoids Safari's missing WebP encoder (Pitfall 3). |
| File store | `operations.js:445-594` (`NS.ops.files`), `server/lib/workspace.mjs:541-600` | bytes by id, sealed on the server, 25 MB per file | Already handles Safari's Blob loss (`operations.js:529-543`). |
| Phase 18 tokens and panel system | `assets/css/tokens.css:95-127`, `base.css:41-48` | the regal base | Owner-approved (D-13 to D-17). |
| Fonts from own origin | `assets/fonts/*.css`, `brand.js:542-570` | type pairs | CSP `font-src 'self' data:` (`server/lib/pages.mjs:230`). |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Sealed server blobs for pictures | Cloudflare Images ($5 per 100,000 images stored a month, $1 per 100,000 delivered) or R2 ($0.015 per GB-month, no egress fee) [CITED: developers.cloudflare.com/images/pricing, developers.cloudflare.com/r2/pricing] | Resizing, a CDN and fast delivery for free code-wise, but an outside vendor holds the sponsor's pictures, a paid account and key are needed (the no-paid-API rule), CSP `img-src` must name an outside origin, and the white-label rule must cover the image URLs. Must be put to the owner (CLAUDE.md), not chosen here. |
| Canvas JPEG | WebP via canvas | Safari returns PNG when asked for WebP (WebKit bug 226950) [CITED: bugs.webkit.org/show_bug.cgi?id=226950]; JPEG is what both existing pipelines use. |
| Server-side resizing (sharp) | none | A native dependency on the server; not needed while the browser resizes. |

**Installation:** none. No package is added.

## Package Legitimacy Audit

No external package is recommended for this phase. slopcheck was not run (nothing to check). If a later plan proposes one (an image library, a gallery script), it must pass the Package Legitimacy Gate and a `checkpoint:human-verify` before install.

## 1. Every brand and customisation option today

Editions: **managed** = `index.html` (Carrow & Vale staff configure, `edition.js:44`); **self-serve** = `diy.html` (development name) and `portal.html` (the page firms publish, `window.CVPortalEdition = 'selfserve'`, `edition.js:13-17`); both self-serve pages load the same assets. **Served** = `portal.html` behind the integration server (`NS.session.on`).

Storage: the tenant object `ws.tenant` (template `tenants.js:44-84`). Browser mode: the whole workspace JSON in `localStorage` (`workspace.js:25-54`, prefix `sdesk1:` self-serve, `cvp2:` managed, `edition.js:45`). Served: the workspace sealed on the server, one blob per version, 10 kept, body at most 32 MB (`server/lib/workspace.mjs:14-22, 56-57`); `tenant` needs `configure`, `tenant.ach` needs `pay` (`workspace.mjs:98`). Every investor's GET receives the whole tenant minus `ach` and `auditor` (`investor-view.js:36, 122-127`). Who may edit: `console-brand` is OWNER_ONLY (`app.js:453`) and hidden from Staff, Read-only and Accountant (`roles.js:69`); the actions `mark`, `preset`, `hero-remove`, `logo-file`, `hero-file`, `diy-logo` need `configure` (`app.js:503-505`).

| # | Option | Set in (file:line) | Stored | Applied (file:line) | Managed | Self-serve | Served |
|---|--------|--------------------|--------|---------------------|---------|-----------|--------|
| 1 | Firm name | console.js:4395 | tenant.name | lockup wordmark brand.js:534, titles, footer, emails | yes | yes | yes (brand endpoint) |
| 2 | Short name | console.js:4396 | tenant.shortName | wordmark brand.js:534, copy ("No updates from X") portal.js:714 | yes | yes | yes |
| 3 | Logo tagline | console.js:4397 | tenant.tagline | under the wordmark brand.js:533 (not in compact) | yes | yes | not sent to served sign-in or invitations |
| 4 | Legal entity | console.js:4398 | tenant.legalName | footer legal line portal.js:116, emails footer emails.js:150-152 | yes | yes | invitations yes; sign-in no |
| 5 | Portal name | console.js:4399 | tenant.portalName | nav aria-label portal.js:102, sign-in heading fallback portal.js:1737 | yes | yes | yes |
| 6 | Custom domain | console.js:4400 | tenant.domain | browser picks the firm whose domain is the page's host (app.js:229); email footers console.js:1168, 2055; Setup step console.js:291. No server host routing or TLS exists (no Host handling in server/) | yes | yes; sign-up sets `investors.<email domain>` diy.js:118 | field only |
| 7 | Logo mark (24 marks) | console.js:4385-4387, 4402; action `mark` console.js:4478-4483 | tenant.logo.type | markSVG brand.js:516-519; old keys mapped brand.js:504-507 | yes | yes | sign-in: logo object; invitations: `mark` field invitations.js:542 |
| 8 | Monogram letters | console.js:4404 | tenant.logo.letters | letter marks brand.js:510-513 | yes | yes | yes |
| 9 | Uploaded logo (`logo-file`) | console.js:4405, 4491-4514 | tenant.logo.image (data URL), logo.type='image' | lockup img brand.js:529-531, favicon brand.js:575-576, emails (PNG/JPEG/GIF only) emails.js:165-171, reports PDF reports-pdf.js:177-202 | yes | yes | sign-in yes; invitations ≤600 KB (invitations.mjs:27, 96) |
| 10 | Sign-up logo (`diy-logo`) | diy.js:70, 98-110 | becomes tenant.logo.image diy.js:117 | as 9 | no | yes (diy-start only) | n/a |
| 11 | White plate behind logo | console.js:4406 | tenant.logo.plate | `.lockup-image.has-plate` portal.css:93 | yes | yes | yes |
| 12 | Primary colour | console.js:4408 (colorField 4343-4346) | tenant.colors.primary | `--brand*`, `--brand-fill` (contrast guard) brand.js:239-251; console only for managed sponsor staff console.css:150 | yes | yes | yes |
| 13 | Accent colour | console.js:4408 | tenant.colors.accent | `--accent*`, chart series 2, mark detail brand.js:254-266 | yes | yes | yes; emails do not use it |
| 14 | Colour presets (9) | console.js:4317-4327, 4409; action `preset` 4484-4490 | writes 12 and 13 | as 12, 13 | yes | yes | n/a |
| 15 | Hero image (`hero-file`) | console.js:4410-4414, 4516-4556; `hero-remove` 4557-4562 | tenant.home.hero (JPEG data URL ≤520,000 chars) | Home banner portal.js:761-762 (`.hm-banner` portal.css:140-141), sign-in art portal.js:1731, 1765, 1801 (hidden ≤900px portal.css:651), Brand Studio preview console.js:4363 | yes | yes | NOT on served sign-in (portal.js:1716 `home: {}`); not in invitations |
| 16 | About your firm | console.js:4415 | tenant.home.about (≤600) | Company overview portal.js:582-595 | yes | yes | n/a |
| 17 | Headline figures 1-3 | console.js:4417-4419 | tenant.home.m1v..m3l | portal.js:586, 592 | yes | yes | n/a |
| 18 | Typeface (7 pairs) | console.js:4422-4424 | tenant.font | `--font-display/--font-body`, weight, tracking brand.js:126-182, 593, 602; stylesheets loaded brand.js:552-570 | yes | yes | NOT sent to served sign-in or invitations (standard pair shown) |
| 19 | Header style (White / Brand colour) | console.js:4425 | tenant.nav | `--nav-*` brand.js:277-305, 367-380; `.pt-mast-brand` portal.js:94, portal.css:51; help entry colours portal.js:71 | yes | yes | NOT sent to served sign-in or invitations |
| 20 | Corners (Square / Rounded) | console.js:4426 | tenant.radius | `--r-*`, `--radius-panel`, `--radius-inner` brand.js:184-189, 594, 602. `round` exists in brand.js:188 and in 18-UI-SPEC "corner style Round" but is not offered | yes | yes | NOT sent |
| 21 | Appearance (Follow device / Light / Dark) | console.js:4427 | tenant.appearance | app.js:346-352 (viewer's own choice wins, portal.js:1679-1692) | yes | yes | NOT sent |
| 22 | Support team, email, phone, hours | console.js:4436-4439 | tenant.support | footer portal.js:114, Company overview portal.js:593, sign-in help portal.js:1747, 1799, emails | yes | yes | yes (brand endpoint, invitations) |
| 23 | Sign-in heading and text | console.js:4440-4441 | tenant.signin | portal.js:1737-1738, 1788-1789 | yes | yes | yes |
| 24 | Footer disclosure | console.js:4442 | tenant.disclaimer | portal.js:115, emails footer emails.js:151 | yes | yes | invitations yes; sign-in no |
| 25 | Postal address | console.js:4443 | tenant.postalAddress | emails footer (commercial mail) emails.js:151, 1050 | no | yes | invitations yes |
| 26 | "Powered by" line | console.js:4444 | tenant.showPoweredBy | portal.js:116 | yes (managed only, edition.js:40) | no | n/a |
| 27 | Favicon | derived, brand.js:572-589 | not stored | the page's `link[rel=icon]` | yes | yes | yes |
| 28 | Brand Studio preview and contrast report | console.js:4347-4379 | not stored | console only | yes | yes | n/a |

Not brand, on the same page: onboarding switches (console.js:4429-4434) and Configuration JSON (4446-4447).

### 1.1 The 24 marks
`brand.js:451-502` (labels and SVG bodies), keys mapped from the five old marks without rewriting data (`brand.js:504-507`, unknown key → `cartouche`). Picker: `console.js:4385-4387` draws each mark with the firm's colours in the font "Manrope, sans-serif" (not the firm's display face). Proof: BRAND MARKS (`.planning/phases/18-ui-overhaul/checks/brand-marks.js`, 10 cases). The mobile app draws an uploaded logo's fallback as `monogram` (`mobile/src/components/Logo.tsx:33`), which brand.js maps to `cartouche`.

### 1.2 tokens.css, base.css, --brand-fill and the contrast guard
- `tokens.css:8-127` declares the standard look: the older Refract names (`--brand*`, `--accent*`, `--nav-*`, `--hero-*`, `--mark-*`, `--paper-*`) and phase 18's `--color-*`, `--space-1..20`, `--type-*`, `--radius-panel`, `--radius-inner`, `--shadow-panel`, `--shadow-pop` (95-127); dark at 135-205.
- brand.js writes a `<style id="cv-brand-tokens">` at the end of body (`brand.js:595-606`) with light, dark (media query and `data-theme`) and paper blocks.
- `--brand-fill` (`brand.js:249-251`): the primary unchanged when OKLCH chroma ≤ 0.15 and lightness ≤ 0.60, else lightness min(L, 0.52) and chroma min(C, 0.13); `--brand-fill-ink` white or ink by contrast (`onColor`, `brand.js:110-113`). The same in dark (`brand.js:345-346`). Known shortfall, recorded and open for the owner: 1,394 of 17,856 untamed primaries give `--brand-fill-ink` below 4.5:1, worst 4.27:1 (`18-ui-overhaul/deferred-items.md`, 18-03 item 2; AUTOPILOT Dec 6).
- Where the sponsor's colour may sit on investor pages: `--brand-fill` on the 4px masthead rule, current tab underline, primary buttons, links, ladder, hold bars, choice inputs, the notice's left rule (`portal.css:13, 36, 49, 99, 167-173, 265, 270, 295-296, 355-373, 421`). The console never takes the firm's colour except managed sponsor staff (`console.css:150`).
- `base.css:41-48`: the one panel recipe on `.panel, .cs-panel, .sec, .sheet`, nested panels flattened.

### 1.3 Emails (phase 13)
One template file for browser previews and the server (`emails.js:1-26`). Brand used: primary colour (header rule, button, links; falls back to #0F2742) and the logo only (`emails.js:159-171`); the firm sent is `firmFromTenant` (`emails.js:999-1016`: name, legal name, support, colours, logo ≤600 KB, portal name, disclaimer, postal address). A WebP or SVG logo becomes the firm's name in text (`emails.js:165-171`; help guide line 464). The server keeps exactly one inline part, the logo, and refuses attachments (`server/lib/mail.mjs:381`, `LOGO` 369). The accent, type pair, corner style and hero are not used. Fixed system font stack in the HTML (`emails.js:203`).

### 1.4 Generated documents and PDFs
- In-page documents (statements, letters): `documents.js:15` paper lockup on the paper tokens (`brand.js:394-408`, always white).
- Report PDFs: `reports-pdf.js` `logoFor(tenant)` 177-202 (PNG/JPEG as bytes, SVG/WebP/GIF redrawn to PNG, else the firm's name in its primary), covers band/plain/photo (582-626), photos per holding (960-1022). Report builder: 12 photos per template (`reports-ui.js:242`), cover styles (241), photos re-encoded to ≤1,600 px JPEG at 0.82 (`reports-ui.js:614-651`) and kept in `NS.ops.files` (`reports-ui.js:692`).
- Tax forms, NACHA files and filings carry no brand.

### 1.5 Sign-in and invitation pages
- Managed sign-in: `portal.js:1727-1753` (hero or engraved plate `engrave.js`, help panel, footer).
- Self-serve sign-in: `portal.js:1754-1805`; served, the firm comes from `GET /v1/workspace/brand` (`workspace.mjs:686-702`: name, shortName, portalName, colors, logo, signin, support only; rate-limited like sign-in) and `siFirm` sets `home: {}` (`portal.js:1713-1717`), so the hero is never shown and the type pair, corners, header style and appearance fall back to the template's.
- Investor sign-in screens in signin.js (`.sg-investor`, `signin.css`), the two-step screen `portal.js:1380`, reset and accept views (`signin.js:498, 584`).
- Invitations: the console sends `firmOf` (`invitations.js:536-544`); the server cleans it (`invitations.mjs:86-110`: colours, logo ≤600 KB, mark, portal name, disclaimer, postal address, onboarding); the investor's page builds a tenant from it (`onboarding.js:1038-1076`) with no font, radius, nav, tagline, appearance or hero.

### 1.6 Server storage of brand assets
There is no separate brand-asset store: logo and hero live inside the tenant JSON of every workspace version (up to 10 sealed copies, `workspace.mjs:56`), inside each invitation snapshot (logo), and in every investor's GET. The file store (`/v1/workspace/files/:id`, 25 MB, sealed, served as `attachment` with `default-src 'none'; sandbox` and `no-store`, `workspace.mjs:541-600`) holds documents and report photos, not brand pictures.

### 1.7 Mobile copies
`mobile/src/core/brand.js` and `tenants.js` are generated by `node mobile/scripts/sync-core.js` (FILES brand.js, tenants.js, data.js, nacha.js; header line added) and are in sync today (diff shows only the header and the `(window)` line). The app shows the lockup (`mobile/src/components/Logo.tsx:31-46`); no hero or pictures. Proof: MOBILE SYNC (`16-nacha-ach-and-the-zero-cost-money-path/checks/mobile-sync.js`).

## 2. The investor side today

Shared by both editions unless noted: the same JS renders both; `index.html` loads `tokens, base, portal, console, esign, diy` CSS, the self-serve pages also `books, signin, filings, tax, inbox, reports` (diff of the pages' link lists). `body.edition-diy` is set by `app.js:779` and used once (`console.css:145`): the only existing hook to scope a self-serve-only look.

| Screen (route) | File:line | Look now (phase 18) | Classes and tokens |
|----------------|-----------|---------------------|--------------------|
| Frame: top row, masthead, tab row, footer | portal.js:79-118 | 4px `--brand-fill` rule; 44px top row with name and Sign out link; 76px white masthead, lockup centred; 52px sticky tab row, Ysabeau SC tabs, 2px brand underline, Ask me anything at its right; navy footer. ≤900px one 64px bar with lockup, magnifier, Menu | `.pt .pt-mast .pt-top .pt-head-in .pt-tabs .pt-nav .help-entry .pt-menu .pt-foot` (portal.css:13-93, 578-604); `--brand-fill --nav-* --color-night` |
| Home (`overview`) | portal.js:754-797 | hero band (only if a hero exists) then head, two columns: notices, calls, Portfolio capital ladder and 4-figure row, Investments ledger, Latest updates; side: Latest offerings, Company overview, Recent documents | `.hm-banner .hm-head .hm-grid .sec .pf-bars .lad-* .kpis .tbl.tbl-stack .hold .ov-*` (portal.css:140-202, 246-270) |
| Investments, one investment, portfolio | portal.js:800-960 | figure rows, ledgers with totals, holding-period timeline, key terms, latest update (text), payments, documents | `.figs .tbl-stack .tl .terms .cols .capital-tbl` |
| Open offerings list, subscribe | portal.js:244-250, 413-500 | text rows: name, type, summary, minimum, close date, "Review and subscribe"; no picture | `.offers .offer .done-box` |
| Distributions | portal.js:967-1077, charts.js | ledger and annotated column chart | `.tbl` + charts.js |
| Documents | portal.js:1078+ | list grouped by category | `.doc-*` |
| Updates | portal.js:717-752 | feed of posts (text only) | `.feed .post` |
| Account, preferences, security, two-step | portal.js:1380, 1508-1692 | settings sections in panels | `.sec`, fields |
| Sign-in | portal.js:1727-1805 | form panel beside hero or engraved plate (plate hidden ≤900px) | `.auth .auth-card .auth-art .auth-engrave` (portal.css:392-402, 651) |
| Investor sign-in screens (code, set-up, reset, accept) | signin.js:146-640 | `.sg-investor` card | signin.css |
| Invitation flow (`invite-<token>`) | onboarding.js:3655-3720+ | header with lockup, note, Ask; step list; form panel | `.ivf-* .ob-*` (diy.css, portal.css:421+) |
| Activation and bank update (`onboarding`) | onboarding.js:684-700+ | header, steps, form panel | `.ob-*`; managed path hash-checked (section 4) |
| Join link (`join-<id>`) | diy.js:236-260 | header, offering summary, form | `.pt .ob-*` diy.css |
| E-sign signer (`sign-<id>`), signature dialog | esign.js:2975+, 2722; signature.js | signing bar, page drawing, adoption dialog | `.es-* .sg-*` esign.css |
| Messages | inbox-ui.js:447 | inbox list and thread | `.msg-*` inbox.css |
| Data room (`room`) | dataroom-ui.js:823, 1076 | consent, document list, viewer with watermark | `.dr-*` inbox.css |
| Tax document link (`taxdoc-<token>`) | taxlink.js:410 | standalone page | `.txl-*` tax.css |
| Co-investor (`co-<token>`) | coinvestor.js:441-444 | standalone page | `.co-*` esign.css |
| Unsubscribe | portal.js:1983 | message page | `.pt` |

Phase 18 proofs that measure these screens today: INVESTOR FRAME (`look-investor-frame.js`, 5 parts: exact 44/76/52/64 px rows, 3px double rule, Ysabeau SC 16px, help-entry ≤240px, footer on `--color-night`), INVESTOR PAGES LOOK (`look-investor-pages.js`, 5 parts: ladder 16px tracks, figure row, ledger rules, phone statement blocks, chart columns 16/20px), LOOK FLOWS, LOOK ESIGN, LOOK FOUNDATION.

## 3. Pictures

### 3.1 What exists
| Picture | Upload control | Accepts | Limit | Resize | Stored | Shown |
|---------|----------------|---------|-------|--------|--------|-------|
| Logo | `logo-file` console.js:4405, 4491-4514 | PNG, JPEG, WebP, SVG | 400 KB file | none (raw data URL, EXIF kept) | tenant.logo.image | lockup, favicon, emails (PNG/JPEG/GIF only), PDFs |
| Sign-up logo | `diy-logo` diy.js:98-110 | PNG, JPEG, SVG (accept attr) | 600 KB, toast only, no type check in code | none | tenant.logo.image | as logo |
| Hero | `hero-file` console.js:4529-4556 | PNG, JPEG, WebP | 20 MB input | canvas to JPEG, widths 1920→1024, quality 0.82→0.6, data URL ≤520,000 chars (console.js:4516-4527) | tenant.home.hero | Home banner (desktop and phone), sign-in art (desktop only), Brand Studio preview |
| Report photos | `rb-photo` reports-ui.js:670-700 | any image the browser decodes | 12 per template | canvas JPEG ≤1,600 px, 0.82 | NS.ops.files (`rp-<tenant>-<n>`) | report previews and PDFs only |
| Investor ID photos | onboarding.js:402 | image/PDF | n/a | none | file store | sponsor only (personal) |

Validation of a picture data URL: `safeImage` (`brand.js:521-523`: png, jpeg, webp, gif, svg+xml base64 only).

### 3.2 Serving and limits on the server
- Page CSP: `img-src 'self' data: blob:`, `connect-src 'self'`, `font-src 'self' data:`, `frame-src 'self' blob:` (`server/lib/pages.mjs:226-238`): pictures must come from the portal's origin, a data URL or a blob URL; no outside image host.
- Workspace body ≤32 MB (`workspace.mjs:57`); file ≤25 MB (`workspace.mjs:58-59`); request body helper `readRaw` (`http.mjs:7`).
- Files are served as attachments, sandboxed, `no-store` (`workspace.mjs:548-555`), readable by a console role with `view` (`personal` for identity documents), and by an investor only when the file is a document in their part (`investor-view.js:221-225`, `workspace.mjs:657-668`). The served sign-in page has no session: it can read only `/v1/workspace/brand`.
- Static assets: `pages.mjs:24-29` serves png, jpg, jpeg, svg, webp, ico from `assets/` with `Cache-Control: no-cache` (sample pictures shipped in `assets/` would be served this way).

### 3.3 Where a picture could be shown on the investor side today
Only two slots: the Home banner and the sign-in art, both the single hero. Places with no picture slot: offering rows and the subscribe page (`portal.js:244-250, 413+`), the investment page (`portal.js:901-959`), Updates posts (`portal.js:717-752`), Company overview (`portal.js:582-595`), the invitation and join headers, the data room, emails (`emails.js:205` holds the logo only).

### 3.4 What is missing for "more possible pictures from the sponsor"
| Surface | Missing piece |
|---------|---------------|
| Offering and property galleries | an `offering.pictures` list (cover + gallery, caption, alt text, order), an upload control on the offering page (console.js offering view), a gallery on the investment page and the open-offering rows; invitation snapshot field so a server-opened invitation shows them (invitations.js:546-560 builds `offering` today without pictures) |
| Holding photos | report photos exist per holding but only in report templates; reusing them on the investment page needs a shared picture record |
| Team photos | no team or "about" section at all (tenant has no team list); needs `tenant.team[]` (name, title, photo, short bio) and a page or Company overview block |
| Hero and login imagery | one hero serves both; no separate sign-in picture, no phone crop or focal point (`object-fit: cover` crops the centre, portal.css:141, 402), no sign-in picture on phones (portal.css:651), no hero on the served sign-in page (portal.js:1716) |
| Email headers | no header image; the server keeps one inline part (mail.mjs:381); a second inline part means a server change and server tests |
| Updates and notices | no picture on a post or notice |
| Alt text and captions | none of today's pictures carries alt text (hero `alt=""`, portal.js:762) |

### 3.5 White-label and privacy constraints on pictures
- Investors must never see Carrow & Vale, a vendor or a model name (19-CONTEXT). A picture's file name, EXIF "Software" tag or a CDN host name can carry a vendor name: re-encode through canvas (drops metadata) and never show file names to investors.
- EXIF location: a property photo taken on a phone carries GPS. The hero and report pipelines strip it by re-encoding; the logo pipeline does not (`console.js:4500-4513` stores the raw file). New picture uploads must re-encode.
- SVG: allowed for logos via `<img>` (scripts do not run in `<img>`); keep SVG out of galleries.
- A public sign-in picture is readable by anyone who knows the workspace id (as the brand endpoint is today); the owner decides whether that is acceptable (question Q8).
- Investors' own uploads are never shown to other investors.
- Library photographs (Hallmark ships 755 Wikimedia Commons photos, CC0/PD/CC BY/CC BY-SA) need a credit line on the page for CC BY and CC BY-SA [CITED: /root/.claude/skills/hallmark/references/imagery.md §2]; 18-UI-SPEC §7.14 says "No stock photos" for phase 18.

### 3.6 Storage options (for the owner, CLAUDE.md rule on outside services)
| Option | Cost | Speed | Trade-offs |
|--------|------|-------|-----------|
| A. Data URLs in the tenant JSON (today's way) | none | slow: every investor GET and every saved version carries every picture | breaks in the browser preview: the whole workspace sits in localStorage (`workspace.js:25-54`), about 5 MB per origin [ASSUMED]; ten sealed copies per save on the server |
| B. Files in the existing store (recommended) | none | one request per picture, blob URL | needs one investor read line, one public line for the sign-in picture, and cache headers (today `no-store`); preview mode uses IndexedDB, already proven for reports |
| C. Outside image service (Cloudflare Images, R2) | $5/100k stored + $1/100k delivered; R2 $0.015/GB-month [CITED] | fastest (CDN, resizing) | paid account and key (forbidden to agents), outside origin in CSP, vendor host visible in image URLs, the sponsor's pictures held by a third party |

## 4. The checks and proofs a phase-19 change will hit

| Check (file) | What it holds today | Needs a deliberate, named update if the investor look changes completely? |
|--------------|--------------------|---------------------------------------------------------------------------|
| SAME SCREENS (`18-ui-overhaul/checks/same-screens.js`, `screens18.js`; 11 parts, 34+ dialog rows) | every screen's words, actions, headings and charts identical between base and tree, only rules C1-C7, M, CH allowed; no vendor name or outside request added | YES. Every new option, upload control, gallery, caption and page is a new word or action: a phase 19 rule set (named, exact, with self-test faults) or a scoped exclusion per new element, never a blanket pass. Screens it does not walk yet must be added before they change (as 18-01's binding item (a)) |
| INVESTOR FRAME (`look-investor-frame.js`, 5) | today's masthead geometry | YES: replaced by a phase 19 frame check; kept for the managed edition if it stays unchanged |
| INVESTOR PAGES LOOK (`look-investor-pages.js`, 5) | ladder, figure row, ledgers, chart | YES: replaced; the data assertions (base sums, chart texts, data-labels) must survive into the new check |
| LOOK FLOWS, LOOK ESIGN, LOOK FOUNDATION (`look-flows.js`, `look-esign.js`, `look-foundation.js`) | onboarding/invitation/join look; signer bar and field geometry within 0.5px; tokens and fonts | YES for the look parts; the e-sign field geometry (PC-18-04-2) must stay |
| BRAND MARKS (`brand-marks.js`, 10) | case "report": "only brand-fill and brand-fill-ink are new" vs e6e89912 (line 415) | YES as soon as brand.js derives a new token |
| PHONE LAYOUT (`06-*/checks/phone-layout.js`) | phone floors (16px fields, 24px targets, no sideways page, dialog X); desktop "nothing may move" except the PHONE_LAYOUT_18 entry (line 91-101) | YES: a phase 19 entry like PHONE_LAYOUT_18 (present, words, reachable), or a new base recorded with the diff shown to the owner; phone floors unchanged |
| STATUS MATH MANAGED_SLICES (`06-*/checks/status-math.js:55-64`) | 16-hex hashes of onboarding.js `LABELS`, `stepsFor`, `stepAccreditation`, `stepReview`, `validate`, `applyToInvestor`, the whole `NS.views.onboarding = {` object (with the 18-09 header undo pair), and data.js `ACCRED` | YES if any line of those slices changes (even for the self-serve look): each change needs a named undo pair as HEADER_18_09, or the managed render path must be left byte-identical |
| Managed-same parts (PORTAL MAIL `13/invite-mail.js`, ROLES FLOW, NDA ESIGN, press-and-co-investor, filings, statements, engine-books) | managed screens equal the base under screens18's rules | pass unchanged only if index.html's output is unchanged (Q1) |
| HELP CHAT, HELP PREVIEW, REAL FIRM (07, 06) | exactly one `.help-entry` in the investor tab row (≤900px: icon in the bar), none in managed | YES if the tab row moves |
| Help guide (`server/help/guide.md`, `server/test/help-guide.test.mjs:130-134`) | sponsor ≤48,000 bytes (46,267 after guide trim 2: 1,733 bytes free), investor ≤20,000 (15,131: 4,869 free), rules ≤6,000; anchors verbatim on screen; `console-brand` entry guide.md:435-450 | YES: every new Brand Studio option belongs in the guide; it will not fit in 1,733 bytes without another trim; preview help data regenerated (`make-help-data.mjs`) |
| Server tests (`cd server && node --test`) | 676 pass / 676 on 32ebf8d6 (measured this session, 57.8 s) | YES for any server change (picture lines, brand endpoint fields, invitation firm fields, mail inline parts): each plan declares +N exactly |
| White-label scans | `word.test.mjs` (forbidden word in every shipped file), SCREEN EDGES `PLATFORM = /Carrow|\bVale\b/` (`screen-edges.js:97`), `lib.js:551` VENDORS (includes "Powered by"), investor-signin.js:341-420 (no platform name), SAME SCREENS' per-screen vendor scan | must keep passing; new labels, mark names, alt texts and sample pictures' metadata scanned too |
| OWN FONTS, NO NETWORK, CSP pages (15 `pages.js`) | own-origin fonts, zero outside requests | any outside image or font host fails them |
| ROLES TABLE, `roles-table.test.mjs`, ACTION_PERMISSION (`app.js:495-515`) | every action's permission | every new upload/remove action needs a `configure` line |
| MOBILE SYNC (`16-*/checks/mobile-sync.js`) | mobile copies equal the web files | rerun `node mobile/scripts/sync-core.js` after brand.js or tenants.js changes |
| Preview build (`.planning/tools/preview/build.py`) | copies every tracked file under `assets/` with an extension (342 files last build), escapes control bytes | sample pictures shipped in `assets/` enlarge the artifact; pictures uploaded in the preview live in that browser only |
| sloplint (Hallmark) | baseline below | the new CSS must not add FAIL; 18-12's sloplint18.sh runs on DOM snapshots |

### 4.1 sloplint baseline (today's CSS)
`node /root/.claude/skills/hallmark/scripts/sloplint.mjs assets/css/*.css --genre modern-minimal --scope app` on 32ebf8d6: **84 FAIL, 1 REFLEX, 3 WARN, 2 WAIVED, 8 ANSWERED, 8 DISMISSED, 30 NOTE across 12 files** (exit 1). FAIL by gate: 48 x 24a (a raw spacing length where a `--space-*` token exists), 35 x 48 (a colour literal outside the token block), 1 x 56 (two sticky `top:0` bars, filings.css:9). FAIL by file: reports.css 21, inbox.css 21, console.css 11, portal.css 10, esign.css 9, diy.css 9, signin.css 2, filings.css 1; base.css, tokens.css, tax.css 0. REFLEX 37 (four font families incl. Caveat, esign.css:263). WARN 40 contrast 2.13:1 on `.cs-bar .cs-bell-n` (console.css:194) and on the destructive dialog buttons (portal.css:476); WARN F24 `.sg-dlg` (esign.css:504). Full output: `.planning/phases/19-brand-and-investor-overhaul/sloplint-baseline.txt`. The render tier did not run here.

## 5. Gap list

Folded in from **19-MARKET-RESEARCH.md** (written in parallel and committed 2026-12-07; its "Option catalogue" table has 41 rows, its section 1.3 the table-stakes/rare split, section 2 the picture evidence, section 4 the pitfalls). Every row below is the market study's option and its evidence, set against what this portal has today (read from the code, section 1). "Missing" options are candidates for the owner's "all of custom options it can", not decisions. The market study's own limits apply: many vendor help centres were read through a search engine, and "not found" there means no public evidence, not absence [CITED: 19-MARKET-RESEARCH.md "How this was researched"].

**Headline.** Of the market's 41 options, this portal has 10, has 11 in part and lacks 20 (two of them, full colour roles and dashboard colours, locked on purpose by phase 18's palette; one, embedding, blocked by the page CSP). The lacking ones are nearly all pictures and page content (offering cover and gallery, team photos, images in text, video, gallery mode, section order, focal point, alt text, image-quality warning, dark-mode logo); the market study finds pictures "the weakest area across the market" and the five image and colour tools no investor portal has (focal point, alt text, quality warning, contrast guard, curated palette) "tools a product could compete on" [CITED: 19-MARKET-RESEARCH.md Executive summary 3-4, section 5]. This portal already has one of those five (the automatic contrast guard, `brand.js:243-251`, with the open 4.27:1 shortfall, Q15) and part of another (a full token set derived from two colours, `brand.js:210-421`).

| # | Option (market study) | Market evidence | Here today | Where / what is missing |
|---|------------------------|-----------------|-----------|--------------------------|
| 1 | Primary logo | table stakes | Have | 24 marks or upload (section 1, rows 7-11) |
| 2 | Logo on login and sign-up page | common | Have | sign-in lockup portal.js:1733, 1784; served sign-in via brand endpoint |
| 3 | Dark-mode logo variant | rare (Tamarac) | Missing | one image only; plate option (brand.js:531) is the only aid on dark grounds |
| 4 | Favicon | rare (SponsorCloud) | Partial | derived from the logo or mark (brand.js:572-589); no own upload |
| 5 | Primary brand colour | table stakes | Have | colors.primary |
| 6 | Secondary colour | rare (AngelList) | Have | colors.accent |
| 7 | Full colour roles | rare (Tamarac, some locked) | Missing by design | phase 18 locks paper, ink, frame and state colours (18-UI-SPEC "White label", D-07, D-13) |
| 8 | Dashboard background and font colour | rare (InvestNext) | Missing by design | as 7 |
| 9 | Light and dark modes | rare (Tamarac) | Have | appearance, the viewer's own choice wins (app.js:346-352) |
| 10 | Custom fonts | rare, staff-built only | Partial | 7 curated pairs from the portal's own origin (brand.js:126-182); no upload |
| 11 | Custom portal domain | common, often paid | Partial | a field; the browser matches host to firm (app.js:229); no server routing or certificates (Q10) |
| 12 | Emails from the sponsor's domain | common | Have | per-workspace sender domains (server/lib/senders.mjs; mail.mjs:382-385) |
| 13 | Logo in system emails | table stakes | Have, in part | PNG/JPEG/GIF only; WebP and SVG logos become text (emails.js:164-171) |
| 14 | Advanced email design (header, footer, images, presets) | rare (Anduin) | Missing | one fixed layout, primary colour only (emails.js:159-215); one inline part (mail.mjs:381) |
| 15 | Notification signature | rare (SponsorCloud) | Missing | an invitation can carry a sender's note (emails.js:221) but there is no firm signature setting |
| 16 | Branded PDF reports and notices | common | Have | reports-pdf.js:177-202, 582-626; statements documents.js:15 |
| 17 | Login-page background image | rare | Partial | the hero doubles as it, desktop only (portal.css:651), never on the served sign-in (portal.js:1716) |
| 18 | Custom login or welcome message | rare | Have, in part | sign-in heading and text (console.js:4440-4441); no welcome line on Home |
| 19 | Portal home cover or banner | rare | Have | one hero (portal.js:761-762) |
| 20 | Hero or firm-level metrics | rare (Juniper Square) | Have | three headline figures (console.js:4417-4419) |
| 21 | Homepage visibility control | rare | Missing | Home sections fixed (portal.js:778-795) |
| 22 | Offering cover or showcase image | table stakes for offering pages | Missing | offering rows are text (portal.js:244-250) |
| 23 | Offering photo gallery | common | Missing | no picture on the investment or subscribe page (portal.js:413+, 901-959) |
| 24 | Gallery display mode | rare (Covercy) | Missing | |
| 25 | Images inside offering text | rare (Covercy) | Missing | offering summary and update are plain text |
| 26 | Video on offering | common | Missing | page CSP `frame-src 'self' blob:` (pages.mjs:233) blocks outside players; a change to the CSP is an owner decision |
| 27 | Team section with photos | rare (Covercy) | Missing | no team list in the tenant |
| 28 | Section rename, reorder, hide | rare (Covercy) | Missing | |
| 29 | Offering visibility by investor segment | common | Partial | rule-based, not a setting: holders, raising offerings, invited investors (investor-view.js:126) |
| 30 | Track-record showcase | rare | Partial | "About your firm" (600 characters) and three figures only |
| 31 | Multi-language portal | rare (Covercy) | Missing | English only |
| 32 | Preview as investor before publishing | rare | Have, in part | "View portal" per investor (console.js:924) and the Brand Studio mini preview (console.js:4353-4379); no drafts: changes are live at once |
| 33 | Configurable dashboards | common | Missing | |
| 34 | Embedding in the sponsor's own site | rare (Passthrough) | Missing, blocked | `frame-ancestors 'none'` (pages.mjs:235) |
| 35 | Image focal point or crop | absent in the market | Missing | `object-fit: cover` crops the centre (portal.css:141, 402) |
| 36 | Image alt text | absent in the market; WCAG 1.1.1 | Missing | hero `alt=""` (portal.js:762) |
| 37 | Stock-image library | absent | Missing | Q9 |
| 38 | Image-quality warning | absent in the market | Missing | no size check beyond 20 MB in (console.js:4538) |
| 39 | Automatic contrast guard | absent in investor portals (Okta has it) | Have | `--brand-fill`, `ensureContrast`, Brand Studio report (brand.js:92-103, 243-251, 411-418); shortfall Q15 |
| 40 | Curated palette from one brand colour | rare | Partial | full light/dark token set derived from two colours (brand.js:210-421) and 9 presets (console.js:4317-4327) |
| 41 | Social links and disclaimer or footer as settings | unverified | Partial | footer disclosure and postal address yes; no social links |

**Market reading that bears on the design (findings, not decisions):** the top tier controls the result rather than adding knobs (Tamarac's Starter template, AngelList's staff-built design); "regal" in the evidence means restraint, serif with sans, tabular figures, a muted palette with one action colour and real photography; pitfalls are unreadable brand colours, soft or badly cropped photos, logos lost in dark mode, too many colours and stock photos [CITED: 19-MARKET-RESEARCH.md Executive summary 6-8, section 4]. The market's published picture sizes run from a 16:7 1280x560 cover (InvestNext) to a 1440x1005 login cover (SponsorCloud) and gallery images of 832x400 or more, 6 MB at most (Verivest) [CITED: 19-MARKET-RESEARCH.md section 2.2].

**Fixes found in the code (not market items):** the hero hint promises a primary-colour band that is never drawn (console.js:4414 vs portal.js:761-762, Q16); "Round" corners exist in brand.js:188 but are not offered (console.js:4426); the marks picker draws in Manrope, not the firm's face (console.js:4386); the served sign-in page and server-opened invitations drop the firm's type pair, corners, header style, appearance and hero (sections 1.5, Pitfall 8).

## 6. Decisions the owner's words do not settle

Each is a question with a recommended default and its reason. None is assumed; the orchestrator asks them (push notification; 15-minute rule).

**Status: RESOLVED (2026-12-07). The owner's answers are recorded verbatim in 19-CONTEXT.md, section "Owner's answers (2026-12-07, verbatim)"; this table is kept as the record of the questions asked.**

| # | Resolution | Pointer |
|---|------------|---------|
| Q1 | RESOLVED: managed edition unchanged, index.html byte-identical | 19-CONTEXT.md "Settled by it", Q1 line |
| Q2, Q3, Q4, Q7, Q8, Q11, Q14, Q15, Q16 | RESOLVED: recommended default taken, owner's "go with your choices" | 19-CONTEXT.md "Owner's answers", first quote |
| Q4 direction | RESOLVED: Direction B default under the 15-minute rule, one stored setting (NS.DEFAULT_DIRECTION) | 19-CONTEXT.md "OQ-1 default taken under the 15-minute rule" |
| Q5 | RESOLVED: recommended default, widened by the owner to a page creator and customisation of every client-facing part, Brand Studio for integration, UI UX Pro Max for the look | 19-CONTEXT.md "Owner's answers", quotes 1 to 5 |
| Q6, Q9 | RESOLVED: sponsor's own photos only, portal's own file store, no outside service | 19-CONTEXT.md "Settled by it", Q6/Q9 line |
| Q10 | RESOLVED: setting kept, routing and certificates later as hosting work | 19-CONTEXT.md "Settled by it", Q10 line |
| Q12, Q13 | RESOLVED: emails get header picture and accent only, layout unchanged; statements and report PDFs unchanged | 19-CONTEXT.md "Settled by it", Q12/Q13 line |

| # | Question | Recommended default | Reason |
|---|----------|--------------------|--------|
| Q1 | Does phase 19 change the managed edition (index.html)? | No: index.html stays byte-identical; the new look and new options are self-serve only (scoped under `body.edition-diy`, render branches on `NS.EDITION.diy`) | Every phase has kept it; its proofs (managed-same parts, MANAGED_SLICES) stay valid; the owner can extend later. Cost: shared CSS and render code must branch. |
| Q2 | Does 18-12 (phase 18's closing walk and iPhone check) run before phase 19? | Run 18-12 now for the console, e-sign sender, reports and dialogs; move its investor-side owner check into phase 19's closing check | The owner would otherwise check an investor look that phase 19 replaces; the console look stays. |
| Q3 | Does phase 18's D-02 ("only the look changes: no word, flow or data change") bind phase 19? | Yes for everything that exists (words, steps, figures, routes, roles); new options, pictures and their labels are additive and each is named in the proofs; the investor layout may move freely | "look nothing like it does now" asks for layout freedom; new options need new words. |
| Q4 | Mockups first? | Yes: two clearly different investor directions on Home, an investment page with a gallery, and sign-in, at 390 and 1280, for the owner to choose before any build | Phase 18 needed four rounds (D-09 to D-17); building before approval wastes his time and money. |
| Q5 | Which new options (section 5 table)? | Pictures (all surfaces in 3.4) with the market's open gaps done well (focal point, alt text, quality warning), dark-mode logo, favicon upload, "Round" corners, served sign-in and invitations honouring every brand setting, email header picture; the other "Missing" rows on request | The owner's explicit asks are pictures and thoroughness; the rest is offered, not assumed. |
| Q6 | Where are pictures stored? | Option B (existing file store, section 3.6) | No new vendor, no key, no cost; proven on the iPhone path. Option C presented with its cost. |
| Q7 | Picture limits? | Re-encoded to JPEG, long edge 2,400 px for hero/sign-in and 1,600 px for gallery, quality 0.82, refuse inputs over 20 MB; per offering 12, team 24, firm gallery 12; sponsor total 100 MB [ASSUMED numbers] | Matches the existing hero (20 MB input) and report (12 photos, 1,600 px) limits; a full-width picture needs about 2,400 px (Hallmark imagery §2). |
| Q8 | May the sign-in picture be public (readable without signing in, like the brand endpoint)? | Yes, the sign-in picture only; every other picture needs an investor session | The sign-in page has no session; the brand endpoint already shows logo and colours publicly. |
| Q9 | Stock imagery or sponsor-supplied only? | Sponsor-supplied only on live portals; the four sample firms may get library photographs (with the required credit line) only if the owner asks | 18-UI-SPEC §7.14 said no stock photos; credits on investor pages; a stock picture misrepresents a real property. |
| Q10 | Custom domains: real routing in phase 19? | No: keep the field; server host routing and certificates are a separate infrastructure task | It is hosting work, not branding, and needs the owner's hosting choice. |
| Q11 | Per-offering branding (logo/colour per offering)? | Cover picture and gallery per offering yes; separate logo/colour per offering no | Pictures are asked for; per-offering colours risk breaking the contrast guard and white-label consistency. |
| Q12 | Emails in the new look (header picture, accent)? | Header picture and accent yes; layout stays (phase 13 owner-checked) | Emails are part of "the portal branding"; the layout was checked by the owner in phase 13. |
| Q13 | Report PDFs and statements in the new look? | Not in phase 19 (hash-checked outputs; 18-UI-SPEC Q2 kept them) | Risk to proven outputs. |
| Q14 | Mobile app? | Not in phase 19 beyond `sync-core` of brand.js/tenants.js | The app is not in the owner's request. |
| Q15 | `--brand-fill-ink` shortfall (worst 4.27:1) | Fix in phase 19 by darkening the fill until white reaches 4.5:1 | It is the contrast guard of the brand system the owner asks to make thorough; open since 18-03. |
| Q16 | Hero hint text that promises a colour band | Draw the band or correct the sentence (owner picks) | Today the sentence is untrue (console.js:4414 vs portal.js:761). |

## 7. Risks and a suggested plan

### Risks
1. **Look approval loop.** "Nothing like it does now" has no target; without approved mockups plans will be rebuilt (phase 18 precedent). Mitigation: Q4 before planning the look plans.
2. **Proof replacement read as loosening.** Replacing INVESTOR FRAME / INVESTOR PAGES LOOK / SAME SCREENS rules can hide regressions. Mitigation: every replaced assertion listed old→new; data assertions (sums, labels, chart texts, field geometry) kept; self-test faults for each new rule.
3. **Managed drift.** Shared portal.css/portal.js/onboarding.js; a self-serve change leaking into index.html fails managed-same and MANAGED_SLICES. Mitigation: `body.edition-diy` scoping, edition branches, managed checks in every plan's verify.
4. **Storage blow-up.** Pictures in the tenant JSON overflow localStorage in the preview and multiply server versions. Mitigation: files (Q6).
5. **iPhone specifics.** HEIC uploads, Safari WebP encode, Safari losing IndexedDB Blobs (already handled, `operations.js:529-543`), large canvases on older iPhones [ASSUMED limit]. Mitigation: JPEG output, bytes not Blobs, the owner's iPhone check.
6. **Help guide cap.** 1,733 bytes free in the sponsor guide. Mitigation: a guide plan that trims with the facts-kept proof.
7. **Parallel builds on shared files.** portal.js, portal.css, console.js, onboarding.js are touched by most plans. Mitigation: the wave split below.
8. **No WebKit here.** Chromium iPhone profile stands in; the owner's iPhone check is the only Safari proof.

### Suggested plan (waves; plans in one wave share no file)
Before wave 1: 19-UI-SPEC (gsd-ui-researcher) with mockups and the owner's choice (Q4), and the owner's answers to Q1-Q3, Q6-Q9.

| Wave | Plan | Files (own) | Depends on |
|------|------|-------------|-----------|
| 1 | 19-01 Proof tools: phase 19 rule set in SAME SCREENS, new investor look checks replacing INVESTOR FRAME/PAGES LOOK for self-serve, picture checks (upload, re-encode, EXIF gone, limits), BRAND MARKS report update, PHONE LAYOUT phase-19 entry, gate19.sh with self-test | `.planning/phases/19-*/checks/*`, `18-ui-overhaul/checks/brand-marks.js`, `screens18.js`, `06-*/checks/phone-layout.js` | UI-SPEC |
| 1 | 19-02 Brand engine: new options and tokens in brand.js derive/apply, tenants.js template and samples, brand-fill-ink fix (Q15), sync-core | `assets/js/brand.js`, `assets/js/tenants.js`, `mobile/src/core/brand.js`, `mobile/src/core/tenants.js` | UI-SPEC |
| 1 | 19-03 Picture store: client picture module (re-encode, ids, blob URL cache), server investor read line and public sign-in picture line, cache headers, brand endpoint fields, server tests +N | new `assets/js/pictures.js`, `assets/js/investor-view.js`, `server/lib/workspace.mjs`, `server/index.mjs`, `server/test/pictures.test.mjs`, page script lists (`diy.html`, `portal.html`) | Q6-Q8 |
| 2 | 19-04 Investor foundation and frame: tokens, base, the new frame (masthead/tabs/footer) self-serve only | `tokens.css`, `base.css`, `portal.css`, `portal.js` shell/footer part | 19-01, 19-02 |
| 2 | 19-05 Brand Studio: every new option, uploads, preview, guide entry | `console.js` brand view, `console.css`, `app.js` ACTION_PERMISSION | 19-02, 19-03 |
| 2 | 19-06 Emails: header picture, accent, raster logo for WebP/SVG | `emails.js`, `server/lib/mail.mjs`, server tests | 19-03 |
| 3 | 19-07 Investor pages and pictures: Home, investments, offering galleries, updates, team, sign-in | `portal.js`, `portal.css`, `charts.js` | 19-04, 19-05 |
| 3 | 19-08 Onboarding, invitation, join, signer, messages, data room, tax link, co-investor in the new look; invitation snapshot brand fields | `onboarding.js`, `diy.js`, `diy.css`, `esign.css`, `inbox.css`, `tax.css`, `signin.css`, `invitations.js`, `server/lib/invitations.mjs`, `06-*/checks/status-math.js` (named undo pairs) | 19-04 |
| 3 | 19-09 Help guide and preview help data (trim with facts-kept proof) | `server/help/guide.md`, `server/lib/help-guide.mjs`, `.planning/tools/preview/help-data.js` | 19-05 |
| 4 | 19-10 Closing: owner path walked failures first at 390 and 1280, dark and garish firms, sloplint, every check family, preview build, the owner's iPhone check | walkthrough files only | all |

`portal.css` is in 19-04 and 19-07 (different waves); `portal.js` the same. 19-08's `invitations.js` is console-side and owned by no other plan.

## Common Pitfalls

### Pitfall 1: Pictures in the tenant JSON
**What goes wrong:** the preview's localStorage refuses the save; the console shows the storage note (`app.js:663`, `workspace.js:39-46`); every investor download grows. **Avoid:** file ids in the tenant, bytes in the file store. **Warning sign:** `tenant` JSON over a few hundred KB.

### Pitfall 2: Raw uploads keep EXIF (GPS, device, software names)
**Avoid:** always redraw on a canvas and export JPEG (as `fitHero`). **Check:** a picture check reads the stored bytes and finds no APP1/Exif segment.

### Pitfall 3: WebP output on iPhone
Safari's canvas returns PNG for `image/webp` [CITED: WebKit bug 226950; MEDIUM]. **Avoid:** JPEG output; accept WebP input only.

### Pitfall 4: Files served `no-store` as attachments
Today's file route (`workspace.mjs:548-555`) forbids caching; a gallery re-downloads on every page. **Avoid:** a picture route with an ETag and private caching, or the client's blob URL cache (`reports-ui.js:965-978` pattern).

### Pitfall 5: Managed edition changed by shared code
**Avoid:** edition branches and `body.edition-diy`; run managed-same parts and STATUS MATH in each plan.

### Pitfall 6: New tokens break BRAND MARKS "report"
**Avoid:** update `brand-marks.js:415`'s expected list by name in 19-01.

### Pitfall 7: New actions refused by the role table
**Avoid:** add each to `ACTION_PERMISSION` (`app.js:495-515`) as `configure`; ROLES TABLE and `roles-table.test.mjs` rerun.

### Pitfall 8: Served pages lose the brand
Any new option must also travel through `GET /v1/workspace/brand` (`workspace.mjs:687`) and the invitation firm (`invitations.mjs:86-110`), or the served sign-in and server-opened invitations will not show it.

### Pitfall 9: Text over pictures
A sponsor picture behind text fails contrast unpredictably. **Avoid:** text beside pictures or on a scrim measured at 4.5:1; the phase 18 area rule for brand colour.

## Code Examples

Existing pattern to reuse for every new picture (re-encode, bound, strip metadata):
```js
// Source: assets/js/reports-ui.js:615-651 (C-11)
const k = Math.min(1, 1600 / Math.max(w0, h0));
cv.width = Math.max(1, Math.round(w0 * k)); cv.height = Math.max(1, Math.round(h0 * k));
ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, cv.width, cv.height);
ctx.drawImage(img, 0, 0, cv.width, cv.height);
cv.toBlob((b) => resolve(b), 'image/jpeg', 0.82);
// then: await NS.ops.files.put(id, blob)  (server store when served, IndexedDB otherwise; operations.js:588-594)
```

Existing scoping hook for a self-serve-only look:
```css
/* Source: assets/js/app.js:779 sets the class; assets/css/console.css:145 uses it */
body.edition-diy .pt { /* self-serve investor rules only */ }
```

## State of the Art

| Old approach | Current approach | Impact |
|--------------|------------------|--------|
| Pictures as data URLs in settings | Pictures as stored files with ids, resized on upload, served with caching | Smaller saves, faster pages, working browser preview |
| WebP everywhere | JPEG output where Safari encodes; WebP only where the encoder exists | iPhone uploads work |

## Assumptions Log

| # | Claim | Section | Risk if wrong |
|---|-------|---------|---------------|
| A1 | localStorage holds about 5 MB per origin (Safari, Chrome) | 3.6, Pitfall 1 | the preview might hold more or less; the recommendation (files) stands either way |
| A2 | Proposed picture limits (2,400/1,600 px, 12/24/12 counts, 100 MB total) | Q7 | owner may want other numbers; they are defaults to confirm |
| A3 | Older iPhones limit canvas size | Risk 5 | a very large photo may fail to redraw; the 20 MB input cap and a downscale loop mitigate |
| A4 | Which options the market offers | 5 | taken from 19-MARKET-RESEARCH.md, whose vendor help pages were partly read through a search engine; "not found" there is not proof of absence |

## Open Questions (RESOLVED)

1. 19-MARKET-RESEARCH.md section 6 lists what it could not verify (Juniper Square fields, several custom-domain claims); the gap list carries those rows as evidence, not certainty. **RESOLVED (2026-12-08, plan check pass 3):** no phase 19 plan builds on an unverified row (no plan names Juniper Square); custom domains are settled by the owner's Q10 answer (keep the setting; routing and certificates later as hosting work), see 19-CONTEXT.md "Settled by it", Q10 line.
2. Q1-Q16 above: RESOLVED (2026-12-07), see the status table in section 6 and 19-CONTEXT.md "Owner's answers (2026-12-07, verbatim)" and "OQ-1 default taken under the 15-minute rule".
3. Whether HEIC (iPhone camera default) decodes in Chromium-based desktop browsers for sponsors uploading from a Mac: not measured here; Safari decodes it [ASSUMED]. The picture check should test a HEIC input. **RESOLVED by design (2026-12-08, plan check pass 3):** NS.pictures.accept (19-08) decodes HEIC only when the browser itself decodes it (createImageBitmap or Image succeeds) and otherwise shows the HEIC sentence of 19-UI-SPEC §14; PICTURES19 'refuse' tests a HEIC input that Chromium cannot decode (lib19.pictures heic.heic, 19-01); the owner's own phone photos are uploaded in 19-25 Task 3 step 2. Safari's decoding stays [ASSUMED] until that check; nothing depends on it, since an undecodable HEIC is refused with its sentence rather than stored.

## Environment Availability

| Dependency | Required by | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node | server tests, checks, sloplint | yes | runs `node --test` (676 tests, 57.8 s) | none needed |
| Chromium via Playwright (checks) | look checks, SAME SCREENS | yes (phase 18 checks run on main per AUTOPILOT) | as installed | none |
| WebKit | Safari proof | no (AUTOPILOT, 18-UI-SPEC) | none | owner's iPhone check |
| Hallmark sloplint | look gate | yes | 2.0.0 (`/root/.claude/skills/hallmark`) | none; render tier did not run (no puppeteer-core) |
| UI UX Pro Max | design research | yes (`.agents/skills/ui-ux-pro-max/scripts/search.py`) | as installed | none |
| python3 | preview build | yes | as installed | none |

UI UX Pro Max queries run this session (raw output not kept): `--domain ux` "image gallery responsive images lazy loading" (lazy-load below the fold, size images, max-width), "hero image text overlay contrast" (4.5:1 text), "image alt text aspect ratio layout shift" (alt text, reserve space); `--design-system "private wealth investor portal luxury regal photography"` returned a motion-heavy black-and-white system with outside Google Fonts: rejected, it contradicts D-13/D-14 and the own-origin font rule.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Node's test runner (server); browser checks with Playwright Chromium (`.planning/phases/*/checks/*.js`, last line `NAME: PASS (parts run: N)`); gate18.sh |
| Config file | `server/package.json` (`node --test`); `.planning/phases/18-ui-overhaul/checks/gate18.sh` |
| Quick run command | `cd server && node --test test/<file>.test.mjs`; `NODE_PATH=$(npm root -g) node <check>.js --only <part>` |
| Full suite command | `cd server && node --test` (676 on 32ebf8d6) and gate18.sh (or a gate19.sh) |

### Phase requirements → test map (proposed; requirement IDs are defined at planning)
| Behaviour | Test type | Command (to exist) |
|-----------|-----------|--------------------|
| New brand options derive tokens and keep contrast | unit (vm) | `node 19-*/checks/brand19.js` |
| Picture upload re-encodes, strips EXIF, honours limits | browser | `node 19-*/checks/pictures.js --only upload` |
| Investor sees own firm's pictures only; sign-in picture public, others not | server | `cd server && node --test test/pictures.test.mjs` |
| Served sign-in and invitations show every brand setting | browser + server | `node 19-*/checks/served-brand.js` |
| New investor look at 390 and 1280, phone floors | browser | `node 19-*/checks/look19-*.js`, PHONE LAYOUT |
| Existing words, flows, figures unchanged (plus named phase 19 rules) | browser | SAME SCREENS with the phase 19 rules |
| Managed edition unchanged (Q1 default) | browser + hash | managed-same parts, STATUS MATH |
| No vendor name, forbidden word, outside request | server + browser | `node --test test/word.test.mjs`, SCREEN EDGES |

### Sampling Rate
- Per task commit: the plan's own checks and the server file it touches.
- Per wave merge: full server suite and the full gate on the merged tree.
- Phase gate: everything green, then the owner's iPhone check.

### Wave 0 gaps
- [ ] phase 19 checks folder and gate19.sh (19-01)
- [ ] `server/test/pictures.test.mjs` (19-03)
- [ ] sample pictures for checks (generated JPEGs with an EXIF GPS block, a HEIC sample, an oversized file) built by the check itself, never shipped in `assets/`

## Security Domain

### Applicable ASVS categories
| ASVS category | Applies | Standard control |
|---------------|---------|-----------------|
| V2 Authentication | no change | existing sessions |
| V3 Session management | yes (picture reads) | investor session for every picture except the public sign-in picture |
| V4 Access control | yes | `configure` to upload or remove; investor reads limited to their firm's pictures; role table lines |
| V5 Input validation | yes | type sniffing of bytes (as `server/index.mjs:731-735` imageType), size caps before decode, re-encode client-side, `safeImage` for data URLs |
| V12 Files and resources | yes | sealed blobs, `X-Content-Type-Options: nosniff`, no SVG in galleries, no file names shown |
| V6 Cryptography | existing vault | `vault.sealBytes` (no new crypto) |

### Known threat patterns
| Pattern | STRIDE | Mitigation |
|---------|--------|-----------|
| Location or device data in photos | Information disclosure | canvas re-encode |
| Script in an SVG picture | Tampering | SVG only as logo inside `<img>`; never inline SVG from uploads |
| Enumerating another firm's pictures by id | Information disclosure | ids checked against the session's workspace; public line serves only the sign-in picture |
| Oversized upload exhausting memory | Denial of service | `readRaw` limits, 20 MB input cap, per-firm total |
| Vendor name in served URLs or metadata | White-label breach | own-origin paths, no vendor host, metadata stripped |

## Sources

### Primary (HIGH: read in this tree, 32ebf8d6)
- `assets/js/brand.js`, `tenants.js`, `console.js` (4317-4562), `portal.js`, `onboarding.js`, `invitations.js`, `diy.js`, `emails.js`, `reports-ui.js`, `reports-pdf.js`, `operations.js`, `investor-view.js`, `app.js`, `edition.js`, `workspace.js`
- `assets/css/tokens.css`, `base.css`, `portal.css`, `console.css`
- `server/lib/workspace.mjs`, `pages.mjs`, `invitations.mjs`, `mail.mjs`, `http.mjs`; `server/test/help-guide.test.mjs`, `word.test.mjs`, `roles-table.test.mjs`; server suite run: 676/676
- `.planning/phases/18-ui-overhaul/18-UI-SPEC.md`, `18-CONTEXT.md`, `18-12-PLAN.md`, `deferred-items.md`, `checks/*`; `06-*/checks/status-math.js`, `phone-layout.js`, `screen-edges.js`; `.planning/tools/preview/build.py`; `.planning/AUTOPILOT.md`
- Hallmark `SKILL.md`, `references/imagery.md`; sloplint run (baseline above)

### Secondary (MEDIUM)
- [Cloudflare Images pricing](https://developers.cloudflare.com/images/pricing), [R2 pricing](https://developers.cloudflare.com/r2/pricing/index.md)
- [WebKit bug 226950: canvas cannot export image/webp](https://bugs.webkit.org/show_bug.cgi?id=226950); [caniuse toBlob webp](https://caniuse.com/mdn-api_htmlcanvaselement_toblob_type_parameter_webp)
- [InvestNext: 5 key features of investor portals](https://www.investnext.com/blog/5-key-features-of-best-in-class-real-estate-investor-portals/); [Cash Flow Portal custom branding](https://www.cashflowportal.com/products/custom-branding)

### Tertiary (LOW)
- `.planning/phases/19-brand-and-investor-overhaul/19-MARKET-RESEARCH.md` (option catalogue of 41 rows, sections 1.3, 2, 4, 5, 6), folded into section 5; its limits are stated there.

## Metadata

**Confidence breakdown:**
- Inventory of options, pictures, screens and checks: HIGH (read from code, cited by line).
- Picture architecture recommendation: MEDIUM (built on existing proven pipelines; browser limits partly assumed).
- Gap list against the market: MEDIUM (the market study, partly second-hand vendor evidence; the "here today" column is HIGH, read from code).

**Research date:** 2026-12-07
**Valid until:** the next merge touching brand.js, console.js's brand view, portal.js, workspace.mjs or the phase 18 checks; re-measure the server count and guide bytes at plan time.
</content>
</invoke>
