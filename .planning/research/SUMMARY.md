# Project Research Summary

**Project:** Deal Flow Prospecting Engine (`prospector/`)
**Domain:** Compliance-bound public-data prospecting and multi-domain cold-email automation for a FINRA-registered broker-dealer (alt finance, HNW, investment banking desks), single operator who is also the registered principal, with Claude built into the control UI
**Researched:** 2026-11-28
**Confidence:** MEDIUM overall.
- **HIGH:** SEC/IRS sources (checked live), package versions, Claude/Agent SDK facts, mailbox-provider sender rules, the SEC 17a-4 amendments, and the second-pass HNW checks (NPPES API, FINRA terms, eCFR, FTC early-termination notices, USAspending, data.ny.gov, data.ct.gov).
- **MEDIUM:** architecture patterns and regulatory analysis (law-firm summaries).
- **LOW-MEDIUM:** vendor prices and most other non-SEC data sources. Their hosts were blocked during research, and several are still unreachable or bot-screened (see Research Flags).

---

## Executive Summary

**What this is.** This product combines three things that existing tools sell separately:
- A public-records lead miner (like UCC list vendors, Grata or Clay).
- A cold-email sending platform (like Instantly or Smartlead).
- A broker-dealer compliance archive (like Smarsh).

No off-the-shelf product does all three. The parts that make it valuable are also the hard parts: signal-first targeting from free registries, compliance-native sending, and an operator panel where Claude can reshape the engine.

**How experts build it.** As a **modular monolith on one Postgres**:
- Connectors write immutable raw records with provenance.
- Entity resolution and scoring run downstream.
- One protected send gate is the only code that can hand a message to a mail provider.
- Every external integration goes through an outbox.
- The UI and the AI agent share one HTTP API, and the server enforces what each may do.

**Recommendation.**
- **Stack:** TypeScript on Node 26 LTS + PostgreSQL 18 + pg-boss + Hono/htmx + the TypeScript Claude Agent SDK, supervised by systemd on one VPS.
- **Sending:** your own Google Workspace tenant, with real inboxes on 3–5 secondary domains per desk; the engine sends through the Gmail API. Do not use a sending platform, reseller inboxes, an ESP or self-hosted SMTP.
- **Archive:** self-archive the raw MIME of every message to AWS S3 Object Lock in compliance mode, *before* sending.
- **Order:** close a thin end-to-end loop on **SEC Form D** first (the code already exists, and Form D feeds the IB and HNW desks). Then widen sources. UCC/MCA stacking is the most valuable alt-finance signal but has the hardest data and the heaviest state-law gating, so it comes after the loop is proven.
- **Claude:** configure powers once the API and audit log exist. Code powers only after deploys are gated by tests, protected-path hashes and automatic rollback.

**Key risks.**
1. **Regulatory.** Every template is a FINRA 2210 *retail communication* needing pre-use principal approval. The principal supervises himself (3110(b)(6)). One cold email can destroy a 506(b) offering. HELOC outreach needs NMLS licensing. State commercial-financing broker registration applies; Texas HB 700's deadline is reported as **Dec 31, 2026, about one month away**. Archiving must meet 17a-4.
2. **Deliverability.** Scraped or guessed addresses hit spam traps, and new domains burn within days without warmup and circuit breakers.
3. **Agent safety.** Prompt injection can arrive through crawled pages and replies, and a self-modifying agent could weaken its own guardrails.

Mitigations are structural, not prompt-based:
- The compliance floor lives in a protected `guard` module, backed by database roles, constraints and append-only triggers.
- The deploy gate rejects agent changes to protected paths.
- LLM calls that read untrusted text run without tools and return schema-validated output.
- A **counsel sign-off gate sits before the first real prospect email**.

---

## Key Findings

### Recommended Stack

Full versions and rationale are in STACK.md.

**Why TypeScript over Python:**
- Several Agent SDK safety features exist only in the TS SDK: per-tool `permission_policy` (`always_ask`/`always_deny`), extra hook events and `persistSession:false`.
- GSD and its hooks are Node.
- Crawlee JS has robots.txt support and per-domain throttling built in.
- One language covers the UI, workers and agent tools.

**Why Postgres over SQLite:**
- Five or more processes write at once.
- **Database roles enforce compliance floors below the app code**: the agent role cannot write `template_approvals` or delete `suppression`/`archive_index`.
- pg-boss on the same database replaces Redis.

**Core technologies:**
- **Node.js 26.13 LTS + TypeScript 7 (type-check only):** runtime for every process. Fall back to Node 24 LTS only if a dependency breaks.
- **PostgreSQL 18.7 + drizzle-orm (additive migrations only):** system of record, JSONB provenance, `SKIP LOCKED` leasing, role-based floors.
- **pg-boss 12.40:** cron, retries, singleton and throttled jobs, dead-letter.
- **systemd + `releases/<sha>` + `current` symlink:** supervision and blue/green switching. No Docker.
- **Crawlee 3.18 (Cheerio first, Playwright 1.65 fallback):** **override the default browser-impersonating headers** with an honest `ProspectorBot` User-Agent.
- **Gmail API** via a service account with domain-wide delegation. **nodemailer MailComposer** builds RFC 5322 messages with RFC 8058 headers. `mailparser` and `email-reply-parser` handle inbound mail.
- **Claude Haiku 5.5 via the Message Batches API:** slot filling (~$0.0001/email), residual page extraction, reply classification.
- **Claude Opus 5.5 via `@anthropic-ai/claude-agent-sdk` 0.3.332:** the operator panel. API-key auth only.
- **Hono 4.13 SSR + htmx 2.0 + SSE; scrypt + TOTP:** admin UI reachable only over **Tailscale**. Caddy exposes only `/u/*` (unsubscribe) and `/healthz`.
- **S3 Object Lock in COMPLIANCE mode**, with a copy in a second region.
- **HubSpot Free via a Service Key:** legacy private-app creation was disabled 2026-10-26. Calls are throttled to 100 per 10 s.
- **vitest:** the deploy gate, including protected compliance-invariant tests.

**Version-critical facts:**
- Agent SDK ≥0.3.301 for `permission_policy`; ≥0.3.290 for the stream cut-off fix.
- pg-boss needs Node ≥22.12.
- GSD hooks hard-code `/opt/node22/bin/node`, so reinstall GSD 1.42.3 on the VPS.
- Microsoft SMTP AUTH Basic is off by default from end of Dec 2026. Use Graph/OAuth if M365 is ever added.

### Expected Features

FEATURES.md defines stable IDs (SRC-, ER-, SCORE-, CRAWL-, EMAIL-, SEND-, TPL-, REPLY-, SUP-, DELIV-, CLAUDE-, ARCH-, AUDIT-, DIFF-).

**Must have (v1):**
- **Sources (SRC-1..7):** pluggable connectors with schedules, per-host rate limits, run history, raw-evidence capture, file-drop ingestion, dry-run, CAPTCHA/block detection.
- **Entity resolution (ER-1..6):** deterministic IDs first; fuzzy matches go to a review queue; merges are reversible; company↔domain linking; registered-agent blocklist; a **cross-desk ownership lock** so two desks never email the same company at once.
- **Scoring (SCORE-1..5):** rules-based, per desk, with a visible breakdown. Eligibility gates (state, offering type, suppression, lock) are checked at enqueue and again at send.
- **Crawl and email (CRAWL-1..4/6, EMAIL-1..4/6):** polite deep crawl with per-field provenance; a verification ladder with an explicit catch-all policy.
- **Sending (SEND-1..12):** desk → domain pool → inbox pool; rotation; caps; ramp; recipient-local send windows; linear sequences; stop rules including company-level stop; three-level circuit breakers; per-recipient-domain throttle; kill switches; an inspectable queue; correct headers.
- **Templates (TPL-1..7):** immutable versions; content-hash approval with human re-authentication; typed AI slots with validators and fallbacks; previews; 506(b)/(c) offering binding; required elements.
- **Replies (REPLY-1..7):** polling, thread matching, classification, "every human reply = warm lead", HubSpot push, supervisory review marker.
- **Suppression (SUP-1..4):** global and append-only; RFC 8058 one-click unsubscribe plus reply-based opt-out; HubSpot customer import.
- **Archive and audit (ARCH-1..4, AUDIT-1/2):** mailbox-level archive with reconciliation and export; approval register; hash-chained audit log; send-decision log.
- **Monitoring (DELIV-1/2/3/6):** DNS, blacklist, metrics, alerts.
- **UI:** screens 1–13.
- **Claude panel (CLAUDE-1..5/7/8):** read, configure and draft tools; action cards with undo; audit; **no approve tool**.

