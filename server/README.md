# Integration server

A small Node server that does the provider work for automated investor verification in the portal: identity (KYC), sanctions and PEP screening (AML) and accredited investor verification. The portal runs in the browser and must never hold provider API keys, so it asks this server to start checks, and this server calls the providers, receives their webhooks and keeps the results. It also reads offering documents for the portal's offering intake and the subscription agreements sponsors upload, with the reading key kept here and never in the browser (see Reading offering documents and Reading agreements).

No verification vendor is built in or recommended. You plug in the services you already use, in whichever of three ways suits each one, and you can connect more than one per check (for example one identity service for individuals and another for entities, or two screening services). The portal shows every provider plugged in here and lets you choose per check.

Built in, with no accounts needed:

| Id | What it is |
| --- | --- |
| `sandbox` | Simulated identity and accreditation checks for trying the flow. The investor picks the outcome on a test page. Not a real verification. |
| `link` | Sends the investor to a provider's hosted page using a link you paste into the portal. Results come back through the results API (below) or your own review. |
| `ofac` | Free screening against the U.S. Treasury's OFAC SDN and Consolidated sanctions lists, run on this server. Government data, not a vendor. U.S. sanctions only: no PEP or adverse media. |

The portal also offers options that need no server at all: upload for team review, team screening, and self-certification (Rule 506(b) offerings only).

Node 18 or later. One dependency: the reading service's official client, pinned to an exact version in `package.json` (install it with `npm ci` in `server/`). It is needed only for reading offering documents and agreements; every other route works without it.

## Quick start

```sh
cd server
npm start                  # http://localhost:8787
npm test                   # node --test, no network needed
```

Then, in the portal, open Integrations and enter this server's URL.

| Variable | Meaning |
| --- | --- |
| `PORT` | Port to listen on (default 8787). |
| `PUBLIC_URL` | This server's public https URL, used to build webhook and return URLs (default `http://localhost:PORT`). |
| `PORTAL_ORIGIN` | Comma-separated origins allowed to call the API from the browser, for example `https://portal.example`. Empty allows any origin (development only). This server's own pages (`/sandbox/…`, `/hosted/…`) are not limited by it, so their forms can post back (see the API table). |
| `API_TOKEN` | When set, every `/v1/` call except `/v1/results` and the investor's invitation calls needs `Authorization: Bearer <API_TOKEN>`. Required for invitations. |
| `ADMIN_TOKEN` | Turns on the sponsor account routes (`/v1/admin/…`, see Sponsor accounts) and is the bearer token they require. Unset, they answer 404. |
| `RESULTS_TOKEN` | Turns on `POST /v1/results` and is the bearer token it requires. Unset, that endpoint answers 404. |
| `STORE_FILE` | Where records are kept (default `server/data/store.json`). |
| `RATE_LIMIT_PER_MIN` | Calls per minute per client for calls that create or change records (POST, PUT, DELETE) and for invitation links that fail to authenticate (default 60; 0 turns it off). |
| `DATA_KEY` | 32 random bytes, base64 (`openssl rand -base64 32`). Encrypts invitations, submissions, documents and the outbox at rest. Required for invitations. |
| `DATA_KEY_PREVIOUS` | The key `DATA_KEY` replaced, while you rotate: records sealed with it can still be read. |
| `ALLOW_PLAINTEXT_STORE` | `1` lets invitations work without `DATA_KEY` (stored unencrypted). For local testing only; `NODE_ENV=test` does the same. |
| `INVITE_DAYS` | How long an invitation link works (default 30). |
| `SUBMISSION_DAYS` | Days after completion that a submission the console has not imported is deleted, and after an invitation ends that the whole invitation is deleted (default 30). |
| `SMTP_HOST`, `SMTP_PORT` | Your mail server. Port 465 uses implicit TLS; any other port (587 by default) requires STARTTLS. Unset, messages go to the outbox instead. |
| `SMTP_USER`, `SMTP_PASS` | SMTP credentials (AUTH PLAIN or LOGIN, whichever the server offers). Never sent over an unencrypted connection. |
| `SMTP_ALLOW_PLAIN` | `1` allows a plain connection (for example port 25 to a relay on your own network). STARTTLS is still used when offered. |
| `SMTP_SECURE` | `1` or `0` to force implicit TLS on or off regardless of the port. |
| `SMTP_HELO` | The name sent in EHLO (default: the domain of `MAIL_FROM`). |
| `SMTP_TIMEOUT_MS` | How long to wait for the mail server at each step (default 20000). |
| `MAIL_FROM` | The address messages are sent from, for example `notices@yourfirm.com`. The display name is always the firm's name. |
| `MAIL_REPLY_TO` | Reply-To used when the firm has no support email in its brand settings. |
| `OUTBOX_DAYS` | How long outbox messages are kept, 1 to 365 days (default 30; any other value uses 30). |
| `TRUST_PROXY` | `1` to take the client address from `X-Forwarded-For` (only behind your own proxy). |
| `CONNECTORS_FILE` | Declarative connectors file (default `server/connectors.json`). |
| `PLUGINS_DIR` | Code plug-ins folder (default `server/plugins`). |
| `ALLOW_HTTP_CONNECTORS` | `1` allows `http://localhost` and `http://127.0.0.1` in connector URLs and links. For local tests only. |
| `OFAC_THRESHOLD` | Name-match score from 0 to 1 that counts as a potential match (default 0.9). |
| `OFAC_CONSOLIDATED` | `0` screens the SDN list only (default: SDN and Consolidated). |
| `OFAC_USER_AGENT` | User-Agent sent to the Sanctions List Service. |
| `OFAC_BASE_URL` | Alternative location for the OFAC list files (a mirror). |
| `CARROWVALE_API_KEY` | The reading key. Set it only in this server's environment, never in the portal or in a file in the repository. Unset, reading is off: `POST /v1/intake` and `POST /v1/read` answer 503, the intake screen uses its built-in reader and the agreement upload places fields with the portal's own reading. |
| `CARROWVALE_READ_EFFORT` | How much effort each reading takes, for offering documents and agreements alike: `low`, `medium`, `high`, `xhigh` or `max` (default `high`; any other value is `high`). |
| `CARROWVALE_READ_MAX_TOKENS` | The longest reply a reading may produce, in tokens (default 64000, kept between 1024 and 128000). |
| `CARROWVALE_SPEND_CAP_USD` | A spend cap in US dollars. When set, a reading is refused (402) before anything is spent if its worst case would take the money already spent past the cap. Unset, there is no cap. |
| `CARROWVALE_READ_LOG` | Optional. A file that gets one line per reading of either kind (numbers and outcome codes only, below). With a cap, the money already spent is counted from this file, so keep it for as long as the cap should cover. |
| `CARROWVALE_HELP_DAILY_USD` | The most portal help may spend in one day (UTC), in US dollars (default 2, so the cap is on when nothing is set). A question is refused (402) before anything is spent when its worst case would take the day past it. `0`, or a value that is not an amount, refuses every question. |
| `CARROWVALE_HELP_PER_HOUR` | How many help questions one address may ask in an hour (default 30; `0` turns this limit off; any other value that is not a whole number is 30). |
| `CARROWVALE_HELP_EFFORT` | How much effort each help answer takes: `low` (the default), `medium` or `high`; any other value is `low`. |
| `CARROWVALE_HELP_MODEL` | Leave unset; used only for measurement. |

Provider keys and webhook secrets are environment variables too: each connector or plug-in lists the ones it needs, and `GET /v1/connectors` reports which are missing (by name, never by value). Keep them in a `.env` file or your host's secret store, never in `connectors.json` or the portal.

## API

