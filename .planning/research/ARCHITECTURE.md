# Architecture Research

**Domain:** 24/7 public-data prospecting + multi-domain cold email engine for a FINRA broker-dealer, with a built-in Claude operator panel (configure + change code)
**Researched:** 2026-11-28
**Confidence:** MEDIUM-HIGH overall. Agent SDK capabilities were checked against the current official docs (HIGH). Queue, outbox, state-machine and release patterns are standard (HIGH). Points about compliance mechanics (17a-4 media, 506(b) handling, slot-fill vs. approval) are MEDIUM/LOW and flagged for the compliance research.

> **Stack assumption.** This document is written against the stack STACK.md is expected to recommend: **Python 3.12+ for the whole engine** (it reuses `tools/form_d_prospects.py`, and Python has the best tools for scraping, normalization and entity resolution), **PostgreSQL 16+** as the only stateful store besides object storage, a **Postgres-backed job queue** (Procrastinate or an equivalent `SKIP LOCKED` table), **FastAPI** for the ops API, a server-rendered UI (Jinja + HTMX), and the **Python Claude Agent SDK** (`claude-agent-sdk`) for the operator panel. `server/lib/mail.mjs` is a design reference for MIME and SMTP (header-injection defenses, STARTTLS rules, secret scrubbing). Port it; do not run it. The component boundaries below still hold if STACK.md picks TypeScript.

---

## Standard Architecture

### The one-sentence version

This is a **modular monolith**: one codebase in `prospector/`, one Postgres, several **systemd processes started from the same release** (api, edge, workers, sender, mail-poller, operator). A **small privileged deployer that sits outside the codebase** is the root of trust for code changes. The compliance floor (suppression, archiving, approval check, CAN-SPAM headers) lives in one **protected `guard` package** that every send must pass through. It is backed by **database constraints** and **detective reconciliation**, so it does not rely on code review or prompts alone.

### System Overview

```
                         PUBLIC INTERNET                                   │  PRIVATE (Tailscale/WireGuard or IP-allowlisted + auth)
┌──────────────────────────────────────────────┐                          │ ┌──────────────────────────────────────────────────────┐
│ Gov/registry sources   Prospect websites     │                          │ │  Operator browser                                    │
│ (EDGAR, UCC, SOS, SBA, (contact/about/team)  │                          │ │  Control UI  +  Claude panel (chat, SSE stream)      │
│  courts, USAspending…)                       │                          │ └───────────────┬──────────────────────┬───────────────┘
└──────┬───────────────────────┬───────────────┘                          │                 │ HTTPS (session)      │ chat
       │ fetch (rate-limited)  │ crawl (robots, per-host budget)          │                 ▼                      ▼
┌──────┴───────────────────────┴──────────────────────────────────────┐   │ ┌──────────────────────────┐  ┌──────────────────────────┐
│ WORKERS (prospector-worker@N)          generic job queue (Postgres) │   │ │ API  (prospector-api)    │  │ OPERATOR (prospector-    │
│  sources/*  → raw_records (immutable, provenance)                   │   │ │  ops API = the ONLY write│◄─┤  operator)               │
│  entities/  → orgs, people, roles, signals (entity resolution)      │   │ │  path for UI and agent   │  │  Agent SDK, configure    │
│  leads/     → score + route to desk                                 │   │ │  authz by principal kind │  │  mode: tools=[] + MCP    │
│  enrich/    → domain → crawl → extract → infer → verify             │   │ │  (human / agent / system)│  │  tools → ops API (agent  │
│  campaigns/ → enroll, personalize (Claude Messages API, slots)      │   │ │  audit on every write    │  │  token)                  │
│  hubspot/   → drain integration_outbox                              │   │ └────────────┬─────────────┘  └───────────┬──────────────┘
└──────────────────────────────┬──────────────────────────────────────┘   │              │                            │ code_jobs /
                               │                                          │              │                            │ deploy requests (DB rows)
┌──────────────────────────────▼──────────────────────────────────────┐   │              ▼                            ▼
│ SEND PATH (prospector-sender, single process)                       │   │ ┌──────────────────────────────────────────────────────┐
│  planner: caps × warmup × windows × health → outbound_messages      │   │ │ DEPLOYER / SUPERVISOR (prospector-deployer)          │
│  guard.send_gate  ── PROTECTED ──────────────────────────────────┐  │   │ │  separate unix user, code in /opt/prospector-deployer│
│   render → compliance.finalize (List-Unsubscribe, footer, addr)  │  │   │ │  (installed by human only; not in agent's worktree)  │
│   → archive.put (spool + Object Lock) → suppression re-check     │  │   │ │  • starts code-agent units (sandboxed, own uid)      │
│   → approval check → transport.submit → state=sent               │  │   │ │  • builds release, runs tests + pinned guard tests   │
│  ────────────────────────────────────────────────────────────────┘  │   │ │  • protected-path gate (hash-pinned manifest)        │
└──────────────┬──────────────────────────────────────────────────────┘   │ │  • migrate → symlink switch → restart → health watch │
               │ SMTP submit / Gmail API / Graph (per inbox adapter)      │ │  • auto-rollback; pushes main to GitHub              │
               ▼                                                          │ └──────────────────────────────────────────────────────┘
┌──────────────────────────────┐      ┌───────────────────────────────┐   │ ┌──────────────────────────────────────────────────────┐
│ Mailbox providers (3 desk    │◄────►│ MAIL POLLER (prospector-      │   │ │ CODE AGENT (prospector-codeagent@<job>, transient)   │
│ domains × N inboxes)         │ IMAP │ mailpoller)                   │   │ │  Agent SDK + Claude Code, cwd = git worktree,        │
└──────────────────────────────┘      │  INBOX + Sent + Spam folders  │   │ │  GSD commands + .planning/, bubblewrap sandbox,      │
                                      │  → archive raw MIME           │   │ │  no prod secrets/DB, network allowlist               │
┌──────────────────────────────┐      │  → thread match → classify    │   │ └──────────────────────────────────────────────────────┘
│ EDGE (prospector-edge)       │      │  → suppress / stop / warm lead│   │
│ PROTECTED, public, tiny      │      └───────────────────────────────┘   │
│  RFC 8058 one-click POST     │                                          │
│  + GET confirm page          │──► suppressions (or local spool if DB down)
└──────────────────────────────┘
               ┌───────────────────────────────────────────────────────────────────────────────┐
               │ STORES:  PostgreSQL (all state, audit, queue)   Object storage (archive bucket │
               │ w/ Object Lock compliance mode; backups bucket; raw blob bucket)   Local disk │
               │ (archive spool, release dirs, worktrees)                                       │
               └───────────────────────────────────────────────────────────────────────────────┘
```

Arrows show the direction data moves. The agent never talks to the database, mailboxes or providers directly. In configure mode it reaches everything through the ops API. In code mode it only produces commits, which the deployer evaluates.

### Component Responsibilities

