# Stack Research

**Domain:** 24/7 public-data prospecting + multi-domain cold email engine for a FINRA broker-dealer, single VPS, single non-developer operator, Claude built into the control UI
**Researched:** 2026-11-28
**Confidence:** MEDIUM overall. Claude/Agent SDK, package versions, Gmail/Microsoft sender rules and the SEC 17a-4 amendments are HIGH. Vendor prices for sending platforms, inbox resellers, verifiers and archive vendors are MEDIUM to LOW, because the vendor sites could not be fetched from this session and secondary sources disagree. Every vendor price below should be re-checked on the vendor's page before buying.

> **Research limits (read first):** instantly.ai, smartlead.ai, workspace.google.com, developers.hubspot.com and docs.anthropic.com could not be fetched from this sandbox (blocked hosts). The session's web-search budget also ran out before Gmail API quota details and Microsoft Preservation Lock licensing could be confirmed. Those items are marked LOW and listed under "Gaps".

---

## TL;DR (prescriptive)

| Decision | Choice | One-line why |
|---|---|---|
| Language/runtime | **TypeScript on Node.js 26 LTS** | The TS Agent SDK has features the Python SDK lacks (tool `permission_policy` always_ask/always_deny, more hook events). Crawlee JS has robots.txt support and per-domain throttling built in. The repo's mail code and GSD are already Node |
| Database | **PostgreSQL 18.7** | Several processes write at once (crawler, sender, poller, UI, agent). Database roles let the database itself stop Claude from approving templates. JSONB holds provenance; full-text search powers the lead browser |
| Jobs/scheduler | **pg-boss 12.40** (on the same Postgres) | Cron, retries with backoff, singleton/throttled jobs and dead-letter in a mature library, with no Redis to run |
| Process supervision | **systemd** units + `releases/<sha>` + `current` symlink | Least RAM, journald logs, `Restart=always`, timers. Blue/green is a symlink swap plus a health check |
| Crawler | **Crawlee 3.18 (CheerioCrawler first, PlaywrightCrawler fallback) + Playwright 1.65 Chromium** | `respectRobotsTxtFile`, `sameDomainDelaySecs`, `maxRequestsPerMinute` and sitemap tools built in (checked in the 3.18.2 typings) |
| Sending | **Your own Google Workspace tenant, inboxes on secondary domains, sent by our engine through the Gmail API** (optionally a small Microsoft 365 slice for the IB desk) | Lowest spam risk per dollar. You keep tenant control, which journaling, retention and 17a-4 need. Our send path stays authoritative for the hard floors |
| Warmup | **Instantly Growth (~$37.60–47/mo), warmup only, during ramp-up**, or a manual ramp if compliance objects | Cheapest unlimited warmup. Our engine still does all real sending |
| Personalization LLM | **Claude Haiku 5.5 (`claude-haiku-5-5`) via the Message Batches API**, prompt caching on the fixed template prefix | About $0.0001–0.0002 per email, so roughly $3–8/mo at 1,500/day |
| Operator panel LLM | **Claude Opus 5.5 (`claude-opus-5-5`) through `@anthropic-ai/claude-agent-sdk` 0.3.332** | Best for agentic coding. $4/$20 per MTok, cache hits $0.20 |
| Archive (17a-4) | **Self-archive: raw RFC 822 of every sent and received message → AWS S3 Object Lock in *compliance mode* (Cohasset-assessed), second copy in a second bucket/region, plus Workspace Vault retention**, with the operator as *designated executive officer* under the 2022 amendments | A few dollars a month, compared with per-mailbox vendor pricing across about 40 sending inboxes. **Needs compliance-counsel sign-off.** Keep a vendor quote as plan B |
| UI | **Hono 4.13 server-rendered JSX + htmx 2.0.11 + SSE**; password (scrypt) + TOTP (otplib 13.6); admin reachable only over Tailscale | No SPA build chain. One HTTP API serves both the UI and Claude's tools |
| CRM | **HubSpot Free via a Service Key** (legacy private-app creation was disabled 2026-10-26) | Free; contacts, companies, notes and associations are all on Free |

**Monthly cost of the recommended stack:** about **$200–230/mo at 300 emails/day** and about **$420–650/mo at 1,500/day**. The breakdown is in the TCO section at the end. The sending inboxes are the largest line item.

---

## Recommended Stack

### Core Technologies

| Technology | Version | Purpose | Why Recommended |
|---|---|---|---|
| Node.js | **26.13.x LTS "Lithium"** (fallback 24.22.x LTS "Krypton") | Runtime for every process | Node 26 became Active LTS in Oct 2026 (nodejs.org/dist/index.json). pg-boss needs ≥22.12 and the Agent SDK ≥18.14. Everything we need is pure JS or ships prebuilt binaries. Pin 24 LTS only if a dependency breaks |
| TypeScript | **7.0.x** (type-check only, `tsc --noEmit`) | Types | TS 7 is the native compiler and is fast. Run `.ts` with Node's built-in type stripping, or `tsx` 4.23 in dev. If a lint or build tool lacks TS 7 support, pin TS 6.x (LOW: TS 7 ecosystem support not verified) |
| PostgreSQL | **18.7** (PGDG apt; released 2026-11-12) | System of record: leads, contacts, provenance, sequences, suppression, audit log, job queue | Several concurrent writer processes, role-based `GRANT`s (the agent role cannot write `template_approvals`), JSONB for evidence/provenance, `tsvector` search, and `SKIP LOCKED` for queues. About 150–300 MB RAM with `shared_buffers=256MB` |
| pg-boss | **12.40.0** | Durable jobs + cron | Needs Postgres 13+ and Node ≥22.12 (checked in package.json). Cron schedules for connectors, retries with exponential backoff, singleton keys (one sync per inbox), throttling, dead-letter queues. Removes Redis/BullMQ entirely |
| Crawlee (JS) | **3.18.2** (`crawlee`, `@crawlee/cheerio`, `@crawlee/playwright`) | Prospect-website crawling | Options checked in the 3.18.2 `.d.ts`: `respectRobotsTxtFile`, `sameDomainDelaySecs`, `maxRequestsPerMinute`, `maxRequestsPerCrawl`. Includes request queues, retries, session handling and a `RobotsTxtFile` class |
| Playwright | **1.65.1** (Chromium headless shell only) | JS-rendered sites (only when the Cheerio pass finds nothing) | Better maintained than Puppeteer and integrated with Crawlee. Install with `npx playwright install --with-deps chromium`. Budget ~300–500 MB per browser and run one browser at a time on a 4 GB box |
| Claude Agent SDK (TS) | **@anthropic-ai/claude-agent-sdk 0.3.332** (bundles the Claude Code binary per platform; peers: `zod ^4`, `@anthropic-ai/sdk >=0.93`, `@modelcontextprotocol/sdk ^1.29`) | Operator chat panel: config tools + headless code changes with GSD | In-process MCP tools (`createSdkMcpServer`/`tool()`), hooks, `canUseTool`, session resume/fork, `includePartialMessages` streaming. TS-only: per-tool `permission_policy: "always_ask" | "always_deny"` (≥0.3.301) |
| Anthropic client SDK | **@anthropic-ai/sdk 1.14.0** | Personalization + extraction calls (Messages + Batches API) | Direct, cheap calls. These don't need the agent loop |
| Hono | **4.13.23** + `@hono/node-server` **2.1.11** | HTTP server, SSR (hono/jsx), JSON API, SSE | Small, typed and fast, with SSR and SSE built in. The same route handlers back the UI and the agent's tools |
| htmx | **2.0.11** (+ `htmx-ext-sse` 2.2.4) | Interactivity without an SPA | One operator and CRUD-heavy screens. Server-rendered HTML that Claude can maintain without a frontend build |
| systemd | distro (Ubuntu 24.04/26.04 LTS) | Supervision, timers, restarts, watchdog | Uses no extra RAM. `journalctl` gives one log view. Unit files are simple for Claude to edit and review |
| Caddy | 2.x (version not verified) | TLS reverse proxy; public routes (unsubscribe) only | Automatic HTTPS, including on-demand certificates for `unsub.<sending-domain>` hosts |
| Tailscale | free plan | Private access to the admin UI and SSH | Keeps the admin UI and Claude panel off the public internet. Only `/u/*` (unsubscribe) and `/healthz` are public |

