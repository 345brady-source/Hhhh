# Deal Flow Prospecting Engine

## What This Is

A 24/7 prospecting and cold-outreach engine for a FINRA-registered broker-dealer that runs three desks: **alternative finance** (MCA, MCA refinance/consolidation, SBA and term loans, HELOCs; the firm both brokers and directly funds), **high-net-worth investors** (506(c) offerings, an investor network, fund LP/co-invest) and **investment banking** (sell-side M&A, capital raises, recapitalizations, special situations). It continuously mines public registries and filings (UCC liens, SEC EDGAR, state business registries and more) for opportunities, crawls each prospect's website deeply (contact, about, team and leadership pages) to find the firm's and its officers' contact details, and sends personalized cold email from a separate domain per desk. The three desks run as independent engines that report to one UI. It flags every human reply as a warm lead, pushes it to HubSpot, and gives one operator a simple UI to control which emails go out from which domain.

## Core Value

**Find real, reachable opportunities in public data and turn them into human replies, without burning the sending domains.** If everything else fails, the loop must still run unattended: signal → verified contact → email from the right desk domain → reply detected → warm lead.

## Requirements

### Validated

(None yet.)

### Active (scope reset 2026-11-28: lean build, about 2 hours)

- [ ] Three desk engines (alt finance, HNW, IB) run as **independent processes**: each runs its own sources, crawling, sending and reply polling on its own schedule, with its own domain and inboxes. All three report to **one shared UI**
- [ ] In-depth source connectors: SEC EDGAR (Form D, Form 144, full-text "saved queries"), Socrata state open data (CT/NY/OR/CO UCC, business registries, licenses), CSV bulk files (SBA 7(a)/504, PPP), NPPES NPI, USAspending, manual CSV upload
- [ ] MCA funder dictionary and stacking detection on UCC data (alt finance)
- [ ] Deep website crawler: finds the company site, crawls home, contact, about, team, leadership and staff pages, and extracts firm and officer emails, phones, names and titles. Infers emails from on-site patterns and checks MX
- [ ] Multi-step email sequences per desk, sent from that desk's inboxes over SMTP with rotation, daily caps and send windows; optional Claude-written first line
- [ ] Reply polling over IMAP: bounces, out-of-office and auto-replies filtered; unsubscribes suppressed; every human reply becomes a warm lead pushed to HubSpot
- [ ] Simple UI: dashboard per desk, desks and inboxes, sources, templates and sequences, leads, warm leads, send log; on/off and caps for each desk and inbox
- [ ] Claude panel in the UI (Claude Agent SDK): chat to configure the engine through its own tools, and to change its code in the repo

### Out of Scope

- Compliance gates of any kind (counsel checklist, template approval step, state-jurisdiction blocks, 506(b) binding, protected-path deploy approvals): operator decision, 2026-11-28
- Paid data vendors; LinkedIn and other ToS-restricted sites; FEC data
- Multi-user roles; SMS and calls; non-U.S.

Kept as plain sending mechanics, not gates: an unsubscribe link plus List-Unsubscribe header, and honoring opt-outs. Gmail and Yahoo bulk-sender rules require them, and without them the domains get blocked. Every sent and received message is stored in the database (also needed for reply matching).

## Context

- **Firm:** FINRA-registered broker-dealer; the operator is the principal and the only user.
- **Desks and domains:** three desks, each with its own sending domain(s) and inboxes; already owns three domains.
- **Budget:** free/public data only. Sending is through the operator's own mailboxes (Google Workspace or similar) over SMTP/IMAP.
- **HubSpot:** free tier; warm leads pushed through the CRM API with a private app token or Service Key.
- **Existing repo:** contains the unrelated Carrow & Vale investor portal. The engine lives in `prospector/`. `tools/form_d_prospects.py` informs the Form D connector.
- **Research:** `.planning/research/` holds the deep source research (alt finance, HNW and IB catalogues) used to pick connectors.

## Constraints

- **Hosting:** one cheap VPS; Node 22+, SQLite (built in), no build step
- **Lean:** a small number of dependencies (HTML parsing, SMTP, IMAP, mail parsing, Anthropic SDKs)
- **Crawling:** honest User-Agent, robots.txt, per-host throttling; SEC 10 req/s with a declared contact
- **Deliverability:** per-inbox caps (30–50/day), plain text, no tracking pixels

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Three independent desk processes, one shared UI | Operator: desks run and send independently, report to one UI | — Pending |
| No compliance gates | Operator decision 2026-11-28 | — Pending |
| Unsubscribe + suppression kept as sending mechanics | Gmail/Yahoo bulk-sender rules; protects domains | — Pending |
| Node 22 ESM + built-in SQLite, no build step | Lean 2-hour build, single VPS | — Pending |
| SMTP/IMAP per inbox | Works with Google Workspace, Microsoft 365 or any host | — Pending |
| Claude panel via Agent SDK with engine tools + repo file tools | "Integrate yourself into the UI" to configure and update while using | — Pending |
| HubSpot free as warm-lead CRM | Already owned | — Pending |

## Evolution

This document evolves at phase transitions and milestone boundaries.

**After each phase transition** (via `/gsd-transition`):
1. Requirements invalidated? → Move to Out of Scope with reason
2. Requirements validated? → Move to Validated with phase reference
3. New requirements emerged? → Add to Active
4. Decisions to log? → Add to Key Decisions
5. "What This Is" still accurate? → Update if drifted

**After each milestone** (via `/gsd:complete-milestone`):
1. Full review of all sections
2. Core Value check — still the right priority?
3. Audit Out of Scope — reasons still valid?
4. Update Context with current state

---
*Last updated: 2026-11-28 after scope reset (lean build, no compliance gates)*