| Component | Owns | Talks to | Implementation |
|---|---|---|---|
| **Source connectors** (`sources/`) | Fetching from one registry or state, cursoring, politeness, normalizing to `RawRecord` with provenance | Source hosts (out), `raw_records`, `source_runs` (write), host budgets | One class per source implementing `Connector` (below). Run as jobs on a cron. Port `form_d_prospects.py` first. |
| **Entity resolution** (`entities/`) | Turning raw records into orgs, people, roles and identifiers, plus `signals` | `raw_records` (read), entity tables (write), ER review queue | Deterministic identifier keys first (CIK, SOS file no., UEI, domain). Fuzzy matching (rapidfuzz/splink) only into a review band. Merges are reversible. |
| **Lead scoring/routing** (`leads/`) | `leads` per (desk, org, person), score breakdown, status | signals/entities (read), `leads` (write), `scoring_rules` (config) | Declarative, versioned rules (JSON) the agent can edit through the API. Re-score on new signals. |
| **Enrichment** (`enrich/`) | Domain discovery, deep crawl, contact extraction, email inference and verification, all with evidence | Prospect sites (out), DNS, `crawl_pages`, `contact_points`, `domains`, `host_budgets`, `robots_cache` | Pipeline of idempotent jobs. Async HTTP with per-host budget rows. Headless browser only as an on-demand fallback (one worker, low concurrency). |
| **Campaign engine** (`campaigns/`) | Sequences, enrollments (state machine), personalization (slot fill) | leads/contacts (read), templates (read), `personalizations`, `enrollments` | Plain Claude Messages API with structured output for slots. Not the Agent SDK. |
| **Send planner + sender** (`campaigns/planner`, `guard/send_gate`) | Turning due enrollment steps into scheduled `outbound_messages` within caps, warmup, windows and health; doing the actual send | inboxes/counters (read), `outbound_messages` (write), archive, transports | A single process. The planner tick runs every 60 s and the send loop picks due rows with a lease. |
| **Guard** (`guard/`, PROTECTED) | Suppression check, approval check, compliance finalization (headers, footer, physical address), archive-before-send, hard limits, unsubscribe tokens, slot validator | DB, archive sink, transports | The only code allowed to hand bytes to a transport. Hash-pinned by the deployer. |
| **Mailbox layer** (`mail/`) | Transport adapters (SMTP submit, Gmail API, Graph), MIME builder, IMAP poller, DSN parser, thread matcher, reply classifier | Providers, `inbound_messages`, `mailbox_cursors`, suppressions, enrollments, `warm_leads` | Adapters behind one interface. The poller covers INBOX, Sent and Spam per inbox. Classification is rules-first, with Claude as a tie-breaker. |
| **Archive** (`guard/archive`) | Immutable capture of every outbound and inbound raw MIME, plus daily audit-chain anchors | Local spool, object storage (Object Lock), `archive_objects` | `ArchiveSink` interface: `ObjectLockSink` (S3-compatible) and an optional `JournalSink` (vendor). See PITFALLS/STACK for the vendor-or-self-host decision. |
| **HubSpot sync** (`integrations/hubspot`) | Pushing warm leads (company, contact, thread note, associations) | `integration_outbox` (read/update), `external_refs`, HubSpot API | Transactional outbox. Free/Starter burst limit is 100 requests per 10 s (official). |
| **Ops API** (`api/`) | Every read and write the UI or agent can do. Authorization by principal kind. Audit on every mutation. | DB, job queue | FastAPI. The OpenAPI spec is the tool catalog: operations tagged `x-agent: true` become agent tools. |
| **Control UI** (`ui/`) | Operator screens: desks, inboxes, campaigns, templates and approval, leads, warm leads, health | Ops API | Server-rendered. The approval button requires re-authentication. |
| **Edge** (`edge/`, PROTECTED) | Public unsubscribe endpoints on each desk domain (RFC 8058 POST + human GET page) | `suppressions` (write), local spool fallback | A separate tiny process with minimal dependencies, so a crash anywhere else never breaks opt-out. |
| **Operator service** (`operator/`) | Claude panel conversations, configure-mode agent, creating code jobs, relaying code-agent progress and questions | Ops API (agent token), `agent_conversations`, `code_jobs` | Agent SDK `ClaudeSDKClient`, `tools=[]`, in-process MCP tools, `permission_mode="dontAsk"`. |
| **Code agent** (transient unit) | Making a code change in a git worktree with the GSD workflow; committing | Worktree filesystem, Anthropic API, package index (allowlisted) | Agent SDK with built-in tools, `setting_sources=["project"]`, bubblewrap sandbox, separate unix user, cgroup limits. |
| **Deployer** (outside the repo checkout) | Build, test gate, protected-path gate, migrate, switch, health watch, rollback, GitHub push | Repo, release dirs, systemd, DB (migrator role), `releases` | A small Python daemon plus a sudoers rule limited to `systemctl restart/start prospector-*`. Installed and updated by the human only. |
| **Scheduler / queue** | Cron-style enqueuing, retries, locks | Postgres | Procrastinate periodic tasks + `queueing_lock` to stop cron jobs piling up (MEDIUM: verify in docs during the phase). |
| **Observability** | Heartbeats, metrics, alerts, logs | All | journald JSON logs, a `heartbeats` table, dashboard SQL views, an external dead-man ping (e.g. healthchecks.io). Alerts go out on a separate transactional channel, never a cold domain. |

---

## Recommended Project Structure

```
prospector/                         # repo top-level dir; the portal (server/, index.html…) is untouched
├── pyproject.toml
├── PROTECTED_PATHS                 # glob manifest (itself protected); deployer uses ITS OWN pinned copy
├── src/prospector/
│   ├── core/                       # db pool, settings, ids, clock, logging, audit client, principals
│   ├── guard/                      # PROTECTED — compliance floor
│   │   ├── send_gate.py            #   the only caller of transports
│   │   ├── suppression.py          #   is_suppressed(email, domain, org, person)
│   │   ├── compliance.py           #   finalize(): List-Unsubscribe(+Post), footer, physical address, header lint
│   │   ├── archive.py              #   ArchiveSink, spool, Object Lock put/verify
│   │   ├── approvals.py            #   approved(template_version, content_sha)
│   │   ├── limits.py               #   hard ceilings config cannot exceed (per-inbox/day, ramp max, min gap)
│   │   ├── slots.py                #   personalization slot validator (length, banned claims, no URLs…)
│   │   ├── tokens.py               #   HMAC unsubscribe tokens
│   │   └── reconcile.py            #   Sent-folder ↔ archive ↔ outbound reconciliation
│   ├── sources/
│   │   ├── base.py                 #   Connector interface, RawRecord, cursor, politeness helpers
│   │   └── connectors/             #   sec_form_d.py, sec_insider.py, ucc_<state>.py, sos_<state>.py, sba_foia.py, usaspending.py, courtlistener.py…
│   ├── entities/                   # normalize (names, addresses), resolve, signals
│   ├── leads/                      # scoring rules engine, routing
│   ├── enrich/                     # domain_discovery, crawler, extract, email_infer, verify
│   ├── campaigns/                  # sequences, enrollments, planner, personalize
│   ├── mail/                       # mime.py, transports/{smtp,gmail,graph}.py, poller.py, dsn.py, threading.py, classify.py
│   ├── integrations/hubspot/       # client, mapper, outbox drainer
│   ├── api/                        # FastAPI app, routes/, authz.py (PROTECTED: human_only, agent scopes)
│   ├── ui/                         # templates/, static/
│   ├── edge/                       # PROTECTED — public unsubscribe app
│   ├── operator/                   # configure-mode agent, MCP tool generation from OpenAPI, code-job client
│   └── workers/                    # entrypoints: worker, sender, mailpoller, operator, edge
├── migrations/                     # numbered SQL; guard_*.sql are PROTECTED (constraints, triggers, roles)
├── tests/
│   ├── guard/                      # PROTECTED invariant + architecture tests
│   └── …                           # unit/integration per package (fixtures: recorded source responses)
├── deploy/                         # PROTECTED: systemd units, Caddyfile, sandbox settings, sudoers snippet
└── deployer/                       # PROTECTED: deployer source; human installs it to /opt/prospector-deployer
```

VPS filesystem layout (outside the repo):

```
/srv/prospector/repo.git            # bare repo; origin for worktrees; deployer pushes main → GitHub
/srv/prospector/work/<job-id>/      # code-agent worktrees (owned by prospector-agent)
/opt/prospector/releases/<sha>/     # built releases (venv + code), owned by deployer, read-only to services
/opt/prospector/current -> releases/<sha>   # atomic symlink; systemd units ExecStart from here
/opt/prospector/previous -> releases/<sha>
/opt/prospector-deployer/           # deployer code + protected.lock (pinned hashes), root/deployer-owned
/var/lib/prospector/spool/          # archive spool, edge unsubscribe spool
/etc/prospector/credentials/        # systemd LoadCredential= files; per-unit readable only
```

### Structure Rationale