**Should have (differentiators):**
- Personalization that cites stored evidence (DIFF-1). **Never quote lien details.**
- MCA stacking detector with a funder alias table (DIFF-2).
- Cross-registry entity graph (DIFF-3).
- Compliance-native sending (DIFF-4).
- Circuit breakers that diagnose which source poisoned the list (DIFF-5).
- Claude as operator (DIFF-6).
- "Why this email?" on every send (DIFF-7).
- Source yield analytics (DIFF-8).
- Claude-proposed connectors (DIFF-9).

**Defer:**
- **v1.x:** CLAUDE-6 code tasks; DMARC and Postmaster v2 ingestion; A/B testing of approved variants; out-of-office rescheduling; switching on the paid verifier; headless crawl fallback; seed inboxes; daily digest; suggested replies.
- **v2+:** ML scoring, paid data, automated DNS provisioning, branching sequences, multi-user.

**Anti-features (do not build):**
- Free-form AI emails or AI-written subjects.
- AI auto-replies.
- Any Claude approve path.
- Open or click tracking.
- Spintax.
- An in-house warmup network.
- Auto-resume after a pause.
- Guessing consumer emails for HNW individuals.
- LinkedIn.
- Claude with production shell or database access.

### Architecture Approach

ARCHITECTURE.md was written assuming Python, but its component boundaries carry over to TypeScript unchanged (see C1).

**Process layout:** one modular monolith in `prospector/`, with systemd processes started from one release:
- api (UI and agent ops API)
- edge (public unsubscribe)
- workers, one per queue
- sender
- mail-poller
- operator (Claude configure mode)

A **privileged deployer, installed by the human outside the agent's worktree, is the root of trust** for code changes.

**Send pipeline:** a persisted state machine with **at-most-once** semantics: `planned → rendered → archived → sending → sent | unknown | failed`. An ambiguous send is resolved by looking up its Message-ID in the Sent folder. It is **never auto-resent**.

**Major components:**
1. **Source connectors:** write immutable `raw_records` with provenance and never write entities. `PoliteHttp` enforces shared `host_budgets`, giving one global token bucket per host (EDGAR allows 10 requests/s across all workers).
2. **Entity resolution, signals and scoring:** identifier keys (CIK, SOS number, UEI, NPI, EIN, domain), then rules, then fuzzy matching into review. Scoring rules are versioned JSON.
3. **Enrichment:** find the company's domain → crawl → extract → cross-reference officers → infer emails only with evidence → verify.
4. **Campaign engine and planner:** a 60-second tick computes each inbox's capacity (hard ceiling × ramp × caps × health) and spreads it across the recipient's local window. Each prospect stays on one inbox.
5. **Guard (PROTECTED):** suppression; approval-hash check; `finalize()` (List-Unsubscribe header, footer, address); archive-before-send; hard ceilings; slot validator; unsubscribe tokens; reconciliation. It is the only caller of mail transports.
6. **Edge (PROTECTED):** a tiny public RFC 8058 endpoint, with a local spool if the database is down.
7. **Mail layer:** Gmail API adapter; poller covering INBOX, Sent and Spam; bounce-report (DSN) parser; thread matcher; rules-first classifier with Haiku as tie-breaker. When unsure between a human and an auto-reply, it classifies as **human**. Any opt-out language means **suppress**.
8. **HubSpot outbox:** written in the same transaction as `warm_leads`; idempotent upserts.
9. **Ops API:** the single control plane, with authorization by principal kind. Human-only routes (approve, lift suppression, approve a protected change) do not exist for the agent token.
10. **Operator service (configure mode)** and **code agent** (transient, sandboxed, own Unix user, own worktree, no production secrets).
11. **Deployer:** path-scope gate; protected-path hash gate using its own pinned lock; tests on a scratch database; additive-migration lint; symlink switch; health and business-invariant watch; automatic rollback.

**Four layers protect the floor:**
1. A diff gate on what the agent commits.
2. Protected invariant tests.
3. Database constraints and roles.
4. Reconciliation that pauses all sending if the Sent folder holds a message with our Message-ID but no `sent` row.

Tell the principal the honest limit: a change inside the same process could in theory slip past in-process checks, but it cannot deploy unseen, and it would either fail or show up.

### Critical Pitfalls

1. **Treating cold templates as "correspondence."** Anything sent to more than 25 retail investors in 30 days is a retail communication, and nearly every recipient counts as retail (the institutional threshold is ≥$50M in assets).
   - *Avoid:* immutable versions; approval bound to a content hash; rendered samples stored; the same pipeline for all three desks, including MCA.
2. **AI slot content drifting into unapproved claims or Reg BI territory.**
   - *Avoid:* typed slots with no numbers, rates, returns, guarantees or superlatives; a deny-lexicon validator; every factual slot cites a stored fact; fall back to the approved default; HNW slots never mention personal wealth; run the LLM in a context with no tools.
3. **506(b) taint.**
   - *Avoid:* a cold campaign can bind only to `506c` or `network_building`; network content carries no offering terms; each contact's relationship evidence (questionnaire plus the principal's evaluation, timestamped) must predate the offering or the BD's participation date. Enforce this in the send path, not the UI.
4. **An archive that isn't compliant, or that the agent can reach.**
   - *Avoid:* no archive acknowledgement, no send; Object Lock in a separate AWS account with write-only credentials the agent can't read; capture at the mailbox level, including the operator's manual replies; nightly reconciliation.
5. **Burning domains.** Causes: no warmup, spam traps, SMTP probing from sending IPs, WHOIS privacy (which also creates Cal. §17529.5 *Balsam* exposure).
   - *Avoid:* secondary domains whose WHOIS identifies the firm, with the firm name in From and footer; a 4–6 week ramp; 30–50 sends per inbox per day; auto-pause at >2% hard bounces or any 5.7.x rejection; cap catch-all and guessed addresses; never probe from sending infrastructure.
6. **The self-modifying agent erodes its own guardrails** (compare the Replit production-database deletion and the EchoLeak injection).
   - *Avoid:* a protected core with a deployer-side hash check; PreToolUse hooks that **cover Bash as well as Edit/Write**; a separate Unix user with no production secrets; no deploys during send windows; health checks on business invariants; rollback that also pauses sending; spend caps.

**Also critical:**
- HELOC licensing: the desk's flag is **off** by default.
- Per-state commercial-financing registration gates.
- Silent failures in a 24/7 loop: external dead-man heartbeats, at-most-once sends, recipient time-zone and DST tests.
- Source terms of service: keep a terms registry per connector; never bypass CAPTCHAs, logins or bot screens.

---

## Reconciled Conflicts

