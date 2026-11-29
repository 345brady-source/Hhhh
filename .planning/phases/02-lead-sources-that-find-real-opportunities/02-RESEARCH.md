# Phase 2: Lead sources that find real opportunities - Research

**Researched:** 2026-11-29
**Domain:** Free U.S. public-data lead sources (UCC liens, PPP/Form 5500, OSM/Brave discovery, license registries, retiree signals) wired into the existing `prospector/` async-generator connector engine
**Confidence:** MEDIUM overall (HIGH for the live-verified sources below; LOW for the hosts this container could not reach)

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

#### Operator feedback that triggered this phase
- **D-01:** Form D is "shots in the dark" for IB and HNW. Keep it, but lower its priority (lower base scores, not the default primary source).

#### IB: middle market online
- **D-02:** Primary IB targets are middle-market businesses found online. **Highest priority: $2.5M–$50M revenue**, then $50M–$500M.
- **D-03:** Size must be estimated from free data and shown with its reason. Use PPP loan FOIA data (loan amount and jobs reported → payroll → revenue band) and DOL Form 5500 (plan participants → headcount; the sponsor signer is a named person). Add company-website signals (founded year, employee count, locations, "family-owned"/"third generation").
- **D-04:** Web/map discovery of companies by industry and region feeds the same scoring.

#### Alt finance: UCC in all 50 states (+DC), free only
- **D-05:** Free sources only, no paid feeds (operator choice, 2026-11-28/29).
- **D-06:** A per-state registry for all 50 states + DC records the access mode (open data / free portal sweep / no free access), the status and why. It is shown in the UI as a coverage table; states without free automated access are marked not covered.
- **D-07:** Automate: free open data (CT `xfev-8smz`, OR `snfi-f79b`, CO data.colorado.gov), plus secured-party-name sweeps of **every free state search portal**, slowly. Operator explicitly chose "every free portal" even where terms forbid scripts (e.g. NC); record that override in the registry entry. Candidates from research: NY, CA, FL, NM, PA, CO, OR, MO, ND, MA, SC, KY and others marked free.
- **D-08:** Sweeps use the MCA funder dictionary (`src/mca.js`) as the list of secured-party names, and feed the existing stacking, tax and SBA logic.

#### Alt finance: small-business crawler (new)
- **D-09:** Industries: trades and construction (HVAC, plumbing, roofing, electrical, landscaping, GCs); restaurants and food; trucking and auto (trucking, repair, body shops, dealers, towing); retail, salons and spas, medical/dental/vet practices, gyms.
- **D-10:** Geography: all U.S., state by state (largest states first), continuously.
- **D-11:** Discovery: OpenStreetMap (Overpass API) plus Brave Search's free tier (operator adds a free key). City business-license open data where available.
- **D-12:** Worth emailing only with a **real website of its own plus a named owner/manager with a verified email**. No other gate was selected; still score by signals.

#### Excluded states (operator, 2026-11-29)
- **D-16:** **No Texas businesses** for the small-business crawler or for any alt-finance opportunity. Skip TX in the crawler's state rotation, and disqualify alt-finance leads located in TX at ingest, whatever the source (UCC, USAspending, small business). TX UCC portal work is not needed. Implement as a per-desk "excluded states" setting (alt_finance default: TX) so it can be changed in the UI. IB and HNW are unaffected.

#### HNW: licensed professionals
- **D-13:** Professions: physicians and surgeons, dentists and orthodontists, attorneys, CPAs, professional engineers.
- **D-14:** Include **all active licensees**; scoring sorts by profession earnings, seniority (license/admission year) and owner/partner status found on the firm site.
- **D-15:** Sources: NPPES individual providers nationally (split queries past the 1,200-result API cap), NY attorney registrations (data.ny.gov `eqw2-r5nb`: name, firm, address, phone, year admitted), CT state licenses (data.ct.gov `ngch-56tr`: PROFESSIONAL ENGINEER, CERTIFIED PUBLIC ACCOUNTANT LICENSE/CERTIFICATE, Physician/Surgeon, Dentist, ARCHITECT, with issue date), California DCA and Florida DBPR license files where reachable. Email comes from the practice/firm website (crawl attorney/team/provider bio pages).

#### HNW: retirees (operator, 2026-11-29)
- **D-17:** Add HNW retiree sources (signal family `retiree_*`):
  - **Senior/emeritus professionals:** titles on firm websites such as "of counsel", "emeritus", "retired partner", "senior/founding partner", plus seniority from license data (licensed or admitted 35+ years ago; NY attorneys `year_admitted`; CT `issuedate`).
  - **Owners who sold their company:** FTC early-termination notices (acquired party), acquisition press releases (RSS), and Form 144 sales by former officers. The owner/founder of the acquired company is the lead.
  - **Foundation trustees:** IRS EO BMF + 990-PF (private foundations with assets of $1M+; trustees/officers named).
  - **Retired-status licensees:** e.g. CT `status = RETIRED` and `VOLUNTARY NON-RENEWAL` for physicians, dentists, CPAs and engineers. Low email reachability: only emailed when a verified email is found (e.g. via a foundation/firm site); never guess personal emails.
- **D-18:** Retiring-executive 8-K announcements were NOT selected; leave them out.

### Claude's Discretion
- Connector internals, table shapes, scoring weights, UI layout of the coverage table.
- Order of portal adapters, which can be built and verified live.
- Middle-market revenue estimation formulas (state the heuristic).

### Deferred Ideas (OUT OF SCOPE)
- Paid UCC feeds and nationwide UCC APIs (operator declined).
- Google Places (paid) for discovery.
- Phase 3: tuning from reply data.
</user_constraints>

<phase_requirements>
## Phase Requirements (ROADMAP Phase 2 success criteria; no formal IDs)

| ID | Description | Research Support |
|----|-------------|------------------|
| SC-1 | IB default sources produce middle-market companies (not just Form D) with a size estimate and its reason in lead detail | PPP FOIA (verified URLs, columns, sizes) + revenue heuristic §IB-1; Form 5500 (URL pattern; fields assumed) §IB-2; website size regexes (tested) §SIG; OSM/Brave discovery §SB |
| SC-2 | Sources screen shows a UCC coverage table for 50 states + DC; automated states produce MCA/tax/SBA leads | 51-row registry §UCC-REG; verified adapters CT, OR (open data + portal), CO (4 datasets), KY (ID feed) §UCC |
| SC-3 | HNW default sources produce named professionals with profession and seniority in the score breakdown; email via practice/firm site | NPPES NPI-1 behaviour (verified live) §HNW-1; NY attorneys + CT licenses SoQL (verified) §HNW-2/3; retiree sources §HNW-R |
| SC-4 | A small-business discovery source finds businesses by area and category; the crawler returns owners and contacts | Overpass QL + Brave design §SB (Overpass unreachable here: build against fixtures, live run on server) |
| SC-5 | Existing tests pass; each new connector has a fixture test + one live run where reachable | Baseline: `npm test` = 19 pass / 0 fail on Node 22.23.5 (verified); live-run matrix §Validation |
</phase_requirements>

## Summary