| Call | What it does |
| --- | --- |
| `GET /health` | `{ ok, providers, reader }`: the ids of providers whose environment variables are all set, and whether reading is available for both reading routes (a reading key is set and the client is installed; the key itself is never shown). |
| `GET /v1/connectors` | The providers plugged in, for the portal (below). |
| `POST /v1/verifications` | Start an identity or accreditation check: `{ kind, provider, settings?, investor: { id, name, email?, ... }, returnUrl? }` → `{ id, status, url }`. Send the investor to `url`. |
| `GET /v1/verifications/:id` | `{ id, kind, provider, status, method, detail, expiresAt, screening, evidence, url, providerStatus, updatedAt }`, refreshed from the provider while pending. |
| `GET /v1/verifications/:id/evidence/:n` | A verification letter or certificate, fetched with the server's credentials. |
| `POST /v1/screenings` | Screen names: `{ provider, names: [...], settings?, investor? }` → `{ id, status, hits }`. |
| `GET /v1/screenings/:id` | `{ id, provider, status, hits, monitoring, providerStatus, updatedAt }`. |
| `POST /v1/results` | A provider or your own automation reports a result (below). |
| `POST /webhooks/:provider` | Provider callbacks, signature-checked. |
| `GET /return/:provider[/:id]` | Where providers send the investor back. |
| `GET` / `POST /hosted/:id`, `GET` / `POST /sandbox/:ref` | Pages this server hosts (a provider's flow, the sandbox stand-in) and the forms on them. Browsers post those forms with this server's own origin, or `null` (the pages are served with `Referrer-Policy: no-referrer`), so these routes skip the `PORTAL_ORIGIN` check. They take no token and are reached only through the check's unguessable id; every other route, the API included, still answers `PORTAL_ORIGIN` only. |
| `POST /v1/invitations` | Invite an investor; the link is emailed from the firm (below). |
| `GET /v1/invitations?workspace=` | Every invitation's status and current step. |
| `GET` / `DELETE /v1/invitations/:id/submission` | The finished paperwork; delete it once the console has imported it. |
| `POST /v1/invitations/:id/resend` / `cancel` | A new link (the old one stops working) / cancel the invitation. |
| `GET /v1/outbox` | Messages kept here when no SMTP server is set. |
| `GET /v1/invite`, `PUT /v1/invite/progress`, `POST /v1/invite/complete` | The investor's browser, with the link's token in `X-Invite-Token`. |
| `POST /v1/intake` | Read an offering's documents for the intake screen: `{ prompt }` → a stream of JSON lines ending `{ ok, json }` (below). API_TOKEN; invitation tokens are refused. |
| `POST /v1/read` | Read an uploaded subscription agreement: `{ pdf, pages, text, list }` → `{ ok, fields, missing, ms }` (see Reading agreements). API_TOKEN; invitation tokens are refused. |
| `POST /v1/help` | Answer a question about using the portal: `{ message, session?, page?, step?, role? }` → `{ ok, kind, answer, session }` (see Portal help). API_TOKEN, or an invitation link's token, which gets the investor's guide only. |

`GET /v1/connectors` answers:

```json
{
  "connectors": [
    { "id": "sandbox", "name": "Sandbox", "description": "...", "checks": ["identity", "accreditation"], "start": "simulated", "builtin": true, "configured": true, "missing": [] },
    { "id": "acmeid", "name": "Acme Verify", "description": "...", "checks": ["identity", "aml"], "start": "api", "builtin": false, "configured": false, "missing": ["ACME_WEBHOOK_SECRET"] }
  ]
}
```

`start` says how a check begins: `api` (the server creates a session and returns its link), `link` (the server fills in a link without calling the provider), `hosted` (a page on this server), `portal-link` (the built-in `link` provider: the sponsor pastes the link into the portal), `simulated` (sandbox) or `none` (screening only). No URLs, headers or secrets are included.

### Normalized statuses

| Check | Statuses |
| --- | --- |
| Identity | `pending`, `passed`, `review`, `failed` |
| Accreditation | `pending`, `verified`, `review`, `rejected` (with `expiresAt` as `YYYY-MM-DD` when verified) |
| Screening | `pending`, `clear`, `potential_match` (with `hits: [{ name, listed, list, score, detail }]`) |

When a provider reports a status that its mapping does not cover, the record keeps its current status, an `unmapped_status` event is logged and the provider's raw value is returned as `providerStatus` so an admin can see it and fix the mapping. `providerStatus` is empty whenever the latest value mapped cleanly.

An identity check that also screened sanctions and PEP lists returns that screening as `screening: { status: 'clear' | 'potential_match', hits }` on the verification.

## Plugging in a provider

Pick per provider; mix freely. Every id is 2 to 32 lower-case letters or digits and must be unique (the built-ins `sandbox`, `link` and `ofac` are taken). An invalid definition or a duplicate id stops the server at startup with a message naming the connector and every problem.

### 1. Declarative connector (most REST APIs)

Describe the provider's API in `server/connectors.json` (or the file `CONNECTORS_FILE` names). No code. `connectors.example.json` has three complete examples to copy; never commit your real `connectors.json` (it is git-ignored).

```json
{
  "connectors": [
    {
      "id": "acmeid",
      "name": "Acme Verify",
      "description": "Government ID and selfie check.",
      "checks": ["identity", "aml"],
      "env": ["ACME_API_KEY", "ACME_WEBHOOK_SECRET"],
      "auth": { "type": "bearer", "token": "${env.ACME_API_KEY}" },
      "start": {
        "request": {
          "method": "POST",
          "url": "https://api.acme.example/v1/sessions",
          "body": { "reference": "{reference}", "name": "{investor.name}", "email": "{investor.email}", "redirect_url": "{returnUrl}", "callback_url": "{webhookUrl}" }
        },
        "response": { "ref": "data.id", "url": "data.url", "status": "data.status" }
      },
      "result": {
        "request": { "method": "GET", "url": "https://api.acme.example/v1/sessions/{ref}" },
        "response": { "status": "data.status", "detail": "data.reason", "method": "data.method", "expiresAt": "data.expires_at", "screeningStatus": "data.watchlist.status", "screeningHits": "data.watchlist.matches" }
      },
      "screen": {
        "request": { "method": "POST", "url": "https://api.acme.example/v1/screenings", "body": { "names": "{names}", "reference": "{reference}" } },
        "response": { "ref": "id", "status": "status", "hits": "matches", "hit": { "name": "query", "listed": "matched_name", "list": "list", "score": "score", "detail": "notes" } },
        "monitoring": true
      },
      "screenResult": {
        "request": { "method": "GET", "url": "https://api.acme.example/v1/screenings/{ref}" },
        "response": { "status": "status", "hits": "matches" }
      },
      "webhook": {
        "verify": { "type": "hmac", "header": "X-Acme-Signature", "algorithm": "sha256", "encoding": "hex", "prefix": "sha256=", "secret": "${env.ACME_WEBHOOK_SECRET}" },
        "id": "id", "event": "type", "ref": "data.session_id", "status": "data.status", "detail": "data.reason", "hits": "data.matches"
      },
      "statuses": {
        "identity": { "approved": "passed", "declined": "failed", "needs_review": "review", "*": "pending" },
        "aml": { "no_match": "clear", "match": "potential_match", "processing": "pending" }
      }
    }
  ]
}
```

Fields:

- `checks`: any of `identity`, `accreditation`, `aml`.
- `env`: the environment variables it needs. Every `${env.NAME}` used anywhere must be listed.
- `auth` (optional): `bearer` `{ token }`, `basic` `{ username, password }`, `header` `{ name, value }`, `query` `{ name, value }` or `oauth2` `{ tokenUrl, clientId, clientSecret, scope?, audience?, style }` (client credentials; `style` is `form`, `json` or `basic`; the token is cached until shortly before `expires_in` and renewed once on a 401). The secret part must come from `${env.NAME}`.
- `start` (identity and accreditation): either `link`, a URL template filled in without any API call (it is handed to the portal, so it cannot use `${env.NAME}`), or `request` plus `response` (`url` required; `ref` is the provider's id, defaulting to our reference; `status` optional).
- `result` (optional): how to read the current result while a check is pending, and when a webhook asks for a re-read. Response paths: `status`, `detail`, `method`, `expiresAt`, `screeningStatus`, `screeningHits`.
- `screen` (aml): `request` plus `response` paths `ref`, `status`, `hits` and `hit` (paths inside each hit: `name`, `listed`, `list`, `score`, `detail`). `"monitoring": true` when the provider keeps re-screening and sends alerts.
- `screenResult` (optional): like `result`, for screenings that finish later.
- `webhook` (optional): `verify` (below) plus paths `ref` (required), `id`, `event`, `status`, `detail`, `method`, `expiresAt`, `hits`, `screeningStatus`, `screeningHits`, and `refetch: true` to re-read the result through `result`/`screenResult` instead of trusting the payload.
- `statuses`: per check, provider value → normalized status. Matching ignores case; `"*"` is the default; a value that is already a normalized status passes through; anything else is reported as `providerStatus`.
- Keys starting with `_` (and `$comment`) are ignored, for notes.

Templates:

- Placeholders: `{reference}` (our id, `ver_…` or `scr_…`), `{kind}`, `{ref}` (the provider's id), `{returnUrl}`, `{returnBase}`, `{webhookUrl}`, `{hostedUrl}`, `{investor.id|name|firstName|lastName|email|account|type|address|phone|workspace|offering}`, `{settings.<key>}` (non-secret values entered in the portal, such as a level or workflow id), `{names}` (screening) and `${env.NAME}`.
- A JSON body is a template: a string that is exactly one placeholder takes the raw value (so `"{names}"` becomes an array); other strings are filled in as text. `request.form` sends a form-encoded body instead.
- Response and webhook paths are dot paths with numeric indexes: `data.attributes.status`, `items.0.id`; `$` is the whole reply.
- Values placed in URLs are URL-encoded. `{settings.*}` and `{investor.*}` values used in a URL must look like ids (letters, digits and `_ . : @ + -`, up to 200 characters) or the call is refused. A value of `.` or `..` is refused in any URL, so it cannot move a call to another path on the provider's API.
- URL templates cannot contain line breaks or other control characters, and must name a host.

### 2. Hosted link plus the results API (no API integration)

For a provider that gives you a hosted page or invitation link, or a service you run yourself:

1. In the portal, choose **Provider link** for the check and paste the link, for example `https://verify.acme.example/start?ref={reference}&email={investor.email}&return={returnUrl}`. Allowed placeholders: `{reference}`, `{kind}`, `{returnUrl}` and `{investor.id|name|firstName|lastName|email|account|type|phone|workspace|offering}`; values are URL-encoded. The link must be https and spell out its host. The server never fetches it and server environment values are never available to it.
2. The investor completes the provider's flow and returns to `{returnUrl}`, which links back to the portal.
3. The provider (through its own webhook-to-HTTP feature), a small script of yours, or an automation tool reports the outcome:

```sh
curl -X POST https://verify.yourfirm.example/v1/results \
  -H "Authorization: Bearer $RESULTS_TOKEN" -H "Content-Type: application/json" \
  -d '{ "reference": "ver_8yQ2...", "status": "passed", "method": "Passport", "detail": "Document and selfie match" }'
```

Body: `reference` (`ver_…` or `scr_…`), `status` (one of the record's normalized statuses, otherwise 400), and optionally `method`, `detail`, `expiresAt` (`YYYY-MM-DD`), `evidence` (`[{ type, label, url? }]`, https links only), `screening` (`{ status: 'clear' | 'potential_match', hits }`) for verifications, or `hits` for screenings. Answers `{ ok: true, id, status }`. The results API works for records of any provider, so you can also use it to report outcomes your team decided elsewhere. Without `RESULTS_TOKEN` it is switched off (404).

If nothing reports back, the check stays pending and the sponsor can approve or decline it by hand in the portal.

### 3. Code plug-in (anything the declarative form cannot express)

Request signing, webhooks signed as JWTs or with public keys, OAuth authorization-code flows, a provider's JS SDK on a page this server hosts, multi-step sessions: write a module. Copy `plugins/_template.mjs` to `plugins/<id>.mjs` and restart. Files starting with `_` or `.` are skipped. The adapter interface (`createSession`, `fetchResult`, `handleReturn`, `returnRecordId`, `page`, `hostedPost`, `fetchEvidence`, `screen`, `fetchScreening`, `verifyWebhook`, `parseWebhook`, `webhookResult`) is documented at the top of `providers/index.mjs`.

```js
// plugins/acmesign.mjs
import { createHmac } from 'node:crypto';
import { requestJson } from '../lib/request.mjs';
import { safeEqual } from '../lib/crypto.mjs';
import { header } from '../lib/http.mjs';

export const name = 'Acme Sign';
export const kinds = ['accreditation'];
export const env = ['ACME_KEY', 'ACME_SECRET'];

const call = (ctx, method, path, body) => {
  const ts = String(Math.floor(Date.now() / 1000));
  const sig = createHmac('sha256', ctx.env.ACME_SECRET).update(ts + method + path + (body ? JSON.stringify(body) : '')).digest('hex');
  return requestJson(ctx, 'https://api.acme.example' + path, { method, body, label: name, redirect: 'manual', headers: { 'X-Key': ctx.env.ACME_KEY, 'X-Ts': ts, 'X-Sig': sig } });
};

export async function createSession(ctx) {
  const r = await call(ctx, 'POST', '/requests', { reference: ctx.reference, email: ctx.investor.email, return_url: ctx.returnUrl });
  return { ref: r.id, url: r.url, status: 'pending' };
}
export async function fetchResult(ctx) {
  const r = await call(ctx, 'GET', `/requests/${encodeURIComponent(ctx.ref)}`);
  return { status: { accredited: 'verified', declined: 'rejected' }[r.state] || 'pending', expiresAt: r.expires_on };
}
export const verifyWebhook = ({ rawBody, headers, env }) =>
  safeEqual(String(header(headers, 'x-sig') || ''), createHmac('sha256', env.ACME_SECRET).update(rawBody).digest('hex'));
export const parseWebhook = ({ body }) => ({ id: body.event_id, ref: body.request_id, event: body.type, refetch: true });
```

Testing a plug-in without the network: `loadProviders({ env, pluginsDir })` loads a folder into a registry, and `createServer({ providers, fetch, store })` takes that registry and an injected `fetch`. `test/connectors.test.mjs` ("code plug-ins load from a folder") does exactly this.

## Webhooks

Point the provider at `PUBLIC_URL/webhooks/<id>`. Deliveries are checked over the exact bytes received, compared in constant time, refused when their timestamp is outside `tolerance` seconds (default 300), and de-duplicated by delivery id (`idHeader`, or the `id` path). Declarative `verify` covers the common schemes:

| Scheme | `verify` |
| --- | --- |
| HMAC of the body in a header, hex or base64, optional prefix | `{ "type": "hmac", "header": "X-Signature", "algorithm": "sha256", "encoding": "hex", "prefix": "sha256=", "secret": "${env.SECRET}" }` |
| Timestamped header `t=<ts>,v1=<sig>` (several `v1` values accepted during secret rotation) | `{ "type": "hmac", "header": "Acme-Signature", "pattern": "v1=([0-9a-f]+)", "timestampPattern": "t=(\\d+)", "signed": "{timestamp}.{body}", "secret": "${env.SECRET}" }` |
| Standard Webhooks (`webhook-id`, `webhook-timestamp`, `webhook-signature: v1,<base64> ...`) | `{ "type": "hmac", "header": "webhook-signature", "pattern": "v1,([A-Za-z0-9+/=]+)", "encoding": "base64", "secret": "${env.SECRET}", "secretEncoding": "base64", "idHeader": "webhook-id", "timestampHeader": "webhook-timestamp", "signed": "{id}.{timestamp}.{body}" }` (a `whsec_` prefix on the secret is stripped) |
| Algorithm named in another header | `{ "type": "hmac", "header": "X-Signature", "algorithmHeader": "X-Signature-Algorithm", "secret": "${env.SECRET}" }` (sha1, sha256 or sha512) |
| Provider cannot sign: secret token in the webhook URL | `{ "type": "token", "param": "token", "secret": "${env.TOKEN}" }`, with the webhook URL `PUBLIC_URL/webhooks/<id>?token=...`. The payload is never trusted: the result is always re-read through `result`/`screenResult`, which are then required. |

Other options: `algorithm` sha1, sha256 or sha512; `encoding` hex, base64 or base64url; `secretEncoding` utf8, base64 or hex; `signed` is the signed message built from `{body}`, `{timestamp}` and `{id}`. `"type": "none"` is refused. Schemes beyond these (public-key or JWT signatures) need a code plug-in.

Rules that keep these checks meaningful:

- A timestamp only protects against replays when it is signed, so `timestampHeader` or `timestampPattern` requires `{timestamp}` in `signed`.
- Duplicates are dropped by a delivery id the signature covers: the `idHeader` value when `signed` includes `{id}`, otherwise the `id` path in the body. When `idHeader` is set but not signed and the body has no `id`, a hash of the exact body is used instead, so a replay with a changed header is still a duplicate.
- `pattern` and `timestampPattern` run on headers anyone can send, before the signature is checked. They must be simple: a capture group around the value, no repeated groups such as `(a+)+`, no back-references or look-arounds, at most four quantifiers. They run with a 50 ms limit on signature headers of up to 2 KB; a match that misses it is tried once more with a 500 ms limit, because a busy machine can miss the first.
- Deliveries for a provider whose environment variables are not all set (an empty webhook secret, say) are refused.

## Investor invitations

The sponsor enters a few details in the console; this server emails the investor one link; the link walks the investor through every onboarding step on any device (login, investor information, identity and accredited investor verification, tax certification, distribution payments, subscription and the e-signed subscription agreement); the sponsor is emailed when it is finished; and the console imports everything into the investor's record. Everything the investor sees carries the firm's brand only.

How it fits together:

1. The console sends `POST /v1/invitations` with a snapshot of what the investor's onboarding needs (the firm's brand, the investor's name and details, the offering with its documents, the subscription agreement template and PDF, and the non-secret verification settings).
2. This server creates a token (32 random bytes, returned once; only its SHA-256 is stored), builds the link `<portalUrl>?server=<this server's PUBLIC_URL>#invite-<token>` and emails it from the firm.
3. The investor's browser calls `GET /v1/invite` with `X-Invite-Token: <token>`, reports each step with `PUT /v1/invite/progress`, starts its own identity and accreditation checks and screening on `/v1/verifications` and `/v1/screenings` with the same header, and finishes with `POST /v1/invite/complete`. The sponsor is emailed.
4. While the console is open it polls `GET /v1/invitations`, fetches each finished submission, merges it into the workspace and deletes it here.

**Publishing the portal for invitations.** An investor's link opens the firm's portal page with `?server=<this server>`. The page loads invitations only from servers it trusts, so a link cannot make the firm's page collect an investor's details for someone else's server. List this server on the page where the portal is published, before its scripts:

```html
<script>window.CVPortalConfig = { integrationServers: ['https://verify.yourfirm.example'] };</script>
```

A server on the same origin as the portal page needs no listing. Until the server is listed, links open only in the sponsor's own browser (the console's invite panel shows the exact line to add).

**Investors already on file.** When the console invites an active investor to another offering, the snapshot says so (`investor.existing`, `invitation.existing`): the email invites them to subscribe without asking for ID or bank details, the link covers only the subscription (plus accredited investor verification when that offering needs it and theirs is not current), and the console keeps the investor's record on file, taking only what the link collected.

**Portal links.** For an investor the firm added from paper documents, the console can send a link that only opens their portal (`invitation.existing` with `invitation.access`, and no offering): the email says their account is already set up ("<firm>: your investor portal"), the link asks for nothing but a login, the firm is told when they open it, and no deletion reminder is sent.

### Sponsor calls (API_TOKEN)

`POST /v1/invitations` (body up to 32 MB):

```json
{
  "workspace": "tenant-id",
  "sendEmail": true,
  "portalUrl": "https://portal.example/portal.html?tenant=tenant-id",
  "consoleUrl": "https://portal.example/portal.html?tenant=tenant-id#console-investors",
  "notifyEmail": "ops@yourfirm.example",
  "firm": { "name": "", "shortName": "", "legalName": "", "supportTeam": "", "supportEmail": "", "supportPhone": "", "colors": { "primary": "#0F2742", "accent": "#1F7A8C" }, "logo": "data:image/png;base64,...", "portalName": "", "disclaimer": "", "onboarding": {} },
  "investor": { "id": "INV-0007", "contact": "Ann Lee", "title": "Ann Lee", "type": "individual", "email": "ann@example.com", "existing": { "accredited": true, "accreditedUntil": "2027-03-01", "holds": false } },
  "offering": { "id": "", "name": "", "shortName": "", "type": "", "summary": "", "minimum": 0, "closeDate": "", "terms": [], "exemption": "Rule 506(c)", "classes": [], "currency": "USD", "documents": [{ "id": "", "title": "", "fileName": "ppm.pdf", "base64": "..." }] },
  "invitation": { "cents": 25000000, "cls": "A", "note": "", "senderName": "", "existing": true, "expiresAt": "2026-12-10T00:00:00Z" },
  "verification": { "connections": [], "use": {}, "rules": {} },
  "esign": { "template": { "title": "", "roles": [], "fields": [], "pages": 1, "pageSizes": [], "sha256": "" }, "pdf": "base64..." }
}
```

`investor.existing` and `invitation.existing` are only for an investor already on the firm's books (leave them out otherwise): the server keeps the two flags and the date, nothing else. → `{ id, token, link, emailStatus, emailError?, expiresAt }`. `emailStatus` is `sent`, `outbox` (no SMTP server set), `failed` (with `emailError`; the link still works and can be sent another way) or `not_sent` (`sendEmail: false`). Limits: logo 600 KB, offering documents 10 MB together (at most 20), agreement PDF 10 MB. `portalUrl` and `consoleUrl` must be valid http(s) addresses (otherwise 400, and nothing is stored), on `PORTAL_ORIGIN` when it is set. The link lives `INVITE_DAYS` (or until `invitation.expiresAt`, if sooner). `consoleUrl` defaults to the portal page with `#console-investors`; it is the link in the sponsor's notification.

`GET /v1/invitations?workspace=…` → `[{ id, workspace, investorId, contact, email, offeringId, status, stepKey, stepLabel, stepIndex, stepCount, sentAt, openedAt, completedAt, cancelledAt, expiresAt, emailStatus, emailError, notifyStatus, hasSubmission, importedAt, events }]`, newest first. `status` is `sent`, `opened`, `in_progress`, `completed`, `cancelled` or `expired`. `events` lists the last 50 changes as `{ at, kind }` with `kind` `invite_opened`, `invite_progress` (with the step), `onboarding_completed`, `invite_resent`, `invite_cancelled` or `invite_expired`. `GET /v1/invitations/:id` is one entry.

`GET /v1/invitations/:id/submission` → `{ invitationId, investorId, completedAt, investor, request, envelope, files: { <docId>: base64 PDF, PNG or JPEG }, docs, audit, notifications, checks }`. `DELETE` it once imported (`{ ok, deleted }`). What this server corrects before storing it is under "What the server vouches for" below; `checks` is `{ identity, accreditation, aml: { status, confirmed, unconfirmed? }, decision }`, where `confirmed` means one of this server's own checks stands behind the status.

`POST /v1/invitations/:id/resend` (`{ sendEmail?, portalUrl? }`) issues a new token and link, restarts the `INVITE_DAYS` clock, keeps the investor's progress and emails the investor again; the earlier link stops working. Refused (409) once completed or cancelled. `POST /v1/invitations/:id/cancel` ends it; the link then answers 410.

### Investor calls (X-Invite-Token)

The token in the link authorizes only these calls, for that invitation's investor:

| Call | What it does |
| --- | --- |
| `GET /v1/invite` | The snapshot (firm, investor, offering with documents as base64, invitation terms, verification settings, agreement template and PDF, current step) without the sponsor's notification address. The first call marks the invitation opened. |
| `PUT /v1/invite/progress` | `{ stepKey, stepLabel, stepIndex, stepCount }`. |
| `POST /v1/invite/complete` | `{ investor, request, envelope, files: { <docId>: base64 PDF, PNG or JPEG }, docs, audit, notifications }`. `files` holds only what this submission produced (see "What the server vouches for"): the envelope's copies, which must be PDFs, and the investor's own uploads for the firm to review (PDF, PNG or JPEG), checked by their first bytes; 25 MB together, body 40 MB. Any other file is dropped without failing the submission. `investor.id` must be the invited investor; `request.offeringId` must be the invited offering and, when the sponsor set a commitment, `request.cents` must be that commitment (otherwise 400). Answers `{ ok: true }` (`already: true` on a repeat) and emails the sponsor once. A cancel or resend that lands while the body uploads wins (410 or 401). |
| `POST /v1/verifications`, `GET /v1/verifications/:id` | As for the console, but only for the invited investor in the invitation's workspace (another investor's id or check, or the same id in another workspace, is refused with 403). |
| `POST /v1/screenings`, `GET /v1/screenings/:id` | The same. |
| `POST /v1/help` | A question about using the portal, answered from the investor's guide only (see Portal help). |

An unknown token answers 401; an expired or cancelled invitation answers 410 with a message naming the firm. The invitation token is refused (401) on every other route, including the sponsor's, even when sent together with `API_TOKEN`.

### What the server vouches for

From an investor's link (`X-Invite-Token`) the server runs only the checks the firm's own settings use for each check: the providers behind the connections in the snapshot's `verification.use` (a server connector, a hosted link, the OFAC lists). The test sandbox runs in the investor's browser and is never run here for an investor unless the firm set it up as a server connector. Every screening started from the link includes the investor's names as the sponsor entered them, whatever names the page sends. Checks started from the link are linked to their invitation; a check started by the console counts for an invitation only when it was created after the invitation (with ten minutes' allowance for clock differences), with a provider the firm uses for that check.


Everything in a submission comes from the investor's browser, so before it is stored and summarized for the sponsor:

- **Verification results** are taken from this server's own checks for this invitation: the same investor id and workspace, created at or after the invitation was created. This server keeps every check it ran, so an older one, even the investor's own, confirms nothing. An identity or accreditation result whose `ref` names one of them takes that check's status, method and expiry, and its dates: `completedAt` (when the result arrived) and, for a verified accreditation, `verifiedAt` (that day). The console limits a verified accreditation to the firm's validity period counted from `verifiedAt`, a date the browser did not choose. An expiry the browser sent is never kept. A result whose `ref` names a check that does not count loses that `ref` (and `remote`), so the console never looks the other check up later. A better result than the investor could report about themselves (anything but not started, pending, review, failed, rejected or submitted) with no such check is changed to `review`, with `reportedStatus` and a note. The sponsor's email says "Needs your review" for a provider's result, and "To be confirmed" for self-certified accreditation and sandbox results, which never have a server record: the console applies the firm's rules to those when it imports the submission. A sanctions result takes its screening's status, hits and date (`screenedAt`); one that does not name a screening of this invitation (including a pending one that names another screening) is set back to `pending` with no reference, so the console screens the investor again. An `approved` decision or a cleared KYC status that the confirmed results do not support is held for review; one they do support is rewritten as this server's own (time now, by automatic), never the browser's. A match the browser reports with no screening here behind it is held as a potential match for the firm to review, never folded into clear. A confirmed check carries the record's facts only (status, method, dates); the browser's notes on it are dropped. `investor.verify` is always present.
- **Check dates.** Verification and screening records carry `createdAt` and, once a result arrives, `completedAt`. `completedAt` is set when the status changes, so a repeated webhook or results call cannot make an old result look new. Records stored before `completedAt` was kept are dated from `createdAt`, the earliest the result can be.
- **The agreement.** Only the firm countersigns: a countersigner marked signed is reset to waiting, and an envelope marked completed goes back to `sent` unless the snapshot's template has investor roles only. The sponsor's email never says countersigned.
- **Files** are kept only when the submission produced them: the envelope's work copy `<envelope id>-work` and, for a completed envelope, its signed copy `<envelope id>-signed` (both PDFs, the names the portal's e-signature gives them), and the investor's own uploads that their verification record names (`kyc-<investor id>-…`; accreditation only for an investor already on file). Anything else, such as the firm's agreement template that earlier versions of the portal also sent, another envelope's copies or a document of the browser's own, is dropped without failing the submission.
- **Document listings.** `docs` keeps at most one entry: the listing of the signed copy of a completed agreement, when that copy came with the submission. It is rebuilt from its title, file name and date, for this investor alone (`audience: 'investors'`, `investors: [<investor id>]`), so a listing from the browser can never reach other investors or pass as an offering document.
- **The commitment and offering** the sponsor set on the invitation are enforced (see `POST /v1/invite/complete`); an investor with no offering on the invitation cannot submit a subscription. When the sponsor set no commitment, the investor's amount must be a positive whole number of cents and at least the offering's minimum (400 otherwise); the console checks the share class minimum again when it imports.
- **The sponsor's email** uses the investor's name and email from the invitation; other values from the browser (account name, investing as) are kept to one short line.

