# Requirements: Deal Flow Prospecting Engine

> **Superseded 2026-11-28:** the scope was reset to a lean build with no compliance gates. What was built is described in `.planning/ROADMAP.md`, `.planning/STATE.md` and `prospector/README.md`. This list is kept for reference (especially for source ideas).

**Defined:** 2026-11-28
**Core Value:** Find real, reachable opportunities in public data and turn them into human replies, without burning the sending domains or breaking broker-dealer rules. The loop runs unattended: signal → verified contact → approved email from the right domain → reply detected → warm lead.

**Operator decisions recorded at definition (interview, 2026-11-28):**
- Only **template approval** and **deploys that touch the protected compliance core** need the operator's click. Everything else Claude may do, logged.
- Claude may lift a suppression with a recorded reason. Lifting a CAN-SPAM opt-out also needs evidence of the person's own later request.
- After a circuit-breaker pause, Claude may resume at a 50% cap once the metric recovers; a second trip within 7 days needs the operator. Nothing auto-resumes.
- FAA aircraft registry: weekly manual upload (no spoofed downloads).
- All three desks launch together. The first real send waits until every desk's v1 sources exist and counsel sign-off is done. Alt-finance sends go out only to states marked cleared.
- Vertical MVP: the thin loop is built and tested early on seed inboxes, then widened.
- v1 differentiator: Claude-proposed connectors. Other differentiators are deferred to v2.

## v1 Requirements

### Foundation & Operations (FND)

- [ ] **FND-01**: Engine runs on one VPS as supervised services (API/UI, workers, sender, mail poller, operator agent) that restart on failure
- [ ] **FND-02**: Every job and service emits heartbeats, and an external dead-man check alerts the operator when any of them stops
- [ ] **FND-03**: Database roles separate the app, the agent and migrations; the agent role cannot write approvals, the archive or the audit log
- [ ] **FND-04**: Audit log is append-only and hash-chained; every config change, approval, send decision and Claude action is recorded with actor and reason
- [ ] **FND-05**: Config changes are versioned and any version can be restored
- [ ] **FND-06**: Nightly database backups go off the box, and a restore drill is documented and tested
- [ ] **FND-07**: Secrets (Google, HubSpot, AWS, Anthropic keys) load only into the services that need them; the agent's user can never read them

### Source Connectors (SRC)

- [ ] **SRC-01**: Each source is a connector with a manifest (legal basis, terms URL, automation allowed, commercial use OK, home-address flag, access mode api / bulk / manual upload); the scheduler refuses connectors marked not allowed
- [ ] **SRC-02**: Connectors run on schedules with per-host rate limits shared across connectors (e.g. one SEC limiter at 10 req/s with a declared User-Agent)
- [ ] **SRC-03**: Every fetched record is stored raw with source, URL, fetch time and hash (provenance)
- [ ] **SRC-04**: Connectors detect CAPTCHAs, logins and bot screens and stop with an alert instead of working around them
- [ ] **SRC-05**: Operator can see each connector's run history, record counts, errors and next run, and run one now or as a dry run
- [ ] **SRC-06**: Operator can upload a file for manual-upload sources (e.g. FAA registry) and it is ingested like any other source
- [ ] **SRC-07**: Fields marked do-not-use in a manifest (e.g. PPP demographic fields) are dropped at ingestion

### Entity Resolution (ER)

- [ ] **ER-01**: The same business found in different sources resolves to one company record using deterministic keys (CIK, state ID, normalized name + address)
- [ ] **ER-02**: The same person resolves to one person record linked to their companies and roles
- [ ] **ER-03**: Companies are linked to their website domain, with the evidence behind each link
- [ ] **ER-04**: Registered-agent and filing-agent addresses (CT Corporation, CSC, etc.) are never treated as the company's own address
- [ ] **ER-05**: Fuzzy matches go to a review queue; merges are reversible
- [ ] **ER-06**: A cross-desk lock stops two desks from emailing the same company at the same time

### Scoring & Routing (SCORE)

