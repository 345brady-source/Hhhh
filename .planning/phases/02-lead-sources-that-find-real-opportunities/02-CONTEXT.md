# Phase 2: Lead sources that find real opportunities - Context

**Gathered:** 2026-11-29
**Status:** Ready for planning

<domain>
## Phase Boundary

Make each desk's PRIMARY lead source the place its real opportunities are, inside the existing `prospector/` engine (connector registry `src/sources/`, scoring `src/qualify.js`, crawler `src/crawl.js`, pipeline `src/pipeline.js`):
- **IB:** middle-market businesses found online (Form D stays as a secondary source).
- **Alt finance:** UCC liens for all 50 states + DC from free sources, plus a new small-business crawler.
- **HNW:** licensed professionals.

Sending, verification, replies, HubSpot and the UI framework already exist (Phase 1) and are not redesigned here; this phase adds sources, scoring and a coverage view.
</domain>

<decisions>
## Implementation Decisions

### Operator feedback that triggered this phase
- **D-01:** Form D is "shots in the dark" for IB and HNW. Keep it, but lower its priority (lower base scores, not the default primary source).

### IB: middle market online
- **D-02:** Primary IB targets are middle-market businesses found online. **Highest priority: $2.5M–$50M revenue**, then $50M–$500M.
- **D-03:** Size must be estimated from free data and shown with its reason. Use PPP loan FOIA data (loan amount and jobs reported → payroll → revenue band) and DOL Form 5500 (plan participants → headcount; the sponsor signer is a named person). Add company-website signals (founded year, employee count, locations, "family-owned"/"third generation").
- **D-04:** Web/map discovery of companies by industry and region feeds the same scoring.

### Alt finance: UCC in all 50 states (+DC), free only
- **D-05:** Free sources only, no paid feeds (operator choice, 2026-11-28/29).
- **D-06:** A per-state registry for all 50 states + DC records the access mode (open data / free portal sweep / no free access), the status and why. It is shown in the UI as a coverage table; states without free automated access are marked not covered.
- **D-07:** Automate: free open data (CT `xfev-8smz`, OR `snfi-f79b`, CO data.colorado.gov), plus secured-party-name sweeps of **every free state search portal**, slowly. Operator explicitly chose "every free portal" even where terms forbid scripts (e.g. NC); record that override in the registry entry. Candidates from research: NY, CA, FL, NM, PA, CO, OR, MO, ND, MA, SC, KY and others marked free.
- **D-08:** Sweeps use the MCA funder dictionary (`src/mca.js`) as the list of secured-party names, and feed the existing stacking, tax and SBA logic.

### Alt finance: small-business crawler (new)
- **D-09:** Industries: trades and construction (HVAC, plumbing, roofing, electrical, landscaping, GCs); restaurants and food; trucking and auto (trucking, repair, body shops, dealers, towing); retail, salons and spas, medical/dental/vet practices, gyms.
- **D-10:** Geography: all U.S., state by state (largest states first), continuously.
- **D-11:** Discovery: OpenStreetMap (Overpass API) plus Brave Search's free tier (operator adds a free key). City business-license open data where available.
- **D-12:** Worth emailing only with a **real website of its own plus a named owner/manager with a verified email**. No other gate was selected; still score by signals.

### Excluded states (operator, 2026-11-29)
- **D-16:** **No Texas businesses** for the small-business crawler or for any alt-finance opportunity. Skip TX in the crawler's state rotation, and disqualify alt-finance leads located in TX at ingest, whatever the source (UCC, USAspending, small business). TX UCC portal work is not needed. Implement as a per-desk "excluded states" setting (alt_finance default: TX) so it can be changed in the UI. IB and HNW are unaffected.

### HNW: licensed professionals
- **D-13:** Professions: physicians and surgeons, dentists and orthodontists, attorneys, CPAs, professional engineers.
- **D-14:** Include **all active licensees**; scoring sorts by profession earnings, seniority (license/admission year) and owner/partner status found on the firm site.
- **D-15:** Sources: NPPES individual providers nationally (split queries past the 1,200-result API cap), NY attorney registrations (data.ny.gov `eqw2-r5nb`: name, firm, address, phone, year admitted), CT state licenses (data.ct.gov `ngch-56tr`: PROFESSIONAL ENGINEER, CERTIFIED PUBLIC ACCOUNTANT LICENSE/CERTIFICATE, Physician/Surgeon, Dentist, ARCHITECT, with issue date), California DCA and Florida DBPR license files where reachable. Email comes from the practice/firm website (crawl attorney/team/provider bio pages).