## Tax documents

When the portal is connected to this server, delivering a tax document (a Schedule K-1, Form 1099 or 1042-S, a tax letter) on the console's Tax documents page also sends that one document here (`lib/taxdocs.mjs`). This server keeps it sealed, emails the investor a link, and the investor opens it on any device with the last four digits of the tax number on record. No new setting: it uses `DATA_KEY`, `API_TOKEN` or the sponsor accounts, `PUBLIC_URL`, `PORTAL_ORIGIN` and the mail settings, as invitations do. With no mail server set the message waits in the outbox (`GET /v1/outbox`).

1. The console posts the document. This server stores it, makes a token (32 random bytes, returned once inside the link; only its SHA-256 is kept), builds the link `<portalUrl>?server=<PUBLIC_URL>#taxdoc-<token>` and emails it from the firm. With the investor's consent to electronic delivery in effect, the subject is `IMPORTANT TAX RETURN DOCUMENT AVAILABLE` (Rev. Proc. 2012-17 section 7.01) and the text says how to open, save and print the document. Without it, the first message asks for consent and is not the notice.
2. The investor's page calls `GET /v1/taxdoc` with `X-Doc-Token: <token>`, then `POST /v1/taxdoc/open` with the four digits. Where consent is needed, the page shows the consent's disclosure first and the document opens only with the consent; this server then records the consent with its time and the text's version and sends the section 7.01 notice.
3. When the Tax documents page is opened, the console reads `GET /v1/taxdocs`: opens on the investor's device, a consent given at the link and a locked link are written into the workspace.

An investor with no tax number on record is not sent a link: the console makes no call and the document stays on the send-on-paper list.

**Sponsor calls** (`API_TOKEN` or a sponsor account's token; with an account's token every call acts on that account's workspace, whatever the body says, and another workspace's document answers 404):

| Call | What it does |
| --- | --- |
| `POST /v1/taxdocs` | `{ workspace, docId, kind, year, title, fileName, pdf (base64), sha256, availableUntil, investor: { id, name, email, last4 }, firm: { name, contact: { name, address, phone, email } }, consent: { inEffect, version, lines }, portalUrl, sendEmail }` → `{ id, link, emailStatus, emailError? }`. 400 for a bad email, a `last4` that is not four digits, a file that is not a PDF or whose SHA-256 differs; 413 for a file over 10 MB. A message the mail server refuses answers `emailStatus: "failed"` with the reason (addresses removed); the document is still stored. |
| `GET /v1/taxdocs?workspace=` | `{ documents: [{ id, docId, investorId, status, opens: { first, last, count }, consent, emailStatus, availableUntil }] }`; `status` is `sent`, `opened`, `locked`, `withdrawn` or `expired`. Never the file, the digits, the token, the name or the email. |
| `POST /v1/taxdocs/:id/withdraw` | `{ id, status: "withdrawn" }`. The file is removed at once; the link then answers 410. |
| `POST /v1/taxdocs/:id/resend` | `{ portalUrl, sendEmail }` → `{ id, link, status, emailStatus }`: a new token (the old link stops), the tries back to 0, the same message as the first time. |