### Supporting Libraries

| Library | Version | Purpose | When to Use |
|---|---|---|---|
| `pg` | 8.23.1 | Postgres driver | Always (pure JS, no native build) |
| `drizzle-orm` / `drizzle-kit` | 0.45.4 / 0.31.11 | Typed schema-as-code + SQL migrations | Always. Use additive (expand/contract) migrations only, so a symlink rollback stays safe. Kysely 0.29.9 is an equally good alternative if you prefer a query builder |
| `zod` | 4.6.7 | Validation for API inputs, tool schemas, LLM structured output | Always (also an Agent SDK peer) |
| `pino` | 10.4.0 | JSON logs to journald | Always |
| `cheerio` | 1.2.0 | DOM parsing (contact/team pages, JSON-LD, microdata) | Always (used inside CheerioCrawler) |
| `robots-parser` | 3.1.2 | robots.txt for non-Crawlee fetchers (registry/state portals) | Connector HTTP clients |
| `undici` | 8.14.0 (or global `fetch`) | HTTP for registry/EDGAR connectors | Connectors; wrap with per-host token buckets |
| `p-queue` | 10.0.0 | In-process concurrency/rate limiting (HubSpot 100 req/10 s, SEC 10 req/s) | API clients |
| `libphonenumber-js` | 1.13.17 | `findPhoneNumbersInText(text,'US')` + E.164 normalization | Contact extraction |
| `tldts` | 7.6.3 | Registrable domain from URL/email (dedupe, same-site checks) | Crawler + dedupe |
| `sitemapper` | 4.1.6 | sitemap.xml / sitemap index parsing (if not using Crawlee's sitemap utilities) | Seeding crawls with /about, /team and /leadership URLs |
| `nodemailer` (MailComposer only) | 10.6.1 | Build RFC 5322 MIME with `List-Unsubscribe` / `List-Unsubscribe-Post` headers | Build the raw message, hand it to the Gmail API `users.messages.send` (raw) or Graph. `server/lib/mail.mjs` stays as a reference and as an SMTP fallback |
| `google-auth-library` + `@googleapis/gmail` | 11.3.4 + 22.1.0 | Service-account domain-wide delegation; send, history sync, labels | Google Workspace inboxes |
| `@azure/msal-node` | 7.2.3 | Client-credentials token for Graph | Only if you add M365 inboxes (call Graph REST with fetch; `@microsoft/microsoft-graph-client` 3.1.0 is old) |
| `imapflow` | 2.12.2 | IMAP IDLE/fetch fallback | Only for inboxes that are neither Google nor Microsoft |
| `mailparser` | 3.15.0 | Parse inbound MIME (replies, DSNs as `message/delivery-status` parts) | Reply/bounce pipeline |
| `email-reply-parser` | 3.0.0 | Strip quoted history and signatures from replies | Reply classification + HubSpot note body |
| `email-addresses` | 5.0.0 | RFC 5322 address parsing | Syntax check during verification |
| `otplib` | 13.6.0 | TOTP (RFC 6238) for the single operator; also re-auth for approvals and deploy overrides | Auth |
| `@aws-sdk/client-s3` | 3.1179.0 | Object Lock writes (`ObjectLockMode: COMPLIANCE`, `ObjectLockRetainUntilDate`) | Archive writer |
| `vitest` | 5.1.2 | Tests (the deploy gate) | Always |

### Development Tools

| Tool | Purpose | Notes |
|---|---|---|
| Claude Code via Agent SDK (bundled CLI ~2.1.33x) | Code changes from the UI panel | Runs as an unprivileged `claude-dev` unix user in a separate git worktree. `bypassPermissions` refuses to start as root anyway |
| GSD (`get-shit-done-cc`) | Plan → execute → verify workflow + `.planning/` memory | Installed version 1.42.3 = latest stable on npm (1.50 is canary only). **Reinstall on the VPS** (`npx get-shit-done-cc@1.42.3`), because `.claude/settings.json` hooks hard-code `/opt/node22/bin/node` |
| `tsx` 4.23.15 | Dev runner / watch | Production runs plain `node` |
| Google Postmaster Tools, Microsoft SNDS | Domain/IP reputation dashboards | Free. Pull them into the deliverability dashboard (Postmaster has an API) |
| `pg_dump` + S3 | Nightly DB backup | Pennies per month. Run it before every migration in the deploy script |

---

## Installation

```bash
# System (Ubuntu LTS)
# Node 26 LTS (NodeSource or official tarball), PostgreSQL 18 from apt.postgresql.org, Caddy, Tailscale
npx playwright install --with-deps chromium

# Core
npm install hono@4.13 @hono/node-server@2.1 pg@8.23 drizzle-orm@0.45 pg-boss@12.40 zod@4.6 pino@10.4 \
  @anthropic-ai/sdk@1.14 @anthropic-ai/claude-agent-sdk@0.3.332 @modelcontextprotocol/sdk@^1.29

# Crawler + extraction
npm install crawlee@3.18 playwright@1.65 cheerio@1.2 robots-parser@3.1 sitemapper@4.1 \
  libphonenumber-js@1.13 tldts@7.6 p-queue@10 undici@8

# Mail
npm install nodemailer@10.6 mailparser@3.15 email-reply-parser@3 email-addresses@5 imapflow@2.12 \
  google-auth-library@11 @googleapis/gmail@22 @azure/msal-node@7

# Auth, archive
npm install otplib@13.6 @aws-sdk/client-s3@3

# Dev
npm install -D typescript@7 tsx@4.23 vitest@5.1 drizzle-kit@0.31 @types/node
```

---

## 1. Language / runtime / queue / DB / supervision: decisions and reasoning

**Python vs TypeScript: choose TypeScript.**

| Factor | Python | TypeScript/Node | Winner |
|---|---|---|---|
| Scraping ecosystem | Scrapy 2.20, httpx 0.29, selectolax 1.0, Crawlee-Python 1.11, Playwright 1.65 | Crawlee 3.18 (more mature than the Python port), Playwright 1.65, cheerio | Tie (Python slightly richer, but Crawlee JS covers every need here) |
| Claude Agent SDK | `claude-agent-sdk` 0.2.189 | `@anthropic-ai/claude-agent-sdk` 0.3.332 | **TS**: per-tool `permission_policy` (`always_ask`/`always_deny`) is TS-only. TS has extra hook events (`SessionStart`, `SessionEnd`, ...). The Python `@tool` drops `structuredContent`. `persistSession:false` is TS-only |
| Existing code | `tools/form_d_prospects.py` (378 lines, stdlib) | `server/lib/mail.mjs` (628 lines, zero-dep MIME + SMTP) | Even. Port the Form D finder to TS in the EDGAR connector phase and keep the `.py` as a test oracle |
| GSD tooling | — | GSD and its hooks are Node | TS |
| One language for UI + workers + agent tools | Needs a JS UI layer anyway | Single language | **TS** |

**DB: Postgres over SQLite.** SQLite (WAL) would handle the write volume. Postgres wins here on three counts. (1) Five or more independent processes write at once, including a Playwright crawler and the Agent SDK's tool calls. (2) **Database roles enforce compliance floors below the application code**: the `prospector_agent` role has no INSERT/UPDATE on `template_approvals` and no DELETE on `suppression` or `archive_index`. (3) pg-boss is mature, while the SQLite job queues found (liteque, plainjob, workmatic, @inharness-ai/sqlite-queue) have low adoption or stale repos. `node:sqlite` is still "Release candidate" (stability 1.2) in Node 26.13 docs. (Confidence: HIGH for versions, MEDIUM for "better for this operator".)

**Queue: pg-boss, not Redis/BullMQ.** Redis would be one more daemon to run, back up and keep in memory, with nothing gained at ~10k jobs/day.

**Supervision: systemd, not docker compose.** On a 4–8 GB box, Docker costs extra RAM and disk (Playwright images are 1–2 GB) and adds an image-build step to every self-deploy. systemd gives `Restart=always`, `WatchdogSec`, `.timer` units, journald, and `ExecStartPre` health and migration hooks. Use Docker only if the VPS later hosts unrelated apps.

**Suggested systemd units:** `prospector-web` (Hono UI/API + Agent SDK config panel), `prospector-worker@{connectors,crawl,send,mail}` (pg-boss workers per queue, so a Playwright crash can't stop sending), `prospector-deployer.service` (root-owned, triggered by a `.path` unit or a DB row; runs the deploy script), `prospector-backup.timer`.

---

## 2. Crawler stack (HIGH for options, MEDIUM for extraction approach)

- **Fetch order:** try HTTP fetch + Cheerio first, and fall back to Playwright only when the page is a JS shell (empty `<body>`, `__NEXT_DATA__` without content, or no contact signals found). About 90% of SMB sites are static or WordPress.
- **Politeness:** `respectRobotsTxtFile: true`, `sameDomainDelaySecs: 2–5`, `maxRequestsPerMinute` per crawler, `maxRequestsPerCrawl` ≈ 25 per prospect domain. **Override got-scraping's browser-fingerprint headers** and send an honest UA: `ProspectorBot/1.0 (+https://<desk-domain>/bot; contact@...)`. Crawlee impersonates browsers by default, which conflicts with the project's "identify the crawler" rule.
- **Page discovery:** homepage links, footer links, `sitemap.xml` (and `Sitemap:` lines in robots.txt), plus guessed paths `/contact`, `/about`, `/team`, `/leadership`, `/management`, `/our-people`, `/staff`. Score URLs by anchor text and stop early once officer emails are found.
- **Extraction (deterministic first):**
  - `a[href^=mailto:]`, `a[href^=tel:]`
  - Regex over text after HTML-entity decoding (`&#64;`), plus normalization of `[at]`, `(at)`, ` at `, `[dot]`
  - Cloudflare email protection: `data-cfemail` / `/cdn-cgi/l/email-protection#<hex>`. Decode by XOR with the first byte (trivial)
  - JSON-LD `script[type="application/ld+json"]`: schema.org `Organization`/`LocalBusiness`/`Person`/`ContactPoint` → `email`, `telephone`, `address`, `employee`, `founder`, `member`, `jobTitle`
  - Microdata/hCard (`itemprop="email"`, `class="vcard"`), and linked `.vcf` files. Parse those by hand (~40 lines); the `vcf` npm package was last published in 2023
  - JS-assembled emails need the Playwright fallback (read the rendered DOM)
  - Names/titles: team-card heuristics (heading + adjacent title text). Pages where heuristics fail go to **Claude Haiku 5.5 with zod-validated structured output** (about $0.0005 per 5k-token page). Run this only on residual pages
- **Email inference:** learn the domain pattern from found addresses (first.last, flast, first) and generate candidates for registry officers (SOS/SEC names). Every candidate must pass verification before it can be sent to.
- **Provenance:** store `{url, fetched_at, http_status, selector/rule, snippet, sha256(html)}` for every extracted data point (JSONB).

---

## 3. Email verification on a free budget (MEDIUM)

**Pipeline:** syntax (`email-addresses`) → MX lookup (`node:dns/promises.resolveMx`, cached per domain) → disposable/role filter → *(optional)* RCPT probe → paid verifier only for the remaining "unknown" addresses.

**RCPT probing risks:**
- **Port 25 outbound is blocked by default** on Vultr, DigitalOcean and Hetzner. Unblocking is case-by-case and Hetzner wants account history (sources: Vultr docs; secondary sources for DO/Hetzner). Do not plan on probing from day one.
- **Never probe from a sending IP.** With the recommended stack, sending goes through Google's IPs, so a probe from the VPS IP doesn't touch the sending reputation. The VPS IP can still get blocklisted for harvest-like patterns, and most VPS AUPs frown on it.
- **Catch-all detection:** probe a random local part first (`x7q9…@domain`). If it is accepted, the domain is catch-all and the result is "unknown", not "valid". Many SMB domains on Google Workspace and M365 do reject unknown users at RCPT, so probing is informative there. Gateways such as Proofpoint and Mimecast accept everything or tarpit.
- **Rate:** at most 1 probe/s per MX host, one connection, `MAIL FROM:<>` or a dedicated probe domain, `QUIT` after `RCPT`. Never send `DATA`.

**Paid verifier tiers (prices from secondary sources, 2026; MEDIUM/LOW):**

| Verifier | Price | Free tier | Notes |
|---|---|---|---|
| **MillionVerifier** | ~$37 / 10,000 (pay-as-you-go, credits never expire) | none | **Recommended** for the "unknown" remainder. Cheapest well-known option |
| Reoon | ~$0.0009/email (≈ $9 / 10k) | not confirmed | Cheapest quoted price; real-time API limits reported (LOW) |
| ZeroBounce | ~$64–80 / 10k PAYG; $99/mo for 10k on subscription | **100 verifications/month free** | Free tier is useful for spot checks |
| NeverBounce | ~$80 / 10k PAYG ($0.008/email); ~$49/mo plan | not confirmed | |

**Budget:** at 1,500 sends/day, about one third are first-touch emails (~500 new contacts/day ≈ 15k/mo). Probing and MX checks clear a large share, so paid verification runs about **$20–55/mo**.

---

## 4. SENDING INFRASTRUCTURE: cost vs spam risk (the operator's explicit question)

### Rules every option must meet (HIGH)

- **Gmail** (support.google.com/a/answer/14229414): bulk sender = ~5,000+ messages/day to personal Gmail, and that status is permanent once reached. Requires SPF + DKIM + DMARC (aligned), TLS, valid PTR, and one-click unsubscribe (RFC 8058) for marketing mail. Keep the spam rate **under 0.1% and never at or above 0.3%**. Since **November 2025** Gmail has been "ramping up enforcement" with temporary and permanent rejections, on an accelerated timetable for new domains. Workspace users have a 2,000 messages/day sending limit (rolling 24 h).
- **Yahoo** (senders.yahooinc.com): SPF/DKIM/DMARC, RFC 8058 one-click unsubscribe (enforced since June 2024), spam rate < 0.3%, opt-outs honored within 2 days.
- **Microsoft Outlook.com consumer** (since May 2025): 5,000+/day senders need SPF pass, DKIM pass, a DMARC record (at least p=none) and alignment. Failures go to Junk and then get rejected with `550 5.7.515`.
- **Microsoft Exchange Online (if you use M365 inboxes):** the per-mailbox 2,000/day external-recipient limit (MERRL) was **cancelled indefinitely on 2026-01-06**. The tenant-wide TERRL still applies: `500 × licenses^0.7 + 9,500`, so about 10k/day for one license; trial tenants are capped at 5k. **SMTP AUTH Basic is switched off by default for existing tenants from end of December 2026**, so use OAuth (Graph `sendMail` or SMTP XOAUTH2).
- Our per-desk volume (≤ 500/day, spread across inboxes) stays below Gmail's bulk threshold. Implement one-click unsubscribe and full authentication anyway: CAN-SPAM needs a working opt-out, and the 2025+ filters reward it.

### Comparison table (300–1,500 emails/day across 3 desks)

Assumptions: 30–50 sends per inbox per day, so **~9 inboxes at 300/day** and **~39 inboxes at 1,500/day** (13 per desk at ~40/day). 3 inboxes per secondary domain, so ~3–5 domains per desk. .com domains at ~$11–15/yr ≈ $1/mo each.

| Option | Monthly cost @ 300/day | Monthly cost @ 1,500/day | Spam-folder likelihood (warmed, good list, plain text) | ToS / account risk | Effort for us | 17a-4 archiving |
|---|---|---|---|---|---|---|
| **(a1) Own Google Workspace tenant, Business Starter inboxes on secondary domains, engine sends through the Gmail API** | 9 × $8.40 = **$76** (+$6 domains, +$38–47 warmup) ≈ **$120–130** | 39 × $8.40 = **$328** ($273 on annual $7/user) + $15 domains + $38–47 warmup ≈ **$330–390** | **LOW–MEDIUM.** Google-to-Google placement is the best of all options. Reputation is per domain and per inbox, so one burnt domain doesn't sink a desk | **MEDIUM.** Gmail program policies forbid unsolicited *bulk* mail. Low-volume 1:1-style outreach is widely tolerated, but anecdotal tenant-wide locks were reported late 2025–2026 | Medium: service-account DWD, our own rotation, caps and warmup tracking | **Easy.** You are the tenant admin: Vault retention, journaling/routing to an archive, and our engine's own capture |
| **(a2) Own Microsoft 365 tenant, Business Basic** | 9 × $7 = $63 + domains + warmup ≈ **$105–115** | 39 × $7 = **$273** + $15 + warmup ≈ **$330** | **MEDIUM.** Good to Outlook/M365 recipients. Community reports say cold mail from M365 places worse at Gmail than Workspace does (LOW evidence) | MEDIUM, same class as Google. TERRL ~10k/day/tenant is ample | Medium-High: Entra app, Graph, app access policies, OAuth-only SMTP after Dec 2026 | Easy, possibly native: Purview retention + **Preservation Lock** (Cohasset-assessed for 17a-4(f)). **License tier for Preservation Lock unverified, may need E3/E5 or an add-on** |
| (a3) Reseller "cold email inboxes" (Zapmail, Mailforge, Inframail, …) | ~$2–5/inbox (Mailforge ~$2–3 + $14/domain; Zapmail ~$3–5; Inframail ~$99–129/mo flat) | ~$100–200 | MEDIUM–HIGH: shared tenants and reported mass-suspension waves | **HIGH**: violates the underlying Google/Microsoft terms | Low | **Disqualifying: you don't control the tenant, so you can't guarantee journaling or retention.** Do not use for a broker-dealer |
| **(b) Sending platform (Instantly, Smartlead, lemlist, Saleshandy) on top of (a1)/(a2) inboxes** | Inboxes as above + platform: Instantly Growth $47 ($37.60 annual; API, no webhooks) or Hypergrowth $97 ($77.60 annual; webhooks). Smartlead Pro $94 (API from Pro; Base $39 has none). lemlist ~$55–79/user. Saleshandy ~$25–41 ⇒ **$150–220** | **$370–430** | **LOW–MEDIUM**, similar to (a): it is the same underlying inboxes, with better built-in warmup and rotation | Platforms allow cold email; the Google/Microsoft terms still apply underneath | Low for sending. **High for keeping our hard floors authoritative**: approvals, suppression and archive-before-send would have to be mirrored into a third party. The vendor also holds prospect PII, and our UI's "which inbox sends what" becomes a sync problem | Underlying tenant journaling still works (the platform sends through your mailboxes) |
| (c) Self-hosted MTA (Postal, Mailcow) on VPS IPs | +$0–20 (extra IP/VPS) | same | **HIGH.** Fresh VPS IPs often sit in Spamhaus PBL or poor ranges, Microsoft rejects with 550 5.7.1, and you'd need IP warmup on top of domain warmup | **HIGH.** Port 25 is blocked by default (Vultr/DO/Hetzner) and VPS AUPs prohibit unsolicited bulk mail | **Very high** | Easy technically, but irrelevant if mail doesn't land |
| (d) Transactional ESP (SES $0.10/1k, Postmark, SendGrid, Mailgun) | ~$1–30 | ~$5–35 | Low *until suspended*. Cold complaints get the account cut off quickly | **Prohibited.** AWS: never rent or buy lists, and mail must have a clear connection to an organization the recipient signed up with; SES discontinues abusive accounts. SendGrid, Postmark and Mailgun require consent and ban third-party/scraped lists (Postmark/SendGrid via secondary sources) | Low | Easy (BCC/event webhooks), but moot |

### Recommendation (MEDIUM-HIGH)

1. **Use (a1): one Google Workspace tenant you own, with every sending inbox as a real user on secondary sending domains. Our engine sends through the Gmail API** (service account with domain-wide delegation, scopes `gmail.send` + `gmail.modify`). Optionally add a **small M365 Business Basic slice (3–6 inboxes) for the IB desk** later, if replies from Outlook-heavy mid-market recipients lag. Splitting providers also spreads platform risk.
2. **Warm up with Instantly Growth used warmup-only** during the 3–5 week ramp. All real sends stay in our engine. **Compliance caveat:** warmup networks send auto-generated messages from firm-controlled addresses to strangers, so they are firm communications. Archive them all (our capture does), and get the CCO/counsel to sign off. If they object, use a manual ramp: 5 → 40/day per inbox over ~4–6 weeks, seeded with known contacts.
3. **Do not use (a3), (c) or (d)** for cold outreach. Use (b) only if the operator decides to give up the engine-owned send path.
4. **Deliverability defaults:** plain text, ≤1 link, no open or click tracking pixels (custom tracking domains hurt placement and add data-handling burden), per-inbox caps of 30–50/day including follow-ups, randomized send intervals inside business hours in the recipient's timezone, an automatic pause on bounce rate >2% or any 5.7.x policy bounce, and a Postmaster Tools spam-rate watch (stop at 0.1%).

### Desk domains vs secondary sending domains (MEDIUM-HIGH)

- **Do not send cold email from the 3 owned desk domains.** Keep them as brand and human domains: website, the principal's own mailbox, HubSpot handoff, and warm follow-up after a reply. A burnt desk domain would hit the desk's website, and existing-client mail, harder than a burnt sending domain would.
- **Buy 3–5 secondary domains per desk** (e.g., `get<desk>.com`, `<desk>capital.co`, `try<desk>.com`). Give each SPF (`include:_spf.google.com`), 2048-bit DKIM, DMARC `p=none` with `rua` reporting, moving to `p=quarantine` once stable. Add an MX to Google and an HTTP 301 to the desk domain. Each holds 2–3 inboxes with real names.
- **Keep Reply-To equal to From.** Replies must land in the sending inbox so the poller sees them and the thread stays intact.
- **FINRA/compliance:** every message must clearly identify the broker-dealer (legal name, physical address, required disclosures). Secondary domains must not mislead about who is sending. Record the domain-to-desk mapping in the books-and-records inventory.
- **Isolation:** never share a sending domain across desks. Rotate inboxes within a desk only.

---

## 5. Reply polling + bounce/OOO detection (MEDIUM)

- **Google (recommended):** **Gmail API `users.history.list` polled every 60–120 s per inbox** from the last stored `historyId` (a full `messages.list` resync if the historyId expires). Use the same service-account credentials as sending. Thread IDs and `In-Reply-To`/`References` give exact matching to our outbound `Message-ID`. *Optional:* `users.watch` + Cloud Pub/Sub **pull** subscription (no public endpoint needed). Quota is comfortably sufficient for 40 inboxes (LOW: exact quota units not re-verified this session).
- **Microsoft:** Graph **delta query** on `/users/{id}/mailFolders/inbox/messages/delta` (plus Sent Items for archive capture), using an app-only token restricted by an application access policy to the sending mailboxes.
- **IMAP IDLE (imapflow 2.12.2):** fallback only. It needs one long-lived connection per mailbox per folder, has no stable cross-folder change cursor, and needs OAuth token refresh handling anyway.
- **Classification cascade:**
  1. **DSN (RFC 3464):** `Content-Type: multipart/report; report-type=delivery-status`. Parse the `message/delivery-status` part per recipient (`Final-Recipient`, `Action: failed|delayed|delivered`, `Status: 5.1.1`, `Diagnostic-Code`). Treat `5.1.x`/`5.0.0 user unknown` as a hard bounce (global suppression), `4.x.x`/`delayed` as ignore, and **`5.7.x` as a policy block, which raises a deliverability alert and pauses the inbox**. Catch non-DSN bounces with `From: mailer-daemon|postmaster` plus subject patterns. No well-maintained Node DSN *parser* turned up (`haraka-dsn` generates DSNs), so write about 100 lines with fixtures.
  2. **Auto-replies (RFC 3834):** `Auto-Submitted` ≠ `no`, `X-Autoreply`, `X-Autorespond`, `X-Autogenerated`, `Precedence: auto_reply|bulk|junk|list`, `X-Auto-Response-Suppress`, `List-Id`, and subject prefixes ("Automatic reply:", "Out of Office", "Auto:"). OOO messages often name a return date or an alternate contact, so store those and pause the sequence until that date.
  3. **Opt-outs:** RFC 8058 POST hits, `mailto:` unsubscribe, and reply text ("remove me", "unsubscribe", "stop"). Global suppression across all 3 domains, honored immediately (the legal limit is 10 business days).
  4. **Residual:** Claude Haiku 5.5 classifier with structured output (`human_interested | human_not_interested | human_referral | ooo | auto_ack | unsubscribe | bounce | other`). Every message classed `human_*` is a warm lead and goes to HubSpot (the operator's rule: any human reply counts).

---

## 6. Claude API for personalization (HIGH: official pricing page, fetched 2026-11-28)

| Model (API ID) | Input / MTok | Output / MTok | Cache hit / MTok | Batch (50% off) in/out | Notes |
|---|---|---|---|---|---|
| **Claude Haiku 5.5** (`claude-haiku-5-5`) | **$0.10** (prompts ≤100k tokens) / $0.50 (>100k) | **$0.50** / $2.50 | $0.01 | $0.05 / $0.25 | Tiered price: prompts over 100k tokens pay 5× for the whole request. Default effort `medium`. Retires no sooner than 2027-10-07 |
| **Claude Sonnet 5.5** (`claude-sonnet-5-5`) | $2 | $10 | $0.10 (0.05×) | $1 / $5 | |
| **Claude Opus 5.5** (`claude-opus-5-5`) | $4 | $20 | $0.20 (0.05×) | $2 / $10 | Recommended for the Agent SDK panel |
| Claude Fable 5.2 | $8 | $40 | $0.20 | $4 / $20 | Overkill here |

- Cache writes cost 1.25× (5 min) or 2× (1 h). **Minimum cacheable prefix is 512 tokens** on Haiku/Sonnet/Opus 5.5. Claude 4.7+ models use a tokenizer that produces about 30% more tokens; the estimates below include that.
- **Cost per email (Haiku 5.5):** ~1,000-token cached prefix (approved template, slot rules, desk compliance constraints) + ~800 tokens of prospect facts + ~150 tokens of output ≈ $0.00001 + $0.00008 + $0.000075 ≈ **$0.00017 standard, ~$0.0001 batched**. At 1,500/day that is **~$7.50/mo standard, ~$4/mo batched**. Sonnet 5.5 would be about $0.003/email (~$70–145/mo), which is not worth it for filling slots.
- **Pattern:** generate tomorrow's sends overnight with the **Message Batches API**. Each request asks for **JSON slot values only**; the engine renders the approved template and validates (length, banned phrases, no promissory or performance claims, no new URLs). Claude never writes the email body. Fail closed: a missing or invalid slot uses the template's approved default text. Store the model ID, prompt hash and output with the sent message for supervision.
- Batch caching: the pricing docs say cache discounts stack with batch, but hits inside batches aren't guaranteed (LOW). Budget at standard batch prices.

---

## 7. Claude built into the UI: Agent SDK design (HIGH for SDK facts, MEDIUM for the deploy design)

**Two modes, one SDK.**

1. **Configure mode** (runs inside `prospector-web`):
   - `query()` with `settingSources: []` (no filesystem config needed), `tools: []` (no built-ins) and an **in-process MCP server** `engine` whose tools call the same service layer as the UI routes: `list_campaigns`, `set_daily_cap`, `pause_desk`, `draft_template`, `read_stats`, …
   - **No `approve_template` tool exists.** Destructive tools (`enable_campaign`, `raise_cap`, `add_inbox`) set `permission_policy: "always_ask"` (TS ≥0.3.301) with `destructiveHint: true`. `canUseTool` relays the confirmation to the chat panel.
   - Tool calls run with DB role `prospector_agent`.
2. **Code mode** (separate unix user `claude-dev`, its own git worktree of the repo):
   - `cwd` = **repo root**, not `prospector/`. Project `settings.json`/hooks load only from `<cwd>/.claude/` with no parent fallback. Commands, agents and skills do walk parents, and `.planning/` lives at the root.
   - Default `settingSources` (user + project + local) loads `.claude/commands/gsd/*`, `.claude/agents/*` and the GSD hooks. Dispatch GSD by sending the prompt text `"/gsd:execute-phase 4"`; confirm the exact names from `system/init.slash_commands`.
   - GSD workflows use `AskUserQuestion` (41 of its command files reference it), so use `permissionMode: "default"` with a `canUseTool` that renders questions in the chat. `dontAsk` would auto-deny them.
   - Allow rules: `Read`, `Edit`, `Write`, `Bash(npm test*)`, `Bash(npx vitest*)`, `Bash(git *)`, `Agent`.
   - Deny rules (`disallowedTools`): `Edit(/prospector/src/compliance/**)`, `Edit(/prospector/deploy/**)`, `Bash(psql *)`, `Bash(sudo *)`, `Bash(systemctl *)`, `Read(//etc/prospector/**)`.
   - Programmatic `PreToolUse` hooks deny the same paths again as defense in depth, and a `PostToolUse` hook writes every tool call to `audit_log` with the `session_id`.
   - `maxBudgetUsd` per session (e.g. $10) and `maxTurns`. **Never use `bypassPermissions`**; it refuses to start as root anyway, and `allowedTools` doesn't constrain it.
- **Streaming:** `includePartialMessages: true` emits `stream_event` (`content_block_delta`/`text_delta`/`input_json_delta`), which we forward to the browser over **SSE** (htmx-ext-sse). Subagent token deltas aren't forwarded, so show them as complete messages using `parent_tool_use_id`.
- **Sessions:** transcripts are stored under `~/.claude/projects/<encoded-cwd>/<id>.jsonl`. Store `session_id` in our `conversations` table and use `resume: id` (and `forkSession` for "try another way"). `listSessions()`/`getSessionMessages()` drive a history view. Back up that directory with the DB.
- **Auth:** `ANTHROPIC_API_KEY` only. Anthropic doesn't allow third-party products built on the Agent SDK to offer claude.ai login. Set an org spend limit in the Console.
- **Cost:** a config turn on Opus 5.5 with ~30k cached input + 1k output ≈ **$0.03**. A GSD feature cycle (plan + execute + verify, ~4M cached + 0.5M uncached input, ~100k output) ≈ **$5**. Budget **$20–100/mo** depending on use; configure-only chats could run on Sonnet 5.5 for half the price.
- **Safe self-deploy (deployer service, not the agent):**
  1. The agent commits on branch `agent/<session>`. The deployer creates `releases/<sha>` from that commit and runs `npm ci` there.
  2. The deployer runs typecheck + vitest + **compliance invariant tests**: an unapproved template can't send, suppression applies before send, archive write happens before SMTP/API send, unsubscribe works. **Reject the deploy if the diff touches protected paths** (`src/compliance/**`, `deploy/**`, `tests/compliance/**`, migrations dropping columns) unless the operator approves with TOTP.
  3. `pg_dump`, then apply additive migrations.
  4. `ln -sfn releases/<sha> current && systemctl restart prospector-*`.
  5. Poll `/healthz` (DB, pg-boss, last successful send/poll heartbeat) for 90 s. On failure, re-point to the previous release and restart (schema stays compatible because migrations are additive), alert the operator, and record the outcome in the audit log.
  6. Merge to `main` only after a healthy deploy. Every step writes to `audit_log`.

---

## 8. HubSpot Free (MEDIUM: developers.hubspot.com was not fetchable)

- **Auth:** new private integrations should use a **Service Key** (bearer token; public beta since Feb 2026). **Legacy private-app creation was disabled for existing accounts on 2026-10-26** (2026-09-28 for new accounts). Existing legacy apps keep working but must migrate by Sept 2027. Service Keys don't support webhooks, which we don't need since we push.
- **Rate limits (Free/Starter):** **100 requests / 10 s burst per app**; daily limit ~**250,000** shared across apps (from an older HubSpot changelog, so verify on the account's usage page). Search API limits are lower (≈ 5 req/s, LOW). Throttle with `p-queue`.
- **Objects on Free:** contacts, companies, notes (engagements), and associations v4 (contact↔company, note↔contact/company). Custom properties have a low limit on Free (one community report says 10, LOW), so store desk, source, campaign and sequence in a few properties plus the note body.
- **Dedupe:** contacts via **batch upsert with `idProperty=email`**. Companies: search by `domain` first and create only on a miss (API creation doesn't dedupe). Cache HubSpot IDs locally and keep a `hubspot_sync` table with idempotency keys.
- Use plain `fetch` + zod rather than `@hubspot/api-client` 14.1.3 (large generated client); we only call about 6 endpoints.

---

## 9. 17a-4 / FINRA 4511 archiving on a budget (MEDIUM. Not legal advice: get CCO or counsel sign-off)

**Regulatory facts (HIGH):** SEC Release 34-96034 (adopted 2022-10-12, effective 2023-01-03, **compliance 2023-05-03**) amended 17a-4(f):
- It added an **audit-trail alternative** to WORM.
- It lets the **third-party undertaking be given by a designated executive officer** instead of a "designated third party".
- It removed the 90-day advance notice to the DEA.
- It still requires the ability to verify, index/search, promptly produce records in a human-readable and reasonably usable electronic format, and keep a backup/redundant copy.

Communications relating to the business must be kept 3 years (17a-4(b)(4)), the first 2 easily accessible; use **6 years** to cover FINRA 4511's default. FINRA 3110(b)(4) also requires *supervisory review* of correspondence, so the UI needs a review queue (sampling + lexicon hits, reviewer and time recorded).

**Options:**

| Option | Cost for ~40 sending inboxes + 1–3 human mailboxes | Notes |
|---|---|---|
| **Self-archive to S3 Object Lock (compliance mode)**, recommended | ~4k messages/day (sends + replies + warmup) × ~50 KB ≈ 6 GB/mo ⇒ **~$2–6/mo** in year 1 (S3 Standard $0.023/GB; Glacier Instant Retrieval cheaper) + requests ~$1. Second bucket in another region for the backup copy | S3 Object Lock has a **Cohasset assessment for SEC 17a-4(f)(2), 18a-6(e)(2), FINRA 4511(c), CFTC 1.31 (2026 report)**. Google Cloud Storage Bucket Lock also has one (Dec 2023). **Backblaze B2 / Wasabi: no Cohasset report found**, so don't rely on them for the primary copy. Operator signs the undertaking as designated executive officer. Review/search/export UI is built in-house |
| Google Workspace + **AODocs Compliance Archive** | Not priced (quote) | Cohasset assessed Workspace+AODocs against 17a-4(f) (Sept 2025). Workspace can journal Gmail to Smarsh/Global Relay/Mimecast |
| Microsoft 365 Purview retention + **Preservation Lock** | Possibly $0 extra; **license tier unverified** (hints point to E5 or a 90-day trial) | Cohasset-assessed for 17a-4(f). Only relevant if M365 inboxes are used |
| Vendors: Smarsh (listings say "from $75/mo", per-user per-channel), Global Relay (quote; one Capterra figure of $475/user/mo is unreliable), Archive Intel ($99/mo platform + $12/user/channel), Jatheon (~$2–10/user/mo blog estimate), MirrorWeb / Intradyn / Proofpoint (quote only) | **Per-mailbox pricing × ~40 cold inboxes ⇒ ~$200–600+/mo** (e.g., Archive Intel: $99 + 43×$12 ≈ $615) | Strongest exam posture and built-in supervision workflows. **Ask for "journal-only sending mailboxes" or per-GB pricing**, because cold inboxes are numerous but low-volume |

**Recommended self-archive design (hard floor):**
- **Archive-before-send:** the engine builds the raw MIME, writes it to S3 (Object Lock COMPLIANCE, retain-until = sent + 6 y), records `sha256` + version ID in `archive_index`, and only then calls the Gmail API. If the archive write fails, the message is not sent.
- **Inbound and manual mail:** the poller archives *every* message in each mailbox, including Sent Items, so replies the principal types by hand in Gmail are captured too.
- **Belt and braces:** a Workspace **Vault retention rule** stops deletion before capture. A nightly reconciliation job checks that every Gmail message ID has an archive object.
- **Retrieval:** a regulator export bundle (EML + index CSV + hash manifest), produced from the UI. Backup copy via S3 replication to a second region with Object Lock.

---

## 10. UI (HIGH for versions, MEDIUM for fit)

- **Hono SSR (hono/jsx) + htmx 2.0.11**, a classless CSS (e.g., Pico) and no bundler. Screens: desks/campaigns/sequences, inbox health, template drafts → **principal approval** (TOTP re-prompt, version hash recorded), leads/sources browser, warm-lead inbox, supervision review queue, deliverability dashboard, Claude panel (SSE).
- **Single-user auth:** scrypt password (`node:crypto`) + **TOTP (otplib)**, an HttpOnly SameSite=Strict session cookie, and CSRF checks on the `HX-Request` header plus origin. Re-prompt for TOTP on template approval, deploy override, and raising caps above a threshold.
- **Network:** admin UI bound to the Tailscale interface; Caddy public only for `/u/<token>` (RFC 8058 POST + GET confirm page) and `/healthz`.

---

## Alternatives Considered

| Recommended | Alternative | When to Use Alternative |
|---|---|---|
| TypeScript/Node | Python 3.13 + Scrapy/httpx + `claude-agent-sdk` (Py) | If the team that maintains the code is Python-only. You lose the TS-only tool `permission_policy` and some hook events |
| PostgreSQL + pg-boss | SQLite (WAL) + a hand-rolled jobs table (+ Litestream backups) | If RAM is very tight (2 GB box) and you accept app-level enforcement of agent permissions |
| systemd | docker compose | If the VPS hosts other unrelated services or you want reproducible images |
| Own Google Workspace tenant (a1) | Instantly/Smartlead as the sender (b) | If the operator decides deliverability tooling matters more than an engine-owned send path. Hard floors would then be enforced *before* pushing leads to the platform, with the archive taken from tenant journaling |
| Google Workspace | Microsoft 365 Business Basic | IB desk / Outlook-heavy audiences. If Preservation Lock turns out to be included in your licence, M365 becomes the cheaper 17a-4 path |
| S3 Object Lock self-archive | Smarsh / Global Relay / Archive Intel | If counsel or the FINRA exam team prefers a vendor, or you want vendor supervision tooling |
| Haiku 5.5 for slots | Sonnet 5.5 | If slot quality in A/B tests is measurably worse (it costs ~20× more) |
| Hono + htmx | Small React/Vite SPA | If the UI grows into many interactive dashboards (unlikely for one operator) |
| Gmail API polling | Gmail `users.watch` + Pub/Sub pull | Lower latency if 1–2 minutes is too slow (it isn't for warm-lead routing) |

## What NOT to Use

| Avoid | Why | Use Instead |
|---|---|---|
| Cold sending from the 3 owned desk domains | A burnt reputation would hit the desk's website and human mail | 3–5 secondary domains per desk |
| Reseller inbox vendors (Zapmail, Mailforge, Inframail…) | No tenant admin, so no guaranteed journaling or retention; shared-tenant suspension waves; underlying ToS breach | Your own Workspace/M365 tenant |
| SES / SendGrid / Postmark / Mailgun for cold | AUPs prohibit purchased/scraped/no-consent lists, and accounts get suspended | Gmail API from your own inboxes |
| Postal / Mailcow on VPS IPs | Port 25 blocked by default, VPS IP reputation, Microsoft 5.7.1 blocks, AUP violations | Google/Microsoft infrastructure |
| Open/click tracking pixels and link redirectors | Hurt placement, add a third-party domain, add supervision noise | Measure replies only |
| Redis + BullMQ | Extra daemon and RAM for no gain at this scale | pg-boss |
| Puppeteer, Selenium, Scrapy (in a TS stack) | Weaker integration and a second language | Crawlee + Playwright |
| Crawlee's default browser-impersonating headers | Conflicts with the "identify the crawler" requirement | Explicit honest User-Agent |
| HubSpot legacy private apps / API keys | Creation disabled Oct 2026; migration deadline Sept 2027 | HubSpot Service Key |
| Microsoft SMTP AUTH with Basic auth | Off by default for existing tenants from end of Dec 2026 | Graph `sendMail` / SMTP XOAUTH2 |
| claude.ai subscription login for the Agent SDK | Not allowed for third-party products built on the SDK | `ANTHROPIC_API_KEY` |
| `bypassPermissions` for the code agent | `allowedTools` doesn't constrain it, so effectively full access | `default` + allow/deny rules + hooks + `canUseTool` |
| Running the agent with prod credentials or as root | Could rewrite the compliance code paths or the DB | `claude-dev` user, separate worktree, `prospector_agent` DB role, deployer service |
| Haiku 5.5 prompts > 100k tokens | The whole request is billed at 5× | Keep personalization prompts ~2k tokens |
| Backblaze B2 / Wasabi as the *primary* 17a-4 store | No Cohasset assessment found | AWS S3 (or GCS) Object Lock compliance mode; B2 is fine as an extra copy |
| LinkedIn scraping | ToS/legal risk (already out of scope) | Registries + company sites |

## Stack Patterns by Variant

**If the operator insists on a $40 total infrastructure cap at launch:**
- 4 GB / 2 vCPU VPS (~$24/mo, DigitalOcean list price in 2026 snapshots), with 4 GB swap, Postgres `shared_buffers=256MB`, Playwright `maxConcurrency: 1`, and Playwright crawls scheduled overnight.
- Because the 2026 Hetzner price rises reached up to ~200% on some US plans, compare current list prices before choosing a host. None of the sending goes through the VPS IP, so any reputable US host works.

**If reply rates from Outlook-hosted recipients lag (common in IB mid-market):**
- Add a 3–6 inbox M365 Business Basic slice for that desk (Graph send + delta polling). The archive path stays the same.

**If compliance rejects warmup networks:**
- Manual ramp: week 1 at 5/day per inbox, then +5/day each week up to 30–40. Start with the most verified, highest-fit leads. Add 2–3 extra inboxes per desk to reach the volume target later.

## Version Compatibility

| Package A | Compatible With | Notes |
|---|---|---|
| pg-boss@12.40 | Node ≥22.12, PostgreSQL ≥13 | Checked in package.json/README |
| @anthropic-ai/claude-agent-sdk@0.3.332 | Node ≥18.14; peers zod ^4, @anthropic-ai/sdk ≥0.93, @modelcontextprotocol/sdk ^1.29 | Ships platform binaries as optionalDependencies (linux-x64/arm64, glibc and musl) |
| Agent SDK `permission_policy` | TS SDK ≥0.3.301 | Not in Python |
| Agent SDK stream cut-off fix | TS SDK ≥0.3.290 (bundles Claude Code ≥2.1.290) | Older versions can leave the UI stuck "in progress" |
| crawlee@3.18 + playwright@1.65 | Node 26 | Install Chromium deps with `--with-deps` |
| GSD 1.42.3 hooks | `/opt/node22/bin/node` hard-coded in `.claude/settings.json` | Reinstall GSD on the VPS or provide that path |
| TypeScript 7.0 | tsx 4.23 / vitest 5.1 run TS via esbuild/strip (independent of tsc) | Some lint plugins may lag TS 7 (LOW) |

## Monthly TCO (recommended stack, USD, Nov 2026)

| Item | @ 300/day (ramp) | @ 1,500/day (target) | Confidence |
|---|---|---|---|
| VPS (US, 4 GB → 8 GB) | $24 | $24–48 | MEDIUM |
| Google Workspace inboxes (Starter, $8.40 flexible / $7 annual) | 9 → $63–76 | 39 → $273–328 | HIGH (Google help pages via search) |
| Secondary domains (~$12/yr each; DNS on Cloudflare free) | 6 → ~$6 | 13–15 → ~$15 | MEDIUM |
| Warmup (Instantly Growth, warmup-only) | $38–47 | $38–47 (can drop after ramp) | MEDIUM |
| Claude: personalization (Haiku 5.5 batch) | ~$1 | ~$4–8 | HIGH |
| Claude: page extraction + reply classification (Haiku 5.5) | ~$5 | ~$10–30 | MEDIUM |
| Claude: operator panel (Opus 5.5) | $20–60 | $20–100 | MEDIUM |
| Email verification (MillionVerifier for unknowns) | ~$10–15 | ~$20–55 | MEDIUM |
| Archive (S3 Object Lock ×2 regions) + DB backups | ~$2 | ~$5–8 | HIGH |
| HubSpot Free, Tailscale, Postmaster Tools, SNDS | $0 | $0 | HIGH |
| **Total** | **≈ $170–235** | **≈ $410–640** | MEDIUM |
| *Compare: same, plus a per-mailbox archive vendor* | +$150–250 | +$250–600 | LOW (quotes needed) |
| *Compare: platform route (Instantly Hypergrowth instead of warmup-only)* | +$50 | +$50 | MEDIUM |

## Gaps (flag for phase-specific research)

- **Vendor prices** for Instantly, Smartlead, lemlist, Saleshandy, verifiers and archive vendors came from secondary sources (vendor sites blocked here). Re-verify before purchase. Instantly Hypergrowth quotes ranged $97–107 and its email cap 100k–125k.
- **Gmail API quotas** for history polling and domain-wide delegation setup details: not re-verified this session (search budget exhausted). Check in the sending/polling phase.
- **Whether Google Workspace DKIM signs `List-Unsubscribe`/`List-Unsubscribe-Post`** (RFC 8058 requires that). Inspect the `h=` tag on a test send.
- **Microsoft Preservation Lock license tier** (Business Basic vs E3/E5/add-on), if M365 is added.
- **Self-archive acceptability:** confirm with the CCO/outside counsel that the designated-executive-officer undertaking plus the S3 Object Lock design satisfies 17a-4(f) for this firm, and whether FINRA expects a vendor. Also whether warmup-network traffic is acceptable.
- **HubSpot Free custom-property limit and search API rate**: verify in the account.
- **VPS pricing** after the 2026 memory-driven price increases: check live price pages.

## Sources

- Anthropic pricing (official, fetched): https://platform.claude.com/docs/en/about-claude/pricing (HIGH)
- Anthropic models overview (official, fetched): https://platform.claude.com/docs/en/about-claude/models/overview (HIGH)
- Prompt caching minimums (official, fetched): https://platform.claude.com/docs/en/build-with-claude/prompt-caching (HIGH)
- Agent SDK overview, features/settingSources, permissions, custom tools, sessions, skills/commands, streaming (official, fetched): https://code.claude.com/docs/en/agent-sdk/overview, …/claude-code-features.md, …/permissions.md, …/custom-tools.md, …/sessions.md, …/skills.md, …/streaming-output.md (HIGH)
- npm registry (`npm view`, 2026-11-28): versions of every npm package listed; pg-boss engines; Agent SDK peers (HIGH)
- Crawlee 3.18.2 `@crawlee/basic` type definitions (inspected tarball): `respectRobotsTxtFile`, `sameDomainDelaySecs`, `maxRequestsPerMinute` (HIGH)
- Node.js release index https://nodejs.org/dist/index.json (HIGH); node:sqlite status https://r2.nodejs.org/docs/latest/api/sqlite.html (MEDIUM)
- PostgreSQL 18.7 release notes https://www.postgresql.org/docs/release/18.7.0/ (HIGH)
- PyPI JSON API for Python package versions (HIGH)
- Gmail sender guidelines FAQ https://support.google.com/a/answer/14229414 (HIGH); Workspace sending limits https://knowledge.workspace.google.com/admin/gmail/gmail-sending-limits-in-google-workspace (MEDIUM)
- Yahoo sender best practices https://senders.yahooinc.com/best-practices (MEDIUM)
- Outlook high-volume sender requirements https://techcommunity.microsoft.com/blog/outlook/strengthening-email-ecosystem-outlook%E2%80%99s-new-requirements-for-high%E2%80%90volume-senders/4399730 and 550 5.7.515 https://support.microsoft.com/en-us/outlook/fix-ndr-error-550-5-7-515-in-outlook-com (HIGH)
- MERRL cancellation https://techcommunity.microsoft.com/blog/exchange/exchange-online-canceling-the-mailbox-external-recipient-rate-limit/4483498; TERRL https://techcommunity.microsoft.com/blog/exchange/introducing-exchange-online-tenant-outbound-email-limits/4372797 (HIGH)
- SMTP AUTH Basic timeline https://techcommunity.microsoft.com/blog/exchange/updated-exchange-online-smtp-auth-basic-authentication-deprecation-timeline/4489835 (MEDIUM)
- Google Workspace pricing via Google help pages (search snippets) https://knowledge.workspace.google.com/admin/billing/compare-flexible-and-annual-fixed-term-payment-plans (MEDIUM)
- M365 Business Basic $7 from July 2026: https://www.theregister.com/2025/12/05/microsoft_365_prices_up_2026, https://office-watch.com/2026/microsoft-365-business-price-increase-2026/ (MEDIUM)
- Instantly pricing (secondary): https://woodpecker.co/blog/instantly-ai-pricing/, https://www.saleshandy.com/blog/instantly-pricing/; API/webhooks by plan https://feedback.instantly.ai/changelog/instantly-api-v2-is-officially-here, https://instantly.ai/blog/api-webhooks-custom-integrations-for-outreach/ (MEDIUM/LOW)
- Smartlead pricing https://helpcenter.smartlead.ai/en/articles/439-smartlead-pricing-plans.md (MEDIUM); lemlist/Saleshandy https://mailmeteor.com/blog/lemlist-pricing, https://markaicode.com/pricing/saleshandy-pricing/ (LOW)
- Inbox resellers https://woodpecker.co/blog/mailforge-pricing/, https://moderninbound.com/blog/zapmail-vs-inframail, https://puzzleinbox.com/blog/cold-email-provider-pricing-comparison-2026 (LOW)
- AWS SES list policy https://docs.aws.amazon.com/ses/latest/DeveloperGuide/faqs-dnsbls.html, https://aws.amazon.com/aup (HIGH); Postmark/SendGrid/Mailgun AUP summaries https://prospeo.io/s/sendgrid-cold-email, https://www.mailgun.com/aup/ (LOW–MEDIUM)
- Port 25 blocks: https://docs.vultr.com/support/products/compute/why-is-smtp-blocked (HIGH), https://www.captaindns.com/en/blog/port-25-blocked-diagnosis-solutions (LOW)
- Self-hosted MTA reputation: https://prospeo.io/s/vps-email-server, https://forum.virtualmin.com/t/outlook-blocking-emails-from-my-vps-mail-server-550-5-7-1-error-ip-reputation-deliverability-issue/135792 (LOW)
- Google Workspace suspension anecdotes: https://prospeo.io/s/google-workspace-cold-email, https://litemail.ai/blog/google-workspace-cold-email-what-gets-you-banned-2026 (LOW)
- Verifiers: https://puzzleinbox.com/blog/millionverifier-pricing-guide, https://prospeo.io/s/cheapest-email-verifier, https://toolradar.com/guides/best-email-verification-tools (LOW–MEDIUM)
- HubSpot limits https://developers.hubspot.com/docs/developer-tooling/platform/usage-guidelines (search snippet, MEDIUM); legacy private app sunset https://developers.hubspot.com/changelog/legacy-private-app-creation-sunset; Service Keys https://developers.hubspot.com/changelog/service-keys (MEDIUM)
- SEC 17a-4 amendments: https://www.sec.gov/rules/final/2022/34-96034.pdf, https://www.sec.gov/tm/faq-rule-amendments-broker-dealer-security-based-swap, https://www.govinfo.gov/content/pkg/FR-2022-11-03/html/2022-22670.htm (HIGH)
- S3 Object Lock Cohasset 2026 https://d1.awsstatic.com/onedam/marketing-channels/website/aws/en_US/whitepapers/compliance/Amazon-S3-Compliance-Assessment-2026.pdf, https://aws.amazon.com/s3/features/object-lock (HIGH); GCS Cohasset https://services.google.com/fh/files/misc/sec_cohasset_assessment_gcs_dec_2023.pdf (HIGH)
- Workspace FINRA guide + AODocs Cohasset https://knowledge.workspace.google.com/admin/compliance/workspace-finra-configuration-guide, https://services.google.com/fh/files/misc/google-workspace-cohasset-assessment-final.pdf (MEDIUM)
- Microsoft 17a-4 / Preservation Lock https://learn.microsoft.com/compliance/regulatory/offering-sec-17a-4, https://learn.microsoft.com/purview/retention-preservation-lock (HIGH for capability, LOW for licensing)
- Archive vendor pricing: https://www.softwareadvice.com/archiving/smarsh-profile/, https://www.capterra.com/p/85993/Global-Relay-Archive/, https://archiveintel.com/pricing/, https://jatheon.com/blog/email-archiving-costs/ (LOW)
- Object storage pricing: https://akave.com/blog/wasabi-vs-backblaze-vs-akave-backup-pricing-2026, https://tech-insider.org/backblaze-b2-vs-wasabi-vs-s3-2026/ (MEDIUM)
- VPS pricing: https://www.digitalocean.com/pricing/droplets (snapshot via search), https://docs.hetzner.com/general/infrastructure-and-availability/price-adjustment/, https://webhosting.today/2026/06/18/hetzners-price-increases-reached-209-the-30-headline-applied-to-a-different-tier/ (MEDIUM)
- RFC 3464 (DSN), RFC 3834 (Auto-Submitted), RFC 8058 (one-click unsubscribe), RFC 5965 (ARF): stable standards (HIGH, from training knowledge)

---
*Stack research for: public-data prospecting + compliant multi-domain cold email engine (FINRA broker-dealer)*
*Researched: 2026-11-28*