The live checks changed the picture a lot against the prior desk research. **Four UCC sources are buildable now and verified end to end:** CT (`xfev-8smz`, refreshed 2026-11-28) and OR (`snfi-f79b` monthly, plus the OR portal's secured-party search with filing detail) are already in code. **Colorado** publishes four joinable Socrata datasets (filing, debtor, secured party, collateral; refreshed 2026-11-26, about 8,000 transactions in November). **Kentucky** exposes every filing's detail page by a sequential internal ID (`search.aspx?filing=N`), with debtor, secured party, both addresses and collateral text, at roughly 100–150 filings a day. That is effectively a free daily feed. Every other "free" portal that could be reached is behind bot protection or a paywall. CA (bizfile) and MA run Imperva Incapsula, PA and MO run Cloudflare managed challenges, SC shows debtor names only after a paid retrieval ($17 for two filings), and ND needs a registered account. NY shut its old UCC app; the new `ucc-efiling.dos.ny.gov` is blocked here. NM's host was unreachable from the egress (502). FL (`floridaucc.com` apex) is blocked here. The ~35 remaining state portals were all blocked by this container's allowlist, so they stay "unverified".

For **IB**, the PPP FOIA files are live at fixed URLs on data.sba.gov. That site is now **Drupal 11, not CKAN**, so `package_show` returns 404. The files are `public_150k_plus_240930.csv` (452 MB, range requests supported) plus 12 `public_up_to_150k_N_240930.csv` files. The loan amount of the ≥$150K file maps almost exactly onto the $2.5M+ revenue floor. The Form 5500 bulk host (`askebsa.dol.gov`) blanket-redirects to `www.askebsa.dol.gov`, which is blocked here. Its URL pattern is known, but the column names are training knowledge and must be verified on the server. For **HNW**, the NPPES API was characterised live. `skip` above 1000 is **silently clamped** (no error). Postal-code wildcards (`068*`) work, name wildcards need two leading characters, and `taxonomy_description` is a substring match across *all* of a provider's taxonomies, so dental hygienists come back for "Dentist". NY attorneys and CT licenses are verified with exact status values. The retiree sources (FTC early-termination HTML, Form 144 "Former Officer", IRS EO BMF per-state CSVs) are verified. The 990-PF XML host `apps.irs.gov` is blocked here.

**Primary recommendation:** Build in this order: (1) shared UCC core plus registry, then CO and KY adapters, plus the OR portal sweep as a freshness add-on. (2) PPP loader with revenue bands as the IB primary. (3) NPPES NPI-1 with adaptive splitting plus CT and NY license connectors. (4) OSM/Brave small-business source (fixture-tested; live run on the server). (5) Retiree sources (FTC, Form 144 former officer, BMF). Put CA, PA, MO and MA in the registry as `portal_sweep` / `blocked: bot protection` rather than building browser automation. Every bot-protected portal would need a headless browser, which is a large new dependency and fragile.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| UCC state registry (51 entries, mode/status/blocker/terms) | Backend: static module `src/ucc-states.js` | DB (`sources` last_status per state) + UI table | Static facts in code; live status comes from source runs |
| UCC adapters (open data, portal sweep, ID feed) | Backend connectors `src/sources/ucc-*.js` | `http.js` (session/cookies) | Same async-generator contract as `ucc()` |
| Stacking/tax/SBA classification | Backend `src/mca.js` + shared `uccCore` | — | Already exists; must be reused, not duplicated (D-08) |
| PPP / Form 5500 bulk loaders | Backend connectors (streaming CSV, unzip) | Filesystem cache (download once) | 0.4–1.1 GB files; stream, never load into memory |
| Revenue/size estimation + reason | Backend `src/size.js` (pure functions) | `qualify.js` uses `facts.size` | Scoring runs at ingest, so connectors must attach size facts |
| Website size signals | Backend `crawl.js` (extract) | `pipeline.enrichCompany` stores `facts`/`size_signals` | Found during crawl; needs re-score after enrichment |
| OSM/Brave discovery | Backend connector `src/sources/discover.js` | `crawl.js` for owners/contacts | Discovery yields companies with website; crawl finds people |
| Excluded states (D-16) | Backend `pipeline.ingest` (desk-aware) | Settings/desk column + UI | `scoreLead` is desk-agnostic; the exclusion must sit where `deskId` is known |
| Coverage table | Frontend `public/app.js` | API `GET /api/ucc-coverage` | Reads registry + sources |
| HNW license connectors | Backend (Socrata `dataset` generalisation + NPPES NPI-1) | crawl bio pages | Email comes only from firm/practice site |

## Standard Stack

No new runtime dependencies are needed. Everything is built on what is already in `package.json` plus Node 22 built-ins.

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| Node.js built-in `fetch` + `node:sqlite` | Node 22.23.5 (verified here) | HTTP, DB | Already the engine's base (`engines: >=22.5`) |
| cheerio | ^1.2.0 (in package.json) | Parse portal HTML (OR, KY, SC, FTC), crawl pages | Already used by `crawl.js` |
| `src/http.js` `fetchText`/`fetchJson` | in repo | Polite per-host spacing, retries, size cap | Every connector must go through it |
| `src/sources/public.js` `csvRows`/`parseCsvLine` | in repo | Streaming CSV | Handles quoted fields; reuse for PPP, BMF, NPPES, 5500 |
| System `unzip` (Info-ZIP) via `child_process.spawn('unzip', ['-p', zip, member])` | present at `/usr/bin/unzip` here | Stream CSV out of the NPPES / Form 5500 zips | Avoids a new npm dependency; Node has no built-in zip reader |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| `yauzl` | 3.4.0 on npm (`github.com/thejoshwolfe/yauzl`) | Pure-JS zip streaming | Only if the server has no `unzip` binary. `[ASSUMED]`: legitimacy check could not run (see audit) |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| HTTP adapters for CA/PA/MO/MA | Playwright/puppeteer headless browser | Gets past Incapsula/Cloudflare only some of the time, adds about 150 MB of Chromium, and these anti-bot systems escalate. Not recommended in this phase; record as blocked |
| Overpass API | Geofabrik state `.osm.pbf` extracts + a PBF parser | No rate limits, but needs a new dependency and GB downloads. Keep as a later option |
| NPPES API splitting (locked by D-15) | NPPES monthly bulk zip (1.13 GB, verified) | Bulk gives all ~9M records in one pass with no cap. D-15 locks API splitting; the bulk file is noted as a fallback only |

**Installation:** none (`npm install` unchanged). Server prerequisite: `apt-get install -y unzip` if missing.

## Package Legitimacy Audit

| Package | Registry | Age | Downloads | Source Repo | slopcheck | Disposition |
|---------|----------|-----|-----------|-------------|-----------|-------------|
| yauzl (fallback only) | npm | many years (v3.4.0, modified 2026-06-07) | not checked | github.com/thejoshwolfe/yauzl | not run | `[ASSUMED]`: only if `unzip` is unavailable; planner must gate with `checkpoint:human-verify` |

**Packages removed due to slopcheck [SLOP] verdict:** none
**Packages flagged as suspicious [SUS]:** none
*slopcheck could not be installed in this session (`pip install` was refused by the permission system). The recommended path installs no packages.*

---

## UCC: Verified access details (alt finance)

### Shared mechanics (all UCC adapters)
- Output contract stays the same as `socrata.js` `ucc()`: rows `{ filing, type, status, lien, date, debtor, address, city, state, zip, secured }` go into the existing grouping, stacking, `classifySecuredParty` and `yield` logic. **Refactor `ucc()` into `uccCore(stateCode, rows, history?)`** so every adapter shares one implementation (D-08).
- external_key stays `ucc:{state}:{normDebtor}:{zip}` so a debtor found by both the OR dataset and the OR portal merges.

### CT: open data. VERIFIED (already built)
- `GET https://data.ct.gov/resource/xfev-8smz.json` (SoQL). rowsUpdated **2026-11-28** `[VERIFIED: live api/views]`.
- Columns: `id_lien_flng_nbr, id_ucc_flng_nbr, lien_status, cd_flng_type, tx_lien_descript, debtor_nm_last/first/mid/suff/pref, debtor_nm_bus, debtor_ad_str1/str2/city/state/zip, sec_party_nm_*/sec_party_nm_bus, sec_party_ad_*, dt_lapse, dt_accept, cd_volume, cd_start_page, qt_pages` `[VERIFIED]`. The existing `UCC_LAYOUTS.ct` matches.

### OR: open data. VERIFIED (already built)
- `https://data.oregon.gov/resource/snfi-f79b.json`, "UCC List of Filings Entered Last Month", rowsUpdated **2026-11-04** (monthly). Columns `lien_type, original_file_number, file_number, file_type, filing_date, lapse_date, party_type, entity_type, entity, mail_addr_1, mail_addr_2, city_descr, st_cd_txt, zip_code_txt, cntry_cd_txt, image_link` `[VERIFIED]`.

### OR: portal secured-party sweep. VERIFIED end to end (optional freshness add-on)
1. `GET https://secure.sos.state.or.us/ucc/searchHome.action` sets a session cookie. Read the hidden `CSRFToken` from `#nonStandardSearchBasicCSRFTokenID`.
2. `POST https://secure.sos.state.or.us/ucc/nsSearch.action` (form-urlencoded) with:
   `nonStandardEntityType=Organization`, `nonStandardSearchOrgName=<funder>`, `assocNameType=Search by Secured Party`, `lapseStatus=statusUnlapsed|statusAll`, `beginningDate=MM/DD/YYYY`, `endingDate=MM/DD/YYYY`, `CSRFToken=<tok>`, `action:nsSearch=Search`.
   The response is HTML table `#securedTable` with columns **Name, Address, Lien Number, Lien Type, Filed (MM-DD-YYYY), Terminate Date, Lapse Date**. One page held all 126 rows for "CORPORATION SERVICE COMPANY" over 10/01–11/16/2026; no pager was seen. The header says "Search Results Include Filings Through 11/16/2026" (about 12 days of lag).
3. Debtor: `POST https://secure.sos.state.or.us/ucc/doFileNumberSearch.action` with `lien.fileNumber=<lien number>&CSRFToken=<tok>` (same session, Referer = nsSearch). The detail shows **Debtor name + address, Secured Party + address, filing date, lapse, documents** (e.g. lien 94611186 → "DANI PRODUCTS, LLC, 1777 SW CHANDLER AVE BEND OR 97702") `[VERIFIED]`.
- Name logic is IACA standard search: the input is normalised ("CORPORATION SERVICE COMPANY" → `CORPORATIONSERVICE`, noise words dropped) and prefix-matched. "KAPITUS" and "ON DECK CAPITAL" returned 0 rows. Funder names must be the **legal names** that appear on filings, so frequency mining on CT/CO data feeds the dictionary.
- **WAF:** a malformed POST (wrong field name) returned a "cyber-security service" block page ("Support ID …"). Send exactly the browser's field set and space requests ≥3 s apart.
- No CAPTCHA. No ToS click-through was seen on the search pages.

### CO: open data (4 datasets). VERIFIED. **Build first.**
All on `https://data.colorado.gov/resource/{id}.json`, refreshed **2026-11-26** `[VERIFIED: catalog API]`, joined on **`fileid`**:

| Dataset | ID | Key fields |
|---|---|---|
| UCC Filing Information | `wffy-3uut` | `fileid, transactionid, masterdocumentid, transactiontype` ("Initial Filing", "Amendment", "Correction"…), `documenttype` ("UCC financing statement", "IRS tax lien", "Other statutory lien", "Hospital lien", "UCC amendment-termination", "UCC amendment-continuation", "IRS termination/release"…), `filingdate, lapsedate, filingtype, terminationflag, continuation` |
| Debtor Information | `8upq-58vz` | `fileid, debtorid, organizationname, firstname, middlename, lastname, address1, address2, city, state, zipcode, organizationtype, organizationjurisdiction, recordstatus, actiontype` |
| Secured Party Information | `ap62-sav4` | `fileid, spid, organizationname, firstname, lastname, address1, city, state, zipcode, assignor, recordstatus, actiontype` |
| Collateral Information | `4am6-w6u4` | `fileid, collateraldescription, additionalcollateraldescription, farmproductflag, recordstatus` |

- Volume Nov 1–28 2026: 2,931 "UCC financing statement" initials, 136 IRS tax liens, 1,583 terminations, 1,731 continuations `[VERIFIED: $group query]`.
- Verified join: `fileid=2621691` → secured "Deere & Company", debtor Roger W. Hickert (Anton CO), collateral "JOHN DEERE 8R25 … Tractor".
- Amendment rows carry their own `fileid`, with no party rows under that fileid. Link amendments to the original through `masterdocumentid` = the initial's `transactionid`.
- Recommended query plan (cursor = last `filingdate`): (1) `wffy-3uut` `$where=filingdate > '{since}' AND transactiontype='Initial Filing' AND documenttype in ('UCC financing statement','IRS tax lien')`. (2) Batch `ap62-sav4` with `$where=fileid in ('…','…')` (≤100 ids per call) and classify each secured party. (3) Fetch `8upq-58vz` only for MCA/tax/SBA fileids. (4) Optionally `4am6-w6u4` collateral for the "future receipts" MCA classifier. Stacking history: `8upq-58vz` `$where=upper(organizationname)='{DEBTOR}'`, then their fileids → `ap62-sav4`.
- Federal tax liens come in the same feed (`documenttype='IRS tax lien'`). The secured party is the IRS, so `classifySecuredParty` → `tax`.

### KY: sequential filing-ID feed. VERIFIED. **Build second.**
- Search page: `https://web.sos.ky.gov/ftucc/search.aspx`. ASP.NET WebForms with a **cookieless session in the URL path** (`/ftucc/(S(xxxx))/search.aspx`). A GET redirects into a session URL, so follow redirects and reuse the resulting base.
- The search form supports **debtor name or file number only, not secured party**. Form fields: `ctl00$ContentPlaceHolder1$SearchForm1$tOrgname`, `tIlname/tIfname/tImname/tSuffix`, `tYear/tSeq/tCkd`, button `bSearch=Search`, plus `__VIEWSTATE/__VIEWSTATEGENERATOR/__EVENTVALIDATION`. Results table: **Debtor Name, File Number (`YYYY-NNNNNNN-CC`), File Date and Time, Lapse Date, Secured Party** with detail links `search.aspx?filing=<internal id>`.
- **Detail by internal ID works directly:** `GET {sessionBase}search.aspx?filing=1665000` returned the full record: filing type and status ("Initial financing Statement … Active - Filed online"), **NAMES** (Debtor name + date added + address; Secured Party name + address; Filer), **COLLATERAL DESCRIPTION**, and IMAGES (PDF/TIFF) `[VERIFIED: ids 1636143 (2026-03-10), 1665000 (2026-09-14)]`.
- **Not-found signal:** IDs past the frontier (1675000, 1700000) return the plain search page with no "NAMES" block.
- Feed design: cursor `last_id`. Probe forward one ID at a time with a ≥3 s gap, and stop after 200 consecutive misses (IDs may have gaps). Find the initial frontier by galloping search (1665000 → +1000 steps → bisect). Parse with cheerio: the section after "NAMES" has rows labelled Debtor / Secured Party / Filer. Volume is about 100–150 IDs a day, so a daily run is a few minutes.
- The page says the index is "offered free-of-charge … updated as filings are made". KY also sells bulk data ($1,500/mo, out of scope).

### SC: reachable, but debtor names are NOT free
- Flow (verified): `POST UCCMainPage.aspx` (`ctl00$MainContentPlaceHolder$NonSubscriberButton=File / Search Now`) → `MainMenu.aspx` → `NewSearchByPartyName.aspx` → 302 → `UCCPartyNameSearchMainPage.aspx`. That page has a party radio (`DebtorPartyRadioButton|SecuredPartyRadioButton`), name type, standard/non-standard, `OrganizationTextBox`, filing status, `ByFilingTypeUCC1OnlyRadioButton`, and `txtStartDate/txtEndDate`. It is Telerik RadGrid, with no CAPTCHA.
- Next comes a name-selection grid (checkboxes), then `UCCSearchResultsRetrievalPage.aspx`, which lists **only Filing Number, Type, Date, Lapse** (245 docs for CSC 10/01–11/27, no paging). Debtor names need "retrieval": `UCCSearchSummaryPage.aspx` showed **$1.00/page + $5.00 search fee + $10.00 electronic records access** (total $17 for 2 filings) `[VERIFIED: stopped before payment]`.
- Registry: `mode: none`, blocker "debtor names only via paid retrieval".
- When using curl, never combine `-X POST` with `-L`; redirects then become body-less POSTs (HTTP 411). Node `fetch` with `redirect:'manual'` avoids this.

### Bot-protected or blocked portals (record in the registry, don't build now)
| State | Host | What happened (live) |
|---|---|---|
| CA | bizfileonline.sos.ca.gov | Imperva Incapsula JS challenge on `/search/ucc` **and** on `POST /api/Records/uccsearch` (212-byte challenge HTML) |
| PA | file.dos.pa.gov | Cloudflare **managed challenge** (HTTP 999, "PA Business Registry Portal – Security Check") on the page and the `/api/Records/uccsearch` POST; robots.txt carries Content-Signal terms |
| MO | bsd.sos.mo.gov | Cloudflare "Just a moment…" (403) even on robots.txt |
| MA | corp.sec.state.ma.us | Incapsula block ("Request unsuccessful. Incapsula incident") |
| ND | cis.sos.nd.gov | Public search requires a registered user account (`/Account` login). Free registration likely, but this is an account-gated sweep |
| NY | appext20.dos.ny.gov | Old app shut down: the page says "transitioned to a new UCC system … use https://ucc-efiling.dos.ny.gov" (also offers "Data Subscription"). **ucc-efiling.dos.ny.gov is blocked by this container's proxy (403)**, so it is unverified |
| NM | portal.sos.state.nm.us | Proxy 502 `connect_unreachable` (host down or geo/IP-blocked) |
| FL | www.floridaucc.com → 301 → floridaucc.com | Apex host blocked by this container's proxy, so it is unverified |

### UCC-REG: 51-entry state registry (put in `src/ucc-states.js`)

Modes: `open_data` | `portal_sweep` | `id_feed` | `none` | `excluded`. `verified` = live-tested this session. Every entry carries `terms` and `override` (D-07).

| St | Mode | Endpoint | Verified | Status / blocker | Terms note |
|---|---|---|---|---|---|
| AL | none | sos.alabama.gov | no | Search fee ($9.75 access fee reported) | — |
| AK | portal_sweep (candidate) | DNR Recorder UCC | no | Host not reachable from build container | unknown |
| AZ | portal_sweep (candidate) | azsos.gov | no | Not reachable here; reliability issues reported | unknown |
| AR | portal_sweep (candidate) | sos-ucc.ark.org | no | New platform since 2026-05; not reachable here | unknown |
| CA | portal_sweep | bizfileonline.sos.ca.gov `/api/Records/uccsearch` | yes (blocked) | **Blocked: Incapsula bot challenge** | — |
| CO | **open_data** | data.colorado.gov `wffy-3uut`,`8upq-58vz`,`ap62-sav4`,`4am6-w6u4` | **yes** | Automated | Open data |
| CT | **open_data** | data.ct.gov `xfev-8smz` | **yes** | Automated (exists) | Open data |
| DE | none | icis.corp.delaware.gov | no | Authorized searchers only | — |
| DC | none | Recorder of Deeds | no | Recorder system; no free UCC search found | — |
| FL | portal_sweep | floridaucc.com | no | Host blocked from container; verify on server | Check site terms |
| GA | none | GSCCCA | no | County clerks; statewide index is subscription | — |
| HI | portal_sweep (candidate) | Bureau of Conveyances | no | Not reachable here | — |
| ID | portal_sweep (candidate) | sos.idaho.gov | no | Not reachable here; SP reports paid | — |
| IL | portal_sweep (candidate) | ilsos.gov | no | Not reachable here | — |
| IN | portal_sweep (candidate) | inbiz.in.gov | no | Not reachable here | — |
| IA | portal_sweep (candidate) | sos.iowa.gov | no | Not reachable here | — |
| KS | none | kansas.gov UCC | no | $8–10 per debtor search; SP $145 | — |
| KY | **id_feed** | web.sos.ky.gov/ftucc `search.aspx?filing=N` | **yes** | Automated (debtor+SP+collateral per filing) | "offered free-of-charge" |
| LA | none | parish clerks / SOS Direct Access | no | Paid | — |
| ME | portal_sweep (candidate) | InforME | no | Not reachable here | — |
| MD | portal_sweep (candidate) | egov.maryland.gov SDAT | no | Not reachable here | — |
| MA | portal_sweep | corp.sec.state.ma.us | yes (blocked) | **Blocked: Incapsula** | — |
| MI | portal_sweep (candidate) | michigan.gov | no | Not reachable here; fee status unclear | — |
| MN | none | sos.mn.gov | no | SP search is paid | — |
| MS | none | sos.ms.gov | no | Subscription search; new system late 2026 | — |
| MO | portal_sweep | bsd.sos.mo.gov | yes (blocked) | **Blocked: Cloudflare challenge** | — |
| MT | none | sosmt.gov | no | $25/mo subscription | — |
| NE | none | business.nebraska.gov | no | $4.50 per search | — |
| NV | portal_sweep (candidate) | esos.nv.gov | no | Not reachable here | — |
| NH | portal_sweep (candidate) | quickstart.sos.nh.gov | no | Not reachable here | — |
| NJ | none | njportal.com/UCC | no | Fee per search | — |
| NM | portal_sweep | portal.sos.state.nm.us/BFS/online/UCCSearch | yes (unreachable) | **Host unreachable (502) from egress**; retry from server | — |
| NY | portal_sweep | ucc-efiling.dos.ny.gov (new) | partial | Old app retired (verified); new host blocked in container | Check new terms |
| NC | portal_sweep | sosnc.gov | no | Not reachable here | **ToS forbids scripted searches; operator override D-07** |
| ND | portal_sweep | cis.sos.nd.gov | yes (login) | **Needs a registered account**; free registration to confirm | — |
| OH | portal_sweep (candidate) | ohiosos.gov | no | Not reachable here | — |
| OK | portal_sweep (candidate) | okcc.online (County Clerk) | no | Not reachable here | — |
| OR | **open_data** + portal_sweep | data.oregon.gov `snfi-f79b`; secure.sos.state.or.us/ucc `nsSearch.action` | **yes** | Automated (dataset monthly; portal ~12-day lag) | — |
| PA | portal_sweep | file.dos.pa.gov `/api/Records/uccsearch` | yes (blocked) | **Blocked: Cloudflare managed challenge** | robots Content-Signal |
| RI | portal_sweep (candidate) | business.sos.ri.gov | no | Not reachable here | — |
| SC | none | ucconline.sc.gov | **yes** | **Debtor names only via paid retrieval ($5+$10+$1/pg)** | — |
| SD | none | sdsos.gov | no | Subscription form | — |
| TN | portal_sweep (candidate) | tnbear.tn.gov | no | Not reachable here | Beware scam-mailer clones |
| TX | **excluded** | — | n/a | **Excluded by operator (D-16)** | — |
| UT | none | secure.utah.gov | no | $12 per lien search | — |
| VT | portal_sweep (candidate) | sos.vermont.gov | no | Not reachable here | — |
| VA | portal_sweep (candidate) | cis.scc.virginia.gov | no | Account required (per prior research); not reachable here | — |
| WA | none | dol.wa.gov | no | Fee schedule; agency lists barred for commercial use (RCW 42.56.070(8)) | — |
| WV | portal_sweep (candidate) | apps.wv.gov | no | Not reachable here | — |
| WI | portal_sweep (candidate) | wdfi.org | no | Not reachable here | — |
| WY | portal_sweep (candidate) | wyobiz.wyo.gov | no | Not reachable here | Many shells |

Coverage after this phase: **automated = CT, CO, OR, KY (4)**; blocked-verified = CA, PA, MO, MA, SC, ND, NM (7); excluded = TX; the rest unverified or no free access. The UI's "covered" flag = `mode ∈ {open_data,id_feed,portal_sweep}` **and** a source for that state is enabled with last_status `ok`.

---

## IB: Verified access details

### IB-1 PPP FOIA. VERIFIED
- data.sba.gov is **Drupal 11** now. `/api/3/action/package_show?id=ppp-foia` returns **404**. The dataset page `https://data.sba.gov/dataset/ppp-foia` lists the files (Last modified 2024-10-21; file Last-Modified header 2026-06-26) `[VERIFIED]`.
- Base: `https://data.sba.gov/sites/default/files/distribution/SBA-OCA-2022-07-001/`
  - `public_150k_plus_240930.csv`: **452,077,279 bytes**, `accept-ranges: bytes` (resumable)
  - `public_up_to_150k_{1..12}_240930.csv`: e.g. #1 = 413,938,705 bytes, #12 = 271,182,004 bytes
  - `ppp-data-dictionary.xlsx`
- Header (verified, 53 columns): `LoanNumber, DateApproved, SBAOfficeCode, ProcessingMethod, BorrowerName, BorrowerAddress, BorrowerCity, BorrowerState, BorrowerZip, LoanStatusDate, LoanStatus, Term, SBAGuarantyPercentage, InitialApprovalAmount, CurrentApprovalAmount, UndisbursedAmount, FranchiseName, ServicingLenderLocationID, ServicingLenderName, ServicingLenderAddress, ServicingLenderCity, ServicingLenderState, ServicingLenderZip, RuralUrbanIndicator, HubzoneIndicator, LMIIndicator, BusinessAgeDescription, ProjectCity, ProjectCountyName, ProjectState, ProjectZip, CD, JobsReported, NAICSCode, Race, Ethnicity, UTILITIES_PROCEED, PAYROLL_PROCEED, MORTGAGE_INTEREST_PROCEED, RENT_PROCEED, REFINANCE_EIDL_PROCEED, HEALTH_CARE_PROCEED, DEBT_INTEREST_PROCEED, BusinessType, OriginatingLenderLocationID, OriginatingLender, OriginatingLenderCity, OriginatingLenderState, Gender, Veteran, NonProfit, ForgivenessAmount, ForgivenessDate`.
- Data quirks seen live: `BorrowerState` is **blank** in many rows (use `ProjectState`, `ProjectZip`, `ProjectCity` as fallback). Some rows have `BorrowerName` = "Exemption 6" or "NOT AVAILABLE" and address "N/A" (skip them). `ProcessingMethod` is `PPP` (first draw) or `PPS` (second draw), and the same borrower appears twice. `BusinessType` has double spaces ("Limited  Liability Company(LLC)"). `BusinessAgeDescription` values include "Existing or more than 2 years old", "New Business or 2 years or less" and "Unanswered".
- **Drop `Race, Ethnicity, Gender, Veteran` at ingest.** Never store them or score on them (prior research pitfall #9, fair lending).

**Revenue-band heuristic (Claude's discretion; state it in the lead's "why"):**
```
loan    = InitialApprovalAmount of the PPP (first-draw) row; if only PPS, use it
mult    = 2.5 (first draw); PPS with NAICS 72xxxx: 3.5
payroll = loan × 12 / mult                 # ≈ 4.8 × loan (first draw); capped comp $100k/employee
ratio   = payroll share of revenue by NAICS 2-digit [ASSUMED rules of thumb]:
          23 construction .25 | 31-33 mfg .17 | 42 wholesale .08 | 44-45 retail .12 | 48-49 transport .30
          51 info .22 | 52 finance .25 | 53 real estate .18 | 54 prof. services .40 | 56 admin/support .45
          62 health .40 | 72 food/accommodation .32 | 81 other services .35 | default .25
rev_payroll = payroll / ratio
rev_jobs    = JobsReported × RPE(NAICS2) [ASSUMED: 23 $300k, 31-33 $350k, 42 $900k, 44-45 $300k, 48-49 $250k,
              54 $200k, 62 $150k, 72 $75k, default $200k]
estimate    = geometric mean of the available estimates; range = [min, max] of them
band        = <2.5M "below" | 2.5–50M "lmm" (priority 1) | 50–500M "mm" (priority 2) | >500M "large"
reason      = "PPP 2020 loan $X (≈ payroll $Y/yr) and N jobs → est. revenue $A–$B (NAICS nn)"
```
- Cutoff check: loan $150K → payroll ≈ $720K → revenue ≈ $1.8M–$9M depending on sector, so **`public_150k_plus` alone covers the $2.5M+ band**. The ≤$150K files only add low-payroll sectors (wholesale/retail) near $2.5M; skip them for IB.
- Max first-draw loan was $10M, so even capped borrowers still estimate to ≥$50M. Mark them "≥ $50M (PPP cap)".
- PPP data is 2020–21. Present it as a size band, not a point figure.
- Connector design: `type: 'ppp'`, params `{ url, states, naics_prefixes, min_loan: 150000, bands: ['lmm','mm'], max }`. Download once to `data/cache/ppp_150k_plus.csv` (Range resume), stream with `csvRows`, dedupe by `normName+zip5` (keep the PPP row), skip `NonProfit='Y'`, and yield `signal_type: 'mm_company'` with `facts.size = { revenue_low, revenue_high, band, employees, basis: 'ppp' }`. Cursor `{ rows }` to resume.

### IB-2 DOL Form 5500. URL pattern partially verified; columns ASSUMED
- `https://askebsa.dol.gov/FOIA%20Files/{YYYY}/Latest/F_5500_{YYYY}_Latest.zip` and `…/F_5500_SF_{YYYY}_Latest.zip` both return **301 → `https://www.askebsa.dol.gov/FOIA Files/...`**. **`www.askebsa.dol.gov` and `www.dol.gov` are blocked by this container's proxy.** A non-existent path also 301s (blanket redirect), so file existence and size are **unverified** here.
- Expected layout `[ASSUMED: training knowledge of the EBSA layout; verify on the server with the layout file]`: zip → one CSV `f_5500_{yyyy}_latest.csv`. Columns include `ACK_ID, FORM_PLAN_YEAR_BEGIN_DATE, PLAN_NAME, SPONS_DFE_PN, PLAN_EFF_DATE, SPONSOR_DFE_NAME, SPONS_DFE_DBA_NAME, SPONS_DFE_MAIL_US_ADDRESS1, SPONS_DFE_MAIL_US_CITY, SPONS_DFE_MAIL_US_STATE, SPONS_DFE_MAIL_US_ZIP, SPONS_DFE_LOC_US_ADDRESS1…, SPONS_DFE_EIN, SPONS_DFE_PHONE_NUM, BUSINESS_CODE, ADMIN_NAME, TOT_PARTCP_BOY_CNT, TOT_ACTIVE_PARTCP_CNT, TYPE_PENSION_BNFT_CODE, SPONS_SIGNED_NAME, SPONS_SIGNED_DATE, ADMIN_SIGNED_NAME`. 5500-SF uses the `SF_` prefix: `SF_SPONSOR_NAME, SF_SPONS_US_ADDRESS1/CITY/STATE/ZIP, SF_SPONS_EIN, SF_SPONS_PHONE_NUM, SF_BUSINESS_CODE, SF_TOT_PARTCP_BOY_CNT, SF_TOT_PARTCP_EOY_CNT, SF_TOT_ACT_PARTCP_EOY_CNT(?), SF_SPONS_SIGNED_NAME, SF_PLAN_EFF_DATE`.
- **The form has no signer title field** `[ASSUMED]`. Use title "Plan sponsor (signed Form 5500)" and let the website crawl supply the real title.
- Design: **header-driven column resolution** (regex on header names: `/SPONSOR.*NAME|SF_SPONSOR_NAME/`, `/PARTCP.*(EOY|BOY|ACTIVE)/`, `/SIGNED_NAME/`) so minor layout drift doesn't break it. Fixture test with a synthetic CSV using the assumed headers. On first server run, log the real header and fail loudly if a required field is missing.
- Size: `employees ≈ active participants / 0.8` (eligibility excludes some staff; prior research gives 70–95%). Revenue = employees × RPE(BUSINESS_CODE 2-digit). The plan effective date gives the business-age floor. Use the full 5500 (≥100 participants) for MM; 5500-SF (<100) is mostly sub-$2.5M except high-RPE sectors.
- Unzip: `spawn('unzip', ['-p', zipPath])` piped into `readline`.

### IB-3 Discovery (D-04): see §SB (same Overpass/Brave connector with IB categories)
IB category presets for Overpass: `office~"^(company|engineer|architect|it|consulting|logistics|insurance|accountant|lawyer)$"`, `craft~"^(metal_construction|brewery|winery|distillery|electronics_repair|sawmill)$"`, `man_made=works`, `building=industrial` with `name`, `shop=wholesale`, `industrial=*`. Size comes from website signals plus a PPP match by name+zip.

### SIG: Website size signals. Regexes tested locally
Add `sizeSignals(text)` to `crawl.js`, run over the concatenated text of the homepage, about page and team page. Tested outputs: `"Family-owned since 1962 … third generation … Over 120 employees across 4 locations"` → `{founded:1962, employees:120, locations:4, familyOwned:true, generation:3, andSons:true}`; `"Established in 1998 … team of 45 technicians"` → `{founded:1998, employees:45}`; `"more than 30 years in business and twelve convenient locations … employee-owned"` → `{founded:1996, locations:12, employeeOwned:true}`; `"a portfolio company of XYZ Capital"` → `{notIndependent:true}`. The exact regex set is in Code Examples. Pitfalls: ignore © years and phone numbers (the regex requires a keyword before the year), clamp the founded year to 1850..current, and prefer the earliest year found.

Scoring use (IB): `employees` → revenue via RPE; `founded` ≤ current−25 → succession +; `generation ≥ 2` / "& Sons" → internal succession − (prior research §10.3); `notIndependent` / `employeeOwned` → −. Since scoring runs at ingest, **re-score after enrichment**: in `enrichCompany`, store `size_signals` JSON on `companies`, then recompute `scoreLead` with merged facts and update `leads.score/score_detail`.

---

## HNW: Verified access details

### HNW-1 NPPES API, individuals (NPI-1). VERIFIED behaviour
`GET https://npiregistry.cms.hhs.gov/api/?version=2.1&enumeration_type=NPI-1&taxonomy_description=…&state=..&postal_code=..&city=..&last_name=..&first_name=..&limit=200&skip=N`

| Probe | Result |
|---|---|
| `state=CT&taxonomy_description=Dentist`, skip 1000/1001/1199/1200/2000 | **All return the same 200 rows (first = FOURNIER)**: skip is **silently clamped to 1000**, no error |
| `state=CT` only | Error 07/09: "Field state requires additional search criteria" (state is not enough on its own) |
| `last_name=S*` | Error 03: "Wildcards require at least two leading characters" |
| `last_name=SM*` (+Dentist, CT) | works (8 rows) |
| `postal_code=068*` / `06*` | **works** (3- and 2-digit prefix wildcards) |
| `postal_code=06830` | works (21 dentists) |
| `city=Greenwich&state=CT` | works (45 dentists) |
| `taxonomy_description=Orthop*` | works but also matches "Chiropractor, Orthopedic" |
| `taxonomy_description=1223X0400X` | Error 14: codes are not accepted; description only |
| `taxonomy_description=Dentist` | substring match on **any** taxonomy, so it returned "Dental Hygienist" primaries |

- Results are sorted by last name, so a capped query silently truncates at a letter (CT Dentist stopped at "F…").
- Individual record fields: `number, enumeration_type, basic.{first_name, last_name, middle_name, credential, sex, sole_proprietor ("YES"/"NO"), enumeration_date, last_updated, certification_date, status, name_prefix}`, `addresses[]` (`address_purpose` LOCATION/MAILING, `address_1, city, state, postal_code` (9-digit), `telephone_number`), `practiceLocations[]`, `taxonomies[] {code, desc, license, state, primary}` `[VERIFIED]`.
- **Adaptive split algorithm:** query(taxonomy, state). If the page at skip=1000 still returns 200 → saturated → split by `postal_code` 3-digit prefixes of that state (static state→zip3 table). If a zip3 is saturated → split into 5-digit zips seen in its results, else `last_name` two-letter prefixes (`AA*`…`ZZ*`, only letters seen). Dedupe by NPI. Keep only `taxonomies.find(t=>t.primary).code` in the wanted code prefixes (`207X` ortho, `1223` dentist, `1223X0400X` orthodontist, `2086`/`2082` surgery, …) **client-side**.
- `sole_proprietor: "YES"` is an owner signal for individuals (+ points).
- `enumeration_date` is mostly ≥2005 (the NPI start), so it is **not** a seniority proxy. Seniority comes from CT `issuedate` (join name+zip) or the bio page ("practicing since").
- Bulk fallback (verified): `https://download.cms.gov/nppes/NPPES_Data_Dissemination_November_2026_V2.zip`, **1,130,479,129 bytes**, monthly (current: November 09, 2026); weeklies like `NPPES_Data_Dissemination_111626_112226_Weekly_V2.zip` (6.4 MB, 31,024 rows). **V1 files were discontinued 2026-03-03.** `npidata_pfile_*.csv` has **330 columns**: `NPI, Entity Type Code, …, Provider Last Name (Legal Name), Provider First Name, Provider Credential Text, … Business Practice Location Address …, Provider Enumeration Date, Last Update Date, NPI Deactivation Date, …, Healthcare Provider Taxonomy Code_1..15, Provider License Number_1.., Provider License Number State Code_1.., Healthcare Provider Primary Taxonomy Switch_1.., Is Sole Proprietor (col 307), …, Certification Date (col 329)` `[VERIFIED]`. The page links are relative (`./NPPES_Data_Dissemination_{Month}_{YYYY}_V2.zip`), so scrape `NPI_Files.html` for the current name.

### HNW-2 NY attorney registrations. VERIFIED
- `https://data.ny.gov/resource/eqw2-r5nb.json`, rowsUpdated 2026-11-28. Fields: `registration_number, first_name, middle_name, last_name, suffix, company_name, street_1, street_2, city, state, zip, zip_plus_four, country, county, phone_number, year_admitted, judicial_department_of_admission, law_school, status, next_registration` `[VERIFIED]`.
- `status` values (verified counts): "Currently registered" 291,449; "Due to reregister within 30 days of birthday" 45,155; "Delinquent" 15,698; "Deceased" 49,616; "Resigned" 7,249; "Suspended, …" (several); "Disbarred"; "Incapacitated". **There is no "Retired" status.**
- Filters: active = `status in ('Currently registered','Due to reregister within 30 days of birthday')`. Senior (D-17, 35+ yrs) = `year_admitted <= '1991'` (text field, 4-digit, so string comparison is safe). Verified example: `status='Currently registered' AND year_admitted <= '1985' AND state='NY' AND company_name IS NOT NULL` → **15,339** rows.
- Page with `$limit=5000&$offset=N&$order=registration_number`.

### HNW-3 CT state licenses. VERIFIED
- `https://data.ct.gov/resource/ngch-56tr.json`, rowsUpdated 2026-11-28. Fields: `credentialid, name` (single "FIRST M LAST" string), `type` (INDIVIDUAL…), `businessname, dba, fullcredentialcode, credentialtype` ("PEN"…), `credentialnumber, credentialsubcategory, credential, status, statusreason, active` ("1"), `issuedate, effectivedate, expirationdate, address, city, state, zip` (9-digit), `recordrefreshedon` `[VERIFIED]`.
- Exact `credential` strings: `Physician/Surgeon`, `Dentist`, `CERTIFIED PUBLIC ACCOUNTANT LICENSE`, `CERTIFIED PUBLIC ACCOUNTANT CERTIFICATE`, `PROFESSIONAL ENGINEER`, `ARCHITECT`.
- Active statuses: `ACTIVE`, `ACTIVE IN RENEWAL` (+ `ACTIVE MILITARY`). Counts: Physician ACTIVE 21,179 + IN RENEWAL 3,324; Dentist 2,884 + 467; CPA LICENSE ACTIVE 5,114; PE ACTIVE 13,156; Architect ACTIVE 4,589.
- **Retired (D-17):** `status='RETIRED'` (`statusreason` "NOT ACTIVELY ENGAGING" 1,292 / "RETIRED FROM PROFESSION" 248). **"VOLUNTARY NON-RENEWAL" is a `statusreason` under `status='INACTIVE'` (4,347), not a status.** Also `statusreason='CHANGED TO RETIREE STATUS'` (116) under INACTIVE. Dentist `LICENSEE NOT RENEWING` (5).
- Senior: `issuedate <= '1991-12-31'`. Example: the oldest active PE is FRANK N ZAINO, issued 1966-03-30.
- The many CPA CERTIFICATE rows with status `QUALIFIED` (16,185) are certificate holders, not active licensees. Use LICENSE for "active CPA".

### HNW-4 CA DCA. Location verified, files NOT reachable here
- `https://www.dca.ca.gov/consumers/public_info/index.shtml`: "Public Information Files … Each Agency has a folder … refreshed automatically at the beginning of each month". The download is a **Box shared folder `https://dca.box.com/s/oss6hf8jys2bmgxqd2gdz7w4oepm2il9`** (blocked here) `[VERIFIED page]`.
- Record layout (verified on page): Agency Code, Agency Name, License Type Code, License Type Name, License Number, Indiv/Org, ORG/Last Name, First Name, Middle Name, Suffix, Address Line 1, Address Line 2, City, County, State, Zip, Country, **Original Issue Date**, Expiration Date, License Status (Current/Delinquent/Inactive).
- Covers DCA boards (Medical Board, Dental Board, CBA, BPELSG…). CSLB, Athletic Commission and BPPE are excluded. Box shared-folder automation is fragile (JS app); plan an **operator-upload CSV path** via the existing `csv` connector `{ file }`, with a preset `map` for this layout. Live automation is a follow-up.
- Note: CA physicians are licensed by the Medical Board of California, which is a DCA board, so it is in the files `[ASSUMED]`.

### HNW-5 FL DBPR. NOT reachable
- `www.myfloridalicense.com/DBPR/instant-public-records/` → 301 to **`www2.myfloridalicense.com`**, blocked by this container's proxy. File URLs and layouts are unverified. FL physicians and dentists are under FL DOH (MQA), not DBPR; DBPR covers CPAs (Board of Accountancy). FL engineers are licensed by FBPE. Mark as a server-side verification task; the fallback is operator upload through `csv`.

### HNW-R: Retiree sources (D-17)

**R-a Senior/emeritus title patterns (firm sites).** Add to the `TITLE_RANK`/HNW scoring, not as a separate source:
`/\b(of counsel|senior counsel|counsel emeritus|partner emeritus|emeritus|retired (partner|principal|shareholder|member)|founding (partner|member|principal|shareholder|attorney)|co-?founder|founder|senior partner|name partner|chairman emeritus|senior advisor|semi-retired|retired)\b/i`. Combine with license seniority ≥35 years (NY `year_admitted`, CT `issuedate`) → `retiree_senior_professional`.

**R-b FTC early-termination notices. VERIFIED (HTML)**
- List: `GET https://www.ftc.gov/legal-library/browse/early-termination-notices?page=N` (20 per page). Each item is `article.node--type-early-termination-notice` with `h3.node-title a[href="/legal-library/browse/early-termination-notices/{txn}"]` ("{txn}: Acquirer; Acquired"), `.field--name-field-date time[datetime]`, `.field--name-field-acquiring-party .field__item`, `.field--name-field-acquired-party .field__item`, `.field--name-field-other-entities .field__item` (Acquired Entities) `[VERIFIED]`.
- Detail: `/legal-library/browse/early-termination-notices/20270127` → Date, Transaction Number, Acquiring Party, Acquired Party, **Granting Status**, Acquired Entities `[VERIFIED]`.
- **Akamai blocks curl's default User-Agent (403 "resembles an abusive automated request") but serves the project UA `ProspectorBot/1.0 (+business contact research)`** (200, 1 MB page). Keep the honest UA and ≥2 s spacing.
- JSON API exists (`api.ftc.gov/v0/hsr-early-termination-notices`, api.data.gov key, `filter[date]…`, `page[limit]`) per the docs page, but `api.ftc.gov` is not reachable here. Use HTML.
- Lead logic: acquired party/entities = company sold. Find the founder/owner via the acquired company's website (About/Team, "founder"), and skip public companies and PE funds (names with "Fund", "L.P.", "Holdings, L.P." are usually sponsors). Signal `retiree_company_sold`. HSR thresholds mean these are large deals (>$100M+), so the volume is low but high value.

**R-c Form 144 by former officers. VERIFIED**
- EDGAR FTS: `https://efts.sec.gov/LATEST/search-index?q=%22former%20officer%22&forms=144&dateRange=custom&startdt=…&enddt=…` → **70 hits for 2026-10-01..11-27** `[VERIFIED]`.
- XML (`primary_doc.xml`): `<relationshipsToIssuer><relationshipToIssuer>Former Officer</relationshipToIssuer>`, `<aggregateMarketValue>`, `<approxSaleDate>` `[VERIFIED: 0001959173-26-007819]`. The existing `form144()` already extracts `relationshipToIssuer`; add a branch that sets `signal_type: 'retiree_former_officer'` when `/former (officer|director)/i`.

**R-d Press-release RSS. NOT reachable here**
- prnewswire.com, globenewswire.com and feed.businesswire.com were all blocked by this container's proxy. Feed URLs are unverified `[ASSUMED]`. Build a generic `rss` connector (title/link/pubDate/description; keyword filter `/acquir|acquisition|has been acquired|sold to|merger/i`; extract the acquired company with a pattern like `"(?:acquired|acquires|acquisition of) ([A-Z][\w&.,' -]{2,60}?)(?:,| a | an | for |$)"`), tested against fixture XML. The operator supplies the feed URLs.

