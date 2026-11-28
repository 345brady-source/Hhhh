# Roadmap: Deal Flow Prospecting Engine

Scope reset on 2026-11-28 to a lean build: find leads, make sure each one is a real opportunity and each email works, send, catch replies. No compliance gates (operator decision).

### Phase 1: Working engine — DONE (2026-11-28)
**Goal:** Three independent desk engines that find, qualify, enrich, verify, send and catch replies, controlled from one UI with Claude built in.
**Delivered:** `prospector/` (see prospector/README.md)
- Connectors: SEC Form D / Form 144 / full-text search, Socrata (CT + OR UCC with MCA stacking, any dataset), NPPES, USAspending, CSV
- Scoring with disqualifiers; deep website crawl; email pattern learning; SMTP mailbox + catch-all verification (+ optional MillionVerifier)
- SMTP sending per desk inbox with caps, windows, rotation, threading, one-click unsubscribe; IMAP reply classification; HubSpot sync
- UI (dashboard, leads, warm leads, emails, sources, desks & inboxes, sent & queue, settings) and the Claude panel (Agent SDK: engine tools + code tools)
**Verified:** 19 tests (unit + end-to-end on fake web/SMTP); live runs against SEC EDGAR and data.ct.gov

### Phase 2: More sources (next)
**Goal:** Widen lead coverage using `.planning/research/SOURCES-*.md`.
Candidates, in research order: EDGAR insider Forms 3/4/5 and 13D/G, BDC holdings, ADV/ERA sponsor universe + portfolio crawler, Florida Sunbiz + more Socrata states, UCC secured-party searches (NY, FL, CA, PA...), court bankruptcy RSS, WARN, Form 5500, OSHA, licensing boards, FTC early-termination notices, IRS 990-PF.

### Phase 3: Tuning from results
**Goal:** Use reply data to tune scoring weights, templates and sources (source yield per desk).
