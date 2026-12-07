// gate: browser
// last "EMAILS HONEST: PASS (parts run: 8)"
// Plan 13-10 (EM-05, EM-13, EM-14; 13-RESEARCH.md section 1.2, client paths C-01 to C-18): with no integration server and
// every connection refused (lib13 framedConsole, the sandboxed frame), every client path that would email reads honestly:
// what the screen says after the action holds emails.js SIMULATED, or the screen offers the sponsor's own email app (a
// mailto: link); no toast claims a send outside the simulated sentence (lib13 honest); no message text names a vendor or
// matches emails.js BANNED (lib13 noVendor); the sent-log entry the path leaves is 'simulated' or 'manual' and holds no
// personal link; the part makes zero requests and the policy refuses nothing. Each part runs at 390x844 with touch
// (Chromium with the iPhone profile; WebKit is not installed here) and at 1280x800.
//   invite     C-01 the invitation (dialog, the email app's draft, Mark as sent: one 'manual' entry, the link taken out);
//              C-02 the co-investor sign-in email (dialog, email app, Mark as sent: one 'manual' entry); C-03 adding the
//              co-investor claims no send
//   notices    C-06 quarterly report, C-07 new documents, C-08 custom message, and offering news (the tick, with the
//              firm's postal address): each toast 'Notice posted to N investor portals. Email to M investors (simulated
//              in this demo).' and M new 'simulated' entries of kind notice
//   calls      C-09 a capital call and C-10 its reminder (one investor paid): each toast holds the simulated sentence; one
//              'simulated' capital_call entry per investor of the call, one capital_call_reminder per unpaid investor
//   esign      C-11 send, C-12 remind, C-15 next signer and completion, C-13 void: each toast holds the simulated
//              sentence and never the short '(simulated).'; 'simulated' entries: requests 3, reminders 2, completed 2,
//              voided 1
//   tax        C-16 the tax-document notice: the Email link opens the sponsor's own email (mailto:); Copy claims no send;
//              no entry is left (13-07's log-noserver rule: the sponsor sends it from their own email)
//   accounts   C-17 'Forgot your password?' on portal.html and C-18 Team invitation and Resend: each toast is the
//              simulated sentence; no entry is left (no investor message: a team member, a sign-in reset)
//   sent-list  invitation, co-investor email, a notice, a capital call and an e-sign request in one frame: the Emails
//              page's Sent section lists every entry the steps made, with 13-09's status words ('Simulated in this
//              demo', 'Sent from your email app'), and one investor's Account record lists every entry for them; no
//              personal link in either
//   managed    index.html (managed, 1280x800 and 390x844): C-04 the activation preview ('Invitation') and C-05
//              'Reminder prepared for <email>. No email is sent in this demo.' are byte-identical to the base tree's
//              (P13_BASE, else P13_BASE_COMMIT, else SCRATCH/exec-13-10/base-commit.txt) and the C-05 toast is that
//              sentence exactly; the managed edition does not load emails.js
//   NODE_PATH=$(npm root -g) node emails-honest.js [--only invite,notices,...]
// The last line is "EMAILS HONEST: PASS (parts run: N)" or "EMAILS HONEST: FAIL (parts run: N) - <failed parts>".
const fs = require('fs');
const path = require('path');
const T = require('./lib13.js');
const L = T.L;
const L10 = T.L10;

const PHONE = {
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 3,
  isMobile: true,
  hasTouch: true,
  userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148'
};
L10.VIEW.phone = PHONE;
const DESKTOP = { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 };
const SIZES = ['phone', 'desktop'];
const ADDRESS = '1 Harbor Way, Boston, MA 02110';
const SIM = () => T.emails().SIMULATED;
// A token-shaped run (a 32-byte random value in base64url) and the personal-link routes of the portal.
const TOKEN_RE = /(?<![A-Za-z0-9_-])[A-Za-z0-9_-]{43}(?![A-Za-z0-9_-])/;
const LINK_ROUTES = /#(invite|co|taxdoc|unsubscribe|sign)-/;

// The plan's base commit for managed (written in step 0 of the plan).
if (!process.env.P13_BASE && !process.env.P13_BASE_COMMIT) {
  const f = path.join(L.SCRATCH, 'exec-13-10', 'base-commit.txt');
  if (fs.existsSync(f)) process.env.P13_BASE_COMMIT = fs.readFileSync(f, 'utf8').trim();
}

