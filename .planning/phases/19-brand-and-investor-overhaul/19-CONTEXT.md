# Phase 19: brand and investor overhaul - owner's request (context)

Recorded 2026-12-07. The owner's words, verbatim (the only source of scope; nothing is inferred from them):

> ok we have to overhaul the portal branding, right now its kind of cheap, it needs to be very encompassing and
> thorough, use claude deep research and super powers as well as gsd to plan all of custom options it can, the investor
> side needs to be overhauled as well, it needs more possible pictures from the sponsor and a very professional modern
> but yet regal look, use ui/ux pro max, hallmark, and any other ui tool you would like to get that you think would
> help, the investor should look nothing like it does now, use the same approach building after planning build the
> plans your self with as many builders/agents/cloudsessions in tandom as possible

## What the request names

1. The portal's branding (the sponsor's own brand on the portal) is overhauled: "very encompassing and thorough", "all of
   custom options it can".
2. The investor side is overhauled: "more possible pictures from the sponsor", "a very professional modern but yet regal
   look", "the investor should look nothing like it does now".
3. Tools: Claude deep research, Superpowers, GSD (research, plan, plan check), UI UX Pro Max, Hallmark (installed
   2026-12-07 from github.com/Nutlope/hallmark at 04977e1 into /root/.claude/skills/hallmark; the owner's earlier
   "not until I say" is answered by this request).
4. Building: after planning, the orchestrator builds the plans itself with as many builders, agents and cloud sessions
   in parallel as possible.

## Standing rules that still hold (from earlier owner decisions; the researcher and planner must not reverse them)

- White label: the sponsor's brand, never Carrow & Vale, a vendor or a model name, on investor-facing screens.
- Nothing is called ready before the owner has checked it on his iPhone; failures reported first.
- No paid API calls; no API key is given to any agent.
- The managed edition (index.html) has been kept unchanged by every self-serve phase so far. Whether phase 19 changes it
  is an OPEN QUESTION for the owner, not a default.
- Phase 18 (the regal look) is built through 18-11; 18-12 (its closing gate and owner check) is not built.

## Open questions for the owner (to be asked, never assumed)

The researcher and planner list every decision the request does not settle (for example: the managed edition; whether
phase 18-12 still runs before phase 19; where sponsor pictures are stored and their size limits; stock imagery or
sponsor-supplied only) as questions with a recommended default each.

## Owner's answers (2026-12-07, verbatim)

> go with your choices but give the look of the portal alot of customilaity options for the sponsor, only theyre photos
> but the abillity to customize where they go, think of a drag and drop web page creator

Settled by it:
- Q1 managed edition: unchanged (index.html stays as it is); the new look and options are self-serve only.
- Q6/Q9 pictures: the sponsor's own photos only (no stock library), stored in the portal's own file store (no outside service, no cost).
- Q10 custom domains: keep the setting; real routing and certificates later as hosting work.
- Q12/Q13: emails get the header picture and accent colour, layout unchanged; statements and report PDFs unchanged.
- NEW (owner): "a lot of customizability options" for the look, and the sponsor chooses WHERE their photos go: a drag-and-drop page creator for the investor-facing pages.

> complete customibillity of the client facing parts of the portfolio

(owner, 2026-12-07, verbatim; he then corrected "portfolio" to "portal") Meaning: every client-facing (investor-facing) part of the portal is customisable through
the page creator and brand system, not only Home, offering pages and sign-in. One limit is stated to the owner, not assumed: the figures, documents, required steps and
legal text an investor relies on can be moved and restyled but not removed or altered.

> yes it needs to be a brand studio, not nessicarially for logo creation but for integration within the portal

(owner, 2026-12-07, verbatim) Meaning: the Brand Studio is where the sponsor brings in their existing brand (logo files and
variants, colours, fonts from the self-hosted list, their photos) and integrates it across every client-facing part of
the portal, with the page creator. No new logo-making tools are added; the existing marks for firms without a logo stay
as they are.

> and by integratino i mean customibility of the portal

(owner, 2026-12-07, verbatim) "Integration" means customisability of the portal: the Brand Studio is the place where the
sponsor customises the whole client-facing portal (brand assets, theme, the page creator, preview).

> use ui/ux pro max so it doesent look cheap

(owner, 2026-12-07, verbatim) UI UX Pro Max is required for the look (styles, palettes, type, UX guidelines), with its
recommendations recorded in the UI-SPEC and the mockups reviewed against it before the owner sees them.