- [ ] **SCORE-01**: Each lead gets a rules-based score per desk with a visible breakdown of which signals contributed
- [ ] **SCORE-02**: Alt-finance scoring flags MCA stacking (2+ UCC-1s filed by known MCA funders in about 6 months) and SBA and term-loan fit (age, size, past SBA history)
- [ ] **SCORE-03**: IB scoring covers each segment: lower middle market (size, owner tenure, succession signals), middle market (PE hold period), growth (Form D raise with no placement agent), distressed (going concern, liens, bankruptcy, WARN)
- [ ] **SCORE-04**: HNW scoring weighs liquidity events and wealth signals, with reachability (business email exists) and freshness decay
- [ ] **SCORE-05**: Eligibility gates (state clearance, offering type, suppression, cross-desk lock) are checked when a lead is queued AND again at send time
- [ ] **SCORE-06**: Operator (or Claude) can edit scoring weights and thresholds in config without a code change

### Alt Finance Sources (AFS)

- [ ] **AFS-01**: SBA 7(a)/504 loan-level data is ingested as a business universe with SBA history
- [ ] **AFS-02**: PPP loan data is ingested as a business-existence, size and payroll proxy, with demographic fields dropped
- [ ] **AFS-03**: A generic Socrata connector ingests state open data (CT business registry principals, NY active corporations, CT, OR and CO UCC data)
- [ ] **AFS-04**: Florida Sunbiz bulk data (entities, officers, federal tax liens) is ingested
- [ ] **AFS-05**: An MCA funder dictionary (legal names, aliases, "as Representative" filing agents, collateral wording) classifies UCC secured parties
- [ ] **AFS-06**: Throttled weekly secured-party searches run in the states whose terms allow it (candidates: NY, FL, CA, NM, PA, CO, OR), after a per-state terms review recorded in the manifest
- [ ] **AFS-07**: FMCSA carrier data is ingested for trucking prospects

### HNW Sources (HNS)

- [ ] **HNS-01**: Form 144 notices give seller, relationship to issuer, broker, value and sale date
- [ ] **HNS-02**: Forms 3/4/5 and Schedule 13D/13G filings by individuals are ingested
- [ ] **HNS-03**: Form D related persons (executive officers, directors, promoters) are ingested, extending `tools/form_d_prospects.py`
- [ ] **HNS-04**: An EDGAR liquidity bundle (8-K 2.01 deals, golden-parachute tables, S-1 selling stockholders and lockups, 10b5-1 plan adoptions) runs as saved full-text queries
- [ ] **HNS-05**: IRS exempt-organization master file and 990-PF data give private foundations with assets and their trustees
- [ ] **HNS-06**: NPPES NPI data gives practice owners and high-earning specialties (queries partitioned past the 1,200-result cap, or the monthly bulk file)
- [ ] **HNS-07**: CMS Open Payments and Medicare provider payment data enrich physician scoring
- [ ] **HNS-08**: SEC Form ADV/ERA and 13F data identify RIA principals and family offices
- [ ] **HNS-09**: The FAA aircraft registry is ingested from a weekly manual upload, as a score booster only
- [ ] **HNS-10**: Professional license data from Socrata states (CT physicians, dentists, CPAs; NY attorneys) is ingested

### IB Sources (IBS)

- [ ] **IBS-01**: Form D operating-company raises are ingested, flagging filings with no broker-dealer listed
- [ ] **IBS-02**: Saved EDGAR full-text queries catch special situations (going concern, NT 10-K, 8-K 1.03 / 2.04 / 3.01 / 5.02, delisting, SC 13E3, "strategic alternatives")
- [ ] **IBS-03**: The SEC BDC schedule-of-investments data gives sponsor-backed middle-market borrowers with marks and maturities
- [ ] **IBS-04**: SEC adviser files give the PE/VC sponsor universe with websites, and a crawler reads their portfolio pages
- [ ] **IBS-05**: Federal court RSS feeds detect new bankruptcy cases (PACER fees kept within the $30/quarter waiver)
- [ ] **IBS-06**: State WARN notices are ingested (warn-scraper)
- [ ] **IBS-07**: DOL Form 5500 bulk data gives headcount, ESOPs and owner signals
- [ ] **IBS-08**: OSHA 300A establishment data gives headcount
- [ ] **IBS-09**: Licensing boards (CA CSLB, TX TDLR, FL DBPR) give roll-up trade targets and owner tenure
- [ ] **IBS-10**: USAspending and SAM extracts give government-contractor revenue floors
- [ ] **IBS-11**: FTC early-termination notices give named acquirers and targets
- [ ] **IBS-12**: M&A press-release RSS feeds are ingested