| # | Conflict | Files | Resolution (recommended) | Why |
|---|---|---|---|---|
| C1 | **Language and stack.** ARCHITECTURE assumed Python + FastAPI + Procrastinate + Jinja + the Python Agent SDK. STACK recommends TypeScript/Node 26 + Postgres 18 + pg-boss + Hono/htmx + the TS Agent SDK | ARCH, STACK | **TypeScript.** Map ARCH's components 1:1: FastAPI → Hono + zod/OpenAPI; Procrastinate → pg-boss; Jinja → hono/jsx; `ClaudeSDKClient` → TS `query()` with an in-process MCP server. Port `tools/form_d_prospects.py` to TS and keep the `.py` as a test oracle | Safety features only in the TS SDK; GSD is Node; one language. ARCH says its boundaries hold under TS |
| C2 | **Python-only connector tools.** IB recommends `warn-scraper` (41 states) and `juriscraper` (court RSS) | SOURCES-IB, STACK | Add a **subprocess connector type**: a pg-boss worker runs a pinned Python virtualenv CLI that emits JSONL raw records. Use it for warn-scraper. Parse PACER RSS natively in TS, with juriscraper as a reference and fixture oracle | Keeps the TS core without rewriting maintained scrapers |
| C3 | **CourtListener.** Alt-fin assumed a free API at ~5,000 requests/hour. IB reports the May 2026 change: free tier ~5/min, 50/h, 125/day, and commercial use needs an agreement | ALT, IB | Detect bankruptcies from **PACER bankruptcy-court RSS** (free; document pulls stay inside the $30/quarter fee waiver) plus claims-agent sites. Use CourtListener only for low-volume lookups unless a commercial agreement is signed | Newer, sourced finding |
| C4 | **Archive timing.** ARCH lets sending continue on a local spool, pausing at >2 h or >500 objects. STACK and PITFALLS say no archive write, no send | ARCH, STACK, PITFALLS | **Synchronous S3 PutObject acknowledgement before every send.** Use a spool only for inbound capture and the unsubscribe fallback | ~1 send/min makes S3 latency irrelevant; easier to defend to an examiner |
| C5 | **Archive credentials.** PITFALLS says the VPS never holds archive credentials, but archive-before-send means the VPS must write | PITFALLS, STACK | Use a **separate AWS account** with compliance-mode Object Lock. The VPS identity gets `PutObject`/`GetObject` only (no delete, no lock changes, no governance bypass). Credentials reach only the sender and poller units, via systemd `LoadCredential=`, and the agent's Unix user can never read them. Replicate to a second region | Nothing on the box can alter or delete records |
| C6 | **Which domains send.** FEATURES starts from the three purchased domains. STACK says never cold-send from them. PITFALLS requires firm identification | FEATURES, STACK, PITFALLS | **3–5 secondary domains per desk**; the three brand domains are for the website, human mail and warm follow-up. No WHOIS privacy. The BD's legal name goes in the From name and footer. Message-IDs use the *sending* domain | Reputation isolation; §17529.5; 2210(d)(3) |
| C7 | **Decoding obfuscated emails.** STACK and FEATURES decode `data-cfemail` and `[at]` forms. PITFALLS advises against it (CAN-SPAM aggravated harvesting) | STACK, FEATURES, PITFALLS | **Off by default**, behind a config flag, pending counsel | Waiting costs little; being wrong has a legal downside |
| C8 | **How far to infer email patterns.** FEATURES falls back to blind common patterns. HNW and PITFALLS cap inference (dictionary-attack risk) | FEATURES, HNW, PITFALLS | Infer only when ≥1 published address on the same domain proves the pattern. At most 2 candidates per person. Store the evidence address. Each candidate must pass an MX check and a non-catch-all check. Cap these sends per inbox | CAN-SPAM §7704(b)(1); spam traps |
| C9 | **Re-authentication for approval.** STACK uses TOTP. PITFALLS prefers WebAuthn plus a signed record | STACK, PITFALLS | v1: **TOTP + content hash + DB-role separation + append-only trigger**. Passkey is optional | The DB role already blocks the agent |
| C10 | **Retention period.** 3 years (PITFALLS) vs 6 years (STACK) | STACK, PITFALLS | **6 years**, first 2 easily accessible. Counsel confirms | Cheap to over-retain; impossible to fix under-retention |
| C11 | **Polling method.** IMAP (ARCH) vs Gmail API (STACK) | ARCH, STACK | **Gmail API `history.list` every 60–120 s**, covering the SENT and SPAM labels. IMAP is a fallback | Same credentials as sending; stable cursor |
| C12 | **Agent permission modes.** ARCH: `dontAsk` (configure mode), `acceptEdits` + bubblewrap (code mode). STACK: `always_ask` on destructive tools; code mode `default` + `canUseTool` (GSD needs AskUserQuestion, which `dontAsk` auto-denies) | ARCH, STACK | Configure mode: `tools: []`, MCP tools only, `dontAsk` for anything unlisted; the server-side authorization table is the real defense; destructive tools depend on **D4**. Code mode: `default` or `acceptEdits` inside the sandboxed worktree, plus `canUseTool` relaying AskUserQuestion, deny rules, and PreToolUse hooks that cover Bash. **Never `bypassPermissions`.** Verify that a crashing TS hook *blocks* the call; ARCH found that Python hooks fail open | Compatible once separated by mode |
| C13 | **How the sender runs.** A pg-boss worker (STACK) vs a dedicated process (ARCH) | STACK, ARCH | **Dedicated `prospector-sender` and `prospector-poller` units.** Connectors, crawling and integrations go in separate pg-boss queues | A UCC backfill must never starve sending or polling |
| C14 | **Warmup vs archive timing.** Warmup needs 3–6 weeks of lead time, but archive capture only lands in Phases 4–5 | FEATURES, STACK | Turn on an indefinite **Workspace Vault retention rule** for every inbox on day one. The Phase 5 poller backfills all mailbox history into Object Lock. Counsel confirms, or the firm uses a manual ramp that starts after Phase 5 | Keeps warmup off the critical path |
| C15 | **Bot-screened federal hosts.** The FAA registry ZIP and EFAST2 return HTTP 403 (Akamai) to a declared bot User-Agent | HNW (2nd pass) | **Never spoof a browser UA.** FAA: a scheduled **manual file-drop import** (SRC-5) or an FAA-approved access method (D10). Form 5500: use the **EBSA bulk datasets**, not the EFAST2 search site | Crawling-ethics rule; avoids a CFAA "gate" |

---

## Sending Recommendation and Monthly Cost

**Recommendation: option (a1).** Use a Google Workspace tenant you own, with Business Starter inboxes on secondary domains (2–3 inboxes per domain, under real names). The engine sends through the Gmail API with these defaults:
- Plain text, at most one link, no tracking.
- 30–50 sends per inbox per day, including follow-ups.
- Randomized send times within the recipient's local business hours.
- Auto-pause at >2% hard bounces or any 5.7.x response; stop if the Postmaster spam rate reaches 0.1%.

**Warmup:** Instantly Growth, used **for warmup only** during the ramp. Counsel must accept the warmup traffic as archived firm communications. Fallback: a manual ramp of 5/day per inbox, adding 5/day each week up to 30–40.

**Optional:** a 3–6 inbox M365 slice for the IB desk later.

| Option | @300/day | @1,500/day | Spam risk | Verdict |
|---|---|---|---|---|
| **(a1) Own Workspace + Gmail API** | ~$120–130 | ~$330–390 | LOW–MED | **Use** |
| (a2) Own M365 Business Basic + Graph | ~$105–115 | ~$330 | MED | Optional IB slice |
| (a3) Reseller inboxes (Zapmail, Mailforge, Inframail) | ~$2–5/inbox | ~$100–200 | MED–HIGH | **Disqualified**: you don't control the tenant, so journaling isn't guaranteed |
| (b) Instantly/Smartlead as the sender | $150–220 | $370–430 | LOW–MED | Only if you give up the engine-owned send path |
| (c) Self-hosted MTA on the VPS | +$0–20 | same | HIGH | **Do not use** |
| (d) SES/SendGrid/Postmark/Mailgun | ~$1–35 | ~$5–35 | Low until suspended | **Prohibited** by their acceptable-use policies |

**Total cost of ownership, recommended stack (USD/month):**

