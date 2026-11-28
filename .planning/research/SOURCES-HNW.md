# Lead Sources: High-Net-Worth / Accredited Investor Desk

**Project:** Deal Flow Prospecting Engine (`prospector/`), HNW desk (506(c) offerings, investor network, fund LP/co-invest)
**Researched:** 2026-11-28
**Scope:** U.S., free/public sources only. Paid alternatives are noted, never recommended for v1.
**Overall confidence:** HIGH for SEC/IRS sources and for the items checked live in the second pass (NPPES API, FINRA terms, 11 CFR 104.15, FTC early-termination notices, USAspending, NY/CT open data). MEDIUM for the other federal sources (CMS Open Payments/Medicare, FAA file layout, SBA, SAM, DOL 5500). LOW–MEDIUM for other state and county sources and for legal points outside SEC/FEC.

---

## 0. How this was verified (read first)

| Tag | Meaning |
|-----|---------|
| **V** | Checked live this session: endpoint called, file downloaded or official page read (sec.gov, efts.sec.gov, data.sec.gov, irs.gov). |
| **W** | Confirmed from a web search result against an official source this session. |
| **K** | From training knowledge (cutoff mid-2026). Believed current but **not re-checked live**. Re-verify the URL, terms and fields when the connector is built. |

**Research limits, stated honestly:** web search was used up after 3 queries (the budget is shared with the parallel researchers). In the first pass the sandbox only reached SEC and IRS hosts. **Second pass (network update):** `npiregistry.cms.hhs.gov`, `www.finra.org`, `www.ecfr.gov`, `www.ftc.gov`, `api.usaspending.gov`, `data.ny.gov` and `data.ct.gov` were checked live and the results are folded in below (tagged V). Still not checked: `registry.faa.gov`, which returns HTTP 403 to a declared research User-Agent (Akamai bot screen); I did not work around it. `www.efast.dol.gov` (Form 5500) also returns 403 (Akamai). `api.sam.gov` is not on the allowlist. `cms.gov`/`data.cms.gov`/`openpaymentsdata.cms.gov`, `fec.gov`, `sba.gov` and state legislature sites were not reachable. Those stay K, and section 8 lists what each phase must check first.