- **`guard/` as one package** gives the compliance floor a single small surface that can be hash-pinned, reviewed by the principal, and covered by architecture tests ("nothing outside `guard` imports `mail.transports`, `smtplib` or `imaplib.IMAP4.append`").
- **`edge/` separate from `api/`**: the opt-out endpoint is public, needs maximum uptime and minimal attack surface, and has to work even when the main app is broken. CAN-SPAM requires a working opt-out, and Gmail/Yahoo bulk-sender rules require one-click unsubscribe.
- **`sources/connectors/` one file per source**: the roadmap widens sources one at a time. Each connector is an independent plan/test unit, which also suits code-mode changes ("add the Ohio UCC connector").
- **`deployer/` lives in the repo but runs from a human-installed copy**, so changes to it are reviewable but the running gate can't be changed by an agent commit.
- **The whole repo is cloned on the VPS** (it is small). `.claude/` (GSD agents, hooks, settings) and `.planning/` sit at the repo root and are needed by code mode. The deployer rejects diffs outside `prospector/` and `.planning/`. `.claude/**` and the portal are off-limits to code mode unless the human approves.

---

## Data Model Sketch

Postgres. Every row that came from outside keeps a pointer to its evidence (`raw_record_id` or `crawl_page_id`). Tables are grouped by owning component. Columns are indicative, not final.

### Provenance and sources
| Table | Key columns | Notes |
|---|---|---|
| `sources` | id, kind, name, partition (e.g. state), config jsonb, schedule, enabled, rate_policy jsonb, terms_note | Agent can edit schedule/enabled through the API |
| `source_runs` | id, source_id, started_at, finished_at, status, cursor_before, cursor_after, stats jsonb (fetched, parsed, parse_fail, new), error | Parse-rate drop means the source is flagged degraded |
| `raw_records` | id, source_id, run_id, external_id, source_url, fetched_at, content_sha256, payload jsonb, blob_key, **UNIQUE(source_id, external_id, content_sha256)** | Immutable; amendments become new rows |
| `host_budgets` | host, next_allowed_at, min_interval_ms, concurrency, backoff_until | Shared politeness across worker processes |
| `robots_cache` | host, fetched_at, status, body, crawl_delay | |

### Entities and signals
| Table | Key columns | Notes |
|---|---|---|
| `organizations` | id, canonical_name, name_norm, entity_type, state_of_formation, formed_on, status, primary_domain, hq_address jsonb, naics, attrs jsonb | |
| `org_identifiers` | org_id, scheme (`cik`, `sos:TX`, `uei`, `ein`, `domain`, `ucc_debtor:<state>`), value, **UNIQUE(scheme, value)** | Deterministic resolution keys |
| `people` | id, full_name, name_norm, first, last, suffix, attrs jsonb | |
| `person_identifiers` | person_id, scheme (`sec_reporting_owner_cik`, `crd`…), value | |
| `roles` | person_id, org_id, role_type (officer, director, owner, related_person, registered_agent, reporting_owner), title, raw_record_id, valid_from, valid_to | Registered agents are never prospects |
| `entity_links` | raw_record_id, entity_kind, entity_id, method (id, rule, fuzzy, human), score, created_at, superseded_by | Reversible merges |
| `er_review` | candidate_a, candidate_b, score, features jsonb, decision, decided_by | Gray band only |
| `signals` | id, org_id, person_id, signal_type, occurred_at, strength, details jsonb, raw_record_id, **UNIQUE(raw_record_id, signal_type)** | e.g. `ucc_mca_filing`, `mca_stack(n)`, `form_d_new_offering`, `insider_sale`, `sba_loan`, `lawsuit`, `bankruptcy`, `gov_award` |
| `ref_mca_funders` | id, name, aliases text[], secured_party_patterns text[], notes | Curated; the UCC signal depends on it |

### Leads and contacts
| Table | Key columns | Notes |
|---|---|---|
| `scoring_rules` | id, desk, version, definition jsonb, active, created_by | Versioned config |
| `leads` | id, desk, org_id, person_id, score, score_breakdown jsonb, rule_version, status, reason, **UNIQUE(desk, org_id, person_id)** | |
| `domains` | domain, org_id, discovered_by, confidence, mx jsonb, catch_all, checked_at | |
| `crawl_pages` | id, url, domain, page_kind (home, contact, about, team…), fetched_at, http_status, content_sha256, blob_key | |
| `contact_points` | id, org_id, person_id, kind (email, phone), value_norm, origin (crawl, registry, inferred), evidence_ref, verification (unverified, mx_ok, smtp_ok, catch_all, risky, invalid), verified_at, **UNIQUE(kind, value_norm)** | Only verified or allowed-risk emails can be enrolled |
| `email_patterns` | domain, pattern, confidence, evidence_count | |

### Outreach
| Table | Key columns | Notes |
|---|---|---|
| `desks` | id, name, enabled, physical_address, footer, legal_disclosures jsonb | |
| `offerings` | id, desk_id, name, exemption (506b, 506c, none), status | HNW campaigns bind to one. 506(b) rules are a compliance question (flag). |
| `sending_domains` | domain, desk_id, dns_status jsonb (SPF/DKIM/DMARC/MX checked_at), health_state | |
| `inboxes` | id, desk_id, address, display_name, transport_kind, credential_ref, warmup_started_on, ramp_profile, daily_cap, send_window jsonb, enabled, paused_reason, paused_by | `credential_ref` points to a systemd credential. The agent never sees secrets. |
| `templates` / `template_versions` | version: id, template_id, n, subject, body, slots jsonb (name, max_len, policy, approved fallback), content_sha256, status (draft, submitted, approved, retired), created_by_actor | A version is immutable once submitted |
| `template_approvals` | template_version_id, approved_by_user, approved_at, content_sha256, reauth_method, note | Insert only via a human-only route; append-only trigger |
| `campaigns` | id, desk_id, offering_id, name, enabled, audience_rule jsonb, sequence_id, daily_limit, state_rules jsonb | `state_rules` covers state commercial-financing disclosure variants |
| `sequence_steps` | sequence_id, step_no, template_id, pinned_version_id, delay_days, send_as_reply bool | |
| `enrollments` | id, campaign_id, lead_id, contact_point_id, inbox_id (sticky), state, current_step, next_step_at, thread_root_msgid, stop_reason, **UNIQUE(campaign_id, contact_point_id)** | Plus a global "one active enrollment per contact" partial unique index |
| `personalizations` | id, enrollment_id, step_no, template_version_id, slot_values jsonb, evidence_refs jsonb, model, prompt_sha, validator_result, created_at | Books and records: what was said and why |
| `outbound_messages` | id, enrollment_id, step_no, inbox_id, to_addr, message_id_hdr UNIQUE, in_reply_to, references, template_version_id, personalization_id, mime_sha256, archive_object_id, suppression_checked_at, state, scheduled_at, lease_until, attempt, sent_at, provider_response, **UNIQUE(enrollment_id, step_no)** | CHECK: state in (sending, sent) ⇒ archive and suppression check present |
| `suppressions` | id, kind (email, domain, org, person), value_norm, reason (unsubscribe, hard_bounce, complaint, dnc, legal), source_ref, created_at, created_by, **UNIQUE(kind, value_norm)** | No DELETE for app roles. Lifting one is a separate human-only `suppression_lifts` row. |

### Inbound and integrations
| Table | Key columns | Notes |
|---|---|---|
| `mailbox_cursors` | inbox_id, folder, uidvalidity, last_uid, last_poll_at | |
| `inbound_messages` | id, inbox_id, folder, uidvalidity, uid, message_id_hdr, in_reply_to, references, from_addr, subject, received_at, raw_sha256, archive_object_id, classification, classifier (rules/llm/human), confidence, matched_outbound_id, matched_enrollment_id, **UNIQUE(inbox_id, folder, uidvalidity, uid)** | |
| `warm_leads` | id, inbound_message_id, enrollment_id, lead_id, status, created_at | |
| `integration_outbox` | id, target, kind, aggregate_type, aggregate_id, payload jsonb, idempotency_key UNIQUE, status, attempts, next_attempt_at, last_error, done_at | Written in the same transaction as `warm_leads` |
| `external_refs` | system, entity_kind, entity_id, external_id, UNIQUE(system, entity_kind, entity_id) | HubSpot company, contact and note ids |
| `archive_objects` | id, sha256 UNIQUE, direction (out, in, anchor), store_key, size, spool_path, upload_state, stored_at, retain_until, verified_at | |

