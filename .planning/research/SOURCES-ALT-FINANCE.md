# Lead Sources: Alternative Finance Desk

**Desk:** Alternative finance (MCA, MCA refinance/consolidation, SBA 7(a)/504 and term loans, HELOCs for business owners; brief notes on factoring, equipment and ABL)
**Firm role:** broker/ISO and direct funder
**Scope:** U.S. free/public sources for v1. Paid options are listed separately (section 12) so the pluggable connectors can add them later
**Researched:** 2026-11-28
**Overall confidence:** MEDIUM. The UCC state-by-state facts were checked against official pages, as far as search excerpts allowed. Non-UCC sections lean on training knowledge and are marked as such

---

## 0. How to read this document

**Confidence tags used on every row:**
- **[V]** Verified this session from official-site search excerpts (state SOS, data.gov catalog, data.sba.gov, state regulations). Treat as HIGH/MEDIUM.
- **[V3]** Verified only from a third-party or vendor page. Treat as MEDIUM/LOW.
- **[T]** Training knowledge, not re-verified this session. Treat as LOW. A connector must check it before relying on it.

**Research limits (be honest):**
1. WebFetch and direct HTTP were blocked for nearly all `.gov` hosts in this sandbox (only github.com resolved). So official pages were read only through search-result excerpts, never in full. The data dictionaries (`columns.json`, SBA xlsx) were not opened.
2. The session's web-search budget (shared across parallel agents) ran out before the SBA field lists, property, court, FMCSA and city-open-data sections could be checked. Those sections are tagged [T] and go in the verification backlog (section 15).
3. Prices for state bulk data come from fee schedules and regulations. Several conflict with each other. Every price here needs a confirmation email to the state before a purchase.

**Automation difficulty scale (1–5):**
1 = documented API or bulk file, no login. 2 = bulk file with free registration, or a simple API key. 3 = HTML search portal with no captcha; scraping is allowed or not forbidden. 4 = login, captcha, per-search fees, or ToS hostile to automation. 5 = manual only, mail/PRR, or explicitly forbidden.

---

## 1. Executive summary and Top-15 build-first ranking

**The core finding:** you do **not** need all 50 UCC portals to start. Free, bulk-quality UCC data exists in only a handful of states:
- **Connecticut:** the full active-lien dataset is free on data.ct.gov.
- **Oregon:** a free monthly list of new filings.
- **Colorado:** the SOS says the master-file content is "available at no cost" on data.colorado.gov.

A few large MCA states have **free web search by secured-party name**: **New York, California, Florida, Colorado, Oregon, New Mexico, Pennsylvania**, and Nebraska at $4.50 per search. Funder name → list of debtors is exactly the query an MCA desk needs. So the v1 UCC strategy is:
1. Ingest the free bulk states.
2. Run scheduled **secured-party-name sweeps** (one query per known MCA funder name) on the free-search states, staying within each site's terms.
3. Use the paid weekly feeds (WA $150/wk, WI $250/wk, IL $200/wk, MA $100/wk, TX $65/day) only when the budget allows.

The **SBA 7(a)/504 FOIA** and **PPP FOIA** files on data.sba.gov are the best free source of "established business + financing appetite + lender + size" signals. They are loan-level, carry borrower name and address, and are refreshed quarterly (7(a)/504) or final (PPP, Sept 2024). They cover millions of U.S. small businesses.

**HELOC** is the weakest free-data product. Owner-occupancy can be inferred well only where a statewide tax roll publishes a homestead flag:
- Florida DOR NAL files.
- Texas CAD exports.
- Statewide parcel layers such as MassGIS, Wisconsin and Montana.

Equity can only be estimated from recorded mortgages (NYC ACRIS, county recorders). **HELOC brokering is consumer mortgage activity (NMLS licensing, TILA/RESPA, ECOA).** This is a gating compliance item, not a data problem.

### Top-15 sources to build first

