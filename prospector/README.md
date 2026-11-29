# Prospector

Finds alternative-finance, HNW-investor and investment-banking opportunities in public data, finds and verifies the right contact, emails them from each desk's own domain, and flags every human reply as a warm lead in HubSpot. Three desk engines run and send independently; one web UI controls all of them, with Claude built in.

```
sources ─► lead + score ─► website crawl ─► contact ─► email verified ─► sequence ─► SMTP send ─► IMAP replies ─► warm lead ─► HubSpot
```

## The three desks

Each desk is its own process (`node src/cli.js desk <id>`) with its own sources, inboxes, caps and send window. They share one database, so the UI shows everything.

| Desk | Default sources | Signals |
|---|---|---|
| **Alternative Finance** (Texas excluded) | **UCC liens**: Connecticut, Colorado (open data, daily), Kentucky (every new filing read by ID), Oregon (monthly list). **Small-business crawler**: OpenStreetMap, state by state, for trades, food, auto/trucking, salons, medical and retail; Brave Search (free key). USAspending contract winners | `mca_stack`, `mca_position`, `tax_lien`, `sba_loan`, `small_business`, `gov_contract` |
| **HNW Investors** | **Professionals**: NPI physicians/surgeons (high-earning specialties) and dentists/orthodontists in all states, NY attorneys, CT physicians/dentists/CPAs/engineers. **Retirees**: owners who just sold a company (FTC early-termination notices, PR Newswire/GlobeNewswire M&A feeds; no Bloomberg), senior attorneys (admitted 35+ years), CT retired licensees, private-foundation trustees (IRS, $1M+), former officers selling stock (Form 144). Form 144 insiders and Form D executives (secondary) | `professional`, `retiree_*`, `form144_sale`, `formd_executive` |
| **Investment Banking** | **Middle-market companies**: PPP loan data ($150K+ loans → revenue band; $2.5M–$50M first, then $50M–$500M), DOL Form 5500 (plan participants → headcount), OpenStreetMap industrial/professional firms. Website size signals (founded, employees, locations, family/PE ownership) adjust the score after the crawl. Secondary: Form D raises, going-concern and strategic-alternatives filings | `mm_company`, `formd_raise`, `going_concern`, `strategic_alternatives` |

More connector types are built in and can be added in **Sources**: any Socrata state dataset (business registries, licenses, other UCC states), CSV files by URL or upload (SBA 7(a)/504 and PPP FOIA files), and SEC full-text search on any phrase and form. `.planning/research/SOURCES-*.md` catalogues about 200 more public sources by desk; ask Claude in the UI to build any of them.

**UCC coverage (all 50 states + DC)** is on the Sources screen: each state shows whether it's automated, not covered (and why: bot protection, paid-only access, account required) or excluded. Free automated access exists for CT, CO, KY and OR; `node src/cli.js ucc-probe` re-checks the other state portals from your server.

**Excluded states** are set per desk (Desks & inboxes). Alt finance excludes TX by default; leads located there are disqualified from every source.

Dry-run any source without storing leads: `node src/cli.js try <type> '<json params>' [n] [desk]`, e.g. `try ucc_co '{"days":7}' 5`.

## Is it a real opportunity?

Every lead gets a 0–100 score with the reasons shown (Leads → click a lead). Hard disqualifiers: non-U.S. location, pooled investment funds or fund-like names for IB, Form D raises under $1M (adjustable), large accelerated filers for special situations, trusts and entities for Form 144. Leads below the desk's minimum score are never crawled or emailed. Weights can be overridden in Settings.

## Does the email work?

Nothing is sent to an address until it passes, at enrollment and again right before each email:

1. **Syntax and placeholder filter** (`name@example.com`, image file names and disposable domains are rejected).
2. **MX records**: the domain must have a mail server.
3. **Mailbox check over SMTP** (`RCPT TO` without sending), plus a **catch-all test** with a random address. Only `valid` is sent by default; catch-all and unverifiable addresses are opt-in per desk.
4. Guessed addresses (`first.last@`, `flast@`…) are only accepted when the mailbox check confirms them on a non-catch-all domain. The pattern is learned from real addresses on the company's own website first.

Bounces that still happen are suppressed automatically, and a desk pauses itself if more than 5% of its last 60 sends bounce.

**Port 25:** the mailbox check needs outbound port 25 from the server. Many VPS providers block it by default (some unblock on request). If it's blocked, either add a MillionVerifier key in Settings (used only for addresses the server can't check itself), or tick "send when the mailbox check is impossible" on the desk.

**Sending inboxes** are tested (SMTP and IMAP login) when added, and only inboxes with status `ok` send. Use **Test** on an inbox to send yourself a real test message.

## Contact discovery

For each lead the crawler finds the company website (source data, optional Brave Search, then name-based domains checked against the homepage for name/city/phone/ZIP), reads `robots.txt`, then crawls the homepage, the sitemap and the **contact, about, team, leadership, management, staff and bio pages** (up to 16 pages). It extracts emails (including `mailto:`, Cloudflare-protected and `[at]`/`[dot]` forms), phones, JSON-LD, and people with titles from team cards and inline "Name, Title" text. If no people are found it asks Claude (Haiku) to read the pages. Officers named in filings are matched with the website. The contact is chosen in this order: the person in the signal, then owner/CEO/president/principal, then CFO, COO, partners, and finally the firm's own address.