### Control, agent, deploy
| Table | Key columns | Notes |
|---|---|---|
| `principals` | id, kind (human, agent, system), name, credential hash, scopes | One human (the principal), one agent principal, system principals per unit |
| `config_versions` | id, scope, key, value jsonb, version, actor, reason, created_at | Every config write is versioned; "undo" means re-applying the prior version |
| `audit_events` | id bigserial, at, actor_kind, actor_id, conversation_id, tool_use_id, request_id, action, target_kind, target_id, before jsonb, after jsonb, prev_hash, hash | Append-only trigger, hash-chained, daily head anchored into the archive bucket |
| `agent_conversations` / `agent_messages` | conv: id, mode, sdk_session_id, title, status. msg: conversation_id, seq, role, content jsonb | DB copy of transcripts for audit and resume. SDK jsonl files are secondary. |
| `code_jobs` | id, conversation_id, request, branch, worktree, base_sha, head_sha, status, gsd_artifacts jsonb, test_report_key, diff_stat, cost_usd | |
| `releases` | sha, built_at, status (candidate, live, previous, bad), deployed_at, rolled_back_at, health_report jsonb, code_job_id, reason | |
| `protected_change_approvals` | code_job_id, head_sha, protected_diff_sha256, approved_by_user, approved_at | Human-only route with re-auth |
| `heartbeats` | component, instance, at, info jsonb | Sender, poller, workers, edge, operator |
| `supervision_samples` | outbound_id or inbound_id, selected_at, reviewed_by, reviewed_at, note | FINRA 3110 review evidence (flag: compliance research decides the sampling policy) |

---

## Architectural Patterns

### Pattern 1: Connector interface, with raw records first and provenance always kept

**What:** Each source implements one interface. Connectors only fetch and normalize into `RawRecord`s. They never write entities. Entity resolution is a separate downstream job keyed on `raw_record_id`, so it can be re-run after ER logic changes.
**When:** Every source, including later paid ones.
**Trade-offs:** More storage, since raw payloads are kept. In exchange you get the provenance the project requires, re-processing without re-fetching (gov portals are slow and rate-limited), and debuggability.

```python
class Connector(Protocol):
    key: str                        # "sec_form_d", "ucc_tx", ...
    rate_policy: RatePolicy         # per-host min interval, max concurrency, UA string
    def partitions(self) -> list[str]: ...                      # e.g. states, or ["all"]
    def fetch(self, partition: str, cursor: Cursor | None, http: PoliteHttp
              ) -> Iterator[RawRecord | CursorCheckpoint]: ...  # yields records + resumable checkpoints
    def signals(self, rec: RawRecord) -> list[SignalDraft]: ... # pure function, no I/O
    def observations(self, rec: RawRecord) -> list[Observation]: ...  # org/person/role/address/identifier drafts

@dataclass(frozen=True)
class RawRecord:
    source: str; external_id: str; source_url: str
    fetched_at: datetime; payload: dict; blob: bytes | None = None   # PDFs/HTML → object storage
```

`PoliteHttp` enforces `host_budgets` (an atomic `UPDATE host_budgets SET next_allowed_at = greatest(now(), next_allowed_at) + interval WHERE host=$1 RETURNING …`), robots.txt, `Retry-After`, and the identifying User-Agent. The Form D script's `get()` (0.13 s spacing, retries) maps directly onto it.

### Pattern 2: A send pipeline as a persisted state machine, at-most-once

**What:** `outbound_messages` moves through `planned → rendered → archived → sending → sent | failed | unknown | cancelled`. Each transition is a short transaction with `FOR UPDATE SKIP LOCKED` and a lease. The SMTP/API submit happens outside any transaction, after `sending` is committed.
**Why at-most-once:** in cold email a duplicate send is worse than a missed one, both for spam complaints and for the brand. If the process crashes after `sending` and before `sent`, the row goes to `unknown`. The reconciler then searches that inbox's Sent folder by `Message-ID` (we generate it, so it is known before the send). Found means `sent`. Not found after N minutes means `failed_ambiguous`, which goes to an operator queue and is never auto-resent.
**Idempotency keys:** `UNIQUE(enrollment_id, step_no)` stops double-planning. `message_id_hdr` is unique and generated before rendering.

```python
# guard/send_gate.py  (PROTECTED)
def send_one(db, outbound_id: int, transports: TransportRegistry) -> None:
    with db.tx():
        m = db.claim_outbound(outbound_id, from_state="archived", to_state="sending", lease_s=120)
        if m is None:
            return                                            # another sender or already handled
        if suppression.is_suppressed(db, m.to_addr, m.org_id, m.person_id):
            db.cancel(m, "suppressed"); return
        if not approvals.approved(db, m.template_version_id, m.template_sha):
            db.cancel(m, "template_not_approved"); return
        archive.require_present(db, m.archive_object_id, m.mime_sha256)   # spool fsynced at minimum
        compliance.assert_finalized(m.mime_bytes)             # List-Unsubscribe(+Post), footer, address
        limits.assert_within(db, m.inbox_id)                  # hard ceilings, ignoring config
        db.stamp_suppression_check(m)                         # satisfies the DB CHECK constraint
    resp = transports.for_inbox(m.inbox_id).submit(m.envelope_from, m.to_addr, m.mime_bytes)
    db.mark_sent(m, resp)                                     # 4xx → retry later; 5xx rcpt → bounce path
```

### Pattern 3: A send planner, not a cron per message

**What:** A 60-second tick computes, per inbox: `capacity_today = min(limits.ceiling, ramp(warmup_day), inbox.daily_cap, desk/campaign limits, health_throttle) − sent_today`. It spreads that capacity across the remaining send window, in the recipient's local time, with jitter. It then pulls due enrollment steps for that desk and inserts `planned` rows with `scheduled_at`. Inbox assignment is sticky per enrollment, so follow-ups thread from the same mailbox.
**Health throttle (circuit breakers):** trailing hard-bounce rate, complaint signals, deferral rate and auth failures per inbox and per domain. Crossing a threshold sets `paused_reason='breaker:<metric>'`. The thresholds are in `guard/limits.py` (protected). **Recommendation:** breakers trip automatically, and only the human principal can clear a breaker pause. The agent can pause anything, but it can't override a breaker. This is an operator decision; see Gaps.
**Volume reality:** 1,500 sends a day is about one per minute. Throughput is never the problem. Pacing and reputation are.

### Pattern 4: A transactional outbox for HubSpot (and anything else external)

**What:** The same transaction that creates `warm_leads` inserts `integration_outbox(kind='push_warm_lead', idempotency_key='warm_lead:<id>')`. A worker drains it: upsert the company (by domain), upsert the contact (by email), create a note or email engagement with the thread excerpt, add associations, and store the ids in `external_refs`. Retries use exponential backoff with jitter and honor 429s (Free/Starter burst is 100 per 10 s per app, official). After 8 attempts the item goes to dead-letter and shows as a red tile in the UI.
**Why:** HubSpot outages must never lose a warm lead or block reply processing. The upserts by natural key (email, domain) make retries idempotent.

### Pattern 5: Ops API as the single control plane; the agent is just another principal

**What:** The UI and the Claude panel call the same HTTP API. Authorization depends on the principal kind, not on the client:

| Capability | human | agent | system |
|---|---|---|---|
| Read anything (stats, leads, replies, logs) | ✓ | ✓ (third-party text marked untrusted) | ✓ |
| Config writes (campaigns, sequences, caps ≤ ceilings, windows, sources, schedules, scoring, HubSpot mapping) | ✓ | ✓ (versioned, undoable) | — |
| Create/edit template drafts, submit for approval | ✓ | ✓ | — |
| **Approve a template version** | ✓ (re-auth) | **no route** | — |
| Add suppression | ✓ | ✓ | ✓ |
| **Remove/lift suppression** | ✓ (re-auth) | **no route** | — |
| Change hard ceilings, archive settings, credentials | deploy-time / human | **no route** | — |
| Clear a circuit-breaker pause | ✓ | ✗ (recommendation) | — |
| Start a code job, roll back a release | ✓ | ✓ | — |
| **Approve a protected-path change** | ✓ (re-auth) | **no route** | — |

`api/authz.py` (protected) holds `@human_only(reauth=True)`. An agent token hitting such a route gets 403, which is audited. The guardrail lives in the server, so prompt injection or a creative tool call can't get past it.

### Pattern 6: Configure mode in the Agent SDK (verified against current docs)

