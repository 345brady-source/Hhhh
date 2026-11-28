# Deal Flow Prospecting Engine

## What This Is

A 24/7 prospecting and cold-outreach engine for a FINRA-registered broker-dealer that runs three desks: **alternative finance** (MCA, MCA refinance/consolidation, SBA and term loans, HELOCs; the firm both brokers and directly funds), **high-net-worth investors** (506(c) offerings, an investor network, fund LP/co-invest) and **investment banking** (sell-side M&A, capital raises, recapitalizations, special situations). It continuously mines public registries and filings (UCC liens, SEC EDGAR, state business registries and more) for opportunities, crawls each prospect's website deeply (contact, about, team and leadership pages) to find the firm's and its officers' contact details, and sends personalized cold email from a separate domain per desk. It flags every human reply as a warm lead, pushes it to HubSpot, and gives one operator a simple UI to control which emails go out from which domain.

## Core Value

**Find real, reachable opportunities in public data and turn them into human replies, without burning the sending domains or breaking broker-dealer rules.** If everything else fails, the loop must still run unattended: signal → verified contact → approved email from the right domain → reply detected → warm lead.

## Requirements

### Validated

(None yet. The existing repo holds a separate product, the Carrow & Vale investor portal; nothing in this engine has shipped.)

Reusable prior work in this repo:
- `tools/form_d_prospects.py`: SEC Form D finder (EDGAR full-text search, submissions API, primary_doc.xml parsing, SEC rate limits and User-Agent rules). A seed for the IB growth-raise and HNW/sponsor sources.
- `server/lib/mail.mjs`: zero-dependency SMTP client (Node). A reference for the sender.

### Active

**Lead sourcing (all U.S., free/public sources only)**
- [ ] Alt finance: detect businesses with recent UCC-1 liens filed by known MCA funders (stacking signal → refinance/consolidation), across state UCC portals and bulk data
- [ ] Alt finance: identify established businesses (2+ years, growth signals, past SBA borrowers) as SBA/term-loan prospects
- [ ] Alt finance: identify business owners with likely home equity (property records) as HELOC prospects
- [ ] HNW: identify accredited/HNW individuals from public signals (SEC insider filings, Form D related persons, business sales, professional registries, etc.)
- [ ] IB: identify lower-middle-market and middle-market companies (succession and exit candidates, PE-backed recaps and add-ons), growth-stage raisers (Form D) and distressed/special situations (liens, litigation, bankruptcy)
- [ ] Build a pluggable connector framework so each registry or state is its own source, scheduled and rate-limited
- [ ] Research and catalogue as many lead-gen avenues as possible (professional registries, UCC filings, government contracts, permits, licensing boards, court records, etc.)

**Contact discovery**
- [ ] The crawler dives deep into each prospect's website: home, contact, about, team, leadership, management and staff pages, sitemaps and footers, extracting firm emails, phones, addresses and officer names, titles and emails
- [ ] Cross-reference officers from registries (SOS officer/registered-agent data, SEC filings) with website findings
- [ ] Infer and verify email addresses with free methods (patterns, MX/SMTP checks where safe) before sending

**Outreach**
- [ ] Send from three separate domains (one each for alt finance, HNW and IB), each with multiple inboxes, warmup, per-inbox daily caps and rotation
- [ ] Multi-step sequences that stop on reply, bounce or unsubscribe
- [ ] AI (Claude) fills personalization slots inside principal-approved templates using crawl and filing data; it never writes free-form unapproved content
- [ ] Target volume of 300–1,500 emails a day combined once warm
- [ ] Runs 24/7 unattended on one VPS: discovery, enrichment, sending and inbox polling on schedules, with retries and health checks

**Reply handling**
- [ ] Poll every sending inbox; match replies to prospects and sequences
- [ ] Filter bounces, out-of-office and auto-replies; auto-suppress unsubscribes and opt-outs globally
- [ ] Flag every human reply as a warm lead and push it (contact, company, desk, thread) to HubSpot (free tier)

**Control UI (single operator, who is also the registered principal)**
- [ ] Simple UI to see and control campaigns: which emails send, from which domain and inbox, on/off per desk, campaign and sequence, daily limits
- [ ] Template management with a principal approval step (who approved, when, which version) before any template can send
- [ ] Lead and source browser, warm-lead inbox, deliverability and health dashboard (bounce, spam-complaint and reply rates per domain)