Live evidence collected (V):
- EDGAR full-text search (`efts.sec.gov/LATEST/search-index`) returns structured hits for Form 144 (2,904 filings 2026-11-01..26), Schedule 13D (452), Schedule 13G (3,780) and Form 4 (≥10,000, so the query result cap was hit). The 8-K `items` array is present (e.g. `["2.01","5.02",...]`). DEFM14A "golden parachute compensation" gave 46 hits (Aug–Nov 2026) and S-1 "selling stockholders" gave 316.
- Form 144 `primary_doc.xml` fields: seller name, relationship to issuer, **broker name and address**, units to sell, **aggregate market value**, approximate sale date, and gross proceeds from sales in the past 3 months.
- Schedule 13D/G XML (schema X0202) fields: `reportingPersonName`, `typeOfReportingPerson`, `aggregateAmountOwned`, `percentOfClass`, `citizenship`, addresses, `principalJob`.
- Form D data set 2026Q3: **50,014 related-person rows** (31,003 Executive Officer, 14,617 Director, 4,394 Promoter) across 15,952 offerings. Tables: FORMDSUBMISSION, ISSUERS, OFFERING, RECIPIENTS, RELATEDPERSONS, SIGNATURES. OFFERING includes `GROSSPROCEEDSUSED_DOLLARAMOUNT` (proceeds paid to executives, directors and promoters).
- Insider Transactions data set tables include REPORTINGOWNER (`RPTOWNERNAME`, `RPTOWNER_RELATIONSHIP`, `RPTOWNER_TITLE`, street, city, state, zip) and NONDERIV_TRANS (`TRANS_PRICEPERSHARE` etc.).
- XBRL frames works for the executive-compensation taxonomy: `ecd/PeoTotalCompAmt/USD/CY2024` covers 1,343 companies and `ecd/NonPeoNeoAvgTotalCompAmt/USD/CY2024` covers 2,050.
- IRS EO BMF state CSVs include `ICO` ("in care of" name), `FOUNDATION` code and `ASSET_AMT`. **Connecticut alone has 1,945 private foundations, 808 of them with ≥$1M in assets, and 623 of those 808 list a named in-care-of person** (e.g. "% MICHAEL POHLY, GREENWICH"). The IRS 990 XML download page was updated 19-Nov-2026 and offers monthly `2026_TEOS_XML_*.zip` files plus `index_2026.csv`.
- SEC C&DIs 256.29–256.36 and the Citizen VC no-action letter (2015) were read directly (see §2).
- **NPPES API (V, second pass):** `https://npiregistry.cms.hhs.gov/api/?version=2.1&enumeration_type=NPI-2&taxonomy_description=Dentist&state=CT&city=Greenwich&limit=200&skip=N` returns JSON with `basic.authorized_official_first_name/last_name/title_or_position/telephone_number/credential`, `basic.organization_name`, LOCATION and MAILING addresses with phones, `taxonomies[]` (code, desc, primary) and `endpoints[]`. No email field. **`limit` max 200; `skip` silently caps at 1000** (skip=1000, 1200, 2000 and 5000 return identical pages), so **one query yields at most 1,200 records**. Partition by state + city/postal code + taxonomy, or use the monthly bulk file for full coverage.
- **FINRA Terms of Use (V):** users may not "develop or create a database of data using the FINRA Website", nor "use any process to monitor or copy the FINRA Website in bulk, or use any data mining, scraping or harvesting tools (including robots)" (https://www.finra.org/terms-of-use). This confirms X8.
- **11 CFR 104.15 (V, eCFR):** "Any information copied, or otherwise obtained, from any report or statement … filed under the Act, shall not be sold or used by any person for the purpose of soliciting contributions or for any commercial purpose…"; (b) soliciting includes "political or charitable contributions". This confirms X1.
- **FTC early-termination notices (V):** live and current. 28,258 notices, newest dated Nov 24, 2026. Each lists Acquiring Party, Acquired Party and Acquired Entities (https://www.ftc.gov/legal-library/browse/early-termination-notices, detail pages `/legal-library/browse/early-termination-notices/{transaction_no}`).
- **USAspending (V):** `POST https://api.usaspending.gov/api/v2/search/spending_by_award/` with filters `award_type_codes`, `time_period`, `recipient_type_names:["small_business"]`, `award_amounts:[{"lower_bound":10000000}]` returns recipient name, UEI, amount and place of performance, with no key.
- **NY open data (V):** `NYS Attorney Registrations` (`eqw2-r5nb`, updated daily: name, company_name, street, city, state, zip, phone_number, year_admitted, law_school, status). `Active Corporations: Beginning 1800` (`n9v6-gdp6`, updated daily: **chairman_name + chairman_address**, dos_process_name/address, registered agent, location). `Active Real Estate Brokers` (`9twf-9yig`). Also `New York State Registered Tax Return Preparers` (`b7jj-bh4g`).
- **CT open data (V, all "Public Domain"):** `Connecticut Business Registry - Principals` (`ka36-64k6`, updated daily: principal names, designation/title, **business and residence addresses**). `State Licenses and Credentials` (`ngch-56tr`: name, credential, status, business name, address, city, zip; includes 57,852 "Physician/Surgeon" records, all statuses). `Real Estate Sales 2001-2024` (`5mzw-sjtu`: address, sale amount, assessed value; **no party names**).

---

## 1. Ranking: Top 15 sources to build first

Ranking weighs four things: **(a)** strength of the wealth/accreditation signal, **(b)** reachability by email (the engine is email-only, so the person must tie to a business or practice domain the crawler can work from), **(c)** automation cost, **(d)** legal cleanliness.

| Rank | Source | Why it ranks here | Auto (1–5) | Phase |
|------|--------|-------------------|-----------|-------|
| 1 | **SEC Form 144** (proposed insider sales) | Names a person about to receive cash, with the dollar value (`aggregateMarketValue`) and sale date. Timely and very strong. Company domain gives an email path. | 1 | P-EDGAR |
| 2 | **SEC Forms 3/4/5** (insider transactions) | Officers, directors and 10% owners with transaction values. Feed in real time, backfill from the quarterly data sets. | 2 | P-EDGAR |
| 3 | **SEC Form D related persons** | 50k execs, directors and promoters of private issuers per quarter. Existing connector already parses them. Promoters/GPs double as channel partners. | 1 | P-EDGAR |
| 4 | **SEC Schedule 13D/13G** (individual filers) | `typeOfReportingPerson = IN` holding ≥5% of a public company. Structured XML. | 2 | P-EDGAR |
| 5 | **EDGAR liquidity bundle**: 8-K Item 2.01, DEFM14A golden-parachute tables, S-1/424B4 selling and principal stockholders (lockup calendar), 10-K/10-Q Item 408 10b5-1 plan adoptions | Named people with a known dated cash event. One connector on the same full-text search plumbing. | 3–4 | P-EDGAR |
| 6 | **IRS EO BMF private foundations + 990-PF trustees (TEOS XML)** | Foundation founders/trustees with stated assets. Free monthly bulk data. | 2 (BMF) / 3 (XML) | P-Registries |
| 7 | **FAA Aircraft Registry** (`ReleasableAircraft.zip`) | Owners of turbine/jet aircraft. Daily bulk file. Very strong signal. Weak on email: often an LLC, so resolve through SOS records and websites. **The ZIP blocks scripted requests (403, V): plan a manual-import step.** | 2 | P-Registries |
| 8 | **NPPES NPI**: high-earning specialties + Type-2 "authorized officials" (practice owners) | National, free API plus monthly full file. Practice address and phone, and a practice website is usually findable. | 1–2 | P-Registries |
| 9 | **CMS Open Payments**: Ownership & Investment Interest + large general payments (consulting, royalties) | Physician investors (accredited by behavior) and high-paid KOLs. | 2 | P-Registries |
| 10 | **CMS Medicare Physician & Other Practitioners (by provider)** | Income proxy (Medicare payments per NPI). Enriches #8 and #9 scoring. | 2 | P-Registries |
| 11 | **CMS facility "All Owners" + Change-of-Ownership (CHOW) data** (SNF, hospital, HHA, hospice) | Named individual owners with ownership %. CHOW events mark sales (liquidity). | 2 | P-Registries |
| 12 | **SEC Form ADV (RIA/ERA monthly) + 13F data sets** | Family offices, VC/PE principals, and RIAs as channel partners (placing clients into the firm's LP/co-invest deals). | 2 | P-EDGAR |
| 13 | **Business-owner composite**: SOS principals bulk data (**CT and NY Socrata first, V**; then Florida Sunbiz) × PPP large loans × USAspending large contractors (V) | Owners of companies with revenue proxies. **Shared with the alt-finance and IB desks**: build once. | 3 | P-Business (shared) |
| 14 | **County assessor high-value owner-occupied homes (10–15 wealthy counties) + NYC ACRIS luxury deeds** | Very strong wealth signal, but home addresses and almost no emails. Best as a scoring booster joined to people already found, not a standalone email source. | 3–4 | P-RealEstate |
| 15 | **Franchise FDD Item 20 lists** (CA DFPI, WI DFI, MN CARDS) | Multi-unit franchisees (owners of 5+ QSR or fitness units) are reliably HNW. Lists name the franchisee entity and contact. | 4 | P-Business |

**Next wave (16–26):** DOL Form 5500 small cash-balance plans (D11), FTC early-termination notices (L4, V), FAA Airmen (ATP pilots), USCG documented recreational vessels, Federal Register Change-in-Bank-Control notices, FR Y-6 bank holding company shareholders and directors, NY attorney registrations, award lists (EY Entrepreneur Of The Year, Inc. 5000), UCC filings against individuals by private banks (reuses the alt-finance UCC connector), state license open data (TX, CO, CT, FL), ProPublica Nonprofit Explorer (enrichment), conference speaker lists.

---

## 2. Compliance frame for the HNW desk

### 2.1 Securities-law posture (V: SEC C&DIs and Citizen VC letter read directly)

| Campaign tied to | Cold email may mention a specific offering? | Rule |
|------------------|---------------------------------------------|------|
| **506(c) offering** | Yes. General solicitation is permitted. Every purchaser must be accredited and verified ("reasonable steps", handled outside the engine). | Rule 506(c). C&DI 256.23: an unrestricted public website offer is a general solicitation, but 506(c) allows it. |
| **506(b) offering** | **No.** The engine must never mention a 506(b) deal to anyone without a *pre-existing, substantive* relationship. | C&DI 256.29: "pre-existing" means formed before the offering began, or through a registered BD/IA **before the BD began participating in the offering**. |
| **Investor network** (relationship builder for 506(b)) | Only generic firm and network content, with **no offering terms**. CTA: complete a suitability questionnaire. | C&DI 256.31: "substantive" means the firm "has sufficient information to evaluate, and does, in fact, evaluate" financial circumstances and sophistication. "Self-certification alone (by checking a box)… is not sufficient." Citizen VC (Aug 6, 2015): no fixed duration, no single questionnaire suffices. Quality of the relationship is the key factor. |
| **Fund LP (3(c)(1)/3(c)(7))** | 506(b) rules plus a limited waiting-period accommodation for semi-continuous fund offerings | C&DI 256.30 (Lamp Technologies, 1997). |

**506(c) verification shortcut (V):** C&DI 256.36 (Mar 12, 2025), citing the Latham & Watkins no-action letter of the same date, says a **high minimum investment** plus confirmation that the investment is not third-party financed may be enough "reasonable steps". The engine's job ends at the warm lead; verification stays with the principal's process.

**Engine requirements that follow:**
1. Every HNW campaign is tagged `offering_type ∈ {506c, network, 506b-existing-relationship}`. The send path refuses to attach 506(b) offering templates to prospects without a recorded relationship date that precedes the offering's (or the BD's participation) start date.
2. The relationship record (questionnaire answers, principal's evaluation, timestamp) must be stored and auditable. This is the evidence that defeats a general-solicitation finding.
3. Templates are principal-approved FINRA Rule 2210 retail communications. Private-placement communications have their own filing rules; the other compliance research covers those details (K).

### 2.2 Privacy and data-broker laws (K, MEDIUM; re-check during the compliance phase)

| Law | Applies to this engine? | Action |
|-----|------------------------|--------|
| **Data-broker registries**: California Delete Act (SB 362; CPPA registration; DROP deletion platform, open to consumers since Jan 1, 2026, brokers processing from Aug 1, 2026), Vermont (9 V.S.A. §2430), Texas (Bus. & Com. Code ch. 509), Oregon (ORS 646A.593) | **Probably not**, as long as the firm **never sells or licenses** prospect data. These statutes define a data broker as a business that collects *and sells/licenses* personal information of consumers it has no direct relationship with. | Hard rule: never sell, rent or swap prospect lists (including to issuers, sponsors or channel partners for consideration). Share warm leads only with service providers (HubSpot) under service-provider terms. Revisit if the business model changes. |
| **CCPA/CPRA** | Only if the firm crosses a threshold (~$26.6M revenue adjusted, or buys/sells/shares PI of 100k+ consumers, or earns 50%+ of revenue from selling PI). The GLBA exemption is *data-level* and **does not cover prospects** (they are not customers). Info "lawfully made available from government records" is excluded from PI (Cal. Civ. Code §1798.140(v)(2)), **but combined profiles and inferences may not be**. | Assume CCPA could apply as volume grows. Keep a deletion/opt-out path (the suppression list doubles as this), keep provenance, set a retention limit for non-responders (e.g. purge after 18 months), and post a privacy notice on each sending domain. |
| **Other state comprehensive privacy laws** (VA, CO, CT, TX, etc.) | Many give an **entity-level exemption to GLBA financial institutions** (a broker-dealer is one). Oregon, Minnesota and California use data-level exemptions instead. Most also exempt publicly available info. | Treat as low risk, but honor opt-out and deletion requests universally. |
| **Address-confidentiality programs** (judges, law enforcement, DV victims; e.g. CA Gov. Code §7928.205) | Applies when home addresses come from property records | Never email or mail based on redacted or confidential records. Drop any record flagged confidential. |
| **State "commercial purpose" public-records rules**: Washington RCW 42.56.070(8) (agencies may not give lists of individuals for commercial purposes); Arizona A.R.S. §39-121.03 (commercial-purpose declaration and fee); Kentucky KRS 61.874 (commercial fee) | Affects bulk lists from **state and local agencies** (licensing boards, some assessors) in those states | **Do not request WA agency lists of individuals** for solicitation. In AZ and KY, file the commercial-purpose declaration or skip. Record the legal basis per source in the connector manifest. |

### 2.3 Email-specific rules

- **CAN-SPAM 15 U.S.C. §7704(b)(1) "aggravated violations"** (K HIGH): (i) harvesting addresses from a site whose notice says it doesn't share addresses, and (ii) "dictionary attacks", i.e. generating addresses by automatically combining names, letters or numbers into numerous permutations. These multiply penalties when a message also breaks §7704(a). **Engine rule:** pattern inference may produce at most 1–2 candidates per person, each needing evidence (a published colleague address on the same domain proving the pattern, plus an MX record and a non-catch-all verification). Never brute-force permutations, and store the evidence (see §7).
- No purchased lists. Suppression is enforced before every send (already a hard floor in PROJECT.md).

---

## 3. DO-NOT-USE list (with legal reasons)

| # | Source | Legal / contractual reason | Confidence |
|---|--------|----------------------------|-----------|
| X1 | **FEC individual contributions** (bulk `indiv*.zip`, OpenFEC API, employer/occupation fields) | **52 U.S.C. §30111(a)(4)** bars selling or using contributor information from FEC reports "for the purpose of soliciting contributions or for commercial purposes". **11 CFR 104.15** extends this to charitable solicitations and defines soliciting broadly. FEC enforcement and courts reject commercial lists (*FEC v. Legi-Tech*; *FEC v. Political Contributions Data*; AO 1985-16: putting contributors on a commercial list is not permitted). The FEC also seeds reports with fictitious "salted" names to detect misuse (K). Marketing investments is a commercial purpose. **Do not ingest, do not use even as a scoring feature.** | W (FEC page and 11 CFR 104.15 via search) |
| X2 | **State and local campaign-finance contributor data** (all 50 states, cities, counties) | Many states copy the federal bar on commercial or solicitation use of contributor lists. The rules vary and are hard to track per state, so **exclude the whole category**. | K (category), LOW per state |
| X3 | **Voter registration files** | Most states limit use to election, political, governmental or research purposes, some with criminal penalties (e.g. CA Elections Code §2194 and §18109; NY Election Law §3-103). | K |
| X4 | **DMV / motor-vehicle records** (vehicle registrations, "luxury car owner" lists, driver records) | **Driver's Privacy Protection Act, 18 U.S.C. §§2721–2725**: marketing and solicitation use requires the person's express consent. Civil liquidated damages of $2,500 per violation. | K HIGH |
| X5 | **LinkedIn** (scraping, Sales Navigator exports) | Already out of scope in PROJECT.md (ToS, litigation history). | — |
| X6 | **ToS-protected aggregators**: AngelList/Wellfound, Crunchbase (beyond manual lookups), PitchBook, BizBuySell, ZoomInfo/Apollo previews, Forbes lists, bizjournals paywalled lists, Super Lawyers/Castle Connolly | Contract (ToS) bars automated collection and commercial reuse. Breach-of-contract risk, plus CFAA risk if access controls are bypassed. Use their *public facts* only through primary sources (SEC filings, press releases, the company's own site). | K |
| X7 | **People-search sites** (Whitepages, Spokeo, BeenVerified, TruePeopleSearch) | ToS ban it. These are data brokers themselves (re-selling their data inherits their compliance issues). | K |
| X8 | **FINRA BrokerCheck bulk scraping** | **V:** FINRA Terms of Use prohibit creating "a database of data using the FINRA Website" and "data mining, scraping or harvesting tools (including robots)". Registered reps are also competitors and are rarely the target client. Use the SEC's **official monthly Form ADV bulk files** (V) for RIA *firms* instead. | V |
| X9 | **NASBA CPAverify scraping** | ToS limit it to verification, not marketing (K MEDIUM). Use state boards that publish open data instead (FL DBPR, TX, CO, CT). | K |
| X10 | **Washington State agency lists of individuals** (licensing boards etc.) | RCW 42.56.070(8) prohibits agencies from providing them for commercial purposes. Obtaining them for solicitation is improper. | K HIGH |
| X11 | **NPPES "Direct" messaging endpoints and HIE addresses** | These are clinical-exchange addresses, not marketing channels. Misuse risks HIPAA and network-participation trouble, and burns sender reputation. Use practice websites instead. | K |
| X12 | **Probate and estate filings, divorce records, lottery winners, obituaries "heir" mining** (including via CourtListener/RECAP or state court portals) | Not illegal everywhere, but it targets vulnerable people in grief or after a windfall. FINRA Rules 2165 and 4512 put senior-investor protection on supervisors, and this would be a reputational and regulatory liability for a BD. **Excluded by policy.** | Policy |
| X13 | **Unredacted Form 990 Schedule B donor lists** (if found leaked or misfiled) | Not public under IRC §6104(b) for most filers. Using leaked confidential taxpayer information is a serious risk. | K |
| X14 | **Bought, rented or "appended" email lists** | CAN-SPAM, deliverability, and the Gmail/Yahoo bulk-sender complaint thresholds. | — |

---

## 4. Full catalogue

Column key: **Auto** = automation difficulty (1 = documented bulk/API with a stable schema, 5 = per-state or per-county HTML/PDF with captchas). **Email** = whether the source itself carries an email address (almost never; the path is via the website crawler). **Pri** = priority (A = build in first HNW phases, B = second wave, C = long tail / manual, X = do not use).

### 4.1 SEC EDGAR (all V unless noted)

General: no key needed. **Max 10 requests/second, with a declared User-Agent "Company contact@domain"** (V, SEC "Accessing EDGAR Data"). The SEC blocks botnets and undeclared crawlers. Full-text search covers 2001 onward and caps any one query at 10,000 hits (`relation: gte`), so split by date range. Nightly bulk files: `https://www.sec.gov/Archives/edgar/daily-index/bulkdata/submissions.zip` and `.../xbrl/companyfacts.zip` (V). Daily form index: `https://www.sec.gov/Archives/edgar/daily-index/{YYYY}/QTR{n}/form.{YYYYMMDD}.idx` (K HIGH). Filing folder index: `https://www.sec.gov/Archives/edgar/data/{cik}/{acc_no_dashes}/index.json` (K HIGH).

| ID | Source | HNW signal | Access / URL | Cost | Update | Fields (name/title/company/address/email) | Terms | Auto | Compliance notes | Pri |
|----|--------|-----------|--------------|------|--------|-------------------------------------------|-------|------|------------------|-----|
| S1 | **Form 144** (notice of proposed sale, restricted/control stock) | Imminent cash: `aggregateMarketValue` of shares to sell, plus gross proceeds from sales in the past 3 months | Full-text search `efts.sec.gov/LATEST/search-index?forms=144&dateRange=custom&startdt=..&enddt=..&from=N` → `https://www.sec.gov/Archives/edgar/data/{issuerCik}/{acc}/primary_doc.xml` (XML since 2023) | Free | Real time (~2.9k filings in 26 days of Nov 2026) | Seller name, relationship (Officer/Director/10%), issuer name, address and phone, **broker name and address**, value, sale date. No email. | Public. SEC fair access. | 1 | The broker shown is the person's current wealth relationship: a competitor. Frame outreach around co-invest/alternatives access, not "move your account". Do not mention a 506(b) deal. | A |
| S2 | **Forms 3/4/5** | Officers, directors, 10% owners. Sales and option exercises with $ value (shares × price). New Form 3 = newly appointed exec. | Real time: daily index or full-text search `forms=4`. Backfill: **Insider Transactions Data Sets** `https://www.sec.gov/data-research/sec-markets-data/insider-transactions-data-sets` (quarterly zips `/files/structureddata/data/insider-transactions-data-sets/{YYYY}q{n}_form345.zip`, since 2006) | Free | Real time; data sets quarterly | `RPTOWNERNAME`, relationship, officer title, street/city/state/zip (usually the issuer HQ "c/o"), transaction code, shares, price, shares owned after. No email. | Public | 2 | Filter: code S (open-market sale) or M+S, value ≥ $250k; exclude 10b5-1 small sells; exclude entity owners (funds) unless the family office is the target. Email via the issuer's domain pattern. | A |
| S3 | **Form D related persons** | Executives, directors and promoters of companies or funds raising private capital. `GROSSPROCEEDSUSED_DOLLARAMOUNT` = proceeds paid to these people. Promoters/GPs = HNW **and** channel partners. | Real time: existing `tools/form_d_prospects.py` (full-text search + `primary_doc.xml`). Bulk: **Form D Data Sets** `https://www.sec.gov/data-research/sec-markets-data/form-d-data-sets`, zips `/files/.../form-d-data-sets/{YYYY}q{n}_d.zip` (latest 2026q3 under `/files/datastandardsinnovation/...`). Docs: `https://www.sec.gov/files/Form_D.pdf` | Free | Real time; quarterly bulk | FIRSTNAME, MIDDLENAME, LASTNAME, STREET1/2, CITY, STATEORCOUNTRY, ZIPCODE, RELATIONSHIP_1..3, plus issuer name, industry, amounts and the RECIPIENTS table (BDs/finders paid). ~50k persons per quarter. No email. | Public | 1 | Addresses are mostly the issuer's. RECIPIENTS shows competing BDs. Extend the existing connector, don't rewrite it. | A |
| S4 | **Schedule 13D / 13G** | ≥5% beneficial owners of public companies. `typeOfReportingPerson` IN = individual. 13D = active/control. | Full-text search `forms=SCHEDULE 13D` / `SCHEDULE 13G` → `primary_doc.xml` (structured XML, schema X0202) | Free | Real time (~450 13D + ~3.8k 13G in 26 days) | reportingPersonName, type, citizenship, aggregateAmountOwned, percentOfClass, principalBusinessAddress, personAddress/phone of the notice contact, principalJob. No email. | Public | 2 | Most filers are institutions: keep IN, or family LLCs/trusts named after a person. | A |
| S5 | **DEF 14A proxies**: Summary Compensation Table, beneficial ownership table, Pay-vs-Performance XBRL | NEO pay (salary + equity). Directors' and 5% holders' stakes. | XBRL frames (V): `https://data.sec.gov/api/xbrl/frames/ecd/PeoTotalCompAmt/USD/CY2024.json` (1,343 cos), `.../ecd/NonPeoNeoAvgTotalCompAmt/USD/CY2024.json`. Names: full-text search `forms=DEF 14A` and parse the HTML SCT; the PEO name sits in the filing's inline XBRL (`ecd:PeoName`, K) | Free | Annual (proxy season Mar–May) | Name, title, company, $ comp. No home address or email. | Public | 3 (frames) / 4 (HTML tables) | Use as scoring for people already found via Form 4 (same CIKs), not as a separate list. | B |
| S6 | **S-1 / 424B4 selling and principal stockholders; IPO lockup calendar** | Pre-IPO holders with $ stakes. Lockup expiry (usually 180 days after 424B4 pricing) = liquidity date. | Full-text search `q="selling stockholders"&forms=S-1` (316 hits Aug–Nov 2026, V) and `forms=424B4` for pricing dates. Lockup term from the S-1 "Lock-up" section (regex) | Free | Event-driven | Names, shares and % in HTML tables; sometimes addresses. | Public | 4 | Compute `lockup_expiry = pricing_date + N days`, then schedule outreach 30–60 days before. Shares the parser with S7/S8. | A (in liquidity bundle) |
| S7 | **8-K Item 2.01** (completed acquisition), **1.01** (material agreement), **5.02** (exec departures/appointments, severance) | Owners of acquired *private* targets get cash. Departing execs get severance or accelerated vesting. | Full-text search `forms=8-K` with the `items` array (V shows "2.01"). Press-release exhibit EX-99.1 names the target and often its founders | Free | Real time | Target company, sometimes founder names. No email. | Public | 4 (NLP on press release) | Founder names → target's website → email. Good for the IB desk too (shared). | A (bundle) |
| S8 | **DEFM14A / PREM14A / S-4 golden-parachute tables** (Item 402(t)) | Named execs and their $ payouts on a merger closing | Full-text search `q="golden parachute compensation"&forms=DEFM14A` (46 hits Aug–Nov 2026, V) | Free | Event-driven | Names, titles, $ cash, equity, total | Public | 4 | High precision, low volume. | A (bundle) |
| S9 | **10-K/10-Q Item 408(a): Rule 10b5-1 plan adoptions** | Named officers/directors adopting plans to sell N shares: a scheduled liquidity stream | Full-text search `q="adopted a Rule 10b5-1 trading arrangement"`. Tagged in inline XBRL (`ecd:TrdArrIndName`, `ecd:TrdArrSecuritiesAggAvailAmt`, K) | Free | Quarterly | Name, title, shares, plan duration | Public | 3 | Pair with Form 4 values. | A (bundle) |
| S10 | **SPAC de-SPACs** | Target founders and holders get liquid stock after lockup | Full-text search `forms=S-4,F-4,DEFM14A` + `q="business combination"`, SIC 6770 (blank checks, K). Form D `ISBUSINESSCOMBINATIONTRANS` | Free | Event-driven | Names in proxy tables | Public | 4 | Fold into the S6/S7 parser. | B |
| S11 | **Form ADV: RIA & Exempt Reporting Adviser monthly files** | ERA principals (VC/PE managers) = HNW. RIAs = **channel partners** for LP/co-invest. Family offices are excluded from ADV, so look for them in 13F/Form D. | `https://www.sec.gov/data-research/sec-markets-data/information-about-registered-investment-advisers-exempt-reporting-advisers` (monthly ZIP/XLSX, Items 1–11; ERAs file Items 1, 2, 3, 6, 7, 10, 11). Historical CSV (Part 1 through 2024): `https://www.sec.gov/foia/docs/form-adv-archive-data.htm`. Schedule A owners for 2025+: per firm on IAPD `https://adviserinfo.sec.gov` | Free | Monthly | Firm name, CRD, address, phone, website, AUM, private-fund counts; CCO name (K); owners via Schedule A | Public (SEC). IAPD per-firm lookups: throttle. | 2 | RIAs are partners, not targets. Paying referral fees to RIAs or unregistered finders carries BD rules: route through compliance. | A (partners) |
| S12 | **Form 13F data sets** | Managers with ≥$100M in 13(f) securities, including **family offices** (names like "X Family Office", "X Capital Management" with no ADV) | `https://www.sec.gov/data-research/sec-markets-data/form-13f-data-sets` (quarterly; latest `01jun2026-31aug2026_form13f.zip`) | Free | Quarterly | Filer name, address, signatory name/title/phone (cover and signature tables, K), holdings | Public | 2 | Family-office heuristic: 13F filer with no ADV/IAPD match, under ~50 positions, a person's surname in the name. | B |
| S13 | **Reg A (Form 1-A) and Reg CF (Form C) data sets** | Officers of small raisers (weak HNW signal) | SEC data library (K) | Free | Quarterly | Names, issuer | Public | 2 | Low priority for HNW. Better for the IB desk. | C |
| S14 | **EDGAR person CIK history** (submissions API) | A person's CIK lists every insider filing across companies = serial directors/insiders | `https://data.sec.gov/submissions/CIK##########.json` (V) | Free | Real time | Names, filings | Public | 1 | Entity-resolution backbone for all S-sources. | A (infra) |

### 4.2 Liquidity events outside EDGAR

| ID | Source | HNW signal | Access / URL | Cost | Update | Fields | Terms | Auto | Compliance | Pri |
|----|--------|-----------|--------------|------|--------|--------|-------|------|-----------|-----|
| L1 | **Press-release wires (RSS)**: GlobeNewswire, PR Newswire, Business Wire, Accesswire, M&A categories | Private-company sales naming founders and owners | Public RSS feeds per category (K) | Free | Real time | Company, acquirer, sometimes founder names | RSS terms usually allow reading, not republishing (K) | 3 (+ Claude extraction) | Store only facts and links. Don't republish text. | B |
| L2 | **CMS facility Change of Ownership (CHOW) data** (hospitals, SNFs, HHAs, hospices) | Sale of a healthcare facility. Buyer and seller organizations, and owners via "All Owners" | data.cms.gov provider-characteristics datasets (K MEDIUM; see R5) | Free | Quarterly/monthly | Org names, enrollment IDs, effective dates | Public use | 2 | Join with R5 for individual owners. | A (with R5) |
| L3 | **Federal Register "Change in Bank Control Notices"** | Individuals acquiring control stakes in banks/BHCs, named with their city | Federal Register API `https://www.federalregister.gov/api/v1/documents.json?conditions[term]="Change in Bank Control"` (K HIGH that notices exist; API free, no key) | Free | Daily | Individual names, city/state, bank | Public | 2 | Small volume, very high signal. | B |
| L4 | **FTC HSR early-termination notices** | Acquired persons (sometimes individuals or family holding companies) in deals above the HSR threshold. Shows deal timing before close. | `https://www.ftc.gov/legal-library/browse/early-termination-notices` (V: live, 28,258 notices, newest Nov 24, 2026). HTML list + detail pages; no API seen | Free | Several per business day | Acquiring party, acquired party, acquired entities, date. No addresses. | Public FTC page; throttle, honor robots.txt | 3 | Only ET-granted deals appear (a subset of HSR filings). Most parties are companies or funds: filter for individuals and private holding companies, then resolve owners via SEC/SOS. Shared with IB. | B |
| L5 | **BizBuySell / BizQuest closed deals** | — | Listings are anonymous. Only aggregate Insight Reports are public. ToS bars scraping (K) | — | — | No seller names | ToS | — | **X**: no individual data and ToS-protected | X |
| L6 | **Business-sale public notices**: CA bulk-sale notices (UCC Div. 6) and CA ABC liquor-license transfers | Owners selling restaurants, bars, retail | CA ABC license query and daily reports (K MEDIUM). Bulk-sale notices are published in legal newspapers (K) | Free | Daily/weekly | Licensee and transferor names, business address | Public | 4 | Small-business sellers. Usually HNW only for multi-unit sellers. | C |
| L7 | **SBA 7(a)/504 loan FOIA data** | Large SBA loans → established owners. Acquisition loans indicate the buyer (seller identity not given) | data.sba.gov "7(a) & 504 FOIA" (K HIGH it exists; fields: borrower name, address, amount, lender, NAICS, franchise code) | Free | Quarterly | Business name/address, amount | Public FOIA | 2 | Mainly alt-finance and IB. HNW use is weak. Share the connector. | C (HNW) |
| L8 | **State SOS mergers and conversions** | Entity mergers suggest a sale | Per-state bulk data (e.g. Florida Sunbiz daily filings, K) | Free | Daily | Entity names, officers | Public | 4 | Fold into D1. | C |

### 4.3 Professional registries and licensed high earners

| ID | Source | HNW signal | Access / URL | Cost | Update | Fields | Terms | Auto | Compliance | Pri |
|----|--------|-----------|--------------|------|--------|--------|-------|------|-----------|-----|
| R1 | **NPPES NPI Registry** | Physicians and dentists in high-earning specialties. **Type-2 (organization) "Authorized Official" = practice owner or officer** (V: name, title, credential, phone in API `basic.*`) | API (V) `https://npiregistry.cms.hhs.gov/api/?version=2.1&enumeration_type=NPI-2&taxonomy_description=...&state=..&city=..&postal_code=..&limit=200&skip=N`. **limit ≤200, skip capped at 1000, so ≤1,200 records per query** (V); partition by geography + taxonomy. **Bulk:** monthly full replacement plus weekly incrementals at `https://download.cms.gov/nppes/NPI_Files.html` (W) | Free | Monthly full, weekly delta; API live | Name, credential, taxonomy (NUCC), LOCATION and MAILING address + phone, enumeration/updated dates. Type-2: org name, authorized-official name/title/phone/credential. **No email** (V). | FOIA-disclosable public file (W: CMS Data Dissemination). No published marketing ban found, but the NPPES disclaimer was not read (the API page is a JS app). Verify. | 1 (bulk) / 2 (API) | Specialty filter (NUCC): orthopaedic surgery 207X*, dermatology 207N*, plastic surgery 2082*, anesthesiology 207L*, radiology 2085*, cardiology 207RC0000X, gastroenterology 207RG0100X, ophthalmology 207W*, urology 2088*, oral & maxillofacial surgery 1223S0112X, orthodontics 1223X0400X, plus dental practice owners (Type-2 1223* authorized officials). Pharmacy owners: Type-2 3336C0003X authorized official. Note: the mailing address can be a billing company (seen live: CT practice with a PA mailing address). Use the LOCATION address. Don't use `endpoints[]` Direct addresses (X11). | A |
| R2 | **CMS Open Payments** | **Ownership & Investment Interest** dataset = physicians who invested in manufacturers/GPOs (value of interest). General Payments: consulting, royalty/licensing, speaker fees ($100k+ per year = KOL income). | `https://openpaymentsdata.cms.gov` (DKAN datastore API `/api/1/datastore/query/{datasetId}/0`, K) and full program-year zips (K) | Free | Annual (late June) + January refresh | Physician name, NPI, specialty, practice address, payer, amount, nature of payment. No email. | Public. CMS terms (K). | 2 | Since PY2021 also covers PAs and NPs. Join on NPI with R1 and R3. | A |
| R3 | **Medicare Physician & Other Practitioners, by Provider** | Medicare payments per NPI (income proxy: $1M+ Medicare suggests a very high-earning practice) | data.cms.gov API `https://data.cms.gov/data-api/v1/dataset/{uuid}/data?filter[...]` + CSV (K) | Free | Annual, ~2-year lag | NPI, name, specialty, address, beneficiaries, total allowed/paid | Public use file | 2 | Enrichment only (scoring). Medicare-light specialties (e.g. plastics, orthodontics) score low: weight by specialty. | A (enrich) |
| R4 | **Medicare Part D Prescribers / DMEPOS** | Weak extra income proxy | data.cms.gov (K) | Free | Annual | NPI, totals | Public | 2 | Optional. | C |
| R5 | **CMS "All Owners" datasets** (SNF, hospital, HHA, hospice, FQHC, RHC) | **Named individual owners with ownership %** of nursing homes, hospitals, home-health and hospice agencies | data.cms.gov provider-characteristics datasets (e.g. "Skilled Nursing Facility All Owners", "Hospital All Owners", K MEDIUM) | Free | Monthly/quarterly | Owner name (individual or org), role (5%+ direct/indirect owner, officer, director, managing employee), %, address of facility | Public | 2 | Strong. Very reachable (facility websites). | A |
| R6 | **State medical, dental and pharmacy boards** | Validate licenses. Some boards add specialty or board certification | Varies: Florida DOH MQA licensee data download (K: free), TX/CA lookups (web; bulk often for a fee, K) | Free–$ | Varies | Name, license, address (often the address of record) | Varies. **WA: X10** | 3–5 | NPPES makes these mostly redundant. Use only to fill gaps. | C |
| R7 | **Attorneys: NY "Attorney Registrations"** (and state bar lookups) | Law-firm partners (big-firm partners earn $1M+). Also referrers for M&A and estate liquidity. | **V:** Socrata `https://data.ny.gov/resource/eqw2-r5nb.json` (SoQL `$where`, `$limit`, `$offset`), updated daily. Other bars: web lookup with ToS (K) | Free | Daily | first/middle/last name, **company_name** (firm), street, city, state, zip, phone_number, year_admitted, law_school, status, registration_number. No email. | NY Open Data (license field blank in catalog; check NY Open Data terms, K) | 1 (NY) / 5 (others) | Filter: company_name in an AmLaw/large-firm list + year_admitted ≤ 2012 (partner-age proxy). Partner title confirmed by crawling the firm site. Includes out-of-state NY-admitted attorneys. | B |
| R8 | **CPAs: state boards with open data** (CT `ngch-56tr` V; FL DBPR, CO DORA, TX K) | CPA firm partners; also **channel partners** (tax advisers to business owners) | CT: Socrata `https://data.ct.gov/resource/ngch-56tr.json?credential=...` (V, Public Domain). Others: state portals (K) | Free | Daily (CT) | Name, credential, status, business name, address, city, zip | CT Public Domain (V). **CPAverify = X9** | 2 (CT) / 3 | Channel role is more valuable than target role. | C |
| R9 | **FINRA BrokerCheck / SEC IAPD individuals** | — | — | — | — | — | ToS (X8) | — | Competitors. Not a target list. | X |
| R10 | **FAA Aircraft Registry** | **Jet and turboprop owners.** Registrant type 1 = individual, 7 = LLC (K) | `https://registry.faa.gov/database/ReleasableAircraft.zip` (K HIGH that it is the official daily file). **V (second pass): returns HTTP 403 to a scripted request with a declared research User-Agent (Akamai bot screen).** Do not spoof a browser UA. Instead: (a) a scheduled manual/operator download dropped into an import folder, or (b) ask FAA Registry for an approved automated access method. The registry web inquiry pages are per-record only. | Free | Daily | (K) MASTER.txt: N-number, registrant name, street, city, state, zip, registrant type, mfr/model code, year; ACFTREF.txt: make/model, engine type, seats | Public by statute (49 U.S.C. §44107 register, K). LADD/PIA privacy programs cover *flight tracking*, not the ownership registry (K). | 2 (with manual import step) | Filter: turbofan/turbojet/turboprop or high-value models. LLC owners: resolve members via SOS (D1) and websites. Email reachability is low unless a company ties in. | A |
| R11 | **FAA Airmen Certification releasable database** | ATP-rated airline pilots ($250k–$450k captains); private pilots (correlated with aircraft ownership) | FAA "Releasable Airmen Download" (K MEDIUM: monthly CSV) | Free | Monthly | Name, address (only airmen who did not opt out of release), certificate types and ratings | Public | 1 | Home addresses, no email: weak for an email-only engine. Use to boost R10 matches. | B |
| R12 | **USCG documented vessels** (NVDC; PSIX; "Merchant Vessels of the United States" data) | Owners of documented recreational yachts (length ≥ ~60 ft) | USCG PSIX search and MVUS download files (K LOW–MEDIUM: verify recreational owner name/address coverage) | Free | Monthly/periodic | Vessel name, official no., owner name, address (K), length, service type | Public | 3 | Research flag: confirm bulk availability and owner fields. | B |
| R13 | **Architects and engineers boards** | Firm principals (moderate wealth) | State open data (K) | Free | Varies | Name, license, city | Varies | 3–4 | Low yield. | C |
| R14 | **Real-estate brokers/appraisers** (TREC TX downloadable files, FL DBPR, NY DOS on data.ny.gov) | Brokerage owners and top producers | State downloads (K) | Free | Weekly–monthly | Name, license, sponsoring broker, address | Open data | 2–3 | Brokerage owners = moderate HNW. Also referral channel for luxury sellers. | C |
| R15 | **State license open-data hubs**: CT "State Licenses and Credentials" (V: `ngch-56tr`, Public Domain; counts across all statuses: 57,852 Physician/Surgeon, 9,590 Dentist, 14,108 CPA licenses; no attorney credentials, since CT attorneys are admitted by the Judicial Branch), NY DOS licensees (V: `9twf-9yig` real-estate brokers), TX TDLR (data.texas.gov, K), CO DORA (data.colorado.gov, K), FL DBPR downloads (K) | Many professions in one feed per state (CT: 57,852 Physician/Surgeon records, V) | Socrata APIs `https://{domain}/resource/{id}.json` with SoQL; catalog discovery `https://{domain}/api/catalog/v1?q=...` (V) | Free | Daily | Name, license type/status, business name, address/city/zip | CT Public Domain (V); others vary | 2 | **One generic Socrata connector covers CT, NY, TX, CO and more.** Join to NPPES by name + zip for specialty. | B |
| R16 | **DEA registrants** | — | Paid (NTIS) | $ | — | — | Paid | — | Paid alternative only. | — |

### 4.4 Business owners

| ID | Source | HNW signal | Access / URL | Cost | Update | Fields | Terms | Auto | Compliance | Pri |
|----|--------|-----------|--------------|------|--------|--------|-------|------|-----------|-----|
| D1 | **State SOS business entity bulk data**: **CT `Connecticut Business Registry - Principals`** (V: `ka36-64k6`, daily, Public Domain, principal names + designation + **business and residence addresses**); **NY `Active Corporations`** (V: `n9v6-gdp6`, daily, `chairman_name`/`chairman_address`, DOS process name/address, registered agent); Florida Sunbiz (free SFTP data files with officers/managers, K HIGH); CO data.colorado.gov (agents only, K), OR data.oregon.gov (K), WA CCFS (K) | Officers, managers and principals of companies. Wealth only with a revenue proxy (D2, D3, UCC, website signals) | CT/NY via Socrata (V); others per state | Free | Daily (CT/NY) | Entity, principal/chairman names and titles, addresses (CT includes residence) | CT Public Domain (V); NY Open Data (K terms); WA list caveat X10 applies to *lists of individuals*, not entity data (verify) | 2 (CT/NY) / 3 | **Shared connector with the alt-finance and IB desks.** CT residence addresses are home addresses: store them, but never use them for anything except identity matching (no postal mail). | A (shared) |
| D2 | **PPP loan FOIA data** | Loans of $2M+ imply payroll of ~$9.6M+/yr (loan = 2.5× monthly payroll), so a larger company and likely HNW owner | data.sba.gov "PPP FOIA" CSVs (K HIGH) | Free | Static (program ended 2021; final forgiveness updates) | Borrower name, address, loan amount, jobs reported, NAICS, lender, business type. **No owner names.** | Public FOIA release | 1 | Aging data (2020–21). Use as a company-size prior only. Owners via D1 and the crawler. | A (shared) |
| D3 | **USAspending + SAM.gov + SBA small-business search** | Owners of small businesses winning large federal awards ($10M+) | **V:** `POST https://api.usaspending.gov/api/v2/search/spending_by_award/` (no key; filters `recipient_type_names:["small_business"]`, `award_amounts`, `time_period`; returns recipient name, UEI, amount, place of performance). SAM Entity API `https://api.sam.gov/entity-information/v3/entities?api_key=` (free key; public-tier POC fields K LOW; host not reachable this session). SBA small-business search (formerly DSBS; contact name, email, phone on public profiles, K MEDIUM) | Free | Daily | Recipient name, UEI, address, award $. SBA profile: contact person + **email** | Public; SAM terms on bulk reuse (K) | 2–3 | One of the few sources that **includes an email**: verify ToS before automated use. Shared with IB. | B |
| D4 | **Franchise FDD Item 20 franchisee lists** | Multi-unit franchisees (5+ units of QSR, fitness, auto service) | CA DFPI Docqnet franchise search (K), WI DFI franchise search (K), MN CARDS (K), IN/WA registries | Free | Annual FDD renewals | Franchisee entity, owner name (often), unit address, phone | Public filings | 4 (PDF tables) | Use Claude for PDF table extraction, with provenance kept per page. Count units per owner. | A (#15) |
| D5 | **Car dealership owners** | Franchised new-car dealer principals | State dealer license lists (e.g. TX DMV, FL FLHSMV open data, K) + OEM dealer locators + dealer websites | Free | Varies | Dealer entity, address; principal from SOS or website | Varies | 3 | DPPA covers motor-vehicle records of *individuals*. Dealer license lists are generally separate, but verify per state (X4). | B |
| D6 | **Award lists**: EY Entrepreneur Of The Year (regional finalists/winners on ey.com press pages), Inc. 5000 (company, revenue range, growth, city) | Founders of fast-growing or large private companies | Public web pages (K). Inc. ToS bars scraping (K) | Free | Annual | Name (EY), company, region | ToS caution (Inc) | 3 | EY: names published by EY for publicity, low risk. Inc.: take company names manually or semi-manually, then crawl the company's own site. | B |
| D7 | **Business-journal lists** (40 under 40, Fastest-Growing, Book of Lists) | Local business owners | bizjournals (paywall, ToS) | $ | Annual | — | ToS (X6) | — | Paid or manual only. | X |
| D8 | **Contractor, ag and construction owners**: CA CSLB license data (K LOW), USDA payment data via EWG (derived, K LOW) | Large contractors and farmers | Varies | Free | Varies | Names, license, address | Varies | 4 | Low yield. Revenue proxy needed. | C |
| D9 | **UCC filings against individuals by private banks / securities-based lenders** (secured parties such as Goldman Sachs Bank USA, Morgan Stanley Private Bank, UBS Bank USA, Northern Trust, art lenders, aircraft lenders) | Individuals pledging securities, art or aircraft: very wealthy | Reuse the **alt-finance UCC connector**, filtered on secured-party name and individual-debtor flag (concept K; LOW–MEDIUM) | Free (where state bulk is free) | Daily–weekly | Debtor name and address, secured party, collateral text | Public | 2 (marginal, given the UCC connector) | Home addresses. Be careful with tone: never reference the lien in outreach. | B |
| D10 | **Bank holding company FR Y-6** (5%+ shareholders, directors, officers with addresses) | Community-bank directors and principal shareholders = classic local HNW | FFIEC National Information Center (K MEDIUM: PDFs per BHC) | Free | Annual | Names, city, % ownership, titles | Public | 4 (PDF) | Pairs with L3. | B |
| D11 | **DOL Form 5500 / 5500-SF filings** (EFAST2) | Small professional firms (medical, dental, law practices) sponsoring **defined-benefit / cash-balance plans with few participants**, where owners defer $100k–$300k a year. Also plan assets per participant. | DOL EBSA bulk "Form 5500 datasets" (yearly + monthly zips of F_5500, F_5500_SF, schedules, K HIGH that they exist). **V: `www.efast.dol.gov` returns 403 (Akamai) to scripted requests**, so use the EBSA bulk files, not the search site | Free | Monthly (current year), yearly | Sponsor name, EIN, address, phone, plan administrator and signer names, plan type codes (DB), participants, total assets (K) | Public (ERISA disclosure, K) | 2 | Filter: DB plan feature codes (1A–1I, K), participants ≤ 10, assets ≥ $1M. The signer is often the owner. One-participant 5500-EZ plans are not in the public data (K). | B |

### 4.5 Real estate

| ID | Source | HNW signal | Access / URL | Cost | Update | Fields | Terms | Auto | Compliance | Pri |
|----|--------|-----------|--------------|------|--------|--------|-------|------|-----------|-----|
| E1 | **County assessor parcel rolls**: pick 10–15 wealthy counties with free bulk data (e.g. LA County, Cook County, Harris/Travis/Collin CADs, Miami-Dade, Palm Beach, Maricopa*, Santa Clara, San Mateo, Fairfax, Westchester, Fairfield CT, Bergen) (K, vary) | Owner-occupied homes at top-percentile market value ($3M+, or county top 0.5%). Homestead exemption = owner-occupied. | County open-data portals (Socrata/ArcGIS REST) or bulk downloads | Mostly free (some $) | Annual roll + periodic | Owner name(s), mailing address, situs, assessed/market value, land use, sometimes sale date/price | County terms; **AZ commercial-purpose statute** (*Maricopa); **WA RCW 42.56.070(8)** for King County etc. | 3–4 (per county) | Home address, no email. Use mainly to **boost** people found elsewhere (match name + zip). Drop confidential/redacted owners. Shared with the alt-finance HELOC connector. | B (#14) |
| E2 | **NYC ACRIS** (Real Property Master / Parties / Legals) | Luxury buyers and sellers ($5M+ deeds). Sellers = liquidity | NYC Open Data Socrata datasets (K HIGH) | Free | Daily–weekly | Party names (grantor/grantee), doc amount, property, date | NYC Open Data terms | 2 | Many buyers are LLCs: resolve via NY DOS. | B (#14) |
| E3 | **State transfer/sales datasets** (V: CT `Real Estate Sales 2001-2024 GL`, `5mzw-sjtu`: town, address, sale amount, assessed value, property/residential type, date recorded; **no party names**) | High-value sales locations | Socrata | Free | Annual (CT updated Aug 2026) | Address, amount | CT Public Domain | 2 | Join to assessor owner names (E1) to get the buyer; a $3M+ sale also flags the prior owner (seller liquidity). | C |
| E4 | **Commercial property owners** (assessor class codes) | Owners of commercial or multifamily property | Same as E1 | Free | Annual | Owner (often an LLC) | Same as E1 | 3 | LLC → SOS → manager → website. Overlaps the IB/alt-finance desks. | C |
| E5 | **Mansion-tax / luxury-sale press** (WSJ Mansion, The Real Deal) | — | Paywalled, ToS | $ | — | — | ToS | — | Paid or manual only. | X |

### 4.6 Political donations: DO NOT USE

| ID | Source | Status | Reason |
|----|--------|--------|--------|
| F1 | FEC individual contributions (bulk `indiv` files, OpenFEC `/schedules/schedule_a/`) | **X** | 52 U.S.C. §30111(a)(4) and 11 CFR 104.15: no use for commercial purposes or solicitation (see X1). Do not ingest even employer/occupation for scoring. |
| F2 | State and local campaign-finance contributor data | **X** | Similar statutory bars in many states. Excluded as a category (X2). |
| F3 | Lobbyist and PAC officer registries | C (allowed, low value) | Not contributor data, but weak HNW signal. Skip. |

### 4.7 Nonprofits and foundations

| ID | Source | HNW signal | Access / URL | Cost | Update | Fields | Terms | Auto | Compliance | Pri |
|----|--------|-----------|--------------|------|--------|--------|-------|------|-----------|-----|
| N1 | **IRS EO Business Master File (EO BMF)** | **Private foundations** (`FOUNDATION` 02/03/04) with `ASSET_AMT`. `ICO` names the in-care-of person (founder, trustee, or their law/accounting firm) | `https://www.irs.gov/pub/irs-soi/eo_{st}.csv` per state (V), index page `https://www.irs.gov/charities-non-profits/exempt-organizations-business-master-file-extract-eo-bmf` | Free | Monthly (K) | EIN, name, ICO, street, city, state, zip, foundation code, asset/income/revenue amounts, NTEE, SORT_NAME (sometimes the trustee: "JOHN A GREEN TTEE") | Public | 1 | V: CT has 808 PFs ≥$1M. If ICO is a law or CPA firm, that firm is a **channel partner** (trust and estate counsel). | A |
| N2 | **IRS Form 990 / 990-PF / 990-EZ e-file XML (TEOS)** | 990-PF officers/directors/trustees (names, titles, compensation, addresses), total assets, grants paid. 990 Part VII: officers, key employees and highest-paid (>$100k–$150k thresholds), Schedule J comp | `https://www.irs.gov/charities-non-profits/form-990-series-downloads` (V, updated 19-Nov-2026): monthly `https://apps.irs.gov/pub/epostcard/990/xml/{YYYY}/{YYYY}_TEOS_XML_{nn}A.zip` + `index_{YYYY}.csv` | Free | Monthly | Names, titles, comp, addresses (often the foundation address) | Public. **Schedule B donor names are redacted (X13).** | 3 (schema versions vary by year) | Join EIN with N1. Large-nonprofit executives (hospital CEOs, university presidents) with $500k+ comp are HNW too. | A |
| N3 | **ProPublica Nonprofit Explorer API v2** | Convenience lookups (filings, comp summaries, PDF links) | `https://projects.propublica.org/nonprofits/api/v2/search.json?q=` and `/organizations/{ein}.json` (K HIGH) | Free | Follows IRS | Org-level financials, officer comp extracts | Attribution; reasonable use (K) | 1 | Enrichment, not bulk (use N1/N2 for bulk). | B |
| N4 | **Donor honor rolls** in nonprofit annual reports (universities, hospitals, museums: "Leadership Circle $25,000+") | Major donors self-published by the nonprofit | Public web pages and PDFs (crawler + Claude extraction) | Free | Annual | Names only (no addresses or emails) | Site terms + robots.txt | 4 | Gray area ethically. Use only as a **score boost** for people already identified. Never cite the gift in outreach. | C |
| N5 | **Candid / Foundation Directory** | — | Paid | $ | — | — | Paid | — | Paid alternative. | — |

### 4.8 Angel and investor communities, family offices, events

| ID | Source | HNW signal | Access / URL | Cost | Update | Fields | Terms | Auto | Compliance | Pri |
|----|--------|-----------|--------------|------|--------|--------|-------|------|-----------|-----|
| I1 | **AngelList / Wellfound public profiles** | Active angels | — | — | — | — | ToS bars scraping (X6) | — | **X** | X |
| I2 | **Angel groups** (Angel Capital Association member-group directory; groups' own sites listing leadership and boards) | Organized accredited angels. C&DI 256.33 (V) recognizes angel networks as a channel to sophisticated investors | ACA directory (K) + group websites via the crawler | Free | Annual | Group name, managing director, contact; sometimes member/board names | Site ToS | 3 | Approach **groups as partners** (syndicate co-invest deals into them) rather than scraping members. | B |
| I3 | **Crunchbase free tier** | Founders, investors | Free web tier only. Bulk/API is paid (K) | $ for API | — | — | ToS (X6) | — | Paid alternative. Manual lookups only. | X |
| I4 | **Family offices** (free) | SFO principals | **Derive from SEC data** (S12 13F filers with no ADV; S3 Form D issuers named "Family/Holdings/Capital" with promoters; N1 family foundations sharing an address). Free web "family office lists" are mostly low-quality lead magnets. Paid: FINTRX, Family Office Exchange, Dakota | Free / $ | Quarterly | Entity, signatory, address | Public (SEC) | 2 | High value for co-invest. | B |
| I5 | **Conference speaker and sponsor lists** (family-office, angel, PE/VC, medical-specialty conferences) | Self-identified investors and executives | Public agenda pages (crawler) | Free | Event-driven | Name, title, company | Site ToS + robots | 3 | Low volume, good targeting. Note event provenance. | C |
| I6 | **Alumni lists and award lists** (Forbes, Inc., 40 under 40) | See D6/D7 | — | — | — | — | Mostly ToS-restricted | — | Use primary sources only. | C/X |

### 4.9 Email discovery (feeds every HNW source)

| Method | How | Free? | Risk | Rule |
|--------|-----|-------|------|------|
| Website crawl (primary) | From the company or practice domain (SEC submissions `website`, NPPES org name → search the domain, SOS/franchise data, Form D issuer site): team/leadership/provider pages, `mailto:`, vCard, schema.org `Person`/`Physician` JSON-LD, footers, staff PDFs | Yes | Low | Record URL and capture time as evidence (provenance requirement). |
| Pattern inference | Learn the domain's pattern from ≥1 published address (e.g. `jane.doe@`), apply it to the target's name | Yes | **CAN-SPAM §7704(b)(1)(A)(ii) dictionary-attack aggravation if done as mass permutations** | At most 1–2 candidates, only with a proven pattern on that domain. Store the evidence address. |
| MX and SMTP verification | DNS MX lookup. SMTP RCPT probe only from a **non-sending IP**, throttled. Treat catch-all and Microsoft 365/Google ambiguous results as "unverified" | Yes | Probing from sending IPs harms reputation | Never send to unverified addresses at volume. Cap unverified at a small % per inbox. |
| Role addresses (info@, office@ for practices) | From the website | Yes | Low reply rate, possible gatekeeper complaints | Allowed as a fallback for practice owners. |
| Filings with emails | SBA small-business profiles (D3), some state license data | Yes | Terms vary | Check terms per source. |
| Never | Purchased lists, people-search sites, LinkedIn, BrokerCheck, NPPES Direct addresses | — | X list | — |

**Reachability reality:** insiders, Form D execs, physicians, facility owners, franchisees, dealers and RIAs all tie to a business domain, so they are reachable by email. Aircraft owners, homeowners, airmen and yacht owners mostly have only home or LLC addresses. Use those as **scoring boosters on identities already reachable**, or let them reach email only after resolving an LLC → company → website chain. This is why E1 and R10–R12 rank below the SEC and healthcare sources despite strong wealth signals.

---

## 5. Cross-source identity and scoring (architecture input)

- **Person key:** normalized full name + (zip5 or city/state) + optional employer. Strong keys: SEC person CIK (S1–S4, S14), NPI (R1–R3, R5 when owners carry NPIs), EIN (N1/N2), FAA N-number registrant, CRD (S11).
- **Household and entity hops:** LLC/trust owners (aircraft, property, 13D filers) → SOS manager/officer (D1) → website → email.
- **Suggested signal weights (starting point for the scoring config):** Form 144 ≥$1M: 40 · Form 4 sale ≥$1M in 12 months: 35 · 13D/13G individual: 35 · private foundation assets ≥$5M: 35 · turbine aircraft owner: 35 · golden-parachute ≥$1M: 35 · Open Payments ownership interest: 30 · facility owner ≥5%: 30 · Form D promoter/exec of an offering ≥$10M: 25 · high-earning specialty + Medicare ≥$750k: 25 · multi-unit franchisee 5+: 25 · home ≥$3M owner-occupied: +15 boost · ATP pilot: +10 boost. Add a **reachability score** (email verified / pattern / role / none) and a **freshness decay** (liquidity events decay over ~6 months).
- **Provenance per data point:** source ID, URL, accession number / file and row, fetched-at, and parser version (already a PROJECT.md constraint).

---

## 6. Connector notes (concrete endpoints)

```
# EDGAR (V): 10 req/s, User-Agent "Firm Name contact@domain"
GET https://efts.sec.gov/LATEST/search-index?forms=144&dateRange=custom&startdt=2026-11-01&enddt=2026-11-26&from=0
GET https://efts.sec.gov/LATEST/search-index?forms=SCHEDULE%2013D&dateRange=custom&startdt=...&enddt=...
GET https://efts.sec.gov/LATEST/search-index?forms=8-K&q=%22Item%202.01%22&dateRange=custom&startdt=...&enddt=...   # _source.items[]
GET https://efts.sec.gov/LATEST/search-index?forms=DEFM14A&q=%22golden%20parachute%20compensation%22&...
GET https://www.sec.gov/Archives/edgar/data/{cik}/{acc_no_dashes}/primary_doc.xml        # Form 144, 13D/G, Form D
GET https://data.sec.gov/submissions/CIK{cik:010d}.json
GET https://data.sec.gov/api/xbrl/frames/ecd/PeoTotalCompAmt/USD/CY2024.json
BULK https://www.sec.gov/Archives/edgar/daily-index/bulkdata/submissions.zip              # nightly
BULK https://www.sec.gov/data-research/sec-markets-data/form-d-data-sets                  # quarterly, RELATEDPERSONS.tsv
BULK https://www.sec.gov/data-research/sec-markets-data/insider-transactions-data-sets    # quarterly, REPORTINGOWNER/NONDERIV_TRANS
BULK https://www.sec.gov/data-research/sec-markets-data/form-13f-data-sets                # quarterly
BULK https://www.sec.gov/data-research/sec-markets-data/information-about-registered-investment-advisers-exempt-reporting-advisers  # monthly

# IRS (V)
BULK https://www.irs.gov/pub/irs-soi/eo_{st}.csv                                          # EO BMF per state
BULK https://apps.irs.gov/pub/epostcard/990/xml/{YYYY}/{YYYY}_TEOS_XML_{nn}A.zip + index_{YYYY}.csv

# NPPES (V) / CMS / FAA / others (K unless marked: re-verify at build time)
GET  https://npiregistry.cms.hhs.gov/api/?version=2.1&enumeration_type=NPI-2&taxonomy_description=Dentist&state=CT&city=Greenwich&limit=200&skip=0   # V; skip<=1000
BULK https://download.cms.gov/nppes/NPI_Files.html                                        # monthly full + weekly (W)
GET  https://openpaymentsdata.cms.gov/api/1/datastore/query/{datasetId}/0
GET  https://data.cms.gov/data-api/v1/dataset/{uuid}/data
BULK https://registry.faa.gov/database/ReleasableAircraft.zip                             # daily; 403 to scripted UA (V): manual import
POST https://api.usaspending.gov/api/v2/search/spending_by_award/   (JSON filters; V)
GET  https://data.ny.gov/resource/eqw2-r5nb.json?$where=...      # Socrata SoQL (V); same pattern for data.ct.gov ka36-64k6, ngch-56tr
GET  https://www.ftc.gov/legal-library/browse/early-termination-notices?page=N   # HTML (V)
GET  https://www.federalregister.gov/api/v1/documents.json?conditions[term]=%22Change%20in%20Bank%20Control%22
GET  https://projects.propublica.org/nonprofits/api/v2/organizations/{ein}.json
```

Implementation notes:
- The existing `tools/form_d_prospects.py` already has a correct SEC `get()` (rate limit, retries, UA) and `details()` related-person parsing. **Port it into a shared `edgar` client** used by S1–S14. Don't write a second EDGAR client.
- Full-text search caps at 10,000 hits per query (V: Form 4 hit `gte 10000` in 26 days). Page by **single days** for Form 4, or use the daily `form.idx` for Forms 3/4/5 and use full-text search only for phrase queries.
- Form 4 primary document filenames vary. Resolve via the filing `index.json`, then pick the `.xml` file.
- Insider addresses are usually the issuer's HQ. Never send postal mail there marked "personal". Email via the corporate domain.

---

## 7. Compliance checklist per connector (for the requirements doc)

Each connector manifest must declare: `source_id`, `legal_basis` (public filing / FOIA / open-data license), `terms_url`, `commercial_use_ok` (yes / with-declaration / no), `contains_home_address` (bool), `state_restrictions` (e.g. WA, AZ), `retention_days`, `do_not_use_fields` (e.g. any FEC-derived field is forbidden). The scheduler refuses to run a connector whose `commercial_use_ok = no`.

---

## 8. Research flags (phase-specific checks before building)

| Phase / connector | What to verify | Why |
|-------------------|----------------|-----|
| NPPES (R1) | NPPES disclaimer/terms for marketing use; current bulk file size. (API limit/skip and fields now V: ≤1,200 records per query) | Terms page is a JS app; bulk page on download.cms.gov not reachable |
| Open Payments (R2) | Current dataset IDs, API path, PY2025 release status (due June 2026) | K only |
| CMS All Owners / CHOW (R5/L2) | Exact dataset names, fields (individual owner names, %) | K MEDIUM |
| FAA (R10/R11) | **Legitimate automated access**: the ZIP returns 403 to a declared bot UA. Decide between a manual weekly import and an FAA-approved method. Also MASTER.txt layout and airmen address opt-out | Access blocker, not just verification |
| USCG (R12) | Whether bulk owner names/addresses exist for recreational documented vessels | K LOW–MEDIUM |
| SOS (D1) | CT and NY are V (Socrata, daily). Verify Florida Sunbiz SFTP access/terms next, then TX/CA (likely paid or web-only) | State-specific |
| DOL Form 5500 (D11) | EBSA bulk dataset URLs, DB plan codes, field names (efast.dol.gov blocks scripts) | K |
| SBA small-business search (D3) | ToS for automated collection of contact emails | Includes emails, so terms matter |
| Assessors (E1) | Per-county terms; AZ/WA/KY commercial-purpose rules; confidentiality flags | Legal variance |
| Data-broker / CCPA (§2.2) | Current CA Delete Act/DROP obligations; whether any lead sharing counts as a "sale" | Legal, K MEDIUM |
| FINRA 2210 private-placement comms | Filing and content rules for 506(c) emails | Covered by the compliance researcher |
| State campaign finance (X2) | None: excluded by policy | — |

---

## 9. Sources

Checked live this session (HIGH):
- SEC Insider Transactions Data Sets: https://www.sec.gov/data-research/sec-markets-data/insider-transactions-data-sets (doc PDF `https://www.sec.gov/files/insider_transactions_readme.pdf`)
- SEC Form D Data Sets: https://www.sec.gov/data-research/sec-markets-data/form-d-data-sets (doc `https://www.sec.gov/files/Form_D.pdf`; 2026q3 zip downloaded and counted)
- SEC Form 13F Data Sets: https://www.sec.gov/data-research/sec-markets-data/form-13f-data-sets
- SEC RIA/ERA monthly data: https://www.sec.gov/data-research/sec-markets-data/information-about-registered-investment-advisers-exempt-reporting-advisers
- SEC Form ADV archive: https://www.sec.gov/foia/docs/form-adv-archive-data.htm
- SEC EDGAR APIs (submissions, frames, bulk): https://www.sec.gov/search-filings/edgar-application-programming-interfaces
- SEC Accessing EDGAR Data (10 req/s, User-Agent): https://www.sec.gov/search-filings/edgar-search-assistance/accessing-edgar-data
- EDGAR full-text search endpoint: https://efts.sec.gov/LATEST/search-index (live queries for 144, 13D, 13G, 4, 8-K, DEFM14A, S-1)
- Sample Form 144 XML: https://www.sec.gov/Archives/edgar/data/1654126/000197640826000969/primary_doc.xml
- Sample Schedule 13D XML: https://www.sec.gov/Archives/edgar/data/2106572/000210657226000008/primary_doc.xml
- XBRL frames, ecd taxonomy: https://data.sec.gov/api/xbrl/frames/ecd/PeoTotalCompAmt/USD/CY2024.json
- SEC Securities Act Rules C&DIs (256.23, 256.29–256.36): https://www.sec.gov/rules-regulations/staff-guidance/compliance-disclosure-interpretations/securities-act-rules
- Citizen VC no-action letter (Aug 6, 2015): https://www.sec.gov/divisions/corpfin/cf-noaction/2015/citizen-vc-inc-080615-502.htm
- IRS Form 990 Series Downloads: https://www.irs.gov/charities-non-profits/form-990-series-downloads
- IRS EO BMF: https://www.irs.gov/charities-non-profits/exempt-organizations-business-master-file-extract-eo-bmf (`eo_ct.csv` downloaded and counted)

Checked live in the second pass (HIGH):
- NPPES NPI Registry API: https://npiregistry.cms.hhs.gov/api/?version=2.1 (fields, limit 200, skip cap 1000 tested)
- FINRA Terms of Use: https://www.finra.org/terms-of-use
- 11 CFR 104.15 via eCFR API: https://www.ecfr.gov/api/versioner/v1/full/2026-11-01/title-11.xml?part=104&section=104.15
- FTC Early Termination Notices: https://www.ftc.gov/legal-library/browse/early-termination-notices
- USAspending Award Search API: https://api.usaspending.gov/api/v2/search/spending_by_award/
- NYS Attorney Registrations: https://data.ny.gov/resource/eqw2-r5nb.json
- NY Active Corporations: https://data.ny.gov/resource/n9v6-gdp6.json
- NY Active Real Estate Brokers: https://data.ny.gov/resource/9twf-9yig.json
- CT Business Registry - Principals: https://data.ct.gov/resource/ka36-64k6.json
- CT State Licenses and Credentials: https://data.ct.gov/resource/ngch-56tr.json
- CT Real Estate Sales 2001-2024: https://data.ct.gov/resource/5mzw-sjtu.json
- FAA ReleasableAircraft.zip (HTTP 403 to a declared scripted UA): https://registry.faa.gov/database/ReleasableAircraft.zip
- EFAST2 (HTTP 403, Akamai): https://www.efast.dol.gov/

From web search this session (MEDIUM):
- FEC, Sale or use of contributor information: https://www.fec.gov/updates/sale-or-use-contributor-information
- 11 CFR 104.15: https://www.law.cornell.edu/cfr/text/11/104.15
- FEC v. Legi-Tech (case text): https://cetient.com/case/1467689/federal-election-commission-v-legi-tech-inc
- CMS NPPES Data Dissemination: https://www.cms.gov/medicare/regulations-guidance/administrative-simplification/data-dissemination
- NPPES NPI Files: https://download.cms.gov/nppes/NPI_Files.html
- NPPES data dictionary (authorized official fields): https://docs.bcbi.brown.edu/codiac-for-health/ursa-ri/datasets/national-plan-and-provider-enumeration-system-nppes/data-dictionary
- NPI API wrapper docs (200/request, API v2.1): https://docs.ropensci.org/npi
- data.gov Form D catalog: https://catalog.data.gov/dataset/form-d-data-sets
- data.gov Form ADV catalog: https://catalog.data.gov/dataset/form-adv-data-2005-present

Training knowledge, not re-checked (LOW–MEDIUM; each is flagged K above): CMS Open Payments, Medicare PUFs, CMS All Owners/CHOW, FAA file layout and airmen download, DOL Form 5500 bulk datasets, USCG NVDC/PSIX, SBA PPP/7(a) FOIA, USAspending, SAM.gov, SBA small-business search, Federal Register API, FR Y-6/NIC, ProPublica API, state SOS/license/assessor portals, NYC ACRIS, franchise registries, DPPA, CAN-SPAM §7704(b), state data-broker laws, CCPA thresholds, RCW 42.56.070(8), A.R.S. §39-121.03.