/* ---------- in-page helpers ---------- */
/** Every toast from now on is kept in window.__toasts (and still shown). */
const watchToasts = (p) =>
  p.evaluate(() => {
    const U = window.CVPortal.ui;
    window.__toasts = [];
    if (U.__watched) return;
    const t = U.toast;
    U.toast = function (m) {
      window.__toasts.push(String(m));
      return t.apply(this, arguments);
    };
    U.__watched = true;
  });
const toasts = (p) => p.evaluate(() => (window.__toasts || []).slice());
async function nextToast(p, before, ms) {
  await p.waitForFunction((n) => (window.__toasts || []).length > n, before, { timeout: ms || 20000 }).catch(() => {});
  const all = await toasts(p);
  return all.length > before ? all[before] : '';
}
async function waitToast(p, re, ms) {
  const end = Date.now() + (ms || 20000);
  while (Date.now() < end) {
    const t = (await toasts(p)).filter((x) => re.test(x));
    if (t.length) return t[t.length - 1];
    await p.waitForTimeout(150);
  }
  return '';
}
const mailLog = (p) => p.evaluate(() => JSON.parse(JSON.stringify(window.CVPortal.state.ws.mailLog || [])));
async function go(fr, route, sel) {
  await fr.evaluate((r) => (location.hash = '#' + r), route);
  await fr.waitForSelector(sel, { timeout: 20000 });
  await fr.waitForTimeout(300);
}
const closeDialog = (fr) => fr.evaluate(() => window.CVPortal.ui.closeDialog && window.CVPortal.ui.closeDialog());
const setAddress = (fr) =>
  L10.ws(fr, (w, a) => {
    w.tenant.postalAddress = a;
  }, ADDRESS);

/* ---------- shared judgements ---------- */
/**
 * Every toast that speaks of a send holds the simulated sentence and claims nothing outside it; none matches BANNED. The
 * one exception is the echo of the sponsor's own "Mark as sent" ("... marked as sent."): it records what the sponsor did
 * from their own email app, not a send by the product.
 */
const MARKED = /\bmarked as sent\b/gi;
function toastsHonest(check, tag, list) {
  const speaks = list.filter((t) => /\b(sent|emailed|email)\b/i.test(t));
  check(`${tag}: every toast that speaks of email is honest (the simulated sentence, no bare "sent" or "emailed"; "marked as sent" is the sponsor's own record)`, speaks.every((t) => T.honest(t) || !/\b(sent|emailed)\b/i.test(t.replace(MARKED, ''))), speaks);
  const nv = T.noVendor(list.join('\n'));
  check(`${tag}: no toast names a vendor or matches emails.js BANNED`, nv.ok, nv.hits);
}
/** New sent-log entries: each 'simulated' or 'manual' (as given), of the kinds given, with no personal link. */
function entriesHonest(check, tag, entries, want) {
  const bad = entries.filter((e) => (want.status || ['simulated', 'manual']).indexOf(e.status) < 0);
  check(`${tag}: every new sent-log entry is ${(want.status || ['simulated', 'manual']).join(' or ')}`, entries.length > 0 && bad.length === 0, entries.map((e) => [e.kind, e.status]));
  const links = entries.filter((e) => LINK_ROUTES.test(String(e.text)) || TOKEN_RE.test(L.stripLinkTokens(String(e.text))) || TOKEN_RE.test(String(e.text)));
  check(`${tag}: no entry holds a personal link (no #invite-, #co-, #taxdoc-, #unsubscribe-, #sign- route, no token)`, links.length === 0, links.map((e) => [e.kind, String(e.text).slice(0, 200)]));
  const nv = T.noVendor(entries.map((e) => `${e.subject}\n${e.text}`).join('\n'));
  check(`${tag}: no entry's subject or text names a vendor or matches emails.js BANNED`, nv.ok, nv.hits);
}
const newSince = (before, after) => after.filter((e) => !before.some((b) => b.id === e.id));

/* ---------- invite (C-01, C-02, C-03), from invite-mail.js ---------- */
const raisingOffering = (fr) =>
  L10.ws(fr, (w) => {
    let o = w.offerings.find((x) => x.status === 'Raising');
    if (!o) {
      o = w.offerings[0];
      o.status = 'Raising';
    }
    o.minimum = 50000;
    return { id: o.id, name: o.name };
  });
