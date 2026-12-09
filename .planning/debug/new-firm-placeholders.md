# New firm keeps the template's contact (investors@newclient.com)

Investigation only, no product code changed. Base: origin/wip/19-integ-w12-cand 548e58e2.
Driven on the served product (server/index.mjs with SERVE_PORTAL=1, no SMTP so mail lands in GET /v1/outbox,
Playwright Chromium): sign up in the browser form, two-step set-up, recovery codes, console, invite one investor,
open the invitation link as the investor. Script kept outside the repository (scratchpad drive.mjs + invite.mjs).

## Failure first

**A firm that reloads the page (or signs in elsewhere) between "Create my portal" and finishing two-step set-up is
saved with the template's contact.** Measured, same sign-up both times (firm "Harbor Pine Capital",
dana@harborpine.example):

| Saved tenant (GET /v1/workspace) | No reload | Reload on the two-step screen |
|---|---|---|
| support.email | investors@harborpine.example | **investors@newclient.com** |
| domain | investors.harborpine.example | **investors.newclient.com** |
| support.phone / hours / disclaimer | '' / '' / '' | '' / '' / '' |
| name / legalName | Harbor Pine Capital / Harbor Pine Capital, LLC | same |
| support.team | Investor Relations | Investor Relations |
| ws.setup | { focus, edition: 'diy', createdAt } | **missing** |
| audit | ["Portal created"] | **[]** |

Cause: `diy.js:179` builds the firm's first workspace with `firstWorkspace()` (`diy.js:112-130`, which replaces
domain, email, phone, hours, disclaimer, legalName, shortName, colours, logo, onboarding, team, setup, audit) and hands
it to `NS.session.first()` (`session.js:290`), which keeps it **in memory only** until the session is full. After a
reload, `session.js:84-87` finds no stored workspace (404 'empty') and builds `NS.workspace.blank()`
(`workspace.js:195-210`), which is the template with only id, name, shortName, tagline, legalName, logo letters and
idPrefix replaced. `workspace.normalize` (`workspace.js:76-83`) then clears the template's phone, hours and disclaimer
for a self-serve firm, but not its email or domain. That is why the phase 17 fixture
(`server/test/fixtures/staff-invite-save.json`) shows email/domain from the template and phone/hours/disclaimer empty:
lib17 signs up through the API and opens the page, the same path.

What the investor then gets (reload case, measured):

Invitation email: `From: Harbor Pine Capital`, `Reply-To: investors@newclient.com`, subject "Harbor Pine Capital: set up
your investor account", text:

```
Dear Robin,

Harbor Pine Capital has invited you to set up your investor account.
...
This link is personal to you; please do not forward it. It expires on January 8, 2027.

Questions? Contact Investor Relations at investors@newclient.com.

--
Harbor Pine Capital, LLC
```

Investor portal (invitation link, step 1 of 8), the ESIGN consent and the footer:

```
Paper copies. You may ask for a paper copy of any document at any time, at no charge, from Investor Relations at investors@newclient.com.
...
Investor Relations
investors@newclient.com
© 2026 Harbor Pine Capital, LLC · Security
```

Without the reload the same places read investors@harborpine.example.

## 1. Which template values a firm keeps

Normal sign-up (`diy.js:112-130`) replaces: domain (investors.<email domain>), support.email (investors@<email domain>),
support.phone and hours (''), disclaimer (''), legalName, shortName, tagline (via blank), colours, logo, onboarding,
team, setup, audit. It keeps from the template: support.team "Investor Relations", portalName, signin headline/text,
font/radius/nav/appearance.

Note: the email and domain sign-up writes are derived from the sign-up email; the firm never typed them and they may not
exist (investors@harborpine.example). That is the behaviour the phase 6 fix chose, not a placeholder.

Reload path: keeps the template's email and domain; phone, hours and disclaimer are cleared by normalize
(`workspace.js:77-83`); name, shortName, legalName come from the firm name; setup and the "Portal created" audit entry
are lost.

## 2. Can the firm send and publish with placeholders

- Sending: yes once its email is confirmed. Measured: confirmed firm, invitation sent with the template Reply-To
  (above). Unconfirmed firm: the outbox stayed empty (no invitation sent), in both paths.
- On a server with sponsor accounts, mail is held until the firm's own sending domain is Ready (`mail.mjs:414-420`,
  `497-506`). That guards the From address only; the Reply-To and the "Questions?" line come from
  `tenant.support.email` (`invitations.js:323`, `545`; server `invitations.mjs:1381`), so the held messages still carry
  investors@newclient.com when released.
- Portal: the investor's onboarding and footer show it as soon as the invitation link is opened; no publish step is
  involved (`portal.js` footer; ESIGN consent text).

## 3. Existing guards, checklist and what the plans say

- Setup checklist: "Brand the investor portal" is complete only when `domain !== TEMPLATE.domain`,
  `support.email !== TEMPLATE.support.email` and (self-serve) a support phone is entered (`console.js:291`). So the
  reload firm and the normal firm both see the step as not done. It does not block sending.
- Studio publish guard: blocks publishing only for contrast/block failures (19-UI-SPEC line 324 "publish blocked while
  any guard fails", line 477 "Publish is blocked while any block fails"). Nothing about the contact.
- 19-UI-SPEC line 312 (O22): support team, email, phone, hours, disclosure "unchanged", "as today".
- Phase 13: Reply-To is "the firm's support address" (13-RESEARCH lines 148, 166); 13-01 prints/links it only when the
  address is plain. No check against the template.
- The requirement this breaks is already written: `.planning/debug/owner-walk-real-firm.md` "expected: an investor of a
  firm that signed up itself sees only what the firm entered or published; the Setup list tells the truth", with the
  fix recorded in phase 6 06-31-SUMMARY line 62 ("Sign-up starts them empty; ...") and the template lines "cleared on
  load" for old firms. The reload path bypasses that fix for the email and domain.
- PROJECT/ROADMAP/REQUIREMENTS: nothing on these placeholders (HELP-04 only asks for "a support contact").

## 4. Smallest fixes inside what is already required

1. When the server has no workspace yet and the sign-up's in-memory one is gone (`session.js:84-87`), build the first
   workspace the way sign-up does (`diy.js` firstWorkspace, from the Owner's email and firm name the server already
   returns in /v1/auth/me) instead of a bare `blank()`. This makes the reload path equal the normal path, and restores
   `setup` and the "Portal created" audit entry. Needs a check that reloads on the two-step screen.
2. For firms already saved this way: extend the existing self-serve clean-up in `workspace.normalize`
   (`workspace.js:77-83`, which already clears the template phone, hours and disclaimer) to the template email and
   domain, replaced by the sign-up values derived from the Owner's email. Same rule the phase 6 fix applied.

Not required by any plan or spec: blocking invitations or publishing until the firm types its own support email/phone.
The only existing signal is the checklist step. Out of scope here: `mobile/src/core/tenants.js:48-63` carries the same
template (not driven).
