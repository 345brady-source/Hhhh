# State

**Current:** Phase 2 built (2026-11-29), see phases/02-*/02-SUMMARY.md; server first-run checks pending (prospector/README.md). Phase 1 complete (2026-11-28). Engine code in `prospector/`; run with `npm start` in that folder.
**Next:** Phase 2 (more sources) — can be done from the Claude panel in the UI ("add a connector for …").

## Decisions
- Three desks run as separate processes, one SQLite database, one UI.
- No compliance gates. Unsubscribe link/header and suppression are kept as sending mechanics (Gmail/Yahoo bulk-sender rules).
- Only `valid` mailboxes are emailed by default; catch-all / unverifiable are per-desk opt-ins.
- Sending over SMTP/IMAP per inbox (Google Workspace, Microsoft 365 or any host).

## Known limits
- Mailbox checks need outbound port 25 on the server (or a MillionVerifier key).
- Website discovery without a search API relies on name-based domains; a Brave Search key improves it.
- MillionVerifier, HubSpot and Claude calls are implemented but not exercised against the live services in tests.