**R-e Private foundations. BMF VERIFIED; 990-PF XML blocked**
- EO BMF per state: `https://www.irs.gov/pub/irs-soi/eo_{st}.csv` (e.g. `eo_ct.csv` 4.16 MB, 23,790 rows, Last-Modified 2026-11-09), plus regional `eo1.csv`..`eo4.csv` `[VERIFIED]`.
- Columns: `EIN, NAME, ICO, STREET, CITY, STATE, ZIP, GROUP, SUBSECTION, AFFILIATION, CLASSIFICATION, RULING, DEDUCTIBILITY, FOUNDATION, ACTIVITY, ORGANIZATION, STATUS, TAX_PERIOD, ASSET_CD, INCOME_CD, FILING_REQ_CD, PF_FILING_REQ_CD, ACCT_PD, ASSET_AMT, INCOME_AMT, REVENUE_AMT, NTEE_CD, SORT_NAME` `[VERIFIED]`. Encoding: read as latin-1.
- `FOUNDATION` codes in CT (verified counts): 15 (8,305), 16 (5,641), 00 (4,396), 10, **04 (1,781)**, 11, 17, **03 (161)**, … `04` = private non-operating foundation; `02`/`03` = private operating foundations `[ASSUMED: IRS code meanings; the counts are verified]`.
- Filter `FOUNDATION in ('02','03','04') AND ASSET_AMT >= 1000000`: CT has **317 PF04 with assets ≥ $5M** (e.g. "SEEDLINGS FOUNDATION | % KAREN PRITZKER | BRANFORD 225,840,142"). `ICO` ("in care of", e.g. "% KEVIN FEENEY TREASURER") is often a named trustee, but sometimes an accountant/law firm or "FOUNDATION SOURCE". It was present for 243 of 317. Name-parse `ICO`, and reject when it matches the business-word regex or a firm list.
- 990-PF officers: `https://apps.irs.gov/pub/epostcard/990/xml/{YYYY}/index_{YYYY}.csv` and `{YYYY}_TEOS_XML_{MM}{A-D}.zip` (links verified on `irs.gov/charities-non-profits/form-990-series-downloads`; 2026 runs 01A..10A). **`apps.irs.gov` is blocked by this container's proxy (403).** XML paths `[ASSUMED]`: `Return/ReturnData/IRS990PF/OfficerDirTrstKeyEmplInfoGrp/OfficerDirTrstKeyEmplGrp/{PersonNm, TitleTxt, USAddress, CompensationAmt}`, `IRS990PF/FMVAssetsEOYAmt`; index columns `RETURN_ID, FILING_TYPE, EIN, TAX_PERIOD, SUB_DATE, TAXPAYER_NAME, RETURN_TYPE, DLN, OBJECT_ID`. Plan: BMF connector now (verified), 990-PF officer enrichment as a server-verified task.
- D-17 reachability rule: `retiree_*` signals are "personal" (like `form144_sale`): no colleague substitution, no firm-address fallback, no guessed patterns on personal domains. Email only if found on a foundation/firm site and verified.