## Replies

Every enabled inbox is polled over IMAP every 2 minutes. Replies are matched by `In-Reply-To`/`References` (fallback: sender address).

- **Bounces** are suppressed.
- **Out-of-office and auto-replies** are ignored, and the sequence continues.
- **"Unsubscribe" / "remove me"** suppresses the address and stops the sequence.
- **Every other reply is a warm lead.** The sequence stops, the reply shows in **Warm leads**, and it is pushed to HubSpot (contact, company, and a note with the thread).

Short ambiguous replies get a second opinion from Claude.

## Claude in the UI

Click **Claude** (top right). Claude can operate everything the UI can, through the same API: desks, caps, windows, inboxes, sources, campaigns, templates, leads, suppression, settings, read-only SQL. It can also change the engine's code in this repo (read, edit, run tests, commit) and restart the desk engines. Conversations are saved and can be resumed. Needs an Anthropic API key (Settings). The panel uses `claude-opus-5-5` and emails and extraction use `claude-haiku-5-5`; both can be changed.

## Run it

Requires Node 22.5+ (built-in SQLite; no database server).

```sh
cd prospector
npm install
cp .env.example .env      # set UI_PASSWORD and PUBLIC_URL
npm start                 # supervisor: UI + 3 desk engines, each restarted if it exits
# open http://localhost:8080
```

Then in the UI:
1. **Settings**: SEC User-Agent (your firm name and email, required by the SEC), HubSpot token, Anthropic key, mailbox-check sender (`verify@yourdomain`), optional MillionVerifier/Brave keys.
2. **Desks & inboxes**: for each desk, set the sender name, firm name, mailing address and signature, add its inboxes (Google Workspace / Microsoft 365 app passwords or SMTP), click **Test**, then switch the desk **on**.
3. **Emails**: edit the default campaigns (preview against real leads).
4. Watch the **Dashboard**.

Other commands: `node src/cli.js desk hnw` (one desk), `node src/cli.js ui`, `node src/cli.js run-source <id>`, `node src/cli.js verify someone@company.com`. Tests: `npm test`.

### Server (24/7)

`deploy/prospector.service` is a systemd unit and `deploy/Caddyfile` a reverse proxy with automatic HTTPS. The unsubscribe link (`PUBLIC_URL/u/...`) must be reachable from the internet; the rest of the UI is behind `UI_PASSWORD`.

```sh
sudo cp deploy/prospector.service /etc/systemd/system/ && sudo systemctl enable --now prospector
```

## First run on the server (sources not testable from the build container)

These were built and tested against sample data, but their hosts were unreachable from the build environment. Check them once on the server with `try`:

- [ ] `try osm '{"states":["CT"],"groups":["trades"],"batch":1}' 5 alt_finance` (OpenStreetMap Overpass)
- [ ] `try f5500 '{"max":5}' 5 ib` (DOL Form 5500; needs `apt-get install -y unzip`; fails loudly if the column layout changed)
- [ ] `try acq_news '{}' 5 hnw` (PR Newswire / GlobeNewswire feed URLs; add a Business Wire M&A feed URL in the source params)
- [ ] `try brave '{"queries":["hvac contractor"],"cities":["Hartford CT"],"max_queries":1}' 5` (after adding a Brave key in Settings)
- [ ] `node src/cli.js ucc-probe` (state UCC portals: NY's new system, FL, NM and others; results show in the coverage table)
- [ ] Oregon UCC portal sweep is off by default: the state's firewall blocks automated requests from the build container. Try `try ucc_or_portal '{"days":7,"max_liens":3}' 3` from the server before enabling it.
- Not built yet: IRS 990-PF officer lists (blocked here), California DCA and Florida DBPR license files (use the CSV source with an uploaded file).

## Deliverability notes

- Send from secondary domains per desk (e.g. `getblockequity.com`) with SPF, DKIM and DMARC set, not from your main domain.
- 30–50 emails per inbox per day; warm new inboxes up for 2–4 weeks; plain text, no tracking pixels (the engine adds none).
- Every email carries a one-click `List-Unsubscribe` header and a footer link, which Gmail and Yahoo require for bulk senders.

## Layout

```
src/cli.js        supervisor and commands        src/desk.js       one desk engine (sources, enrich, send, replies)
src/sources/      connectors (sec, socrata, public)  src/pipeline.js  ingest, enrich, choose contact, enroll
src/qualify.js    scoring and disqualifiers      src/crawl.js      website discovery, deep crawl, extraction, email patterns
src/verify.js     email verification             src/mailer.js     SMTP sending, scheduling, templates, unsubscribe
src/replies.js    IMAP polling and classification  src/hubspot.js  warm leads to HubSpot
src/api.js        control API (UI + Claude)      src/claude.js     Claude panel (Agent SDK)
src/server.js     web server                     public/           the UI
```