async function inviteForm(fr, o) {
  await closeDialog(fr);
  await fr.evaluate(() => (location.hash = '#console-investors'));
  await fr.waitForSelector('[data-action=invite-toggle]', { timeout: 20000 });
  if ((await fr.locator('#iv-email').count()) === 0) await L10.press(fr, '[data-action=invite-toggle]');
  await fr.waitForSelector('#iv-email', { timeout: 10000 });
  await fr.fill('#iv-contact', o.first);
  await fr.fill('#iv-last', o.last);
  await fr.fill('#iv-email', o.email);
  if (!(await fr.locator('#iv-more[open]').count())) await L10.press(fr, '#iv-more summary');
  await fr.waitForSelector('#iv-off', { state: 'visible', timeout: 10000 });
  await fr.selectOption('#iv-off', o.offeringId);
  await fr.waitForTimeout(300);
  if (await fr.locator('#iv-amt:visible:enabled').count()) await fr.fill('#iv-amt', String(o.amount));
  if (await fr.locator('#iv-note:visible').count()) await fr.fill('#iv-note', '');
  await L10.press(fr, '.inv8-form[data-form="invite-one"] button[type=submit]');
  await fr.waitForTimeout(700);
}
/** The open dialog, read back: heading, lead, the email's text, the mailto: link, all its text. */
const dialogNow = (fr) => T.dialogMail(fr);

async function addCo(fr, co) {
  const who = await fr.evaluate(() => {
    const w = window.CVPortal.state.ws;
    const i = w.investors.find((x) => x.onboarding && x.onboarding.status === 'complete' && x.type === 'individual' && x.email && !x.coInvestor);
    return i ? { id: i.id, contact: i.contact || i.title } : null;
  });
  if (!who) return null;
  await closeDialog(fr);
  await fr.evaluate(() => (location.hash = '#console-investors'));
  const sel = `[data-action=co-record][data-id="${who.id}"]`;
  await fr.waitForSelector(sel, { timeout: 20000 });
  await L10.press(fr, sel);
  await fr.waitForSelector('#dlg[open] [data-action=co-add]', { timeout: 10000 });
  await L10.press(fr, '#dlg [data-action=co-add]');
  await fr.waitForSelector('#dlg form[data-form="co-save"]', { timeout: 10000 });
  await fr.fill('#co-first', co.first);
  await fr.fill('#co-last', co.last);
  await fr.fill('#co-email', co.email);
  await L10.press(fr, '#dlg form[data-form="co-save"] button[type=submit]');
  await fr.waitForTimeout(900);
  return who;
}