## OQ-1 default taken under the 15-minute rule (2026-12-07 23:14 UTC)
- Asked 22:55 UTC (artifact + push 23:05); no answer by 23:14. Default: **Direction B, "The Private Bank"**, is the standard template.
- Why: the owner asked that the investor side "look nothing like it does now"; direction A keeps today's type pair (Brygada 1918 + Ysabeau Office), B changes it (Bona Nova + Hanken Grotesk) and the layout. A ships as a template the sponsor can choose. With B, OQ-4 (phone tab strip ending "Sign out") and OQ-5 (B's type pair as the standard) follow.
- Reversible: the default template is one stored setting; the owner's later choice replaces it.

## Owner's orders on the investor layouts (2026-12-08, verbatim)

> can you include both layouts as a customization option?

> create 10 different layouts in total and include them

> they dont all have to follow the same private investment portal layout, be creative

Interpretation (the orchestrator's, not the owner's words): the ten layouts are the Brand Studio's choices for the whole
investor side and they replace looks A and B; stored 'a' and 'b' keep working by mapping to a layout. Approved Home
mockups h..q are in mockups/layouts (plans 19-26 to 19-43).

## 2026-12-08 05:08 UTC: no owner answer in 15 minutes; defaults applied

Asked 04:51 UTC (push notification); no answer by 05:08 UTC. Recorded decisions, each a named constant the owner can
change with one line:
1. Default layout for a firm with nothing stored: **office** (Private Office), `NS.DEFAULT_LAYOUT` in assets/js/tenants.js.
   Why: the recorded standard was B, and B maps to office, so a firm that never chose keeps its nearest look.
2. Stored looks map **a -> quarterly, b -> office**, `LEGACY_LAYOUT` in assets/js/brand.js. Why: each A/B pair shares
   structure with its layout (A editorial, serif-led, ruled -> Quarterly; B modern banking with a dark bar and plates ->
   Private Office).
3. Accent: **the sponsor's primary colour** in place of the mockups' gold (`--lay-accent` tokens derived in brand.js).
   Why: the Brand Studio is the sponsor's own branding.
4. Page creator: **kept**; the layout sets the arrangement and the sponsor's blocks sit between the layout's sections and on
   custom pages (19-17, 19-18, 19-21 amended). Why: the owner asked for the page creator.
Also ruled by the orchestrator (P5, for the owner's check in 19-42): nothing the investor or sponsor has today stops
working; every layout honours Appearance (light/dark/system) with a dark token variant (Night Desk: a light variant);
Header color and Corners keep working where the layout has that surface; Header shape is set by the layout; the Studio
shows "{Layout} sets this." in place of a control a layout sets.

## Orchestrator ruling B4 (2026-12-08): the sponsor's blocks on every investor-frame page

On the owner's verbatim words "complete customibillity of the client facing parts" (BR-17): the sponsor's blocks sit
between the layout's sections on EVERY investor-frame page (Home, Investments, one investment, Distributions, Documents,
Updates, Messages, Account) and on custom pages, not only on Home. The layout sets the arrangement; each page renders
through the layout's sections (`section[data-area]`) with a block slot after each pageSchema area (19-29 Home, 19-44 the
other pages). This widens recorded decision 4 above.

## 2026-12-08 06:09 UTC: Atrium's figures (no owner answer in 15 minutes; default applied)

19-27 measured that neither face of Atrium's pair (Cinzel, Josefin Sans) has tabular figures (fontTools: no tnum;
tabular-nums at 40px: Cinzel '1111' 59.25 vs '8888' 88.33, Josefin Sans 52.64 vs 83.69). Asked 05:53 UTC (push
notification): "Set Atrium's numbers in Cormorant Garamond?" No answer by 06:09. Default applied: Atrium sets every
figure (amounts, percentages, dates in tables, the total and the four figures) in Cormorant Garamond with
`font-variant-numeric: lining-nums tabular-nums`; headings stay Cinzel and body text stays Josefin Sans. Reason:
Cormorant Garamond is already self-hosted (19-27, tabular yes), it is a classical serif in the same register as Cinzel,
and figures that do not line up in columns read as careless in a financial statement. The alternative, proportional
Cinzel figures, would keep the mockup's look exactly but leave columns ragged. Reversible: one figures face on the atrium
layout (19-38).