| Rank | Source | Product signal | Access | Cost | Auto. diff. | Why this rank |
|---|---|---|---|---|---|---|
| 1 | **CT UCC Lien Filings, data.ct.gov `xfev-8smz`** [V] | MCA stacking/refi; term-loan liens | Socrata API/CSV | Free | 1 | Only full free statewide UCC dataset. Secured-party and debtor names, collateral. Proves the whole MCA pipeline end to end |
| 2 | **NY DOS UCC Public Inquiry, Secured Party Search** [V] | MCA stacking/refi (NY is the MCA capital) | HTML search portal | Free | 3 | Free, and searches by secured-party name. Run a sweep per funder name. Check ToS and throttle hard |
| 3 | **SBA 7(a)/504 FOIA, data.sba.gov** [V] | SBA refi, 2nd SBA loan, term loan, MCA-to-SBA graduation | Bulk CSV, quarterly | Free | 1 | Loan-level borrower name and address, lender, amount, NAICS, status. Millions of rows |
| 4 | **PPP FOIA, data.sba.gov** [V] | Existence, size (jobs, payroll proxy), business age, NAICS | Bulk CSV (final Sept 2024) | Free | 1 | About 11M businesses. "Existing 2+ years" flag. The base universe for every desk product |
| 5 | **Oregon UCC "List of Filings Entered Last Month", data.oregon.gov `snfi-f79b`** [V] | New MCA UCC-1s | Socrata CSV/JSON, monthly | Free | 1 | Free new-filing feed. Pair with the free OR secured-party search for history |
| 6 | **Colorado UCC (data.colorado.gov + SOS advanced search)** [V] | New MCA UCC-1s | Open data + free search | Free | 2 | SOS form says the master-file data is "available at no cost" on the open-data portal. The advanced search takes secured-party names |
| 7 | **Florida Secured Transaction Registry (floridaucc.com)** [V3] | MCA stacking/refi (FL is the #2–3 MCA state) | HTML search | Free | 3 | Search by debtor, secured party or document number; free TIFF images. Run vendor-operated sweeps carefully |
| 8 | **California bizfile UCC search** [V] (+ Master Unload, paid ~$100 [V3]) | MCA stacking/refi | HTML search; bulk order | Search free to $5; bulk ~$100 | 3 (search) / 1 (bulk) | Largest state. Secured-party search exists. The $100 master file is the best paid exception to request |
| 9 | **State registries in bulk: FL Sunbiz SFTP, NY `data.ny.gov` Active Corporations, CO/CT/OR/IA open data** [T/V] | "2+ years", officers, registered agent, status | SFTP / Socrata | Free | 1–2 | Officer names (FL up to 6 officers; NY CEO name and address) drive contact discovery and entity resolution |
| 10 | **MCA funder dictionary** (state commercial-financing registries in VA, UT, CT, TX, GA, FL, plus frequency mining of secured parties in CT/OR/CO data) [V3/T] | Classifies UCCs as MCA | Manual + derived | Free | 2 | Without this list the UCC data cannot tell MCA from bank or equipment liens |
| 11 | **FMCSA Company Census + authority/insurance files (data.transportation.gov), QCMobile API** [T] | Trucking MCA, factoring, equipment | Socrata bulk + free API key | Free | 1–2 | Trucking is the biggest factoring vertical. New authorities daily. Fleet size, phone, email (MCS-150) |
| 12 | **CourtListener / RECAP API** [T] | Distress: bankruptcies (MCA creditors), federal suits by funders | REST API (token) | Free | 2 | Free docket search and alerts. Bankruptcy creditor lists name MCA funders |
| 13 | **NPPES NPI Registry (CMS)** [T] | Dental/medical practices (top SBA and MCA verticals) | Monthly bulk + API | Free | 1 | Type-2 organizations come with an Authorized Official name, title and phone |
| 14 | **HELOC set: FL DOR NAL tax roll (homestead flag), NYC ACRIS + PLUTO, statewide parcels (MassGIS, WI, MT, NC OneMap)** [T] | HELOC owner-occupied equity | Bulk download / Socrata | Free | 2–3 | The only free sources with owner names plus occupancy or mortgage data |
| 15 | **Overture Maps Places + city open data (business licenses, permits, health inspections, liquor licenses)** [T] | Website/phone discovery; restaurant, construction and retail targeting | Parquet (S3/Azure), Socrata | Free | 2 | Free D&B/Google-Places substitute for website URLs feeding the crawler. City data gives vertical-specific openings and activity |

Next tier (phase 2+):
- NYSCEF/WebCivil MCA collection suits (difficulty 4).
- SAM.gov and USAspending (factoring for government contractors).
- State contractor boards (CSLB, FL DBPR, TX TDLR).
- Liquor-license lists (NY SLA, CA ABC).
- Restaurant Revitalization Fund awardee data.
- Franchise FDD franchisee lists (MN CARDS, WI DFI).
- WI, WA, IL and MA paid weekly UCC feeds.

---

## 2. Signal → product map

| Signal | Primary product | Secondary | Best free sources |
|---|---|---|---|
| New UCC-1 by a known MCA funder | MCA (renewal/2nd position) | Refi/consolidation | CT, OR, CO data; NY/FL/CA secured-party search |
| 2+ MCA UCC-1s on one debtor within ~6 months (stacking) | **MCA refinance/consolidation** | Debt-relief referral (careful) | Same as above |
| UCC-3 termination of an MCA lien | Renewal window (they just paid off or refinanced) | Term-loan step-up | CT dataset (keeps terminated liens 1 yr); NY/FL search history |
| UCC-1 by bank/SBA lender, "all assets" | Term loan / SBA refi | LOC | UCC data; SBA FOIA |
| SBA 7(a)/504 loan 3–10 yrs old, status active | SBA refi, 2nd SBA, working capital | MCA (if declined elsewhere) | SBA FOIA |
| PPP: "Existing or more than 2 years old", jobs ≥ 5 | SBA/term loan eligibility | MCA | PPP FOIA |
| Entity formed 2+ yrs, active status, officers known | SBA/term loan | All | SOS registries |
| Owner-occupied home with long tenure, business officer match | **HELOC** | SBA collateral | Tax rolls, parcels, ACRIS |
| Federal/state tax lien | Refi out of distress (careful), tax-lien payoff loan | MCA (high risk) | SOS UCC systems (NFTLs are indexed there), FL SFTP tax-lien file |
| Lawsuit by MCA funder vs business | Refi/consolidation (distressed) | — | NYSCEF, CourtListener |
| New MC authority (FMCSA) | Factoring, fuel card, equipment | MCA (after 6–12 mo) | FMCSA |
| Gov contract award | Factoring / PO financing / ABL | Term | USAspending, SAM |
| Building permits (high valuation) | Contractor MCA, equipment | — | City open data |
| New business license / liquor license / health permit | Equipment, SBA (startup), MCA later | — | City/state open data |

---

## 3. UCC filings (core MCA signal)

### 3.1 Mechanics that drive connector design

- **Where a filing lives.** UCC 9-307 puts a registered organization's filing in its **state of organization**, not where it operates. A NY restaurant organized as a Delaware LLC has its UCC in **Delaware**, which has no free search. Most small MCA merchants are local LLCs or corporations, so state of organization usually equals state of operation. Track `state_of_formation` from the SOS registry anyway, and flag DE/WY/NV entities as "UCC coverage gap." [V for DE search model; rule is general UCC law]
- **Lapse.** A UCC-1 lapses after 5 years unless continued. Lapsed and terminated records **stay searchable for 1 year** after lapse (NY, CA, CT, MD say so explicitly). [V]
- **UCC-3 types:** termination, continuation, assignment (a funder selling a portfolio, or a servicer change), amendment (collateral or party change). Assignment to a known debt buyer or collector is a distress signal.
- **Representative filings.** Under UCC 9-503(d)/9-502 a filing can name a **representative** as secured party. CSC markets this ("secured party representative… to shield a company's name"), and law-firm commentary says MCA funders use it. Typical strings are "Corporation Service Company, as Representative", "CT Corporation System, as Representative" and "First Corporate Solutions, as Representative". Treat these as **"masked secured party: likely MCA or fintech"** and infer from the collateral text. [V for the legal basis and CSC service; MCA usage V3]
- **Federal tax liens** are indexed in most SOS UCC systems (NY, NC, MN, MA, etc.), so a UCC connector gets the tax-lien distress signal for free. [V for NY and NC]

### 3.2 State-by-state UCC table (50 states + DC)

Legend:
- **Search:** Free / Fee / Sub (subscription) / Agent (authorized searchers only).
- **SP search:** search by secured-party name is supported. Y / N / ? / Paid.
- **Bulk:** what the state sells or publishes, with price. "Open" = free open-data dataset.
- **Diff:** automation difficulty, best path.

| St | Filing office / portal | Search | SP search | Bulk / feed (price) | Diff | Notes | Conf |
|---|---|---|---|---|---|---|---|
| AL | Secretary of State, sos.alabama.gov (UCC Advanced Search with images) | Fee? ($9.75 e-transaction access fee may apply) | ? | Full extract **$1,500** (AAC 820-4-3), format by agreement | 4 | Confirm whether search is free | [V] |
| AK | DNR Recorder's Office (UCC Central File) | Free (believed) | ? | Unknown | 3 | | [T] |
| AZ | Secretary of State, azsos.gov | Online non-certified search (reliability issues reported) | ? | "Full UCC Index Data" by mail public-records request, check payment. Vendors claim $2,000+/yr to $24,000 | 5 | Mail-only bulk | [V]/[V3] |
| AR | Secretary of State, sos-ucc.ark.org | Free (believed) | ? | "AR UCC Bulk Records Data Download" via portal.arkansas.gov / Tyler FTP. Price not found. New platform tentatively live 2026-05-11; bulk only via the new system | 2 (bulk) | Re-check after migration | [V] |
| CA | Secretary of State, bizfile Online (UCC) | Free per SOS launch release; fee page lists $5 standard-logic debtor search, wildcard free, $1 per image | **Y** (debtor, secured party, file no., advanced) | "BE & UCC Bulk Orders" in bizfile. Master Unload reported **$100 data / $800 images / $900 both**; weekly updates reportedly free | 3 search / 1 bulk | **Best paid exception: $100.** Confirm price inside bizfile | [V]/[V3] |
| CO | Secretary of State, coloradosos.gov UCC | **Free** (search, copies, certified) | **Y** (advanced search: Secured Party/Claimant, exact match, address) | Master-file weekly subscription by request form. **The form says the same info is "available at no cost" on data.colorado.gov** | 1–2 | Verify the open-data dataset IDs and cadence | [V] |
| CT | Secretary of the State, business.ct.gov | Free | Y | **Open: data.ct.gov `xfev-8smz` "UCC Lien Filings", free** (active liens; kept 1 yr after termination). Images $1,000/yr | **1** | Pull `columns.json` for the schema | [V] |
| DE | Division of Corporations (icis.corp.delaware.gov) | **Agent**: non-"search to reflect" searches only through Delaware Authorized Searchers (certified, fee) | N (public) | None | 5 | Big gap for DE-formed LLCs | [V] |
| DC | Recorder of Deeds (OTR) | Recorder online records (believed) | ? | Unknown | 4 | Historically hard jurisdiction | [V3] |
| FL | **Florida Secured Transaction Registry**, operated by Image API, LLC (privatized 2001), floridaucc.com | **Free** web search, 1997–present, free TIFF images | **Y** (debtor, secured party, document no.) | **No public bulk found.** Ask Image API. Sunbiz SFTP carries corp and **federal tax lien** data but not UCC | 3 | Results show 20 names per page, alphabetical. Strict exact-name rules | [V3] |
| GA | **159 county Superior Court clerks**; central index at **GSCCCA** | Free at clerk-office terminals; online statewide index by subscription (**$14.95/mo** reported); certified $10–15 per name | ? | GSCCCA bulk subscription: Daily $200/day; weekly $750, monthly $1,500 (2018 form) | 4 | County filing state | [V3] |
| HI | Bureau of Conveyances (DLNR) | Online document search | ? | Unknown | 4 | Very literal name matching reported | [V3] |
| ID | Secretary of State, sos.idaho.gov | Free online (believed) | Paid reports (1 SP + 1 city + 1 date range per request) | Bi-weekly UCC data **$125/download**, images $125 | 2 | Pages conflict on whether a subscription is still needed | [V] |
| IL | Secretary of State, ilsos.gov | Free online (believed) | ? | **Full extract $2,500 one-time; weekly updates $200/wk** (14 IAC 180.14); direct-access contract | 2 | | [V] |
| IN | Secretary of State, INBiz (inbiz.in.gov) | Free online (believed) | ? | INBiz Bulk Data Services, UCC tab. A 2025 doc lists $2,900 bulk + weekly and **$425 weekly**; dataset unclear | 2 | Confirm UCC vs entity pricing | [V] |
| IA | Secretary of State, sos.iowa.gov | Free online (believed) | ? | "Master File Agreement" (signed license); price not found | 3 | ~1M+ lien records (2019) | [V] |
| KS | Secretary of State, mykansas.ks.gov/ucc | **Sub**: account required; **$8–10 per debtor name** online | **Paid: $145 secured-party search** | Unknown | 4 | 2026 Kansas Register sets $8 online, $15 paper, $145 SP | [V] |
| KY | Secretary of State, FastTrack UCC (web.sos.ky.gov/ftucc) | Free online (believed) | ? | Kentucky.gov subscription: **$75 base + UCC bulk data $1,500/mo** (daily/weekly/bi-weekly/monthly); images $300/mo (2024 agreement). Daily and weekly new-filing files | 2 | | [V] |
| LA | **64 parish clerks** file; statewide index | Parish search ~$30 per name; SOS "Direct Access" subscription (~$400/yr unverified) | ? | Unknown | 4 | SOS does not search for the public | [V]/[V3] |
| ME | Secretary of State via **InforME** | Free online (believed) | ? | Monthly full corporate + UCC **$600**; older page: weekly UCC data $300, images $500 | 2 | info@informe.org | [V] |
| MD | **SDAT**, egov.maryland.gov/SDAT/UCCFiling | Self-service online search; certified $2 | ? | **Weekly "UCC File"** (debtor and secured party names since 1983 + amendment dates); price not found; layouts via SpecPrint | 2 | | [V] |
| MA | Secretary of the Commonwealth, corp.sec.state.ma.us UCC Search | **Free** | ? | Bulk extract **$4,800/yr or $100/wk** (950 CMR 140.11) | 2 | Confirm the service is still offered | [V] |
| MI | Department of State (Michigan SOS) | Online (fee status unclear) | ? | Weekly bulk subscription; statute sets **$500/mo** (CPI-adjustable after 2018); no historical image file | 2 | UCCSection@Michigan.gov | [V] |
| MN | Secretary of State, sos.mn.gov | Free online (believed) | **Paid** "Secured Party Search Requests" | Initial dataset + 3-month weekly data/image subscriptions; license agreement; paid by check. Price garbled ($2,400 / $9,600 seen) | 3 | Active + 2 yrs lapsed | [V] |
| MS | Secretary of State, sos.ms.gov | "Subscription UCC Search" | ? | Unknown; new UCC system launching late 2026 (Sept 14 or Nov 2, 2026 notices) | 4 | Re-check after launch | [V] |
| MO | Secretary of State, sos.mo.gov/ucc | **Free** (no fee for online search and images, per rule) | ? | Bulk "in a format approved by the filing office"; price not found | 3 | | [V] |
| MT | Secretary of State, sosmt.gov | **Sub $25/mo** unlimited searches; non-standard search $5 | ? | **Bulk data + images $1,000/mo, daily downloads** | 2 | Help center updated 2026-07 | [V] |
| NE | Secretary of State, business.nebraska.gov (new system since 2025-12-08) | **$4.50 per debtor-name search**; document-number search free | **Y** (debtor or secured party) | Unknown | 3 | Old $100/yr subscription dropped for filing | [V] |
| NV | Secretary of State (SilverFlume / possible move to ORION) | Online | ? | "UCC Bulk Data download and subscription" (Mar 2025 release notes); price unknown | 2 | Platform migration unconfirmed | [V]/[V3] |
| NH | Secretary of State (QuickStart) | Online (believed free) | ? | Unknown | 3 | | [T] |
| NJ | Treasury DORES, njportal.com/UCC | Online, fee-based (status-report style, $5 + $1.25 online fee) | ? | Portal "Bulk Data search" by date range; bulk fee schedule under N.J.A.C. 17:34 not found | 4 | | [V] |
| NM | Secretary of State, portal.sos.state.nm.us/BFS/online/UCCSearch | **Free** | **Y** (contains / exact / starts-with) | Unknown | 3 | Good SP-sweep candidate | [V] |
| NY | Department of State, appext20.dos.ny.gov/pls/ucc_public | **Free** | **Y**: 4 modes (Standard Debtor, File No./Date, **Secured Party**, Other); word-contains matching | **No bulk product found** | 3 | **Top MCA state.** Old Oracle PL/SQL app; throttle; check terms | [V] |
| NC | Secretary of State, sosnc.gov | **Free** | ? | Paid "Data Subscription Services" | 5 (search) / 2 (bulk) | **ToS: "automated or scripted searches … are not permitted."** Use bulk only | [V] |
| ND | Secretary of State, Central Indexing System (cis.sos.nd.gov) | **Free** (UCC and UCC-11 searches no fee) | ? | Subscriptions: monthly active-lien report, annual full DB; price not found | 2 | | [V] |
| OH | Secretary of State, ohiosos.gov | Free online (believed) | ? | Statute allows bulk at SOS-set fees; vendor claims a one-time file at $83.75; ohiosos.gov/data monthly reports | 2 | Confirm | [V]/[V3] |
| OK | **Oklahoma County Clerk = central filing office**, okcc.online | Free online (UCC + real estate) | ? | Unknown | 3 | Not the SOS | [V] |
| OR | Secretary of State, secure.sos.state.or.us/ucc | **Free** | **Y** (with lien status and date range) | **Open: data.oregon.gov `snfi-f79b` "UCC List of Filings Entered Last Month" (CSV/JSON/XML)**; UCC Renewal Report; custom requests | **1** | | [V] |
| PA | Department of State, file.dos.pa.gov | Free online (per third parties) | **Y** (debtor, secured party, file no.) | Annual web bulk subscription since 2006 (9 subscribers in 2024); price not found | 3 | 94%+ filings electronic | [V]/[V3] |
| RI | Secretary of State, sos.ri.gov UCC database | Online (believed free) | ? | Unknown | 3 | | [V] |
| SC | Secretary of State, ucconline.sc.gov | **Free** search and print | ? | Bulk via SC Interactive/Tyler subscriber agreement (mailed originals). Vendor-reported **$12,000/yr** monthly CSV | 2 | Priciest bulk | [V]/[V3] |
| SD | Secretary of State, sdsos.gov | Subscription form for UCC search | ? | Unknown | 4 | | [V] |
| TN | Secretary of State, TNBEAR (tnbear.tn.gov/UCC) | Online (believed free) | ? | **"UCC Database Download"** (full DB) + daily image download, purchased online; price not found | 2 | Beware $107 "UCC statement" scam mailers | [V] |
| TX | Secretary of State, SOSDirect / SOS Portal | **Fee** (SOSDirect per-search, ~$1 [T]) | ? | **Daily: $65/day data, $65 images, $90 both** (billed only for business days); **Master Unload $1,150** (help page says $1,350); **JSON**; cancel anytime | 1 (bulk) | Best documented paid feed | [V] |
| UT | Department of Commerce, Division of Corporations (UCC/CFS search) | Fee (FY2026: $12 lien search; $75 online subscription) | ? | $0.01/record full download (corp DB; UCC unclear) | 3 | | [V] |
| VT | Secretary of State, vtsosonline.com (UccInquire) | Free (believed) | ? | Feeds built on request ("received a request to purchase our UCC data"); weekly bulk downloads exist for other registries | 3 | One vendor claims an open VT dataset; unverified | [V]/[V3] |
| VA | **State Corporation Commission**, Clerk's Information System (CIS) | Online search (account); unofficial images since 2003-10 | Y (filing chain shows secured party) | Corp/LLC weekly FTP extract **$1,000/mo**; UCC bulk unconfirmed (one survey claims free) | 3 | Online-only filing since 2025-01-01 | [V]/[V3] |
| WA | Department of Licensing (UCC) | Online (fee schedule) | ? | **Full DB $500 (no images), $1,000 with images; weekly updates $150/wk** (WAC 308-391-104) | 1 (bulk) | Cheap weekly feed | [V] |
| WV | Secretary of State, apps.wv.gov/SOS/BulkData | Online (believed free) | ? | Statute: **full DB $12,360; weekly $258; monthly-of-weekly $1,030**; "New UCC Filings Weekly" generated Mondays; resale contract required for resale | 1 (bulk) | | [V] |
| WI | DFI, dfi.wi.gov | Online (believed free) | Y (portal SP search) | **Full DB $500** (active + lapsed ≤1 yr; regenerated monthly on the 4th); **weekly files $250 each** (Wednesdays); monthly refresh $500 | 1 (bulk) | | [V] |
| WY | Secretary of State (wyobiz) | Free (believed) | ? | Unknown | 3 | Many out-of-state shells form in WY | [T] |

**Coverage summary:**
- **Free bulk or open data:** CT, OR (monthly new filings), CO (per SOS form).
- **Free search with secured-party mode (sweepable):** NY, CA, FL, CO, OR, NM, PA, VA (chain), NE ($4.50).
- **Cheapest paid weekly feeds:** MA $100/wk, WA $150/wk, IL $200/wk (+$2,500 master), WI $250/wk (+$500 master), TX $65/day (~$1,400/mo, JSON).
- **No public access:** DE (agents only).
- **County/parish systems:** GA, LA, OK (county clerk), HI (Bureau of Conveyances), DC (ROD).

### 3.3 Third-party "free-ish" UCC access worth knowing (not v1)

- **Apify actors** exist for NY, FL, CO, CT, OR UCC search ("No Login, $3.5/1k results"), CA UCC, multi-state "US UCC filings". This shows the free portals can be automated. Using them is a paid option and adds ToS risk. [V3]
- **UCC411.com** (free UCC search index/guide), **Cobalt Intelligence** (SOS + UCC API, paid), **Quintel** (equipment-finance UCC leads, paid). [V3]

### 3.4 Identifying MCA funders as secured parties

Use three layers, in order:

**Layer A: authoritative funder registries (free, highest precision).** Several states now require sales-based or commercial financing providers, and in some states brokers, to register. The registries are public lists of **legal names**, which is exactly what appears on UCC-1s. deBanked covered a state registry of sales-based financing providers. [V3]
- **Virginia** SCC Bureau of Financial Institutions: sales-based financing provider and broker registrations (since 2022). [T]
- **Utah** DFI: Commercial Financing Registration (since 2023). [T]
- **Connecticut** DOB: commercial financing provider registration (2024). [T]
- **Texas** OCCC: commercial sales-based financing provider/broker registration (HB 700, 2025). [T]
- **Georgia, Florida, Kansas, Missouri, Louisiana:** disclosure or registration laws; check each for a public list. [T]
- **Action:** scrape or download these lists quarterly into `mca_funder_entity` (legal name, DBA, state, registration no.).

**Layer B: frequency mining on the free bulk states (CT, OR, CO).** Group UCC-1s by normalized secured-party name. Rank by filing count over the last 24 months. Hand-label the top ~300 as `MCA | bank | SBA lender | equipment lessor | fintech LOC | factoring | landlord | vendor | gov`. MCA funders show up as high-volume, non-bank, non-captive-finance names with collateral text about "receipts/receivables" (Layer C).

**Layer C: collateral-text classifier.** MCA UCC-1 collateral descriptions usually:
- Claim "all accounts, deposit accounts, accounts receivable, chattel paper, documents, equipment, general intangibles, instruments, inventory… and proceeds". This is all-asset language, and banks use it too.
- And/or recite the sale, which is the discriminating part. SEC-filed MCA agreements authorize filing "to give notice that the Sold Amount of Future Receipts is the sole property of Purchaser… intended to be a sale and not an assignment for security." [V]

Keyword features (weight high → low):
- `future receipts`, `future receivables`, `receipts purchased`, `purchased amount`, `specified percentage`, `sale of future`, `true sale`, `merchant agreement`, `revenue purchase`, `sales-based`.
- Then `credit card receivables`, `deposit accounts`, `all accounts`, `proceeds`.
- Negative features: `equipment described as … serial no.`, `vehicle VIN`, `lease no.`, `crops`, `farm products`, `fixtures`, `consigned`.

**Seed list of MCA / alt-lender names to verify against Layers A/B** [T, LOW: verify each legal name in the registries and UCC data before use]:
- **High-volume MCA / revenue-based funders:** Fora Financial; Pearl Capital Business Funding; Libertas Funding; Kalamata Capital Group; Everest Business Funding (EBF Holdings); Forward Financing; Retail Capital LLC (dba Credibly); Rapid Finance / RapidAdvance; Kapitus (formerly Strategic Funding Source); Mulligan Funding; Itria Ventures; Greenbox Capital; Velocity Capital Group; Cloudfund; Fundkite; BizFund; Mantis Funding; LG Funding; Unique Funding Solutions; Lendini / Funding Metrics; TVT Capital; Parkview Advance; Bitty Advance; Capybara Capital; Diesel Funding; ML Factors; Legend Advance; Highland Hill Capital; Fox Capital Group; Samson MCA; Wynwood Capital; Vox Funding; Specialty Capital; Expansion Capital Group; IOU Financial; Cobalt Funding; Elevate Funding; Smart Business Funding.
- **Historical / enforcement-involved:** Yellowstone Capital and ~25 affiliates (NYAG suit; **>$1B settlement Jan 2025** that required ending pending actions and liens [V3]); Complete Business Solutions Group (Par Funding, SEC case); 1 Global Capital (bankrupt 2018–19).
- **Fintech LOC / term lenders that also file UCCs:** OnDeck; National Funding; Bluevine; Fundbox; Headway Capital; Lendio partners; Kabbage (legacy).
- **Masked filers / representatives:** "Corporation Service Company, as Representative"; "CT Corporation System, as Representative"; "First Corporate Solutions, as Representative"; Lien Solutions; Cogency Global; NRAI; UCC Direct.

### 3.5 Stacking, refinance and lifecycle rules (to implement)

```
position_count_6m(debtor) = count(distinct funder_root)
   where filing_type = UCC-1 and is_mca(secured_party, collateral)
   and filing_date >= now - 180d
   and not terminated

STACKED            : position_count_6m >= 2            -> refi/consolidation (score high)
HEAVY_STACK        : position_count_6m >= 3            -> consolidation; also distress flag
NEW_FIRST_POSITION : first MCA UCC-1 ever, < 30d old   -> 2nd-position or early renewal (in 60-120d)
PAYOFF_EVENT       : UCC-3 termination of MCA lien      -> renewal window 0-30d
RENEWAL_CHURN      : termination + new UCC-1 same funder within 30d -> loyal renewal; competitor offer
ASSIGNMENT_TO_COLLECTOR : UCC-3 assignment to known debt buyer/law firm -> distress
BANK_PLUS_MCA      : active bank/SBA all-asset lien + MCA -> SBA refi of MCA (if SBA eligible)
TAX_LIEN_PLUS_MCA  : NFTL/state tax lien + MCA          -> high risk; route to refi desk with caution
```

- Normalize debtor names (strip punctuation, LLC/INC suffix variants, DBA) and resolve against the SOS entity ID, so filings for "ABC Pizza LLC" and "A.B.C. Pizza, L.L.C." match.
- MCA funders often file 2–6 weeks after funding. Some never file. Treat absence of a UCC as "unknown," not "clean."
- Funders using affiliated SPVs (e.g. "XYZ Funding 2 LLC") need `funder_root` grouping.

### 3.6 County-level filings

- **Fixture filings** and real-property-related UCCs go to the county recorder. They are low value for MCA.
- **GA** (all filings with county clerks; GSCCCA index), **LA** (parishes), **OK** (Oklahoma County Clerk central office) and **HI/DC** (recorders) are the exceptions. For GA, the GSCCCA subscription (~$14.95/mo reported) is the cheapest route, but it is still paid.
- **Pre-2001 filings** (Revised Article 9 effective July 2001) may sit in county records. Ignore them; long lapsed.

---

## 4. SBA data

| Source | Signal / product | Coverage | Access | URL | Cost | Update | Key fields | Terms / limits | Diff | Conf |
|---|---|---|---|---|---|---|---|---|---|---|
| **SBA 7(a) & 504 FOIA loan data** | Past SBA borrower: SBA refi, 2nd SBA, term loan, equipment; "bankable" flag | All 7(a) FY1991–present (4 files by decade), all 504 FY1991–present (2 files) | Bulk CSV + data dictionary (xlsx) | https://data.sba.gov/dataset/7a-504-foia | Free (public domain) | **Quarterly**, ~1 month after quarter end (latest seen "asof 260331") | [T] BorrName, BorrStreet, BorrCity, BorrState, BorrZip, BankName, BankStreet…, GrossApproval, SBAGuaranteedApproval, ApprovalDate, ApprovalFiscalYear, FirstDisbursementDate, DeliveryMethod/subprogram, InitialInterestRate, FixedOrVariable, TermInMonths, NaicsCode, FranchiseCode/Name, ProjectCounty/State, BusinessType, **BusinessAge**, **LoanStatus** (EXEMPT/PIF/CHGOFF/CANCLD/COMMIT), PaidInFullDate, ChargeOffDate, GrossChargeOffAmount, RevolverStatus, JobsSupported, CollateralInd. **No officer names.** 504 adds CDC name and third-party lender | Public domain. Static files, no rate limit | **1** | [V] dataset/cadence; [T] fields |
| **PPP FOIA** | Existence, size, age, NAICS, lender relationship; universe builder | All disbursed PPP loans (~11M+ rows): ">$150k" file + several "≤$150k" files | Bulk CSV + dictionary | https://data.sba.gov/dataset/ppp-foia | Free | **Final release 2024-09-30** | [T] LoanNumber, DateApproved, BorrowerName, BorrowerAddress/City/State/Zip, InitialApprovalAmount, CurrentApprovalAmount, ForgivenessAmount/Date, **JobsReported**, NAICSCode, BusinessType, **BusinessAgeDescription** ("Existing or more than 2 years old", "New Business or 2 years or less", "Startup", "Change of Ownership"), OriginatingLender, ServicingLender, LoanStatus, demographic fields | Public domain. **Do not use race/ethnicity/gender fields for targeting (ECOA/Reg B, fair-lending risk)** | **1** | [V] dataset; [T] fields |
| **Restaurant Revitalization Fund (RRF) awardee data** | Restaurant universe with amounts (proxy for 2019 revenue loss) | ~100k restaurants/bars | Bulk on data.sba.gov | https://data.sba.gov/dataset (search "RRF") | Free | Static | [T] name, address, award amount, NAICS | Public | 1 | [V3] exists; [T] fields |
| **SBA lender activity reports** | Which lenders are active; partner targeting; "lender of record" enrichment | 7(a) lenders, 504 CDCs, third-party lenders | xlsx | https://data.sba.gov/dataset/7a-504-activity-reports-fy2025-year-end | Free | Annual/semi-annual | Lender, count, dollars | Public | 1 | [V] |
| **SBA 100 most active 7(a) lenders / Loan Pool Assemblers** | Lender list | National | Web/CSV/xlsx | https://www.sba.gov/article/2020/mar/02/100-most-active-sba-7a-lenders | Free | Irregular | Lender names | Public | 2 | [V] |
| **COVID EIDL loan-level** | Existence/size | Unknown | Unknown | — | — | — | Not confirmed on data.sba.gov this session | — | — | **Gap** |
| **SBA Franchise Directory** | Franchise brands eligible for SBA; cross-ref with FOIA FranchiseCode | National | Web/xlsx | sba.gov franchise directory | Free | Periodic | Brand, eligibility | Public | 2 | [T] |

**Derived SBA signals:**
- **PPP → payroll estimate.** First-draw PPP ≈ 2.5 × average monthly payroll, so `annual_payroll_2019 ≈ amount / 2.5 × 12`. Revenue proxy = payroll ÷ industry payroll-to-revenue ratio (Census SUSB/CBP by NAICS).
- **7(a) loan aged 3–7 years, LoanStatus = EXEMPT (active), variable rate.** Strong SBA-refi or additional-capital prospect. Join to UCC: an MCA lien filed after the SBA approval date means the "SBA borrower now stacking MCAs". That is the best SBA-refi-of-MCA lead.
- **ChargeOff / CHGOFF** → exclude from SBA; possibly MCA-only with caution.
- Industry demand ranking can be computed directly from the FOIA file (count of approvals by NAICS, last 3 FY). Use the data, not lore (see section 11).

---

## 5. Secretary of State business-entity registries

Purpose:
- "2+ years in business" (formation date).
- Status (active vs dissolved or forfeited).
- Officers, managers and registered agent (contact discovery, HELOC owner match).
- State of formation (UCC filing location).
- Entity ID for entity resolution.

| State / source | Access | Cost | Officers? | Update | Diff | Conf | Notes |
|---|---|---|---|---|---|---|---|
| **Florida Sunbiz public SFTP** (`sftp.floridados.gov`, public credentials published by DOS) | SFTP: quarterly full + daily files (corporations, LLCs, fictitious names, partnerships, **federal tax liens**, trademarks) | Free | **Yes**: up to 6 officers/managers with titles and addresses; principal and mailing address; RA | Daily | 1 | [V3] host carries corp + tax-lien data; [T] layout and credentials | Best free officer data in the U.S. |
| **New York, data.ny.gov "Active Corporations: Beginning 1800"** | Socrata API/CSV | Free | Partial: CEO name/address (corps), DOS process address, RA | Daily/weekly [T] | 1 | [T] | NY DOS also has free entity search (no officers for LLCs) |
| **Colorado, data.colorado.gov "Business Entities in Colorado"** | Socrata | Free | RA (individual name), principal address | Daily [T] | 1 | [V3]/[T] | Private Pierce lists CO among free full-registry downloads |
| **Connecticut, data.ct.gov "Business Registry: Business Master" + principals** | Socrata | Free ("we no longer charge for… business registry database extract") | **Yes**: principals | Frequent | 1 | [V] free; [T] tables | |
| **Oregon, data.oregon.gov "Active Businesses – ALL"** | Socrata | Free | Associated names (president, secretary, RA) [T] | Monthly [T] | 1 | [T] | |
| **Iowa, data.iowa.gov "Active Iowa Business Entities"** | Socrata | Free | RA | Monthly [T] | 1 | [T] | |
| **Alaska** corporations database download | Bulk | Free | Officers [T] | Frequent | 1 | [V3] (listed as free full-registry) | |
| **Ohio**, ohiosos.gov/data (new-entity monthly reports) | Bulk | Free [V3] | No | Monthly | 1 | [V3] | |
| **Vermont** "Bulk Database Download" (vtsosonline) | Bulk | Free | Partial | Weekly | 2 | [V] (weekly bulk exists) | |
| **Virginia SCC** weekly corp/LLC/LP extract | FTP | **$1,000/mo** (older gist: $150/mo) | Officers (corps) | Weekly | 1 | [V] | Open-source `openva/crump` converts it to CSV/JSON |
| **Texas** business filings bulk | SOS Portal | Paid (master + daily) | Officers (from PIR via Comptroller, separate) | Daily | 1 | [V] product exists | Comptroller franchise-tax "Public Information Report" lists officers (free search) [T] |
| **California** bizfile bulk (BE Master Unload) | Bulk order | Paid (~$100 per Kyckr) [V3] | Statement of Information officers (CEO/manager) | Weekly | 1 | [V3] | |
| **Indiana** INBiz BE bulk | Bulk | $500/mo updates; $9,500 bulk + monthly | | Monthly | 1 | [V] | |
| **Washington** CCFS | Data request | Unknown [T] | Governors | — | 3 | [T] | |
| **Maine** (InforME) | Bulk | $600/mo (corp + UCC) | | Monthly | 2 | [V] | |
| **Delaware** | Entity search only (captcha, limited fields; status/details paid) | Paid | No | — | 5 | [T] | No bulk |
| **All other states** | Free web search per entity; bulk paid or none | — | Varies | — | 3–4 | [T] | Use as on-demand enrichment, not bulk |

**Aggregators:**
- **OpenCorporates.** Free API only for public-benefit/open-data projects (share-alike ODbL). Commercial use needs a paid plan. [T] So it's a paid alternative for this firm.
- **GLEIF LEI** (free API, CC0). Only larger entities.
- **SEC EDGAR.** Mainly the IB/HNW desks.

---

## 6. Property records (HELOC desk)

**Gating issue (read first):** a HELOC on an owner's primary residence is **consumer, dwelling-secured credit**. Brokering it generally needs **state mortgage broker/loan originator licensing (NMLS/SAFE Act)** and brings TILA/Reg Z, RESPA, ECOA/Reg B and state rules into play. Data sourcing is easy next to that. Confirm licensing before building outreach. [T, HIGH confidence as a legal-category point]

| Source | Signal | Coverage | Access | URL | Cost | Fields | Terms | Diff | Conf |
|---|---|---|---|---|---|---|---|---|---|
| **Florida DOR NAL (Name-Address-Legal) tax-roll files** | **Homestead exemption = owner-occupied**; just/assessed value; last sale price/date | All 67 FL counties | Bulk download (annual prelim/final) | floridarevenue.com property data portal | Free | Owner name, mailing address, site address, homestead flag, values, sales | Public records | 2 | [T] |
| **Texas appraisal district (CAD) exports** (HCAD, DCAD, TAD, TCAD, BCAD…) | Homestead exemption; market value | Per county (254) | Bulk downloads (most large CADs) | e.g. hcad.org | Free | Owner, situs, exemptions, value | Varies | 2–3 | [T] |
| **MassGIS statewide L3 parcels** | Owner name + value; owner-occupancy by owner address = site address | All MA | Bulk GIS | mass.gov/massgis | Free | Owner, address, value, use code | Open | 2 | [T] |
| **Wisconsin statewide parcels** (LTSB V-series) | Owner, value | All WI | Bulk GIS | sco.wisc.edu / LTSB | Free | Owner name, site, value | Open | 2 | [T] |
| **Montana cadastral** | Owner, value | All MT | Bulk | msl.mt.gov | Free | Owner | Open | 2 | [T] |
| **NC OneMap statewide parcels** | Owner | All NC | Bulk GIS | nconemap.gov | Free | Owner, site | Open | 2 | [T] |
| **CT statewide parcels / CAMA** | Owner, value | All CT | Bulk | CT open data | Free | Owner | Open | 2 | [T] |
| **NYC ACRIS (deeds, mortgages, satisfactions)** | **Recorded mortgage amount and date** (equity estimate), refinance history | NYC 5 boroughs | Socrata API (NYC Open Data: Real Property Master/Parties/Legals) | data.cityofnewyork.us | Free | Party names (borrower/lender), doc type, amount, date, BBL | Open data ToU | 1 | [T] |
| **NYC PLUTO / RPAD** | Owner, assessed value, units | NYC | Bulk | NYC Planning | Free | Owner name | Open | 1 | [T] |
| **Cook County Assessor / Clerk open data** | Values, exemptions (homeowner exemption) | Cook Co. IL | Socrata | datacatalog.cookcountyil.gov | Free | PIN, exemptions; owner names limited | Open | 2 | [T] |
| **Other county assessors / recorders** | Owner, mortgage recordings | 3,000+ counties | Web search portals, some bulk; many charge | Varies | Free–paid | Varies | Many ToS ban scraping | 3–5 | [T] |
| **HMDA (CFPB/FFIEC)** | **Aggregate only**: HELOC origination volume by tract/lender for market sizing. No names | National | Bulk/API | ffiec.cfpb.gov | Free | Tract, lender, amount, rate | Public | 1 | [T] |

**HELOC matching pipeline:**
1. Take officer/owner names from the SOS registry (FL Sunbiz officers, CT principals, NY CEO).
2. Match them to tax-roll owners in the same county with a homestead/owner-occupied flag. Fuzzy name match plus mailing address equal to the officer's address = strong match.
3. Estimate equity = market value − amortized recorded mortgage (ACRIS or the county recorder). Without recorder data, use purchase year + price as a proxy (bought before 2015 → likely high equity).
4. **Exclude** names that are ambiguous. Never infer protected-class attributes.

California note [T]: many CA assessors restrict bulk owner-name release, and CA law shields some officials' addresses. Expect poor free coverage in CA.

---

## 7. Liens, judgments, courts and distress

| Source | Signal / product | Coverage | Access | URL | Cost | Fields | Terms / limits | Diff | Conf |
|---|---|---|---|---|---|---|---|---|---|
| **Federal tax liens (NFTL) in SOS UCC systems** | Tax distress; refi with caution | Most states (filed with SOS for corps/LLCs) | Same as UCC connectors | see §3.2 | Same | Debtor, IRS, amount (sometimes) | Same | same | [V] NY/NC index NFTLs |
| **FL Sunbiz SFTP federal tax lien file** | Same, FL | FL | SFTP daily | sftp.floridados.gov | Free | Debtor, address, lien no. | Public | 1 | [V3] |
| **State "top delinquent taxpayer" lists** (CA FTB/CDTFA top 500, GA, NJ, etc.) | Tax distress | Varies | Web/PDF | state tax agency sites | Free | Business name, amount | Public | 2 | [T] |
| **CourtListener / RECAP (Free Law Project)** | Bankruptcy filings (Ch. 11 Subchapter V lists MCA creditors), federal suits by MCA funders | Federal courts (RECAP = crowd-sourced PACER) | REST API v4 (token), alerts, RSS, bulk | https://www.courtlistener.com/help/api/ | Free | Party names, case no., court, dates, docket entries | Token; ~5,000 req/hr authenticated [T]; respect ToS | 2 | [T] |
| **PACER / PACER Case Locator** | Full federal dockets | All federal | Web (paid per page) | pacer.uscourts.gov | $0.10/page, $3 cap/doc; **waived if ≤$30/quarter** | Full | Account needed | 4 | [T] |
| **Bankruptcy court CM/ECF RSS feeds** | New bankruptcy petitions | Many districts | RSS | each court's ECF | Free | Case name, no., chapter | Public | 2 | [T] |
| **NY State courts: NYSCEF (e-filing) + WebCivil Supreme** | **MCA funder collection suits** (breach of merchant agreement) → refi/consolidation or distress | NY Supreme Court (popular venues for MCA suits: Nassau, Kings, Queens, Westchester, Ontario, Erie, Suffolk, Richmond [T]) | Web search as guest (captcha) | iapps.courts.state.ny.us/nyscef | Free | Index no., caption (plaintiff funder v. merchant + guarantor), filings | **Captcha; automation discouraged.** Use low volume, or a paid docket vendor | 4 | [T] |
| **NY confessions of judgment (COJ) at county clerks** | Distress | NY counties | Clerk records | — | Free–fee | Judgment debtor | — | 4 | [T] Note: CPLR 3218 amended Aug 2019 bars COJ filing against non-NY residents; 2025 NYAG Yellowstone settlement (>$1B) |
| **County judgment & lien recordings (mechanics liens, state tax warrants, judgments)** | Distress; construction-vertical signal (mechanics liens = contractor cash-flow stress or unpaid subs) | County recorders | Web search; some bulk | varies | Free–fee | Parties, amount | Varies | 3–5 | [T] |
| **State court portals with free search** (e.g. FL county clerks, TX re:SearchTX, CA county superior courts) | MCA suits outside NY (FL is a growing venue) | Varies | Web | varies | Free–fee | Parties | Mostly captcha / no-bot | 4 | [T] |

**Compliance note:** using litigation or distress data to pitch refinancing is legal (public records), but it is reputationally sensitive. Debt-settlement-style claims can trigger the FTC Act, state UDAP and commercial-financing disclosure rules. Templates for "distress" segments need extra principal review.

---

## 8. Industry and vertical sources

| Source | Vertical / product | Coverage | Access | URL | Cost | Key fields | Terms / limits | Diff | Conf |
|---|---|---|---|---|---|---|---|---|---|
| **FMCSA Company Census File** (MCS-150) | Trucking: **factoring**, MCA, equipment, fuel | All USDOT-registered carriers (~2M+) | Socrata bulk/API on data.transportation.gov | https://data.transportation.gov (search "Company Census File") | Free | USDOT no., legal/DBA name, physical/mailing address, **phone, email**, power units, drivers, carrier operation, cargo, MCS-150 date, add date | Open data; Socrata app token recommended | 1 | [T] |
| **FMCSA Licensing & Insurance (L&I) files**: authority grants/revocations, insurance filings/cancellations | **New MC authority = factoring lead (day 0–90)**; insurance cancellation = distress | All for-hire carriers | Socrata bulk (AuthHist, Insur, ActPendInsur, Revocation) + FMCSA Register (daily) | data.transportation.gov; li-public.fmcsa.dot.gov | Free | Docket no., dates, insurer | Open | 1–2 | [T] |
| **FMCSA QCMobile API** | Lookup by DOT/MC/name | All | REST (free webKey) | mobile.fmcsa.dot.gov/QCDevsite | Free | Carrier snapshot, authority, BASICs | Key required; fair use | 2 | [T] |
| **NPPES NPI Registry** | Dental/medical/vet-adjacent practices: SBA (practice acquisition), equipment, MCA | All HIPAA providers; Type-2 = organizations | Monthly full + weekly deltas; API | https://download.cms.gov/nppes/NPI_Files.html ; npiregistry.cms.hhs.gov/api | Free | Org name, practice address/phone, taxonomy, **Authorized Official name/title/phone**, enumeration date (age) | Public; API 200 results/call [T] | 1 | [T] |
| **CA CSLB license data** | Contractors: MCA, equipment, SBA | CA (~285k licenses) | Public data downloads/lists by classification [T] | cslb.ca.gov | Free | License no., business name, address, phone, classifications, issue date, bond, **workers' comp carrier**, personnel names | Public | 2 | [T] |
| **FL DBPR licensee data downloads** | Contractors, restaurants (Hotels & Restaurants division), real estate, cosmetology | FL | Bulk CSV per profession | myfloridalicense.com (public records / data download) | Free | Licensee name, DBA, address, license type, status, dates | Public | 1–2 | [T] |
| **TX TDLR license data** (data.texas.gov) | HVAC, electricians, barbers/cosmetology, tow, etc. | TX | Socrata | data.texas.gov | Free | Name, business, address, license type, expiry | Open | 1 | [T] |
| **Other contractor boards** (AZ ROC, NV State Contractors Board, NC Licensing Board for General Contractors, etc.) | Contractors | Per state | Lists/downloads | varies | Free–small fee | Name, license, address | Varies | 2–3 | [T] |
| **Liquor licenses**: NY SLA (data.ny.gov), CA ABC (daily license reports/status changes), TX TABC (data.texas.gov), FL DBPR ABT, PA PLCB | Restaurants and bars (top MCA vertical); new licenses = openings (equipment/SBA); transfers = change of ownership (SBA acquisition) | Per state | Socrata / daily CSV | data.ny.gov; abc.ca.gov | Free | Licensee, premises address, license type, dates | Open | 1–2 | [T] |
| **Restaurant health inspections**: NYC DOHMH, Chicago, LA County, SF, Austin, Seattle, etc. | Restaurant universe + activity; closures = distress | Major cities | Socrata | city open-data portals | Free | DBA, address, phone (NYC), cuisine, inspection dates/grades | Open | 1 | [T] |
| **City business licenses**: Chicago, LA "Listing of Active Businesses" (start date), SF Registered Business Locations, Seattle, Austin, Denver, Philadelphia, etc. | Formation/age, NAICS, location; new openings | Major cities | Socrata/ArcGIS | city portals | Free | Business name, owner (some), address, start date, NAICS | Open | 1 | [T] |
| **Building permits** (NYC DOB NOW, Chicago, LA LADBS, SF, Austin, Seattle, Houston, etc.) | Contractor activity (job size = cash-flow need); owner capex | Major cities | Socrata/ArcGIS | city portals | Free | Contractor name/license, owner, valuation, address, dates | Open | 1–2 | [T] |
| **SAM.gov Entity Management API + public extracts** | Government contractors: **factoring / PO financing / ABL** | All registered federal vendors | REST API (key) + monthly/daily public extract | https://open.gsa.gov/api/entity-api/ | Free | UEI, legal name, DBA, physical address, NAICS, business types (8(a), WOSB, SDVOSB), registration dates, POC names [T: public tier limited] | Key; **~10 req/day without a role, ~1,000/day with role [T]**; use extracts for bulk | 2 | [T] |
| **USAspending.gov API** | Contract awards (receivables to factor), award size and period | All federal awards | REST API (no key) + bulk award downloads | https://api.usaspending.gov | Free | Recipient name, UEI, address, award amount, agency, period of performance, NAICS | No key; fair use | 1 | [T] |
| **State procurement award data** (e.g. TX CMBL, NY Open Book, CA eProcure) | Gov-contractor factoring | Per state | Web/bulk | varies | Free | Vendor, award | Varies | 2–3 | [T] |
| **Franchise Disclosure Documents** (MN CARDS, WI DFI franchise filings, CA DFPI) | **Franchisees** (top SBA 7(a) borrowers; franchise lists in Item 20 give franchisee names, addresses, phones) | Brands filing in MN/WI/CA | Free PDF search | MN CARDS (mn.gov/commerce); WI DFI | Free | Franchisee owner/entity, location, phone | Public; PDF parsing | 3 | [T] |
| **DOL OSHA inspections / WHD enforcement** (enforcedata.dol.gov) | Establishment universe with NAICS, employee size; violations = distress | National | Bulk/API | enforcedata.dol.gov | Free | Establishment name, address, NAICS, size | Public | 1 | [T] |
| **DOL OFLC H-1B/PERM disclosure data** | Hiring/growth signal (employer name, address, wage) | Sponsors only | Quarterly xlsx | dol.gov/agencies/eta/foreign-labor/performance | Free | Employer, address, NAICS, job, wage | Public | 1 | [T] |
| **State WARN notices** | Layoffs/closures: distress (special situations) | Per state | Web/CSV | state labor departments | Free | Employer, location, count, date | Public | 2 | [T] |
| **Census Business Formation Statistics, CBP/ZBP, Nonemployer, SUSB** | **Targeting only** (no names): where each NAICS concentrates; payroll-to-revenue ratios for revenue estimates | National by county/ZIP/NAICS | Census API (free key) | api.census.gov | Free | Counts, payroll, employment | ~500 calls/day without key [T] | 1 | [T] |

---

## 9. Web presence and D&B-free alternatives (feeds the crawler)

| Source | Use | Access | Cost | Terms | Diff | Conf |
|---|---|---|---|---|---|---|
| **Overture Maps Foundation, Places theme** | Business name → **website, phone**, category, address (tens of millions of POIs) | GeoParquet on S3/Azure, monthly releases | Free | CDLA-Permissive-2.0 / ODbL by source [T] | 2 | [T] |
| **OpenStreetMap** (Geofabrik extracts) | Website/phone tags for POIs | Bulk PBF | Free | ODbL (attribution, share-alike on derived DBs) | 2 | [T] |
| **Common Crawl** | Find a company's domain/pages without crawling the whole web | S3 index | Free | CC terms | 3 | [T] |
| **Company website itself** (crawler) | Emails, officers, phones | HTTP | Free | robots.txt + ToS | 3 | — |
| **Google Places API** | Existence, rating count (activity), website, phone | REST | **Paid** (per-SKU monthly free caps since 2025 [T]) | ToS bans storing most fields beyond place_id caching | 2 | [T] |
| **Yelp Fusion API** | Restaurant/retail activity | REST | **Paid since 2024** (trial only) [T] | Strict display/storage limits | 2 | [T] |
| **BBB** | Complaint history, years in business | No API | — | ToS prohibit scraping | 5 | [T] |
| **GLEIF LEI** | Larger entities, parent links | API | Free (CC0) | Open | 1 | [T] |

---

## 10. Targeting and market-sizing sources (no names)

- **Census CBP/ZBP + SUSB:** concentration of target NAICS by county/ZIP. Use it to weight which states' UCC portals to sweep first and which cities' open data to ingest.
- **Census BFS:** new business applications by state and week. Shows where startup volume is rising (equipment/SBA startup).
- **HMDA:** HELOC market by tract (use to prioritize HELOC counties).
- **SBA FOIA aggregates:** 7(a)/504 approvals by NAICS × state for the last 3 fiscal years. This is the objective "SBA demand" ranking.
- **Fed Small Business Credit Survey** (Federal Reserve, annual) [T]: share of firms applying for MCA/online lenders by industry and size. Use it to justify vertical weights.

---

## 11. Industries with the highest MCA and SBA demand, and how to target them

[T unless noted. Compute the SBA ranking from the FOIA file in Phase 1 to replace this lore with data.]

| Industry (NAICS) | MCA demand | SBA demand | Free public-data hooks |
|---|---|---|---|
| Restaurants & bars (7225, 7224) | Very high (card-heavy, daily receipts) | High (franchise 7(a)) | Health inspections, liquor licenses, RRF awardees, city business licenses, PPP NAICS 722511/722513 |
| Trucking (484) | High (MCA) + very high (factoring) | Medium (equipment, 7(a)) | FMCSA census, new authorities, insurance filings |
| Construction & specialty trades (236–238) | Very high (lumpy receivables) | Medium | CSLB/DBPR/TDLR licenses, building permits, mechanics liens |
| Auto repair & dealers (8111, 4411) | High | Medium | CA BAR licenses [T], city licenses, PPP NAICS |
| Retail & convenience/gas (445, 447/457) | High | High (504 real estate) | Liquor/tobacco licenses, PPP |
| Medical/dental/vet practices (6211–6213, 541940) | Medium–high | **Very high** (practice acquisitions) | NPPES NPI, state licensing boards |
| Beauty/salons/spas (8121) | High | Low–medium | Cosmetology licenses (FL DBPR, TX TDLR) |
| Hotels/motels (7211) | Medium | **Very high** (504/7(a) real estate) | State hotel-tax permits [T], PPP NAICS 721110, SBA FOIA |
| Childcare (6244) | Medium | High | State childcare licensing lists (most publish) |
| E-commerce/wholesale (454, 42x) | Medium–high (revenue-based) | Medium | PPP NAICS; Overture categories |
| Government contractors (any) | Low (MCA) / **high (factoring, PO)** | Medium | SAM.gov, USAspending |
| Manufacturing (31–33) | Medium | High (504 equipment) | OSHA establishment data, PPP |

**Targeting recipe:**
1. Start from the PPP/SBA FOIA universe and filter by NAICS, "2+ years" and jobs ≥ 3.
2. Join UCC position signals (MCA desk) or the SBA loan history (SBA desk).
3. Add vertical data (FMCSA, NPI, licenses) for freshness and contacts.
4. Use Overture or the website crawl for email.
5. Exclude cannabis (federally ineligible for SBA; banking issues), adult, gambling and other SBA-ineligible businesses for the SBA desk.

---

## 12. Paid alternatives (for later connectors)

| Category | Option | Indicative price | Notes |
|---|---|---|---|
| UCC bulk (state) | TX daily | $65/day data (~$1,400/mo); master $1,150–1,350 | JSON, cancel anytime [V] |
| | WA weekly | $150/wk; full $500 | [V] |
| | WI weekly | $250/wk; full $500 | [V] |
| | IL weekly | $200/wk; master $2,500 | [V] |
| | MA weekly | $100/wk ($4,800/yr) | [V] |
| | CA master | ~$100 data (vendor-reported) | [V3]: **recommend as first paid exception** |
| | ME monthly | $600/mo (corp + UCC) | [V] |
| | MI | $500/mo (statutory, CPI-adjusted) | [V] |
| | MT | $1,000/mo daily | [V] |
| | KY | $1,500/mo + $75 | [V] |
| | ID | $125 per bi-weekly download | [V] |
| | AL | $1,500 full extract | [V] |
| | WV | $12,360 full; $258/wk | [V] |
| | SC | ~$12,000/yr | [V3] |
| | GA (GSCCCA) | $14.95/mo search; bulk $200/day or $750/wk | [V3] |
| UCC aggregators | Lien Solutions, CSC, Cobalt Intelligence API, Quintel, UCC Plus, MailingListsXPRESS/D&B UCC lists, Apify actors (~$3.5/1k) | Varies | [V3] |
| Business data | OpenCorporates (commercial), D&B, Data Axle, ZoomInfo/Apollo (out of scope v1) | $$–$$$$ | |
| Property | Regrid, ATTOM, PropStream, CoreLogic, county recorder subscriptions | $–$$$ | Needed for national HELOC coverage |
| Courts | PACER fees, UniCourt, Trellis, Docket Alarm, CourtListener bulk (free) | $–$$ | State-court MCA suits at scale need Trellis/UniCourt |
| Local presence | Google Places, Yelp Fusion | Per call | ToS limits on storage |

---

## 13. Source-specific pitfalls and terms

1. **No-automation clauses.** NC states that automated or scripted searches are not permitted [V]. Expect the same in Delaware, NYSCEF (captcha) and the BBB. Build a per-source `allow_automation` flag. Where a state forbids scripts but sells bulk, buy bulk or skip the state.
2. **Bulk license agreements restrict use and resale.** WV requires a resale contract [V]; MN requires a UCC Database License Agreement [V]; IA has a Master File Agreement with disclaimers [V]. Store `license_terms` per source and keep the data internal (no resale).
3. **The DE/WY/NV formation gap.** UCCs for entities formed there are filed there. Delaware has no public search [V]. Flag these entities rather than marking them "no liens."
4. **Masked secured parties.** "CSC / CT Corporation / First Corporate Solutions, as Representative" filings hide the funder [V]. Classify them from collateral text; do not drop them.
5. **Strict name matching.** FL has zero tolerance for debtor-name errors [V3]; HI search is literal [V3]. Search multiple name variants and normalize carefully.
6. **Lapsed vs active.** Search indexes keep lapsed or terminated records for 1 year [V]. Always use the status and lapse dates, or you will pitch merchants who already paid off.
7. **Platform migrations break scrapers:** AR (2026), MS (late 2026), NE (Dec 2025), NV (ORION?) [V]. Put contract tests in the connector framework and alert when a parser breaks.
8. **Conflicting prices.** TX master is $1,150 vs $1,350; CA search is "free" vs $5; MN is unclear [V]. Confirm by email before buying.
9. **Fair lending.** PPP includes race/ethnicity/gender/veteran fields. **Never use them for targeting or scoring** (ECOA/Reg B, and HMDA for HELOC). Drop them at ingest.
10. **HELOC is consumer mortgage brokering.** Licensing gate (NMLS). Get legal sign-off before any HELOC outreach.
11. **State commercial-financing disclosure and broker laws** (CA, NY, UT, VA, GA, FL, CT, KS, MO, TX, LA…). Some require **broker registration** (e.g. UT, VA, TX [T]) and govern advertising content. They can affect templates that mention rates or costs. Separately, the registries double as the MCA funder dictionary source.
12. **Distress segments** (lawsuits, tax liens, stacking) are reputationally sensitive. Template claims like "consolidate your MCAs and cut payments by X%" can be deceptive without basis. Route them through principal approval with substantiation.
13. **Socrata/open-data APIs** throttle unauthenticated requests. Register an app token per portal (data.ct.gov, data.oregon.gov, data.colorado.gov, data.ny.gov, data.transportation.gov, data.texas.gov, NYC). [T]
14. **SAM.gov API keys** have very low daily limits for non-federal users without a role [T]. Use the public extract files for bulk.

---

## 14. Implications for connector design and roadmap

**Phase A: "Universe + first UCC signal" (all difficulty 1).**
- PPP FOIA + SBA 7(a)/504 FOIA (universe, age, size, SBA history).
- CT UCC dataset (end-to-end MCA classifier + stacking logic on real data).
- OR monthly UCC list.
- CO UCC open data.
- FL Sunbiz SFTP (officers, tax liens).
- NY data.ny.gov corporations.
- This gives the entity-resolution core (normalize names, match SOS ↔ SBA ↔ UCC) that every other connector depends on.

**Phase B: "MCA funder dictionary + secured-party sweeps" (difficulty 2–3).**
- Build `mca_funder` from the state registries and frequency mining.
- Then scheduled, throttled secured-party sweeps on NY, FL, CA, CO, OR, NM, PA, one query per funder name per week, stored as provenance-stamped snapshots so new debtors can be diffed.
- Rate-limit to human-like volumes, honor ToS, and keep a per-source kill switch.

**Phase C: verticals.** FMCSA (factoring/trucking), NPPES (dental/medical), city open data (restaurants, licenses, permits, inspections), contractor boards, USAspending/SAM.

**Phase D: distress + HELOC.** CourtListener (bankruptcy, federal MCA suits), NYSCEF (low volume), FL NAL/ACRIS/statewide parcels for HELOC. HELOC is gated by the licensing decision.

**Phase E (budget permitting):** CA $100 master unload first, then WA $150/wk, MA $100/wk, IL $200/wk, WI $250/wk, TX $65/day.

**Data model essentials:**
- `entity` (SOS ID, state of formation, formation date, status).
- `person` (officer, title, source).
- `ucc_filing` (state, file no., type, date, lapse, status, debtor raw/normalized, secured party raw/normalized, `funder_root`, collateral text, `is_mca` score, `masked_sp` flag).
- `ucc_event` (UCC-3 type/date).
- `sba_loan`, `ppp_loan`, `property`, `court_case`, `license`.
- `provenance` on every row: source, URL/file, fetched_at, hash.

**Research flags for later phases:**
- Phase B needs per-state ToS review and HTML structure analysis for NY/FL/CA/PA/NM/CO/OR.
- Phase D needs legal review (HELOC licensing; distress messaging).
- The SBA/PPP data dictionaries must be opened to confirm field names (blocked this session).

---

## 15. Verification backlog (open questions)

1. Open `data.ct.gov/api/views/xfev-8smz/columns.json`: confirm the secured-party, collateral and lapse/termination fields, and the refresh cadence.
2. Identify the data.colorado.gov UCC dataset IDs and update frequency (daily per a vendor, weekly per the SOS form).
3. Open `data.oregon.gov/d/snfi-f79b`: does it include secured-party names and collateral?
4. NY DOS UCC: terms of use for automated secured-party searches; result paging limits.
5. Florida: ask Image API, LLC about bulk/subscription data; check floridaucc.com terms on automated search.
6. California: actual BE & UCC Master Unload price and weekly update terms inside bizfile; confirm secured-party search fee ($0 vs $5).
7. Virginia: is UCC bulk data free (one survey says so) or not offered?
8. SBA 7(a)/504 and PPP data dictionaries: confirm the field names listed in section 4 (tagged [T]).
9. Was COVID EIDL loan-level data ever released on data.sba.gov?
10. Build the MCA funder registry list: VA SCC BFI, UT DFI, CT DOB, TX OCCC (URLs and download formats not verified this session).
11. Confirm FMCSA Socrata dataset IDs, NPPES file layout, Overture Places license per source, and the SAM.gov API tier limits.
12. States still marked "believed"/[T] in the UCC table: AK, NH, WY, DC, HI, IA, IN, IL (search fee), OH, RI, SD, TN, MI (search fee), WV (search fee).
13. Legal: HELOC broker licensing (NMLS) in target states; commercial-financing broker registration (UT, VA, TX, CT…).

---

## 16. Sources (consulted via search excerpts this session)

**UCC: official**
- Texas SOS UCC Bulk Order: https://www.sos.texas.gov/ucc/bulk-order.shtml ; SOSDirect help: https://direct.sos.state.tx.us/help/help-ucc.asp?pg=bulk ; layouts: https://www.sos.texas.gov/ucc/bulk-order-file-layouts.shtml
- California SOS UCC PRA/bulk: https://www.sos.ca.gov/administration/public-records-act-requests/uniform-commercial-code-ucc-records ; UCC portal release: https://admin.cdn.sos.ca.gov/press-releases/2020/ap20-070.pdf ; FAQs: https://sos.ca.gov/business-programs/ucc/faqs
- Florida Division of Corporations UCC info: https://dos.fl.gov/sunbiz/other-services/ucc-information/
- New York DOS UCC search FAQs: https://appext20.dos.ny.gov/pls/ucc_public/web_search.FAQs ; name-search help: https://appext20.dos.ny.gov/pls/ucc_public/web_search_help.debtor_help
- Connecticut bulk data: https://portal.ct.gov/SOTS/Business-Services/Bulk-Data-and-Images ; https://business.ct.gov/knowledge-base/articles/sots/bulk-data-and-images ; dataset: https://catalog.data.gov/dataset/uniform-commercial-code-ucc-lien-filings
- Oregon UCC monthly list: https://catalog.data.gov/dataset/ucc-list-of-filings-entered-last-month ; SOS public records: https://sos.oregon.gov/business/Pages/corporation-division-public-records-online.aspx ; search: https://secure.sos.state.or.us/ucc/searchHome
- Colorado UCC master file form: https://coloradosos.gov/pubs/UCC/forms/RequestUCCMasterFile.pdf ; FAQ: https://coloradosos.gov/pubs/UCC/FAQs/searching.html ; advanced search: https://www.coloradosos.gov/ucc/pages/search/advanceSearch.xhtml
- Illinois 14 IAC 180.14: https://ilga.gov/commission/jcar/admincode/014/014001800000140R.html
- Delaware UCC: https://corp.delaware.gov/uccfees/ ; https://icis.corp.delaware.gov/ecorp/ucc.aspx
- Georgia GSCCCA: https://www.gsccca.org/learn/search-systems/ucc-index ; https://apps.gsccca.org/help/Account_Charges.asp
- Wisconsin DFI UCC data sales: https://dfi.wi.gov/Pages/BusinessServices/UCC/RequestUCCDataSales.aspx ; fees: https://dfi.wi.gov/Pages/BusinessServices/UCC/Fees.aspx
- Washington DOL UCC fees: https://dol.wa.gov/professional-licenses/uniform-commercial-code-ucc/ucc-online-filing-and-searches/ucc-online-filing-and-search-fees
- West Virginia §46-9-523: https://code.wvlegislature.gov/46-9-523/ ; bulk files: https://apps.wv.gov/SOS/BulkData/Forms/FileDescriptions.aspx
- Maine bulk data: https://www.maine.gov/sos/corporations-commissions/bulk-data
- Kentucky Bulk Data Service: https://sos.ky.gov/bus/Pages/Bulk-Data-Service.aspx ; subscriber agreement: https://kentucky.gov/SiteCollectionDocuments/Subscription%20Services/KYGOVSubscriberAgreement.pdf
- Indiana INBiz bulk: https://inbiz.in.gov/Inbiz/BulkDataServices/Index
- Tennessee: https://sos.tn.gov/node/886 ; https://TNBEAR.TN.gov/UCC/Ecommerce/DBDownload.aspx
- Arkansas: https://portal.arkansas.gov/service/ar-ucc-bulk-records-data-download ; https://sos.arkansas.gov/business-commercial-services-bcs/uniform-commercial-code-ucc
- Minnesota: https://sos.state.mn.us/business-liens/ucc-cns-tax-liens-help/how-to-purchase-ucc-data ; secured party search: https://sos.mn.gov/business-liens/ucc-cns-tax-liens-help/secured-party-search-requests/
- Massachusetts 950 CMR 140.11: https://www.law.cornell.edu/regulations/massachusetts/950-CMR-140-11 ; search: https://corp.sec.state.ma.us/CorpWeb/UCCSearch/UCCSearch.aspx
- Michigan MCL 440.9523 / SB 520 (2017): https://ombudsman.legislature.mi.gov/documents/mcl/pdf/MCL-440-9523.pdf ; FAQ: https://michigan.gov/sos/faqs/industry-services/uniform-commercial-code
- North Carolina: https://sosnc.gov/UCC ; data subscriptions: https://www.sosnc.gov/online_services/data_subscriptions
- Virginia SCC: https://scc.virginia.gov/clk/ufcopy.aspx ; purchase: https://appspre.scc.virginia.gov/clk/purch.aspx ; openva/crump: https://github.com/openva/crump
- Pennsylvania: https://file.dos.pa.gov/search ; 2026 UCC report: https://www.pa.gov/content/dam/copapwp-pagov/en/dos/resources/business/reports/2026%20dos%20uniform%20commercial%20code%20report.pdf
- Ohio ORC 1309.523: https://codes.ohio.gov/ohio-revised-code/section-1309.523
- Alabama AAC 820-4-3: https://admincode.legislature.state.al.us/api/chapter/820-4-3
- Arizona: https://azsos.gov/node/138
- Louisiana: https://www.sos.la.gov/BusinessServices/UniformCommercialCode/GetFormsAndFeeSchedule/Pages/default.aspx
- South Carolina: https://sos.sc.gov/online-filings/uniform-commercial-code/ucc-file-and-search-online ; bulk: https://scdgs.sc.gov/service/secretary-state-bulk-data-images-and-notary-registration
- Montana lien search subscription: https://help.sosmt.gov/en/articles/8828177-lien-search-subscription
- Idaho: https://sos.idaho.gov/uniform-commercial-code/ucc-frequently-asked-questions-subscriptions/
- Mississippi: https://sos.ms.gov/ucc-system-go-live-and-temporary-service-outage
- Missouri 15 CSR 30-90: https://www.sos.mo.gov/cmsimages/adrules/csr/current/15csr/15c30-90.pdf
- Maryland SDAT: https://dat.maryland.gov/pages/services.aspx ; https://egov.maryland.gov/SDAT/UCCFiling/FAQ.aspx
- Oklahoma County Clerk UCC: https://oklahomacounty.org/Services/Uniform-Commercial-Code-UCC
- Utah fees: https://commerce.utah.gov/wp-content/uploads/2023/04/currentfees.pdf
- Vermont: https://sos.vermont.gov/business-services/ucc-liens
- Nevada: https://nvsosuat.nv.gov/sos-information/public-records-requests
- Kansas: https://kssos.org/general-services/ucc-faq.html ; Register Vol. 45 Issue 07
- Nebraska: https://sos.nebraska.gov/node/33 ; https://sos.nebraska.gov/new-uccefs-system-frequently-asked-questions
- North Dakota: https://www.sos.nd.gov/business/lien-filings-ucc/data-and-report-subscriptions
- New Mexico UCC search: https://portal.sos.state.nm.us/BFS/online/UCCSearch
- Iowa: https://sos.iowa.gov/business/pdf/MasterFileAgmt.pdf
- Hawaii BOC UCC report: https://files.hawaii.gov/dlnr/reports-to-the-legislature/2026/BOC26-UCC-Report-FY25.pdf
- New Jersey: https://www.njportal.com/UCC/Help.aspx

**UCC: secondary / vendor (lower confidence)**
- Parsedata, "What public data costs": https://parsedata.io/research/what-public-data-costs
- Quintel, UCC filing search by state: https://quintel.ai/blog/ucc-filing-search-by-state
- Kyckr, California register update: https://kyckr.com/guides-and-reports/california-business-register-2025-update
- EntityCheck FL/NY/PA guides: https://entitycheck.com/ucc-search/florida
- Apify UCC actors: https://apify.com/fortuitous_pirate/ucc-lien-search-ny
- Private Pierce registry bulk explainer: https://privatepierce.com/business-formation/business-registry-bulk-data-availability-by-state-explainer/

**MCA mechanics**
- Plunkett Cooney, "On Anonymous UCC-1 Filings": https://www.plunkettcooney.com/publications-On-Anonymous-UCC-1-Filings-Article
- CSC UCC secured party representation: https://www.cscglobal.com/service/ucc-services/ucc-secured-party/
- SEC-filed MCA agreement (UCC "sold future receipts" language): https://www.sec.gov/Archives/edgar/data/1644488/000149315219006453/ex10-2.htm
- ABI MCA materials: https://s3.amazonaws.com/abi-org-d10/materials/businesswhatsnewmcas.pdf
- Cobalt Intelligence on UCC and stacking: https://blog.cobaltintelligence.com/post/how-ucc-data-reveals-loan-stacking-in-mca-portfolios
- Experian on stacking (2017): https://www.experian.com/blogs/business-information/2017/01/05/loan-stacking-stacks-the-odds-against-commercial-lenders/
- deBanked UCC Q&A: https://debanked.com/?p=436
- Funder lists (commercial): https://www.funderintel.com/fundingcompanieslist ; https://grantphillipslaw.com/mca-funders-review/
- MCA litigation trends (Yellowstone NYAG settlement): https://crediblelaw.com/merchant-cash-advance-litigation-trends-report/

**SBA**
- 7(a)/504 FOIA: https://data.sba.gov/dataset/7a-504-foia
- PPP FOIA: https://data.sba.gov/dataset/ppp-foia
- Lender activity reports: https://data.sba.gov/dataset/7a-504-activity-reports-fy2025-year-end
- 100 most active 7(a) lenders: https://www.sba.gov/article/2020/mar/02/100-most-active-sba-7a-lenders
- Coleman Report FY26 lender data: https://colemanreport.com/sba-hot-topic-tuesday-sba-7a-lender-data-for-6-mos-fy-26-for-all-lenders-top-100/

**Not verified this session (tagged [T]):** FMCSA/data.transportation.gov, NPPES, SAM.gov/USAspending APIs, CourtListener, PACER, NYSCEF, Overture Maps, OSM, state parcel and tax-roll portals, NYC ACRIS/PLUTO, city open-data portals, contractor and liquor boards, Census APIs, HMDA, state commercial-financing registries.
