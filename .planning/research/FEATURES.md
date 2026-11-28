# Feature Research

**Domain:** Public-data prospecting and multi-domain cold email engine for a FINRA broker-dealer (alt finance / HNW / investment banking desks), single operator who is also the registered principal, with a Claude operator panel built into the control UI
**Researched:** 2026-11-28
**Confidence:** MEDIUM overall. Competitor feature sets come mostly from vendor marketing and third-party reviews (MEDIUM/LOW). Regulatory points come from FINRA/SEC-derived law-firm summaries (MEDIUM). finra.org could not be fetched directly from this session, so rule text was not read first-hand.

---

## How to read this file

The comparison set is Apollo, Clay (incl. Claygent), Instantly, Smartlead, lemlist, UCC lead-list vendors for MCA brokers, Grata/SourceScrub (IB sourcing), MCA CRMs (Centrex, LendSaaS) and AI-SDR products (11x, Artisan, Instantly AI agents).

That set covers four product types, and this engine replaces parts of all four:

| Product type | What they sell | What this engine takes from them | What it deliberately does not copy |
|---|---|---|---|
| Data / list vendors (Apollo, UCC list sellers, Grata) | A database of contacts or companies | Filters, signals, scores, provenance | A licensed database (free sources only) |
| Enrichment workbenches (Clay, Claygent) | Spreadsheet-like enrichment + AI web research | Per-row web research, waterfalls, column-level provenance | A general-purpose spreadsheet UI |
| Sending platforms (Instantly, Smartlead, lemlist) | Inbox rotation, warmup, sequences, unified inbox | Rotation, caps, ramps, auto-pause, stop-on-reply, unibox | Open tracking, free-form AI copy, warmup network (buy, don't build) |
| AI SDRs (11x, Artisan) | "Autonomous" outbound + AI reply agents | Unattended loop, AI research for personalization | Autopilot replies, AI-written unapproved copy |

**Standard for "table stakes" here:** the things one operator needs to run the loop *signal → verified contact → approved email from the right domain → reply detected → warm lead* unattended, without burning domains or failing a FINRA exam. It does **not** mean "everything Instantly has."

Feature IDs (e.g. `SRC-1`) are stable so requirements can reference them.

---

## Feature Landscape

### Table Stakes (Users Expect These)

#### A. Source connectors and scheduling

| ID | Feature | Why Expected | Complexity | Notes |
|---|---|---|---|---|
| SRC-1 | Pluggable connector interface (one module per registry/state) with a common output schema (entity, filing/event, people, addresses, raw evidence) | Every list vendor and Apify UCC actor is per-state or per-registry; coverage is uneven, so sources must be added one at a time | MEDIUM | Interface: `discover(cursor) → records`, `normalize(raw) → canonical`, declared rate limit, declared terms/robots notes. Seed: existing `tools/form_d_prospects.py` |
| SRC-2 | Per-source schedule (cron), per-host rate limit, retry with backoff, incremental cursor/watermark | Daily-refresh UCC lists are the norm in the MCA lead market; re-pulling full history is wasteful and abusive | MEDIUM | SEC: 10 req/s plus declared User-Agent. State portals: much lower and often unstated, so default to conservative (e.g. 1 req / 2–5 s) |
| SRC-3 | Run history per source: started/finished, fetched/new/updated/errors, last error, health badge | Operator must see "Florida UCC hasn't produced anything in 3 days" without reading logs | LOW | Feeds dashboard + Claude's `get_source_runs` tool |
| SRC-4 | Raw evidence capture: store the raw response (HTML/JSON/XML/PDF) or a hash + pointer, fetch time, URL, connector version | PROJECT.md data-provenance constraint; debugging parsers; defending "where did you get my email" | MEDIUM | Content-addressed blob store on disk; prune raw blobs after N days but keep hash + parsed fields forever |
| SRC-5 | Non-scrape ingestion modes: bulk file import (CSV/XML/ZIP from state bulk-data programs or FOIA), manual CSV upload with column mapping | Many state UCC portals block bulk download, use CAPTCHAs, or export images. A scrape-only framework covers only a few states | MEDIUM | First-class "source type = file drop", same normalization pipeline |
| SRC-6 | Enable/disable, "run now", and dry-run (fetch + parse, no writes) per source | Needed to test new connectors safely, and by Claude when it adds a source | LOW | Dry-run output shown as a sample table in the UI / Claude panel |
| SRC-7 | CAPTCHA / block detection that marks a source `blocked` and stops instead of retrying | Retrying into a CAPTCHA wall gets the VPS IP banned and can breach portal terms | LOW | Detect HTTP 403/429, CAPTCHA markers, and sudden zero-result runs |

#### B. Entity resolution

| ID | Feature | Why Expected | Complexity | Notes |
|---|---|---|---|---|
| ER-1 | Canonical Company record keyed on strongest available ID (state + SOS entity number > SEC CIK > EIN if present > normalized name + address) | Same business shows up as UCC debtor, SOS entity, Form D issuer and website; without this you email it 3 times from 2 desks | HIGH | Name normalization: case-fold, strip punctuation and suffixes (LLC, Inc, Corp, Co, DBA), "&"→"and", collapse whitespace. Address normalization (USPS-style) |
| ER-2 | Deterministic match first, fuzzy second, with a confidence score and the evidence behind each link | Fuzzy-only matching merges "ABC Plumbing LLC (TX)" with "ABC Plumbing Inc (FL)" | HIGH | Fuzzy: trigram / Jaro-Winkler on normalized name, blocked by state + ZIP3. Below threshold → review queue, never auto-merge |
| ER-3 | Company ↔ domain linking (website discovery) with confidence | The crawler and email inference need a domain; UCC/SOS records almost never include one | HIGH | Candidates from SOS filings, Form D, search of the business name + city, email domains found in filings. Verify by matching name/address/phone on the site. Watch for directory/aggregator domains (Yelp, BBB, Facebook), which must never count as "the company domain" |
| ER-4 | Person records linked to companies with role + source (SOS officer, registered agent, Form D related person, website team page) | Officer cross-referencing is in PROJECT.md; registered agents are often law firms or agent services and must be excluded as prospects | MEDIUM | Maintain a registered-agent-service blocklist (CT Corporation, CSC, Northwest, LegalZoom, etc.) |
| ER-5 | Manual merge / split in the UI, recorded in audit log | Every resolver makes mistakes; the operator needs a fix button | MEDIUM | Merges must be reversible (keep link table, not destructive merge) |
| ER-6 | Cross-desk ownership lock: one company / person is "owned" by at most one active desk sequence at a time, with priority rules | A business with stacked MCAs might also be an IB sell-side prospect. Getting cold email from two of the firm's domains in one week looks like spam and links the domains' reputations | MEDIUM | Default priority configurable (e.g. IB > alt finance > HNW for companies). Cooldown after a sequence ends (e.g. 90–180 days) before any desk re-contacts |

#### C. Lead scoring per desk

| ID | Feature | Why Expected | Complexity | Notes |
|---|---|---|---|---|
| SCORE-1 | Rules-based, per-desk scoring with editable weights and a visible "why this score" breakdown | Grata/SourceScrub sell "signals"; MCA brokers sort UCC lists by recency and stacking. The operator needs to see and tune why someone is being emailed | MEDIUM | Store score components, not just a total. Rules editable by UI form and by Claude tool |
| SCORE-2 | Alt-finance signals: count of distinct MCA-funder UCC-1s in last N months (stacking depth), recency of latest filing, funder identity, years in business, industry | Stacking is the primary refinance/consolidation signal in PROJECT.md | MEDIUM | Needs a maintained **MCA-funder secured-party list with aliases**. Many filings name a filing agent "as representative", not the funder (LOW confidence; verify against real filings). Also SBA: prior SBA loans (SBA 7(a)/504 FOIA data is public), age ≥ 2 yrs |
| SCORE-3 | HNW signals: Form 4/insider transaction size, Form D related-person role, business-sale events | PROJECT.md HNW sourcing | MEDIUM | Person-level score, not company-level |
| SCORE-4 | IB signals: years since incorporation (succession proxy), founder/officer tenure, PE-ownership markers, Form D raise size, distress markers (tax liens, judgments, bankruptcy) | Grata/SourceScrub's core value is "find founder-owned / growth-signal companies" | MEDIUM | Size proxies are weak in free data. Flag score confidence alongside score |
| SCORE-5 | Eligibility gates separate from score: state allow/deny list per desk, industry exclusions, minimum data completeness, suppression, cross-desk lock | Score says "how good"; gates say "allowed at all" (state commercial-financing disclosure laws, 506(b)/506(c) constraints) | LOW | Gates evaluated at enqueue time and again at send time |

#### D. Deep website crawl for firm and officer contacts

| ID | Feature | Why Expected | Complexity | Notes |
|---|---|---|---|---|
| CRAWL-1 | Polite crawler: robots.txt, per-host throttle, identifying User-Agent with contact URL, page budget per domain (e.g. 25–50 pages), crawl-depth limit | PROJECT.md crawling-ethics constraint | MEDIUM | Re-crawl interval per domain (e.g. 60–90 days) |
| CRAWL-2 | Priority page discovery: sitemap.xml first, then link text/URL patterns (`contact`, `about`, `team`, `leadership`, `management`, `our-people`, `staff`, `who-we-are`, `attorneys`/`advisors`), then footer/header links | Claygent-style "last-mile" research works because it targets the right pages; blind BFS wastes the page budget | LOW | Score links, crawl best-first |
| CRAWL-3 | Email extraction beyond `mailto:`: plain text, obfuscated forms (`name [at] domain [dot] com`), Cloudflare email protection (`data-cfemail` decode), JSON-LD `Organization`/`Person`, vCard links | Small-business sites hide emails in exactly these ways | LOW | Discard emails on other domains unless clearly the firm's (e.g. Gmail-based SMBs; flag as personal-provider) |
| CRAWL-4 | Officer extraction: name + title pairs from team/leadership pages, plus phones and addresses | PROJECT.md: officer names, titles and emails | MEDIUM | Heuristics first (headings + title keywords); Claude (cheap model) only as a fallback on pages heuristics can't parse, with output schema validation |
| CRAWL-5 | JS rendering only as fallback (headless browser) when static HTML yields nothing useful | Headless rendering of every site is 10–50x more expensive on a small VPS | MEDIUM | Budget the headless pool (1–2 concurrent) |
| CRAWL-6 | Per-field provenance: every email/phone/name stores page URL, fetch time, extraction method | Provenance constraint; explains "why did we email this person" | LOW | Same evidence model as SRC-4 |

#### E. Email finding and verification

| ID | Feature | Why Expected | Complexity | Notes |
|---|---|---|---|---|
| EMAIL-1 | Pattern inference: learn the domain's pattern from emails found on the site (e.g. `jane.doe@` → `first.last`) and generate candidates for officers found in registries/team pages | Apollo/Hunter-style finding is a core expectation; registry officers have names but no emails | MEDIUM | Ranked candidate list; common patterns (`first`, `first.last`, `flast`, `firstl`, `first_last`) when no evidence |
| EMAIL-2 | Verification pipeline: syntax → MX lookup → disposable/role detection → SMTP RCPT probe where safe → catch-all detection (probe a random address) → status | Bounce rate is the first thing that burns a domain; every sending platform pre-filters (Instantly "BounceShield", Smartlead verification) | HIGH | Statuses: `valid`, `catch_all`, `risky`, `invalid`, `unknown`. Probe from an IP that is NOT a sending IP. Many cheap VPS providers block outbound port 25 by default (verify per provider in STACK research). Google- and Microsoft-hosted domains often give unreliable RCPT answers |
| EMAIL-3 | Per-desk send policy by verification status (e.g. send `valid`; send `catch_all` only up to X% of daily volume and only for high-score leads; never `invalid`/`unknown`) | Even Apollo's catch-all handling is imperfect per independent tests; the policy must be explicit | LOW | Policy is a config object Claude can read and change |
| EMAIL-4 | Role-address handling (`info@`, `office@`, `contact@`) as a separate class | For SMB alt-finance prospects the role inbox is often the only address and goes to the owner; for IB/HNW it is a weak target | LOW | Allow per desk, lower priority than a named officer |
| EMAIL-5 | Pluggable paid-verifier hook (off by default) | Free SMTP probing will not be enough at 1,500/day; a cheap per-check verifier may be worth paying for | LOW | Price in STACK.md; keep the interface now |
| EMAIL-6 | Re-verify before send if the last verification is older than N days (e.g. 30) | Lists rot. UCC lead vendors refund "undeliverable" rows because rot is normal | LOW | Cache results per address and per domain (catch-all status per domain) |

#### F. Campaigns and sequences (sending)

| ID | Feature | Why Expected | Complexity | Notes |
|---|---|---|---|---|
| SEND-1 | Data model **desk → domain pool → inbox pool**, not desk = one domain | Instantly/Smartlead users run many inboxes across several domains. 1,500/day at ~30/inbox/day ≈ 50 inboxes. Putting ~17 inboxes and ~500 cold sends/day on one brand domain per desk concentrates risk | MEDIUM | Start with the three purchased domains but let each desk hold more domains later (e.g. secondary look-alike domains). Reputation isolation stays per desk |
| SEND-2 | Inbox rotation within a campaign's inbox pool, with per-inbox daily cap and per-domain daily cap | Core feature of Instantly, Smartlead, lemlist | MEDIUM | Sticky sender: all steps of one prospect's sequence come from the same inbox (thread continuity, reply matching) |
| SEND-3 | Ramp schedules per inbox (e.g. start 5/day, +2–3/day to target ~30), gated on health (no ramp step if bounce/complaint above threshold) | Every platform does slow-ramp. Vendor guides commonly cite ~30 cold sends/inbox/day as the safe target | LOW | Warmup traffic does not count toward the cold cap |
| SEND-4 | Warmup integration (status per inbox, warmup on/off, ramp stage) | Warmup networks are bundled in Instantly/Smartlead | MEDIUM | **Buy, don't build** (see anti-features). If self-hosting SMTP or using raw Google/Microsoft inboxes, integrate a warmup service via its API or track warmup manually |
| SEND-5 | Send windows in the **recipient's** local timezone (from business address state/ZIP), business days only, per-campaign window, randomized jitter between sends | Table stakes in all sending tools. Burst sending at round minutes is a spam signal | LOW | Default 8:00–17:00 recipient-local, Mon–Fri; holiday calendar optional |
| SEND-6 | Multi-step sequences (linear steps with day delays; reply-in-thread for follow-ups) | Universal | MEDIUM | Each step references one **approved template version** (TPL-2). Branching (lemlist-style) not needed in v1 |
| SEND-7 | Stop conditions: reply (any human reply), bounce, unsubscribe, complaint, auto-reply with "no longer here", manual stop; plus **stop on company reply** (anyone at the company replies → stop all contacts at that company) | Instantly and Smartlead both offer company-level stop; emailing a colleague after the CEO replied is embarrassing | LOW | OOO → pause and resume after return date (if parsed) instead of stop |
| SEND-8 | Circuit breakers / auto-pause at inbox, domain and desk level: hard-bounce rate over rolling window (e.g. >2–3% over last 100–200 sends), any spam complaint signal, blacklist listing, DNS auth failure, SMTP auth failure | Instantly auto-pauses on bounce rate; Smartlead pauses inboxes approaching thresholds. Core to "don't burn the domains" | MEDIUM | Thresholds as config. Pausing is automatic; **resuming is a human or Claude action with a recorded reason** |
| SEND-9 | Per-recipient-domain throttle (max N emails/day to the same company domain across all inboxes) | Prevents 6 emails hitting one company's mail server in an hour | LOW | Default 1–2/day per recipient domain |
| SEND-10 | Global and per-desk kill switch (master on/off) | Single operator must be able to stop everything in one click | LOW | Kill switch halts the queue; in-flight SMTP transactions finish |
| SEND-11 | Send queue that is inspectable *before* sending: who, from which inbox/domain, which template version, scheduled time; hold/skip/cancel per item | The literal ask: "control what emails are sent and from what domains" | MEDIUM | Queue materialized a few hours ahead, not all at once, so config changes take effect quickly |
| SEND-12 | Correct message construction: plain-text (or minimal HTML) body, per-domain DKIM-aligned From, `Message-ID` we generate and store, `List-Unsubscribe` + `List-Unsubscribe-Post: List-Unsubscribe=One-Click` (RFC 8058), physical address footer | Gmail/Yahoo bulk-sender rules, CAN-SPAM | MEDIUM | Gmail's bulk threshold is ~5,000/day to personal Gmail, which this volume won't hit, but meeting the rules anyway costs little and protects reputation |

#### G. Templates, approval, personalization (FINRA 2210)

| ID | Feature | Why Expected | Complexity | Notes |
|---|---|---|---|---|
| TPL-1 | Template entity with immutable versions; editing an approved version creates a new draft | 2210(b)(4) record-keeping: a copy of the communication, dates of first and last use, the approving principal's name and the approval date | MEDIUM | A cold template sent to more than 25 retail investors in 30 days is a **retail communication** needing principal pre-use approval. Treat every template as needing approval regardless of desk (simplest, safest) |
| TPL-2 | Approval workflow: draft → submitted → approved / rejected (with comment) → retired. Approval binds a content hash covering body, subject, footer, **slot definitions and slot rules** | The operator's guardrail; the send path refuses any template version whose hash isn't approved | MEDIUM | Approval is a human click with re-auth (password/TOTP) in the UI. **No approve endpoint is reachable with Claude's API credentials** (enforced server-side, not by prompt) |
| TPL-3 | Typed, bounded personalization slots: name, source fields (`{{company.name}}`, `{{ucc.latest_funder_count}}`), and AI slots with rules (max length, allowed evidence sources, forbidden content) | Clay/lemlist/Instantly all do AI variables; here they must stay inside approved bounds | MEDIUM | Example AI slot rule: "one sentence ≤ 25 words referencing a fact from the crawl evidence; no rates, returns, guarantees, urgency, or performance claims" |
| TPL-4 | Slot output validation before send: length, banned-phrase linter (guaranteed, risk-free, approved, lowest rate, "you qualify", return figures), must cite an evidence ID, fallback text if validation fails | Keeps AI output inside what the principal approved; failed validation uses the approved fallback, not a retry loop | MEDIUM | Store slot values + evidence IDs with each sent message |
| TPL-5 | Preview: render a template against N real sample prospects (including AI slots) before approval and at any time | Principal needs to see what will actually go out to approve meaningfully | LOW | Approval screen shows the template plus 5–10 sample renderings |
| TPL-6 | Campaign ↔ offering binding for HNW: campaign tagged `506c` / `network` / `506b-existing-relationships`; cold campaigns cannot use 506(b) offering templates | PROJECT.md: HNW messages must match the offering type; 506(b) bars general solicitation | LOW | Gate in SCORE-5/eligibility. Accreditation verification stays outside the engine |
| TPL-7 | Required-elements check per desk: firm name, physical address, unsubscribe, any desk-specific disclosure text | CAN-SPAM + FINRA content standards (2210(d)) + state commercial-financing rules for alt finance | LOW | Footer blocks are themselves versioned and approved |

#### H. Reply detection and warm leads

| ID | Feature | Why Expected | Complexity | Notes |
|---|---|---|---|---|
| REPLY-1 | Poll every inbox (IMAP IDLE or periodic poll / provider API), dedupe by Message-ID | Unified-inbox products (Instantly Unibox, Smartlead Master Inbox) are table stakes | MEDIUM | Must cope with token expiry and app-password changes (Google/Microsoft); health-check per inbox |
| REPLY-2 | Thread matching: `In-Reply-To`/`References` → our stored Message-ID; fallback to sender address; fallback to sender domain → company (forwarded to a colleague) | Replies from a different person at the company are common and are warm | MEDIUM | Unmatched inbound goes to an "unmatched" queue, never dropped |
| REPLY-3 | Classifier: bounce (DSN, RFC 3464 parse with status code), auto-reply/OOO (`Auto-Submitted`, `X-Autoreply`, `Precedence`, subject patterns, RFC 3834), unsubscribe intent ("remove", "stop", "unsubscribe", "not interested, take me off"), human reply | User rule: every human reply = warm; filters keep HubSpot clean | MEDIUM | Header rules first, Claude classification only on ambiguous bodies. Hard bounces → suppression; soft bounces → retry policy, suppress after N |
| REPLY-4 | "Every human reply = warm" including negative ones, with sentiment label (positive / neutral / negative / opt-out) as metadata | User's rule. Negative replies still count as humans engaging and still need supervisory review | LOW | **Decision for requirements:** opt-out replies get suppressed and also pushed to HubSpot labeled opt-out (recommended) vs. not pushed |
| REPLY-5 | Warm-lead inbox in UI: thread view, prospect + company context, desk, evidence, HubSpot status, "handled" state | Single place for the operator's daily work | MEDIUM | Operator replies from here through the same inbox (archived), or from Gmail/Outlook directly (archive must still capture it; see ARCH-2) |
| REPLY-6 | HubSpot sync: upsert contact (by email) and company (by domain), associate, log the email thread as an engagement/note, set lead status and a desk property, idempotent with retry queue | PROJECT.md: HubSpot is the warm-lead system of record | MEDIUM | Check free-tier API limits and custom-property limits in STACK research. Store HubSpot IDs locally. One-way push in v1; optionally pull "customer" status back as suppression (SUP-4) |
| REPLY-7 | Supervisory review marker on inbound and outbound correspondence (reviewed-by, reviewed-at) | FINRA 3110(b) requires risk-based review of correspondence; the principal is the reviewer | LOW | Reviewing a warm lead in the UI counts as review; a sampled queue covers non-warm traffic |

#### I. Suppression, unsubscribe, CAN-SPAM

| ID | Feature | Why Expected | Complexity | Notes |
|---|---|---|---|---|
| SUP-1 | Global suppression list across all desks and domains: email, whole domain (company-level opt-out), entity/person ID; reason + source + timestamp | Hard floor in PROJECT.md | LOW | Checked at enqueue **and** at the moment of SMTP hand-off (two-phase), so a late unsubscribe still stops the next send |
| SUP-2 | One-click unsubscribe endpoint (RFC 8058 POST) + visible footer link + reply-based opt-out, all writing to SUP-1 within minutes | CAN-SPAM allows 10 business days; Gmail/Yahoo expect ~2 days. Instant is easy | LOW | Endpoint on a neutral host per domain (e.g. `u.<desk-domain>`); no login, no "are you sure" maze. Must keep working ≥ 30 days after the send |
| SUP-3 | Suppression is append-only from automation; removal only by human with reason, audited | Hard floor: "no prompt or config can switch off" suppression | LOW | **Recommendation:** Claude tools can add suppressions but cannot remove them (flag for operator decision; PROJECT.md only names template approval as human-only) |
| SUP-4 | Imported suppressions: existing HubSpot customers/open deals, manual do-not-contact list, competitor/funder domains, own-firm domains | Cold-emailing your own clients or an MCA funder you work with is a real-world embarrassment | LOW | Periodic pull from HubSpot (company domains with lifecycle = customer) |
| SUP-5 | Complaint ingestion where possible: Yahoo complaint feedback loop (DKIM-domain based), Microsoft JMRP (IP-based, only with own IPs), "report spam" signals inferred from Postmaster spam rate | Complaints are the most damaging signal | MEDIUM | Gmail does not give per-message complaints to small senders; spam rate is aggregate only |

#### J. Deliverability monitoring

| ID | Feature | Why Expected | Complexity | Notes |
|---|---|---|---|---|
| DELIV-1 | Per inbox / domain / desk metrics: sent, delivered, hard/soft bounce rate (by DSN code), complaint signals, reply rate, unsub rate, rolling 24h/7d/30d | Every sending platform shows these; auto-pause depends on them | MEDIUM | Bounce breakdown by recipient mail provider (Google / Microsoft / other, from MX) is the single most useful diagnostic |
| DELIV-2 | DNS health checks per domain: SPF (≤10 lookups), DKIM present and aligned, DMARC policy, MX, tracking/unsub host, rDNS if own IP | Gmail/Yahoo/Microsoft require SPF+DKIM+DMARC; Microsoft enforces it for >5,000/day senders since May 2025 | LOW | Daily check + alert on change |
| DELIV-3 | Blacklist checks: Spamhaus DBL (domains), ZEN (IPs, if own IP), SURBL/URIBL for any link domains, plus a few major others | Instantly-style alerts include blacklist status | LOW | Spamhaus refuses queries through big public resolvers; use a local resolver or a free Spamhaus DQS key |
| DELIV-4 | DMARC aggregate report (rua) ingestion and summary per domain | Free and shows who sends as your domain and alignment failures | MEDIUM | Dedicated `dmarc@` mailbox polled; parse XML (open-source parsers exist) |
| DELIV-5 | Google Postmaster Tools v2 API pull (domain reputation/spam rate/compliance status) | Postmaster v2 is current; the v1 API is being retired; v2 has a `getComplianceStatus` method | MEDIUM | Data appears only above a Gmail volume threshold, so expect gaps at 100–500/day per domain. Show "insufficient data" honestly |
| DELIV-6 | Health/alerts surface: auto-pause events, failing inbox auth, failing sources, queue stalls, disk/archive health, all in one alert feed (plus email/SMS-to-self or push notification) | Unattended 24/7 operation requires the engine to shout when it stops | LOW | Alerts deduplicated; each links to the screen that fixes it |

#### K. Control UI (minimum screens)

See the "Control UI screen list" section below for full detail. Table-stakes screens: Today, Desks, Domains & Inboxes, Campaigns & Sequences, Send Queue, Templates & Approvals, Leads, Sources, Warm Leads, Deliverability, Suppression, Audit & Archive, Settings. Complexity: MEDIUM overall (many screens, each simple CRUD + tables).

#### L. Claude operator panel

| ID | Feature | Why Expected | Complexity | Notes |
|---|---|---|---|---|
| CLAUDE-1 | Docked chat panel on every screen, context-aware (current screen, selected campaign/lead/inbox passed as context) | The operator's stated way of running the engine | MEDIUM | Conversations persist and can be resumed (PROJECT.md) |
| CLAUDE-2 | Read tools over stats, leads, replies, logs, source runs, deliverability, queue, config | "Why did bounces spike?" needs data, not guesses | MEDIUM | See tool catalogue below |
| CLAUDE-3 | Config tools through the engine's own API (same endpoints the UI uses), each change versioned with one-click undo | Operator wants configuration by conversation | MEDIUM | No direct DB writes from Claude. Same validation as UI |
| CLAUDE-4 | Action cards: every mutating tool call is shown as a card (what changed, before → after diff, affected scope like "pauses 214 queued sends"), with Undo | Trust and auditability; replaces confirmation prompts, which the operator did not ask for | MEDIUM | Destructive bulk actions (e.g. cancel >100 queued sends, delete source) → preview card + explicit "apply" click (recommended) |
| CLAUDE-5 | Template drafting tools (create/edit draft, render preview, submit for approval). **No approve tool exists** | Operator guardrail; FINRA 2210 needs a human principal | LOW | Enforced by API auth scope, not by system prompt |
| CLAUDE-6 | Code-change tool: start a headless Claude Code (Agent SDK) task on the `prospector/` checkout using GSD workflow; stream progress; show diff, test results, commit, deploy, health, rollback | PROJECT.md | HIGH | Runs as an async job with its own status card; see Claude panel section |
| CLAUDE-7 | Every Claude action in the audit log with conversation ID + message ID that caused it | PROJECT.md | LOW | Shared audit pipeline (AUDIT-1) |
| CLAUDE-8 | Hard floors not exposed as tools: no tool can disable suppression checks, unsubscribe handling, archiving, or approve templates; the code-change path's test suite includes tests that assert these floors | PROJECT.md hard floors | MEDIUM | Floors enforced in the send path and checked by tests that a code change cannot delete without failing a protected "floor" test file (CI checks the file hash) |

#### M. Archiving and audit (17a-4 / 4511)

| ID | Feature | Why Expected | Complexity | Notes |
|---|---|---|---|---|
| ARCH-1 | Archive every sent message (exact rendered MIME as sent) and every received message (raw MIME) with metadata, immutably | SEC 17a-4(b)(4): communications relating to the business retained 3 years, first 2 easily accessible. Since 2022, either WORM or an audit-trail system that can recreate originals | HIGH | Vendor vs self-host is a STACK decision. Feature-wise: write-once store, hash per message, index for search, export |
| ARCH-2 | Capture at the **mailbox level**, not only inside the app (journaling / BCC-to-archive / IMAP sweep of Sent + Inbox for every inbox) | If the operator replies to a warm lead from Gmail/Outlook directly, an app-only archive misses it. That would be a books-and-records gap | MEDIUM | Reconcile: every app-sent Message-ID must appear in the archive within N minutes, or alert |
| ARCH-3 | Archive search + export (by person, domain, date range, desk, keyword) in a reasonably usable electronic format | 17a-4 requires production to regulators on request | MEDIUM | Export as EML/MBOX + CSV index + hash manifest |
| ARCH-4 | Approval register: every template version with content, approver, approval time, first-use and last-use dates, retained ≥ 3 years after last use | 2210(b)(4) | LOW | Derived from TPL-1/TPL-2 + send log |
| AUDIT-1 | Append-only audit log for every config change, approval, suppression change, send decision, Claude tool call, commit and deploy; hash-chained | PROJECT.md; exam evidence; debugging | MEDIUM | Each entry: actor (human / Claude / system job), action, before/after, reason, conversation ID |
| AUDIT-2 | Send decision log: for each sent email, why it was eligible (score components, gates passed, verification status, template version, inbox chosen) | Lets the principal answer "why did we email this person?" | LOW | Mostly a join of existing records; store the decision snapshot at send time |

---

### Differentiators (Competitive Advantage)

These are where this engine beats paying for Apollo + Instantly + a UCC list. They line up with the Core Value: real opportunities from public data, turned into replies, without burning domains or breaking BD rules.

| ID | Feature | Value Proposition | Complexity | Notes |
|---|---|---|---|---|
| DIFF-1 | **Signal-first targeting with evidence in the email.** Personalization slots reference the actual public signal (stacked positions count, years in business, recent Form D, leadership page) via evidence IDs | Generic list vendors sell names; this engine knows *why now* for each prospect. Reply rates follow relevance | MEDIUM | Must stay inside approved slot rules. Never state lien details in a way that reads as surveillance ("we saw 3 liens filed on Mar 4"); slot rules should express the signal tactfully. Content decision for the principal |
| DIFF-2 | **Stacking detector** with funder alias table, refinance-opportunity window, and per-debtor funder timeline | The single most valuable alt-finance signal; list sellers sell raw UCC rows, not stacking depth | MEDIUM | Funder alias list is a maintained asset (Claude can propose additions from unknown secured parties, operator confirms) |
| DIFF-3 | **Cross-registry entity graph** (UCC ↔ SOS ↔ SEC ↔ website ↔ people) with confidence and evidence | Grata/SourceScrub-style company profiles built from free data | HIGH | Depends on ER-1..5 |
| DIFF-4 | **Compliance-native sending:** approval-bound template hashes, slot validators, per-desk state gates, 506(b)/(c) campaign binding, archive reconciliation, approval register | No cold-email platform does BD supervision; BD archiving vendors don't do outreach. This is the moat for this operator | MEDIUM | Mostly table stakes for *this* user; differentiating vs. the market |
| DIFF-5 | **Three-level circuit breakers with diagnosis** (inbox / domain / desk), each pause carrying an auto-generated explanation ("hard bounces 4.1% over last 180 sends, 80% from catch-all addresses sourced from TX UCC connector") | Instantly pauses; it doesn't tell you which source poisoned the list. Joins deliverability to provenance | MEDIUM | Needs DELIV-1 + SRC-4 + EMAIL-2 statuses joined |
| DIFF-6 | **Claude as operator, not just copywriter:** natural-language configuration with diffs and undo, investigations across logs, and code changes that ship through tests + auto-rollback | AI SDRs automate the email; none let the operator *reshape the product* by talking to it | HIGH | Depends on a stable internal API and good tests |
| DIFF-7 | **Explainable send decisions** ("Why this email?" link on every queued/sent item) | Supervision evidence, debugging, trust | LOW | AUDIT-2 surfaced in UI and as a Claude tool |
| DIFF-8 | **Source cost/yield analytics:** per source → leads → verified contacts → sends → replies → warm leads, plus bounce rate per source | Tells the operator which free sources are worth maintaining and which poison deliverability | MEDIUM | Possible because provenance is kept end to end |
| DIFF-9 | **Claude-proposed connectors.** "Add a source for Florida UCC" → Claude researches the portal, drafts a connector, runs dry-run, shows sample rows, opens a code change | Turns the "catalogue as many avenues as possible" goal into a repeatable loop | HIGH | Goes through CLAUDE-6 pipeline; dry-run output reviewed before enabling |
| DIFF-10 | **Seed-inbox placement checks** with a handful of operator-owned Gmail/Outlook/Yahoo test accounts receiving one copy per template/domain per day | Paid placement tools (GlockApps etc.) cost money; a few seed accounts give a free directional signal | MEDIUM | Directional only; seed engagement must not be faked |
| DIFF-11 | **OOO-aware rescheduling and "left the company" handling** (parse return date; on "no longer with" replies, mine the reply for the replacement contact and propose a new contact) | Turns auto-replies into data instead of noise | MEDIUM | New contact still goes through verification and the cross-desk lock |
| DIFF-12 | **Daily digest** (email-to-self or in-app): warm leads, auto-pauses, source failures, approvals pending, spend (Claude tokens) | One-person operation; reduces need to watch the dashboard | LOW | Claude can generate a narrative version on request |

---

### Anti-Features (Commonly Requested, Often Problematic)

| Feature | Why Requested | Why Problematic | Alternative |
|---|---|---|---|
| AI-written free-form emails / AI-generated whole sequences (lemlist, AI SDRs) | Higher apparent personalization, less writing | Each email becomes unique unapproved content; breaks the 2210 approval model; quality degrades at scale (common complaint in 11x/Artisan reviews) | Bounded AI slots inside approved templates (TPL-3/4) |
| AI auto-replies to prospects (Instantly "Autopilot", AI SDR reply agents) | Faster response, "24/7 SDR" | Unsupervised correspondence; one bad answer about rates/returns is a regulatory problem. PROJECT.md out of scope | Claude may *draft* a suggested reply for the operator to send personally (v1.x), never send it |
| A Claude "approve template" tool, or approval via chat ("yes, approve it") | Convenience | Defeats the principal-approval guardrail; chat text is not a reliable approval record | Approve button with re-auth in the Templates screen only |
| Open tracking pixels (on by default in many tools) | "Open rate" metric | Pixels and tracking domains hurt cold deliverability; Apple Mail Privacy Protection makes opens meaningless; open-based branching is unreliable | Measure replies, bounces, unsubscribes. Off by default; no open-based logic |
| Click tracking / links in first touch | Measure interest | Rewritten links on shared tracking domains are a spam signal; links in cold first touches lower placement | Plain-text, no links (except unsubscribe) in step 1; optional custom-domain click tracking later |
| Building our own warmup network | Avoid a subscription | Warmup only works with a large network of real mailboxes (Instantly claims millions); impossible to replicate on one VPS; fake engagement can violate provider terms | Use the warmup bundled with the chosen sending platform or a warmup service; otherwise slow manual ramp |
| ML / "AI" lead-scoring model | Sounds smarter | No labeled outcomes at launch; opaque scores can't be explained to the principal | Transparent rules (SCORE-1); revisit once hundreds of warm leads exist |
| Visual drag-and-drop branching sequence builder (lemlist-style) | Looks powerful | Big UI cost; reviews note users ship broken loops; three desks don't need branching | Linear steps + stop conditions; Claude edits sequences by conversation |
| Spintax / heavy random variation to "beat filters" | Common advice in cold-email communities | Every variant is a different communication needing approval; filter evasion is the wrong goal | A/B variants, each an approved template version (v1.x) |
| Guessing personal (consumer) emails for HNW individuals | HNW signals are person-level, firm emails are scarce | High bounce, privacy and reputation risk; looks like harvesting | HNW outreach to business emails found with provenance (company sites, filings); otherwise don't contact |
| Scraping LinkedIn / data-broker sites | Best people data | ToS/legal risk; PROJECT.md out of scope | Company websites, registries, SEC filings |
| Headless-browser rendering of every page | Completeness | Expensive on a small VPS, slow, more bot-detection | Static fetch first; headless fallback with tight budget (CRAWL-5) |
| Sending at max volume from day one / "unlimited sending" | Hit 1,500/day fast | Burns new domains and inboxes within days | Ramp schedules gated on health (SEND-3/8) |
| Auto-resume after auto-pause | Keep volume up unattended | Resumes into the same problem, compounding reputation damage | Pause automatically, resume by human/Claude with a recorded reason and a reduced cap |
| Full CRM features (pipelines, deals, tasks) | "One tool for everything" | HubSpot already owned; duplicate system of record | Push warm leads to HubSpot; keep only engine state locally |
| Multi-user roles/teams, SSO | "Enterprise-ready" | Single operator in v1 | Single admin account + strong auth (TOTP) + re-auth for approvals |
| Real-time websockets for every dashboard number | Feels live | Complexity without value at this volume | Poll every 15–60 s; stream only the Claude panel and code-task logs |
| Claude with raw shell / DB access in production | "Let it fix anything" | Bypasses tests, audit and floors | Config via API tools; code via git checkout → tests → deploy pipeline (CLAUDE-6) |
| Automatic inbox/domain purchase and DNS provisioning (Instantly/Smartlead "done-for-you") | Faster scaling | Spends money unattended; DNS mistakes break auth on live domains | v2: Claude-guided checklist; DNS health check (DELIV-2) verifies the result |

---

## Control UI screen list

The ask is a "simple UI to control what emails are sent and from what domains." For one non-developer operator, the UI should answer three questions in under 10 seconds: *Is it running? Is anything on fire? What needs me?* Everything else is one click deeper.

| # | Screen | Contents | Primary actions | Priority |
|---|---|---|---|---|
| 1 | **Today** (home) | Master switch; one card per desk (on/off, sent today vs cap, queued next 24h, warm leads today, bounce/complaint 7d badge); alert feed (auto-pauses, blacklists, failed sources, inbox auth failures, pending approvals); engine health (jobs, queue, archive reconciliation) | Toggle desk; jump to alert's fix screen | P1 |
| 2 | **Desks** | Per desk: domains, inbox pool, active campaigns, daily cap, send window, state allow/deny list, offering-type rules (HNW), cross-desk priority | Pause/resume desk; edit caps/windows/state gates | P1 |
| 3 | **Domains & Inboxes** | Table: inbox, domain, desk, status (warming / active / paused / retired), warmup stage, today sent / cap, ramp target, 7d bounce/complaint, auth health, DNS health per domain | Add inbox; assign to desk/campaign; pause; set cap/ramp; retire | P1 |
| 4 | **Campaigns & Sequences** | List per desk; detail: audience (score threshold, desks, states, industries, sources, verification policy), steps (approved template version + delay), inbox pool, schedule, caps, stop rules, stats funnel | Create/edit; start/pause; "preview next 20 sends" | P1 |
| 5 | **Send Queue / Outbox** | Upcoming sends (recipient, company, desk, from-inbox, template version, scheduled time, "why this email"); sent log with delivery status | Hold/skip/cancel item or batch; filter by desk/domain/inbox | P1 |
| 6 | **Templates & Approvals** | Templates with status; version history and side-by-side diff; slot definitions and rules; 5–10 sample renderings; approval register (approver, time, first/last use) | Edit draft; submit; **Approve (re-auth)** / Reject with comment; retire | P1 |
| 7 | **Leads** | Companies and people: desk scores with breakdown, gates, contacts with verification status, provenance links, sequence history, suppression and cross-desk lock state | Merge/split; exclude; force re-crawl/re-verify; enroll in campaign | P1 |
| 8 | **Sources** | Connectors: type, schedule, last run, counts, error, health, yield funnel (DIFF-8) | Enable/disable; run now; dry-run; edit schedule/rate limit; add (form or via Claude) | P1 |
| 9 | **Warm Leads** | Human replies: classification + sentiment, thread, prospect context, HubSpot sync state, review state | Mark reviewed/handled; reply from same inbox; re-sync to HubSpot; suppress | P1 |
| 10 | **Deliverability** | Per desk/domain/inbox charts: bounce by DSN code and recipient provider, complaints, replies, unsubs; DNS + blacklist status; DMARC summaries; Postmaster v2 data; auto-pause history with diagnoses | Resume with reason; lower cap; open diagnosis in Claude | P1 (Postmaster/DMARC parts P2) |
| 11 | **Suppression** | Search; reason/source/time; imports (HubSpot customers, DNC uploads) | Add; import; remove (human only, with reason) | P1 |
| 12 | **Audit & Archive** | Audit log search (actor: human/Claude/system); archive search and export; archive reconciliation status; retention status | Export (EML/MBOX + manifest); view conversation that caused a change | P1 |
| 13 | **Settings** | HubSpot connection and field mapping; firm footer/address; global caps and thresholds; timezone/holidays; API keys; Claude spend cap; notification channel | Edit; test connection | P1 |
| 14 | **Code Changes** (Claude jobs) | List of Claude code tasks: request, GSD phase, status, diff, tests, commit, deploy, health, rollback | Cancel; view diff; manual rollback | P2 (lives inside Claude panel for v1) |

**UI principles:** Every mutating control writes an audit entry. Every number links to the rows behind it. Every alert links to its fix. The Claude panel is docked on all screens and receives the current selection as context.

---

## Built-in Claude panel: intents, tools, UX

### What the operator will ask (grouped), and what each needs

| Intent class | Example asks | Tools needed | Output form |
|---|---|---|---|
| **Control** | "Pause the MCA desk." "Drop IB inbox 3 to 15/day." "Only send to Texas and Florida on alt finance this week." "Stop everything." | `set_desk_state`, `set_inbox_cap`, `set_desk_gates`, `set_kill_switch`, `list_queue` (to report impact) | Action card: before → after, affected queued sends, Undo |
| **Status** | "How did we do yesterday?" "Which campaign has the best reply rate?" "Anything I need to look at?" | `get_stats(scope, range)`, `get_alerts`, `get_campaign_funnel` | Short answer + small table + links into UI |
| **Investigate** | "Why did bounces spike on the IB domain?" "Why did Florida UCC return nothing?" "Why did we email this guy?" | `get_bounce_breakdown(by=inbox/source/verification/provider/dsn_code)`, `get_source_runs`, `get_logs(job, range)`, `explain_send(message_id)`, `get_dns_health`, `get_blacklist_status`, `get_postmaster` | Findings with evidence links, plus a suggested action card the operator can apply |
| **Configure sources** | "Add a source for Florida UCC." "Run the Form D connector for last 30 days." "Schedule Texas SOS weekly." | `list_sources`, `create_source(config)` (for config-only sources such as file drops), `set_source_schedule`, `run_source(dry_run)`, `start_code_task` (new connector code) | Dry-run sample table; for new code, a code-task card |
| **Scoring / audience** | "Weight stacking depth higher." "Exclude restaurants from alt finance." "Show me the top 20 IB prospects and why." | `get_scoring_rules`, `update_scoring_rules`, `simulate_scoring(rules)` (shows rank changes before applying), `search_leads` | Diff of rules + "N leads change rank / M newly eligible" |
| **Templates** | "Write a new IB template for HVAC owners." "Make step 2 shorter." "Why was this template rejected?" | `list_templates`, `create_template_draft`, `edit_template_draft`, `render_preview(template_version, sample_n)`, `lint_template`, `submit_for_approval` | Draft shown with rendered samples and lint results; ends with "Ready for your approval in Templates" link. **No approve tool** |
| **Campaigns** | "Start a campaign for stacked MCA merchants in GA using template v4." "Add a 3rd follow-up after 5 days." | `create_campaign`, `edit_sequence`, `assign_inbox_pool`, `preview_next_sends` | Campaign summary card + next-20 preview |
| **Leads & replies** | "Show me today's warm leads." "Push this one to HubSpot again." "Suppress acme.com." | `list_warm_leads`, `get_thread`, `resync_hubspot(lead_id)`, `add_suppression` | List with links; action cards |
| **Compliance** | "Export everything we sent to acme.com." "Show what changed in config last week." | `search_archive`, `export_archive(query)` (async job), `search_audit_log` | Job card with download link when done |
| **Build / change** | "Build a feature that alerts me by SMS when a warm lead comes in." "Fix the Texas parser." "Add a HELOC property-records source." | `start_code_task(request)`, `get_code_task(id)`, `get_code_diff(id)`, `cancel_code_task(id)`, `get_deploy_status`, `rollback_deploy` | Code-task card (see below) |

### Tool design rules

1. **Same API as the UI.** Claude's tools call the engine's HTTP API with a scoped token. Anything the UI can't do, Claude can't do, except code tasks.
2. **Scopes enforced server-side:** Claude's token lacks `templates:approve`, `suppression:remove`, `archive:delete` (no such endpoint exists), and anything that disables floors.
3. **Every mutating tool returns a change record** (`change_id`, before, after, scope summary) → rendered as an action card → `undo_change(change_id)` tool and button.
4. **Simulate before apply** for anything with wide blast radius (scoring rules, audience filters, bulk queue actions): `simulate_*` returns the impact. Claude is instructed (and the API can enforce with a `confirm_token` from the simulate call) to show the impact first.
5. **Long jobs are async.** Source runs, exports, code tasks return a job ID; the panel shows a live job card; conversation can continue.
6. **Read tools return links**, so the operator can click from Claude's answer to the exact rows.

### Code-change UX (CLAUDE-6)

The code-task card should show, in order:
1. Request (verbatim) and a short plan (GSD phase/plan reference in `.planning/`).
2. Live progress: current step (plan → execute → verify), streamed log tail, elapsed time, token spend so far.
3. Diff viewer: files changed, unified diff, collapsible per file.
4. Test results: pass/fail counts, failing test names; protected "floor" tests listed separately.
5. Commit hash + message.
6. Deploy status: build → switch → health checks (pass/fail per check) → live, or → auto-rolled back with reason.
7. Buttons: Cancel (while running), Roll back (after deploy), Open conversation.

Guardrails: a spend cap per task, a wall-clock limit, no deploy if any test fails, and no deploy if the protected floor tests were modified (hash check).

---

## Feature Dependencies

```
SRC-1 connector framework
    └──> SRC-4 raw evidence ──> CRAWL-6 / AUDIT-2 provenance
    └──> ER-1 canonical company ──> ER-2 match ──> ER-3 domain link ──> CRAWL-1..5 crawl
                                                                         └──> EMAIL-1 pattern inference ──> EMAIL-2 verification
ER-1/ER-4 ──> SCORE-1..5 scoring + gates ──> ER-6 cross-desk lock ──> SEND-11 queue

SEND-1 desk/domain/inbox model ──> SEND-2 rotation ──> SEND-3 ramp ──> SEND-8 circuit breakers
                                └──> DELIV-2 DNS health (must pass before first send)

TPL-1 versions ──> TPL-2 approval ──> SEND-6 sequences (steps reference approved versions only)
TPL-3 slots ──> TPL-4 validators ──> TPL-5 previews ──> TPL-2 (approval needs previews)

SUP-1 suppression + SUP-2 unsubscribe + SEND-12 headers ──> FIRST REAL SEND (hard floor)
ARCH-1/ARCH-2 archive ──────────────────────────────────> FIRST REAL SEND (hard floor)

SEND-12 Message-ID storage ──> REPLY-2 thread match ──> REPLY-3 classify ──> REPLY-4 warm ──> REPLY-6 HubSpot
REPLY-3 ──> SEND-7 stop conditions, SUP-1 (opt-outs, hard bounces)

DELIV-1 metrics ──> SEND-8 auto-pause ──> DIFF-5 diagnosis (also needs SRC-4 + EMAIL-2 statuses)

Internal HTTP API (all of the above) ──> CLAUDE-2/3 tools ──> CLAUDE-4 action cards + undo
AUDIT-1 ──> CLAUDE-7
Test suite + deploy/rollback pipeline ──> CLAUDE-6 code tasks ──> DIFF-9 Claude-proposed connectors

Conflicts:
Open/click tracking ──conflicts──> cold deliverability (and gives no reliable signal)
Free-form AI content ──conflicts──> TPL-2 approval model
Auto-resume ──conflicts──> SEND-8 circuit breakers
Claude approve tool ──conflicts──> TPL-2 / operator guardrail
```

### Dependency Notes

- **First real send requires all hard floors at once:** approved template (TPL-2), suppression + unsubscribe + headers (SUP-1/2, SEND-12), archive capture (ARCH-1/2), DNS auth (DELIV-2). These cannot be phased after sending starts. Plan a phase where they land together, and test with seed inboxes only.
- **Sending can start before discovery is good:** the send/reply/archive loop can be built and warmed (warmup takes ~2–4 weeks) using a small hand-built or Form D-based list while UCC/SOS connectors are built. Warmup lead time argues for **starting inbox/domain setup and warmup early in the roadmap**, in parallel with sourcing.
- **Reply matching depends on storing our Message-IDs at send time.** Retrofitting is painful, so build it into SEND-12 from day one.
- **Claude panel depends on the internal API being the single control surface.** Build the API first and the UI on top of it; Claude tools wrap the same endpoints. If the UI writes directly to the DB, Claude will need a second code path.
- **Code-change tool (CLAUDE-6) depends on a real test suite and deploy/rollback.** It should come after the engine is stable, not first.
- **Entity resolution quality caps everything downstream** (crawl targets, cross-desk lock, dedupe). Budget for iteration; start deterministic, add fuzzy plus a review queue.
- **DIFF-5 diagnosis and DIFF-8 source-yield analytics are cheap only if provenance (SRC-4, CRAWL-6) and verification status are stored from the start.**

---

## MVP Definition

### Launch With (v1)

Ruthless minimum to run the loop unattended for one desk first, then all three:

- [ ] SEND-1/2/3/5/6/7/8/9/10/11/12: desk → domain → inbox model, rotation, caps, ramp, windows, linear sequences, stop rules, circuit breakers, queue, correct headers. *Core of "don't burn the domains."*
- [ ] SEND-4: warmup via the chosen platform/service (integration or manual tracking). *Lead time; start early.*
- [ ] TPL-1..7: versioned templates, human approval with re-auth, bounded AI slots + validators, previews, offering binding, required elements. *FINRA floor.*
- [ ] SUP-1..4: global suppression, one-click unsubscribe, append-only, HubSpot customer import. *CAN-SPAM floor.*
- [ ] ARCH-1..4, AUDIT-1/2: archive at mailbox level with reconciliation, export, approval register, audit log. *17a-4 floor.*
- [ ] REPLY-1..7: polling, matching, classification, warm leads, HubSpot push, review marker. *Delivers the warm lead.*
- [ ] SRC-1..7 with 2–4 connectors (SEC Form D seed, one or two state UCC sources, one SOS source). *Proves the framework.*
- [ ] ER-1/2/4/5/6 deterministic + basic fuzzy; ER-3 domain linking. *Prevents duplicate/cross-desk spam.*
- [ ] CRAWL-1..4/6 (static only), EMAIL-1..4/6. *Contacts.*
- [ ] SCORE-1/2/5 for alt finance, simple SCORE-3/4. *Ranking + gates.*
- [ ] DELIV-1/2/3/6. *Monitoring for unattended operation.*
- [ ] UI screens 1–13 (simple tables/forms).
- [ ] CLAUDE-1/2/3/4/5/7/8: panel with read + config + template-draft tools, action cards, undo, audit. *Operator's chosen interface.*

### Add After Validation (v1.x)

- [ ] CLAUDE-6 code-change tasks with deploy/rollback. *Trigger: stable test suite and deploy pipeline exist; first time the operator asks for a feature.*
- [ ] DIFF-9 Claude-proposed connectors. *Trigger: CLAUDE-6 works; source catalogue grows.*
- [ ] DELIV-4/5 DMARC rua + Postmaster v2. *Trigger: sending volume high enough for Postmaster data.*
- [ ] A/B testing between approved variants. *Trigger: ≥ ~200 sends per variant per week is achievable; earlier results are noise.*
- [ ] DIFF-5 auto-diagnosis on pauses, DIFF-8 source-yield analytics. *Trigger: a few weeks of send data.*
- [ ] DIFF-11 OOO rescheduling and replacement-contact mining. *Trigger: OOO volume is noticeable.*
- [ ] EMAIL-5 paid verifier hook switched on. *Trigger: free verification can't keep bounce rate under target.*
- [ ] CRAWL-5 headless fallback. *Trigger: measurable share of target sites are JS-only.*
- [ ] DIFF-10 seed-inbox checks, DIFF-12 daily digest.
- [ ] Claude-drafted suggested replies for the operator to send personally.

### Future Consideration (v2+)

- [ ] ML scoring trained on warm-lead outcomes. *Needs labeled data.*
- [ ] Paid data connectors. *Out of scope for v1 by budget.*
- [ ] Guided domain/inbox provisioning. *Spends money; risky DNS automation.*
- [ ] Branching sequences. *Not needed for three linear desks.*
- [ ] Multi-user roles (second principal, junior reps). *Single operator in v1.*

---

## Feature Prioritization Matrix

| Feature | User Value | Implementation Cost | Priority |
|---|---|---|---|
| Suppression + one-click unsubscribe + headers (SUP-1/2, SEND-12) | HIGH | LOW | P1 |
| Archive at mailbox level + reconciliation (ARCH-1/2) | HIGH | HIGH | P1 |
| Template versions + human approval + slot validators (TPL-1..5) | HIGH | MEDIUM | P1 |
| Desk/domain/inbox model, rotation, caps, ramp, windows (SEND-1..5) | HIGH | MEDIUM | P1 |
| Circuit breakers / auto-pause (SEND-8) | HIGH | MEDIUM | P1 |
| Send queue inspect/hold (SEND-11) | HIGH | MEDIUM | P1 |
| Reply polling, matching, classification, HubSpot (REPLY-1..6) | HIGH | MEDIUM | P1 |
| Connector framework + 2–4 sources (SRC-1..7) | HIGH | MEDIUM | P1 |
| Entity resolution + cross-desk lock (ER-1..6) | HIGH | HIGH | P1 |
| Website crawl + email inference/verification (CRAWL, EMAIL) | HIGH | HIGH | P1 |
| Rules-based scoring + gates (SCORE) | MEDIUM | MEDIUM | P1 |
| DNS/blacklist/metrics monitoring + alerts (DELIV-1/2/3/6) | HIGH | LOW | P1 |
| Audit log + send decision log (AUDIT-1/2) | HIGH | LOW | P1 |
| Claude panel: read/config/template tools + action cards + undo | HIGH | MEDIUM | P1 |
| Claude code-change tasks + deploy/rollback (CLAUDE-6) | HIGH | HIGH | P2 |
| DMARC rua + Postmaster v2 (DELIV-4/5) | MEDIUM | MEDIUM | P2 |
| Auto-diagnosis + source-yield analytics (DIFF-5/8) | MEDIUM | MEDIUM | P2 |
| A/B between approved variants | MEDIUM | LOW | P2 |
| Claude-proposed connectors (DIFF-9) | MEDIUM | HIGH | P2 |
| Seed-inbox checks, daily digest (DIFF-10/12) | MEDIUM | LOW | P2 |
| Headless crawl fallback (CRAWL-5) | LOW | MEDIUM | P3 |
| Suggested-reply drafts for operator | MEDIUM | LOW | P3 |

**Priority key:** P1 must have for launch; P2 should have, add when possible; P3 nice to have.

---

## Competitor Feature Analysis

| Feature | Instantly / Smartlead / lemlist | Apollo / Clay | UCC list vendors / Grata-SourceScrub / MCA CRMs | AI SDRs (11x, Artisan) | Our Approach |
|---|---|---|---|---|---|
| Lead data | Bring your own (Instantly/Smartlead sell add-on lead DBs) | Licensed DB (Apollo); 100+ provider waterfall + Claygent web research (Clay) | Daily state-by-state UCC rows, often deduped and "enriched"; Grata does full-website search over private companies | Bundled DB | Free public registries + own crawl, with per-field provenance |
| Signals | None | Firmographics, intent (paid) | Raw UCC filings; growth signals (SourceScrub); stacking checked manually at underwriting (MCA CRMs) | Generic | Stacking depth, Form D, tenure, distress, computed per desk |
| Email verification | Built-in pre-send filter (Instantly BounceShield, Smartlead) | Apollo multi-step verification, keeps catch-alls; waterfall of verifiers | Varies; refunds for undeliverable rows | Bundled | Free SMTP/MX pipeline, explicit catch-all policy, optional paid hook |
| Rotation / caps / ramp | Core feature | Apollo has basic sequences | n/a | Bundled | Core, per desk/domain/inbox |
| Warmup | Bundled network | No | n/a | Bundled | Use a provider; don't build |
| Auto-pause | Bounce-rate auto-pause (Instantly), inbox-level pause near thresholds (Smartlead), custom rules | Limited | n/a | Opaque | Three-level breakers with diagnosis, human resume |
| Unified inbox + reply AI | Unibox / Master Inbox with AI intent labels | Basic | Centrex/LendSaaS track deals, renewals, ISO commissions after the lead | AI reply agents (autopilot) | Unified warm-lead inbox; AI classifies, never replies |
| Personalization | Variables, spintax, AI-written lines/sequences; liquid conditionals (lemlist) | Clay AI columns | n/a | Fully AI-written | AI fills bounded slots inside approved templates; validators + evidence IDs |
| Compliance | CAN-SPAM unsubscribe; no FINRA features | None | MCA CRMs tout audit trails | None | Approval register, 17a-4 archive with reconciliation, audit log, state and offering gates |
| Operator AI | Campaign copilots | Claygent (research agent) | Grata AI search | Autonomous agent | Claude as operator: config by chat with diffs/undo, investigations, code changes via tests and auto-rollback |

---

## Open questions for requirements

1. **Opt-out replies:** push to HubSpot as warm (labeled opt-out) or not? Recommend push + suppress.
2. **Suppression removal by Claude:** recommend human-only (PROJECT.md lists only template approval as human-only).
3. **Destructive bulk actions by Claude** (cancel >100 sends, delete source): recommend a preview card + apply click. That is a second human click beyond template approval, so it needs the operator's decision.
4. **Alt-finance desk and 2210:** MCA/HELOC/SBA products are not securities, so whether 2210 applies to that desk's emails is a legal question (LOW confidence). Recommendation stands: approve everything, since it's cheap and safe.
5. **FINRA Regulatory Notice 26-14 (July 2026)** proposes replacing principal pre-use approval of retail communications with a risk-based supervisory framework (comments closed Sep 11, 2026; SEC filing planned around Q2 2027 per FINRA's agenda; **not in effect**). Build the approval workflow anyway: it is current law, the operator wants it, and it doubles as evidence under any risk-based regime.
6. **Domain strategy:** three brand domains, or more domains per desk? SEND-1 keeps either option open; the sending-stack researcher should settle it.
7. **AI-slot uniqueness:** does a bounded AI slot make each email "unique content" that FINRA would view as correspondence needing separate review? Mitigation: strict slot rules + validators + sampled post-send review (REPLY-7). Flag for the pitfalls/compliance research.

---

## Sources

Sending platforms (vendor-reported features, MEDIUM/LOW):
- [Instantly: automate campaign pauses with rules](https://instantly.ai/blog/automate-cold-email-campaign-pauses-for-deliverability/)
- [Instantly: inbox rotation](https://instantly.ai/blog/inbox-rotation)
- [Instantly: slow-ramp warmup](https://instantly.ai/blog/7-key-benefits-of-slow-ramp-warmup-cold-email-domains/)
- [Instantly: scaling email warm up](https://instantly.ai/blog/scaling-email-warm-up/)
- [Unify: sending from multiple inboxes, rotation tools and limits](https://www.unifygtm.com/explore/cold-email-multiple-inboxes)
- [Smartlead platform overview](https://www.smartlead.ai/smartlead-101/smartlead-platform-overview)
- [Smartlead email campaign manager](https://www.smartlead.ai/blog/email-campaign-manager)
- [ZoomInfo Pipeline: lemlist features breakdown](https://pipeline.zoominfo.com/sales/lemlist-features)
- [Amplemarket: what lemlist really does](https://amplemarket.com/blog/what-does-lemlist-really-do)

Data and enrichment:
- [Apollo: How Apollo verifies emails](https://knowledge.apollo.io/hc/en-us/articles/10826699994381-How-Apollo-Verifies-Emails) (official help, MEDIUM)
- [DEV: catch-all verification in B2B prospecting](https://dev.to/zackrag/catch-all-email-verification-in-b2b-prospecting-what-apollo-and-hunterio-dont-tell-you-59o7) (LOW)
- [Clay: Claygent](https://www.clay.com/learn/claygent); [Clay University: Claygent last-mile data discovery](https://clay.com/university/lesson/enrich-with-claygent-for-last-mile-data-discovery)
- [Grata vs SourceScrub](https://grata.com/grata-vs-sourcescrub); [Grata and SourceScrub](https://grata.com/grata-and-sourcescrub); [Prospeo: Grata vs SourceScrub](https://prospeo.io/s/grata-vs-sourcescrub)
- UCC lead vendors: [NAICS UCC & MCA data](https://www.naics.com/ucc-contact-leads/), [Salesgenie UCC leads](https://www.salesgenie.com/leads/ucc-leads), [Apify UCC filing leads (daily)](https://apify.com/deadwood_data_solutions/ucc-filing-leads), [Apify multi-state UCC scraper](https://apify.com/inexhaustible_glass/ucc-filings-scraper)
- MCA CRMs: [Centrex merchant cash](https://centrexsoftware.com/?p=6106), [ConvergeHub: MCA submissions and broker portals](https://www.convergehub.com/blog/how-to-manage-mca-submissions-and-broker-portals/). LendSaaS features could not be confirmed from search results.

AI SDRs:
- [aisdr.com: 11x vs Artisan](https://aisdr.com/blog/11x-vs-artisan/)
- [Instantly: Artisan vs other AI SDR tools](https://instantly.ai/blog/artisan-vs-other-ai-sdr-tools/)
- [Instantly: AI BDR limitations](https://instantly.ai/blog/ai-bdr-limitations-what-it-cant-do/)

Regulatory and mailbox-provider requirements:
- [FINRA Rule 2210](https://www.finra.org/rules-guidance/rulebooks/finra-rules/2210) (not fetched directly; finra.org was unreachable from this session); [Global Relay summary of 2210](https://www.grip.globalrelay.com/rules/finra-rule-2210/)
- [FINRA Regulatory Notice 26-14 (PDF)](https://www.finra.org/sites/default/files/2026-07/Regulatory-Notice-26-14.pdf); [Holland & Knight summary](https://www.hklaw.com/en/insights/publications/2026/07/finra-seeks-to-modernize-rule-2210-communications-with-the-public); [Mayer Brown summary](https://www.mayerbrown.com/en/insights/publications/2026/07/finra-proposes-amendments-to-rule-2210-focusing-on-modernizing-supervision-and-review-of-retail-communications-to-address-evolving-communication-practices-and-technologies-such-as-ai); [FINRA regulatory policy agenda](https://www.finra.org/rules-guidance/rulemaking-process/regulatory-policy-agenda)
- [SEC: amendments to electronic recordkeeping requirements (17a-4, 2022)](https://sec.gov/investment/amendments-electronic-recordkeeping-requirements-broker-dealers); [Dechert summary](https://www.dechert.com/knowledge/onpoint/2022/11/-sec-adopts-amendments-to-rule-17a-4-electronic-recordkeeping-re.html)
- [Google Postmaster Tools dashboards](https://support.google.com/mail/answer/14668346); [Postmaster v2 API getComplianceStatus](https://developers.google.com/workspace/gmail/postmaster/reference/rest/v2/domains/getComplianceStatus); [Blueshift: Postmaster v2 changes](https://blueshift.com/blog/google-postmaster-tools-v2/)
- [Microsoft SNDS policies (high-volume sender requirements)](https://substrate.office.com/ip-domain-management-snds/postmaster/Policies); [Microsoft Tech Community: Outlook high-volume sender requirements](https://techcommunity.microsoft.com/blog/microsoftdefenderforoffice365blog/strengthening-email-ecosystem-outlook%E2%80%99s-new-requirements-for-high%E2%80%90volume-senders/4399730/replies/4400943)
- [Mailgun: RFC 8058](https://www.mailgun.com/blog/deliverability/what-is-rfc-8058/); [AWS: Yahoo/Gmail bulk sender changes](https://aws.amazon.com/blogs/messaging-and-targeting/an-overview-of-bulk-sender-changes-at-yahoo-gmail/)

Unverified (training-knowledge, LOW, validate in phase research): cheap-VPS port-25 blocking defaults; Spamhaus public-resolver blocking and DQS free tier; MCA UCC filings naming filing agents "as representative"; HubSpot free-tier API limits; Postmaster v2 minimum-volume threshold.

---
*Feature research for: public-data prospecting + compliant multi-domain cold email engine (FINRA BD)*
*Researched: 2026-11-28*