```python
from claude_agent_sdk import ClaudeSDKClient, ClaudeAgentOptions, HookMatcher

ops_tools = build_mcp_tools_from_openapi(api_spec, tag="x-agent", token=AGENT_TOKEN,
                                         headers=lambda ctx: {"X-Conversation": ctx.conv_id,
                                                              "X-Tool-Use": ctx.tool_use_id})
options = ClaudeAgentOptions(
    tools=[],                                   # remove ALL built-ins: no Bash/Read/Write in configure mode
    mcp_servers={"prospector": ops_tools},      # in-process SDK MCP server
    allowed_tools=["mcp__prospector__*"],
    permission_mode="dontAsk",                  # anything not pre-approved is denied, never prompted
    hooks={"PreToolUse":  [HookMatcher(hooks=[audit_pre],  on_failure="block")],
           "PostToolUse": [HookMatcher(hooks=[audit_post])]},
    resume=conversation.sdk_session_id,         # conversations persist and resume
    max_turns=40, max_budget_usd=2.0,           # option names: verify exact spelling in the SDK reference
    system_prompt=OPERATOR_PROMPT,              # describes the desks/engine; NOT relied on for safety
)
```

Facts checked in the docs: `tools: []` removes every built-in tool. `dontAsk` turns every prompt into a denial. A `PreToolUse` hook that crashes **lets the call through unless `on_failure="block"`** is set (Python SDK ≥ 0.2.177). Sessions are stored as `~/.claude/projects/<encoded-cwd>/*.jsonl` and resumed with `resume=<session_id>`. The SDK requires **API-key auth** (third-party products may not use claude.ai login). Store your own transcript copy in `agent_messages`, because the audit requirement can't depend on local jsonl files.

Prompt-injection posture: replies and crawled pages that reach the agent through tools come wrapped as `{"untrusted_third_party_content": …}`. That reduces the risk but is not the defense. The defense is that no agent-reachable route can do anything a human must decide.

### Pattern 7: Code mode in an isolated worktree, where the deployer decides and the agent proposes

```
operator chat ──► ops API: POST /code-jobs {request}        (agent or human principal; audited)
                      │ row in code_jobs(status=queued)
deployer ─────────────┘ sees it ──► git worktree add /srv/prospector/work/<id> -b agent/<id> origin/main
        └► systemd-run --uid=prospector-agent -p MemoryMax=2G -p CPUQuota=150% -p Nice=10 \
              prospector-codeagent <id>
code agent:  Agent SDK, cwd=worktree, setting_sources=["project"] (loads repo .claude/ GSD commands+hooks),
             permission_mode="acceptEdits", sandbox: bubblewrap, write = worktree only,
             network allowlist = api.anthropic.com, pypi/files.pythonhosted.org, github.com (read)
             prompt: "Follow GSD: /gsd:quick for small fixes, else plan-phase → execute-phase; commit."
             streams messages → code_jobs/agent_messages → SSE to the panel; AskUserQuestion → canUseTool → panel
deployer:    on status=committed → gate (below) → build release → test → migrate → switch → watch → keep or roll back
```

The agent has **no production secrets, no production DB access and no systemctl**. Its tests run against a scratch Postgres database that the deployer creates from migrations and fixtures. The deployer runs the test suite itself, in the release directory, as its own user. A test result the agent reports is never trusted.

### Pattern 8: Protected paths, so code mode cannot weaken the guardrails

There are four layers. No single layer is assumed sufficient.

1. **Gate on the diff (preventive).** The deployer keeps `protected.lock` outside the repo, written only when the human approves a release. It holds the globs from `PROTECTED_PATHS` and a sha256 for every file they match. For each candidate:
   - `git diff --name-only live..candidate` must stay within `prospector/**` and `.planning/**`. Otherwise reject.
   - If any changed path matches a protected glob, **or** any pinned file's hash differs, **or** a new file appears under a protected glob, the status becomes `awaiting_protected_approval`. The UI shows the protected diff and the human approves with re-auth, which writes `protected_change_approvals` (bound to `head_sha` and the protected-diff hash). The lock is then updated. Without that approval, the candidate can't deploy.
   - The gate uses **the deployer's copy** of the manifest and lock, never the candidate's.
2. **Architecture tests (preventive, protected).** `tests/guard/` runs in every gate. It checks that no module outside `prospector/guard` imports `prospector.mail.transports`, `smtplib`, or socket code aimed at ports 25/465/587; that every transport adapter's `submit()` requires a `SendPermit` minted only in `guard.send_gate`; that `compliance.finalize` output always carries `List-Unsubscribe`, `List-Unsubscribe-Post: List-Unsubscribe=One-Click`, the physical address and the footer; and that the API route table has no agent-reachable route for approve, unsuppress, limits or credentials. The tests are protected, so the agent can't relax them.
3. **Database constraints (preventive, protected migrations).** CHECK `state IN ('sending','sent') ⇒ archive_object_id IS NOT NULL AND suppression_checked_at IS NOT NULL`. Append-only triggers on `audit_events`, `template_approvals`, `archive_objects`, and DELETE on `suppressions`. Role separation: the app role can only INSERT into those tables, and migrations run as the deployer's migrator role. These checks hold even if application code is bypassed.
4. **Reconciliation (detective, protected).** `guard/reconcile.py` runs every 10 minutes from the poller. Every message in every inbox's **Sent** folder must have an `archive_objects` row; any it lacks, including the operator's manual replies, gets archived now. A message carrying our Message-ID pattern without a matching `outbound_messages(state='sent')` raises a critical alert and **pauses all sending**. Provider-side daily send counts are compared with DB counts.

**Honest limit:** a determined change inside the same process could, in theory, slip past in-process checks. Layers 1 and 2 make such a change undeployable without a human seeing it, and layers 3 and 4 make it fail or show up. That is the strongest guarantee available on one box, and it should be described to the principal in exactly these terms.

### Pattern 9: Release switch with health-checked auto-rollback (single VPS)

```
build:    git archive <sha> → /opt/prospector/releases/<sha>/ ; uv venv + locked install ; compile UI assets
test:     full suite + tests/guard (scratch DB) ; architecture tests ; migration lint (additive only)
migrate:  pg_dump of the schema plus affected tables (or rely on PITR) → apply migrations as migrator role
          RULE: migrations must be backward-compatible with the previous release (expand/contract);
          DROP/RENAME/NOT NULL-without-default are protected and need human approval
switch:   api: start new api on :8002, /healthz ok → Caddy upstream flip (true blue-green)
          others: ln -sfn releases/<sha> current.tmp && mv -T current.tmp current ;
                  systemctl restart prospector-worker@* prospector-mailpoller prospector-operator ;
                  sender: SIGTERM → finishes in-flight submit, releases leases → restart
          edge: restarted last, only if its files changed (it is protected anyway)
watch:    5 min: all heartbeats fresh; /healthz deep (db, queue lag, spool backlog); error-rate vs baseline;
          smoke: guard dry-run refuses a fixture-suppressed address; finalize() headers present;
          archive round-trip to test/ prefix; edge test-token POST → 200; UI login 200
fail →    flip symlink/upstream back, restart, mark release 'bad', audit, notify panel + operator alert channel
ok   →    mark live; fast-forward GitHub main (deployer's deploy key); prune old releases (keep 5)
```

---

## Data Flow

### Main loop (signal → warm lead)