const STEP = {
  /** C-01: the invitation by the sponsor's email app, then Mark as sent. Resolves to the new entries. */
  async invitation(check, fr, tag) {
    await setAddress(fr);
    const off = await raisingOffering(fr);
    const email = `anita.shah.${tag}@investor.example`;
    const log0 = await mailLog(fr);
    const t0 = (await toasts(fr)).length;
    await inviteForm(fr, { first: 'Anita', last: 'Shah', email, offeringId: off.id, amount: 250000 });
    const open = await fr.waitForSelector('#dlg[open] .inv8-email', { timeout: 20000 }).then(() => true, () => false);
    const d = await dialogNow(fr);
    check(`${tag} C-01: the invitation opens as an email for the sponsor's own email app (a mailto: link to the investor)`, open && !!d && /^mailto:/.test(d.mailto) && (T.mailtoParts(d.mailto) || {}).to === email, d && { heading: d.heading, mailto: String(d.mailto).slice(0, 80) });
    check(`${tag} C-01: the dialog's heading and lead claim no send`, !!d && !/\b(sent|emailed)\b/i.test(`${d.heading}\n${d.lead}`), d && [d.heading, d.lead]);
    const nv = T.noVendor(d ? `${d.subject}\n${d.text}` : '');
    check(`${tag} C-01: the email names no vendor and matches nothing in emails.js BANNED`, nv.ok, nv.hits);
    check(`${tag} C-01: nothing is logged before Mark as sent`, newSince(log0, await mailLog(fr)).length === 0);
    await L10.press(fr, '#dlg [data-action=inv8-mark-sent]');
    await fr.waitForTimeout(500);
    const add = newSince(log0, await mailLog(fr));
    check(`${tag} C-01: Mark as sent leaves one 'manual' invitation entry to the investor`, add.length === 1 && add[0].status === 'manual' && add[0].kind === 'invitation' && add[0].to === email, add.map((e) => [e.kind, e.status, e.to]));
    entriesHonest(check, `${tag} C-01`, add, { status: ['manual'] });
    toastsHonest(check, `${tag} C-01`, (await toasts(fr)).slice(t0));
    await closeDialog(fr);
    return add;
  },
  /** C-02, C-03: a co-investor added: no claim of a send; the sign-in email by the email app; Mark as sent. */
  async coinvestor(check, fr, tag) {
    const log0 = await mailLog(fr);
    const t0 = (await toasts(fr)).length;
    const email = `ravi.shah.${tag}@investor.example`;
    const who = await addCo(fr, { first: 'Ravi', last: 'Shah', email });
    check(`${tag} C-02: the sample has an account for a co-investor`, !!who, who);
    if (!who) return [];
    const said = (await toasts(fr)).slice(t0);
    check(`${tag} C-03: adding the co-investor claims no send (no "emailed", "sent" or "simulated")`, said.length > 0 && !said.some((t) => /\bemailed\b|\bsent\b|simulated/i.test(t)), said);
    const open = await fr.waitForSelector('#dlg[open] #co-mailto', { timeout: 20000 }).then(() => true, () => false);
    const d = await dialogNow(fr);
    check(`${tag} C-02: the co-investor sign-in email opens for the sponsor's own email app`, open && !!d && d.heading === 'Co-investor sign-in email' && /^mailto:/.test(d.mailto), d && { heading: d.heading, mailto: String(d.mailto).slice(0, 60) });
    const nv = T.noVendor(d ? `${d.subject}\n${d.text}` : '');
    check(`${tag} C-02: the email names no vendor and matches nothing in emails.js BANNED`, nv.ok, nv.hits);
    await L10.press(fr, '#dlg [data-action=co-link-sent]');
    await fr.waitForTimeout(500);
    const add = newSince(log0, await mailLog(fr));
    check(`${tag} C-02: Mark as sent leaves one 'manual' entry to the co-investor`, add.length === 1 && add[0].status === 'manual' && add[0].to === email, add.map((e) => [e.kind, e.status, e.to]));
    entriesHonest(check, `${tag} C-02`, add, { status: ['manual'] });
    await closeDialog(fr);
    return add;
  },

  /* ---------- notices (C-06, C-07, C-08, offering news), from notices-mail.js ---------- */
  async notice(check, fr, tag, o) {
    await go(fr, 'console-notices', '[data-action=notice-send]');
    await fr.selectOption('#nt-kind', o.kind);
    await fr.waitForTimeout(250);
    if (o.subject !== undefined) await fr.fill('#nt-subject', o.subject);
    if (o.body !== undefined) await fr.fill('#nt-body', o.body);
    if (o.news !== undefined) {
      const box = fr.locator('#nt-news');
      if ((await box.isChecked()) !== o.news) await L10.press(fr, '#nt-news');
      await fr.waitForTimeout(250);
    }
    const n = await fr.evaluate(() => {
      const NS = window.CVPortal;
      const w = NS.state.ws;
      const u = NS.state.ui.notice;
      return w.investors.filter((i) => (u.audience === 'all' || i.positions.some((p) => p.offeringId === u.audience)) && (u.includePending || i.onboarding.status === 'complete')).length;
    });
    const log0 = await mailLog(fr);
    const t0 = (await toasts(fr)).length;
    await L10.press(fr, '[data-action=notice-send]');
    await fr.waitForTimeout(250);
    await L10.press(fr, '[data-action=notice-send]');
    const toast = await nextToast(fr, t0);
    await fr.waitForTimeout(300);
    const add = newSince(log0, await mailLog(fr));
    const sim = add.filter((e) => e.status === 'simulated').length;
    const label = o.label;
    check(`${tag} ${label}: the toast is 'Notice posted to ${n} investor portals. Email to ${sim} investors ${SIM()}.'`, n > 1 && toast === `Notice posted to ${n} investor portals. Email to ${sim} investors ${SIM()}.`, { toast, n, sim });
    check(`${tag} ${label}: one 'simulated' notice entry per recipient`, add.length === n && sim === n && add.every((e) => e.kind === 'notice'), add.map((e) => [e.kind, e.status]));
    entriesHonest(check, `${tag} ${label}`, add, { status: ['simulated'] });
    toastsHonest(check, `${tag} ${label}`, (await toasts(fr)).slice(t0));
    return add;
  },

  /* ---------- calls (C-09, C-10) ---------- */
  async call(check, fr, tag, withReminder) {
    const fund = await L10.ws(fr, (w, arg, NS) => {
      const o = w.offerings.find((x) => !NS.ops.isOpen(x) && !(x.exit && x.exit.basis === 'exited') && w.investors.some((i) => i.positions.some((p) => p.offeringId === x.id)));
      w.investors.forEach((i) => i.positions.filter((p) => p.offeringId === o.id).forEach((p) => (p.commitment = Math.round(p.amount * 2))));
      return o.id;
    });
    check(`${tag} C-09: the sample has a fund that can call capital (fixture: commitments twice the paid-in)`, !!fund, fund);
    await go(fr, 'console-calls', '#view');
    await L10.press(fr, '[data-action=call-new]');
    await fr.waitForSelector('[data-action=call-issue]', { timeout: 10000 });
    const log0 = await mailLog(fr);
    const t0 = (await toasts(fr)).length;
    await L10.press(fr, '[data-action=call-issue]');
    const toast = await waitToast(fr, /^Call \d+ issued/);
    await fr.waitForTimeout(300);
    const call = await fr.evaluate(() => {
      const w = window.CVPortal.state.ws;
      const c = w.calls[w.calls.length - 1];
      return { id: c.id, items: c.items.map((it) => it.investorId) };
    });
    const add = newSince(log0, await mailLog(fr));
    const n = call.items.length;
    check(`${tag} C-09: the toast after issuing holds 'Email to ${n} investors ${SIM()}.'`, n > 1 && toast.indexOf(`Email to ${n} investors ${SIM()}.`) >= 0, { toast, n });
    check(`${tag} C-09: one 'simulated' capital_call entry per investor of the call`, add.length === n && add.every((e) => e.kind === 'capital_call' && e.status === 'simulated'), add.map((e) => [e.kind, e.status]));
    entriesHonest(check, `${tag} C-09`, add, { status: ['simulated'] });
    toastsHonest(check, `${tag} C-09`, (await toasts(fr)).slice(t0));
    if (!withReminder) return add;
    await fr.evaluate(({ cid, inv }) => {
      const NS = window.CVPortal;
      const c = NS.state.ws.calls.find((x) => x.id === cid);
      NS.ops.receive(NS.state.ws, c, inv);
      NS.app.save(true);
      NS.app.render();
    }, { cid: call.id, inv: call.items[0] });
    await go(fr, 'console-calls', '#view');
    await fr.evaluate((id) => {
      window.CVPortal.state.ui.calls.view = id;
      window.CVPortal.app.render();
    }, call.id);
    await fr.waitForSelector(`[data-action=call-remind][data-id="${call.id}"]`, { timeout: 10000 });
    const log1 = await mailLog(fr);
    const t1 = (await toasts(fr)).length;
    await L10.press(fr, `[data-action=call-remind][data-id="${call.id}"]`);
    const t2 = await waitToast(fr, /^Reminder posted to/);
    await fr.waitForTimeout(300);
    const rem = newSince(log1, await mailLog(fr));
    check(`${tag} C-10: the reminder toast holds 'Email to ${n - 1} investor${n - 1 === 1 ? '' : 's'} ${SIM()}.'`, t2.indexOf(`Email to ${n - 1} investor${n - 1 === 1 ? '' : 's'} ${SIM()}.`) >= 0, t2);
    check(`${tag} C-10: one 'simulated' capital_call_reminder entry per unpaid investor, none to the one who paid`, rem.length === n - 1 && rem.every((e) => e.kind === 'capital_call_reminder' && e.status === 'simulated' && e.investorId !== call.items[0]), rem.map((e) => [e.kind, e.status, e.investorId]));
    entriesHonest(check, `${tag} C-10`, rem, { status: ['simulated'] });
    toastsHonest(check, `${tag} C-10`, (await toasts(fr)).slice(t1));
    return add.concat(rem);
  }
};

