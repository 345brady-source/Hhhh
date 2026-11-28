# IB Desk Lead Sources: Free U.S. Public Data Catalogue

**Desk:** Investment banking (sell-side M&A, capital raises, recapitalizations, special situations)
**Segments:** Lower middle market (LMM, $5–50M revenue, founder/family succession), middle market (MM, $50–500M, PE-backed recaps/add-ons), growth-stage raisers, distressed/special situations
**Researched:** 2026-11-28
**Overall confidence:** MEDIUM-HIGH for SEC sources (tested live in this session), MEDIUM for most federal datasets, LOW-MEDIUM for state, court and commercial-web sources

> **How this was verified.** SEC endpoints were called live from this session. I ran EDGAR full-text-search (FTS) counts, downloaded and opened the Form D, Crowdfunding, Reg A, BDC and Exempt Reporting Adviser bulk files, and read their columns. The `warn-scraper` and `juriscraper` packages were pulled from PyPI and inspected. Every other host (CourtListener, data.sba.gov, dol.gov, cms.gov, usaspending.gov and so on) was **blocked by this session's network policy**, and the shared web-search budget ran out partway through. So non-SEC claims rest on web-search snippets of official pages (MEDIUM) or on training knowledge (LOW; marked as such). Before building each connector, re-check every LOW item against the live site.

**Column legend used in all catalogue tables**
- **Auto** = automation difficulty. 1 = documented bulk file or API with no key. 2 = free key, or a CSV with quirks. 3 = HTML/PDF parsing or messy entity strings. 4 = split across states or courts, logins, PDFs. 5 = paid, captcha'd or blocked by terms of service (ToS), so manual only.
- **Pri** = build priority. P1 = first IB connector phase. P2 = second wave. P3 = opportunistic. X = do not automate (ToS or legal risk).
- **Conf** = confidence in the facts in that row (H/M/L).

---

## 1. Key Findings (read this first)

1. **SEC data is the fastest route to value.** One host, a documented rate limit of 10 req/s with a declared User-Agent (verified), structured bulk files, and the `tools/form_d_prospects.py` client already works against it. Four SEC products cover three of the four IB segments:
   - **Form D quarterly data sets (growth).** Verified: they include `REVENUERANGE`, `YEAROFINC_VALUE_ENTERED`, `RELATEDPERSONS` and `RECIPIENTS` (placement agents). A Form D with **no sales-compensation recipient** is a company raising without a broker-dealer, which is the IB desk's direct opening as placement agent.
   - **EDGAR FTS distress queries (public small-cap special situations).** Verified live counts for 2026 YTD: about 1,700 10-Ks with "substantial doubt" + "going concern", 571 NT 10-Ks, about 1,100 8-Ks mentioning "strategic alternatives", 245 8-K Item 3.01 delisting notices in Oct–Nov alone, 121 SC 13E3 going-private filings.
   - **BDC Data Sets with a Schedule of Investments (SOI) table (PE-backed MM, and stressed credits).** Verified: monthly. The August 2026 file has **169 BDCs and 186,668 holding rows**, with borrower name, industry, lien type, spread, maturity, cost and fair value. About **5,000 positions are marked below 80% of cost** (cost >$1M), a ready-made list of stressed sponsor-backed companies. This is the best free list of sponsor-backed middle-market companies that exists.
   - **Monthly Investment Adviser / Exempt Reporting Adviser files (the PE firm universe).** Verified: the ERA file alone has 6,848 firms with "Total number of PE funds", "Total Gross Assets of Private Funds", phone and website.
2. **CourtListener is no longer a free bulk API.** Per Free Law Project's May 2026 membership change (reported by third parties; MEDIUM), the free tier is about 5 requests/min, 50/hour and 125/day, and commercial use needs a separate agreement. Build bankruptcy detection on the **PACER court RSS feeds** instead: free, `https://ecf.{court}.uscourts.gov/cgi-bin/rss_outside.pl`, parsed by Free Law Project's BSD-licensed `juriscraper.pacer.rss_feeds`. Pull documents only when needed; PACER fees are waived if usage stays at or under $30 a quarter (verified).
3. **WARN notices are a solved scraping problem.** Big Local News `warn-scraper` v1.2.143 (Apache-2.0, verified) covers **41 jurisdictions**: AK AL AZ CA CO CT DC DE FL GA HI IA ID IL IN KS KY LA MD ME MI MO MT NE NJ NM NY OH OK OR PA RI SC SD TN TX UT VA VT WA WI. It is missing AR, MA, MN, MS, NV, NH, NC, ND, WV and WY.
4. **Size estimation has to be triangulated.** No free source gives private-company revenue directly, apart from Form C, Reg A, HCRIS cost reports and a few Texas tax-receipt datasets. The reliable free headcount anchors are:
   - PPP `JobsReported` (2020–21)
   - OSHA 300A `annual_average_employees` and `total_hours_worked` (verified fields)
   - Form 5500 participant counts
   - FMCSA drivers and power units
   - CMS group member counts
   - Form C `CURRENTEMPLOYEES` and Reg A `FULLTIMEEMPLOYEES` (verified)

   Revenue = employees × revenue per employee for the industry (NAICS), from Census SUSB/Economic Census.
5. **Owner age is the hardest signal to get, and the most valuable.** The best free proxies are original professional-license issue dates (CSLB, TDLR, state boards), the medical-school graduation year in the CMS clinicians file, and the first-registration year of company officers in FINRA and IAPD. Next come entity formation dates in SOS files and domain or Wayback first-seen dates. Voter files carry dates of birth but have legal restrictions on commercial use; exclude them from v1.
6. **Several sources are shared with the alt-finance desk.** UCC liens (MCA stacking for alt-fin; **private-credit agent UCC-1s for LBO detection** for IB), PPP and SBA 7(a) loans. Build them once in the connector framework and score them per desk.

---

## 2. Catalogue: SEC EDGAR (growth, public special situations, sponsor data)