**Built-in Claude operator panel ("Claude in the UI")**
- [ ] A chat panel inside the control UI where the operator talks to Claude while using the engine, to configure it and to change it
- [ ] Configure through the engine's own API as tools: campaigns, sequences, desks, domains, inboxes, daily caps, send windows, sources and schedules, scoring rules, template drafts, HubSpot mapping; read stats, leads, replies and logs
- [ ] Change code: runs Claude Code (Agent SDK, headless) against the `prospector/` git checkout on the VPS with this project's GSD workflow and `.planning/` memory, so new features and fixes follow the same plan → execute → verify loop started in this session
- [ ] Deploys without a click, but only when the test suite passes; atomic switch with automatic rollback if health checks fail after restart; every change is a git commit
- [ ] Guardrail (operator's choice): Claude can draft and edit templates but can never approve one; principal approval is a human click, recorded in the audit log
- [ ] Hard floors no prompt or config can switch off: the send path always enforces the suppression list and unsubscribes (CAN-SPAM), and always archives (17a-4)
- [ ] Every Claude action (tool call, config change, commit, deploy) goes into the audit log with the conversation that caused it; conversations persist and can be resumed

**Compliance (broker-dealer)**
- [ ] Archive every sent and received email immutably with retention that meets SEC Rule 17a-4 / FINRA Rule 4511 (vendor or self-hosted: research)
- [ ] CAN-SPAM: accurate headers, physical address, working unsubscribe honored within 10 business days, one-click List-Unsubscribe (RFC 8058) for Gmail/Yahoo bulk-sender rules
- [ ] Global suppression list (unsubscribes, bounces, complaints, do-not-contact) enforced before every send, across all three domains
- [ ] Respect robots.txt, site terms and rate limits when crawling; record the source and provenance of every data point

### Out of Scope

- Paid data vendors (PitchBook, ZoomInfo, Apollo, Wealth-X, paid UCC feeds) for v1: free sources only. Connectors stay pluggable so paid sources can be added later
- AI-written free-form emails: unique unapproved content breaks the FINRA 2210 template-approval model
- AI auto-sending replies to prospects: correspondence must be supervised; warm leads go to a human
- Multi-user roles and teams: single operator (who is the principal) for v1
- LinkedIn scraping: ToS and legal risk; may revisit with compliant methods
- SMS, cold calling and dialers: email only for v1
- Non-U.S. (Canada, EU/GDPR) prospecting
- A full CRM: HubSpot is the system of record for warm leads

## Context

- **Firm:** FINRA-registered broker-dealer. The operator is the registered principal and approves templates personally; the system must keep the evidence (approval records, archives).
- **Desks and domains:** three already-purchased domains, one per desk. Separate domains isolate reputation, so a spam problem on the MCA desk must not hurt the IB desk.
- **HNW strategy:** a 506(c) offering allows general solicitation (with verification of accreditation, handled outside this engine). The investor network builds the pre-existing substantive relationships that 506(b) offerings require. The engine must keep HNW messages consistent with whichever offering type a campaign is tied to.
- **Alt finance:** the firm is both broker/ISO and direct funder. Stacked MCA positions (several funder UCC-1s on one debtor) are the key refinance/consolidation signal. Several states now have commercial-financing disclosure laws (CA, NY, UT, VA, GA, FL, CT, KS, MO, TX...) that may affect outreach content and broker registration.
- **Budget:** free data only. The real costs are sending infrastructure (domains, inboxes), the VPS, Claude API usage for personalization, and possibly archiving. Research must price these.
- **HubSpot:** free tier: check API rate limits and which objects and associations it allows.
- **Sending stack undecided:** the operator asked for research comparing cost and spam risk of Google/Microsoft inboxes, sending-platform APIs (Instantly, Smartlead...) and self-hosted SMTP.
- **Existing repo:** contains the unrelated Carrow & Vale investor portal (static app plus a zero-dependency Node integration server). The engine lives in its own top-level directory (`prospector/`) and does not modify the portal.

## Constraints

- **Budget**: free/public data sources only; minimal monthly spend on infrastructure: price every paid component
- **Hosting**: one cheap cloud VPS ($10–40/mo) running everything 24/7
- **Regulatory**: FINRA 2210 (communications), 3110 (supervision), 4511 / SEC 17a-4 (books and records), Reg D 502(c)/506(c), CAN-SPAM, Gmail/Yahoo/Microsoft bulk-sender requirements, state commercial-financing disclosure and broker laws, TCPA (if phones are ever used)
- **Deliverability**: spam complaint rate under 0.3% (target under 0.1%), SPF/DKIM/DMARC on every domain, warmup before volume, per-inbox caps
- **Data provenance**: every lead and contact keeps its source, the time it was fetched and the evidence behind it, for compliance and debugging
- **Crawling ethics**: honor robots.txt, throttle per host, identify the crawler; government portals have their own rate limits and terms (e.g. SEC 10 req/s with a User-Agent)
- **Single operator**: the UI must be simple enough for one person who is not a developer to run day to day

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| One domain per desk (alt finance, HNW, IB) | Reputation isolation; different audiences and compliance posture | — Pending |
| AI personalizes only inside approved templates | Keeps FINRA 2210 principal approval meaningful while raising reply rates | — Pending |
| Every human reply = warm lead; auto-replies, bounces and unsubscribes filtered | User's rule; filtering keeps HubSpot clean and enforces opt-outs | — Pending |
| HubSpot (free) as the warm-lead system of record | Already owned | — Pending |
| Single VPS deployment | Cost; operator preference | — Pending |
| Free/public data only for v1 | Budget | — Pending |
| Sending infrastructure | Research cost vs spam risk before deciding | — Pending |
| 17a-4 archiving approach | No vendor yet; research vendor vs compliant self-archive | — Pending |
| Engine in `prospector/`, separate from the portal | Different product; avoid coupling | — Pending |
| Claude built into the UI, can configure AND change code | Operator wants to update and configure while using it; GSD `.planning/` memory carries this session's context to the VPS | — Pending |
| Only template approval needs a human click | Operator's choice; FINRA 2210 needs a principal to approve. Deploys gated by tests + auto-rollback instead of a click | — Pending |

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
*Last updated: 2026-11-28 after initialization (interview)*
