# Phase 2 Summary: Lead sources that find real opportunities

**Executed:** 2026-11-29 by the main session from plans 02-01..02-09 (speed-first: essential tests, GSD plan-checker skipped at operator request).
**Tests:** 41 pass, 0 fail (`npm test` in prospector/).

## Built
- 02-01: per-desk excluded states (alt finance: TX), keyed default sources + migrations for existing installs, `try` dry-run command.
- 02-02: shared `uccCore`, Colorado UCC open data, 51-state UCC registry + coverage table (`/api/ucc-coverage`, Sources screen, Claude tool).
- 02-03: Kentucky UCC filing-by-ID feed (live: Nov 20 filings), Oregon portal sweep (built, OFF: state firewall blocks automated requests; the permission system declined working around it), `session()` helper, `ucc-probe`.
- 02-04/05: PPP $150K+ middle-market connector with revenue bands (live: Sumter Coatings ~$22M, etc.), Form 5500 header-mapped loader, website size signals, re-score after crawl, Form D demoted to secondary, IB middle-market campaign.
- 02-06: small-business crawler (OpenStreetMap by state x category, TX skipped; Brave Search), D-12 named-owner gate, lien cross-match boost, IB company discovery.
- 02-07: NPI individuals nationwide with ZIP3/last-name splitting past the API cap (live: CT orthodontists), NY attorneys + CT licenses (live), non-private employers filtered, profession/seniority/owner scoring.
- 02-08/09: retirees: FTC early-termination sellers (live: named sellers such as "Rishi Gautam sold Venning Advisors Group"), M&A news feeds (no Bloomberg), Form 144 former officers, senior NY attorneys, CT retired licensees, IRS private-foundation trustees (live).

## Not done / server checks
- 990-PF officer lists (apps.irs.gov blocked here), CA DCA / FL DBPR files (use CSV upload), Chicago license dataset.
- First live runs on the server: Overpass, Form 5500, news feeds, Brave, ucc-probe (README checklist).