```
[cron]──► source job ──► PoliteHttp ──► source host
              │ RawRecord(+blob)            (rate-limited, robots for web, UA for SEC)
              ▼
        raw_records (immutable) ──► ER job ──► organizations/people/roles/org_identifiers
              │                                   │
              └──► signals (per raw record) ◄─────┘
                         │
                         ▼
                 scoring job ──► leads(desk, org[, person], score, breakdown)
                         │ score ≥ desk threshold
                         ▼
     enrich chain: domain_discovery → crawl(home/contact/about/team/sitemap) → extract
                   → officer cross-ref (roles × crawl names) → email_infer → verify(MX/catch-all)
                         │ contact_points(verified, evidence)
                         ▼
     enrollment (campaign audience rule; global one-active-enrollment-per-contact; suppression pre-check)
                         │
                         ▼
     planner tick ──► outbound_messages(planned, scheduled_at, sticky inbox)
                         │
     personalize (Claude Messages API, slots only) ──► guard.slots validate ──► fallback on fail
                         │
     render (template_version + slots) ──► compliance.finalize ──► archive.put (spool fsync → Object Lock)
                         │ state=archived
                         ▼
     guard.send_gate (suppression re-check, approval, limits) ──► transport.submit ──► provider
                         │ state=sent
                         ▼
     mail poller (INBOX/Sent/Spam) ──► archive raw ──► thread match ──► classify
           ├─ hard bounce/DSN 5.x.x ──► suppress email ──► enrollment stopped_bounce
           ├─ soft bounce ──► counter; breaker input
           ├─ OOO/auto-reply ──► enrollment paused/resume later (no warm lead)
           ├─ unsubscribe intent ──► suppress (email + org if asked) ──► stopped_unsub
           ├─ complaint/FBL ──► suppress + breaker
           └─ human ──► enrollment stopped_reply ──► warm_leads + integration_outbox (one tx)
                                                         │
                                            hubspot drainer ──► HubSpot (company, contact, note, assoc)
     edge (public) ──► one-click POST /u/<token> ──► suppressions (or spool → replay) ──► enrollments stopped
```

### Thread matching order (inbound to outbound)
1. `In-Reply-To` equals one of our `message_id_hdr` values. Exact match.
2. Any `References` entry matches one of ours. Exact match.
3. For DSNs: parse `message/delivery-status` and the embedded `message/rfc822` or `text/rfc822-headers` to recover the original `Message-ID` and `Final-Recipient`.
4. Fallback: (inbox, from_addr) has an active or recent enrollment and the normalized subject matches. This is a weaker match; record confidence.
5. Unmatched human mail to a sending inbox still becomes a warm lead with `enrollment_id = NULL`. The project rule is that every human reply is a warm lead.

Generate Message-IDs as `<o{outbound_id}.{random}@{desk-domain}>` so step 3 and the reconciler can recognize ours. Follow-ups set `In-Reply-To` and `References` to the previous step's ID when `send_as_reply` is true.

### Classification order (rules first, LLM as tie-breaker)
DSN structure → `Auto-Submitted` / `X-Autoreply` / `X-Autorespond` / `Precedence: bulk|auto_reply|list` headers → provider FBL/ARF → unsubscribe keyword rules → Claude classifier on what's left. **Asymmetric defaults:** when unsure between human and auto, choose **human**, because a missed warm lead is expensive. When there is any opt-out language, **suppress**: CAN-SPAM, and the cost of a wrong suppression is low.

### Configure-mode flow
```
operator types ──► operator service (ClaudeSDKClient, resume session) ──► Claude
   Claude tool_use mcp__prospector__update_campaign ──► PreToolUse hook (audit_pre, block-on-failure)
   ──► HTTP PUT /campaigns/:id (agent token, X-Conversation, X-Tool-Use) ──► authz ──► config_versions + audit_events
   ──► PostToolUse hook (audit_post: result, latency) ──► streamed to panel via SSE
```

### Code-mode flow
```
"Add Ohio UCC connector" ──► POST /code-jobs ──► deployer spawns code agent in worktree
   ──► GSD plan → execute → verify, commits on agent/<id> ──► status=committed
   ──► deployer gate: path scope → protected check → build → tests(+guard) → [awaiting_protected_approval?]
   ──► migrate → switch → 5-min watch ──► live (FF main → GitHub) | rolled back (+ report into conversation)
```

---

## Failure Modes and Retries

| Failure | Detection | Handling |
|---|---|---|
| Source host down / 5xx / timeout | HTTP errors in `PoliteHttp` | Exponential backoff with jitter, honor `Retry-After`; the run ends `partial` with a resumable cursor; the next cron run resumes from it |
| Source rate-limits or blocks (403/429, CAPTCHA) | Status codes, CAPTCHA markers | Set `host_budgets.backoff_until`; after repeated blocks, auto-disable the source and alert. Never rotate IPs or work around a block (terms and ethics) |
| Source format drift | `parse_fail / fetched` jumps; zero new records for N runs | Mark the source `degraded`; keep raw payloads so a fix re-parses without re-fetching; good code-mode task |
| ER false merge | Review queue; operator report | Merges are `entity_links` rows with `superseded_by`; unmerge re-points links; never auto-merge people on name alone |
| Crawl traps / huge sites | Pages-per-domain counter | Hard caps (e.g. 40 pages, depth 3, priority to contact/about/team/leadership URLs and sitemap) |
| Claude API outage or slow (personalization) | Errors or timeouts | Each slot has an **approved fallback** stored with the template version; if fallbacks aren't allowed for a template, hold the step (reschedule) rather than send |
| Slot output fails validation | `guard.slots` | Retry once with the validator feedback, then fall back, then hold |
| SMTP 4xx (deferral) | Transport response | Retry the same inbox with backoff (5, 15, 60 min); breaker input; after 24 h → `failed` |
| SMTP 5xx recipient | Transport response | Hard bounce path: suppress the email, stop the enrollment |
| SMTP auth failure / provider lock | 535/5.7.x, OAuth errors | Pause the inbox (`paused_reason=auth`), alert; never fail over to another inbox of the same desk automatically (threading and reputation) |
| Crash between submit and `sent` | Expired lease in `sending` | → `unknown` → Sent-folder lookup by Message-ID → `sent` or an operator queue; **never auto-resend** |
| Archive object store down | Upload errors, spool backlog | Sending continues while the local spool (fsynced, on a separate dir) holds the copy; the uploader retries; **backlog > 2 h or > 500 objects → the sender pauses** (guard limit) |
| Archive object missing or hash mismatch on verify | Nightly verify job | Critical alert; re-upload from the spool if present; incident record |
| IMAP down / UIDVALIDITY change | Poll errors; validity mismatch | Backoff; on a validity change, resync the folder with dedupe by `(message_id_hdr, raw_sha256)` |
| HubSpot 429/5xx | Response | Outbox retry with backoff; dead-letter after 8; UI tile; warm lead stays visible in the UI inbox regardless |
| DB down | Health checks | systemd restarts; sender/poller stop safely; **edge writes unsubscribes to a local spool** and replays them on recovery |
| Disk filling | Node metrics / heartbeat info | Raw blobs and crawl HTML go to object storage, compressed; alert at 80% |
| Bad deploy | Watch window | Automatic rollback (Pattern 9) |
| Migration failure | Migration transaction error | Abort the deploy before the switch; the live release is untouched |
| Agent runaway (cost or loop) | `max_turns`, `max_budget_usd`, wall-clock timeout on the unit | Kill the unit, mark the job failed, report into the conversation; separate Anthropic API keys/workspaces for operator vs. personalization with spend limits |
| Prompt injection via replies or crawl | — | Server-side authz (Pattern 5); untrusted-content wrapping; code mode doesn't read inbound mail by default |
| VPS loss | External dead-man ping | Restore runbook: Postgres base backup + WAL from the backups bucket; the archive is already offsite (Object Lock); releases rebuilt from GitHub |

---

## Scaling Considerations

The real scale here is about 1,500 sends a day, millions of raw records a year (nationwide UCC and SOS data is large), and tens of thousands of crawled domains. One VPS (4 vCPU / 8 GB suggested) handles that if blobs live off the database.

| Concern | Now (thin loop, 1 desk) | Target (3 desks, 300–1,500/day) | If it outgrows one VPS |
|---|---|---|---|
| Sending | 1 inbox, ~20/day | ~15–40 inboxes, planner + 1 sender | Not compute-bound. Add inboxes, not servers. |
| Raw data | Thousands of rows | Tens of millions of rows; partition `raw_records` by source and month | Move blobs and history to object storage; Postgres on a bigger disk |
| Crawl | Sequential | Async, about 20 hosts in parallel, browser fallback ≤ 2 | A separate crawl box that talks only to Postgres |
| Claude cost | Pennies | Personalization per org, cached and reused across a sequence's steps | Batch API for non-urgent personalization (verify availability) |
| Code mode vs. prod | — | cgroup limits; schedule heavy test runs off-peak | A separate build box |