---

## SB: Small-business discovery (OSM Overpass + Brave). Overpass NOT reachable here

- `overpass-api.de` (and the kumi.systems / private.coffee mirrors) failed with `ws_closed_mid_exchange` or were unreachable through this proxy, and `wiki.openstreetmap.org` is outside the WebFetch allowlist. **Everything below about Overpass is `[ASSUMED]` from training knowledge.** Build against fixtures; the live run goes on the server.
- Endpoint: `POST https://overpass-api.de/api/interpreter` (form field `data=<QL>`); status `GET /api/status` (shows free slots). Public-instance guidance: about 2 concurrent slots per IP, under ~10,000 queries/day, under ~1 GB/day; HTTP 429 when no slot is free and 504 under load; default `[timeout:180]`, `[maxsize:536870912]`.
- Query per (state, category group):
```
[out:json][timeout:180];
area["ISO3166-2"="US-CT"][admin_level=4]->.s;
(
  nwr["craft"~"^(hvac|plumber|roofer|electrician|carpenter|painter|builder|gardener|tiler|insulation|glaziery)$"](area.s);
  nwr["office"~"^(construction_company|contractor)$"](area.s);
);
out center tags qt;
```
  Filter client-side for `website`, `contact:website` or `url`. Alternatively add `[~"^(website|contact:website)$"~"."]` to each line to cut response size.
