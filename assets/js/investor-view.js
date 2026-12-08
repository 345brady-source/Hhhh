/*
 * The signed-in investor's own part of the firm's workspace (plan 15-15, SE-03, SE-07, D-03, D-04).
 *
 * The server (server/lib/workspace.mjs) answers an investor's GET /v1/workspace with project(stored, { investorId, co })
 * and judges the investor's PUT with INVESTOR_WRITES: the stored part and the sent part are compared, and every
 * difference must be one line's. The Node check (.planning/phases/15-security/checks/investor-view.js) renders every
 * investor page from the part to prove it is enough. This file is pure: it touches nothing when it loads, and loads in a
 * page (window.CVPortal.investorPart: CVPortal.investorView is data.js's own) and under Node (module.exports).
 *
 *   PROJECT          one line per top-level section of the workspace; a section without a line is left out of the part
 *                    (books, achLog, audit, team, integrations, invitationRules, amlProgram, esignTemplates, setup,
 *                    invitations, filings, taxDeposits, notifications, coSign*, inbox, rooms and anything new)
 *   project(ws, { investorId, co }) → the part (a copy; ws is not changed)
 *   INVESTOR_WRITES  one line per change an investor may make: { name, path, test(storedPart, nextPart, ctx), take(base,
 *                    nextPart, ctx), apply(storedWs, storedPart, nextPart, ctx) }. test → null (this line's piece did not
 *                    change), '' (accepted), 'fresh' (accepted after a sign-in in the last 10 minutes) or a refusal
 *                    sentence; take copies the line's piece of nextPart onto base; apply writes it onto the whole stored
 *                    workspace and answers true when it changed it.
 *   judge(storedPart, nextPart, ctx) → { refusal, fresh, used: [line] }   (ctx: { investorId, co, now: ISO, fresh,
 *                    stored: the whole stored workspace })
 */
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else {
    // window.CVPortal.investorView is data.js's view model of an investor (NS.investorView), so the part is named investorPart
    root.CVPortal = root.CVPortal || {};
    root.CVPortal.investorPart = api;
  }
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';

  const REFUSED = 'This change cannot be made from your portal.';
  /** Tenant keys the console alone reads: left out of the investor's part. */
  const CONSOLE_ONLY_TENANT = ['ach', 'auditor', 'draft']; // draft: the Brand Studio's unpublished changes (plan 19-04, BR-09)
  /** Owner decision (Dec 7, option A): of the firm's ACH settings an investor gets only what the portal shows them, the
   *  fund's wire box (bank name, routing, the fund's account) and the company name requests are recorded under. */
  const INVESTOR_ACH = (a) => {
    if (!isObj(a)) return undefined;
    const out = {};
    ['odfiName', 'odfiRouting', 'companyName'].forEach((k) => a[k] !== undefined && (out[k] = a[k]));
    if (isObj(a.offset) && a.offset.account !== undefined) out.offset = { account: a.offset.account };
    return out;
  };
  const RAISING = 'Raising';
  /** The portal's status for a request the investor has just made (operations.js submitRedemption, submitSubscription). */
  const NEW_REQUEST = 'pending';
  const EMAIL_PREF_KEYS = ['documents', 'quarterly', 'offering'];

  const isObj = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
  const clone = (x) => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)));
  const same = (a, b) => JSON.stringify(a === undefined ? null : a) === JSON.stringify(b === undefined ? null : b);
  const list = (x) => (Array.isArray(x) ? x : []);
  const omit = (o, keys) => {
    if (!isObj(o)) return o;
    const c = Object.assign({}, o);
    keys.forEach((k) => delete c[k]);
    return c;
  };
  const holds = (inv, oid) => !!inv && list(inv.positions).some((p) => p && p.offeringId === oid);

  /* ---------- the part ---------- */

  /** A tax envelope (kind 'tax'): its documents are signed tax forms. */
  const taxEnvelope = (ws, eid) => {
    const e = list(ws.envelopes).find((x) => isObj(x) && x.id === eid);
    return !e || e.kind === 'tax';
  };
  /** A document that is the investor's signed tax form (a Tax document from a tax envelope). */
  const signedTaxForm = (ws, d) => isObj(d) && /^tax$/i.test(String(d.cat || '')) && !!d.envelopeId && taxEnvelope(ws, d.envelopeId);
  /** Addressed to the investor: not hidden, and to them by name, or to every investor of an offering they hold, or to all. A document naming another investor is never theirs. */
  function addressedDoc(d, inv) {
    if (!isObj(d) || d.hidden) return false;
    if (typeof d.investorId === 'string' && d.investorId && d.investorId !== inv.id) return false;
    if (d.audience === 'investors') return list(d.investors).indexOf(inv.id) >= 0;
    return d.offeringId ? holds(inv, d.offeringId) : true;
  }

  /*
   * A distribution saved without stored lines is worked out from the whole register (data.js runLines, shares, holdersAt
   * and split, the same rules): each holder on the run's date, pro rata by amount invested, the largest remainder keeping
   * the total exact. The part carries only the investor's own line, so the portal reads the same amount from it.
   */
  function workedLines(ws, run) {
    const merged = {};
    const order = [];
    list(ws.investors).forEach((i) => {
      if (!isObj(i)) return;
      list(i.positions).forEach((p) => {
        if (!isObj(p) || p.offeringId !== run.offeringId || !(p.date <= run.date) || (p.redeemed && p.redeemed < run.date)) return;
        if (!merged[i.id]) {
          merged[i.id] = { id: i.id, amount: 0 };
          order.push(i.id);
        }
        merged[i.id].amount += p.amount;
      });
    });
    const holders = order.map((k) => merged[k]);
    const sum = holders.reduce((a, h) => a + h.amount, 0);
    const total = run.total;
    if (!sum || !total) return [];
    const rows = holders.map((h, i) => {
      const exact = (total * h.amount) / sum;
      const base = Math.floor(exact);
      return { id: h.id, cents: base, frac: exact - base, i };
    });
    let rem = total - rows.reduce((a, r) => a + r.cents, 0);
    rows
      .slice()
      .sort((a, b) => b.frac - a.frac || a.i - b.i)
      .forEach((r) => {
        if (rem > 0) {
          r.cents += 1;
          rem -= 1;
        }
      });
    return rows.filter((r) => r.cents > 0).map((r) => ({ investorId: r.id, grossCents: r.cents, withheld: [], netCents: r.cents }));
  }

  const LINES = {
    brand: (ws) => {
      const t = omit(ws.tenant, CONSOLE_ONLY_TENANT);
      const a = isObj(ws.tenant) ? INVESTOR_ACH(ws.tenant.ach) : undefined;
      if (a) t.ach = a;
      return t;
    },
    visible: (ws, id, inv) => list(ws.offerings).filter((o) => isObj(o) && (holds(inv, o.id) || o.status === RAISING || list(ws.invitations).some((x) => isObj(x) && x.investorId === id && x.offeringId === o.id))),
    self: (ws, id) => list(ws.investors).filter((i) => isObj(i) && i.id === id),
    lines: (ws, id, inv, key) =>
      list(ws[key]).filter(isObj).map((r) => {
        const o = Object.assign({}, r);
        if (Array.isArray(r.lines)) o.lines = r.lines.filter((l) => isObj(l) && l.investorId === id);
        else if (key === 'runs') o.lines = workedLines(ws, r).filter((l) => l.investorId === id); // a run saved without lines: the investor's own, worked out on the whole register
        if (Array.isArray(r.items)) o.items = r.items.filter((l) => isObj(l) && l.investorId === id);
        if (Array.isArray(r.recipients)) o.recipients = r.recipients.filter((x) => x === id);
        return o;
      }),
    addressed: (ws, id, inv, key) => {
      if (key === 'docs')
        return list(ws.docs)
          .filter((d) => addressedDoc(d, inv))
          .map((d) => {
            const o = Object.assign({}, d);
            if (Array.isArray(d.investors)) o.investors = d.investors.filter((x) => x === id);
            if (isObj(d.report) && isObj(d.report.opens)) o.report = Object.assign({}, d.report, { opens: Object.prototype.hasOwnProperty.call(d.report.opens, id) ? { [id]: d.report.opens[id] } : {} });
            return o;
          });
      if (key === 'notices') return list(ws.notices).filter((n) => isObj(n) && list(n.recipients).indexOf(id) >= 0).map((n) => Object.assign({}, n, { recipients: [id] }));
      if (key === 'reports') {
        if (!isObj(ws.reports)) return ws.reports;
        const named = (r) => isObj(r) && isObj(r.audience) && list(r.audience.investors).indexOf(id) >= 0;
        return { v: ws.reports.v, templates: [], runs: list(ws.reports.runs).filter(named).map((r) => Object.assign({}, r, { audience: Object.assign({}, r.audience, { investors: [id] }) })), splits: {} };
      }
      return undefined;
    },
    own: (ws, id, inv, key) => {
      if (key === 'requests') return list(ws.requests).filter((r) => isObj(r) && r.investorId === id);
      if (key === 'taxdocs') {
        if (!isObj(ws.taxdocs)) return ws.taxdocs;
        const batches = list(ws.taxdocs.batches)
          .filter(isObj)
          .map((b) => Object.assign({}, b, { loose: [], packages: list(b.packages).filter((p) => isObj(p) && p.investorId === id) }))
          .filter((b) => b.packages.length);
        return Object.assign({}, ws.taxdocs, { batches });
      }
      return undefined;
    },
    signer: (ws, id) => list(ws.envelopes).filter((e) => isObj(e) && list(e.signers).some((s) => isObj(s) && s.investorId === id)),
    keep: (ws, id, inv, key) => ws[key]
  };

  /** One line per top-level section (later plans add lines only). */
  const PROJECT = Object.freeze({
    tenant: 'brand',
    offerings: 'visible',
    investors: 'self',
    runs: 'lines',
    calls: 'lines',
    docs: 'addressed',
    notices: 'addressed',
    requests: 'own',
    envelopes: 'signer',
    taxdocs: 'own',
    reports: 'addressed',
    v: 'keep',
    opsV: 'keep'
  });

  /**
   * The investor's part. co true (a co-investor on the account, D-03): the main investor's signed tax forms are
   * { taxFormOnFile: true } entries with no file id, the investor record's tax form file reference is removed and a tax
   * envelope names no document.
   */
  function project(ws, opts) {
    const o = opts || {};
    const id = o.investorId;
    const w = isObj(ws) ? ws : {};
    const inv = list(w.investors).find((i) => isObj(i) && i.id === id) || { id, positions: [] };
    const out = {};
    Object.keys(PROJECT).forEach((key) => {
      if (!Object.prototype.hasOwnProperty.call(w, key)) return;
      const v = LINES[PROJECT[key]](w, id, inv, key);
      if (v !== undefined) out[key] = clone(v);
    });
    if (o.co) {
      if (Array.isArray(out.docs)) out.docs = out.docs.map((d) => (signedTaxForm(w, d) ? { taxFormOnFile: true } : d));
      if (Array.isArray(out.investors))
        out.investors.forEach((i) => {
          if (isObj(i.taxCert)) delete i.taxCert.fileId;
        });
      if (Array.isArray(out.envelopes))
        out.envelopes.forEach((e) => {
          if (e.kind === 'tax') ['docId', 'workDocId', 'signedDocId'].forEach((k) => delete e[k]);
        });
    }
    return out;
  }

  /** The ids of every file the part may open (a document's id is its file's id). */
  function filesOf(part) {
    return list(part && part.docs)
      .filter((d) => isObj(d) && !d.taxFormOnFile && (typeof d.id === 'string' || typeof d.id === 'number'))
      .map((d) => String(d.id));
  }

  /* ---------- the investor's changes ---------- */

  const self = (part, ctx) => list(part && part.investors).find((i) => isObj(i) && i.id === ctx.investorId) || null;
  const selfIn = (ws, ctx) => list(ws.investors).find((i) => isObj(i) && i.id === ctx.investorId) || null;

  /** A field of the investor's own record; check(stored, next) → '' | refusal. */
  function recordLine(name, field, check) {
    return {
      name,
      path: `investors[self].${field}`,
      test(sp, np, ctx) {
        const a = self(sp, ctx);
        const b = self(np, ctx);
        if (!a || !b || same(a[field], b[field])) return null;
        return check(a[field], b[field], ctx);
      },
      take(base, np, ctx) {
        const a = self(base, ctx);
        const b = self(np, ctx);
        if (!a || !b) return;
        if (b[field] === undefined) delete a[field];
        else a[field] = clone(b[field]);
      },
      apply(ws, sp, np, ctx) {
        const a = selfIn(ws, ctx);
        const b = self(np, ctx);
        if (!a || !b || same(a[field], b[field])) return false;
        a[field] = clone(b[field]);
        return true;
      }
    };
  }

  /** New requests of one type appended after the stored ones: the investor's own, with the new-request status. */
  function requestLine(name, type) {
    const added = (sp, np) => {
      const was = list(sp.requests);
      const now = list(np.requests);
      if (now.length < was.length || !was.every((r, n) => same(r, now[n]))) return null;
      return now.slice(was.length);
    };
    return {
      name,
      path: `requests (new, type ${type})`,
      test(sp, np, ctx) {
        const add = added(sp, np);
        const mine = add ? add.filter((r) => isObj(r) && r.type === type) : [];
        if (!mine.length) return null;
        const ids = new Set(list(ctx.stored && ctx.stored.requests).map((r) => isObj(r) && String(r.id)));
        const seen = new Set();
        for (const r of mine) {
          if (r.investorId !== ctx.investorId || r.status !== NEW_REQUEST || r.offline || typeof r.id !== 'string' || !r.id || ids.has(r.id) || seen.has(r.id)) return REFUSED;
          seen.add(r.id);
        }
        return '';
      },
      take(base, np) {
        const n0 = list(base.requests).length;
        const kept = new Set(list(base.requests).map((r) => JSON.stringify(r)));
        base.requests = list(np.requests).filter((r, n) => n < n0 || (isObj(r) && r.type === type) || kept.has(JSON.stringify(r)));
      },
      apply(ws, sp, np) {
        const add = (added(sp, np) || []).filter((r) => isObj(r) && r.type === type);
        if (!add.length) return false;
        ws.requests = list(ws.requests).concat(add.map(clone));
        return true;
      }
    };
  }

  /** Report and tax document opens: the investor's own entry of a document in their part. */
  const OPENS = {
    name: 'opens',
    path: 'docs[n].report.opens[self], docs[n].tax.opens',
    pairs(sp, np) {
      const a = list(sp.docs);
      const b = list(np.docs);
      if (a.length !== b.length) return null;
      return a.map((d, n) => [d, b[n]]);
    },
    rest(d, ctx) {
      if (!isObj(d)) return d;
      const o = Object.assign({}, d);
      if (isObj(d.report)) o.report = Object.assign({}, d.report, { opens: omit(d.report.opens, [ctx.investorId]) });
      if (isObj(d.tax)) o.tax = omit(d.tax, ['opens']);
      return o;
    },
    opensOf: (d, ctx) => [isObj(d) && isObj(d.report) && isObj(d.report.opens) ? d.report.opens[ctx.investorId] : undefined, isObj(d) && isObj(d.tax) ? d.tax.opens : undefined],
    test(sp, np, ctx) {
      const ps = OPENS.pairs(sp, np);
      if (!ps) return null;
      let changed = false;
      for (const [a, b] of ps) {
        if (!isObj(a) || !isObj(b) || a.id !== b.id || !same(OPENS.rest(a, ctx), OPENS.rest(b, ctx))) continue;
        const [ra, ta] = OPENS.opensOf(a, ctx);
        const [rb, tb] = OPENS.opensOf(b, ctx);
        for (const [x, y] of [
          [ra, rb],
          [ta, tb]
        ]) {
          if (same(x, y)) continue;
          if (!isObj(y) || typeof y.count !== 'number' || !(y.count >= ((isObj(x) && x.count) || 0))) return REFUSED;
          changed = true;
        }
      }
      return changed ? '' : null;
    },
    take(base, np, ctx) {
      const ps = OPENS.pairs(base, np);
      if (!ps) return;
      ps.forEach(([a, b]) => {
        if (!isObj(a) || !isObj(b) || a.id !== b.id || !same(OPENS.rest(a, ctx), OPENS.rest(b, ctx))) return;
        const [rb, tb] = OPENS.opensOf(b, ctx);
        if (isObj(a.report) && rb !== undefined) a.report.opens = Object.assign({}, a.report.opens, { [ctx.investorId]: clone(rb) });
        if (isObj(a.tax) && tb !== undefined) a.tax.opens = clone(tb);
      });
    },
    apply(ws, sp, np, ctx) {
      const ps = OPENS.pairs(sp, np) || [];
      let changed = false;
      ps.forEach(([a, b]) => {
        if (!isObj(a) || !isObj(b) || a.id !== b.id) return;
        const [ra, ta] = OPENS.opensOf(a, ctx);
        const [rb, tb] = OPENS.opensOf(b, ctx);
        const d = list(ws.docs).find((x) => isObj(x) && x.id === a.id);
        if (!d) return;
        if (!same(ra, rb) && isObj(d.report)) {
          d.report.opens = Object.assign({}, isObj(d.report.opens) ? d.report.opens : {}, { [ctx.investorId]: clone(rb) });
          changed = true;
        }
        if (!same(ta, tb) && isObj(d.tax)) {
          d.tax.opens = clone(tb);
          changed = true;
        }
      });
      return changed;
    }
  };

  /** The payment without bank.check: an investor never changes check without changing the numbers. */
  const noCheck = (p) => {
    if (!isObj(p)) return p;
    const o = Object.assign({}, p);
    if (isObj(p.bank)) o.bank = omit(p.bank, ['check']);
    return o;
  };
  const DIGITS = (n1, n2) => new RegExp(`^\\d{${n1},${n2}}$`);
  /** D-04: the investor's own payment, 'ach' or 'check' (never a wire); a changed one needs a fresh sign-in and is stored 'unconfirmed'. */
  const PAYMENT = {
    name: 'payment',
    path: 'investors[self].payment',
    test(sp, np, ctx) {
      const a = self(sp, ctx);
      const b = self(np, ctx);
      if (!a || !b || same(a.payment, b.payment)) return null;
      if (same(noCheck(a.payment), noCheck(b.payment))) return ''; // a difference in check alone is ignored
      const p = b.payment;
      if (!isObj(p) || p.method === 'wire' || Object.prototype.hasOwnProperty.call(p, 'wire')) return REFUSED;
      if (p.method === 'ach') {
        const k = p.bank;
        if (!isObj(k) || typeof k.holder !== 'string' || !k.holder.trim() || !DIGITS(9, 9).test(String(k.routing || '')) || !DIGITS(4, 17).test(String(k.account || '')) || ['checking', 'savings'].indexOf(k.type) < 0) return REFUSED;
      } else if (p.method !== 'check') return REFUSED;
      return ctx.fresh ? '' : 'fresh';
    },
    take(base, np, ctx) {
      const a = self(base, ctx);
      const b = self(np, ctx);
      if (a && b) a.payment = clone(b.payment);
    },
    apply(ws, sp, np, ctx) {
      const a = selfIn(ws, ctx);
      const b = self(np, ctx);
      if (!a || !b || same(noCheck(a.payment), noCheck(b.payment))) return false;
      const p = b.payment;
      a.payment =
        p.method === 'ach'
          ? { method: 'ach', bank: { holder: String(p.bank.holder).trim(), routing: String(p.bank.routing), account: String(p.bank.account), type: p.bank.type, check: { state: 'unconfirmed', at: ctx.now, by: 'investor' } } }
          : { method: 'check' };
      return true;
    }
  };

  const INVESTOR_WRITES = Object.freeze([
    recordLine('noticesRead', 'noticesRead', (a, b) => {
      const was = list(a);
      return Array.isArray(b) && b.every((x) => typeof x === 'string') && b.length >= was.length && was.every((x, n) => x === b[n]) ? '' : REFUSED;
    }),
    requestLine('requests', 'redemption'),
    requestLine('subscriptions', 'subscription'),
    OPENS,
    recordLine('emailPrefs', 'emailPrefs', (a, b) => (isObj(b) && Object.keys(b).every((k) => EMAIL_PREF_KEYS.indexOf(k) >= 0 && typeof b[k] === 'boolean') ? '' : REFUSED)),
    PAYMENT
  ]);

  /** An empty list or object: what the portal's own loading adds for a section the workspace does not hold yet. */
  const blank = (x) => (Array.isArray(x) && !x.length) || (isObj(x) && !Object.keys(x).length);

  /** Every difference between the stored part and the sent one must be one line's. */
  function judge(sp, np, ctx) {
    if (!isObj(np)) return { refusal: REFUSED, fresh: false, used: [] };
    const base = clone(sp);
    const used = [];
    let fresh = false;
    for (const line of INVESTOR_WRITES) {
      const r = line.test(sp, np, ctx);
      if (r === null || r === undefined) continue;
      if (r !== '' && r !== 'fresh') return { refusal: r, fresh: false, used };
      if (r === 'fresh') fresh = true;
      line.take(base, np, ctx);
      used.push(line);
    }
    for (const key of Object.keys(PROJECT)) if (!same(base[key], np[key]) && !(base[key] === undefined && blank(np[key]))) return { refusal: REFUSED, fresh: false, used };
    return { refusal: '', fresh, used };
  }

  return { PROJECT, INVESTOR_WRITES, CONSOLE_ONLY_TENANT, REFUSED, project, judge, filesOf, signedTaxForm };
});