**First bottleneck:** enrichment throughput (per-host politeness and JS-heavy sites), not the database. **Second:** disk, from raw payloads and crawl HTML (fix by moving blobs to object storage early). **Third:** deliverability, which caps volume through inbox count and warmup, not software.

---

## Anti-Patterns

### Anti-Pattern 1: Guardrails written as prompts or tool lists
**What people do:** tell Claude "never approve templates", or simply leave the approve tool out.
**Why it's wrong:** prompts can be injected or forgotten, and code mode can add a tool or a route.
**Do this instead:** server-side `human_only` routes, DB constraints, a protected-path deploy gate, and reconciliation (Patterns 5 and 8).

### Anti-Pattern 2: Giving the code agent production credentials or systemctl
**What people do:** run Claude Code as the service user in the live checkout so it can "test against real data".
**Why it's wrong:** one bad command and SMTP passwords, the suppression list or the archive are exposed or broken.
**Do this instead:** a separate uid, a worktree, the bubblewrap sandbox, a scratch DB, and a deployer that runs as another user.

### Anti-Pattern 3: Sending from any worker
**What people do:** the enrichment or campaign worker calls SMTP directly "for simplicity".
**Why it's wrong:** there is no single choke point for suppression and archiving, and per-inbox pacing races.
**Do this instead:** one sender process; only `guard.send_gate` can call transports.

### Anti-Pattern 4: Archiving after the send, or asynchronously without a bound
**Why it's wrong:** a crash or outage leaves sent mail with no record, which breaks books-and-records.
**Do this instead:** archive-before-send (spool fsync at minimum), uploading with a bounded backlog that pauses sending.

### Anti-Pattern 5: Polling only INBOX
**Why it's wrong:** it misses the operator's manual replies (which are correspondence and must be archived), replies filtered to Spam, and the Sent-folder evidence the reconciler needs.
**Do this instead:** poll INBOX, Sent and Spam/Junk for every inbox.

### Anti-Pattern 6: Retrying an ambiguous send
**Why it's wrong:** duplicate cold emails drive complaints.
**Do this instead:** at-most-once, resolved through the Sent folder.

### Anti-Pattern 7: Storing only the parsed result
**Why it's wrong:** provenance is lost, and a parser fix means re-crawling rate-limited government portals.
**Do this instead:** keep immutable `raw_records` and blobs, and make parsing a re-runnable job.

### Anti-Pattern 8: Name-only entity merges
**Why it's wrong:** "John Smith" and "ABC Services LLC" collide across states, so the wrong person gets emailed with someone else's lien details (a compliance and reputation problem).
**Do this instead:** identifier keys first, then name+address+state, with fuzzy matches only into review.

### Anti-Pattern 9: One shared queue, no priorities
**Why it's wrong:** a 50,000-record UCC backfill starves reply polling and sending.
**Do this instead:** separate queues (`sources`, `enrich`, `campaign`, `integrations`). Sender and poller are their own processes, outside the job queue.

### Anti-Pattern 10: Alerts or operator notifications from a cold domain
**Why it's wrong:** it mixes reputation, and alerts go to spam exactly when reputation is failing.
**Do this instead:** a separate transactional channel (personal address, push/SMS service).

### Anti-Pattern 11: Building many sources before the loop closes
**Why it's wrong:** nothing proves deliverability, classification or HubSpot mapping until mail flows, and sources are the easy part to widen later.
**Do this instead:** a thin end-to-end loop on Form D first (Build Order).

### Anti-Pattern 12: Agent-deployed destructive migrations
**Why it's wrong:** a code rollback can't undo a dropped column.
**Do this instead:** additive-only migrations as a protected lint rule; destructive changes need human approval and a pre-migration dump.

---

## Integration Points

### External Services

| Service | Integration pattern | Notes / confidence |
|---|---|---|
| SEC EDGAR (efts full-text, data.sec.gov submissions, Archives) | HTTPS JSON/XML; ≤10 req/s; descriptive `User-Agent` with contact | Existing code proves it works (HIGH). Port `get()`, `search()`, `details()`; Forms 3/4/5 for insiders next |
| State UCC portals / bulk files | Per-state connector; bulk where offered, portal search otherwise | Very uneven: CAPTCHAs, terms, fees. MCA UCCs are often filed through representatives ("…as representative"), which hides the funder. **Needs phase research** (LOW) |
| State SOS registries | Bulk downloads where free; otherwise search | Per-state terms (LOW, research per state) |
| SBA 7(a)/504 loan data | Bulk CSV from SBA FOIA datasets | Free, periodic (MEDIUM, verify current URLs) |
| USAspending / SAM.gov | REST APIs (SAM needs a free key) | MEDIUM |
| Courts | CourtListener/RECAP API (free) first; PACER charges per page (fees waived under a quarterly threshold) | MEDIUM from training; verify fee rules before a PACER connector |
| County property records | Fragmented per county; some open-data portals | Hardest source; defer (LOW) |
| Mailbox providers | Adapter: SMTP submission + IMAP, or Gmail API / Microsoft Graph | Choice is in STACK.md/PITFALLS.md. Architecture is adapter-agnostic. Port `mail.mjs` header and STARTTLS rules |
| Object storage with Object Lock (compliance mode) | S3 API; one bucket for the archive (locked), one for backups, one for blobs | Cohasset has assessed Amazon S3 Object Lock against 17a-4(f) (MEDIUM). The 2022 amendments added an audit-trail alternative to WORM. Vendor vs. self-archive is open |
| HubSpot | Private/app token, CRM v3 objects + associations, notes/engagements | Burst limit 100/10 s on Free/Starter (official). Daily cap around 250k, shared across apps (MEDIUM). Check legacy private app vs. new app model |
| Anthropic API | Messages API for personalization and classification; Agent SDK for the panel and code mode | API-key auth required for SDK products (HIGH). Use separate keys/workspaces with spend limits |
| DNS | MX/SPF/DKIM/DMARC checks; MX for verification | Local resolver (unbound) to avoid public-resolver rate limits |
| Dead-man / alerting | HTTPS ping from the heartbeat checker | Free tier services suffice |

### Internal Boundaries

| Boundary | Communication | Notes |
|---|---|---|
| connectors ↔ ER | DB rows (`raw_records`) + enqueue `resolve(raw_record_id)` | Connectors never write entities |
| ER ↔ scoring | `signals` insert → enqueue `score(org_id)` | |
| scoring ↔ enrichment | Lead status `new → enriching` → job chain | Only above-threshold leads are enriched (cost control) |
| campaigns ↔ sender | `outbound_messages` rows (planned/archived) | The sender is the sole consumer |
| sender ↔ guard | Direct function calls inside the sender process | The guard is a library, not a service |
| poller ↔ campaigns/suppression | DB transactions | Reply → stop enrollment + warm lead + outbox in one transaction |
| any ↔ HubSpot | `integration_outbox` only | No direct HubSpot calls from business logic |
| UI/agent ↔ engine | Ops HTTP API only | Same authz, same audit |
| operator ↔ deployer | DB rows (`code_jobs`, deploy requests) | No shared process, no shared uid |
| deployer ↔ systemd | Narrow sudoers commands | Deployer code is human-installed |
| edge ↔ DB | INSERT into `suppressions`, with a file-spool fallback | Minimal privileges role |

---

## Build Order (for the roadmap)

Principle: **close the loop early on the easiest real source, put the compliance floor in before the first real email, give Claude configure powers once the API and audit exist, and give it code powers only after deploys can be gated and rolled back.**