| Item | @300/day | @1,500/day | Conf |
|---|---|---|---|
| VPS (4 GB → 8 GB) | $24 | $24–48 | MED |
| Workspace inboxes | 9 → $63–76 | 39 → $273–328 | HIGH |
| Secondary domains | ~$6 | ~$15 | MED |
| Warmup (Instantly Growth; drop after the ramp) | $38–47 | $38–47 | MED |
| Haiku: personalization (batch) | ~$1 | ~$4–8 | HIGH |
| Haiku: page extraction + reply classification | ~$5 | ~$10–30 | MED |
| Opus: operator panel | $20–60 | $20–100 | MED |
| Email verification (MillionVerifier, unknowns only) | ~$10–15 | ~$20–55 | MED |
| Archive (S3 Object Lock ×2) + backups | ~$2 | ~$5–8 | HIGH |
| HubSpot Free, Tailscale, Postmaster, SNDS | $0 | $0 | HIGH |
| **Total** | **≈ $170–235** | **≈ $410–640** | MED |
| *If a per-mailbox archive vendor is required* | +$150–250 | +$250–600 | LOW |

**Budget separately:**
- Counsel fees.
- State registrations (e.g. VA $1,000 initial, $500 a year).
- Optional paid UCC exceptions, starting with the **CA master unload at ~$100**.
- PACER: $0 if usage stays within the $30/quarter waiver.
- A CourtListener membership (~$10/mo) if used.

Re-check vendor prices on the vendors' own sites before buying. **Do not plan 1,500/day in month one.** That volume needs about 39 warmed inboxes.

---

## Lead Sources

The three desk catalogues are merged into one ranking. Shared sources are built once and scored per desk.
- **Desks:** AF = alt finance, HNW = high-net-worth, IB = investment banking.
- **Conf:** V = checked live or on an official page; T/K = from training knowledge, re-verify before building.
- **Diff:** automation difficulty, 1 (easy) to 5 (hard).

### Unified build-first ranking