- Category groups for D-09 (tags `[ASSUMED]`):
  - trades: `craft~"^(hvac|plumber|roofer|electrician|carpenter|painter|builder|gardener|tiler|insulation|glaziery|stonemason)$"`, `office=construction_company`, `shop=trade`
  - food: `amenity~"^(restaurant|fast_food|cafe|bar|pub|ice_cream|food_court)$"`, `shop~"^(bakery|butcher|deli|confectionery)$"`
  - auto/trucking: `shop~"^(car_repair|car|tyres|car_parts|motorcycle|truck)$"`, `amenity~"^(car_wash|vehicle_inspection)$"`, `craft=car_painter` / `shop=car_repair`+`service:vehicle:body_repair`, `office=moving_company`, `office=logistics`, towing `service=towing` / `shop=towing` (sparse)
  - beauty/fitness: `shop~"^(hairdresser|beauty|massage|tattoo|nail_salon)$"`, `leisure=fitness_centre`, `amenity=spa`
  - medical: `amenity~"^(dentist|doctors|clinic|veterinary)$"`, `healthcare~"^(dentist|doctor|clinic|physiotherapist|optometrist)$"`
  - retail: `shop~"^(furniture|hardware|doityourself|clothes|jewelry|florist|pet|garden_centre|electronics|appliance|bicycle)$"`
