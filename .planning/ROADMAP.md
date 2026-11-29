# Roadmap: Deal Flow Prospecting Engine

Scope reset on 2026-11-28 to a lean build: find leads, make sure each one is a real opportunity and each email works, send, catch replies. No compliance gates (operator decision).

- [x] **Phase 1: Working engine** (complete 2026-11-28)
- [x] **Phase 2: Lead sources that find real opportunities** (built 2026-11-29; server first-run checks pending)
- [ ] **Phase 3: Tuning from results**

### Phase 1: Working engine
**Goal:** Three independent desk engines that find, qualify, enrich, verify, send and catch replies, controlled from one UI with Claude built in.
**Status:** Complete (2026-11-28), built outside the GSD plan/execute loop.
**Delivered:** `prospector/` (see prospector/README.md)
- Connectors: SEC Form D / Form 144 / full-text search, Socrata (CT + OR UCC with MCA stacking, any dataset), NPPES, USAspending, CSV
- Scoring with disqualifiers; deep website crawl; email pattern learning; SMTP mailbox + catch-all verification (+ optional MillionVerifier)
- SMTP sending per desk inbox with caps, windows, rotation, threading, one-click unsubscribe; IMAP reply classification; HubSpot sync
- UI (dashboard, leads, warm leads, emails, sources, desks & inboxes, sent & queue, settings) and the Claude panel (Agent SDK: engine tools + code tools)
**Verified:** 19 tests (unit + end-to-end on fake web/SMTP); live runs against SEC EDGAR and data.ct.gov

### Phase 2: Lead sources that find real opportunities
**Goal:** Each desk's primary lead source is where its real opportunities actually are: middle-market businesses found online for IB (Form D secondary), UCC liens across all 50 states + DC from free sources for alt finance, licensed professionals for HNW, plus a small-business crawler feeding alt finance.
**Mode:** mvp
**Depends on:** Phase 1
**Operator decisions (2026-11-29):**
- Form D is a secondary, "shot in the dark" source for IB and HNW; it stays but no longer leads.
- UCC: all 50 states + DC, **free sources only**. Every state has a coverage entry; states with no free automated access are shown as not covered (no paid feeds).
- HNW = professions first: physicians, dentists, lawyers, CPAs, engineers (and similar licensed high earners).
- Add a crawler that finds small businesses online and their owners/contacts.
**Scope:**
- **IB, middle market online:** PPP loan FOIA data filtered to middle-market size (jobs / loan amount), DOL Form 5500 (plan participants, sponsor signer), web/OpenStreetMap discovery by industry and region, with size signals parsed from company websites (founded year, employee count, locations, family-owned/generations) feeding IB scoring (size, age, succession).
- **Alt finance, UCC 50 states:** per-state UCC registry (all 50 + DC) recording access mode and coverage; adapters for free open data (CT, OR, CO) and secured-party sweeps of free state search portals where terms allow (candidates: NY, CA, FL, NM, PA, MO, ND, MA, SC); coverage shown in the UI.
- **HNW, professionals:** NPPES individual providers nationally (adaptive query splitting past the API cap), NY attorney registrations (data.ny.gov), CT licenses (CPA, PE, physician, dentist, architect), California DCA and Florida DBPR license files where reachable, plus law/CPA/engineering/medical firm websites crawled for partners and owners; HNW scoring by profession, seniority (license/admission year) and ownership/partner status.
- **Small-business crawler:** discover small businesses online (OpenStreetMap/Overpass by category and area, optional Brave Search, city business-license open data), crawl their websites for owners and contacts, feed the alt-finance desk.
**Success Criteria:**
1. The IB desk's default sources produce middle-market companies (not just Form D filers) with a size estimate and the reason it was estimated, visible in the lead detail.
2. The Sources screen shows a UCC coverage table for all 50 states + DC (automated / not covered, and why), and the automated states produce MCA, tax and SBA lien leads.
3. The HNW desk's default sources produce named professionals (doctor, dentist, attorney, CPA, engineer) with profession and seniority in the score breakdown, and the pipeline finds their email through their practice/firm website.
4. A small-business discovery source finds businesses in a chosen area and category, and the crawler returns their owners and contacts.
5. All existing tests still pass, and each new connector has a test against fixtures plus at least one live run where the host is reachable.
**Plans:** 9 plans (waves 1-9, sequential: shared files)
- [ ] 02-01-PLAN.md — Per-desk excluded states (alt finance: TX), migration framework for new default sources, `try` dry-run CLI
- [ ] 02-02-PLAN.md — Shared UCC core, Colorado UCC open data, 51-state registry and coverage table
- [ ] 02-03-PLAN.md — Kentucky filing feed, Oregon portal secured-party sweep, session client, portal probe
- [ ] 02-04-PLAN.md — IB: PPP middle-market companies with size band + reason; Form D demoted (IB); mm campaign
- [ ] 02-05-PLAN.md — IB: Form 5500 sponsors, website size signals, re-score after crawl
- [ ] 02-06-PLAN.md — Small-business crawler (OSM + Brave + city licenses), D-12 contact gate, IB map discovery
- [ ] 02-07-PLAN.md — HNW professionals: NPPES individuals, NY attorneys, CT licenses, CA/FL uploads; Form D demoted (HNW)
- [ ] 02-08-PLAN.md — HNW retirees: senior/emeritus, CT retired, Form 144 former officers, FTC + PR-wire M&A feeds
- [ ] 02-09-PLAN.md — HNW foundation trustees (IRS BMF + 990-PF), phase regression and server live-run checklist

### Phase 3: Tuning from results
**Goal:** Use reply data to tune scoring weights, templates and sources per desk (source yield).
**Depends on:** Phase 2
**Plans:** 0 plans