### HNW: retirees (operator, 2026-11-29)
- **D-17:** Add HNW retiree sources (signal family `retiree_*`):
  - **Senior/emeritus professionals:** titles on firm websites such as "of counsel", "emeritus", "retired partner", "senior/founding partner", plus seniority from license data (licensed or admitted 35+ years ago; NY attorneys `year_admitted`; CT `issuedate`).
  - **Owners who sold their company:** FTC early-termination notices (acquired party), acquisition press releases (RSS), and Form 144 sales by former officers. The owner/founder of the acquired company is the lead.
  - **Foundation trustees:** IRS EO BMF + 990-PF (private foundations with assets of $1M+; trustees/officers named).
  - **Retired-status licensees:** e.g. CT `status = RETIRED` and `VOLUNTARY NON-RENEWAL` for physicians, dentists, CPAs and engineers. Low email reachability: only emailed when a verified email is found (e.g. via a foundation/firm site); never guess personal emails.
- **D-18:** Retiring-executive 8-K announcements were NOT selected; leave them out.
- **D-19 (operator, 2026-11-29):** The acquisition/news feed list must include **Bloomberg** (free public feeds at feeds.bloomberg.com, e.g. markets/deals news RSS: headlines and links only, articles paywalled) alongside PR Newswire, GlobeNewswire and Business Wire M&A feeds. Feeds are a configurable list in the source params. Headlines are parsed for "X acquires/to acquire Y" to identify the acquired company, whose owner/founder becomes the retiree/liquidity lead. Bloomberg was not reachable from the build container: plan fixture tests plus a first live run on the server.

### Claude's Discretion
- Connector internals, table shapes, scoring weights, UI layout of the coverage table.
- Order of portal adapters, which can be built and verified live.
- Middle-market revenue estimation formulas (state the heuristic).
</decisions>

<specifics>
## Specific Ideas

- The operator wants leads that are real opportunities, with the evidence visible ("why this lead").
- Earlier in the project: free sources preferred and no compliance gates.
</specifics>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

- `.planning/PROJECT.md` — scope and decisions
- `.planning/ROADMAP.md` — Phase 2 goal and success criteria
- `.planning/research/SOURCES-ALT-FINANCE.md` §3.2 — state-by-state UCC access table (portals, secured-party search, bulk, terms)
- `.planning/research/SOURCES-IB.md` — PPP, Form 5500, size estimation, succession signals
- `.planning/research/SOURCES-HNW.md` — NPPES, licensing boards, DO-NOT-USE list
- `prospector/README.md` — current engine
- `prospector/src/sources/index.js`, `socrata.js`, `public.js`, `sec.js` — connector pattern (async generators yielding candidates)
- `prospector/src/qualify.js` — scoring
- `prospector/src/crawl.js`, `src/pipeline.js` — website discovery, crawl, contact selection
</canonical_refs>

<code_context>
## Existing Code Insights

- Connectors are async generators yielding `{ external_key, signal_type, signal_summary, evidence, company, person, facts }`; `src/pipeline.js` `ingest()` stores and scores them.
- `src/sources/socrata.js` already has a UCC layout abstraction (`UCC_LAYOUTS` ct/or) and the generic `dataset` connector.
- `src/sources/public.js` has NPPES (organizations), USAspending and CSV (streaming parser).
- Scoring (`scoreLead`) runs at ingest, before crawling, so web-discovered leads need size signals gathered by the connector itself.
- `http.js` provides polite fetch (per-host spacing, robots).
- Tests: `node --test`, fixtures with fake web (`test/helpers.js` `fakeWeb`) and fake SMTP.
- This container's network allowlist limits live verification (SEC, data.ct.gov, data.ny.gov, data.oregon.gov, data.colorado.gov, data.sba.gov, npiregistry, usaspending, bizfileonline.sos.ca.gov, floridaucc.com, efast.dol.gov are allowed). Node fetch needs `NODE_USE_ENV_PROXY=1` here.
</code_context>

<deferred>
## Deferred Ideas

- Paid UCC feeds and nationwide UCC APIs (operator declined).
- Google Places (paid) for discovery.
- Phase 3: tuning from reply data.
</deferred>

---

*Phase: 02-lead-sources-that-find-real-opportunities*
*Context gathered: 2026-11-29*