| # | Phase | Delivers | Depends on | Research flag |
|---|---|---|---|---|
| 1 | **Foundation** | `prospector/` skeleton, Postgres + migrations (with protected `guard_*` constraints, roles and append-only triggers from day one), job queue, `principals`, `audit_events` (hash chain), `config_versions`, heartbeats, systemd units, **deploy v0** (release dirs + symlink + restart + health check, run by the human via SSH), backups (base + WAL) | — | Standard; low |
| 2 | **First source → leads** | Connector interface, `PoliteHttp`/host budgets, **Form D connector ported** (+ related persons → people/roles), raw_records provenance, deterministic ER, signals, scoring v0, read-only lead browser | 1 | Low (code exists) |
| 3 | **Contact discovery v0** | Domain discovery (EDGAR `website` + name/address search), crawl of priority pages, extraction (emails, phones, names/titles), officer cross-ref with Form D related persons, pattern inference, MX/catch-all checks, evidence links; manual contact entry as a fallback | 2 | **Yes**: domain discovery with free sources; whether SMTP RCPT probing is safe from the VPS |
| 4 | **Compliance send core** | Templates/versions + **human approval with re-auth**, `guard/` (suppression, finalize, archive spool + Object Lock, approvals, limits, slot validator), **edge unsubscribe** (RFC 8058), MIME builder (port from `mail.mjs`), one transport adapter, outbound state machine, single-step then multi-step sequences, personalization slots | 1, 3; sending-stack decision; archive decision | **Yes**: archive vendor vs. Object Lock; transport choice; slot-fill vs. FINRA 2210 approval |
| 5 | **Reply loop + HubSpot** → **thin loop complete** | IMAP poller (INBOX/Sent/Spam), raw archive, thread matching, DSN parsing, classification, suppression and stop rules, warm leads, outbox → HubSpot, reconciler | 4 | Medium: HubSpot app model and associations on Free |
| — | *Milestone gate: run the full loop on a seeded test list and then real low volume on one warmed inbox (IB or HNW desk, since Form D feeds those)* | | | |
| 6 | **Control UI + Claude configure mode** | UI screens (desks, inboxes, campaigns, templates/approval, leads, warm leads, health); OpenAPI `x-agent` tools; operator service (`tools=[]`, `dontAsk`, audit hooks, resume); conversation persistence | 5 (API exists and the loop is real) | Low-medium: Agent SDK option names at the pinned version |
| 7 | **Multi-desk deliverability** | 3 domains × N inboxes, DNS checks, warmup ramps, planner with windows/jitter/rotation, circuit breakers, deliverability dashboard | 5, 6 (Claude helps configure inboxes during warmup) | **Yes**: warmup approach, provider limits |
| 8 | **Hardened deploy pipeline** | Deployer as its own uid + daemon, test gate on a scratch DB, migration lint, protected-path gate + `protected.lock`, human approval of protected diffs, smoke tests, auto-rollback, GitHub FF push | 1 (deploy v0), 4 (guard exists to protect) | Low-medium |
| 9 | **Claude code mode** | Code-job lifecycle, worktrees, sandboxed code agent with GSD + `.planning/`, streaming into the panel, AskUserQuestion relay, cost limits | 6, 8 | Medium: bubblewrap on the VPS; GSD hooks need Node 22 (`/opt/node22/bin/node` is hard-coded in `.claude/settings.json`) |
| 10 | **Source widening: alt finance** | UCC connectors (start with states that have bulk data), `ref_mca_funders`, MCA stacking signal; SBA FOIA; SOS registries | 2, 6/9 (code mode can produce connectors following the pattern) | **Yes, per state** |
| 11 | **Source widening: IB/HNW depth** | Insider Forms 3/4/5, USAspending/SAM, CourtListener (litigation/bankruptcy), licensing boards; fuzzy ER + review queue | 2 | Yes, per source |
| 12 | **HELOC/property + supervision hardening** | County property connectors (selective), supervision sampling queue, archive export for regulators, restore drills, retention jobs | All | **Yes**: county data access; 17a-4 retention and D3P/designated-officer requirements |

**Ordering rationale**
- Form D first because it already works, is an API (no scraping fight), and yields named related persons. That gets you to a reachable person fastest. UCC is the most valuable alt-finance signal and also the hardest data, so it comes after the loop is proven.
- Guard goes in phase 4, before any real send, because suppression, archive and unsubscribe are legal floors and can't be retrofitted. The constraints and triggers start in phase 1 so no data exists that predates them.
- Configure mode comes at phase 6, as soon as there is a real API and audit log. It is most useful during phase 7, when there are many inboxes, caps and windows to set up and tune. It can't break the floor, since server-side authz already exists.
- Code mode comes at phase 9, only after phase 8 makes deploys gated, protected-path-aware and automatically reversible. Its first big payoff is phases 10 and 11: dozens of similar connectors are ideal agent work.
- Deploy v0 starts in phase 1 so the human's own deploys use the same release and rollback mechanics that phase 8 hardens.
- Phases 10 and 11 can run in parallel with 7–9 once phase 5 closes.

---

## Gaps and Open Decisions

- **Circuit-breaker clearing:** should only a human be able to clear an auto-pause? Recommended yes. The operator said only template approval needs a click, so this needs explicit confirmation.
- **Protected-change approval** is a second human click, but only for changes to guard, edge, authz, deploy, migrations or the deployer. The alternative is "protected paths can only change through the human's own dev sessions". Confirm which.
- **Archive approach** (Object Lock self-archive vs. vendor journaling) and retention periods: the architecture supports both through `ArchiveSink`, and the choice is for compliance research. 17a-4 also requires a third-party undertaking or designated executive officer arrangement. LOW confidence here; research.
- **Slot-fill and FINRA 2210:** do per-message slot values change an approved communication? The architecture stores everything needed for supervision (personalizations + samples), but the policy itself is a compliance question.
- **506(b) offerings and cold email:** whether HNW campaigns can ever reference a 506(b) offering. The `offerings.exemption` + guard rule hook is in place; the policy is pending.
- **Domain discovery without paid APIs** is the weakest link in the loop. Needs its own research in phase 3.
- **Procrastinate specifics** (queueing lock release timing, periodic API) weren't verified: the docs host couldn't be reached from this session (`procrastinate.readthedocs.io` must be allowed in the network settings). Verify in phase 1, or use a hand-rolled `SKIP LOCKED` jobs table.
- **Agent SDK option spellings** for budget and turn limits (`max_budget_usd`, `max_turns`) are inferred from the documented result subtypes (`error_max_budget_usd`, `error_max_turns`). Confirm against the Python SDK reference at the pinned version.

## Sources

- Claude Agent SDK overview, API-key auth requirement: https://code.claude.com/docs/en/agent-sdk/overview (HIGH)
- Agent SDK hooks (PreToolUse deny, `on_failure="block"`, matcher rules, Bash not covered by Write/Edit matcher): https://code.claude.com/docs/en/agent-sdk/hooks (HIGH)
- Agent SDK permissions (evaluation order, `dontAsk`, `disallowed_tools`, Edit path rules don't stop scripts): https://code.claude.com/docs/en/agent-sdk/permissions (HIGH)
- Agent SDK custom tools (`tools=[]`, in-process MCP, `mcp__server__tool` naming, annotations not enforcement): https://code.claude.com/docs/en/agent-sdk/custom-tools (HIGH)
- Agent SDK sessions (resume/fork, jsonl location, SessionStore): https://code.claude.com/docs/en/agent-sdk/sessions (HIGH)
- Claude Code sandboxing (bubblewrap + socat on Linux, allowWrite/denyWrite, allowedDomains): https://code.claude.com/docs/en/sandboxing (HIGH)
- SEC 2022 amendments to Rule 17a-4 (audit-trail alternative): https://www.sec.gov/rules/final/2022/34-96034.pdf ; https://www.govinfo.gov/content/pkg/FR-2022-11-03/html/2022-22670.htm (HIGH that it exists; mechanics MEDIUM)
- AWS 17a-4(f) / Cohasset S3 assessment: https://aws.amazon.com/compliance/secrule17a-4f/ (MEDIUM)
- HubSpot API usage guidelines (Free/Starter burst 100/10 s; shared daily limit): https://developers.hubspot.com/docs/developer-tooling/platform/usage-guidelines (MEDIUM-HIGH)
- Procrastinate (queueing locks, periodic tasks, retry): https://procrastinate.readthedocs.io/ (MEDIUM, via search snippets only)
- Repo: `tools/form_d_prospects.py` (EDGAR access patterns), `server/lib/mail.mjs` (MIME/SMTP reference), `.claude/settings.json` (GSD hooks require Node at `/opt/node22/bin/node`)
- Patterns (transactional outbox, SKIP LOCKED leasing, expand/contract migrations, blue-green on a single host): long-standing industry practice (HIGH)

---
*Architecture research for: public-data prospecting + compliant multi-domain cold email engine with an embedded Claude operator*
*Researched: 2026-11-28*