| # | Source | IB signal | Access / endpoint | Cost | Update | Key fields | Terms / limits | Auto | Pri | Conf |
|---|--------|-----------|-------------------|------|--------|-----------|----------------|------|-----|------|
| S1 | **EDGAR Full-Text Search** | Any phrase in any filing since 2001: distress language, "strategic alternatives", "forbearance", "receiver", "exploring a sale" | `GET https://efts.sec.gov/LATEST/search-index?q="phrase"&forms=10-K&dateRange=custom&startdt=YYYY-MM-DD&enddt=…&from=N` (100 hits/page; reused in `form_d_prospects.py`) | Free | Real time (filings appear within minutes) | `_source`: ciks, display_names (with ticker), file_date, form, adsh, sics, biz_states, biz_locations, inc_states, **items** (8-K item numbers, e.g. `["3.01","9.01"]`, verified) | 10 req/s, declared User-Agent `Company contact@domain` (verified SEC policy). Undocumented API; slice date ranges to stay under the ~10k hit ceiling (LOW: the ceiling is inferred) | 1 | P1 | H |
| S2 | **Form D quarterly data sets** | Growth raises by operating companies (not funds); raising without a placement agent | `https://www.sec.gov/data-research/sec-markets-data/form-d-data-sets`, e.g. `/files/datastandardsinnovation/data/form-d-data-sets/2026q3_d.zip` (3.6 MB) | Free | Quarterly (plus real time via S1) | ISSUERS (name, address, **phone**, jurisdiction, entity type, `YEAROFINC_*`), OFFERING (`INDUSTRYGROUPTYPE`, `REVENUERANGE`, `TOTALOFFERINGAMOUNT`, `TOTALAMOUNTSOLD`, `TOTALREMAINING`, `SALE_DATE`, `TOTALNUMBERALREADYINVESTED`, sales commission and finder fees), **RELATEDPERSONS** (executives, directors, promoters), **RECIPIENTS** (broker-dealers paid) | Public domain | 1 | P1 | H |
| S3 | **Form D, real time** (existing tool) | Same, daily | `tools/form_d_prospects.py`: FTS, then `data.sec.gov/submissions/CIK##########.json`, then `primary_doc.xml` | Free | Daily | As above, plus filing history and website | Same as S1 | 1 | P1 | H |
| S4 | **Crowdfunding (Form C / C-U / C-AR) data sets** | Small growth raisers with *audited or reviewed financials and headcount*; C-AR annual reports show traction | `https://www.sec.gov/data-research/sec-markets-data/crowdfunding-offerings-data-sets` (`2026q3_cf.zip`) | Free | Quarterly; about 196 Form C filings in Oct–Nov 2026, 743 C-AR filings YTD (verified) | FORM_C_DISCLOSURE: **`CURRENTEMPLOYEES`, `REVENUEMOSTRECENTFISCALYEAR`, `NETINCOME…`, `TOTALASSET…`, `SHORTTERMDEBT…`, `LONGTERMDEBT…`** (verified); issuer info; intermediary (funding portal) | Public domain | 1 | P2 | H |
| S5 | **Reg A (Form 1-A / 1-K / 1-Z) data sets** | Tier 1/2 raisers ($5–75M), often consumer brands and real estate; 1-Z exit reports | `https://www.sec.gov/data-research/sec-markets-data/regulation-data-sets` (`2026q3_rega.zip`) | Free | Quarterly; 349 Form 1-A YTD (verified) | REG_A_ISSUER_INFO: `TOTALREVENUES`, `NETINCOME`, `TOTALASSETS`, `TOTALLIABILITIES`; REG_A_EMPLOYEES_INFO: `FULLTIMEEMPLOYEES`, `PARTTIMEEMPLOYEES`; offering amounts (verified) | Public domain | 1 | P2 | H |
| S6 | **8-K event screens** | Item 1.01/2.01 (acquisitions by public acquirers of private targets, i.e. buyer intelligence); Item 2.04 (acceleration events, i.e. distress); Item 3.01 (delisting / listing-standard failure); Item 5.02 (CEO/CFO departures); 1.03 (bankruptcy or receivership) | S1 with `forms=8-K` and phrase or `items` post-filter; also the EDGAR "latest filings" Atom feed `https://www.sec.gov/cgi-bin/browse-edgar?action=getcurrent&type=8-K&output=atom` (LOW: format from memory) | Free | Real time | items[], sics, state | As S1 | 1 | P1 | H |
| S7 | **10-K / 10-Q "going concern"** | Distressed public small caps (recap, sale, rescue financing) | S1: `q="substantial doubt" "going concern"&forms=10-K,10-Q`; about 1,700 10-Ks YTD 2026 (verified) | Free | Real time; peaks Feb–Apr | Filing text; use XBRL (S10) for revenue and debt | As S1 | 1 | P1 | H |
| S8 | **NT 10-K / NT 10-Q late filers** | Late filing often means audit, liquidity or restatement trouble | S1 `forms=NT%2010-K` (571 in 2026 YTD, verified) | Free | Real time | Reason narrative (Part III) | As S1 | 1 | P1 | H |
| S9 | **Delisting and deregistration** | Form 25-NSE (180 in Oct–Nov 2026, verified); Form 15 (go dark); SC 13E3 (going private, 121 YTD); SCHEDULE 13D (activists, 834 in Oct–Nov) | S1 `forms=25-NSE`, `forms=SC%2013E3`, `forms=SCHEDULE%2013D`. **Note: 13D is now indexed as `SCHEDULE 13D`; `SC 13D` returns 0 for new filings (verified).** The form code for Form 15 needs checking (`15-12G` errored) | Free | Real time | Filer and subject company, ticker | As S1 | 1 | P1 | H |
| S10 | **XBRL APIs** (`companyfacts`, `frames`) | Size and leverage for public small caps (screen revenue $5–500M) | `https://data.sec.gov/api/xbrl/frames/us-gaap/Revenues/USD/CY2025.json` (2,269 filers, verified); `https://data.sec.gov/api/xbrl/companyfacts/CIK##########.json` | Free | Daily | Revenue, debt, cash, shares | As S1 | 1 | P1 | H |
| S11 | **Financial Statement (and Notes) data sets** | Bulk version of S10 for screening every 10-K/10-Q | `https://www.sec.gov/data-research/sec-markets-data/financial-statement-data-sets` | Free | Monthly/quarterly | SUB/NUM/TAG/PRE | Public domain | 1 | P2 | H |
| S12 | **BDC Data Sets: SOI table** (the best free PE-backed MM source) | Sponsor-backed borrowers. Cost vs fair value marks give stressed credits, a recap angle. Maturity dates give refinancing and exit pressure | `https://www.sec.gov/data-research/sec-markets-data/bdc-data-sets`, monthly zip (e.g. `2026_08_bdc.zip`, 78 MB) with `soi.tsv` | Free | **Monthly**; quarter-end months are heavy (Aug 2026: 169 BDCs, 186,668 rows; Oct 2026: 4 BDCs) | `Investment, Identifier Axis` (borrower name and instrument string), `Industry Sector Axis`, `Investment Type Axis` (first lien, second lien, equity), `Investment Interest Rate`, `Basis Spread`, **`Investment Maturity Date`**, **Principal, Cost, Fair Value**, % of net assets, Issuer Affiliation (controlled or affiliated) (verified readme and columns) | Public domain. The identifier strings are messy and inconsistent across BDCs (the SEC's June 2025 staff note flags tagging errors) | 3 | P1 | H |
| S13 | **Form N-PORT data sets** | Private-credit interval and closed-end fund holdings; adds more borrowers beyond the BDCs | `https://www.sec.gov/data-research/sec-markets-data/form-n-port-data-sets` (`2026q3_nport.zip`) | Free | Quarterly | Holding name, LEI where present, value, asset category, fair-value level | Public domain; the files are large | 2 | P3 | H |
| S14 | **Registered Adviser and ERA monthly files** (PE firm universe) | Every SEC-registered and exempt-reporting PE/VC firm, with phone and website (feeds the portfolio crawler P6) | `https://www.sec.gov/data-research/sec-markets-data/information-about-registered-investment-advisers-exempt-reporting-advisers` (e.g. `ia11022026-exempt.zip`, `ia110226-registered.zip`) | Free | Monthly | 171 columns (ERA file, verified): legal name, phone, **website**, offices, `Total number of PE funds`, VC funds, `Total Gross Assets of Private Funds`, `Count of Private Funds - 7B(1)`, latest ADV filing date | Public domain | 1 | P1 | H |
| S15 | **Form ADV full data and IAPD** | Schedule D 7.B.(1) per fund: fund name, type, gross asset value, number of owners, auditors, *Form D file number* (links to fund vintage) | Before 2025: CSV zips at `https://www.sec.gov/foia-services/frequently-requested-documents/form-adv-data` (verified). 2025 onward: `https://adviserinfo.sec.gov/adv` (verified pointer). Paid shortcut: sec-api.io 7.B.(1) endpoint | Free | Monthly (IAPD) | 7.B.(1) has about 46 attributes per fund (per sec-api docs) | Public domain. Bulk delivery of 2025+ Schedule D on IAPD is unverified (LOW) | 3 | P2 | M |
| S16 | **Form D for PE funds = fund vintage** | Date of first sale of "Pooled Investment Fund / Private Equity" gives the vintage year. Investment period about 5 years, so portfolio exits typically come 4–7 years after each deal | S2/S3 filtered `INVESTMENTFUNDTYPE='Private Equity Fund'` | Free | Quarterly / daily | `SALE_DATE`, fund name and number (`fund_number()` already exists in the tool) | Public domain | 1 | P1 | H |
| S17 | **Small-cap "strategic alternatives" and sale-process 8-Ks** | Company publicly running a sale process: pitch buy-side or fairness-opinion services, or find out whether a banker is already engaged | S1 phrase set: "strategic alternatives", "exploring a sale", "retained … financial advisor", "special committee" | Free | Real time | — | As S1 | 1 | P1 | H |
| S18 | **13F holdings** | Low value for private targets; marginal use for spotting micro-caps with concentrated holders | `forms=13F-HR` | Free | Quarterly | Holdings | Public domain | 2 | P3 | H |

---

## 3. Catalogue: Distressed and Special Situations

| # | Source | Signal | Access / endpoint | Cost | Update | Key fields | Terms / limits | Auto | Pri | Conf |
|---|--------|--------|-------------------|------|--------|-----------|----------------|------|-----|------|
| D1 | **PACER bankruptcy court RSS feeds** | New Chapter 11/7 petitions and first-day motions (363 sales, DIP, bid procedures) | `https://ecf.{court}.uscourts.gov/cgi-bin/rss_outside.pl` for each of the ~90 bankruptcy courts (e.g. `deb`, `txsb`, `njb`, `nysb`, `flsb`). Parse with `juriscraper.pacer.rss_feeds` (BSD-2, verified on PyPI v4.0.6) | **Free** (the feed). Docket and document clicks cost $0.10/page, capped at $3 per document; **waived when ≤$30 per quarter** (verified) | Every few minutes; some feeds keep only the last 100 entries or 24 h, so poll every 15–30 min | Case number, title, docket text (e.g. "Voluntary Petition (Chapter 11)"), entry type, links | Feeds vary in what they include, and some courts have no feed (juriscraper lists exceptions). Opening documents needs a PACER login | 3 | P1 | M |
| D2 | **PACER Case Locator (PCL) API** | Nationwide daily sweep: every Chapter 11 filed yesterday | PCL batch search API (`pcl.uscourts.gov`, LOW: exact path) | $0.10 per results page; inside the $30/quarter waiver if kept small | Daily | Case, chapter, filed date, court | PACER account required | 2 | P2 | L |
| D3 | **CourtListener / RECAP** | Federal dockets that others have bought; search alerts and webhooks | `https://www.courtlistener.com/api/rest/v4/search/?type=r`, `/docket-alerts/`, webhooks | **Free tier cut in May 2026 to about 5/min, 50/h, 125/day; memberships from about $10/mo; commercial use needs an agreement** (MEDIUM, third-party summaries of the Free Law Project announcement) | Real time | Docket entries, parties, documents | Membership terms forbid commercial products without an agreement | 2 | P3 | M |
| D4 | **Claims-agent case sites** | Every large/middle-market Ch.11. Free first-day declarations state revenue, headcount, capital structure and the lenders | Kroll `restructuring.ra.kroll.com`, Stretto `cases.stretto.com`, Epiq `dm.epiq11.com`, Omni `omniagentsolutions.com`, Verita (ex-KCC) `veritaglobal.net`, Donlin Recano, BMC | Free | Daily | Debtor, petition date, court, case docs | Site ToS vary; crawl politely and keep only metadata (LOW) | 3 | P2 | L |
| D5 | **WARN Act notices** (41 jurisdictions) | Plant closings and mass layoffs: distress, restructuring, carve-outs | `pip install warn-scraper` (Apache-2.0, v1.2.143, Mar 2026, verified); fill the 10 missing states by hand | Free | Daily–weekly per state | Company, location, date, employees affected, closure vs layoff | State sites are public records; the tool is open source | 2 | P1 | H |
| D6 | **UCC liens: private-credit agent watchlist** (shared with alt-fin) | A UCC-1 naming a direct lender "as agent" (Golub, Antares, Twin Brook, Churchill, Monroe, Audax, Blue Owl, Ares, Comvest, Deerpath, Maranon, Brightwood…) means a sponsor-backed LBO; the filing date is roughly the deal date. A UCC-3 termination plus a new agent means a refinancing or recap | State SOS UCC search portals plus the bulk files where they exist (see the alt-fin research). Filter by secured-party name | Free search; some states sell bulk | Daily per state | Debtor, secured party, file date, lapse date, amendments | Per-state ToS | 4 | P1 | M |
| D7 | **Federal and state tax liens, judgments** | Liquidity stress | NFTLs are filed with the state SOS (entities) or the county recorder; state tax warrants (e.g. CA FTB and CDTFA "Top 500" delinquent lists, other state delinquent lists) | Free | Weekly–monthly | Debtor, amount, date | Per state | 4 | P2 | L |
| D8 | **SBA 7(a)/504 FOIA loan data** | `LoanStatus` CHGOFF / PIF / EXEMPT (active), charge-off date and amount, lender, jobs supported, franchise code, NAICS | `https://data.sba.gov/dataset/7-a-504-foia`: CSVs split by fiscal-year range (e.g. "FOIA - 7(a) (FY2020-Present) asof 260331.csv") plus a data dictionary | Free | **Quarterly** (verified) | Borrower name and address, amount, approval date, term, lender, status, charge-off | Public. A charge-off is *past* distress, so use it as a negative or special-situations flag | 1 | P2 | M |
| D9 | **SEC enforcement receiverships list** | Court receivers selling businesses or assets | SEC.gov > Enforcement & Litigation > Receiverships (menu entry verified) | Free | Ad hoc | Entity, receiver | Public | 3 | P3 | M |
| D10 | **State court receiverships and ABCs** | Receiverships and assignments for the benefit of creditors (CA ABCs never reach a court) | State e-court portals, newspaper legal notices, state press-association public-notice sites | Free–low | Varies | Debtor, receiver, sale notice | Many court portals prohibit scraping | 5 | P3 | L |
| D11 | **MSRB EMMA** | Municipal *conduit borrowers* in distress: senior living (CCRCs), nonprofit hospitals, charter schools, private colleges (payment defaults, reserve draws, forbearance event notices) | `https://emma.msrb.org`, free web, plus "My EMMA" alerts; bulk feeds are paid MSRB subscriptions | Free (web); paid (feeds) | Real time | Obligor, CUSIP, event notices | Web ToS limits automated bulk use (LOW) | 4 | P3 | L |
| D12 | **CMS Special Focus Facilities and star ratings** | Distressed nursing homes (operator-change and sale candidates) | CMS nursing home quality data on data.cms.gov | Free | Monthly | CCN, provider, ratings | Public | 2 | P3 | L |
| D13 | **FMCSA authority revocations and insurance lapses** | Trucking distress (insurance cancelled, then authority revoked) | FMCSA L&I `li-public.fmcsa.dot.gov` plus the census file (see L12) | Free | Daily | DOT/MC number, action, date | Public | 3 | P3 | L |
| D14 | **DOL enforcement** (OSHA, WHD back wages, EBSA) | Large wage-hour judgments or serious OSHA penalties; EBSA delinquent-filer and late-contribution cases | `https://enforcedata.dol.gov` data catalog (bulk CSV) | Free | Weekly | Establishment, penalties, back wages, `nr_in_estab` (employees at site; field name LOW) | Public | 2 | P3 | M |
| D15 | **FDA warning letters, recalls** | Regulatory distress for food, device and pharma manufacturers | FDA warning-letter page; openFDA `https://api.fda.gov` (enforcement endpoints) | Free | Weekly | Firm, date, issue | Public | 2 | P3 | M |
| D16 | **State admin dissolution / franchise-tax forfeiture** | Entity stopped filing: either distress or a dormant shell | From SOS bulk status fields (L1); TX Comptroller franchise-tax status; CA "FTB Suspended" status | Free | Monthly | Status, date | Public | 3 | P3 | M |
| D17 | **Form 5500 Schedule SB/MB** | Underfunded defined-benefit pensions are a hidden liability that forces sales or restructurings | L4 datasets (Schedule SB tables) | Free | Monthly | Funding target, assets, contributions | Public | 2 | P3 | M |

**Subchapter V note (LOW).** The small-business debt limit reverted to about $3M after the June 2024 sunset and is inflation-adjusted, so verify the current figure. Subchapter V cases are LMM companies under stress, and they are the realistic size range for a small broker-dealer's restructuring practice and 363-buyer outreach.

---

## 4. Catalogue: PE-Backed / Sponsor Intelligence (MM recaps, add-ons, exits)

| # | Source | Signal | Access / endpoint | Cost | Update | Key fields | Terms / limits | Auto | Pri | Conf |
|---|--------|--------|-------------------|------|--------|-----------|----------------|------|-----|------|
| P1 | **BDC SOI** (= S12) | Portfolio company plus lender plus marks | see S12 | Free | Monthly | see S12 | — | 3 | P1 | H |
| P2 | **ADV / ERA monthly files** (= S14) | The universe of PE sponsors, with website and phone | see S14 | Free | Monthly | see S14 | — | 1 | P1 | H |
| P3 | **Fund vintages via Form D** (= S16) | Fund age, hence exit pressure. Funds 6+ years old are in harvest mode | see S16 | Free | Quarterly | — | — | 1 | P1 | H |
| P4 | **HSR early termination notices** | Deals above the HSR threshold (about $126M in 2025, adjusted every February; verify the 2026 figure). Both parties are named. ET resumed Feb 2025, and a grant is public (verified via law-firm commentary) | FTC "Early Termination Notices" list, `https://www.ftc.gov/legal-library/browse/early-termination-notices` (URL path LOW) | Free | Daily | Acquiring and acquired party, date | Public; only about 29% of ET requests were granted in FY2025 (verified), so coverage is partial | 2 | P2 | M |
| P5 | **Press-release wires (M&A categories)** | Platform acquisitions ("X Capital acquires Y"), add-ons, recaps, "minority growth investment" | GlobeNewswire M&A subject feed: `https://www.globenewswire.com/RssFeed/subjectcode/27-Mergers%20And%20Acquisitions/feedTitle/GlobeNewswire%20-%20Mergers%20And%20Acquisitions` (MEDIUM; Atom variant `/AtomFeed/…`). PR Newswire category page `…/news-releases/financial-services-latest-news/acquisitions-mergers-and-takeovers-list/` (an official RSS feed for it is unconfirmed) plus the `https://www.prnewswire.com/rss/` index. Business Wire headline RSS, filterable by keyword (`businesswire.com/help/feed-options`, verified) | Free | Real time (~20/day on PRN M&A per a third party) | Headline, date, link; extract sponsor, target and deal type with Claude | Headline use is fine; full-text republication is not. Store the link plus extracted facts | 2 | P1 | M |
| P6 | **PE firm portfolio-page crawler** | Current vs realized holdings, investment dates, add-on lists, platform theses ("seeking add-ons in HVAC in TX") | Seed URLs from S14 `Website Address`; crawl `/portfolio`, `/companies`, `/investments` | Free | Weekly | Company, sector, status, date, deal-team partner | robots.txt and per-host throttle (project rule) | 3 | P1 | M |
| P7 | **State and municipal pension PE reports** | GP, fund, **vintage year**, commitment, IRR: thousands of funds with vintages. Board minutes show new commitments (funds raising now) | CalPERS PE fund performance, CalSTRS, WSIB quarterly PE report, Oregon OPERF, TRS Texas, Florida SBA, NY Common, PSERS, MN SBI (all publish PDF/HTML; URLs LOW) | Free | Quarterly | GP, fund, vintage, commitment, multiple | Public records | 3 | P2 | M |
| P8 | **8-K Item 2.01 by public acquirers** | Strategic buyers' appetite; private targets they bought | S1 / S6 | Free | Real time | — | — | 1 | P2 | H |
| P9 | **GLEIF LEI and Level 2 relationships** | Parent-child ownership chains ("HoldCo of PE fund") for entity resolution | `https://api.gleif.org/api/v1/lei-records` plus the golden-copy bulk files (CC0) | Free | Daily | LEI, legal name, address, direct and ultimate parent | CC0 licence (LOW-MEDIUM) | 1 | P3 | M |
| P10 | **CMS ownership files** (SNF, hospice, HHA, hospital, FQHC, RHC "All Owners") | Healthcare providers owned by PE, flagged directly | data.cms.gov, e.g. "Skilled Nursing Facility All Owners" (monthly snapshots; dictionary has **`Owner – Private Equity Company Flag`**, REIT flag, owner type I/O; verified) | Free | Monthly | Enrollment ID, owner name, role, % ownership, PE flag, association date | Public. GAO warns the PE flag is incomplete (verified) | 1 | P2 | M |
| P11 | **Form D related persons on operating-company Form Ds** | A PE partner listed as a director means sponsor-backed; a raise means add-on equity | S2 RELATEDPERSONS joined to S14 firm names | Free | Quarterly | Name, relationship | — | 2 | P2 | H |
| P12 | **UCC private-credit agent UCC-1s** (= D6) | LBO date and lender | — | — | — | — | — | 4 | P1 | M |

**How the PE pipeline fits together.** S14 gives the sponsors. P6 crawls their portfolios. P1 (BDC lender, maturity, marks), D6 (UCC date) and P5 (deal announcement date) date each holding. S16/P7 give the fund vintage. The output is a list of **portfolio companies held 4–7 years by sponsors whose funds are 6+ years old**: exit, recap and continuation-vehicle candidates. Pitch the **sponsor deal partner**, not the company. The same crawl yields **active platform theses**, which feed add-on matching against the LMM universe (Section 5). A cold email that says "we have a likely buyer" is the strongest hook to a founder.

---

## 5. Catalogue: Lower Middle Market Universe (who exists, how big, how old)

| # | Source | Signal | Access / endpoint | Cost | Update | Key fields | Terms / limits | Auto | Pri | Conf |
|---|--------|--------|-------------------|------|--------|-----------|----------------|------|-----|------|
| L1 | **State SOS business registries (bulk)** | Formation date (age), officers and managers, registered agent, status | **FL Sunbiz**: free daily and quarterly corporate files incl. **officer names/addresses** (`https://dos.fl.gov/sunbiz/other-services/data-downloads/`; SFTP with public credentials; 10 split files; verified). **CT**: free extract on data.ct.gov (verified). **CO**: Colorado Information Marketplace business-entity datasets (verified that they exist). NY (data.ny.gov "Active Corporations"), OR (data.oregon.gov "Active Businesses"), IA (data.iowa.gov): exist per training (LOW). Paid bulk: IN $9,500 + monthly, OK $500 master, CT subscription $3,000/yr, GA FTP subscription, MN by request (verified) | Free (FL, CT, CO…); paid elsewhere | Daily (FL) to monthly | Entity number, name, type, **filing (formation) date**, status, principal and mailing address, RA, **officers/managers with titles** (FL), annual report dates | Public records; FL downloads "as is". Some states restrict commercial solicitation use of lists (check per state) | 2 (FL) – 4 | P1 (FL, CT, CO) | M |
| L2 | **PPP loan data (FOIA)** | 2020–21 headcount and payroll; NAICS; business type; lender | `https://data.sba.gov/dataset/ppp-foia`: CSV ">$150K" plus up-to-$150K files plus dictionary (latest release dated 30 Sep 2024 per search) | Free | Static (final) | `BorrowerName/Address`, `NAICSCode`, **`JobsReported`**, **`CurrentApprovalAmount`**, `BusinessAgeDescription`, `BusinessType`, `LoanStatus`, `ForgivenessAmount`, `OriginatingLender`, `ProcessingMethod` (PPS = second draw) | Public. The July 2020 release redacted names under $150K; later releases are reported to include all names (MEDIUM, check the file) | 1 | P1 | M |
| L3 | **SBA 7(a)/504 loans** (= D8) | Established borrowers, franchisees (franchise code), lender relationships; older loans mean a long-tenured owner | see D8 | Free | Quarterly | — | — | 1 | P2 | M |
| L4 | **Form 5500 / 5500-SF datasets** (DOL EBSA) | **Participant counts ≈ employees**, plan assets, ESOP flag, sponsor EIN, NAICS business code, sponsor phone, **signer name (often the owner)**, plan effective date (≈ company age), DB plan funding | `https://www.dol.gov/agencies/ebsa/about-ebsa/our-activities/public-disclosure/foia/form-5500-datasets` (CSV by year, plus layouts; tables `F_5500_[yr]`, `F_5500_SF_[yr]`, schedules joined on `ACK_ID`; verified). Search UI at efast.dol.gov | Free | **Monthly** for 2009+ (verified) | Sponsor name, EIN, address, phone, business code, participants (start and end of year, active), assets, plan type codes (**2O ESOP, 2P leveraged ESOP, 2Q S-corp ESOP**; per NCEO, verified), administrator, signer names and dates (field names LOW) | Public | 2 | P1 | M |
| L5 | **OSHA ITA establishment data (Form 300A)** | **Establishment headcount and hours** for firms with ≥20 employees in designated industries (≥250 in all covered industries) | OSHA "Establishment-Specific Injury and Illness Data" CSVs (URL LOW; data dictionary verified) | Free | Annual (submitted by 2 March for the prior year) | Establishment name, company name, address, NAICS, **`annual_average_employees`**, **`total_hours_worked`**, size class, EIN (recent years; LOW) | Public | 1 | P1 | M |
| L6 | **H-1B LCA and PERM disclosure** (DOL OFLC) | Hiring of skilled workers (growth). **PERM has employer headcount and year commenced business** (LOW field names) | `https://www.dol.gov/agencies/eta/foreign-labor/performance` (quarterly XLSX plus record layouts; verified) | Free | Quarterly | Employer name, address, NAICS, job, wages, worksite; PERM: employee count, year established | Public; layouts changed in FY2020 (verified) | 2 | P2 | M |
| L7 | **USCIS H-1B Employer Data Hub** | Approvals per employer per year | uscis.gov H-1B Employer Data Hub (CSV) | Free | Annual | Employer, city, state, NAICS, approvals | Public | 1 | P3 | L |
| L8 | **USAspending.gov** | Government contractors: obligation totals (a revenue floor), recompete dates, set-aside status, parent | `https://api.usaspending.gov/api/v2/search/spending_by_award/` (POST, **no key**); Award Data Archive bulk | Free | Daily | Recipient name, **UEI**, parent UEI, NAICS, PSC, amounts, period of performance, place of performance | Public (LOW-MEDIUM: from training, not reachable here) | 1 | P1 | M |
| L9 | **SAM.gov Entity and Contract Awards APIs** | Registration date and **entity start date** (age), small-business types (woman-owned, veteran, 8(a)), NAICS | Entity Management API `https://open.gsa.gov/api/entity-api/`; Entity Extracts API; Contract Awards API (replaced the **FPDS ATOM feed; FPDS ezSearch decommissioned 24 Feb 2026**; verified) | Free key | Daily / monthly extract | UEI, legal name, start date, NAICS, business types, POC (public extract limited) | **10 requests/day for non-federal users with no role; 1,000/day with a SAM role** (verified). Use the monthly extract file instead of per-entity calls | 2 | P2 | M |
| L10 | **SBA Small Business Search (successor to DSBS)** | Self-reported profiles: contact person, **email**, year established, capabilities | `search.certifications.sba.gov` (LOW) | Free | Live | Name, contact, email, NAICS, year established, certifications | Check ToS for automated use | 3 | P3 | L |
| L11 | **Franchise Disclosure Documents (FDD)** | **Item 20 lists every franchisee** (name, address, phone), including those who left. Multi-unit franchisees (10–100+ units) are LMM/MM sell-side targets. Item 21 has franchisor financials | CA DFPI Docqnet (`docqnet.dfpi.ca.gov`), WI DFI franchise search, MN CARDS (`cards.commerce.state.mn.us`); free PDFs (LOW-MEDIUM) | Free | Annual per brand (renewals Apr–May) | Franchisee entity, contact person, units, location | Public filings; PDF table parsing is hard | 4 | P2 | M |
| L12 | **FMCSA Company Census File** | Trucking and logistics by **fleet size (power units, drivers)**; MCS-150 mileage; registration date (age); officer names; email (LOW) | `https://data.transportation.gov/api/v3/views/az4n-8mr2/export.csv?accessType=DOWNLOAD` (verified) | Free | **Daily** (verified) | DOT number, legal and DBA name, address, phone, power units, drivers, carrier operation, added date, MCS-150 date and mileage, company officers (LOW) | Public; excludes shipper-only and HMSP entities (verified) | 1 | P1 | M |
| L13 | **State contractor and trade licensing boards** | Roll-up verticals (HVAC, plumbing, electrical, roofing, landscaping, pest, fire and security): **original license date = owner tenure**, classifications, bonds, workers' comp | **CA CSLB** Data Portal "Master List": License Master, **Personnel** (officers and RMOs) and **Workers' Comp** files (WC exemption = no employees; verified). **TX TDLR**: daily CSV license files (`tdlr.texas.gov/licensesearch/licfile.asp`; verified). FL DBPR public licensee downloads (LOW). Plus 47 other states' boards | Free (custom CSLB extracts about $245, from an old form) | Daily (TDLR), periodic (CSLB) | License number, business name, address, phone, classification, **issue date**, expiry, status, personnel names and titles, WC carrier | Public records; some states restrict solicitation use | 2 | P1 (CA, TX) | M |
| L14 | **Healthcare: NPPES NPI registry** | Every practice (dental, PT, dermatology, home health…; veterinarians are not in NPPES): **authorized official name, title, phone**, taxonomy, enumeration date | API `https://npiregistry.cms.hhs.gov/api/?version=2.1` (≤200 per call) plus the monthly full file at `download.cms.gov/nppes/NPI_Files.html` (LOW-MEDIUM) | Free | Weekly / monthly | NPI, org name, address, taxonomy, AO name/title/phone, enumeration and last-update dates | Public | 1 | P1 | M |
| L15 | **CMS Doctors and Clinicians national file** | **Group size (`num_org_mem`)**, org PAC ID, and **clinician graduation year** (owner-age proxy) | data.cms.gov provider-data "Doctors and Clinicians National Downloadable File" (field names LOW) | Free | Monthly | NPI, PAC IDs, group name, members, specialty, grad year, address | Public | 1 | P1 | L |
| L16 | **CMS HCRIS cost reports** | **Actual revenue, expenses and FTEs** for hospitals, SNFs, HHAs, hospices, RHC/FQHC, ESRD | CMS Cost Reports public-use files (LOW URL) | Free | Quarterly | Total and net patient revenue, costs, FTEs, beds | Public; complex worksheet structure | 3 | P2 | M |
| L17 | **CMS provider utilization and payments** | Medicare revenue per provider/organization (a revenue floor for practices) | data.cms.gov "Medicare Physician & Other Practitioners: by Provider" | Free | Annual | NPI, services, payments | Public | 1 | P3 | M |
| L18 | **EPA ECHO** | Facilities (manufacturing, waste, chemicals); permit counts are an operating-scale proxy; violations are distress | ECHO Exporter bulk ZIP plus REST `https://echodata.epa.gov/echo/` | Free | Weekly | FRS ID, facility, NAICS/SIC, permits, inspections, penalties | Public | 1 | P2 | M |
| L19 | **USDA establishment lists** | Food processors (FSIS Meat/Poultry/Egg directory), organic operations (Organic Integrity DB), PACA produce dealers | fsis.usda.gov MPI directory (CSV), organic.ams.usda.gov/integrity | Free | Monthly | Establishment, address, activities, size category (FSIS) | Public | 1 | P3 | M |
| L20 | **TTB permittees / ATF FFL lists** | Breweries, wineries, distilleries (a craft-beverage roll-up niche); firearms manufacturers and dealers | ttb.gov FOIA permittee lists (weekly); atf.gov FFL listing (monthly) | Free | Weekly / monthly | Permit, owner, address | Public | 1 | P3 | M |
| L21 | **MSHA mine and employment data** | Aggregates and quarries (a roll-up niche): **average employees and hours by operator per quarter** | MSHA Open Government Data (`arlweb.msha.gov/OpenGovernmentData`) | Free | Weekly | Mine ID, operator, controller, employees, hours | Public | 1 | P3 | M |
| L22 | **FDIC BankFind / FFIEC call reports** | Community-bank M&A (if the desk covers FIG): assets, capital, earnings, CEO | `https://banks.data.fdic.gov/api/` (no key) | Free | Quarterly | Cert, name, assets, ROA, holding company | Public | 1 | P3 | M |
| L23 | **RIA M&A targets** (from S14 registered file plus IAPD) | Wealth-management roll-up is a top MM sector: AUM, employees, owners (Schedule A), owner's first registration year (age) | S14 registered file; IAPD individual pages | Free | Monthly | AUM, employees, clients, Schedule A owners | Public | 2 | P2 | M |
| L24 | **Texas Comptroller open data** | **Direct revenue**: Mixed Beverage Gross Receipts (bars and restaurants, monthly), Hotel Occupancy Tax receipts (hotels, quarterly); Active Sales Tax Permit holders with outlet start dates (age) | data.texas.gov (dataset IDs LOW) | Free | Monthly / quarterly | Taxpayer, location, receipts, permit dates | Public | 1 | P2 | M |
| L25 | **Inc. 5000 and regional fast-growth lists** | Self-reported revenue, growth, founded year, headcount | inc.com/inc5000 (annual, August); business-journal lists (mostly paywalled) | Free (web) | Annual | Revenue band, growth %, founded, employees, city | Inc. ToS restrict scraping: manual import only (LOW) | 5 | X/P3 | L |
| L26 | **Industry associations and trade-show exhibitors** | Vertical universes (e.g. ACCA for HVAC, NAW for distribution, PMMI for packaging) | Exhibitor directories on Map Your Show / a2z / Swapcard event sites; member directories | Free | Per event | Company, booth, website, sometimes contact | ToS vary; many directories are members-only | 3–4 | P3 | L |
| L27 | **Google Places API** | Location count (multi-site operators), review count (a volume proxy), website, phone | Places API (New) | Free monthly allowance per SKU since the March 2025 pricing change, then paid (LOW-MEDIUM) | Live | Name, address, phone, website, rating, reviews | **ToS forbid caching Places content (place_id excepted) and building databases**: use only for live enrichment of known leads | 2 | P3 | L |
| L28 | **BBB profiles** | "Business started" year, **owner and management names**, complaints | bbb.org | Free (web) | — | Start date, principal contacts | ToS prohibit scraping: manual lookups only (LOW) | 5 | X | L |
| L29 | **Chamber of Commerce directories** | Local universe with category | ChamberMaster/GrowthZone public `/list/` pages | Free | — | Name, category, website, phone | ToS vary | 3 | P3 | L |
| L30 | **Business-for-sale listings** (BizBuySell, BizQuest, DealStream) | The owner has *already* decided to sell. Most listings are anonymized (no company name), so the value lies in market comps (asking multiples by industry) and in brokers as referral partners | Web | Free | Daily | Industry, location, asking price, cash flow, revenue, broker | ToS prohibit automated access (LOW): manual / comps only | 5 | X | L |
| L31 | **ESOP companies** (from L4) | Leveraged ESOPs are repurchase-obligation and refinancing candidates; S-corp ESOPs; companies considering ESOP-vs-PE sell-side | L4 plan codes 2O/2P/2Q | Free | Monthly | — | — | 2 | P2 | M |

---

## 6. Catalogue: Growth-Stage Raisers

| # | Source | Signal | Access / endpoint | Cost | Update | Key fields | Terms / limits | Auto | Pri | Conf |
|---|--------|--------|-------------------|------|--------|-----------|----------------|------|-----|------|
| G1 | **Form D, operating companies** (S2/S3) | About 1,700 non-fund Form Ds a month (4,702 total minus 2,983 pooled funds, Nov 1–27 2026, verified). Only about 3% disclose revenue between $1M and $100M (Q3 2026: 183 of 5,465 non-fund filings; 4,082 chose "Decline to Disclose"; verified) | see S2 | Free | Daily | `TOTALREMAINING` > 0 means still raising. An empty **RECIPIENTS** means no placement agent | — | 1 | P1 | H |
| G2 | **Form C / Reg A** (S4/S5) | Smaller raisers with financials | — | Free | Quarterly | — | — | 1 | P2 | H |
| G3 | **SBIR/STTR awards** | Federally validated tech; Phase II ($1–2M) companies often raise next | sbir.gov awards bulk CSV export; `api.www.sbir.gov/public/api/…` (**the API was reported "under maintenance" in June 2026**; MEDIUM) | Free | Bulk lags weeks to months | Firm, UEI, agency, phase, amount, year, PI, women/HUBZone flags | Public | 2 | P2 | M |
| G4 | **NIH RePORTER** | Biotech and medtech companies with NIH SBIR or grants | `https://api.reporter.nih.gov/v2/projects/search` (POST, no key; about 1 req/s; LOW) | Free | Weekly | Org, award, amount, PI, dates | Public | 1 | P3 | M |
| G5 | **NSF Awards API** | Deep-tech SBIR (NSF Seed Fund) | `https://api.nsf.gov/services/v1/awards.json` (LOW) | Free | Daily | Awardee, amount, dates | Public | 1 | P3 | M |
| G6 | **USPTO Open Data Portal** (patents, assignments, trademarks) | IP velocity; **patent assignments recorded as "security agreement"** (lender liens on IP, i.e. venture debt or distress); trademark filings (new product lines) | `https://data.uspto.gov`. **PatentsView migrated to the ODP on 20 Mar 2026; ODP APIs need a key tied to a USPTO.gov account with MFA** (verified). Bulk downloads need no key (verified) | Free | Weekly | Assignee/owner, filing dates, conveyance type, CPC | Public | 2 | P3 | M |
| G7 | **Company ATS job boards** | Job-posting growth (headcount growth) | Public JSON endpoints: Greenhouse `boards-api.greenhouse.io/v1/boards/{token}/jobs`, Lever `api.lever.co/v0/postings/{company}?mode=json`, Ashby `api.ashbyhq.com/posting-api/job-board/{name}`, plus schema.org `JobPosting` on careers pages (LOW) | Free | Daily | Title, dept, location, posted date | Endpoints are published for embedding. **Do not scrape Indeed or LinkedIn** (project excludes LinkedIn) | 2 | P2 | M |
| G8 | **Accelerator and VC portfolio pages** | Companies backed by seed funds and raising Series A/B (crawl from S14 VC firms) | P6 crawler with VC seeds | Free | Weekly | Company, stage | robots.txt | 3 | P3 | L |
| G9 | **Crunchbase (free tier)** | Funding rounds | Web; the free API tier is very limited or deprecated (LOW) | Free (limited) | — | — | ToS prohibit scraping | 5 | X | L |

---

## 7. Enrichment Signals (website and domain)

| # | Source | Use | Access | Cost | Auto | Pri | Conf |
|---|--------|-----|--------|------|------|-----|------|
| E1 | **RDAP domain registration** | Domain creation date gives a lower bound on business age; pre-2000 domains point to a long-tenured owner | `https://rdap.org/domain/{domain}` (redirects to the registry RDAP) | Free | 1 | P1 | M |
| E2 | **Wayback Machine CDX** | First-capture year; site staleness (last redesign) | `http://web.archive.org/cdx/search/cdx?url={domain}&output=json&limit=1&fl=timestamp` | Free (be polite) | 1 | P2 | M |
| E3 | **Own-site crawl** (project crawler) | "Since 19xx", "founded in", "third generation", team-page roster, stale © year, careers count, locations count | Project crawler | Free | 2 | P1 | H (design) |
| E4 | **Common Crawl index** | Find team, about and careers pages at scale without hitting sites | `index.commoncrawl.org` | Free | 2 | P3 | M |
| E5 | **Tranco list** | A rough traffic-rank proxy for size | tranco-list.eu daily list | Free | 1 | P3 | M |

---

## 8. Paid Alternatives (out of scope for v1; for later plug-ins)

Prices are LOW confidence (quote-based, not verified this session).

| Vendor | What it adds over the free stack | Typical cost (LOW) |
|--------|----------------------------------|--------------------|
| **Grata** | Private-company search built from web crawls, with employee and revenue estimates, ownership (founder / PE) and conference lists | Quote; five figures a year |
| **SourceScrub** | Conference and association lists, plus headcount and growth for founder-owned LMM companies | Quote; five figures a year |
| **PitchBook** | PE holdings, hold periods, fund vintages, deal comps (replaces P1/P3/P6/P7 work) | Quote; about $20–30K+ per seat per year |
| **Inven** | AI company discovery with ownership and size estimates; cheaper Grata alternative | Quote |
| Axial | LMM deal marketplace (buyers and advisors); the advisor side is a listing channel, not data | Membership |
| Octus (Reorg), Debtwire, BankruptcyData | Distressed news, first-day summaries, pre-filing chatter | Quote; high |
| PacerPro, PacerMonitor, UniCourt, Docket Alarm | Federal and state docket alerts with entity matching | $–$$ per month |
| OpenCorporates | Normalized SOS data for 50 states plus officers (commercial licence) | Quote |
| D&B Hoovers, Data Axle, ZoomInfo | Firmographics (revenue and employee estimates), contacts | Quote |
| CourtListener commercial | High-volume RECAP API | Agreement |

---

## 9. Estimating Size From Free Data

### 9.1 Employees (pick the best available anchor, then cross-check)

| Anchor | How | Quality | Notes |
|--------|-----|---------|-------|
| OSHA 300A | `annual_average_employees` per establishment. Sum all of a company's establishments, or use FTE = `total_hours_worked / 2,000` | **High** (audited-ish, annual) | Only ≥20-employee firms in designated industries (≥250 elsewhere), so absence means nothing. Verified fields |
| Form 5500 | Active participants at end of year ≈ 70–95% of W-2 headcount (eligibility rules exclude new, part-time and union staff). Full 5500 with an audit = ≥100 participants; 5500-SF = <100 | **High** for firms with plans | Many LMM firms have a 401(k). The EIN is the best join key in the free stack |
| PPP `JobsReported` | Headcount in 2020/21, self-reported | Medium (5–6 years stale) | Apply a growth factor from job postings or OSHA trend |
| PPP loan amount → payroll | First draw = 2.5 × average monthly payroll (compensation capped at $100k per employee). **Annual payroll ≈ loan × 4.8**; for NAICS 72 second draws at 3.5×, annual payroll ≈ loan × 3.43. Headcount ≈ payroll / NAICS average wage (QCEW/SUSB) | Medium | A capped loan understates high-wage firms. PPP rules: standard SBA program terms (MEDIUM) |
| FMCSA | `drivers` and `power units` (trucking firm headcount ≈ drivers × 1.2–1.4 including office staff) | High for trucking | Daily file |
| CMS DAC | `num_org_mem` (clinicians in the group) × about 4–6 staff per clinician for total headcount (LOW heuristic) | Medium | Practice-size anchor |
| Form C / Reg A | `CURRENTEMPLOYEES`, `FULLTIMEEMPLOYEES` | High (as filed) | Verified fields |
| PERM | Employer employee count (as filed on ETA-9089) | Medium | Field name LOW |
| CSLB WC file | Exempt from workers' comp ⇒ 0 employees (exclude) | High (negative filter) | Verified that the file exists |
| Website | Team-page headcount, location count, open roles. Open roles ≈ 3–8% of headcount for a steady-state firm (LOW heuristic) | Low–Medium | From the project crawler |

### 9.2 Revenue

1. **Direct, when available (use first):** Form C/Reg A revenue, HCRIS net patient revenue, Texas mixed-beverage and hotel receipts, Form D `REVENUERANGE` (rarely disclosed), XBRL for public companies, and the Claude-extracted first-day declaration for bankruptcies.
2. **Floors:** USAspending obligations for the trailing 12 months (federal revenue ≤ total revenue); CMS Medicare payments.
3. **Modelled:** `Revenue ≈ employees × RPE(NAICS-6, size class)`, where RPE is receipts per employee from the Census **Statistics of U.S. Businesses / 2022 Economic Census** tables (receipts by NAICS and employment-size class; MEDIUM). Store the RPE table once (a few thousand rows) and refresh it every 5 years.
4. **Modelled from payroll:** `Revenue ≈ annual payroll / (payroll ÷ receipts ratio for the NAICS)` from the same SUSB tables. Rough heuristics if the table is missing (LOW): professional and skilled services 30–45%, construction trades 20–30%, manufacturing 12–20%, wholesale distribution 5–10%, trucking 30–35%.
5. **Fleet:** revenue for an asset-based trucking company ≈ power units × $180–250K a year (LOW heuristic).
6. **Combine:** take the median of the available estimates and store a range (low, high) plus the number of anchors. Mark "in band" for LMM if the range overlaps $5–50M **and** at least 2 anchors agree within ±50%.

### 9.3 Middle market (PE-backed) size from BDC data
- Sum the first-lien plus second-lien principal across all BDCs holding the same borrower for total sponsor debt (the BDC share of a club deal is a lower bound).
- **EBITDA ≈ total debt / 5** (typical MM leverage 4–6×; LOW heuristic). Enterprise value ≈ EBITDA × 10–12×. Revenue ≈ EBITDA / margin for the sector.
- Loan origination ≈ maturity − 5 to 7 years (term loans), which approximates the LBO date when no UCC or press-release date exists.

---

## 10. Estimating Founder Age and Succession Likelihood

### 10.1 Business-age signals (strong, cheap)
| Signal | Source | Rule |
|--------|--------|------|
| Entity formation date | L1 SOS | Age = today − filing date. **Caveat:** re-domiciled or converted entities (e.g. an S-corp formed later for an old business) reset the date. Take the *earliest* of all the dates below |
| Original license issue date | L13 CSLB/TDLR/state boards | Age of the qualifying individual's license gives owner tenure |
| FMCSA added date / MCS-150 first filing | L12 | Carrier age |
| Plan effective date | L4 Form 5500 | The 401(k) started at least that many years ago |
| Domain creation / first Wayback capture | E1/E2 | Lower bound |
| "Since 19xx / founded in / family-owned since" | E3 crawl | Regex plus Claude extraction, with evidence stored |
| PPP `BusinessAgeDescription` | L2 | Only separates more vs less than 2 years: weak |
| SBA loan history | L3 | A 7(a) loan 10–20 years ago means a long-tenured owner |

### 10.2 Owner-age proxies (use ranges, never point estimates)
| Proxy | Source | Birth-year estimate |
|-------|--------|---------------------|
| Professional license first issued | State boards (contractor, dental, CPA, PE engineer, pharmacy, vet) | license year − 25 (range −23 to −32) |
| Medical/dental school graduation year | CMS DAC file (field LOW) | grad year − 26 (±3) |
| First FINRA/IA registration year | IAPD/BrokerCheck (RIA owners) | first year − 23 (±4) |
| Company founded by the current officer | SOS officer = founder, and the formation date is 25+ years ago | founding year − 30 (±8) |
| Team-page bio text | E3 ("graduated from X in 1984", "40 years in the industry") | Claude extraction with evidence |
| Voter files (DOB) | Some states sell or publish them | **Exclude in v1**: many states restrict commercial or solicitation use. Legal review needed |

### 10.3 Succession signals from websites and registries
- **Positive (likely external sale):** founder holds every officer title (President/Secretary/Treasurer); unchanged officer list in annual reports for 15+ years; no "VP"/"COO"/"General Manager" under the founder; no family member with the same surname in leadership; the founder's tenure is 25+ years; stale website (old © year, no HTTPS, no recent news); flat or no hiring; the founder appears in "retired/semi-retired" language.
- **Negative (internal succession likely, lower score):** a second-generation family member with the same surname as President/COO ("& Sons", "third-generation"); a recent ESOP (L31); recent PE investment (P10, P11, D6); a recent SBA "change of ownership" loan or new SOS officers (it just sold).
- **Base rate:** about half of employer-business owners are 55 or older (Census Annual Business Survey; MEDIUM-LOW, cite before use). Weight industries with older owner bases (trades, distribution, manufacturing, insurance agencies, accounting).

---

## 11. Top 15 Sources to Build First

Ranked by (signal value × segments served × contact yield) ÷ build effort. Sources 1–5 are all on SEC and DOL/SBA bulk files: few hosts, no ToS problems, structured.

| Rank | Source (IDs) | Segments | Why first | Effort |
|------|--------------|----------|-----------|--------|
| 1 | **SEC Form D operating-company connector** (S2, S3, G1), extending `form_d_prospects.py` | Growth | Code exists. Adds the "no placement agent" and "still raising" flags; officers come from RELATEDPERSONS | S |
| 2 | **EDGAR FTS distress and special-situations screens** (S6–S9, S17) plus XBRL sizing (S10) | Distressed, public special situations | One generic "saved query" connector covers about 10 signals; verified counts are worth working | S |
| 3 | **BDC SOI monthly loader plus borrower normalizer** (S12/P1) | PE-backed MM, stressed credits | The best free PE-holdings list; marks and maturities give timing | M (entity-string parsing) |
| 4 | **ADV/ERA monthly sponsor universe** (S14/P2) plus **PE portfolio crawler** (P6) | PE-backed, add-on buyers | Sponsors are both clients and the source of buyers; the crawl seeds come from the ADV website field | M |
| 5 | **PPP FOIA loader** (L2) | LMM universe and size | About 1M rows over $150K with headcount, NAICS and address in one static file | S |
| 6 | **Form 5500 loader** (L4, L31, D17) | LMM size, ESOP, owner name | EIN, participants, signer and plan age; monthly refresh | M |
| 7 | **PACER bankruptcy RSS poller** (D1, juriscraper) plus claims-agent metadata (D4) | Distressed | Free real-time Ch.11 detection now that CourtListener is throttled | M |
| 8 | **WARN connector** (D5, warn-scraper) | Distressed | Off-the-shelf 41-state coverage | S |
| 9 | **Florida Sunbiz bulk SOS** (L1), then CT and CO | LMM age and officers | Free daily files with officers: the template for other states | M |
| 10 | **UCC secured-party watchlists** (D6/P12), shared with alt-fin | PE-backed (LBO date), distressed | One connector, two desks; private-credit agents identify LBOs | L (per state) |
| 11 | **OSHA ITA 300A** (L5) | LMM / MM size | Best free establishment headcount | S |
| 12 | **CSLB + TDLR licensing** (L13) | LMM roll-up trades, owner tenure | Daily or periodic CSVs with issue dates and personnel | S–M |
| 13 | **CMS healthcare pack**: NPPES, DAC, All Owners, HCRIS (L14–L16, P10) | LMM healthcare roll-ups, PE-owned providers | Authorized-official contacts, group size, PE flags, actual revenue | M |
| 14 | **FMCSA Company Census** (L12) | LMM logistics | Daily CSV, fleet-size sizing | S |
| 15 | **USAspending contractors** (L8) plus SBIR bulk (G3) | LMM gov-con, growth | No-key API; recompete timing; federal revenue floor | S |

**Next wave (P2):** press-release M&A feeds (P5), HSR ET (P4), pension vintage reports (P7), FDD Item 20 franchisees (L11), SBA 7(a)/504 (D8/L3), Texas Comptroller receipts (L24), RIA targets (L23), H-1B/PERM (L6), SAM extract (L9), Reg A/Form C (S4/S5), ATS job boards (G7), EPA ECHO (L18), RDAP/Wayback enrichment (E1/E2).

---

## 12. Scoring Models (one per IB sub-segment)

All scores run 0–100, are explainable (store each component, its value and its evidence URL), and are routed to one IB sub-campaign. Hard filters run first.

### 12.1 LMM Succession / Sell-Side (founder-owned, $5–50M)
**Hard filters:** U.S.; independent (no PE flag, PE-related person, private-credit UCC, ESOP or public parent); active status; not in bankruptcy (route those to 12.4); no change of ownership in the last 5 years.

| Component | Points | Rule |
|-----------|--------|------|
| Size fit | 25 | Revenue range overlaps $5–50M with ≥2 agreeing anchors = 25; 1 anchor = 12 |
| Business age | 15 | ≥30 y = 15; 20–29 = 10; 12–19 = 4 |
| Owner age estimate | 20 | Midpoint ≥65 = 20; 58–64 = 15; 52–57 = 6; unknown = 5 |
| No visible successor | 10 | Founder holds all titles / no second-generation family member / no COO = 10 |
| Sector demand | 15 | On the active PE add-on thesis list from P6 = 15; on the static roll-up list (HVAC/plumbing/electrical, dental, vet, PT, insurance agency, accounting/CPA, IT MSP, landscaping, pest, specialty distribution, niche manufacturing, home health, trucking/3PL) = 10 |
| Contactability | 10 | Owner name plus a verified email = 10; name only = 4 |
| Momentum | 5 | Hiring up, or a new location in the last 12 months |
| Penalties | −10 / −20 | Distress flags −10 (dual-route); recent sale or new officers −20 |

**Tiering:** ≥70 = A (personalized sequence citing a buyer thesis); 55–69 = B; under 55 = nurture or none.

### 12.2 MM PE-Backed: Exit, Recap or Continuation (target = sponsor deal partner)
**Hard filters:** the company appears in P1/P6/P10/D6 with an identifiable sponsor; implied EBITDA ≥ $5M.

| Component | Points | Rule |
|-----------|--------|------|
| Hold period | 30 | 4–7 years since platform acquisition = 30; 3–4 or 7–9 = 15 |
| Fund age | 15 | Holding fund vintage ≥6 years (P3/P7) = 15; 4–5 = 8 |
| Credit pressure | 20 | FV/cost < 0.9, PIK toggled, maturity ≤ 24 months, or a forbearance or amend-and-extend = 20 (recap or refinancing angle) |
| Size fit | 15 | Implied EBITDA $5–50M = 15 |
| Add-on cadence | 10 | ≥2 add-ons announced (a platform that is "built" and ready to sell) |
| Contactability | 10 | Deal-partner name and email from the sponsor site |

### 12.3 Growth Capital Raise (placement-agent opportunity)
**Hard filters:** operating company (not a pooled fund, which goes to the HNW/sponsor tools); U.S.; offering ≥ $3M; filed within 120 days, or a Form C/Reg A within 180 days.

| Component | Points | Rule |
|-----------|--------|------|
| Still raising | 20 | `TOTALREMAINING` > 0 or an indefinite offering |
| No placement agent | 15 | RECIPIENTS empty and sales commission $0 |
| Traction | 15 | Revenue range $1–25M, or Form C revenue ≥ $1M, or ≥10 employees |
| Non-dilutive validation | 10 | SBIR Phase II, NIH or NSF award in the last 3 years |
| Hiring growth | 10 | ATS open roles up ≥20% quarter on quarter |
| Repeat issuer | 10 | ≥2 prior Form Ds (an institutional-style round cadence) |
| IP activity | 5 | Patent or trademark filings in the last 24 months |
| Investors so far | 5 | `TOTALNUMBERALREADYINVESTED` ≥ 5 |
| Penalty | −15 | Going-concern language, or an SPV/platform name (regexes already exist) |

**Compliance note:** placement-agent outreach is a broker-dealer communication, so it uses principal-approved templates only (FINRA 2210).

### 12.4 Distressed / Special Situations
**Hard filters:** a size proxy for liabilities or revenue of ≥ $5M (go up to about $250M for this desk); signal date ≤ 90 days.

| Component | Points | Rule |
|-----------|--------|------|
| Signal severity | 25 | Ch.11 filed / forbearance / acceleration (8-K 2.04) = 25; going concern / NT 10-K / delisting / BDC FV < 0.8 = 18; WARN closure = 15; tax lien + ≥3 MCA UCCs = 12 |
| Independent signal count | 20 | ≥3 = 20; 2 = 12 |
| Recency | 20 | ≤14 days = 20; ≤30 = 14; ≤90 = 6 |
| Actionability | 15 | Pre-filing (advisory, rescue capital, sale) = 15. Post-filing, the debtor usually already has a banker, so the score reflects buyer-side or 363-bidder outreach = 8 |
| Size fit | 10 | In range |
| Contactability | 10 | CEO/CFO named (first-day declaration or 8-K signatory) with an email |

### 12.5 Add-On Matching (sell-side hook for 12.1)
For each active platform thesis from P6/P5 (sector NAICS set, geography, size band), match the LMM universe: NAICS overlap × distance ≤ radius × size within the band. Attach the match ("a sponsor-backed HVAC platform is acquiring in North Texas") as a personalization slot in a principal-approved template. **Never name the sponsor without the sponsor's consent.**

---

## 13. Cross-Cutting Constraints and Pitfalls (for PITFALLS / requirements)

1. **Entity resolution is the core engineering problem.** There is no shared key across sources. The EIN exists only in Form 5500 (and possibly OSHA ITA). The UEI exists in USAspending/SAM; NPI/PAC in CMS; DOT in FMCSA; CIK in SEC. Build a resolver on normalized legal name + address + phone + website domain, keep every candidate match with a confidence score, and never merge silently.
2. **BDC borrower strings are inconsistent** ("Acme Holdings, LLC | First lien term loan…" vs "Acme Buyer Inc."). Normalize with rules, then Claude extraction, and keep the raw string.
3. **Stale anchors.** PPP data is from 2020–21. Use it to place a company in a size band, not for precise sizing.
4. **CourtListener's free API is throttled** (May 2026). Do not design the bankruptcy connector around it.
5. **SAM API is limited to 10 requests/day** without a role. Use the extract files.
6. **USPTO ODP needs an MFA account for API keys**; prefer the bulk files.
7. **ToS-blocked sources** (BBB, BizBuySell, Inc., Crunchbase, LinkedIn, Indeed, Google Places caching): manual or live enrichment only, logged as such. Record the provenance of every field (project rule).
8. **Commercial-use restrictions on some state lists** (licensing and voter data). Keep a per-source "permitted use" field and block outreach from sources marked solicitation-restricted.
9. **SEC rate limit and User-Agent.** 10 req/s with a declared contact (verified). The existing `get()` helper keeps under it. Bulk files cut request volume sharply, so prefer them.
10. **The 8-K/13D form-code drift** (`SCHEDULE 13D` replaced `SC 13D`) shows that form codes change. Keep connector query definitions in config, not code, so the Claude operator panel can edit them.

---

## 14. Gaps and Open Questions (phase-specific research flags)

- **Not verified live (network-blocked):** exact URLs and field names for OSHA ITA downloads, NPPES/DAC fields (`num_org_mem`, grad year), PERM employee-count field names, USAspending endpoints, the Texas Comptroller dataset IDs, the HSR ET page path, pension-report URLs, claims-agent sites and the SBA SBS search. Re-verify in the phase that builds each connector.
- **Schedule D 7.B.(1) for 2025+:** is it downloadable in bulk from IAPD, or only per adviser? This decides whether fund-level data is free in bulk.
- **PPP small-loan names:** confirm that the latest files contain borrower names for loans under $150K.
- **UCC bulk availability by state** is covered by the alt-finance research; the IB desk needs only secured-party name filters on top.
- **State-by-state SOS bulk coverage** beyond FL/CT/CO/IN/OK/GA/MN (verified): needs a 50-state matrix in a dedicated phase.
- **Voter-file and owner-DOB use:** a legal review is needed before any use.
- **Paid-tool pricing** (Grata, SourceScrub, PitchBook, Inven) was not verified; get quotes if v2 adds them.

---

## 15. Sources

**Verified live in this session (HIGH):**
- SEC EDGAR full-text search API (`efts.sec.gov/LATEST/search-index`): queries run 2026-11-28 for going concern, NT 10-K, 8-K strategic alternatives, Item 3.01, 25-NSE, SC 13E3, SCHEDULE 13D, forbearance, Form C, C-AR, 1-A, D
- [SEC Form D Data Sets](https://www.sec.gov/data-research/sec-markets-data/form-d-data-sets): 2026q3 zip opened; ISSUERS/OFFERING/RELATEDPERSONS/RECIPIENTS columns read
- [SEC Crowdfunding Offerings Data Sets](https://www.sec.gov/data-research/sec-markets-data/crowdfunding-offerings-data-sets): FORM_C_DISCLOSURE columns read
- [SEC Regulation A Data Sets](https://www.sec.gov/data-research/sec-markets-data/regulation-data-sets): ISSUER_INFO and EMPLOYEES_INFO columns read
- [SEC BDC Data Sets](https://www.sec.gov/data-research/sec-markets-data/bdc-data-sets) and [BDC readme](https://www.sec.gov/files/bdc_readme.pdf): SOI table profiled (Aug and Oct 2026)
- [SEC Information About Registered Investment Advisers and Exempt Reporting Advisers](https://www.sec.gov/data-research/sec-markets-data/information-about-registered-investment-advisers-exempt-reporting-advisers): ERA Nov 2026 file opened (6,848 rows, 171 columns)
- [SEC Form ADV Data](https://www.sec.gov/foia-services/frequently-requested-documents/form-adv-data) (2025+ data on adviserinfo.sec.gov/adv)
- [SEC Form N-PORT Data Sets](https://www.sec.gov/data-research/sec-markets-data/form-n-port-data-sets), [Financial Statement Data Sets](https://www.sec.gov/data-research/sec-markets-data/financial-statement-data-sets)
- [SEC Accessing EDGAR Data: fair access 10 req/s and User-Agent](https://www.sec.gov/search-filings/edgar-search-assistance/accessing-edgar-data)
- SEC XBRL frames API: `data.sec.gov/api/xbrl/frames/us-gaap/Revenues/USD/CY2025.json`
- [warn-scraper on PyPI](https://pypi.org/project/warn-scraper/) v1.2.143 wheel inspected (41 state modules, Apache-2.0); [docs](https://github.com/biglocalnews/warn-scraper/blob/main/docs/index.rst)
- [juriscraper on PyPI](https://pypi.org/project/juriscraper/) v4.0.6 wheel inspected (`pacer/rss_feeds.py`, `list_of_creditors.py`, `claims_register.py`; BSD-2-Clause)

**From web search of official or primary pages (MEDIUM):**
- [PACER pricing FAQ](https://pacer.uscourts.gov/help/faqs/pricing) ($0.10/page, $3 cap, $30/quarter waiver); [PACER RSS FAQ](https://pacer.gov/announcements/general/rssnews.html); [NH District RSS info sheet](https://www.nhd.uscourts.gov/sites/default/files/pdf/RSS_Feed_Info_Sheet_.pdf)
- [Free Law Project: API included in memberships (2026-05-07)](https://free.law/2026/05/07/api-included-in-memberships/); [vaquill.ai CourtListener API guide](https://www.vaquill.ai/blog/how-to-use-courtlistener-api) (tier numbers, third party)
- [SBA 7(a) & 504 FOIA](https://data.sba.gov/dataset/7a-504-foia); [SBA PPP FOIA](https://data.sba.gov/en/dataset/ppp-foia)
- [DOL EBSA Form 5500 Datasets](https://www.dol.gov/agencies/ebsa/about-ebsa/our-activities/public-disclosure/foia/form-5500-datasets); [Form 5500 Datasets Guide](https://www.dol.gov/sites/default/files/ebsa/about-ebsa/our-activities/public-disclosure/foia/form-5500-datasets-guide.pdf); [NCEO ESOP counting methodology](https://nceo.org/articles/methodology-counting-esops)
- [OSHA ITA Data Dictionary](https://www.osha.gov/sites/default/files/ITA_Data_Dictionary.pdf); [OSHA ITA CSV documentation](https://www.osha.gov/injuryreporting/osha_ita-estab-and-summary-csv-documentation_revised.pdf)
- [DOL OFLC Performance Data](https://www.dol.gov/agencies/eta/foreign-labor/performance)
- [FMCSA Company Census File (catalog)](https://catalog.data.gov/dataset/company-census-file); [FMCSA Open Data Program](https://www.fmcsa.dot.gov/registration/fmcsa-data-dissemination-program)
- [GSA Entity API](https://open.gsa.gov/api/entity-api); [SAM Entity Extracts API](https://open.gsa.gov/api/sam-entity-extracts-api); [Contract Awards API](https://open.gsa.gov/api/contract-awards/); [FPDS.gov decommissions Feb 24 2026](https://content.govdelivery.com/accounts/USGSA/bulletins/408f942)
- [USPTO: PatentsView migrating to ODP March 20](https://www.uspto.gov/subscription-center/2026/patentsview-migrating-uspto-open-data-portal-march-20); [PatentsView legacy API end notice](https://patentsview.org/data-in-action/support-legacy-api-end-february-2025-switch-patentsearch-api-now); [ODP API catalog](https://catalog.data.gov/dataset/open-data-portal-odp-api-version-2-3)
- [SBIR.gov awards](https://www.sbir.gov/awards); [SBIR API firm docs](https://www.sbir.gov/api/company); [Grantsights note on API maintenance](https://grantsights.com/blog/sbir-phase-1-winners-award-history)
- [CMS SNF All Owners data dictionary (2026-07)](https://data.cms.gov/sites/default/files/2026-07/SNF_All_Owners_Data_Dictionary.pdf); [CMS ownership fact sheet](https://www.cms.gov/newsroom/fact-sheets/disclosures-ownership-additional-disclosable-parties-information-skilled-nursing-facilities-nursing); [GAO on PE in nursing homes](https://www.gao.gov/assets/870/861564.pdf)
- [Florida Sunbiz Data Downloads](https://dos.fl.gov/sunbiz/other-services/data-downloads/), [Quarterly](https://dos.fl.gov/sunbiz/other-services/data-downloads/quarterly-data), [Daily](https://dos.fl.gov/sunbiz/other-services/data-downloads/daily-data/)
- [CT Bulk Data & Images](https://portal.ct.gov/SOTS/Business-Services/Bulk-Data-and-Images); [Colorado Information Marketplace](https://coloradosos.gov/pubs/info_center/COinfoMarket.html); [Indiana bulk data](https://inbiz.in.gov/Inbiz/BulkDataServices/Index); [Oklahoma bulk orders](https://oklahoma.gov/sos/businesses/business-services/bulk-orders.html); [Georgia bulk corporations data](https://georgia.gov/bulk-corporations-data); [Minnesota business data](https://www.sos.mn.gov/business-liens/business-liens-data/business-data-available/)
- [TDLR license data files](https://www.tdlr.texas.gov/licensesearch/licfile.asp); [CSLB Master List / Data Portal](https://www.cslb.ca.gov/OnlineServices/DataPortal/ContractorList); [CSLB License Master record layout](https://WWW.CSLB.CA.GOV/Resources/FormsAndApplications/License_Master_Record_Layout_LBL780J1.pdf)
- [Skadden: latest annual HSR report](https://www.skadden.com/insights/publications/2026/08/latest-annual-hsr-report); [AAF: early terminations](https://www.americanactionforum.org/insight/hsr-report-showed-early-terminations-are-almost-back/); [White & Case: HSR rewind (new form vacated Feb 2026)](https://www.whitecase.com/insight-alert/hsr-rewind-new-hsr-rules-are-vacated-and-parties-return-old-hsr-form)
- [SEC staff note on BDC SOI tagging (June 2025)](https://www.sec.gov/newsroom/whats-new/2506-dqreminder-inappropriate-tagging-bdc-soi); [DFIN on the BDC iXBRL requirement](https://www.dfinsolutions.com/knowledge-hub/thought-leadership/article/new-ixbrl-tagging-requirements-cefs-bdcs)
- [PR Newswire RSS index](https://prnewswire.com/rss/); [PR Newswire M&A category](https://prnewswire.com/in/news-releases/financial-services-latest-news/acquisitions-mergers-and-takeovers-list/); [Business Wire feed options](https://businesswire.com/help/feed-options); [GlobeNewswire M&A feed (aggregator listing)](https://feeder.co/discover/e1c0ab954d/globenewswire-com-rssfeed-subjectcode-27-mergers-20and-20acquisitions-feedtitle-globenewswire-20-20mergers-20and-20acquisitions)
- [sec-api.io Form ADV private funds (Schedule D 7.B.1)](https://sec-api.io/api-reference/form-adv-private-funds) (paid third party, field count)

**Training knowledge only (LOW, verify before building):** USAspending, NPPES, CMS DAC/HCRIS/utilization, NIH RePORTER, NSF, EPA ECHO, FDA/openFDA, USDA FSIS/Organic, TTB/ATF, MSHA, FDIC, GLEIF, RDAP, Wayback CDX, Common Crawl, Tranco, ATS job-board endpoints, Google Places pricing and terms, BBB/BizBuySell/Inc./Crunchbase terms, claims-agent sites, EMMA, state delinquent-tax lists, the Texas Comptroller datasets, pension PE reports, the subchapter V limit, the 2026 HSR threshold, revenue-per-employee heuristics, paid-vendor pricing.