**Investor calls** (`X-Doc-Token` only; the token opens these two calls and nothing else, and an invitation's token opens neither; rate limited):

| Call | What it does |
| --- | --- |
| `GET /v1/taxdoc` | `{ firm: { name, contact }, doc: { title, kind, year, availableUntil }, needs: { check: true, consent }, consent: { version, lines } }`. 404 for an unknown token, 410 once withdrawn or past `availableUntil`, 423 once locked. |
| `POST /v1/taxdoc/open` | `{ last4, consent }` → `{ fileName, pdf (base64) }`. Wrong digits answer 403 `{ triesLeft }` and no file; the fifth wrong answer locks the link (423) until the sponsor resends it. 409 when consent is needed and not given. |

**What is stored and for how long.** One record per document in the `taxdocs` collection: ids, kind, year, title, file name, SHA-256, `availableUntil`, the token's hash, status, tries, opens, consent `{ at, version }` and the email status. The file, the investor's name and email, the four digits, the firm's contact and the consent's text are sealed with `DATA_KEY`. The record and the file last until the document's available-until date (Rev. Proc. 2012-17 section 9: for a Schedule K-1, twelve months after the end of the tax year or six months after it was posted, whichever is later), not the 30 days of an invitation; the purge then removes both. Events carry ids and types only.

**What this server never holds.** A full taxpayer number (the portal sends the last four digits only), and no name, email, digits or token in any event or log line.

**Publishing.** The investor's link opens the firm's portal page with `?server=<this server>`; the page trusts the same servers as for invitations (`window.CVPortalConfig.integrationServers`, or the page's own origin), and refuses any other without fetching anything.

## Email

Set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` and `MAIL_FROM` to send through your own mail service (any provider that offers SMTP submission). The client is built in (no dependencies): implicit TLS on 465, STARTTLS required on other ports (a server that does not offer it is refused unless `SMTP_ALLOW_PLAIN=1`), certificate checks on, credentials only over TLS, AUTH PLAIN or LOGIN, timeouts at every step, and replies sent before a STARTTLS upgrade are discarded.

Every message is the firm's: `From: "<firm name>" <MAIL_FROM>`, `Reply-To:` the firm's support email (or `MAIL_REPLY_TO`), a plain-text and an HTML part (`multipart/alternative`, with the firm's logo inline when it is a PNG, JPEG or GIF), the firm's colors, legal name and disclaimer, and nothing naming this software. Headers carry `Date`, `Message-ID` and `MIME-Version`; non-ASCII names and subjects are sent as UTF-8 encoded-words; bodies are quoted-printable with lines under 76 characters; lines starting with a dot are dot-stuffed. Use a `MAIL_FROM` on a domain whose SPF and DKIM records cover your mail service.

Four messages are sent: the invitation (who invited them, the offering and commitment, the personal note, what they will need, the link and its expiry), the resent invitation, and the sponsor's notification when an investor finishes (who, the offering, the commitment, identity, screening and accreditation status, the agreement status, what to do next and a link to the console; never bank details or tax ids). The fourth is a reminder to the sponsor, sent once a week before a finished onboarding the console never imported is deleted ("Waiting in your console: <name>'s onboarding", with the date it will be deleted). For an investor already on file, the invitation and the resent invitation invite them to subscribe ("<offering>: your subscription") without asking for ID or bank details. The sponsor's notification shows the accreditation and agreement only, and says that the subscription, signed agreement and any new accreditation result are added while the details the console already holds stay as they are. The reminder speaks of their subscription too ("Waiting in your console: <name>'s subscription"): without the console, the investor would have to submit their subscription again.

Without `SMTP_HOST`, messages are kept, encrypted, in an outbox: `GET /v1/outbox?workspace=…&invitation=…` (API_TOKEN) → `{ messages: [{ id, at, kind, invitationId, workspace, from, to, toName, replyTo, subject, text, html }] }`. Outbox messages carry live links, so they are deleted after `OUTBOX_DAYS`.

### Sending as each sponsor (plan 13-03)

On a server with sponsor accounts (made by the operator, or by a firm signing up), each workspace's messages go `From: "<firm name>" <the sponsor's own address>`, envelope included, once that address's domain is Ready. Until then a message is **held**: kept encrypted in the outbox (listed there with `held: true`, deleted after `OUTBOX_DAYS` like any outbox message) and never sent from another domain; the invitation shows `emailStatus: held` and `emailError: "Email sending from your domain is not set up yet."`. When a check finds the domain Ready, the held messages younger than `OUTBOX_DAYS` go out from the sponsor's address. A server with no sponsor accounts (one firm, the shared `API_TOKEN`) keeps sending from `MAIL_FROM` as before, and the staff filing order email always uses `MAIL_FROM`.

No message ever carries an attachment; the only inline part is the firm's logo. An invitation whose note holds a taxpayer number, a long number or a password is refused with 422 and the sentence saying what to remove; nothing is stored or sent.

Settings (operator only; sponsors and investors never see a provider's name):

| Setting | What it does |
|---|---|
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_ALLOW_PLAIN`, `SMTP_SECURE`, `SMTP_HELO`, `SMTP_TIMEOUT_MS` | The relay every message is sent through, as above. With the provider below, its SMTP endpoint and SMTP credentials. |
| `MAIL_FROM` | The sender on a single-sponsor server, and for the staff filing order email. |
| `MAIL_PROVIDER` | `smtp` (default: the sponsor's own mail service publishes its records) or `ses` (the provider's API makes each domain's DKIM key and reports its status and delivery events). |
| `SES_REGION`, `SES_ACCESS_KEY_ID`, `SES_SECRET_ACCESS_KEY` | The provider's region and API keys (with `MAIL_PROVIDER=ses`). Kept in the server's settings only, never stored or shown. |
| `SES_CONFIGURATION_SET` | Optional: the configuration set new domains are put in (where delivery events are published). |
| `MAIL_EVENTS_TOPIC_ARN` | The notification topic delivery events come from; events from any other topic are refused. |
| `MAIL_EVENTS_PER_MIN` | Delivery events accepted per minute from one address (default 600; the provider sends one per message). |
| `MAIL_LOG_DAYS` | How long sent-log entries are kept, 1 to 3650 days (default 2,555, about seven years; any other value uses 2,555). |
| `MAIL_LIVE` | `1` only after the provider has granted production access and a real message reached a real mailbox: the console then says sending is live. Unset, it says "To be confirmed". |

Routes (a sponsor account's token or a signed-in person acts on its own workspace, whatever the query or body names; the shared token names the workspace):

- `GET /v1/mail/sender?workspace=…` (view) → `{ address, domain, status: not_set_up | pending | ready | failed, detail, records: [{ type, name, value, purpose }], live }`.
- `PUT /v1/mail/sender { address }` (configure) → `{ address, domain, status, records, live }`: a new domain starts at `pending` with the DNS records the sponsor adds (one DKIM TXT record, and a DMARC record only when the domain has none). 400 for an address that is not one, 409 when another account already sends from the domain.
- `POST /v1/mail/sender/check` (configure) → `{ status, detail, records, released, live }`: when the domain is Ready, `released` held messages were sent.
- `GET /v1/messages/log?workspace=…&investorId=…&limit=…` (personal) → `{ entries: [{ id, at, kind, refId, investorId, status, events: [{ type, at, permanent? }], to, subject, text }] }`, newest first.
- `POST /v1/mail/events`: delivery events. Subscribe this address (`<PUBLIC_URL>/v1/mail/events`, https) to `MAIL_EVENTS_TOPIC_ARN`; the subscription is confirmed on its own. No token: every message must carry a valid signature from a certificate at the provider's own notification address, name the configured topic and be under an hour old, or it answers 401 and changes nothing. Bodies over 256 KB answer 413. A verified event answers `200 { received }`.

The sent log: every message the server handles leaves one entry, whatever became of it: `sent`, `outbox`, `held`, `failed`, `suppressed` (or `unsubscribed`, plan 13-04), later `delivered`, `bounced` or `complained` as events arrive (matched by the relay's id or the message's own Message-ID). A permanent bounce puts the address on the bounce list: nothing more is sent to it from any workspace (`emailStatus: suppressed`) and the invitation shows `emailStatus: bounced`. A complaint stops optional and possibly commercial mail to that address from that workspace only. A transient bounce is recorded and changes nothing.

What is stored, and for how long: each entry keeps in the clear when, the kind, the record it belongs to, the investor's id in the console, the status, the relay's id and Message-ID, and the events' types and times; the recipient's address and name, the subject and the text are encrypted with `DATA_KEY`, and the text is stored with the personal link replaced by `[personal link]`. Entries are deleted `MAIL_LOG_DAYS` after they were made (the same hourly run that deletes invitations). The bounce and complaint lists hold no address, only a SHA-256 of the address in lower case, and are never deleted (an address that bounced for good stays unsendable). Never stored: a personal link or its token in the log, the provider's keys, the DKIM private key (it goes to the provider once and is not kept), attachments of any kind.

Live sending is "To be confirmed": the provider adapter is built and tested against local stand-ins only; it needs the owner's provider account and production access (plan 13-10) before `MAIL_LIVE=1` is set.

## CRM

A firm can connect its own CRM account so its investors and their commitments appear there as contacts and deals. One CRM is supported today: HubSpot (the adapter is `server/crm/hubspot.mjs`, the only file that names the CRM's API; another CRM is one more file in `server/crm/` with the same exports). The sponsor's own Integrations page names it so the firm knows what it is connecting; nothing an investor or prospect receives ever names it.

**The live connection is to be confirmed.** The adapter is built and tested against a local stand-in only (`server/test/hubspot-fake.mjs`); no call has been made to a real account. Every path and reply shape it uses is in its `ASSUMED` table (API version `2026-03`, never a `/v3/` path) and is confirmed by the owner's live run on a free account (plan 17-07) before `CRM_LIVE=1` is set.

### Connecting: the "Access key"

The firm pastes an access key into the **Access key** field on its Integrations page. In HubSpot a Super Admin makes one under Settings > Integrations > Service Keys, ticks the six scopes below and copies the key (an older private-app token is accepted in the same field). These steps in HubSpot are to be confirmed by the live run.

The key needs exactly these scopes, and no more:

| Scope | Why |
|---|---|
| `crm.objects.contacts.read` | find a contact by email; the lead picker |
| `crm.objects.contacts.write` | create and update contacts |
| `crm.objects.deals.read` | read the deal pipelines and stages |
| `crm.objects.deals.write` | create and update deals and link them to contacts |
| `crm.schemas.deals.write` | make the deal property `portal_ref` once, at connect |
| `crm.schemas.contacts.write` | make the contact property "Offering emails turned off in the portal" once, at connect |

On connect the server checks the account and each scope with one call that changes nothing, names any missing scope in one sentence ("Your key is missing permission to change deals. Add it in HubSpot and paste the key again."), makes the two properties when they are absent, then stores the key. Only an Owner or an Admin can connect, and only within 10 minutes of entering their password (a connected CRM can copy every investor's name and email out of the portal). "CRM connected" with the account id goes on the change log.

### What is sent, and what never is

Sent, and only these: the investor's name, email, phone (if given), the offering, the commitment amount, the onboarding stage (mapped to the firm's own deal stages), the opt-out flag and an opaque portal reference (the deal property `portal_ref`). Never sent: taxpayer numbers, bank and routing numbers, ID documents, accreditation evidence, address, date of birth, tax forms, KYC and screening results, notes, documents or messages. Nothing is ever read from the CRM into an investor's record.

The investor's choice to turn offering emails off stays the portal's: the CRM never changes it. It goes to the contact property "Offering emails turned off in the portal" (D-03), so the firm can leave those contacts out of its own CRM emails. The CRM's own "unsubscribe from all" is never used.

Email-law handling: To be confirmed with counsel.

### The key

Stored only sealed with `DATA_KEY` (`crm:<workspace>:key`); a server without `DATA_KEY` refuses to store it. It is never in a reply, the change log, the sync log, `/health`, console output or an error, and is sent only in the Authorization header to the CRM's own constant host (redirects are never followed). Disconnecting deletes it at once. Tests point the adapter at the stand-in only through `createServer({ crm: { base, ca } })`, never through a setting, so no setting can send a firm's key to another host.

### Routes (people only; each acts on the signed-in person's own workspace)

- `GET /v1/crm` (view) → `{ connected, provider, label, account: { id, domain }, status: ok | needs_attention | not_connected, detail, settings: { pipelineId, stages, on }, counts, lastRunAt, live }`; never the key.
- `PUT /v1/crm/connection { key }` (configure, sign-in in the last 10 minutes) → the same view. `DELETE /v1/crm/connection` (configure) deletes the key; the account and the stage map stay and syncing is turned off; "CRM disconnected" goes on the change log.
- `GET /v1/crm/pipelines` (configure) → `{ pipelines: [{ id, label, stages: [{ id, label, order, closed, won }] }], suggested: { <pipelineId>: { invited, started, signed, accredited, funded, cancelled } } }`; 409 until connected.
- `PUT /v1/crm/settings { pipelineId, stages, on }` (configure): saved only against the account's own pipelines and stages; "CRM settings changed" goes on the change log.
- `POST /v1/crm/sync`, `POST /v1/crm/forget` (configure), `GET /v1/crm/log`, `GET /v1/crm/leads`, `GET /v1/crm/export` (personal) are in the route table now and answer 404 until their plans (17-02 to 17-06) are built.

An account token or the shared `API_TOKEN` is refused on every CRM route (403, "This needs a person signed in.").

### The sync log (plan 17-03, not built yet)

Each attempt to write a record will leave one sync log entry: when, the kind of record, the field names written (never their values), the outcome, and the CRM's HTTP status and category code (never its own error text); anything naming a person is sealed with `DATA_KEY`. Entries are kept `CRM_LOG_DAYS` days.

Settings (operator only):

| Setting | What it does |
|---|---|
| `CRM_LIVE` | `1` only after the owner's live run has passed with a real account: the console then says the connection is live. Unset, it says "To be confirmed". |
| `CRM_LOG_DAYS` | How long sync log entries are kept (plan 17-03; default 365). |

## Reading offering documents

The portal's offering intake (Offerings, set up from documents) proposes an offering's terms from its private placement memorandum, partnership or operating agreement, subscription documents or term sheet. When the workspace has this server's address under Integrations, the intake screen sends this server the same prompt it has always built (its instructions and the documents' text; the whole text, never cut to excerpts on this path), and this server has it read with `CARROWVALE_API_KEY`. Without the address, or when the reading cannot finish, the intake screen uses its built-in reader, as before. Either way the sponsor reviews every term before anything is applied.

`POST /v1/intake` takes `{ "prompt": "..." }` or `{ "prompt": "...", "pdfs": [...] }`: a body of at most 32 MB and a prompt of at least 1 character. A prompt over 200000 characters is always counted first (free): over 900000 tokens is `413 too_large` before any reading (leaving room for the answer), and a failed count is `502 { reason: "failed" }` (or 402 with a spend cap). On a 413 the intake screen splits the text, by document first and then into halves at its page markers, sends every page's text exactly once, and merges the answers. Before any reading it answers `503 { ok: false, reason: "unavailable" }` (no reading key, or the client is not installed), `400 { reason: "invalid" }`, `413 { reason: "too_large" }` or `402 { reason: "spend_cap" }`. Otherwise it answers 200 with `Content-Type: application/x-ndjson`, one JSON object per line:

- `{ "t": "..." }` for each piece of the reply's text as it arrives (the intake screen counts the characters while it waits);
- `{ "h": 1 }` every 15 seconds while nothing else is sent, to keep the connection open;
- exactly one last line: `{ "ok": true, "json": { ... } }` with the reply's JSON object, or `{ "ok": false, "reason": "declined" | "incomplete" | "invalid" | "timeout" | "failed" }`.

No answer ever carries a key, a model or provider name, or the text of an error. A reading may take up to 600 seconds on this server; the intake screen waits up to 630 seconds. When the browser closes the connection, the reading is stopped.

**Transient failures never show.** A network error or a status 429, 500, 502, 503, 504 or 529 is sent again by the intake screen, at most 3 attempts in all, after waits of 2 and 6 seconds, inside its time limit; nothing is shown while it retries. This server's client also retries such failures from the reading service up to 3 times, inside its own limit. Only a last failure falls back to the built-in reader.

**PDFs whose text cannot be read.** When any page of an uploaded PDF cannot be read (a scan, pictures of pages, or a text layer that comes out scrambled; the intake screen judges each page by the share of common English words in it and, for a page under the threshold such as a table or a form, by whether its words are the document's own), the intake sends the PDF itself and the prompt names it in place of its text. Readable documents are sent as before, as text only. Each entry of `pdfs` is `{ name, data, pages, of }`: `data` is the PDF as base64 (it must start like a PDF), `pages` the pages it holds and `of` the pages of the whole document. At most 5 PDFs and 600 pages go in one request. The pages are read with the same instructions and give the same JSON shape. With PDFs, the request's tokens are always counted first (free): over 900000 tokens is `413 too_large` before any reading, and a failed count is `502 { reason: "failed" }` (or 402 with a spend cap).

**Long PDFs are read whole.** A PDF over 600 pages, over 32 MB per request once encoded, or over the reading service's token limit (a 413 from this server) is cut into consecutive page ranges in the browser. Each range is read in its own request with the same instructions, and the answers are merged in page order: each term takes the first value found, with its source and confidence; lists are joined and duplicates dropped. Nothing is ever cut: every page is read.

**Spend cap.** With `CARROWVALE_SPEND_CAP_USD` set, the prompt's tokens are counted first (counting is free) and the reading is refused with 402 unless the money already spent (every line of `CARROWVALE_READ_LOG`, priced at the published rates) plus the worst case of this reading (its prompt and any PDF pages at $10 and its whole reply limit at $50 per million tokens, the dearest published rates, since a refused reading may be answered by another model) stays within the cap. If the count itself fails, the reading is refused too.

**Documents and the read log.** The documents' text and any PDFs pass through this server's memory for the reading only and are never stored. Each reading adds one line to `CARROWVALE_READ_LOG` (when set): `{ at, route, ms, chars, counted, outcome, stopReason, model, usage: { input_tokens, output_tokens, cache_creation_input_tokens, cache_read_input_tokens }, cost }`, plus `pdfs` and `pdfPages` (how many PDFs and pages) when PDFs were sent (times, counts, outcome codes and the id of the model that answered, never any document text). A failure also prints one line to the console with its reason and HTTP status only.

## Reading agreements

When a sponsor uploads a subscription agreement and the workspace has this server's address under Integrations, the portal reads the PDF's pages as before, numbers every printed place it measured on them (each blank line, run of underscores, empty table cell, square and form field), and sends this server the PDF with that numbered list. This server has it read with `CARROWVALE_API_KEY`: the reading decides which numbered places a person completes, the kind of each (signature, initials, date of signing, name, title, address, amount, tick box and so on) and whether it is the investor's or the sponsor's (the sponsor only for acceptance, countersignature and places reserved for the firm's use). The portal then puts each field exactly on the printed line, box, cell or form field it measured itself; a place the reading names without a number is put on unclaimed printed geometry beside the place it names, and is dropped (never placed) when nothing is printed there. Investor fields are never required, and those the portal can fill from onboarding are filled in. The sponsor still reviews every field before saving.

**Pages that are pictures.** A page with no text (a scan, a page printed to PDF as a picture) or whose text layer cannot be read is sent as a picture of the page, its long side 2000 pixels, on which the portal has outlined every place it found from the page's pixels and labelled each with its number; the page's words are left out of the numbered list. The reading chooses among those numbers exactly as on a text page, and each field lands on the line or box the portal found in the picture. The note that the document was read from page pictures still shows.

**Long agreements are read whole.** An agreement over one request's limits (600 pages, 32 MB once encoded, 600 page pictures, or the reading service's token limit, which this server checks with a free count) is sent in consecutive page ranges, one after another. Each range carries a new PDF of exactly its pages, its own numbered places (numbered across the whole agreement) and its own page pictures; a range that does not fit, or that this server answers 413, is cut in two halves and sent again. The answers are merged by place number. Size is never a reason to fall back.

**Transient failures never show.** A network error or a status 429, 500, 502, 503, 504 or 529 is sent again, at most 3 attempts in all, after waits of 2 and 6 seconds, inside the time limit; nothing is shown while it retries. This server's client also retries such failures from the reading service up to 3 times, inside its own limit.

**Nowhere to sign never happens.** When a reading gives the firm fields but no signature of its own, the portal adds one firm signature field at the firm's acceptance or countersignature block, or directly below the firm's last field, so the agreement can be saved.

**Fallback.** With no address under Integrations, no reading key on this server, a last network error after the retries, no answer within 330 seconds, a refusal, a cut-off answer or an answer of the wrong shape, the upload keeps the portal's own reading exactly as it is without this server, with the same note. While it waits, the upload button says "Finding every place to fill in…".

`POST /v1/read` takes `{ "pdf": "<base64>", "pages": 1-600, "text": "<the numbered list as text, at most 4 MB>", "list": [[id, page, x0, y0, x1, y1, what], ...] }` (at most 20000 places, numbered 1 upwards) in a body of at most 32 MB, and optionally `"images": [{ page, data, marks }]` (one picture per page, base64 JPEG or PNG of at most 10 MB, at most 600; `marks` the numbers drawn on it; the portal sends one for every page that has a numbered place, its places outlined and numbered) and `"range": [first, last, of]` (the PDF holds only pages first to last of the agreement's `of` pages; the list's pages are then the agreement's own and its numbers increase but need not start at 1). With images, or a PDF of more than 100 pages or 8 MB, the request is always counted first (free): over 900000 tokens is `413 too_large` (the browser then sends smaller ranges) and a failed count is `502 { reason: "failed" }` (or 402 with a spend cap). Without images or a range, the request is read exactly as before. Before any reading it answers `503 { ok: false, reason: "unavailable" }` (no reading key, or the client is not installed; before the body is read), `400 { reason: "invalid" }`, `413 { reason: "too_large" }` or `402 { reason: "spend_cap" }` (the same cap as the intake, counted over both routes). Otherwise:

- `200 { "ok": true, "fields": [{ id, kind, person, group }], "missing": [{ page, near, caption, side, kind, person, group }], "ms" }`: `person` is `investor` or `sponsor`; `group` is `all`, `individual` or `entity`; `near` is a numbered place or -1 (then `caption` holds the printed words beside the place); `side` is `on`, `right`, `left`, `below` or `above`;
- `504 { ok: false, reason: "timeout" }` when the reading did not finish within 300 seconds on this server;
- `502 { ok: false, reason: "declined" | "incomplete" | "invalid" | "failed" }` for a refusal, a cut-off answer, an answer of the wrong shape, or any other error.

No answer ever carries a key, a model or provider name, or the text of an error. When the browser closes the connection, the reading is stopped. The PDF passes through this server's memory for the reading only and is never stored. Each reading adds one line to `CARROWVALE_READ_LOG` (when set): `{ at, route: "read", ms, pages, candidates, counted, outcome, stopReason, model, usage: { input_tokens, output_tokens, cache_creation_input_tokens, cache_read_input_tokens }, cost }`, plus `images` (how many page pictures) when pictures were sent, never any document text. A failure also prints one line to the console with its reason and HTTP status only.

## Sponsor accounts

One server can serve several sponsors, each with its own token. A call made with a sponsor's token acts on that sponsor's workspace only:

- What it creates (invitations, verifications, screenings) is stored in the account's workspace, whatever `workspace` the body names.
- Lists (`GET /v1/invitations`, `GET /v1/outbox`) return the account's workspace only; the `workspace` query is ignored.
- Another workspace's invitation, submission, verification, evidence or screening answers 404, exactly as an id that does not exist, and nothing is changed.

The operator manages accounts with `ADMIN_TOKEN` (`Authorization: Bearer <ADMIN_TOKEN>`). These routes answer 404 until `ADMIN_TOKEN` is set, are rate limited, and refuse any call that carries an invitation token.

| Route | What it does |
| --- | --- |
| `POST /v1/admin/accounts` | `{ workspace, name }` → `{ id, workspace, name, token }`. `workspace` is 1 to 120 letters, digits, dots, underscores or hyphens (the portal's tenant id) and can have one account; a used or bad one answers 400. |
| `GET /v1/admin/accounts` | `{ accounts: [{ id, workspace, name, createdAt }] }`. |
| `POST /v1/admin/accounts/:id/token` | A new token for the account → `{ id, token }`. The old one stops working at once. |

A token (32 random bytes) is shown once, in the answer that makes it; only its SHA-256 is stored, so a lost token is replaced, not recovered. The sponsor enters it in the portal under Integrations where the server's token goes.

On a server with accounts, the shared `API_TOKEN` is the operator's own: it still reaches every workspace, so give it to no sponsor. With no `API_TOKEN` and no account, `/v1/` calls need no token (development); once one account exists, every sponsor call needs a token. An account made for a workspace that already has records reaches those records. Make one account for each workspace in the portal, even for one firm: investor ids repeat from one workspace to the next, and a check is matched to an investor by id within a workspace.

## Sign-in, two-step and roles

People sign in to the console with their own email and password (`/v1/auth/*`, `lib/auth.mjs`). No outside sign-in service is used.

**What sign-up creates.** `POST /v1/auth/signup { firm, name, email, password }` creates the firm's workspace, its sponsor account (its token is not shown; replace it with `POST /v1/admin/accounts/:id/token` when the firm wants automation) and the Owner. Every console person sets up two-step sign-in (an authenticator app) before reaching the console. Once anyone has signed up, the open server described above is closed: every `/v1/` call needs a session or a token.

**Settings.**

| Setting | Default | What it does |
| --- | --- | --- |
| `AUTH_REQUIRED` | unset | `1` closes the open server at once, before anyone has signed up. |
| `SESSION_IDLE_MIN` | 60 | Minutes without a request before a session ends (5 to 60). |
| `SESSION_MAX_HOURS` | 12 | Hours after sign-in before a session ends, whatever happens (1 to 24). |
| `AUTH_SIGNIN_PER_15MIN` | 20 | Sign-in tries per address in 15 minutes. |
| `AUTH_COUNTER_MAX` | 10000 | Addresses and unknown emails the try counters remember (the oldest is dropped first). |

**The cookie.** A session is one cookie: `__Host-session` (Secure, HttpOnly, SameSite=Strict) when `PUBLIC_URL` is `https://`, `session` otherwise; the server keeps only its SHA-256. A browser sends a SameSite=Strict cookie only to the site that set it, so the portal's pages must come from this server: `SERVE_PORTAL=1` serves them (see Workspace on the server). Every write made with the cookie must be JSON from the server's own origin (or one listed in `PORTAL_ORIGIN`); anything else is refused with no change.

**Tokens once a firm has people.** A sponsor account's token is for the firm's automation. Once its workspace has an active team person, the token reaches only these routes, and every other one answers 403 `This needs a person signed in.`: `GET`/`POST /v1/invitations` and `/v1/invitations/:id` (submission, resend, cancel), `GET /v1/checks/changed`, `GET /v1/connectors`, `POST /v1/intake`, `POST /v1/read`, `POST /v1/help`, `POST /v1/verifications`, `GET /v1/verifications/:id` and its evidence, `POST /v1/screenings`, `GET /v1/screenings/:id`, `GET`/`POST /v1/taxdocs` and `POST /v1/taxdocs/:id/withdraw|resend`. The outbox, billing, filings, the team, the change log, messages and the data room need a person signed in. The shared `API_TOKEN` follows the same rule once anyone on the server has signed up (or `AUTH_REQUIRED=1`). A firm with no people keeps its token on every route, as before.

**Roles.** Every sponsor route names its permission in one table, `ROUTES` in `lib/roles.mjs`, read with the browser's own `assets/js/roles.js`; a test walks every route in `index.mjs` and `lib/` and fails on one without a line, and a path the table does not name answers 404. A refusal answers 403 with one sentence and `code: 'role'`, and is written to the change log with the person.

- Owner: everything, including billing, sign-in rules and closing the portal (one per firm; handed over with a transfer).
- Admin: everything except billing and ownership.
- Staff: day-to-day work; payments are released and anything charged to the firm is ordered by an Admin or the Owner.
- Read-only: sees everything, changes nothing.
- Accountant: reports, the change log, capital accounts and tax documents only; access ends on a date (90 days unless the firm chooses another, at most 365), and after it the next request answers 401 `Your access ended on <date>. Ask the firm to renew it.` and ends the session.

**The team** (a person signed in; `lib/team.mjs`).

| Route | Who | What it does |
| --- | --- | --- |
| `GET /v1/team?kind=team\|investor` | Owner, Admin (team); anyone who sees personal details (investors) | The people: `{ id, name, email, kind, role, investorId, status, owner, endsOn, twoStep, invitedAt }`. |
| `POST /v1/team/invite` | Owner, Admin (team); Owner, Admin, Staff (an investor) | `{ kind, name, email, role, investorId, endsOn }` → `{ person, link }`. A team role is admin, team, readonly or accountant, never owner. An investor's invitation is bound to the investor's record by `investorId` and gives an investor added before sign-in existed their own sign-in. |
| `POST /v1/team/:id/resend` | as the invitation | A new link; the old one stops working. |
| `POST /v1/team/:id/role` | Owner, Admin | `{ role, endsOn }`; the Owner's role is never changed this way. |
| `POST /v1/team/:id/remove` | Owner, Admin | Never the Owner, never oneself. Sessions end at once; email, password and two-step are deleted; the name stays for the change log. |
| `POST /v1/team/:id/renew` | Owner, Admin | `{ endsOn }` for an Accountant. |
| `POST /v1/team/transfer` | Owner, signed in within 10 minutes | `{ to }`: an active Admin with two-step becomes the Owner; the Owner becomes an Admin. |
| `GET /v1/team/accept?token=` | the link's holder | The firm, name, email and role of the invitation. |
| `POST /v1/team/accept` | the link's holder | `{ token, password }`: the person's own password; a team person sets up two-step next. JSON from the portal's own page only. |

An invitation link is `<PUBLIC_URL>/#accept-<token>`: 32 random bytes after the `#` (so it never reaches a server log), valid 7 days and once, and only its SHA-256 is kept. Until the server sends these emails (plan 15-14), the link is shown once, to the person who sent the invitation, to pass on.

**The change log** (`lib/auditlog.mjs`): append-only and chained, its details sealed with `DATA_KEY`. Sign-ins, refusals and every team change are written with the person from the session.

| Route | What it does |
| --- | --- |
| `GET /v1/audit?before=&limit=` | `{ entries }`, newest first (100 by default, at most 1000). |
| `GET /v1/audit/verify` | `{ ok, count, brokenAt }`: the chain checked without opening any entry. |
| `GET /v1/audit/export` | The whole log as a JSON file; the export is itself logged. |

**The operator's routes** (`ADMIN_TOKEN`): `GET /v1/admin/people?workspace=` lists a workspace's people (no password or two-step data), `POST /v1/admin/people/:id/unlock` lifts a lock after too many tries, and `POST /v1/admin/people/:id/two-step/reset` clears a person's two-step (plan 15-04; it answers 404 until that is installed).

**An Owner who lost both phone and recovery codes.** The firm cannot reset its own Owner, so the operator does, by this procedure only:

1. Confirm the person by phone, calling a number you already held for the firm before the request (from its sign-up or contract records), never one given in the request, and never by email alone: whoever holds the Owner's mailbox may be the attacker.
2. Only after that call, reset the Owner's two-step with `POST /v1/admin/people/:id/two-step/reset`. The Owner signs in with their password and sets up two-step again.
3. The reset is on the firm's change log; tell the Owner to check it and their sessions.

## Workspace on the server

On a server with sign-in, the firm's workspace (investors with their bank accounts, offerings, runs, notices, documents, the change log) is held here, not in the browser (`lib/workspace.mjs`). The console moves onto these routes with plan 15-17; until then the console keeps its own browser copy.

**How it is stored.** Each save is one new version, sealed with `DATA_KEY` (AES-256-GCM) as a file in `<STORE_FILE>.blobs/`; the last 10 versions are kept and older ones are deleted. Files (agreements, signed forms, statements) are sealed files too, with their names and types sealed in the store. The store file holds only the version numbers, file sizes and SHA-256 hashes: no investor's name, bank number or document in plain text. A full taxpayer number is never stored: a save in which an investor's `tin`, `ssn`, `ein`, `ftin`, `usTin`, `w8UsTin`, `ownerTin`, `e8UsTin` or `e8Owner<n>Tin` holds more than four digits answers 400 `A full taxpayer number cannot be saved in the workspace.` (only the last four, as `tinLast4`, are kept).

| Route | Who | What it does |
| --- | --- | --- |
| `GET /v1/workspace` | anyone on the team | `{ version, ws }`; 404 `code: 'empty'` before the first save. `ws.team` is always the server's own people. |
| `PUT /v1/workspace` | by section (below) | `{ version, ws }` → `{ version }`. `version` is the one the save started from; a save from an older one answers 409 `Someone else saved changes. Reload to see them.` and changes nothing. At most 32 MB. |
| `GET /v1/workspace/files/:id` | anyone on the team; a signed tax form or an identity document needs a role that sees personal details | The file, as an attachment. |
| `PUT /v1/workspace/files/:id` | Owner, Admin, Staff | `{ name, type, base64 }` → `{ id, size, sha256 }`; over 25 MB answers 413 `This file is over 25 MB.` |
| `DELETE /v1/workspace/files/:id` | Owner, Admin, Staff | `{ ok: true }`. |

These routes need a person signed in (an account token or the shared `API_TOKEN` is refused). Another firm's workspace or file answers 404.

**Who may change what.** Each top-level section of the workspace has one line in `SECTIONS` (`lib/workspace.mjs`), with the permission a change needs; a save is compared section by section with the stored version, and a change the person's role does not allow answers 403 with the role's sentence (the section is named in the change log, never in the answer). The firm's settings, offerings, integrations and templates need an Admin or the Owner; investors, runs, documents and the rest of the day-to-day work need Staff or above; Read-only and the Accountant change nothing; a section no line names is refused for everyone. The workspace's own change log can only grow: a save that drops or edits an earlier entry answers 403 `The change log can only grow.`

- Bank accounts: an investor's bank account, and the firm's own originating bank details, change only for an Admin or the Owner who signed in within the last 10 minutes (else 401 `code: 'fresh'`). Each change is written to the server's change log as `Bank account changed` with the investor's id, never the numbers. A change the firm makes this way is the firm's own confirmation; phase 16's pre-note rule still applies before money goes there.
- Masking: Staff, Read-only and the Accountant read every routing and account number as `****` and its last four digits; a save that sends that masked value back keeps the stored number. The Accountant also reads no investor's email, phone, address or contact name, and no identity or verification document.

**Serving the pages (`SERVE_PORTAL=1`).** The session cookie is SameSite=Strict, so the browser sends it only to the site that set it: the portal's pages must come from this server, the same origin as the API. With `SERVE_PORTAL=1` this server serves `portal.html` (at `/` and `/portal.html`), `security.html` and `disclosure.html` when their files exist, and the files under `assets/` by extension, from a list made when the server starts (no other file of the checkout, the store or the keys can be reached; a page changed on disk is served with its new policy after a restart). Each page carries a content security policy naming its inline scripts by hash and exactly the outside hosts it loads from. Set `PUBLIC_URL` to the server's `https://` address: `/health` warns `Sign-in needs HTTPS: set PUBLIC_URL to the https address of this server.` otherwise.

**security.txt.** `GET /.well-known/security.txt` (RFC 9116) is built from `SECURITY_CONTACT` (a `mailto:` or `https:` address) and `SECURITY_TXT_EXPIRES` (a date less than a year away) with the https `PUBLIC_URL`; until both are set it answers 404 and `/health` warns `security.txt is not served: set SECURITY_CONTACT and SECURITY_TXT_EXPIRES.` The security contact address and domain are To be confirmed by the firm running the server.

`GET /health` keeps `ok`, `providers` and `reader` and adds `warnings`, the list above.

**Taking the data and closing the portal (`lib/closing.mjs`).** Only the Owner, signed in within the last 10 minutes, can call these three routes (`account` permission; every other role, an investor and a token are refused), and each one is written to the change log. `GET /v1/workspace/export` is one download, `<firm short name> data <YYYY-MM-DD>.json`, holding the whole workspace as the Owner reads it (full bank numbers, the team) and every stored file with its name, type, size, SHA-256 and bytes (base64); logged `Firm data exported`; a firm whose files pass `EXPORT_MAX_MB` (default 200) gets 413. `POST /v1/workspace/close { confirm }` closes the portal when `confirm` is the firm's name (else 400 `Type the firm’s name to confirm.`): every session of everyone else in the firm ends, logged `Portal closed`. From then on every team and investor request of that firm answers 403 `This portal is closed. The Owner can reopen it until <date>.`, except the Owner's `GET /v1/auth/me`, the export and `POST /v1/workspace/reopen` (logged `Portal reopened`), which works for 30 days. After the 30 days (checked once an hour) the server deletes the firm's workspace versions, files, people, sessions, invitations with their onboarding files and submissions, tax documents, portal messages, data room, change log, sender, mail records, verifications, screenings and its workspace and accounts records, and leaves one `portal_deleted` event with the workspace id only. The firm's billing records, entitlements, ledger, payments and filing orders stay: they are the platform's own records of what was bought and filed. Backups that still hold the firm age out within 12 months (the backup prune, `## Keys and backups`).

## Portal messages

The firm and its investors write to each other in the portal (`lib/inbox.mjs`, mounted in `index.mjs` by plan 14-08). The investor reads and answers on their own device, signed in to the portal (the sign-in above); the firm writes from the console. There is no separate link or code for messages.

| Route | Who | What it does |
| --- | --- | --- |
| `POST /v1/inbox/messages` | Owner, Admin, Staff | `{ recipients: [{ party: { kind: 'investor', id }, name, email, offeringId, offerings: [{ id, name }] }], body, author?, attachments?: [{ name, base64 }], firm?: { name, notifyEmail, supportEmail }, correctionOf?, clientId? }` → `{ broadcastId, messages: [{ id, seq, threadId, party, at, attachments, notice }] }`. At most 500 recipients; more than one is a broadcast. |
| `GET /v1/inbox/updates?since=` | Owner, Admin, Staff, Read-only | `{ order, items, more }`: the investors' messages, and the reads and notices of the firm's messages, after `since` (at most 500 per answer). |
| `POST /v1/inbox/read` | Owner, Admin, Staff | `{ threadId }` → `{ marked }`. |
| `GET /v1/inbox/attachments/:id` | Owner, Admin, Staff, Read-only | The file, as an attachment. |
| `GET /v1/my-inbox` | the signed-in investor | `{ firm: { name }, prefs, offerings, threads, messages }`: that investor's own threads only. |
| `POST /v1/my-inbox/messages` | the signed-in investor | `{ threadId?, offeringId?, body, attachments?, anyway?, clientId? }` → `{ message }`. |
| `POST /v1/my-inbox/read` | the signed-in investor | `{ threadId }` → `{ marked }`. |
| `POST /v1/my-inbox/prefs` | the signed-in investor | `{ notices: true \| false }` → `{ prefs }`. |
| `GET /v1/my-inbox/attachments/:id` | the signed-in investor | A file of that investor's own threads. |

The firm's routes need a team person signed in: the route table in `lib/roles.mjs` asks `operate` to write and `personal` to read, so Read-only reads but cannot send, and the Accountant opens neither; a refusal is written to the change log. An account token or the shared `API_TOKEN` is refused (403). The investor's routes need an investor signed in: no sign-in answers 401 `Sign in to read your messages.`, a team person or a token 403. Each call is pinned to the signed-in person's workspace (and, for an investor, to their own investor id); a workspace named in the query or body changes nothing, and another workspace's or investor's thread or file answers 404.

**Limits.** A message is at most 4,000 characters with at most 5 files, 10 MB each and 25 MB together. An investor may attach PDF, PNG or JPEG; the firm also XLSX, CSV or DOCX. The type is read from the file's first bytes, never from its name. A text or file name that holds a taxpayer number, a bank or other long number, or a password is refused (422) with one sentence, the same rules as the browser's (`assets/js/inbox.js`, compared by the tests). Every write is rate limited.

**What is stored.** Threads, messages, reads, notices and the firm's and investors' names and emails are records of the `inbox` collection; the body, the author, the file names, the names and the emails are sealed with `DATA_KEY`, and each file is a sealed file. Messages are hash-chained per workspace on the browser's recipe, so a changed message is found. Nothing is ever deleted or edited: a correction is a new message linked to the earlier one.

**Notices.** A message from the firm sends the investor one email (`message_notice`) saying a message is waiting, with a link to the portal's Messages page; an investor's message sends the firm one (`message_received`) to its notification address, with a link to the console's Messages page. Neither holds the message, a file name or an offering name. While an earlier message from the same side in that thread is unread and less than an hour old, no second notice is sent. An investor who turns notices off on the Messages page gets none. Each email is written by `assets/js/emails.js`, sent by the mailer and kept in the sent log, like every other message of the firm.

## Data room

A sponsor opens a data room for an offering; each prospect reviews its documents on their own device with a personal link (`lib/dataroom.mjs`, mounted in `index.mjs` by plan 14-08).

**The firm's routes** (a team person signed in; writes need `operate`, reads `personal`, so Read-only reads the activity, the Accountant opens nothing, and an account token or `API_TOKEN` is refused):

| Route | What it does |
| --- | --- |
| `POST /v1/rooms` | `{ offering: { id, name, exemption }, firm: { name, notifyEmail, supportEmail, postalAddress }, nda: { title, text } (or an e-signed template and form), download: 'off' \| 'watermarked', legend }` → `{ id, regime, version }`. Regulation A offerings and an empty exemption are refused; one room per offering. |
| `POST /v1/rooms/:id/nda` | A new NDA version; every prospect agrees again. |
| `POST /v1/rooms/:id/documents` | `{ title, fileName, pdf (base64) }` → `{ id, sha256, pages }`. PDF only, at most 25 MB, at most 30 shown. |
| `POST /v1/rooms/:id/documents/:doc/hide` | Hidden from prospects; the file and its record are kept. |
| `POST /v1/rooms/:id/prospects` | `{ name, email, basis, days?, portalUrl }` → `{ prospectId, link, expiresAt, warning, notice }`. |
| `POST /v1/rooms/:id/prospects/:p/link` | A new personal link; the earlier one stops. |
| `POST /v1/rooms/:id/prospects/:p/end` | The prospect's access ends. |
| `POST /v1/rooms/:id/open-link` | A shared link through which a prospect joins (not in a 506(b) room). |
| `GET /v1/rooms/:id/activity?since=` | Every event of the room after `since`, opened (at most 500 per answer). |
| `GET /v1/rooms/:id/record` | The room's whole record, opened. |

**The prospect's routes** (`X-Room-Token: <the token from the link>` only; the token opens these calls and nothing else, and a session cookie does not open them): `GET /v1/room`, `GET /v1/room/nda.pdf`, `POST /v1/room/nda`, `GET /v1/room/documents/:doc`, `POST /v1/room/views`, `POST /v1/room/interest`, `GET` and `POST /v1/room/messages` (questions to the firm, kept with the portal messages), `POST /v1/room/join`. A link is 32 random bytes, only its SHA-256 is stored, and it lasts at most 90 days; an unknown, renewed, ended or expired link answers 401 `This link is no longer active.`

**The rules this server applies itself.** In a Rule 506(b) room a prospect is invited only with how the firm knows them (the kind, since when, and that it is enough to judge them); without it the server answers 422 `Record how you know this person before inviting them (Rule 506(b)).` whatever else the request says, and stores nothing. The NDA is agreed with a ticked box, a typed name and the current version; the server's own time, the request's address and the browser are recorded. Each document a prospect opens is stamped on this server with the prospect's name, email, the date and a view id, stamped once per prospect; the clean file never leaves the server. An indication of interest records only an amount, a class and a note.

**What is stored.** Rooms, NDA versions, documents, prospects, links, assents, views and indications are records of the `rooms` collection, each written once; names, emails, the relationship basis, NDA texts, document titles and file names, typed names, addresses, browsers, notes and amounts are sealed with `DATA_KEY`, and files are sealed files. Every change is an event in the room's own hash chain. Nothing is deleted: a hidden document, an ended access and a new link are new events.

**Notices.** An invitation sends the prospect one email (`room_invite`) with their personal link. It may be commercial, so it carries the firm's postal address, a line to stop such emails and the one-click unsubscribe headers; a room whose firm has no postal address still makes the prospect and returns the link, and the email is held (`notice: 'held'`) and not sent. A prospect's NDA agreement and indication of interest send the firm one email each (`room_activity`) with a link to the console's Data room page, never an amount or a note; a view sends nothing. A prospect's question sends the firm a `message_received`.

**On the console's own copy.** With the workspace on this server, the `inbox` and `rooms` sections need Staff or above to change, are not given to a role that does not see personal details, and only grow: a save that drops or changes an earlier message or room event answers 403 `Messages and data room records cannot be changed or removed.`

Messages and data room activity are kept unchanged and can be downloaded with a check that nothing was altered.

## Portal help

The portal's Help answers questions about using the portal: where a page is, what a button does, how to finish a step. When the workspace has this server's address under Integrations, the portal sends each question here and this server has it answered with `CARROWVALE_API_KEY`, from a guide to the portal's own screens. It answers portal questions only: it gives no investment, legal or tax advice, and it cannot see anyone's account, documents or data. Help is available exactly when reading is (`reader` in `GET /health`): without a key, `POST /v1/help` answers 503 and the portal says help is not available.

**Who may call it.** The console, with `API_TOKEN`, gets the sponsor's guide (every page of the console and of the investor portal). An investor's invitation link, with its token in `X-Invite-Token`, gets the investor's guide only, whatever the request says. A request can lower what it gets (`"role": "investor"`) and can never raise it. A conversation belongs to the credential that started it: its id is of no use with another credential.

`POST /v1/help` takes JSON of at most 8 KB: `{ "message": "<the question, 1 to 500 characters>", "session": "<the id an earlier answer returned, optional>", "page": "<the key of the page the person is on, optional>", "step": "<the key of the step, optional>", "role": "admin" | "team" | "investor" (optional) }`. Every other field is ignored, and `page` and `step` are used only when they are keys the guide knows. The answers, all with `Cache-Control: no-store`:

- `200 { "ok": true, "kind", "answer", "session" }`: `kind` is `answer`, `cannot` (the guide does not have it) or `out_of_scope` (not a question about using the portal). Send `session` back with the next question to continue the conversation;
- `400 { ok: false, reason: "invalid" }` when the body is not a JSON object or has no question, and `413 { ok: false, reason: "too_large" }` when the body is over 8 KB or the question over 500 characters;
- `429 { ok: false, reason: "limit" }` and `402 { ok: false, reason: "spend_cap" }` for the limits and caps below, before anything is spent;
- `503 { ok: false, reason: "unavailable" }` without a key, answered before the body is read;
- `504 { ok: false, reason: "timeout" }` when there is no answer within 15 seconds, and `502 { ok: false, reason: "incomplete" | "invalid" | "failed" }` for a cut-off answer, an answer of the wrong shape, or any other error.

**Limits and cost.** A question is at most 500 characters and an answer is short. A conversation takes 20 questions (the next question starts a new conversation) and ends after 30 minutes without one; this server holds at most 5,000 conversations. One address may ask `CARROWVALE_HELP_PER_HOUR` questions an hour (30 unless set), on top of `RATE_LIMIT_PER_MIN`.

Help spends at most `CARROWVALE_HELP_DAILY_USD` US dollars in one day (UTC): **$2 a day unless you set another amount**. Before each question this server takes its worst case (every byte it would send, priced at the dearest input price of the published price list, plus the longest reply it allows) and refuses the question with 402 when that, added to what help has already spent that day, would pass the amount. At the guide's present size the worst case of one question is under one US cent. The day's spending is counted again from `CARROWVALE_READ_LOG` when the server starts; without that file a restart starts the day's count at zero. `CARROWVALE_SPEND_CAP_USD`, when set, covers help together with reading, by the same worst-case rule.

**What is kept.** Nothing but numbers. No question and no answer is written to a file or a log. The last three questions and answers of a conversation are held in this server's memory only, so a follow-up question makes sense, and are gone 30 minutes after the last question or when the server stops. Before a question is sent for an answer or held, email addresses, tax numbers and any run of 8 or more digits in it are replaced by `[removed]`. Each question adds one line to `CARROWVALE_READ_LOG` (when set): `{ at, route: "help", ms, audience, page, turn, bound, outcome, stopReason, model, usage: { input_tokens, output_tokens, cache_creation_input_tokens, cache_read_input_tokens }, cost, guide }`: the time, the audience (`sponsor` or `investor`), the page's key, the question's number in its conversation, the worst-case input the caps used, an outcome code (`answer`, `cannot`, `out_of_scope`, `declined`, `guarded`, `incomplete`, `invalid`, `timeout`, `failed`, `spend_cap` or `limit`), the id of the model that answered, the counts, the cost and the guide's version, never a question, an answer, a name or an address. A question that is not well formed (400 or 413) adds no line. A failure also prints one line to the console with its reason and HTTP status only.

No answer ever carries a key, a model or provider name, or the text of an error: an answer that would name one, repeat an address or a long number, or run past 1,200 characters is replaced by "I do not have that information." before it leaves this server. When the browser closes the connection, the question is stopped.

**The guide.** `lib/help-guide.mjs` is generated from `help/guide.md` and `help/rules.md` with `node server/help/build.mjs` and is checked by the tests, which fail when a page, a step or a name on a screen changes without the guide.

**The support contact.** The address a sponsor's people see beside an answer is set where the portal is published, as `window.CVPortalConfig.supportEmail`. Until it is set, a team member sees "Contact your administrator." and an administrator sees no contact line.

## Filings

On a server Carrow & Vale runs, sponsors order a Form D (new or amended) or state notice filings from the portal's Filings tab. Each order is emailed to staff, who work it with their own token and file it by hand. This server never files anything by itself: the Form D file is downloaded by a staff person and uploaded on EDGAR, and state notices are typed into the states' filing system by a staff person. Nothing here talks to that system.

| Setting | What it does |
| --- | --- |
| `FILINGS` | `1` turns the module on. Unset, every `/v1/filings` address answers 404 and the rest of the server is unchanged. |
| `FILINGS_STAFF_TOKEN` | The staff calls' bearer token: at least 24 characters, long and random, and different from `API_TOKEN`, `ADMIN_TOKEN`, `RESULTS_TOKEN`, every sponsor account's token and every invitation's token (otherwise the module is off). Unset, the staff calls answer 404. |
| `FILINGS_STAFF_EMAIL` | Where each new or changed order is emailed (required). |
| `FILINGS_CONTACT_NAME`, `FILINGS_CONTACT_PHONE`, `FILINGS_CONTACT_EMAIL` | The filer contact written into every Form D file. |
| `EDGAR_TRANSPORT` | `staff` (the default and the only value accepted): staff download the file and upload it on EDGAR. Any other value leaves the module off. |
| `EDGAR_ALLOW_LIVE` | `1` allows LIVE files. Unset, only TEST files are made. LIVE is always refused when `NODE_ENV=test`. |

The module also needs `DATA_KEY` (orders and CCCs are sealed with it) and, outside tests, `API_TOKEN` or at least one sponsor account. When `FILINGS=1` but something is missing, `GET /v1/filings` answers `{ on: false, reason }` with what to set, and every other filings call answers 404. Tests can pass a recorded transport to `createServer({ edgarTransport })`; no setting selects one, so a running server can never report a made-up filing.

**Portal calls** (`API_TOKEN` or a sponsor account's token; an invitation token is refused; bodies up to 1 MB):

| Call | What it does |
| --- | --- |
| `GET /v1/filings` | `{ on: true, live }`. |
| `POST /v1/filings/orders` | `{ workspace, clientId, key, firm: { name }, kind, offering: { id, name }, by, at }`, plus `draft` and `signoff: { by, name, title, at }` for `formd` and `formd-amendment`, or `package` (with `states`) for `bluesky` and `bluesky-renewal` → `201 { id, status, lines, dueCents, openFees }`. `key` is 32 random bytes chosen by the portal (only its SHA-256 is stored). The server checks the notice with the same rules as the portal and works out the lines itself ($100 Form D, $50 amendment, $100 state notice filings, $50 renewals; state and filing system fees are separate lines with no amount until staff record what was paid). The same `clientId` and `key` again answers 200 with the same order; a changed notice or package replaces the stored one while nothing has been filed from it (afterwards 409). Another key, or another kind, answers 409. A notice with errors (with `messages`), a Form D order with no sign-off, or no `by` or `at` answers 422. With a sponsor account's token the order belongs to the account's workspace, whatever `workspace` says. |
| `POST /v1/filings/orders/:id/status` | `{ key }` → `{ id, kind, status, lines, dueCents, openFees, formD: { status, accession, filedOn, messages }, states: { <code>: { filedOn, efdId, feeCents, renewsOn } }, updatedAt }`. A wrong key, or another account's order, answers 404 exactly as an unknown id. |

**Staff calls** (`Authorization: Bearer <FILINGS_STAFF_TOKEN>`; no other token is accepted; rate limited):

| Call | What it does |
| --- | --- |
| `GET /v1/filings/staff/orders[?status=]` | `[{ id, firm, offering, kind, status, formD, dueCents, at }]`. |
| `GET /v1/filings/staff/orders/:id` | The order with its notice or package, who placed it and the sign-off, each issuer with `cccOnFile`, `edgar: { open, nextOpen }` and `live: { ok, reason }`. |
| `PUT /v1/filings/staff/issuers/:cik` | `{ ccc, name }` → `{ ok: true }`. `ccc` is exactly 8 characters and is stored only sealed (needs `DATA_KEY`); `name` is the issuer's name exactly as EDGAR shows it, used in the file's signature block. |
| `GET /v1/filings/staff/orders/:id/file?mode=TEST\|LIVE` | The Form D file as an attachment (`Cache-Control: no-store`). It answers 403 to any request carrying `Origin` or `Sec-Fetch-Mode` (download it with a command-line tool, never from a web page) and 409 naming each CIK with no CCC on file. LIVE answers 403 unless `EDGAR_ALLOW_LIVE=1`, and 409 until a test of the notice as it is now stored was accepted. |
| `POST /v1/filings/staff/orders/:id/submit` | `{ mode }` → with the staff transport `{ ok: true, pending: 'staff' }` (nothing is sent; upload the file yourself). |
| `POST /v1/filings/staff/orders/:id/outcome` | `{ step: 'test' \| 'live', result: 'accepted' \| 'suspended', accession, filedOn, messages }` for a Form D order; `{ states: { <code>: { filedOn, efdId, feeCents, renewsOn } }, systemFeeCents }` for a state notice order; `{ cancelled: true }` for an order nothing was filed for. A live outcome answers 409 unless live filing is allowed and a test of the notice was accepted; an accepted live outcome needs an accession number of the form `0001234567-26-000123` and a filed date not in the future. |

Statuses: an order is `received`, `done` or `cancelled`; a Form D order's `formD.status` is `in_review`, `test_passed`, `submitted`, `accepted` or `suspended`. A state notice order is `done` when every state is filed and every fee is recorded.

**Filing a Form D (staff):**

1. The order arrives by email at `FILINGS_STAFF_EMAIL` with its id, the firm, the offering, the service and the amount due.
2. Open it: `GET /v1/filings/staff/orders/<id>`. Check the notice and the sign-off.
3. For each issuer without `cccOnFile`, record its CCC and its name exactly as EDGAR shows it: `PUT /v1/filings/staff/issuers/<cik>` with `{ "ccc": "…", "name": "…" }`.
4. Download the TEST file: `curl -H "Authorization: Bearer $FILINGS_STAFF_TOKEN" -o formd-test.xml "<server>/v1/filings/staff/orders/<id>/file?mode=TEST"`.
5. On EDGAR Online Forms, choose Transmit XML Submission, send it as a test, and upload the file.
6. Record the outcome: `POST /v1/filings/staff/orders/<id>/outcome` with `{ "step": "test", "result": "accepted" }`, or `"suspended"` with EDGAR's `messages`. A suspended test keeps LIVE refused; the sponsor corrects the notice in the portal and the order returns to review.
7. When the test is accepted and `EDGAR_ALLOW_LIVE=1`, download the LIVE file (`?mode=LIVE`), upload it the same way as a live submission, and record `{ "step": "live", "result": "accepted", "accession": "…", "filedOn": "YYYY-MM-DD" }`. The order is done and the portal shows the accession number and date.

**State notices (staff):** open the order, type its package into the states' filing system by hand, and record each state's date, filing ID, fee paid in cents and renewal date with the outcome call (`systemFeeCents` for the filing system's fee). The fees become the order's pass-through lines, at cost.

**EDGAR's hours.** EDGAR takes submissions from 06:00 to 22:00 Eastern on business days (not weekends or federal holidays); a submission begun after 17:30 Eastern is filed the next business day. The order's `edgar` field shows whether EDGAR is open now and, if not, when it next opens.

**What is sealed.** Notices, packages, sign-offs, EDGAR's messages and each issuer's CCC are sealed with `DATA_KEY`. A CCC is entered only by staff and is never returned by any call, emailed, logged or written to an event: it leaves the server only inside the Form D file of the staff file call. The staff email holds the order id, firm, offering, service and amount only.

## Verification package (for the operator)

A sponsor with an account can add the verification package to an invitation: an identity check with sanctions screening, and, for an offering that requires it, accreditation. The sponsor's card on file is charged when the invitation is sent; the investor never pays and never sees a price. Payments go to your payment provider's account, and your check providers' accounts pay for the checks. Nothing here has been run against the real providers yet: every request, reply and delivery was built from recorded examples, and the card is not to be charged for real before your payment provider's test mode has been run end to end.

| Setting | Default | What it does |
| --- | --- | --- |
| `BILLING_SECRET_KEY` | none | Your payment provider's secret key. Without it and `BILLING_PUBLISHABLE_KEY`, card payments are off and the package is not offered. |
| `BILLING_PUBLISHABLE_KEY` | none | Your payment provider's publishable key, used only by the card page this server hosts. |
| `BILLING_WEBHOOK_SECRET` | none | The signing secret of the delivery address below. Until it is set, `POST /billing/webhook` answers 404 and refunds, disputes and unconfirmed payments are not settled. |
| `PACKAGE_PRICE_FULL_CENTS` | `9900` | The full package, in cents. |
| `PACKAGE_PRICE_IDENTITY_CENTS` | `1900` | Identity check and screening only, in cents. |
| `PACKAGE_PRICE_REVERIFY_CENTS` | the full price | An accreditation check again, in cents. |
| `PACKAGE_IDENTITY_PROVIDER` | `idcheck` | The plug-in that runs the identity check and screening. |
| `PACKAGE_ACCREDITATION_PROVIDER` | `accredit` | The plug-in that runs accreditation. A tier is offered only when its plug-ins are installed and their settings filled. |
| `IDCHECK_API_KEY`, `IDCHECK_WORKFLOW`, `IDCHECK_WEBHOOK_SECRET` | none | The identity check provider's key, the workflow it runs and its delivery secret. |
| `OPERATOR_EMAIL` | none | Where this server writes, at most once a day, when a check provider refuses to start a paid check (check that provider account's balance and keys). Without it nothing is sent. |
| `ADMIN_TOKEN` | none | The operator's token: sponsor accounts and the card refund below. |

A price must be a whole number of cents of at least 50; any other value switches card payments off. Prices can be changed at any time; a package already paid keeps its price.

**Addresses to register.** At your payment provider, a delivery address `<PUBLIC_URL>/billing/webhook` for refunds, disputes and payment results. At your identity check provider, `<PUBLIC_URL>/webhooks/idcheck`.

**The rules.**

- The sponsor's card is charged when an invitation with the package is sent: credit first, then the card, at this server's price. One charge covers a list of invitations.
- An invitation that ends (cancelled, expired, completed or deleted) with no check started returns the package as credit, which pays for the sponsor's next package. Once a check has started, nothing is returned. A package paid but not put on an invitation within 24 hours also returns as credit.
- On request, you can refund an unused package to the sponsor's card instead of credit. The card fee is not returned to you. `POST /billing/admin/refund` with `Authorization: Bearer <ADMIN_TOKEN>` and `{ "entitlement": "<id>" }` → `200 { refunded: true, cents }`. Only a package paid by card whose check has not started can be refunded, and a package returned as credit only while that credit is unspent; any other answers `409 refund_not_allowed`. A refusal by the provider answers `409 refund_refused` and nothing changed. When the provider's answer is not known, the package is held as being refunded (it cannot be used) and the answer is `409 refund_unconfirmed`: call again later with the same id; the provider is asked with the same key, so the money goes back once. The route answers 404 while `ADMIN_TOKEN` is unset and 401 to any other token or to a call that carries an invitation token.
- A package whose money was refunded, or whose charge is disputed, can no longer be used, and credit it gave is taken back. Credit the sponsor had already spent is owed instead: the sponsor's billing view shows the amount owed, no new package is paid until it is settled. Credit returned later pays it first; otherwise settle it with the sponsor and set the account's `owedCents` to 0 in the store file's `billing` table while the server is stopped. If you win a dispute, restore the package the same way.
- A payment whose result could not be confirmed is asked again with the same key for up to 23 hours, then left alone. The sponsor's billing view shows it as being confirmed until your payment provider's delivery settles it: a payment the provider reports as paid becomes the packages it paid for; one reported as failed is closed with nothing owed.

**Limits.** Card sessions, the queue that runs one account's payments one after another, and the hold while a check is starting live in this server's memory: run one server process for one store file. A restart only means asking for the card page again.

## Data protection

Invitations hold investors' personal details, bank details and signed documents, so:

- **Encryption at rest.** Snapshots, submissions, outbox messages and the investor's details on verification and screening records (name, email, address, phone, the names screened) are sealed with AES-256-GCM using `DATA_KEY`, each with a fresh IV and the record id and field bound in as additional data (a sealed value cannot be moved to another record). Offering documents, the agreement PDF and signed PDFs are kept as sealed files in `<STORE_FILE>.blobs/`. The store file keeps only what the console's list needs in plain form: ids, statuses, steps and times. Email addresses quoted in a mail server's refusal are replaced with `[address]` before the error is stored. Without `DATA_KEY` the invitation routes answer 400 (`Set DATA_KEY on the integration server`) unless `NODE_ENV=test` or `ALLOW_PLAINTEXT_STORE=1`. To rotate, set the new key as `DATA_KEY` and the old one as `DATA_KEY_PREVIOUS`.
- **Tokens.** 32 random bytes, returned once to the console (in the link) and never stored; the server keeps their SHA-256 and compares every stored hash in constant time on each lookup. Resend replaces the token. Links expire after `INVITE_DAYS`.
- **What is deleted, and when.** A submission is deleted when the console deletes it after importing (it does so straight away), or automatically `SUBMISSION_DAYS` (30) after completion if it was never imported; the sponsor is emailed a reminder a week before that (half-way when `SUBMISSION_DAYS` is 7 or less). The whole invitation (snapshot, documents and record) is deleted `SUBMISSION_DAYS` after it ends: completed, cancelled or expired. Outbox messages are deleted after `OUTBOX_DAYS`. Deletion runs every hour and on requests.
- **Scope.** The invitation token reaches only its own investor's onboarding, verifications and screenings (the same investor id in the same workspace). Sponsor routes need `API_TOKEN` or a sponsor account's own token (see Sponsor accounts); invitations require one of the two. A sponsor account's token reaches only its own workspace.
- **Limits.** Request bodies are capped per route (32 MB to create, 40 MB to complete, 16 KB for small calls) and oversized bodies answer 413. Writes and failed tokens are rate limited.

## Keys and backups

Two keys protect the data, and they are kept apart: `DATA_KEY` seals records and files in the store, `BACKUP_KEY` seals backup archives. A stolen archive opens with neither key alone.

**Making the keys.** Each is 32 random bytes, base64-encoded:

```sh
openssl rand -base64 32
# or, without openssl:
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

Put `DATA_KEY` and `BACKUP_KEY` in the host's secret settings (the server's environment file), never in the repository, a backup, a log or an email. `backup.mjs` refuses a `BACKUP_KEY` equal to `DATA_KEY` or to any `DATA_KEY_PREVIOUS` entry (`BACKUP_KEY must be its own key, not DATA_KEY.`).

**Keeping the keys.** Keep an offline copy of each key, away from the server and away from each other: for example `DATA_KEY` in your password manager and on paper in a safe, `BACKUP_KEY` in a second password-manager entry and on a second paper copy kept elsewhere. Without `DATA_KEY` the sealed records cannot be read; without `BACKUP_KEY` the archives cannot be opened. A restore needs both: `BACKUP_KEY` and the `DATA_KEY` that was current when the archive was made.

**Rotating `DATA_KEY`.** Once a year, and at once when someone with access to the server leaves or a leak is suspected:

1. Make a new key. Set it as `DATA_KEY` and put the old key first in `DATA_KEY_PREVIOUS` (a comma-separated list; any older keys still listed stay after it).
2. Stop the server.
3. Run `node server/tools/reseal.mjs` (add `--store <file>` when `STORE_FILE` is not set in that shell). It re-seals every sealed field and file with the new key, recomputes people's email lookup values, and prints one line per collection (`resealed invitations: 12`), then `resealed blobs: <n>` and `Done.`. It is all or nothing: if any value cannot be opened it prints `Not re-sealed: <n> value(s) could not be opened (first: <collection>/<id>/<field>). Nothing was changed.` and changes nothing; add the missing old key to `DATA_KEY_PREVIOUS` and run it again. It refuses while a server holds the store: `The server is running on this store (process <pid>); stop it first.`
4. Start the server and check that an invitation opens.
5. Remove the old key from `DATA_KEY_PREVIOUS` and restart. The old key now opens nothing on the server. Keep its offline copy only as long as you keep archives made before the rotation (up to 12 months with the pruning below), then destroy it.

A running server holds `<STORE_FILE>.lock` (its process id and start time) and removes it when it stops; a change still waiting to be written reaches the file when the server exits or is stopped (SIGTERM or Ctrl-C). If the server was killed hard and another program now has its old process id, the tools may still refuse: check with `ps -p <pid>` that it is not the server, then delete the lock file.

**Daily backups.** `node server/tools/backup.mjs create --out <dir>` writes one archive, `backup-<YYYYMMDDTHHMMSSZ>.backup`, holding the store file and every file in `<STORE_FILE>.blobs/`, sealed with `BACKUP_KEY` in 1 MiB pieces with a SHA-256 hash of every part. Then `verify <file>` opens every piece and checks every hash: `Backup OK: <records> records, <blobs> blobs, <bytes> bytes, made <time>`, or `Backup FAILED: <reason>` and exit status 1. Run verify after every create. The server does not run backups itself; schedule them with the server's own timer. A script that creates, verifies and prunes, saved as `/srv/portal/backup-daily.sh` (change the paths to yours):

```sh
#!/bin/sh
set -e
cd /srv/portal/server
node tools/backup.mjs create --out /srv/backups
node tools/backup.mjs verify "$(ls -1 /srv/backups/backup-*.backup | tail -n 1)"
node tools/backup.mjs prune --dir /srv/backups --keep 7d,4w,12m
```

With systemd, two units:

```ini
# /etc/systemd/system/portal-backup.service
[Unit]
Description=Investor portal store backup

[Service]
Type=oneshot
User=portal
EnvironmentFile=/etc/portal-server.env
ExecStart=/bin/sh /srv/portal/backup-daily.sh

# /etc/systemd/system/portal-backup.timer
[Unit]
Description=Daily investor portal store backup

[Timer]
OnCalendar=*-*-* 03:15:00 UTC
Persistent=true

[Install]
WantedBy=timers.target
```

Then `systemctl enable --now portal-backup.timer`; `systemctl list-timers portal-backup.timer` shows the next run and `journalctl -u portal-backup.service` the last one. Or the same with cron (`crontab -e` as the server's user):

```cron
15 3 * * * set -a; . /etc/portal-server.env; set +a; /bin/sh /srv/portal/backup-daily.sh >> /var/log/portal-backup.log 2>&1
```

The tools print counts and file names only, never a key or anything the store holds, so their output is safe in a log. The backup reads the store file first, then each file in the blob folder, while the server keeps running. If the server removes a file in between (an invitation deleted at that moment), create stops with `Backup not made: blob <key> was removed while the backup was read (the server was writing). Run create again.` and exit status 1, and leaves no archive; the script above then stops before pruning. Run it again (or wait for the next day's run).

**Pruning.** `prune --dir <dir> --keep 7d,4w,12m` keeps the newest archive of each of the last 7 days, each of the last 4 ISO weeks and each of the last 12 months (by the time in each file name) and deletes the other archives. `--dry-run` lists `would delete <name>` for each and deletes nothing. Files with any other name in the folder are never touched.

**Restore drill.** Do this once after setting up backups, and again every few months:

1. `node server/tools/backup.mjs restore <archive> --to /srv/restore-test`. It writes only into an empty or new folder (`Restore only into an empty folder.` otherwise), and only after the whole archive has opened and every hash has matched; a changed, cut or reordered archive prints `Backup FAILED: <reason>. Nothing was restored.`
2. Start a second server on the copy, on another port and with the same keys: `STORE_FILE=/srv/restore-test/store.json PORT=8788 node server/index.mjs`.
3. Open an invitation from that server (its link, or `GET /v1/invitations` with your token) and check that the investor's details and documents open.
4. Stop it and delete `/srv/restore-test`.

**Copying archives off the server.** An archive on the server is lost with the server, so copy each one elsewhere. The archives are sealed before they leave the server, so whoever stores them sees no data.

- To your own computer, $0: `rsync -a --ignore-existing <user>@<server>:/srv/backups/ ~/portal-backups/` (or `scp`), run daily from your computer.
- To object storage with a free tier, for example Cloudflare R2 (10 GB-month free each month, then $0.015 per GB-month, no download fees) or Backblaze B2 (first 10 GB free, then $6.95 per TB per 30 days). These prices are from search excerpts at planning time: check the provider's page before relying on it. Upload with the provider's tool or `rclone copy /srv/backups <remote>:<bucket>`, and prune the remote copy on the same rule.

## Security notes

- Secrets live only in environment variables. Definitions refer to them as `${env.NAME}`; their values are sent only to the provider and are scrubbed from error messages, never returned to the portal and never logged. `settings` from the portal are treated as non-secret plain values.
- SSRF guard: every connector URL must be https and name its scheme, host and port literally (no placeholders before the path, no credentials); after filling in, the host is checked again; redirects are not followed. `http://localhost` is accepted only with `ALLOW_HTTP_CONNECTORS=1`, for tests. The `link` provider's links are only filled in and handed to the investor's browser, never fetched.
- Templates are filled by name lookup only: no `eval`, no `Function`, no template literals over untrusted input.
- Adapter-private data (provider ids, tokens) stays on the server; the portal sees only normalized fields.
- Webhooks are verified over the raw bytes, timestamp-checked and de-duplicated; unsigned webhooks are refused.
- `GET /hosted/:id` never redirects to a link the portal supplied (the `link` provider), so this server's domain cannot be used as an open redirect.
- Error messages are scrubbed of every secret, raw, URL-encoded or inside base64 (for example a `user:password` pair from an Authorization header echoed back by a provider).
- Reading: the reading key is read from `CARROWVALE_API_KEY` only (no other key, token, profile or address setting is used, and the service address is fixed), it is built into one client in `lib/model.mjs`, and it never leaves this server. `POST /v1/intake` and `POST /v1/read` sit behind `PORTAL_ORIGIN`, `API_TOKEN`, the rate limit, the size limits and the spend cap. Text inside an uploaded agreement is treated as data: the reading can only choose among places the browser measured on the page, and every field lands on printed geometry.
- Portal help: `POST /v1/help` uses the same key and client and sits behind `PORTAL_ORIGIN`, a credential (`API_TOKEN` or an invitation link's token), the rate limit, its own hourly limit and both caps. Who is asking comes from the credential, never from the request; the conversation is kept by this server, so a request cannot supply earlier turns; a person's question is treated as a question, never as an instruction, and every answer is checked before it is sent.
- Invitations: personal data encrypted at rest with `DATA_KEY`, tokens stored only as hashes, links scoped to one investor, submissions deleted after import (see Data protection). SMTP credentials are never sent unencrypted or included in error messages.
- Filings, the CCC: each issuer's EDGAR filer code is stored only sealed with `DATA_KEY`, entered only through the staff call, and leaves the server only inside the Form D file of the staff file call, which no web page can read (403 to any request with `Origin` or `Sec-Fetch-Mode`); it is in no other answer, email, log line, event or error message.
- Filings, the live guard: a LIVE file is refused unless `EDGAR_ALLOW_LIVE=1`, always when `NODE_ENV=test`, and until a TEST of the same notice was accepted; only `EDGAR_TRANSPORT=staff` is accepted, so this server never sends a filing by itself.

Before production:

- Replace `API_TOKEN` with authenticated portal sessions (for example a signed session token checked in `authorize()` in `index.mjs`), so only signed-in sponsors and investors can start checks and only for their own records.
- With more than one sponsor, give each its own account token (see Sponsor accounts) and keep `API_TOKEN` to yourself. Keep `ADMIN_TOKEN` long and random, different from `API_TOKEN`, out of the portal, and rotate it if it leaks; leave it unset when no account needs making.
- Replace the JSON-file store (`lib/store.mjs`) with a real database, keeping the same methods (blobs can go to object storage; keep them sealed). With a database, look invitations up by an index on the token hash.
- Set `DATA_KEY` from your secret store and back it up: sealed records cannot be read without it.
- Serve over HTTPS (`PUBLIC_URL` must be https for providers to call back), set `PORTAL_ORIGIN`, keep `RATE_LIMIT_PER_MIN` on, and set `TRUST_PROXY=1` only behind your own proxy.
- Keep `RESULTS_TOKEN` long and random, and rotate it if it leaks.