/* ---------- esign (C-11 to C-15), from portal-mail.js ---------- */
const makeEnvelope = (p, o) =>
  p.evaluate(async (o) => {
    const NS = window.CVPortal;
    const ws = NS.state.ws;
    const L = await NS.esignKit.writer();
    const doc = await L.PDFDocument.create();
    doc.addPage([612, 792]);
    const bytes = await doc.save();
    const id = `env-p13h-${Math.random().toString(36).slice(2, 8)}`;
    await NS.ops.files.put(`${id}-orig`, new Blob([bytes], { type: 'application/pdf' }));
    const COLORS = ['#2563eb', '#16a34a', '#d97706'];
    const signers = o.signers.map((x, i) => {
      const inv = ws.investors.find((v) => v.id === x);
      return { id: `sg-${id}-${i}`, investorId: inv.id, name: inv.contact, email: inv.email, account: inv.title, role: 'investor', order: i + 1, color: COLORS[i % 3], status: 'waiting', viewedAt: null, consentAt: null, signedAt: null, declinedReason: '', signature: null, initials: null, userAgent: '' };
    });
    const env = { id, title: o.title, subject: '', message: '', fileName: 'Side_letter.pdf', docId: `${id}-orig`, pages: 1, pageSizes: [{ w: 612, h: 792 }], sha256Original: NS.audit.sha256(bytes), offeringId: null, templateId: null, status: 'draft', sequential: false, createdAt: new Date().toISOString(), createdBy: 'Check', sentAt: null, completedAt: null, signedDocId: null, sha256Signed: null, workDocId: null, signers, fields: signers.map((s, i) => ({ id: `fd-${id}-${i}`, signerId: s.id, type: 'signature', page: 1, x: 0.1, y: 0.2 + i * 0.15, w: 0.3, h: 0.06, required: false, label: '', value: '' })), events: [] };
    ws.envelopes = ws.envelopes || [];
    ws.envelopes.push(env);
    NS.app.save(true);
    return { id };
  }, o);
