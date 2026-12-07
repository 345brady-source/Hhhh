# Live email run (plan 13-10, Task 3)

Live email stays **"Live sending: To be confirmed"** until every check at the end of this page passes. Nothing here is
called working before the owner has opened the messages on his iPhone.

## What is already built and proven (against stand-ins on one machine, no real email sent)

- Every client path without a server is honest: EMAILS HONEST (8) at 390x844 and 1280x800, in the reference gate.
- The server's messages equal the console's previews: EMAILS PARITY (3), in the reference gate.
- `send-each.mjs --dry-run`: the real integration server, with the provider and mail relay stand-ins, sent 18 of 18
  (6 kinds x 3 addresses), each from the firm's own address, and the 6 possibly commercial ones carry the one-click stop
  headers.

What has **not** been proven: delivery to a real inbox, SPF/DKIM/DMARC results, spam placement, the look on a real phone,
and the provider's real API (the adapter follows its published documentation; the stand-in is built from the same).

## The owner's steps

Costs (from 13-RESEARCH.md section 3.2, to be re-checked on the vendor's page before paying):

| Option | About, at 12,000 messages a month | Notes |
|---|---|---|
| Amazon SES (the default, built) | $1.20-1.92 a month, pay per use, no minimum | the adapter `MAIL_PROVIDER=ses` is built |
| Postmark (fallback if AWS refuses production access) | $15-19 a month | **not built**: sending works through its SMTP relay (`MAIL_PROVIDER=smtp`), but its domain setup and delivery events need a new adapter (a plan of its own); owner's choice |
| ZeptoMail | $2.50-5 a month | not built |
| The sponsor's own mailbox | $0 | no bounce reports |

1. Create the AWS account. In the SES console of one region, request **production access** for transactional email
   sent on behalf of investment sponsors to their own investors (invitations, notices, capital calls, signature
   requests). Until it is granted, SES sends only to addresses verified in the account.
2. Pick a **test domain you control**. On the deployed integration server's console, Settings, then Integrations,
   "Email sending": enter the "From address" (for example notices@<your test domain>), choose "Set up", add the DNS records
   shown where the domain's DNS is managed, then choose "Check" until it says "Ready".
3. Put these settings on the deployed server yourself (its hosting settings page), **never in a chat or a file**:
   `MAIL_PROVIDER=ses`, `SES_REGION`, `SES_ACCESS_KEY_ID`, `SES_SECRET_ACCESS_KEY`, `SMTP_HOST` (the region's SES SMTP
   endpoint), `SMTP_PORT=587`, `SMTP_USER`, `SMTP_PASS` (the SES SMTP credentials), `SES_CONFIGURATION_SET`,
   `MAIL_EVENTS_TOPIC_ARN`, and subscribe `<PUBLIC_URL>/v1/mail/events` (https) to that topic. Do **not** set `MAIL_LIVE`.
4. Tell the orchestrator three test inboxes: one Gmail, one Outlook.com, one iCloud. Put the server's access token (the
   sponsor account's token for that workspace) into the orchestrator's shell as `SEND_EACH_TOKEN`, never into a chat or a
   file.

## The orchestrator's command

```
export SEND_EACH_TOKEN=...   # typed in the shell by the owner, never written down
node .planning/phases/13-email-overhaul/live/send-each.mjs --server https://<the deployed server> \
  --workspace <the workspace id> --to <gmail>,<outlook>,<icloud> \
  --portal https://<the portal page on PORTAL_ORIGIN> --postal "<the firm's postal address>" [--firm "<the firm's name>"]
```

It sends 18 messages (to each inbox: invitation, invitation-new, notice-quarterly, notice-news, capital-call,
esign-request) and prints one line per message: the kind, the address with its local part masked, and the server's
status; the last line is `SEND EACH: <n> sent of 18`. It never prints the token or a full address. `--portal` and
`--postal` are needed because the server's public firm answer carries neither; `--firm` is needed only when the server
holds no firm for the workspace (the command says so).

## What passes (all of it, failures recorded first)

1. Every line says `sent`, and `SEND EACH: 18 sent of 18`.
2. In each of the three inboxes, all six messages arrived in the **inbox**, not spam or junk.
3. Gmail, "Show original" on each message: **SPF PASS, DKIM PASS, DMARC PASS** for the test domain. The same headers read
   in Outlook.com and iCloud (Authentication-Results: spf=pass, dkim=pass, dmarc=pass).
4. The owner opens each message on his **iPhone**: it shows his firm's name only (no other company's name anywhere), and
   it reads clearly on the phone.
5. The offering-news message's stop link works once (the page says it is done), and a second offering-news run to that
   inbox is not sent (its line says `unsubscribed`).

Only when all of that is true: set `MAIL_LIVE=1` on the server. The Integrations page then shows "Ready" without "Live
sending: To be confirmed". Otherwise live email stays "To be confirmed", with the reason recorded.

## If AWS refuses production access

Record the refusal. The options are in the table above; the choice is the owner's. Postmark is the documented fallback
(about $15-19 a month): its SMTP relay works with the current code (`MAIL_PROVIDER=smtp`), but per-sponsor domain setup
and delivery events through it need an adapter that is not built yet.