### Contact Discovery (CRAWL)

- [ ] **CRAWL-01**: Engine finds a company's website from registry data, EDGAR, Overture Places and RDAP, blocking aggregator domains
- [ ] **CRAWL-02**: Crawler visits the home, contact, about, team, leadership, management and staff pages, plus sitemaps and footers, with an honest User-Agent, robots.txt and per-host throttling
- [ ] **CRAWL-03**: Crawler extracts firm emails, phones and addresses, and officer names, titles and emails, including mailto links, JSON-LD, vCards and common obfuscations
- [ ] **CRAWL-04**: JavaScript-rendered sites use a headless browser when plain fetch finds nothing
- [ ] **CRAWL-05**: Officers from registries and filings are cross-referenced with people found on the website
- [ ] **CRAWL-06**: Every extracted field keeps its source page and fetch time
- [ ] **CRAWL-07**: Crawled page text is parsed in a context with no tools, and the output is schema-validated (prompt-injection isolation)

### Email Finding & Verification (EMAIL)

- [ ] **EMAIL-01**: Email patterns are inferred only from evidence (an address on the same domain seen on the site), at most 1–2 candidates per person
- [ ] **EMAIL-02**: Every address passes syntax and MX checks before it can be queued
- [ ] **EMAIL-03**: Optional low-rate SMTP checks run only from a non-sending IP; catch-all domains are marked unknown
- [ ] **EMAIL-04**: Unknown addresses can go to a paid verifier, behind a config switch (off by default)
- [ ] **EMAIL-05**: Role accounts (info@, sales@) are allowed for firms but labelled; consumer emails of HNW individuals are never guessed

### Templates & Approval (TPL)

- [ ] **TPL-01**: Operator can create and edit templates per desk; every saved version is immutable
- [ ] **TPL-02**: Operator approves a template version with a TOTP re-auth; approval binds to a content hash of the body and slot rules and records who, when and the first/last use dates
- [ ] **TPL-03**: The send path refuses any email whose template hash has no approval
- [ ] **TPL-04**: Templates have typed AI slots (e.g. first line, reason for reaching out) with length limits, a deny-lexicon (no numbers, returns, guarantees or lien details) and a fallback text
- [ ] **TPL-05**: Claude (Haiku, batched) fills slots from stored evidence in a context with no tools; any value that fails validation falls back
- [ ] **TPL-06**: HNW templates are bound to an offering type; 506(b)-bound templates only go to people with a relationship recorded before the offering began
- [ ] **TPL-07**: Required elements (firm name, physical address, Member FINRA/SIPC where applicable, unsubscribe) are enforced and can't be removed
- [ ] **TPL-08**: Operator can preview a template rendered against real sample leads before approving
- [ ] **TPL-09**: Claude can draft and edit templates but has no way to approve one (no tool, no API scope, no DB permission)

### Sending (SEND)