- Paging: state × group, largest states first (D-10), **skipping TX and any desk-excluded state (D-16)**: CA, FL, NY, PA, IL, OH, GA, NC, MI, NJ, VA, WA, AZ, TN, MA, IN, MO, MD, WI, CO, MN, SC, AL, LA, KY, OR, OK, CT, UT, IA, NV, AR, KS, MS, NM, NE, ID, WV, HI, NH, ME, MT, RI, DE, SD, ND, AK, DC, VT, WY. For CA, FL and NY, split by county (`area["admin_level"="6"]["is_in:state_code"…]` is unreliable). Use bbox tiles of 1°×1° when a state query times out (504) or exceeds maxsize. Cursor `{ state_idx, group_idx, tile }`. Gap ≥10 s between queries; on 429, read `/api/status` and wait for a slot.
- Element → candidate: `name`, `website|contact:website`, `phone|contact:phone`, `addr:housenumber+addr:street`, `addr:city`, `addr:state`, `addr:postcode`, `opening_hours`, category tag. external_key `osm:{type}{id}`. Signal `small_business` (alt finance) or `mm_company` (IB presets). Skip chains with a `brand`/`brand:wikidata` tag (franchise HQ owns the site).
- **Brave Search API:** endpoint `GET https://api.search.brave.com/res/v1/web/search?q=…&count=…` with header **`X-Subscription-Token`**. A bad token returns **HTTP 422 `{"error":{"code":"SUBSCRIPTION_TOKEN_INVALID",…}}`** `[VERIFIED]`. Free-tier limits (≈1 query/s; monthly cap or monthly credit) are **`[ASSUMED]`**: brave.com and the API dashboard are not reachable. Honour the `X-RateLimit-*` headers and stop on 429. Use: (a) query `"{category} {city} {state}"` → result domains (non-aggregator) → homepage fetch → `matchScore` → candidate; (b) the existing `searchDomains` in `crawl.js` already uses it for website discovery.
- D-12 gate: add `small_business` to a `REQUIRE_NAMED_CONTACT` set in `enrichLead`. Pool = people with `rankTitle < 99` (owner/president/manager), **no firm-address fallback**, plus `company.domain` must equal a non-aggregator domain (the site is its own).

---

## Architecture Patterns

### System Architecture Diagram
```
                 ┌──────────── desk engine (per desk, src/desk.js) ────────────┐
 sources table ─►│ sourcesTick → runSource(type.run(params, ctx)) ──yield──► ingest()
                 └──────────────────────────────────────────────────────────────┘
   connector types (async generators):                        │
   ├─ ucc (ct/or Socrata) ─┐                                   ▼
   ├─ ucc_co (4 Socrata) ──┼─► rows{filing,debtor,secured,..} ─► uccCore: classifySecuredParty
   ├─ ucc_ky (ID feed) ────┤        (src/mca.js funder dict)      → group by debtor, stacking
   ├─ ucc_or_portal ───────┘                                      → yield mca_stack/tax_lien/sba_loan
   ├─ ppp (CSV 452MB, cached) ─► size.estimate(PPP) ─► yield mm_company{facts.size, reason}
   ├─ f5500 (unzip -p) ────────► size.estimate(5500) ─► yield mm_company (+ signer as person)
   ├─ discover (Overpass / Brave) ► yield small_business | mm_company {website, phone}
   ├─ nppes_people (NPI-1 adaptive split) ─┐
   ├─ socrata presets (NY eqw2-r5nb, CT ngch-56tr) ─► yield professional / retiree_*
   ├─ ftc_et (HTML) / form144 former officer / bmf (IRS CSV) / rss ─► yield retiree_*
                                                              │
 ingest(deskId,…): excluded-state check (desk setting, alt_finance=TX) → scoreLead → leads
                                                              │
 enrichTick → enrichLead → enrichCompany (discover site, crawl, people, sizeSignals)
            → re-score with size_signals → choose contact (D-12 / personal rules) → verify → enroll
                                                              │
 API GET /api/ucc-coverage = src/ucc-states.js ⨝ sources(type ucc*, params.state, last_status) ─► UI table
```

### Recommended Project Structure
```
prospector/src/
├── ucc-states.js          # 51-entry registry (mode, endpoint, verified, blocker, terms, override)
├── size.js                # revenue/headcount estimation (PPP, 5500, website, RPE tables) + reason text
├── sources/
│   ├── socrata.js         # existing; ucc() refactored to call uccCore()
│   ├── ucc-core.js        # shared grouping/stacking/yield (moved from socrata.js)
│   ├── ucc-co.js          # Colorado 4-dataset adapter
│   ├── ucc-ky.js          # Kentucky ID feed
│   ├── ucc-or-portal.js   # Oregon SP sweep
│   ├── bulk.js            # ppp, f5500, bmf (download cache + unzip + csvRows)
│   ├── discover.js        # overpass + brave discovery
│   ├── people.js          # nppes NPI-1 adaptive split; NY/CT license presets
│   └── retiree.js         # ftc early termination, rss
└── http.js                # + session(): cookie jar + redirect:'manual' + form POST helper
test/
├── fixtures/{co,ky,or,ppp,nppes,ftc,bmf,overpass}/…   # captured samples (trimmed)
└── sources.test.js
```