| # | Source (desk ranks merged) | Desks | Signal | Access / cost | Diff | Conf | Phase |
|---|---|---|---|---|---|---|---|
| 1 | **SEC EDGAR shared client + Form D** (data sets + real time; RELATEDPERSONS; empty RECIPIENTS = no placement agent; fund vintages) [IB #1, HNW #3] | IB, HNW | Growth raises, execs/promoters, PE fund age | Free; 10 req/s global + declared User-Agent | 1 | V | 2 |
| 2 | **EDGAR insider bundle:** Form 144, Forms 3/4/5 + data sets, Schedule 13D/13G filed by individuals [HNW #1, #2, #4] | HNW (IB activists) | Liquidity with a dollar value | Free | 1–2 | V | 9 |
| 3 | **EDGAR full-text "saved query" connector:** going concern, NT 10-K, 8-K items 1.03/2.01/2.04/3.01/5.02, 25-NSE, SC 13E3, "strategic alternatives"; liquidity bundle (golden parachutes, selling stockholders and lockups, 10b5-1 plans); XBRL sizing [IB #2, HNW #5] | IB, HNW | Public special situations; dated cash events | Free; queries live in config (form codes drift) | 1–4 | V | 9 |
| 4 | **PPP FOIA** [AF #4, IB #5, HNW #13] | All | Universe, age, headcount/payroll proxy | Free bulk. **Drop demographic fields at ingest** | 1 | V/T | 8 |
| 5 | **SBA 7(a)/504 FOIA** [AF #3, IB D8, HNW L7] | AF, IB | SBA history, lender, status, owner tenure | Free, quarterly | 1 | V/T | 8 |
| 6 | **State business registries in bulk: CT `ka36-64k6` (principals, daily, public domain) and NY `n9v6-gdp6` (Active Corporations with chairman name/address, daily) first**, then FL Sunbiz SFTP (up to 6 officers + federal tax liens), CO, OR, IA [AF #9, IB #9, HNW #13/D1] | All | Formation date, status, officers, registered agent, state of formation | Free Socrata (one generic connector) / SFTP | 1–2 | V (CT/NY), K/V3 (FL) | 8 |
| 7 | **Free UCC bulk:** CT `xfev-8smz`, OR `snfi-f79b` (monthly), CO open data [AF #1, #5, #6; IB #10; HNW D9] | All | MCA stacking; private-credit agent UCC-1s (LBO date); private-bank liens on individuals | Free Socrata | 1–2 | V | 8 |
| 8 | **Secured-party watchlists:** MCA funder dictionary (state registries + frequency mining + collateral-text classifier + masked "as Representative" filings), private-credit agents, private banks [AF #10, IB D6, HNW D9] | All | Turns UCC rows into desk signals | Derived | 2 | V3/T | 8 |
| 9 | **SEC ADV/ERA monthly files + 13F** [IB #4, HNW #12] | IB, HNW | PE/VC sponsor universe with websites; RIA partners; family offices | Free bulk | 1–2 | V | 9 |
| 10 | **SEC BDC SOI monthly** [IB #3] | IB | ~186k holdings: sponsor-backed mid-market borrowers, marks, maturities | Free bulk | 3 | V | 9 |
| 11 | **UCC secured-party sweeps:** NY, FL, CA, NM, PA, CO, OR (one query per funder per week, snapshots stamped with provenance) [AF #2, #7, #8] | AF, IB | Stacking in the top MCA states | Free portals; **per-state ToS review**; NC forbids scripts | 3 | V/V3 | 8 |
| 12 | **Bankruptcy:** PACER court RSS + claims-agent sites; CourtListener at low volume only [AF #12, IB #7] | IB, AF | New Ch. 11/7 cases, 363 sales, MCA creditors | Free feeds; documents within the $30/quarter waiver | 3 | M | 9 |
| 13 | **NPPES NPI** (Type-2 authorized officials, specialties) [AF #13, HNW #8, IB #13] | HNW, AF, IB | Practice owners, high earners | API verified: **≤200 per call; `skip` caps at 1,000, so ≤1,200 per query**. Partition the queries or use the monthly bulk file | 1 | V (API) | 9 |
| 14 | **CMS pack:** Open Payments, Medicare by provider, All Owners + CHOW (PE flag), DAC, HCRIS [HNW #9–11, IB #13] | HNW, IB | Physician investors, income proxy, facility owners, PE-owned providers, revenue | Free | 1–3 | K/W | 9 |
| 15 | **Form 5500 (EBSA bulk datasets, not EFAST2)** [IB #6; HNW D11, moved up] | IB, HNW | IB: headcount, ESOP, owner as signer, plan age, pension underfunding. HNW: small DB/cash-balance plans (owners deferring $100–300k/yr) | Free monthly bulk; **efast.dol.gov returns 403 to scripts** | 2 | M/K | 9 |
| 16 | **WARN notices** (warn-scraper subprocess) [IB #8] | IB, AF | Closures and layoffs | Free | 2 | V (package) | 9 |
| 17 | **FMCSA Company Census + licensing & insurance files** [AF #11, IB #14] | AF, IB | Trucking: factoring, fleet size, new authorities, insurance lapses | Free, daily | 1–2 | V/T | 9 |
| 18 | **OSHA ITA 300A** [IB #11] | IB, AF | Establishment headcount | Free | 1 | M | 9 |
| 19 | **Licensing boards:** CA CSLB, TX TDLR, FL DBPR, plus a **generic Socrata license connector** (CT `ngch-56tr`: 57,852 physician and 14,108 CPA records; NY attorneys `eqw2-r5nb`) [IB #12, HNW R7/R8/R15] | IB, AF, HNW | Roll-up trades, owner tenure, professionals, channel partners | Free | 1–2 | V (CT/NY), M/T | 9 |
| 20 | **USAspending + SAM extracts + SBIR** [IB #15, HNW D3] | IB, AF, HNW | Gov-contractor revenue floor, factoring, growth | USAspending verified, no key. SAM API: 10/day without a role, so use the extracts | 1–2 | V (USAspending) | 9 |
| 21 | **FTC HSR early-termination notices** [IB P4, HNW L4, moved up] | IB, HNW | Acquiring and acquired parties named before close | Free HTML list + detail pages, no API; **verified: 28,258 notices, newest Nov 24, 2026** | 3 | V | 9 |
| 22 | **IRS EO BMF + 990/990-PF TEOS XML** [HNW #6] | HNW | Foundations with assets; trustees; estate counsel as channel | Free, monthly | 1–3 | V | 9 |
| 23 | **FAA Aircraft Registry** [HNW #7] | HNW | Jet/turbine owners (scoring booster only) | **Manual file-drop import** (ZIP returns 403 to scripts; don't spoof) | 2 | K/V (403) | 9 |
| 24 | **Domain discovery:** Overture Maps Places, RDAP, Wayback, EDGAR `website` field | All | Business → website (the weakest link) | Free | 1–2 | T | 3 |
| 25 | **PE portfolio crawler (seeded from ADV websites) + M&A press-release RSS** [IB #4, P5] | IB | Hold periods, add-on theses | Free | 3 | M | 9 |
| 26 | **Franchise FDD Item 20** [HNW #15, IB L11] | HNW, IB, AF | Multi-unit franchisees | Free PDFs | 4 | K | 12 |
| 27 | **City open data** (licenses, permits, inspections, liquor) [AF #15] | AF | Vertical targeting | Free Socrata | 1–2 | T | 12 |
| 28 | **HELOC / real estate:** FL DOR NAL, TX CAD, NYC ACRIS/PLUTO, statewide parcels, wealthy-county assessors, CT sales `5mzw-sjtu` (no party names) [AF #14, HNW #14] | AF (gated), HNW (booster only) | Owner-occupied equity; luxury homes | Free; AZ/WA/KY commercial-purpose rules | 2–4 | T/K/V | 12 (**counsel-gated**) |

**Ranking logic:**
- Ranks 1–3 and 9–10 share one host (SEC), were verified live and raise no ToS problems, so they fill the IB and HNW desks first.
- Ranks 4–8 are the shared universe layer, where entity resolution gets built. CT and NY Socrata lead because they were verified daily feeds, and one generic Socrata connector covers business registries and license data in several states.
- Sweeps and the long tail come later; they are good work for Claude code mode.
- HNW sources that carry only home or LLC addresses (aircraft, property, airmen, vessels, CT principals' residence addresses) **only boost identities that are already reachable**. Residence addresses are used for identity matching only, never for postal mail.

**Each connector manifest must declare:** `source_id`, `legal_basis`, `terms_url`, `allow_automation`, `commercial_use_ok` (the scheduler refuses `no`), `contains_home_address`, `state_restrictions`, `retention_days`, `do_not_use_fields`, `license_terms`, and `access_mode` (`api` / `bulk` / `manual_drop`).

### Combined DO-NOT-USE list

| Source / practice | Reason | From |
|---|---|---|
| FEC individual contributions (including employer/occupation as a scoring feature) | 52 U.S.C. §30111(a)(4); **11 CFR 104.15 (verified on eCFR)**; the FEC salts reports with fake names | HNW |
| State and local campaign-finance contributor data | Similar bans; excluded as a category | HNW |
| Voter files (including owner date of birth for IB succession scoring) | Election-use-only statutes, some criminal | HNW, IB, PITFALLS |
| DMV / vehicle records | DPPA, 18 U.S.C. §§2721–2725 | HNW |
| LinkedIn, Sales Navigator, Indeed | ToS; out of scope | All |
| ToS-protected aggregators: AngelList/Wellfound, Crunchbase (beyond manual lookups), PitchBook, BizBuySell/BizQuest/DealStream (manual comps only), ZoomInfo/Apollo previews, Forbes, bizjournals, Inc. 5000 (manual only), Super Lawyers/Castle Connolly, BBB | Contract; CFAA risk | HNW, IB, AF |
| Google Places as a stored database; Yelp Fusion | ToS bans caching; paid. Live enrichment only | AF, IB |
| People-search sites | ToS; they are data brokers themselves | HNW |
| **FINRA BrokerCheck bulk/scraping** (verified: FINRA ToS bars building a database or using "scraping or harvesting tools (including robots)"); NASBA CPAverify | Contract; use SEC ADV bulk files and state open data | HNW |
| Washington State agency lists of individuals (in AZ/KY, file the commercial-purpose declaration or skip) | RCW 42.56.070(8) | HNW |
| NPPES Direct / HIE addresses | Clinical exchange channels | HNW |
| Probate, divorce, lottery and obituary mining | Policy (vulnerable persons) | HNW |
| Unredacted 990 Schedule B donor lists | IRC §6104(b) | HNW |
| Bought, rented or appended email lists | CAN-SPAM and provider policies | HNW, STACK |
| PPP race/ethnicity/gender/veteran fields | ECOA / Reg B; drop at ingest | AF |
| Automating where terms or controls forbid it: NC UCC (bulk only), DE UCC (authorized searchers only), NYSCEF (CAPTCHA), any CAPTCHA or login wall, **spoofing a browser UA past bot screens (FAA registry, EFAST2)** | Contract + CFAA "gate"; no CAPTCHA solving, residential proxies or stealth | AF, HNW, PITFALLS |
| CourtListener commercial bulk use without an agreement | Membership terms | IB |
| OpenCorporates free API; Apify UCC actors | Share-alike / non-commercial terms; paid plus ToS risk | AF |
| Selling, sharing or swapping prospect lists (including with partner funders or issuers) | Would make the firm a data broker | PITFALLS, HNW |
| **Content rule:** quoting lien, lawsuit, donation or wealth details in emails | Complaint magnet; Reg BI drift | AF, HNW, FEATURES |

**Restricted (score boost only, never cited in emails):** donor honor rolls, assessor wealth data, private-bank UCC liens on individuals, airmen and vessel registries, CT principals' residence addresses.

---

## Operator Decisions to Confirm

The operator chose **"only template approval needs my click."** The research proposes some additional human controls. Record each decision in REQUIREMENTS.md before the phase that implements it.

| # | Proposed extra human action | Proposed by | Recommended default | If declined |
|---|---|---|---|---|
| D1 | **Clearing a circuit-breaker pause** | ARCH (human-only); FEATURES (human or Claude) | Claude may resume with a recorded reason at a **reduced cap (e.g. 50%)**, once the metric has recovered. A second trip within 7 days needs a human click. The system never auto-resumes | Claude resumes with a reason every time; still never auto-resume |
| D2 | **Lifting a suppression** | ARCH, FEATURES SUP-3 | **Human-only with TOTP**, recorded as a `suppression_lifts` row. Claude can add suppressions but never remove them | Not recommended: this is a CAN-SPAM floor. Lifts are rare, so the click costs little |
| D3 | **Deploying changes to protected paths** (`guard/`, `edge/`, `api/authz`, `deploy/`, `deployer/`, `tests/guard/`, destructive migrations) | ARCH, STACK, PITFALLS | **Human approval with re-auth on the protected diff only.** All other deploys stay click-free, gated by tests and rollback | Option B: the agent can never touch protected paths, and they change only in human-run SSH sessions. **Never** auto-deploy protected changes |
| D4 | **Destructive or wide-blast Claude actions** | FEATURES CLAUDE-4; STACK `always_ask` | Reversible changes inside the hard ceilings: action card + undo, no click. **Irreversible actions** (deleting data, cancelling large batches): simulate → preview → apply click | Action cards + undo for everything |
| D5 | **Claude tool calls after reading untrusted text** | PITFALLS 13 | The panel **never sees raw reply or page bodies while tools are on** (structured summaries only), so this confirmation rarely triggers. Keep it as a backstop | Rely on server-side authorization alone |
| D6 | **Unpausing after an archive or reconciliation alarm** | ARCH | **Human-only** (a books-and-records incident) | Claude resumes once reconciliation shows 0 missing; not recommended |
| D7 | **Enabling counsel-gated scopes** (HELOC flag, an alt-finance state, 506(b)-eligible campaigns) | PITFALLS 4/7/8 | **Human-only**, with the counsel memo reference recorded | None |
| D8 | **Opt-out replies to HubSpot** (not a click) | FEATURES REPLY-4 | Push labelled `opt-out` **and** suppress | Suppress only |
| D9 | **Re-auth method for approvals** | PITFALLS, STACK | TOTP; passkey optional | — |
| D10 | **Recurring manual FAA registry import** (a chore, not an approval) | HNW (2nd pass) | Weekly operator download into the file-drop folder, or ask FAA for an approved automated method. **Never spoof a UA.** Alternative: skip FAA in v1 (it is only a scoring booster) | Skip FAA |

---

## Pre-Launch Counsel Checklist

**Gates:**
- Items 1–9 before the first real prospect email.
- Items 10–12 before the alt-finance desk sends.
- Item 13 before any HELOC work.
- The rest before the related source or feature ships.

1. **FINRA 2210 classification.** All templates are treated as retail communications needing pre-use approval, on every desk including MCA/SBA. Confirm whether the firm is in its first year of membership (2210(c)(1) filing 10 business days before first use) and confirm 2210(b)(4) record retention. Monitor Regulatory Notice 26-14 (not in effect).
2. **Slot-filled templates.** Confirm that bounded, validated slot values keep each email "the approved communication." Set the Reg BI line for HNW personalization. Approve the deny-lexicon and the sampled post-send review.
3. **Self-supervision.**
   - Document the 3110(b)(6)(C) small-firm exception in the WSPs, or name another or outside reviewer.
   - Approve the 3110(b)(4) review design.
   - Decide whether code changes to compliance controls need principal sign-off (ties to D3).
   - Confirm what agent supervision the FINRA 2026 Oversight Report expects.
4. **17a-4 self-archive.** Confirm that S3 Object Lock in compliance mode (Cohasset-assessed), with a second-region copy and the **operator as designated executive officer** (Release 34-96034), satisfies 17a-4(f) for this firm, or whether a vendor is expected. Confirm 6-year retention and the early-warmup backfill approach (C14).
5. **Books-and-records scope.** Are Claude conversations, agent audit logs and approval records books and records (default: archive them)? Is warmup traffic acceptable?
6. **506(b) / 506(c).**
   - The investor-network questionnaire and the evidence of a substantive pre-existing relationship (C&DI 256.29/256.31, Lamp, Citizen VC).
   - Rule 152 integration analysis.
   - The 506(c) verification path for each deal.
   - 3(c)(1)/3(c)(7) fund limits; CFTC 4.7/4.13 if any fund is a commodity pool; FINRA 5123 filing.
7. **CAN-SPAM and Cal. B&P §17529.5.** Solicitation wording and footer. Whether pattern inference or decoding obfuscated addresses counts as an aggravated violation (C7/C8). WHOIS and From identification (*Balsam*).
8. **2210(d)(3) firm name.** Desk brands and secondary domains, DBA registration, "Member FINRA/SIPC."
9. **Incidents.** Notification and self-reporting posture for a send after unsubscribe, unapproved content going out, or an archive gap.
10. **State commercial-financing registration and disclosure.**
    - **TX HB 700: providers *and brokers* register with the OCCC; the reported deadline of Dec 31, 2026 is TIME-CRITICAL.**
    - VA SCC; UT; MO SB 1359 broker registration; CT; GA; FL; KS.
    - CA AB 2116 (licensing from July 1, 2028).
    - Whether BD status exempts the firm.
    - Then fill in the jurisdiction table the send path enforces.
11. **MCA messaging and structure.** Substantiation for refinance and consolidation claims. Tortious-interference risk in stacked-position outreach. Distress segments and FTC Act §5 / UDAP. The MCA entity structure; 3270/3280 vs Rule 3290 (effective date unconfirmed); Form BD.
12. **Privacy and data-broker status.** CA Delete Act / DROP, VT, TX, OR. CCPA thresholds. GLBA scope (prospects aren't covered). **Reg S-P (2024 amendments)** for prospect PII. The no-list-sharing rule, including with partner funders.
13. **HELOC** (the flag stays off until cleared). NMLS/SAFE Act licensing per state, or a referral structure. TILA/Reg Z advertising, RESPA §8, ECOA/fair lending, FCRA.
14. **IB and HNW channels.** Placement-agent outreach. Referral fees to RIAs, angel groups or finders.
15. **Source terms.** NPPES marketing use; SBA small-business-search emails; AZ/WA/KY commercial-purpose rules; per-state UCC terms; NY Open Data terms; the FAA access method (D10); confirm the DO-NOT-USE list.
16. **TCPA / state mini-TCPA** before any phone or SMS feature (phones are stored as `consent = none`).

---

## Implications for Roadmap

**Principle (ARCHITECTURE, FEATURES and PITFALLS agree):**
- Close the loop early on Form D.
- Land all hard floors together, before the first real email.
- Give Claude configure powers after the API and audit log exist, and code powers only after deploys are gated and reversible.
- Widen sources after the loop is proven.

**Parallel non-code track, starting in Phase 1:**
- Engage counsel (TX HB 700 is urgent).
- Buy secondary domains with firm-identified WHOIS.
- Set up the Workspace tenant, SPF/DKIM/DMARC (`p=none` + rua) and Vault retention.
- Start warmup so inboxes are ready by the Phase 5 gate.
- Open a separate AWS archive account.

### Phase 1: Foundation and Compliance Data Model
**Rationale:** constraints, roles and triggers must exist before any data does, and the protected-core boundary must exist before an agent can touch code.
**Delivers:**
- TS skeleton; Postgres 18 + drizzle; DB roles (app, agent, migrator); append-only triggers; hash-chained `audit_events`; `config_versions`; `principals`.
- pg-boss; systemd units; heartbeats + an external dead-man ping.
- Deploy v0 (release dirs, symlink switch, health check; run by the human); backups.
- `PROTECTED_PATHS` manifest.
- Schemas: offerings and relationship evidence, jurisdiction table, suppression, source-terms registry, data-flow register, phone `consent=none`.

**Addresses:** AUDIT-1; schemas for SUP-1, TPL-6 and SRC-4.
**Avoids:** Pitfalls 5, 9, 14, 15, 17, 19.

### Phase 2: Connector Framework + EDGAR/Form D
**Rationale:** the Form D code works, it's an API, and it yields named people.
**Delivers:**
- Connector interface and manifest (including `access_mode`).
- `PoliteHttp` with a shared per-host token bucket, robots handling and block detection.
- `raw_records`; the Form D port (the `.py` as oracle); deterministic entity resolution v0; signals; scoring v0; read-only lead browser.

**Uses:** pg-boss, undici, p-queue, zod.
**Implements:** SRC-1..7, ER-1/2/4, SCORE-1.

### Phase 3: Contact Discovery
**Rationale:** reachable, verified contacts are the bottleneck, and finding each company's website is the weakest link of the loop.
**Delivers:**
- Domain discovery: EDGAR `website`, Overture Places, RDAP, name/address matching, a blocklist of aggregator domains.
- Crawlee crawl with an honest User-Agent; deterministic extraction with a Haiku fallback.
- Officer cross-reference.
- Email inference only with evidence (C8).
- Verification ladder: MX → optional low-rate RCPT probe from a non-sending IP → catch-all treated as unknown.
- Paid-verifier hook; per-field provenance; geo filter.

**Addresses:** ER-3, CRAWL-1..4/6, EMAIL-1..6.
**Avoids:** Pitfalls 12 and 18; C7.

### Phase 4: Compliance Send Core
**Rationale:** the legal floors must ship together.
**Delivers:**
- Template versions; content-hash approval with TOTP; a **minimal approval UI** with rendered samples.
- Typed slots with validators and fallbacks; Haiku batch personalization in a quarantined, tool-less context.
- `guard/`: two-phase suppression check, `finalize()`, Object Lock archive-before-send (C4/C5), approvals, hard ceilings.
- `edge/` RFC 8058 unsubscribe endpoint.
- MIME builder; Gmail API transport; at-most-once state machine; Message-IDs stored at send.
- Sequences; offering binding; state gates.

**Addresses:** TPL-1..7, SUP-1..3, SEND-6/7/12, ARCH-1, AUDIT-2.
**Avoids:** Pitfalls 1, 3, 4, 5, 6, 10, 13.

### Phase 5: Reply Loop, Reconciliation, HubSpot → Thin-Loop Milestone
**Rationale:** proves the core value end to end.
**Delivers:**
- Gmail history polling (INBOX, SENT, SPAM); inbound archiving and backfill; a reconciler that pauses sending on a mismatch.
- Bounce-report (DSN) parser; RFC 3834 auto-reply detection; opt-out handling; Haiku classifier; company-level stop.
- Warm-lead outbox → HubSpot Service Key.
- Supervision review queue (REPLY-7).

**Milestone gate:**
1. Run the full loop on seed inboxes, with injection fixtures and the "looks done but isn't" checklist.
2. **Counsel sign-off on items 1–9.**
3. First real low-volume sends from 1–3 warmed inboxes on the **IB/HNW** desks.

### Phase 6: Control UI + Claude Configure Mode
**Rationale:** the API, the audit log and a real loop now exist.
**Delivers:**
- Screens 1–13 (Hono + htmx, Tailscale, TOTP).
- Configure mode: `tools: []`, MCP tools that mirror API routes, untrusted-content wrapping, structured summaries only, action cards + undo, `simulate_*`, audit hooks, SSE, resumable conversations, spend caps.

**Addresses:** CLAUDE-1..5/7/8, DIFF-7.
**Settles:** D1, D4, D5.

### Phase 7: Multi-Desk Deliverability and Scale-Up
**Rationale:** volume is capped by warmed inboxes, and three desks sending needs the cross-desk lock.
**Delivers:**
- Three desks × domain pools × inbox pools.
- Ramp planner with recipient time zones, jitter and DST tests; sticky inboxes; per-recipient-domain throttle.
- Breakers (D1 policy); kill switches.
- DNS, Spamhaus DQS and Postmaster checks; deliverability dashboard.
- ER-6 cross-desk lock; SUP-4 HubSpot customer import.

**Addresses:** SEND-1..5/8..11, DELIV-1/2/3/6.
**Avoids:** Pitfalls 11 and 15.

### Phase 8: Alt-Finance Sources and Desk Launch
**Rationale:** highest-value signal, hardest data, state-law gated. Builds the shared universe layer. Can run in parallel with Phases 6–7 once Phase 5 closes.
**Delivers:**
- **(A)** PPP + SBA FOIA; a generic Socrata connector (CT/NY registries first); FL Sunbiz SFTP; CO/OR; free CT/OR/CO UCC; the MCA funder dictionary; stacking and lifecycle rules; fuzzy entity resolution + review queue; jurisdiction gates.
- **(B)** Throttled secured-party sweeps on NY/FL/CA/NM/PA/CO/OR, after per-state ToS review.

**Gate:** alt-finance sends stay blocked until counsel items 10–11 are cleared.
**Addresses:** SCORE-2, DIFF-2/3; ranks 4–8 and 11.

### Phase 9: IB and HNW Source Depth
**Rationale:** mostly SEC data plus verified hosts. Can run in parallel with Phase 8.
**Delivers:**
- EDGAR insider bundle; saved-query distress and liquidity connector; ADV/ERA + 13F; BDC SOI normalizer.
- PE portfolio crawler + M&A RSS; FTC early-termination notices.
- PACER RSS + claims agents (C3); WARN subprocess (C2); Form 5500 from EBSA bulk files (IB + HNW); OSHA; FMCSA; licensing boards and Socrata licenses; USAspending, SAM extracts, SBIR.
- NPPES (partitioned queries or bulk) + the CMS pack; IRS BMF/990; FAA via manual import (D10).
- IB scoring per segment; HNW weights with reachability and freshness decay.

**Addresses:** SCORE-3/4; ranks 2–3, 9–10 and 12–25.

### Phase 10: Hardened Deploy Pipeline
**Rationale:** the prerequisite for any agent-driven code change.
**Delivers:**
- Deployer running as its own Unix user from a human-installed copy, with narrow sudoers.
- Path-scope gate and protected-path hash gate (D3).
- Scratch-database tests, including the protected invariant tests; additive-migration lint; `pg_dump` before migrating.
- No deploys during send windows; dry-run canary on seed inboxes; health checks on business invariants; rollback that also pauses sending; fast-forward push to GitHub.

**Avoids:** Pitfall 14.

### Phase 11: Claude Code Mode
**Rationale:** only after Phase 10. Its first payoff is the long tail of connectors.
**Delivers:**
- Code-job lifecycle; worktrees at the repo root; sandboxed `claude-dev` user with a network allowlist and no production secrets.
- GSD dispatch; AskUserQuestion relay; deny rules + PreToolUse hooks that cover Bash; `.planning/` writes shown as diffs.
- Task card (diff, tests, deploy, rollback); budget, turn and wall-clock caps.

**Addresses:** CLAUDE-6, DIFF-9.

### Phase 12: Gated Scopes, Long Tail, Supervision Hardening
**Rationale:** depends on counsel answers and accumulated data.
**Delivers:**
- HELOC connectors and desk (after counsel item 13).
- FDD Item 20; city open data; the remaining UCC states (paid exceptions, starting with the CA master).
- Regulator export bundle; restore drills; retention jobs.
- v1.x differentiators: DIFF-5, DIFF-8, DMARC/Postmaster, A/B of approved variants, OOO rescheduling, daily digest.

### Phase Ordering Rationale

- **Dependencies:**
  - Phase 4 needs Phase 3 contacts and the Phase 1 schema.
  - Phase 5 needs the Message-IDs stored in Phase 4.
  - Phase 6 needs the real API built in Phases 1–5.
  - Phase 11 needs Phase 10.
  - Provenance and verification status must be stored from Phases 2–3 onward, or DIFF-5 and DIFF-8 get expensive later.
- **Grouping:**
  - The hard floors ship as one phase, because a partial floor is no floor.
  - Sources are grouped by desk and host family; each connector is an independent plan/test unit.
- **Pitfall avoidance:**
  - Counsel and warmup start in Phase 1 because of their lead times.
  - The first real sends are IB/HNW, because alt finance is gated by state registrations and HELOC by licensing.
  - The floors predate the agent: DB roles in Phase 1, guard in Phase 4, deployer in Phase 10, code mode in Phase 11.
  - Volume follows the warmup curve, not the calendar.
- **Parallelism:**
  - Phases 8–9 run alongside Phases 6–7 once Phase 5 closes.
  - The ops/counsel track runs throughout.

### Research Flags

Many non-SEC facts were unverified because hosts were blocked and the search budget ran out. Each phase marked YES or MEDIUM below should open with `/gsd:plan-phase --research-phase <N>`.

**Host status after the HNW second pass:**
- **Now allowed and verified:** `npiregistry.cms.hhs.gov`, `www.finra.org`, `www.ecfr.gov`, `www.ftc.gov`, `api.usaspending.gov`, `data.ny.gov`, `data.ct.gov`.
- **Still blocked:**
  - `registry.faa.gov` and `www.efast.dol.gov` return HTTP 403 (Akamai). These are access blockers; do not work around them.
  - `api.sam.gov` is not on the allowlist.
  - `data.cms.gov`, `openpaymentsdata.cms.gov`, `fec.gov`, `sba.gov` and state legislature sites were unreachable at the second pass; re-check them.

**By phase:**
- **Phase 1 (low):** the pg-boss 12.40 API at the pinned version; drizzle role/trigger migrations; current VPS prices.
- **Phase 2 (low):** the EDGAR full-text search 10k-hit ceiling and daily `form.idx` paths.
- **Phase 3 (YES):**
  - Overture Places schema and licence.
  - RDAP limits.
  - VPS port-25 policy.
  - The Crawlee 3.18 header override.
  - Skip Cloudflare challenges (never evade).
  - Counsel answers on C7/C8.
- **Phase 4 (YES):**
  - FINRA rule text (finra.org is now reachable): 2210(b)(4), (c)(1), (d)(3); 3110(b)(6); FAQs on variable-field templates.
  - Gmail API quota and domain-wide-delegation setup.
  - **Whether Workspace DKIM signs `List-Unsubscribe`/`List-Unsubscribe-Post`** (check the `h=` tag on a test send).
  - Object Lock Cohasset scope and the write-only IAM policy.
  - Haiku batch and caching behaviour.
- **Phase 5 (MEDIUM):** the HubSpot Service Key API, the Free-tier custom-property limit, search and association limits; Gmail `history.list` quota for ~40 inboxes.
- **Phase 6 (MEDIUM):** pin the TS Agent SDK and verify `permission_policy`, `canUseTool`, `maxBudgetUsd`, `maxTurns`, `includePartialMessages`, and **whether a crashing PreToolUse hook blocks or fails open**.
- **Phase 7 (YES):** Instantly warmup-only pricing and ToS; Workspace AUP enforcement; Postmaster v2 thresholds; Spamhaus DQS; the M365 Preservation Lock tier, if relevant.
- **Phase 8 (YES, per state and per dataset):**
  - CT `columns.json`; OR `snfi-f79b` fields; CO dataset IDs.
  - SBA/PPP data dictionaries.
  - FL Sunbiz SFTP access and terms (CT/NY are already verified).
  - Portal ToS and HTML for the sweep states.
  - VA/UT/CT/TX registry formats.
  - CA master-unload price; AR/MS/NE/NV platform migrations.
- **Phase 9 (YES):**
  - CMS datasets (Open Payments IDs, All Owners/CHOW fields, DAC grad-year field, HCRIS) and NPPES marketing terms.
  - EBSA Form 5500 bulk URLs and DB plan codes.
  - FAA access method (D10) and MASTER.txt layout.
  - OSHA ITA URLs.
  - FMCSA Socrata IDs.
  - SAM extracts (allowlist needed).
  - CourtListener tier and commercial terms; PACER RSS coverage; claims-agent ToS.
  - warn-scraper packaging.
  - Federal Register API.
  - Schedule D 7.B.(1) bulk availability.
  - The FTC early-termination HTML structure (the content itself is verified).
- **Phase 10 (low-medium):** bubblewrap/socat on the distro; `LoadCredential`; sudoers scope.
- **Phase 11 (MEDIUM):** GSD 1.42.3 reinstall (hooks hard-code the Node path); slash-command names; npm in the sandbox allowlist.
- **Phase 12 (YES):** county property access and terms; the NMLS state matrix; 17a-4 export format; Reg S-P; FDD PDF extraction.

**Standard patterns (light research):** Phases 1, 2 and 10.

---

## Confidence Assessment

| Area | Confidence | Notes |
|---|---|---|
| Stack | MEDIUM-HIGH | Versions, the SDK, pricing, sender rules and 17a-4 are HIGH. Vendor prices are MEDIUM/LOW. Gmail quotas and Preservation Lock licensing are unverified |
| Features | MEDIUM | Competitor features come from vendor marketing. Regulatory points come from summaries. Dependencies and the MVP cut are consistent across files |
| Architecture | MEDIUM-HIGH | Standard patterns are HIGH. SDK facts were checked for Python, so re-verify the TS spellings. Compliance mechanics wait on counsel |
| Pitfalls | MEDIUM | Strong on enforcement history and provider rules. Several items rest on [TRAINING]. [COUNSEL] items are open by design |
| Lead sources | MIXED | HIGH: SEC, IRS, plus NPPES API, FTC early-termination notices, USAspending and CT/NY open data (2nd pass). MEDIUM: the UCC state table. LOW-MEDIUM: CMS datasets, FAA layout, SBA fields, courts, property, city data, most licensing boards |

**Overall confidence:** MEDIUM. The direction (stack, architecture, phase order, floors) is solid once the conflicts are resolved. The open items are source verification, vendor prices, and counsel answers that gate specific desks.

### Gaps to Address

- **Counsel answers** gate the first send, the alt-finance desk and HELOC. **TX HB 700 is urgent.**
- **Domain discovery without paid APIs** is the weakest link. If Phase 3 yields are poor, fall back to manual or file-drop domains for high-score leads.
- **Bot-screened federal hosts** (FAA, EFAST2) need a manual import or bulk-file workaround, not verification.
- **Non-SEC source facts** must be verified at the start of each connector's phase.
- **Vendor prices** must be re-checked before purchase.
- **TS Agent SDK hook semantics** must be checked in Phase 6.
- **Gmail placement and tenant-lock risk** are anecdotal. Spread inboxes across domains, keep 1–2 spare warmed inboxes per desk, and consider an optional M365 slice.
- **Free verification yield:** the paid hook is budgeted at ~$20–55/mo.
- **Owner age and private-company revenue** are triangulated. Store ranges and anchor counts, never point estimates.

---

## Sources

### Primary (HIGH confidence)
- Anthropic pricing, models and prompt caching (platform.claude.com); Agent SDK overview, permissions, hooks, custom tools, sessions, streaming; Claude Code sandboxing (code.claude.com).
- npm registry (2026-11-28); Crawlee 3.18.2 typings; nodejs.org index; PostgreSQL 18.7 notes.
- SEC EDGAR live: full-text search counts; Form D / Crowdfunding / Reg A / BDC / ERA / 13F / insider data sets opened; Accessing EDGAR Data; C&DIs 256.23 and 256.29–256.36; Citizen VC; Latham & Watkins 2025.
- IRS EO BMF and 990 downloads.
- Second-pass live checks: NPPES API (fields, 200 limit, skip cap 1,000); FINRA Terms of Use; 11 CFR 104.15 (eCFR); FTC early-termination notices (28,258; newest Nov 24, 2026); USAspending `spending_by_award`; data.ny.gov `eqw2-r5nb`, `n9v6-gdp6`, `9twf-9yig`; data.ct.gov `ka36-64k6`, `ngch-56tr`, `5mzw-sjtu`.
- SEC Release 34-96034; AWS S3 Object Lock Cohasset 2026; GCS Cohasset 2023.
- Gmail sender guidelines; Outlook high-volume requirements; Exchange MERRL/TERRL.
- FINRA RNs 20-21, 24-09 and 07-59; SEC off-channel sweeps; Cal. B&P §17529.5 / *Balsam*; CCPA B2B expiry; CA DROP; VA sales-based financing code; SAFE Act; PACER pricing; Cloudflare AI-crawler default; EchoLeak; Replit incident; the lethal trifecta.
- warn-scraper 1.2.143 and juriscraper 4.0.6 wheels inspected.

### Secondary (MEDIUM confidence)
- State UCC portals and fee regulations via official-page excerpts; data.sba.gov dataset pages; FL Sunbiz downloads; DOL 5500 and OSHA ITA dictionaries; FMCSA catalog; GSA Entity API; USPTO ODP; CMS SNF All Owners dictionary.
- Commentary on RN 26-14 and Rule 3290; TX HB 700 (Orrick, Mayer Brown); CA AB 2116; MO SB 1359.
- HubSpot limits, legacy private-app sunset, Service Keys (search snippets); Free Law Project membership change (third party); Workspace/M365 pricing via search.
- Competitor features (vendor pages and reviews).

### Tertiary (LOW confidence; validate in phase research)
- Pricing for sending platforms, reseller inboxes, verifiers and archive vendors.
- Workspace suspension anecdotes; M365→Gmail placement; VPS port-25 defaults.
- [T]/[K] facts: FMCSA, CMS Open Payments/DAC/HCRIS, FAA file layouts, USCG, Overture/OSM, city data, assessors, ACRIS, licensing boards (beyond CT/NY), Census, HMDA, franchise registries, state commercial-financing registries, the MCA funder seed list, CCPA thresholds, data-broker details.
- Heuristics: 30–50 sends/inbox/day, revenue per employee, EBITDA ≈ debt/5, owner-age proxies.

---
*Research completed: 2026-11-28*
*Ready for roadmap: yes*