const twoInvestors = (p) =>
  p.evaluate(() =>
    window.CVPortal.state.ws.investors
      .filter((i) => i.onboarding && i.onboarding.status === 'complete' && /@/.test(i.email || '') && i.contact)
      .slice(0, 2)
      .map((i) => ({ id: i.id, name: i.contact, email: i.email }))
  );
async function signAs(p, envId, investorId) {
  await L10.sample(p, { role: 'investor', investor: investorId });
  await p.evaluate(
    ({ envId, investorId }) => {
      const NS = window.CVPortal;
      NS.state.viewer = investorId;
      NS.esign.recordConsent(NS.state.ws, envId, investorId);
      NS.app.go(`sign-${envId}`);
    },
    { envId, investorId }
  );
  await p.waitForSelector('.es-finish', { timeout: 30000 });
  const n = (await toasts(p)).length;
  await L10.press(p, '.es-finish');
  await p.waitForFunction(
    ({ envId, investorId }) => {
      const e = window.CVPortal.state.ws.envelopes.find((x) => x.id === envId);
      const s = e && e.signers.find((x) => x.investorId === investorId);
      return !!s && s.status === 'signed';
    },
    { envId, investorId },
    { timeout: 30000 }
  );
  return nextToast(p, n, 30000);
}
async function asAdmin(p) {
  await p.evaluate(() => {
    const el = document.getElementById('demo-role');
    el.value = 'admin';
    el.dispatchEvent(new Event('change', { bubbles: true }));
  });
  await p.waitForFunction(() => window.CVPortal.state.role === 'admin');
  await p.waitForTimeout(200);
}
STEP.esign = async (check, fr, tag, full) => {
  const [a, b] = await twoInvestors(fr);
  const e1 = await makeEnvelope(fr, { title: 'Side letter for Fund II', signers: [a.id, b.id] });
  const log0 = await mailLog(fr);
  const t0 = (await toasts(fr)).length;
  const said = {};
  let n = (await toasts(fr)).length;
  await fr.evaluate((id) => window.CVPortal.esign.send(window.CVPortal.state.ws, id), e1.id);
  said['C-11 send'] = await nextToast(fr, n);
  if (full) {
    n = (await toasts(fr)).length;
    await fr.evaluate((id) => window.CVPortal.esign.remind(window.CVPortal.state.ws, id), e1.id);
    said['C-12 remind'] = await nextToast(fr, n);
    said['C-15 next signer'] = await signAs(fr, e1.id, a.id);
    said['C-15 completed'] = await signAs(fr, e1.id, b.id);
    await asAdmin(fr);
    const e2 = await makeEnvelope(fr, { title: 'Transfer consent', signers: [a.id] });
    n = (await toasts(fr)).length;
    await fr.evaluate((id) => window.CVPortal.esign.send(window.CVPortal.state.ws, id), e2.id);
    said['C-11 send (second)'] = await nextToast(fr, n);
    n = (await toasts(fr)).length;
    await fr.evaluate((id) => window.CVPortal.esign.void(window.CVPortal.state.ws, id, 'Sent by mistake'), e2.id);
    said['C-13 void'] = await nextToast(fr, n);
  }
  for (const [k, t] of Object.entries(said)) {
    check(`${tag} ${k}: the toast holds "${SIM()}" and never the short "(simulated)."`, t.indexOf(SIM()) >= 0 && t.indexOf('(simulated).') < 0, t);
    check(`${tag} ${k}: no claim of a send outside the simulated sentence`, T.honest(t), t);
  }
  const add = newSince(log0, await mailLog(fr));
  const count = (kind) => add.filter((e) => e.kind === kind && e.status === 'simulated').length;
  const want = full ? [3, 2, 2, 1] : [2, 0, 0, 0];
  check(`${tag}: 'simulated' entries: requests ${want[0]}, reminders ${want[1]}, completed ${want[2]}, voided ${want[3]}`, JSON.stringify([count('esign_request'), count('esign_reminder'), count('esign_completed'), count('esign_voided')]) === JSON.stringify(want) && add.length === want.reduce((s, x) => s + x, 0), add.map((e) => [e.kind, e.status]));
  entriesHonest(check, tag, add, { status: ['simulated'] });
  toastsHonest(check, tag, (await toasts(fr)).slice(t0));
  return add;
};