### Pattern 1: Shared UCC core (one implementation of stacking)
**What:** move the debtor grouping / stacking / yield from `ucc()` into `uccCore(state, rows, historyFn)`. **When:** every UCC adapter. Adapters only produce normalised rows.

### Pattern 2: Session-aware form scraping in `http.js`
**What:** `const s = session(host)`, `s.get(url)` / `s.post(url, fields)`, storing `Set-Cookie` (`res.headers.getSetCookie()`), following redirects manually (POST→302→GET) and re-sending cookies, and `hiddenFields(html)` for `__VIEWSTATE/__EVENTVALIDATION/CSRFToken`. **Why:** the current `fetchText` uses `redirect:'follow'`, so cookies set on a 302 are lost (SC/OR flows depend on them). Keep per-host `gap` ≥3000 ms for state portals.

### Pattern 3: Header-driven bulk CSV mapping
**What:** resolve columns by regex on the header row and fail with a clear error listing the missing ones. **Why:** the 5500 layout is unverified here, and the IRS/NPPES/PPP headers drift between releases.

### Pattern 4: Desk-level excluded states (D-16)
**What:** add `excluded_states TEXT DEFAULT ''` to `desks` (migration: `ALTER TABLE` guarded by a `PRAGMA table_info` check), seeded `'TX'` for `alt_finance`. In `ingest()`, if the company state is in the list → status `disqualified`, reason `excluded state (TX) by operator`. Also pass the list into `discover` and UCC sources so they skip the work. Remove `'TX'` from the seeded alt-finance NPPES states.

### Anti-Patterns to Avoid
- **Duplicating stacking logic per state:** use `uccCore`.
- **Trusting NPPES `skip` past 1000:** it silently repeats the last page.
- **Using `taxonomy_description` as a filter of record:** always re-filter on the primary taxonomy code.
- **Loading 450 MB–1.1 GB files into memory:** stream them.
- **Spoofing browser UAs or solving CAPTCHAs/JS challenges:** record the state as blocked instead.
- **Guessing personal email patterns for `retiree_*` leads (D-17).**
- **Scoring before size signals exist:** re-score after crawl.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Zip extraction of NPPES/5500 | A custom ZIP/ZIP64 parser | `unzip -p` (system) or yauzl | ZIP64 and data descriptors in 1 GB+ archives |
| CSV parsing | A new parser | `csvRows`/`parseCsvLine` in `public.js` | Already handles quotes and embedded newlines |
| Polite HTTP | New fetch wrappers | `http.js` `fetchText` (+ new `session()`) | Per-host spacing, retries, size cap |
| SoQL queries | String-built URLs everywhere | `soql()` in `socrata.js` (export it) | App token, gaps, escaping (`esc`) |
| Secured-party classification | Per-adapter regexes | `classifySecuredParty` (`mca.js`) | D-08; one dictionary, editable in Settings |
| HTML parsing | Regex scraping of tables | cheerio | Robust to whitespace and attribute order |

**Key insight:** each state is a small adapter that emits normalised rows. All the intelligence (classification, stacking, scoring, contact choice) already exists and must stay in one place.

## Runtime State Inventory
Not a rename/refactor phase, so this is omitted, with two runtime-state notes. (1) The seeded `sources` rows only insert on a fresh DB (`seed()` checks `SELECT 1 FROM sources`), so **existing deployments need a data migration** that adds the new default sources, lowers the Form D priority, and removes TX from the alt-finance NPPES source params. (2) The `desks` table needs the `excluded_states` column added on existing DBs.

## Common Pitfalls

### Pitfall 1: NPPES silent cap
**What goes wrong:** skip=1200 returns the same rows as skip=1000; the connector thinks it paged everything. **Avoid:** treat `results.length===200 && skip===1000` as saturated and split; dedupe by NPI. **Warning sign:** many duplicate NPIs, or names stopping at a mid-alphabet letter.

### Pitfall 2: PPP state blank
**What goes wrong:** `BorrowerState` is empty, so the lead gets no state, or the excluded-state check misses TX. **Avoid:** fall back to `ProjectState`/`ProjectZip`; derive the state from the zip if both are missing.

### Pitfall 3: CT "VOLUNTARY NON-RENEWAL" is a status reason
**Avoid:** `status='INACTIVE' AND statusreason='VOLUNTARY NON-RENEWAL'`.

### Pitfall 4: Portal WAFs
**What goes wrong:** OR returned a cyber-security block page on a malformed POST; CA/PA/MO/MA challenge every scripted request. **Avoid:** exact field sets, ≥3 s gaps, honest UA, a kill switch per state, and a parser contract test that detects a "block page" (status 200 with a "Support ID", "Incapsula", "_cf_chl_opt" or "Just a moment" marker) and sets the source `last_status` to `blocked`.

### Pitfall 5: Redirect + POST semantics
**What goes wrong:** forced POST on a redirect returns 411 (SC); cookies are lost with `redirect:'follow'`. **Avoid:** the `session()` helper with manual redirects.

### Pitfall 6: Exact legal secured-party names
**What goes wrong:** "KAPITUS" / "ON DECK CAPITAL" return nothing on prefix-normalised portals. **Avoid:** build the sweep list from secured-party names actually observed in CT/CO/KY data (frequency mining) plus `mca.js`, and store which names produced hits.

### Pitfall 7: State of organization vs operation
UCC filings live in the debtor's formation state (DE/WY/NV gap, prior research §3.1). Show "UCC coverage gap" for DE-formed debtors instead of "no liens".

### Pitfall 8: Re-scoring after crawl
Website size signals arrive after ingest. Without a re-score, IB leads keep their pre-crawl score and the size reason never appears (SC-1).

### Pitfall 9: FTC Akamai
The default curl/fetch UA gets 403. Always send the configured UA.

### Pitfall 10: Large-file downloads through `fetchText`
`fetchText` caps at 3 MB (`maxBytes`). Bulk loaders must use a streaming download to disk (Range resume), not `fetchText`.

## Code Examples

### Website size signals (tested locally on Node 22)
```js
// src/crawl.js — sizeSignals(text) → { founded, employees, locations, familyOwned, generation, andSons, employeeOwned, notIndependent }
const NUMW = { two:2, three:3, four:4, five:5, six:6, seven:7, eight:8, nine:9, ten:10, twelve:12, fifteen:15, twenty:20 };
const num = (s) => { s = String(s).toLowerCase().replace(/,/g, ''); return NUMW[s] ?? Number(s); };
export function sizeSignals(text, Y = new Date().getFullYear()) {
  const t = String(text).replace(/\s+/g, ' '); const out = {};
  const f = t.match(/\b(?:founded|established|est\.?|since|incorporated|started|opened|in business since)\s*(?:in\s*)?((?:18|19|20)\d{2})\b/i);
  if (f && +f[1] >= 1850 && +f[1] <= Y) out.founded = +f[1];
  const yrs = t.match(/\b(?:over|more than|nearly|almost)?\s*(\d{2,3}|twenty|fifteen|ten)\+?\s*years? (?:of )?(?:experience|in business|serving|of service|strong)\b/i);
  if (!out.founded && yrs && /business|serving|service|strong/i.test(yrs[0])) out.founded = Y - num(yrs[1]);
  const emp = t.match(/\b(?:team of|staff of|employs?|employing|over|more than|nearly)\s*(\d{1,3}(?:,\d{3})?|\d+)\+?\s*(?:full[- ]time\s*)?(?:employees|team members|professionals|staff|people|associates|technicians)\b/i)
    || t.match(/\b(\d{1,3}(?:,\d{3})?)\+?\s*(?:employees|team members|staff members)\b/i);
  if (emp) out.employees = num(emp[1]);
  const loc = t.match(/\b(\d{1,3}|two|three|four|five|six|seven|eight|nine|ten|twelve|fifteen|twenty)\+?\s*(?:convenient\s*)?(?:locations|offices|branches|stores|showrooms|facilities|warehouses|distribution centers)\b/i);
  if (loc) out.locations = num(loc[1]);
  if (/\bfamily[- ](?:owned|run|operated|business)\b/i.test(t)) out.familyOwned = true;
  const gen = t.match(/\b(second|third|fourth|fifth|2nd|3rd|4th|5th)[- ]generation\b/i);
  if (gen) out.generation = { second:2, third:3, fourth:4, fifth:5, '2nd':2, '3rd':3, '4th':4, '5th':5 }[gen[1].toLowerCase()];
  if (/&\s*sons?\b|\band sons?\b|& daughters?\b/i.test(t)) out.andSons = true;
  if (/\b(?:employee[- ]owned|esop)\b/i.test(t)) out.employeeOwned = true;
  if (/\b(?:a portfolio company of|backed by|acquired by|a subsidiary of|a division of)\b/i.test(t)) out.notIndependent = true;
  return out;
}
```

### Colorado adapter core (verified query shapes)
```js
// Source: live SoQL against data.colorado.gov (2026-11-29)
const filings = await soql('data.colorado.gov', 'wffy-3uut', {
  $where: `filingdate > '${since}' AND transactiontype = 'Initial Filing' AND documenttype in ('UCC financing statement','IRS tax lien')`,
  $order: 'filingdate', $limit: '5000' });
for (const chunk of chunks(filings.map((f) => f.fileid), 100)) {
  const ids = chunk.map((x) => `'${x}'`).join(',');
  const sps = await soql('data.colorado.gov', 'ap62-sav4', { $where: `fileid in (${ids})`, $limit: '5000' });
  // classifySecuredParty(sp.organizationname || `${sp.firstname} ${sp.lastname}`) → keep mca/tax/sba
  // then 8upq-58vz `fileid in (...)` for the kept ones → rows for uccCore()
}
```

### Kentucky ID feed (verified URL shape)
```js
// GET https://web.sos.ky.gov/ftucc/search.aspx → follows to /ftucc/(S(session))/search.aspx
// GET {base}search.aspx?filing={id} → page with "NAMES" (Debtor / Secured Party / Filer rows) + "COLLATERAL DESCRIPTION"
// missing id → plain search page (no "NAMES"); stop after 200 consecutive misses
```

### NPPES saturation check
```js
const r = await fetchJson(`https://npiregistry.cms.hhs.gov/api/?${qs}`, { gap: 400 });
if (Number(qs.get('skip')) === 1000 && (r.results || []).length === 200) needsSplit = true; // API clamps skip>1000 silently
const wanted = (x) => { const p = (x.taxonomies || []).find((t) => t.primary); return p && CODES.some((c) => p.code.startsWith(c)); };
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| data.sba.gov CKAN API (`package_show`) | Drupal 11 site; direct file URLs | before 2026-11 | Hard-code file URLs; scrape the dataset page for new releases |
| NY UCC `appext20.dos.ny.gov/pls/ucc_public` | `ucc-efiling.dos.ny.gov` (new system, "Data Subscription") | a "March 9th" cut-over (year not stated on page) | Prior NY research is obsolete; re-verify on the server |
| NPPES V1 files | V2 only | 2026-03-03 | Use `_V2.zip` names |
| FTC ET notices (paused in 2021) | Being granted again (notices dated 2026-11-17/24) | 2026 | The source is live again |