- [ ] **SEND-01**: Each desk has a pool of sending domains, and each domain a pool of inboxes (Google Workspace, Gmail API)
- [ ] **SEND-02**: Operator can switch each desk, campaign, domain and inbox on or off and set daily caps
- [ ] **SEND-03**: Per-inbox caps (30–50/day), ramp schedules for warmup and recipient-local send windows with jitter
- [ ] **SEND-04**: Multi-step sequences stop on any reply, bounce, unsubscribe or company-level reply
- [ ] **SEND-05**: Messages are plain text with at most one link, no open or click tracking, and correct headers (List-Unsubscribe plus one-click Post, RFC 8058)
- [ ] **SEND-06**: Sends are at-most-once: a crash between submit and recording is resolved by finding our Message-ID in Sent, never by resending
- [ ] **SEND-07**: Circuit breakers pause an inbox, domain or desk on bounce spikes (over 2% hard), 5.7.x rejections, spam rate reaching 0.1% or a blacklist hit
- [ ] **SEND-08**: Kill switches stop all sending, a desk or a domain instantly
- [ ] **SEND-09**: Operator can inspect the send queue: what goes out next, from which inbox and why
- [ ] **SEND-10**: Per-recipient-domain throttle (don't send many emails to one company domain at once)
- [ ] **SEND-11**: Alt-finance sends are blocked to any state not marked cleared in the jurisdiction table (state commercial-financing registration)
- [ ] **SEND-12**: Total volume ramps from about 300/day toward 1,500/day only as warmed inboxes allow

### Suppression (SUP)

- [ ] **SUP-01**: One global suppression list across all desks and domains (unsubscribes, hard bounces, complaints, do-not-contact) is checked before every send; this check can't be turned off by any config or prompt
- [ ] **SUP-02**: One-click unsubscribe endpoint and reply-based opt-outs suppress the address within minutes (CAN-SPAM requires within 10 business days)
- [ ] **SUP-03**: Existing HubSpot customers and contacts can be imported as suppressed
- [ ] **SUP-04**: Operator or Claude can lift a suppression only with a recorded reason; lifting an opt-out also needs evidence of the person's later request

### Replies & Warm Leads (REPLY)

- [ ] **REPLY-01**: Every sending inbox is polled continuously (Gmail history: Inbox, Sent, Spam)
- [ ] **REPLY-02**: Replies are matched to the prospect, campaign and sequence by Message-ID / In-Reply-To / References
- [ ] **REPLY-03**: Bounces (RFC 3464), out-of-office and auto-replies (RFC 3834 / Auto-Submitted) are filtered out and never become warm leads
- [ ] **REPLY-04**: Opt-out replies suppress the address and are pushed to HubSpot labelled opt-out
- [ ] **REPLY-05**: Every human reply is flagged as a warm lead and pushed to HubSpot (contact, company, desk, thread, note) through a retrying outbox, within HubSpot free-tier limits, using a Service Key
- [ ] **REPLY-06**: Operator gets an instant alert on each warm lead
- [ ] **REPLY-07**: Reply bodies are shown to Claude only as structured summaries, never raw (prompt-injection isolation)
- [ ] **REPLY-08**: Each warm reply gets a supervisory-review marker that the operator can clear (FINRA 3110(b)(4))

### Archive & Recordkeeping (ARCH)

- [ ] **ARCH-01**: Every outbound message is written to an S3 Object Lock (compliance mode) archive in a separate AWS account BEFORE it is sent; no archive acknowledgement means no send
- [ ] **ARCH-02**: Every inbound message, and any message the operator sends by hand from these inboxes, is archived
- [ ] **ARCH-03**: A reconciler compares each inbox's Sent folder with the archive; any gap pauses sending and alerts
- [ ] **ARCH-04**: Operator can search the archive and export records for a regulator
- [ ] **ARCH-05**: Template approvals, Claude conversations and the audit log are archived as records
- [ ] **ARCH-06**: The archive is replicated to a second region with 6-year retention

### Deliverability Monitoring (DELIV)

- [ ] **DELIV-01**: SPF, DKIM, DMARC and MX checks per sending domain, with alerts
- [ ] **DELIV-02**: Blacklist checks (Spamhaus DQS etc.) per domain and IP
- [ ] **DELIV-03**: Per-inbox and per-domain dashboard of sent, bounced, complaint and reply rates
- [ ] **DELIV-04**: Alerts when metrics cross thresholds before breakers trip

### Control UI (UI)

- [ ] **UI-01**: Single-operator login with password and TOTP, reachable only over a private network (Tailscale)
- [ ] **UI-02**: Dashboard: today's sends per desk and domain, replies, warm leads, health and alerts
- [ ] **UI-03**: Desks and domains screen: on/off, caps, inboxes, warmup stage per domain
- [ ] **UI-04**: Campaigns and sequences screen: create, edit, pause, assign desk, domain pool and template
- [ ] **UI-05**: Templates screen with versions, previews and the approval button
- [ ] **UI-06**: Leads browser: filter by desk, score and source, and see the evidence and "why this lead"
- [ ] **UI-07**: Warm-lead inbox with threads and HubSpot sync status
- [ ] **UI-08**: Sources screen: connectors, schedules, run history, manual uploads
- [ ] **UI-09**: Send queue, suppression list and jurisdiction table screens
- [ ] **UI-10**: Audit log and archive search screens

### Claude Operator Panel (CLAUDE)

- [ ] **CLAUDE-01**: A chat panel inside the UI streams Claude's replies; conversations persist and can be resumed
- [ ] **CLAUDE-02**: In configure mode Claude acts only through tools that call the engine's own API (the same routes the UI uses), with server-side authorization; it has no shell or database access
- [ ] **CLAUDE-03**: Claude can read stats, leads, replies (as summaries), logs and config, and answer questions like "why did bounces spike?"
- [ ] **CLAUDE-04**: Claude can change campaigns, desks, domains, inboxes, caps, windows, sources, schedules, scoring and HubSpot mapping; each change shows as an action card with before/after and an undo
- [ ] **CLAUDE-05**: Wide-impact changes are simulated first (e.g. "this would queue 4,200 emails"); irreversible actions show a preview before they apply
- [ ] **CLAUDE-06**: Claude can resume a paused domain at a 50% cap after recovery; a second trip within 7 days needs the operator
- [ ] **CLAUDE-07**: Every Claude tool call is in the audit log, linked to the conversation; monthly and per-conversation spend caps apply
- [ ] **CLAUDE-08**: In code mode Claude runs Claude Code (Agent SDK) in a sandboxed git worktree as a separate user, with no production secrets, using this repo's GSD workflow and `.planning/` memory
- [ ] **CLAUDE-09**: Code mode relays GSD's questions to the operator in the chat panel and shows plan, progress, diff, tests and deploy result on a task card
- [ ] **CLAUDE-10**: Claude can propose and build new source connectors in code mode (differentiator)

### Deploy Pipeline (DEPLOY)

- [ ] **DEPLOY-01**: A separate deployer (its own user, installed by the human, outside the agent's reach) runs the full test suite itself on a scratch database before any deploy
- [ ] **DEPLOY-02**: Deploys switch releases atomically, check health on business invariants for 5 minutes, and roll back automatically (pausing sending) on failure
- [ ] **DEPLOY-03**: Diffs touching protected paths (the compliance core, edge unsubscribe, authorization, deployer, guard tests) wait for the operator's click with re-auth; all other deploys go out without a click
- [ ] **DEPLOY-04**: Protected invariant tests (only the guard can send; transports need a send permit; required headers exist; no agent route can approve) must pass on every deploy
- [ ] **DEPLOY-05**: Migrations are additive-only, with a database dump before each one; no deploys during active send windows
- [ ] **DEPLOY-06**: Every deploy is a git commit pushed to the repo

### Compliance Gates (COMP)

- [ ] **COMP-01**: A pre-launch checklist (counsel items 1–9 from research SUMMARY) must be marked complete, with the memo reference, before the first real send
- [ ] **COMP-02**: The jurisdiction table records each state's commercial-financing registration status and counsel reference; alt-finance sends honor it (items 10–11)
- [ ] **COMP-03**: The investor network records relationship evidence (questionnaire, dates) so 506(b) eligibility can be proven
- [ ] **COMP-04**: Prospect data is never sold, licensed or shared with partner funders (data-broker rule), enforced by having no export of prospect lists except to HubSpot and the regulator export
- [ ] **COMP-05**: The DO-NOT-USE source list (FEC data, voter files, DMV records, BrokerCheck, LinkedIn, AngelList, Crunchbase and others) is encoded as blocked manifests
- [ ] **COMP-06**: The thin loop runs end-to-end on seed inboxes (with prompt-injection fixtures) before any real prospect is emailed

## v2 Requirements

Deferred. Tracked but not in the current roadmap.

### HELOC (counsel-gated)
- **HELOC-01**: County assessor, recorder and parcel connectors for owner-occupied equity (FL DOR, TX CAD, NYC ACRIS/PLUTO, statewide parcels)
- **HELOC-02**: HELOC desk sends after counsel clears NMLS/SAFE Act, TILA/RESPA and ECOA (counsel item 13)

### Differentiators
- **DIFF-01**: Advanced MCA stacking detector (collateral-text classifier, funder lifecycle tracking)
- **DIFF-02**: Evidence-citing personalization shown to the operator per email
- **DIFF-03**: "Why this email?" on every send, plus a source-yield analytics dashboard
- **DIFF-04**: Circuit breakers that diagnose which source poisoned the list

### Deliverability & Outreach
- **DLV2-01**: DMARC aggregate report and Google Postmaster v2 ingestion
- **DLV2-02**: A/B testing of approved template variants
- **DLV2-03**: Out-of-office rescheduling
- **DLV2-04**: Daily digest email; AI-suggested replies for the operator to send
- **DLV2-05**: Optional Microsoft 365 inbox slice for the IB desk

### Sources (long tail)
- **SRC2-01**: Franchise FDD Item 20 franchisee lists
- **SRC2-02**: City open data (licenses, permits, inspections)
- **SRC2-03**: Paid UCC exceptions (CA master file first, then weekly feeds in MA, WA, IL, WI, TX)
- **SRC2-04**: CMS facility owners and change of ownership; USCG vessels; Federal Register bank-control notices

### Platform
- **PLAT-01**: ML scoring
- **PLAT-02**: Paid data vendors
- **PLAT-03**: Multi-user roles
- **PLAT-04**: Automated DNS provisioning for new domains

## Out of Scope

| Feature | Reason |
|---------|--------|
| Free-form AI emails or AI-written subjects | Breaks FINRA 2210 principal approval |
| AI auto-replies to prospects | Correspondence must be supervised; warm leads go to a human |
| Any Claude path to approve a template | Operator's guardrail; FINRA requires principal approval |
| Open and click tracking | Hurts deliverability; not needed for reply-based warm leads |
| Spintax | Hurts deliverability and approval traceability |
| In-house warmup network | Use a warmup service during the ramp, or a manual ramp |
| Auto-resume after a pause | Every resume is a recorded decision (Claude at 50% or the operator) |
| Guessing consumer emails of HNW individuals | CAN-SPAM aggravated-violation risk and privacy |
| LinkedIn, BrokerCheck, AngelList, Crunchbase scraping | Terms of service prohibit it |
| FEC contributor data | Federal law bans commercial use (52 U.S.C. §30111(a)(4)) |
| Spoofed User-Agents or CAPTCHA bypassing | Source terms; we stop and alert instead |
| Self-hosted mail server or SES/SendGrid/Postmark/Mailgun | Spam risk (VPS IPs, blocked port 25) or their policies ban cold email |
| Claude with production shell or database access | Guardrails live in code and DB roles, not prompts |
| SMS, calls, dialers | Email only for v1; TCPA |
| Non-U.S. prospecting | U.S. only for v1 |
| Full CRM | HubSpot is the system of record |

## Traceability

Which phases cover which requirements. Filled in by the roadmap.

| Requirement | Phase | Status |
|-------------|-------|--------|

**Coverage:**
- v1 requirements: 142 total
- Mapped to phases: 0 (pending roadmap)
- Unmapped: 142 ⚠️

---
*Requirements defined: 2026-11-28*
*Last updated: 2026-11-28 after initial definition*