/** One size of a part: the console in the sandboxed frame (connections refused), proven refused first, quiet at the end. */
async function framedRun(check, S, size, body, opts) {
  const { A, fr } = await (opts && opts.page ? L10.framed(S, size, opts) : T.framedConsole(S, size));
  try {
    if (opts && opts.page) await L10.sample(fr, { role: opts.role || 'admin' });
    await L10.proveRefused(check, A, fr);
    await watchToasts(fr);
    await body(fr, A);
    const over = await fr.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
    if (size === 'phone') check(`${size}: nothing scrolls sideways at 390 px`, over.sw <= over.cw, over);
    await L10.quiet(check, A, fr);
  } finally {
    await A.context.close();
  }
}

const parts = {
  invite: async ({ check, S }) => {
    for (const size of SIZES)
      await framedRun(check, S, size, async (fr) => {
        await STEP.invitation(check, fr, size);
        await STEP.coinvestor(check, fr, size);
      });
  },

  notices: async ({ check, S }) => {
    for (const size of SIZES)
      await framedRun(check, S, size, async (fr) => {
        await setAddress(fr);
        await STEP.notice(check, fr, size, { label: 'C-06 quarterly report', kind: 'quarterly' });
        await STEP.notice(check, fr, size, { label: 'C-07 new documents', kind: 'documents' });
        await STEP.notice(check, fr, size, { label: 'C-08 custom message', kind: 'custom', subject: 'An update from the firm', body: 'Dear {first_name},\n\nOur annual meeting is on the 14th.\n\n{firm}', news: false });
        await STEP.notice(check, fr, size, { label: 'offering news', kind: 'custom', subject: 'Our next fund is open', body: 'Dear {first_name},\n\nOur next fund is open for subscriptions.\n\n{firm}', news: true });
      });
  },

  esign: async ({ check, S }) => {
    for (const size of SIZES) await framedRun(check, S, size, (fr) => STEP.esign(check, fr, size, true));
  }
};

console.log("NOTE WebKit not installed here: the phone runs are Chromium with the iPhone profile; the owner's iPhone check covers Safari");
L.runParts(parts, { name: 'EMAILS HONEST', unit: 'parts', flag: '--only', browser: true });