**Deprecated/outdated:** the prior research's NY secured-party flow (old Oracle app) and the "CKAN package_show" plan for PPP.

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | Form 5500 CSV column names and zip layout | IB-2 | Loader maps the wrong fields; mitigated by header-driven mapping and a loud failure |
| A2 | 5500 file URLs exist at `/FOIA Files/{yr}/Latest/F_5500_{yr}_Latest.zip` | IB-2 | 404 on server; scrape the EBSA datasets page instead |
| A3 | Payroll-to-revenue ratios and RPE by NAICS | IB-1 | Mis-banded companies; show the range and basis, tune in Phase 3 |
| A4 | Overpass limits, endpoint behaviour and OSM tag choices | SB | Throttling/empty results; fixture-first, live test on server |
| A5 | Brave free-tier quota | SB | Quota exhaustion; obey rate-limit headers |
| A6 | IRS FOUNDATION code meanings (02/03/04 = private foundations) | HNW-R e | Wrong org types; counts were verified, meanings assumed |
| A7 | 990-PF XML element paths and index columns | HNW-R e | Officer extraction fails; server verification task |
| A8 | Press-release RSS feed URLs | HNW-R d | Operator supplies the URLs |
| A9 | CA DCA files include the Medical Board, Dental Board, CBA and BPELSG | HNW-4 | Missing professions; verify when the Box folder is reachable |
| A10 | FL DBPR / FBPE / DOH file availability | HNW-5 | Not buildable; operator-upload fallback |
| A11 | Form 5500 has no signer-title field | IB-2 | Minor (title text only) |
| A12 | "Believed free" portal status for ~25 unverified states | UCC-REG | Registry rows are "candidate/unverified" until checked from the server |

## Open Questions

1. **NY new UCC system (ucc-efiling.dos.ny.gov).** What we know: the old app is retired, and the new site offers search and "Data Subscription". Unclear: whether secured-party search is free and scriptable, and whether there is an API. Recommendation: a server-side spike task (top MCA state); the registry stays "unverified" until then.
2. **FL floridaucc.com.** Blocked here; the prior research says free SP search with 20 names per page. Recommendation: a server-side spike.
3. **ND account-gated search.** Is account registration free, and are scripted sessions allowed? Recommendation: an operator decision; leave not covered.
4. **KY frontier and gaps.** IDs 1665000 (2026-09-14) exist and 1675000 doesn't; whether IDs are contiguous is unknown. Recommendation: galloping search plus a 200-miss stop; log hit rates.
5. **Overpass from the production server.** Unknown whether the server's IP gets slots. Recommendation: the first live run is a single small state (RI or CT) with one group.
6. **Retiree press releases.** The feed list needs operator input.

## Environment Availability

| Dependency | Required By | Available (container) | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node | engine | ✓ | v22.23.5 | — |
| unzip | NPPES/5500 bulk | ✓ | /usr/bin/unzip | yauzl (unvetted) |
| data.ct.gov / data.ny.gov / data.oregon.gov / data.colorado.gov | UCC, licenses | ✓ | — | — |
| npiregistry.cms.hhs.gov, download.cms.gov | NPPES | ✓ | — | — |
| data.sba.gov | PPP | ✓ | — | — |
| secure.sos.state.or.us, web.sos.ky.gov, ucconline.sc.gov | portals | ✓ | — | — |
| www.ftc.gov, efts.sec.gov / www.sec.gov, www.irs.gov | retiree sources | ✓ | — | — |
| api.search.brave.com | discovery | ✓ (needs key) | — | name-guess domains |
| overpass-api.de | discovery | ✗ (tunnel closes) | — | fixtures; live on server |
| www.askebsa.dol.gov, www.dol.gov | Form 5500 | ✗ (403) | — | server-side run |
| apps.irs.gov | 990-PF XML | ✗ (403) | — | BMF-only now |
| ucc-efiling.dos.ny.gov, floridaucc.com, www2.myfloridalicense.com, dca.box.com, PR wires, ~35 state portals | various | ✗ | — | registry "unverified"; operator CSV upload |

**Missing dependencies with no fallback (in container):** live Overpass and Form 5500 runs. These must be the "live run on the server" items for SC-5.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | `node:test` (built-in), Node 22.23.5 |
| Config file | none; `package.json` script `node --no-warnings --test --test-timeout=30000 test/*.test.js` |
| Quick run command | `cd prospector && node --no-warnings --test test/sources.test.js` |
| Full suite command | `cd prospector && npm test` (baseline: **19 pass, 0 fail**, ~2.2 s) |

### Phase Requirements → Test Map
| Req | Behavior | Test Type | Automated Command | File Exists? |
|-----|----------|-----------|-------------------|-------------|
| SC-1 | PPP row → `mm_company` with size band + reason; 5500 header mapping; sizeSignals regexes; re-score after crawl | unit + fixture | `node --test test/sources.test.js` (PPP fixture CSV, 5500 synthetic CSV), `test/units.test.js` (sizeSignals) | ❌ Wave 0 |
| SC-2 | Registry has 51 entries incl. DC; TX excluded; CO/KY/OR-portal adapters → mca_stack/tax_lien via uccCore; coverage API | unit + fixture (fakeWeb with captured HTML/JSON) | `node --test test/ucc.test.js` | ❌ Wave 0 |
| SC-3 | NPPES saturation → split; primary-taxonomy filter; NY/CT presets; HNW score shows profession + seniority; retiree personal rules | unit + fixture | `node --test test/hnw.test.js` | ❌ Wave 0 |
| SC-4 | Overpass fixture → candidates with website; D-12 gate (no firm fallback, named owner required) | fixture + flow | `node --test test/discover.test.js` | ❌ Wave 0 |
| SC-5 | Existing suite green; live smoke per reachable host | full + manual live | `npm test`; `NODE_USE_ENV_PROXY=1 node src/cli.js run-source <id>` per source | ✅ suite / ❌ live script |

Live-run matrix (in container): CT UCC, OR dataset, OR portal (1 funder name), CO, KY (≤20 IDs), PPP (Range 0–200 KB only), NPPES NPI-1 (1 taxonomy/state), NY attorneys, CT licenses, FTC list page 0, Form 144 former officer, BMF `eo_ct.csv`. On the server only: Overpass, Form 5500, 990-PF, NY/FL portals.

### Sampling Rate
- **Per task commit:** the quick command for the touched test file
- **Per wave merge:** `npm test`
- **Phase gate:** full suite green plus the live-run matrix logged before `/gsd:verify-work`

### Wave 0 Gaps
- [ ] `test/fixtures/` with trimmed real samples captured this session (CO JSON, KY detail HTML, OR results/detail HTML, PPP 5 rows, NPPES JSON, FTC list HTML, BMF 20 rows, Overpass JSON synthetic)
- [ ] `test/ucc.test.js`, `test/hnw.test.js`, `test/discover.test.js`, PPP/5500 cases in `test/sources.test.js`
- [ ] `fakeWeb` extension: match on URL **with query string** and route by POST body (it already passes `opts` to function pages); add `Set-Cookie` support in responses for session tests

## Security Domain

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | no (existing UI password unchanged) | — |
| V3 Session Management | no | — |
| V4 Access Control | no | — |
| V5 Input Validation | yes | Treat all fetched HTML/CSV/XML as untrusted: parse with cheerio/csvRows, escape SoQL with `esc()`, never `eval`, cap sizes, validate state codes against the `US` set |
| V6 Cryptography | no | — |
| V12 Files/Resources | yes | Bulk downloads go to a dedicated cache dir with fixed filenames (no user-controlled paths); `unzip -p` with argument arrays (no shell) |

### Known Threat Patterns
| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| SoQL injection via debtor names (quotes) | Tampering | `esc()` doubling of `'` (exists); use `in (...)` with escaped ids |
| Command injection through zip paths | Elevation | `spawn('unzip', ['-p', path])` without shell; path from config only |
| Zip bomb / huge responses | DoS | Stream with row caps (`max`), disk-space check before download |
| Malicious HTML in evidence shown in UI | XSS | UI must text-escape evidence fields (check `public/app.js` renders with textContent) |
| Storing protected-class PPP fields | Compliance | Drop Race/Ethnicity/Gender/Veteran at ingest |

## Sources

### Primary (HIGH confidence, live-verified this session)
- data.sba.gov/dataset/ppp-foia (page, file HEAD, CSV header and rows)
- data.colorado.gov catalog API + SoQL on wffy-3uut, 8upq-58vz, ap62-sav4, 4am6-w6u4
- data.ct.gov api/views + SoQL (xfev-8smz, ngch-56tr); data.ny.gov (eqw2-r5nb); data.oregon.gov (snfi-f79b)
- secure.sos.state.or.us/ucc (searchHome, nsSearch, doFileNumberSearch)
- web.sos.ky.gov/ftucc (search.aspx, ?filing=N)
- ucconline.sc.gov/UCCFiling (search flow up to the fee summary)
- npiregistry.cms.hhs.gov/api (NPI-1 probes); download.cms.gov/nppes/NPI_Files.html + weekly V2 zip
- www.ftc.gov early-termination list/detail/API docs page
- efts.sec.gov FTS + www.sec.gov Form 144 XML
- www.irs.gov EO BMF page + eo_ct.csv; form-990-series-downloads page (links only)
- www.dca.ca.gov/consumers/public_info (layout and Box link)
- api.search.brave.com (auth error shape)

### Secondary (MEDIUM)
- Responses from bot-protected hosts (CA, PA, MO, MA): the protection type is observed, not why it applies
- askebsa.dol.gov redirect behaviour

### Tertiary (LOW, training knowledge, flagged [ASSUMED])
- Overpass limits and tags, Brave quotas, Form 5500 columns, 990-PF XML paths, IRS foundation code meanings, revenue ratios

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH (no new deps; verified Node/unzip)
- UCC: HIGH for CT/OR/CO/KY/SC; MEDIUM for the blocked-portal characterisation; LOW for the unverified states
- IB: HIGH for PPP access; LOW for 5500 fields; MEDIUM for the heuristic (stated assumptions)
- HNW: HIGH for NPPES/NY/CT/FTC/Form 144/BMF; LOW for DCA/DBPR/990-PF automation
- Discovery: LOW (Overpass unreachable here)

**Research date:** 2026-11-29
**Valid until:** 2026-12-29 for data endpoints; portal adapters can break with any state platform change (re-verify before each build wave)
