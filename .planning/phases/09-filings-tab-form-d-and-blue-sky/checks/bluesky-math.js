// gate: node
// last "BLUESKY MATH: PASS (cases run: 8)"
// Pure checks for plan 09-07 (no browser): the state table (assets/js/bluesky-data.js) and NS.bluesky (assets/js/bluesky.js)
// with data.js, eligibility.js and filings.js in one sandbox, the way the browser loads them (window.CVPortal).
//   table    the table's codes are the 52 of the pinned SEC schema; every row has a name; the rule holds for every row
//            (a confirmed row has a source and the date it was read, and a fee or "no notice required"; an unconfirmed
//            row holds no fee, deadline or renewal); as shipped, the filing system's fee is unconfirmed
//   pick     the states ticked are exactly the states of the offering's sales (09-01's one list: an approved, unfunded
//            subscription counts); an investor abroad or with no state on file adds none
//   fees     an amount only from a confirmed row with its source and date (fixed, tiered on the amount offered or sold in
//            the state, percent with its minimum and maximum); no line for a state needing no notice; the filing system's
//            fee as its own line; open while any line has no amount; the amount due through orderLines
//   package  the issuer, the latest accession number, each state's first sale, amount sold and investors, the admin's
//            contact, and no investor's name or address
//   results  an order keeps each state's quoted fee on the record, its pass-through lines without an amount; a state's
//            result (date, filing ID, fee paid, renewal date) sets it filed and gives its line the fee paid; a quoted and a
//            paid fee that differ are both kept and the difference reported; a renewal order is the $50 service fee plus
//            that state's line
//   partly   an order for two states with a result for one is not filed: it reads "Partly filed (1 of 2)" with the
//            state still open named; the second result makes it filed (a fee still open), and the last fee makes it done
//   matrix   (plan 09-10) the table as read from the official fee matrix: the rule for every row; the header's address and
//            SHA-256; asOf a date; every confirmed row cites the matrix and its page; the rows left unconfirmed named (MT,
//            WV); no deadline and only New York's renewal period; three orders worked by hand (fixed fees; fees on the
//            amount offered; a state needing no notice) against fees() and orderLines(); fees on the amount offered in the
//            state give no amount; the kind fixedPlusPercent; a state reminder dated only where a row gives days. With
//            --matrix-text <pdftotext -layout of the matrix>: asOf is the date printed on it, and every confirmed amount,
//            tier, minimum, maximum and rate is on its state's line or block of the text, on its page
//   selfcheck an unknown --case name and an empty list exit 1 with FAIL; the gate markers
//   node bluesky-math.js [--case name1,name2] [--matrix-text file]
// One PASS or FAIL line per check; the last line is "BLUESKY MATH: PASS (cases run: N)" or
// "BLUESKY MATH: FAIL (cases run: N) - <failed cases>". The two marker lines above are read by gate9.sh.
const fs = require('fs');
const { spawnSync } = require('child_process');
const path = require('path');
const vm = require('vm');
const L = require('../../06-onboarding-forms-w-9-and-w-8-collected-in-the-investor-onboa/checks/lib.js');

const SRC = (f) => fs.readFileSync(path.join(L.ROOT, f), 'utf8');
/** A fresh sandbox with the five scripts. Called inside each case, so a missing module prints a FAIL line, not a stack trace. */
function load(more) {
  const window = { CVPortal: {} };
  const ctx = vm.createContext({ window });
  ['assets/js/data.js', 'assets/js/eligibility.js'].forEach((f) => vm.runInContext(SRC(f), ctx, { filename: f }));
  Object.assign(window.CVPortal, more || {});
  ['assets/js/filings.js', 'assets/js/bluesky-data.js', 'assets/js/bluesky.js'].forEach((f) => vm.runInContext(SRC(f), ctx, { filename: f }));
  const NS = window.CVPortal;
  if (!NS.blueskyData || !NS.bluesky) throw new Error('bluesky-data.js or bluesky.js did not set NS.blueskyData and NS.bluesky');
  return NS;
}
/** The 52 jurisdictions of the SEC schema's states-of-solicitation list (the pinned file of plan 09-02). */
const SCHEMA_CODES = () => (SRC('server/test/fixtures/formd/schema/statesOfSolicitationCodes.xsd.xml').match(/enumeration value="([A-Z0-9]{2})"/g) || []).map((x) => x.slice(-3, -1));

/* ---------- The official fee matrix (plan 09-10) ---------- */
const MATRIX_URL = 'https://www.nasaa.org/wp-content/uploads/efd/Form-D-fees-matrix.pdf';
const isDay = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && new Date(`${s}T00:00:00Z`).toISOString().slice(0, 10) === s;
/**
 * The matrix's text (pdftotext -layout) cut into one block per jurisdiction: the lines after the previous jurisdiction's
 * line up to and including its own ("Alabama(AL)", "New Jersey (NJ)", "Florida(FL)*"), the page it is on (pages are
 * separated by form feeds), and whether its name carries the * of "does not require a Form D filing".
 */
function matrixBlocks(text) {
  const out = {};
  let page = 1;
  let lines = [];
  String(text)
    .split('\n')
    .forEach((ln) => {
      page += (ln.match(/\f/g) || []).length;
      const s = ln.replace(/\f/g, '');
      lines.push(s);
      const m = s.match(/^\s*([A-Z][A-Za-z. ]+?)\s?\(([A-Z]{2})\)(\*?)/);
      if (!m) return;
      out[m[2]] = { name: m[1], page, star: m[3] === '*', text: lines.join('\n') };
      lines = [];
    });
  return out;
}
/** Every dollar amount in a block's text, in cents ("$1,200" 120000, "$1000" 100000; "No Fee" counts as 0). */
function centsIn(t) {
  const c = (String(t).match(/\$\s?\d[\d,]*(?:\.\d+)?/g) || []).map((a) => Math.round(parseFloat(a.replace(/[$,\s]/g, '')) * 100));
  if (/No Fee/.test(t)) c.push(0);
  return c;
}
/** A rate as the matrix writes it: 0.001 is ".1%" or ".001". */
function rateIn(rate, t) {
  const pct = `${String(+(rate * 100).toFixed(6)).replace(/^0\./, '.')}%`;
  return t.indexOf(pct) >= 0 || t.indexOf(String(rate).replace(/^0\./, '.')) >= 0;
}
/** Pushes onto bad each amount or rate of a fee that is not in the block. */
function feeFound(fee, b, what, bad) {
  const have = centsIn(b.text);
  const need = (c, label) => have.indexOf(c) < 0 && bad.push(`${what}: ${label} ${c} cents not in the matrix block`);
  if (!fee) return bad.push(`${what}: none`);
  if (fee.kind === 'fixed') {
    if (Array.isArray(fee.parts)) fee.parts.forEach((c) => need(c, 'part'));
    else need(fee.cents, 'amount');
  } else if (fee.kind === 'tiered') fee.tiers.forEach((t) => need(t.cents, 'tier'));
  else if (fee.kind === 'percent' || fee.kind === 'fixedPlusPercent') {
    if (fee.kind === 'fixedPlusPercent') need(fee.cents, 'fixed part');
    ['minCents', 'maxRateCents', 'maxCents'].forEach((n) => Number.isInteger(fee[n]) && need(fee[n], n));
    if (!rateIn(fee.rate, b.text)) bad.push(`${what}: rate ${fee.rate} not in the matrix block`);
  } else bad.push(`${what}: kind ${fee.kind} not checked`);
}

/* ---------- Sample data ---------- */
const J = (x) => JSON.stringify(x);
const copy = (x) => JSON.parse(J(x));
/**
 * Plan 09-10: a copy of the table with every row, the as-of date and the filing system's fee set back to unconfirmed, for
 * the cases that prove what an unconfirmed table does (the shipped table now holds the rows read from the matrix).
 */
function blank(D) {
  const d = copy(D);
  Object.keys(d.table).forEach((k) => Object.assign(d.table[k], { confirmed: false, noticeRequired: null, online: null, fee: null, days: null, renewal: null, source: '', readOn: '' }));
  d.asOf = '';
  Object.assign(d.systemFee, { confirmed: false, cents: null, appliesTo: null, source: '', readOn: '' });
  return d;
}
const off = (id, exemption, more) => Object.assign({ id, name: `Fund ${id}`, minimum: 50000, structure: { exemption } }, more || {});
const inv = (id, address, more) => Object.assign({ id, title: `Investor ${id}`, address, positions: [] }, more || {});
const sub = (id, investorId, offeringId, status, cents, decided) => ({ id, type: 'subscription', investorId, offeringId, status, cents, decided, submitted: decided });
/** A countersigned subscription: the request is accepted and the holding refers to it (counted once). */
function accept(ws, r) {
  r.status = 'accepted';
  ws.investors.find((i) => i.id === r.investorId).positions.push({ offeringId: r.offeringId, amount: 0, commitment: r.cents / 100, date: r.decided, ref: r.id });
  return r;
}
/**
 * One Rule 506(b) offering: two accepted investors in New York, one in California, an approved but unfunded subscription
 * in Texas, an investor abroad, an investor with no address on file, a declined subscription in Florida and a pending one
 * in Washington.
 */
function sample() {
  const ws = {
    tenant: { id: 't1', shortName: 'Sample', support: { email: 'admin@sample.test', phone: '555 0100' } },
    team: [{ id: 'tm1', name: 'Ann Admin', email: 'ann@sample.test', role: 'admin', current: true, status: 'active' }, { id: 'tm2', name: 'Tom Team', email: 'tom@sample.test', role: 'team', status: 'active' }],
    offerings: [off('o1', 'Rule 506(b)', { hardCap: 0, structure: { exemption: 'Rule 506(b)', hardCap: 2000000 } })],
    investors: [
      inv('a', '1 Elm St, Albany, NY 12207'),
      inv('b', '2 Oak Ave, Buffalo, NY 14201'),
      inv('c', '9 Bay St, Fresno, CA 93701'),
      inv('t', '5 Lamar Blvd, Austin, TX 78701'),
      inv('d', '4 Rue de la Paix, Paris, 75002, France', { country: 'France' }),
      inv('u', ''),
      inv('f', '7 Palm Way, Miami, FL 33101'),
      inv('w', '3 Pike St, Seattle, WA 98101')
    ],
    requests: []
  };
  ws.requests.push(accept(ws, sub('r1', 'a', 'o1', 'approved', 10000000, '2026-10-09')));
  ws.requests.push(accept(ws, sub('r2', 'b', 'o1', 'approved', 5000000, '2026-10-03')));
  ws.requests.push(accept(ws, sub('r3', 'c', 'o1', 'approved', 7500000, '2026-10-06')));
  ws.requests.push(sub('r4', 't', 'o1', 'approved', 2500000, '2026-10-12'));
  ws.requests.push(accept(ws, sub('r5', 'd', 'o1', 'approved', 5000000, '2026-10-02')));
  ws.requests.push(accept(ws, sub('r6', 'u', 'o1', 'approved', 5000000, '2026-10-04')));
  ws.requests.push(sub('r7', 'f', 'o1', 'declined', 5000000, '2026-10-05'));
  ws.requests.push(sub('r8', 'w', 'o1', 'pending', 5000000, ''));
  return ws;
}

const cases = {
  table({ check }) {
    const NS = load();
    const D = NS.blueskyData;
    const B = NS.bluesky;
    const codes = SCHEMA_CODES();
    const keys = Object.keys(D.table || {});
    check('the pinned schema file lists 52 jurisdictions', codes.length === 52 && new Set(codes).size === 52, codes.length);
    check('the table has one row for each of them, and no other', keys.length === 52 && J(keys.slice().sort()) === J(codes.slice().sort()), keys.filter((k) => codes.indexOf(k) < 0).concat(codes.filter((c) => keys.indexOf(c) < 0)));
    check('every row carries its own code and a name, the name the Filings tab uses', keys.every((k) => D.table[k].code === k && typeof D.table[k].name === 'string' && D.table[k].name.length > 1 && D.table[k].name === NS.filings.stateName(k)), keys.filter((k) => D.table[k].name !== NS.filings.stateName(k)));
    check('the rule holds for the shipped table (no problem reported)', typeof B.problems === 'function' && J(B.problems(D)) === '[]', typeof B.problems === 'function' ? B.problems(D) : 'no problems()');
    check('as shipped, the filing system\'s fee is unconfirmed and has no amount (no official source for it was read)', D.systemFee && D.systemFee.confirmed === false && D.systemFee.cents === null && D.systemFee.source === '', D.systemFee);
    // The rule, broken one way at a time on a copy.
    const broken = (fn) => {
      const d = blank(D);
      fn(d);
      return B.problems(d);
    };
    const fee = { kind: 'fixed', cents: 30000 };
    const p1 = broken((d) => Object.assign(d.table.NY, { confirmed: true, fee, readOn: '2026-11-01' }));
    const p2 = broken((d) => Object.assign(d.table.NY, { confirmed: true, fee, source: 'test row, invented' }));
    const p3 = broken((d) => Object.assign(d.table.NY, { confirmed: true, source: 'test row, invented', readOn: '2026-11-01' }));
    const p4 = broken((d) => Object.assign(d.table.NY, { fee }));
    const p5 = broken((d) => Object.assign(d.table.NY, { days: 15 }));
    const p6 = broken((d) => Object.assign(d.table.NY, { renewal: { months: 12 } }));
    const p7 = broken((d) => Object.assign(d.systemFee, { cents: 16000 }));
    const p8 = broken((d) => Object.assign(d.table.NY, { confirmed: true, fee: { kind: 'fixed', cents: 300.5 }, source: 'test row, invented', readOn: '2026-11-01' }));
    const p9 = broken((d) => Object.assign(d.table.NY, { confirmed: true, fee, source: 'test row, invented', readOn: 'last week' }));
    const named = (p) => p.length > 0 && p.every((x) => /NY|system/i.test(x));
    check('a row made confirmed with no source fails the rule', named(p1), p1);
    check('a row made confirmed with no date read fails it', named(p2), p2);
    check('a confirmed row with neither a fee nor "no notice required" fails it', named(p3), p3);
    check('an unconfirmed row holding a fee, a deadline or a renewal fails it', named(p4) && named(p5) && named(p6), [p4, p5, p6]);
    check('an unconfirmed filing system fee holding an amount fails it', named(p7), p7);
    check('a fee that is not whole cents, and a date read that is not a date, fail it', named(p8) && named(p9), [p8, p9]);
    const ok = broken((d) => Object.assign(d.table.NY, { confirmed: true, fee, source: 'test row, invented', readOn: '2026-11-01', days: 15 }));
    const none = broken((d) => Object.assign(d.table.FL, { confirmed: true, noticeRequired: false, source: 'test row, invented', readOn: '2026-11-01' }));
    check('a confirmed row with its source, date and fee passes; so does one saying no notice is required', J(ok) === '[]' && J(none) === '[]', [ok, none]);
    const text = SRC('assets/js/bluesky-data.js') + SRC('assets/js/bluesky.js');
    check('the table is a script: neither file fetches anything', !/\bfetch\s*\(|XMLHttpRequest|import\s*\(/.test(text));
    check('no vendor name or forbidden word in either file\'s text a sponsor could see', L.leakCheck(text.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '')).ok, L.leakCheck(text.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '')));
  },

  pick({ check }) {
    const NS = load();
    const ws = sample();
    const f = NS.filings.facts(ws, ws.offerings[0]);
    const p = NS.bluesky.pick(f);
    check('the states ticked are New York, California and Texas (an approved, unfunded subscription counts)', J(p) === '["CA","NY","TX"]', p);
    check('pick is exactly the states of facts.byState, sorted', J(p) === J(Object.keys(f.byState).sort()), { pick: p, byState: Object.keys(f.byState) });
    check('the investor abroad, the investor with no address, the declined and the pending subscriptions add no state', p.indexOf('FL') < 0 && p.indexOf('WA') < 0 && f.outsideUS.investors === 1 && f.unplaced.investors === 1, { outsideUS: f.outsideUS, unplaced: f.unplaced });
    check('pick reads facts.byState and nothing else (a facts object with only byState)', J(NS.bluesky.pick({ byState: { WA: { firstSale: '2026-01-02', sold: 1, investors: 1 }, AZ: { firstSale: '2026-01-01', sold: 1, investors: 1 } } })) === '["AZ","WA"]');
    check('no sale, no state', J(NS.bluesky.pick({ byState: {} })) === '[]' && J(NS.bluesky.pick(null)) === '[]');
  },

  fees({ check }) {
    const NS = load();
    const B = NS.bluesky;
    const ws = sample();
    const f = NS.filings.facts(ws, ws.offerings[0]);
    const shipped = B.fees(blank(NS.blueskyData), ['CA', 'NY'], f);
    check('with the shipped table every ticked state gives a line with no amount, the filing system\'s fee is its own line with none, and open is true', shipped.lines.length === 3 && shipped.lines.every((l) => l.cents === null && l.passThrough === true) && shipped.lines[0].state === 'CA' && /California/.test(shipped.lines[0].label) && shipped.lines[1].state === 'NY' && !shipped.lines[2].state && /Filing system fee/.test(shipped.lines[2].label) && shipped.open === true, shipped);
    // A table the check passes in: every row a test row with an invented source.
    const T = blank(NS.blueskyData);
    const mark = (code, more) => Object.assign(T.table[code], { confirmed: true, noticeRequired: true, source: 'test row, invented for this check', readOn: '2026-11-01' }, more);
    mark('NY', { fee: { kind: 'fixed', cents: 30000 } });
    mark('CA', { fee: { kind: 'tiered', basis: 'offered', tiers: [{ upTo: 1000000, cents: 30000 }, { upTo: null, cents: 120000 }] } });
    mark('TX', { fee: { kind: 'tiered', basis: 'soldInState', tiers: [{ upTo: 50000, cents: 10000 }, { upTo: null, cents: 50000 }] } });
    mark('IL', { fee: { kind: 'percent', basis: 'offered', rate: 0.001, minCents: 10000, maxCents: 100000 } });
    mark('FL', { noticeRequired: false });
    Object.assign(T.systemFee, { confirmed: true, cents: 16000, appliesTo: 'initial', source: 'test row, invented for this check', readOn: '2026-11-01' });
    check('the test table itself keeps the rule', J(B.problems(T)) === '[]', B.problems(T));
    const cents = (q, code) => (q.lines.find((l) => l.state === code) || {}).cents;
    const q = B.fees(T, ['CA', 'FL', 'IL', 'NY', 'TX'], f);
    check('a fixed fee gives its cents (New York $300)', cents(q, 'NY') === 30000, q.lines);
    check('a tiered fee on the amount offered picks its tier ($2,000,000 offered: $1,200)', cents(q, 'CA') === 120000, q.lines);
    check('a tiered fee on the amount sold in the state picks its tier ($25,000 sold in Texas: $100)', cents(q, 'TX') === 10000, q.lines);
    check('a percent fee applies its rate up to its maximum (0.1% of $2,000,000 is $2,000; the maximum is $1,000)', cents(q, 'IL') === 100000, q.lines);
    const at = (total) => B.fees(T, ['CA', 'IL'], Object.assign({}, f, { total }));
    check('the tier and the percentage follow the amount: $500,000 offered gives $300 and $500; $50,000 gives the $100 minimum', cents(at(500000), 'CA') === 30000 && cents(at(500000), 'IL') === 50000 && cents(at(50000), 'IL') === 10000, [at(500000).lines, at(50000).lines]);
    check('an Indefinite offering amount leaves a fee on the amount offered without an amount', cents(at('Indefinite'), 'CA') === null && cents(at('Indefinite'), 'IL') === null && at('Indefinite').open === true, at('Indefinite').lines);
    check('a state whose row says no notice is required gives no line and is listed as needing none', !q.lines.some((l) => l.state === 'FL') && J(q.none) === '["FL"]', q);
    check('the filing system\'s fee is one line of its own, at its confirmed amount', q.lines.filter((l) => /Filing system fee/.test(l.label)).length === 1 && q.lines[q.lines.length - 1].cents === 16000 && q.lines.length === 5, q.lines);
    check('open is false when every line has an amount', q.open === false, q);
    const withOpen = B.fees(T, ['NY', 'WA'], f);
    check('one state still unconfirmed makes open true, and its line has no amount', withOpen.open === true && cents(withOpen, 'WA') === null && cents(withOpen, 'NY') === 30000, withOpen);
    const noSource = copy(T);
    noSource.table.NY.source = '';
    check('a row marked confirmed with no source gives no amount', cents(B.fees(noSource, ['NY'], f), 'NY') === null);
    const lines = NS.filings.orderLines('bluesky', { passThrough: q.lines });
    check('through orderLines the amount due is the $100 service fee plus the amounts known ($100 + $1,200 + $1,000 + $300 + $100 + $160 = $2,860)', lines.dueCents === 286000 && lines.openFees === false && lines.lines[0].cents === 10000, lines);
    const open2 = NS.filings.orderLines('bluesky', { passThrough: withOpen.lines });
    check('with a fee open the amount due counts only what is known, and says fees are open', open2.dueCents === 10000 + 30000 + 16000 && open2.openFees === true, open2);
    check('nothing ticked, nothing to order', J(B.fees(T, [], f).lines) === '[]' && J(B.fees(T, ['FL'], f).lines) === '[]');
  },

  package({ check }) {
    const NS = load();
    const B = NS.bluesky;
    const ws = sample();
    NS.filings.recordFiled(ws, 'o1', { type: 'D', filedOn: '2026-10-20', accession: '0001234567-26-000111', source: 'self' });
    NS.filings.recordFiled(ws, 'o1', { type: 'D/A', filedOn: '2026-11-01', accession: '0001234567-26-000222', source: 'self' });
    NS.filings.setEdgar(ws, 'o1', { cik: '0001234567' });
    const before = J(ws);
    const p = B.pack(ws, ws.offerings[0], ['CA', 'NY', 'TX', 'WA']);
    check('the issuer\'s name and CIK', p.issuer && p.issuer.name === 'Fund o1' && p.issuer.cik === '0001234567', p.issuer);
    check('the accession number of the latest filed notice', p.accession === '0001234567-26-000222' && p.filedOn === '2026-11-01', p);
    const s = (c) => (p.states || []).find((x) => x.code === c) || {};
    check('each state with its first sale date, amount sold and number of investors', s('NY').firstSale === '2026-10-03' && s('NY').sold === 150000 && s('NY').investors === 2 && s('CA').sold === 75000 && s('CA').investors === 1 && s('TX').firstSale === '2026-10-12' && s('TX').sold === 25000 && s('NY').name === 'New York', p.states);
    check('a state ticked by hand with no sale in it is listed with none', s('WA').firstSale === '' && s('WA').sold === 0 && s('WA').investors === 0, s('WA'));
    check('the admin\'s contact', p.contact && p.contact.name === 'Ann Admin' && p.contact.email === 'ann@sample.test' && p.contact.phone === '555 0100', p.contact);
    const noTeam = sample();
    delete noTeam.team;
    noTeam.tenant.support.team = 'Sample Investor Relations';
    const pc = B.pack(noTeam, noTeam.offerings[0], ['NY']).contact;
    check('with no team list on record (a workspace never opened at Team), the firm\'s support contact', pc.name === 'Sample Investor Relations' && pc.email === 'admin@sample.test' && pc.phone === '555 0100', pc);
    const text = J(p);
    check('it holds no investor\'s name or address', !/Investor [a-z]|Elm St|Oak Ave|Bay St|Lamar|Albany|Buffalo|Fresno|Austin|Paris|1220|1420|9370|7870/.test(text), text);
    check('and the amount offered (a fee may depend on it)', p.offered === 2000000, p.offered);
    check('making it writes nothing to the workspace', J(ws) === before);
  },

  results({ check }) {
    const calls = [];
    const NS = load({ audit: { log: (w, e) => (calls.push(e), e) } });
    const B = NS.bluesky;
    const F = NS.filings;
    const ws = sample();
    const o = ws.offerings[0];
    F.recordFiled(ws, 'o1', { type: 'D', filedOn: '2026-10-20', accession: '0001234567-26-000111', source: 'self' });
    // A test row for New York (invented source); California stays unconfirmed.
    const T = blank(NS.blueskyData);
    Object.assign(T.table.NY, { confirmed: true, noticeRequired: true, fee: { kind: 'fixed', cents: 30000 }, renewal: { months: 12, fee: { kind: 'fixed', cents: 25000 } }, source: 'test row, invented for this check', readOn: '2026-11-01' });
    const ord = B.placeOrder(ws, o, ['CA', 'NY'], { by: 'Ann Admin', data: T });
    const pass = ((ord && ord.lines) || []).filter((l) => l.passThrough);
    check('the order: $100 service, the two states\' lines and the filing system\'s line, every pass-through line with no amount', !!ord && ord.kind === 'bluesky' && ord.lines[0].cents === 10000 && pass.length === 3 && pass.every((l) => l.cents === null) && ord.dueCents === 10000 && ord.openFees === true, ord);
    const st = () => ws.filings.offerings.o1.states;
    check('the quoted fee is kept per state on the record and in the package (New York $300; California none)', st().NY.quotedCents === 30000 && st().CA.quotedCents === null && st().NY.status === 'ordered' && st().CA.status === 'ordered' && ord.package.states.find((x) => x.code === 'NY').quotedCents === 30000 && ord.package.states.find((x) => x.code === 'CA').quotedCents === null, { states: st(), pkg: ord && ord.package });
    const r1 = B.recordResult(ws, 'o1', 'NY', { filedOn: '2026-11-10', efdId: 'NY-123', feeCents: 35000, renewsOn: '2027-11-10' }, '2026-11-12');
    check('recording New York\'s result sets it filed with its date, filing ID, fee paid and renewal date', !!r1 && st().NY.status === 'filed' && st().NY.filedOn === '2026-11-10' && st().NY.efdId === 'NY-123' && st().NY.feeCents === 35000 && st().NY.renewsOn === '2027-11-10' && st().NY.source === 'portal', st().NY);
    check('the quoted fee is kept beside the fee paid, and the difference is reported ($50 more)', st().NY.quotedCents === 30000 && B.difference(st().NY) === 5000 && r1.difference === 5000, { NY: st().NY, r1 });
    const line = (x, code) => x.lines.find((l) => l.state === code);
    check('the order\'s New York line now carries the fee paid; the amount due counts it; fees are still open; the order is only partly filed', line(ord, 'NY').cents === 35000 && line(ord, 'CA').cents === null && ord.dueCents === 45000 && ord.openFees === true && ord.status === 'partly-filed', ord);
    const r2 = B.recordResult(ws, 'o1', 'CA', { filedOn: '2026-11-11', efdId: '', feeCents: 20000, renewsOn: '', systemFeeCents: 16000 }, '2026-11-12');
    check('with no quoted fee there is no difference to report', !!r2 && r2.difference === null && B.difference(st().CA) === null);
    check('once every state is filed and every fee known the order is done, at cost: $100 + $350 + $200 + $160 due', ord.openFees === false && ord.status === 'done' && ord.dueCents === 81000 && ord.lines.find((l) => /Filing system fee/.test(l.label)).cents === 16000, ord);
    const d = F.due(ws, '2026-11-12', { states: T }).filter((x) => /^state-/.test(x.kind));
    check('no first-notice reminder is left for New York or California (Texas, not ordered, keeps its own); New York\'s renewal is on its date', d.map((x) => x.key).join() === 'state-first:o1:TX,state-renewal:o1:NY' && d[1].due === '2027-11-10', d);
    const bad = [
      B.recordResult(ws, 'o1', 'NY', { filedOn: '2026-11-20', feeCents: 1 }, '2026-11-12'),
      B.recordResult(ws, 'o1', 'NY', { filedOn: '2026-11-10', feeCents: -1 }, '2026-11-12'),
      B.recordResult(ws, 'o1', 'NY', { filedOn: '2026-11-10', feeCents: 10.5 }, '2026-11-12'),
      B.recordResult(ws, 'o1', 'NY', { filedOn: '2026-11-10', feeCents: 1, renewsOn: 'soon' }, '2026-11-12'),
      B.recordResult(ws, 'o1', 'ZZ', { filedOn: '2026-11-10', feeCents: 1 }, '2026-11-12'),
      B.recordResult(ws, 'nosuch', 'NY', { filedOn: '2026-11-10', feeCents: 1 }, '2026-11-12')
    ];
    check('a future date, a fee that is not whole cents, a renewal date that is not a date, an unknown state or offering are refused and change nothing', bad.every((x) => x === null) && st().NY.feeCents === 35000 && st().NY.filedOn === '2026-11-10', bad);
    const ren = B.placeOrder(ws, o, ['NY'], { by: 'Ann Admin', data: NS.blueskyData, renewal: true });
    check('a renewal order: the $50 service fee plus New York\'s line, nothing else, "$50 due"', !!ren && ren.kind === 'bluesky-renewal' && ren.lines.length === 2 && ren.lines[0].cents === 5000 && ren.lines[1].state === 'NY' && ren.lines[1].cents === null && ren.dueCents === 5000 && ren.openFees === true, ren);
    check('the state stays filed, with its renewal ordered', st().NY.filedOn === '2026-11-10' && st().NY.status === 'renewal-ordered', st().NY);
    const ren2 = B.placeOrder(ws, o, ['NY'], { by: 'Ann Admin', data: T, renewal: true });
    check('with a confirmed renewal fee the quote is kept on the record (New York $250), and the line still has no amount', !!ren2 && st().NY.quotedCents === 25000 && ren2.lines[1].cents === null && ren2.lines.length === 2, { NY: st().NY, ren2 });
    F.cancelOrder(ws, ren2.id);
    const r3 = B.recordResult(ws, 'o1', 'NY', { filedOn: '2026-11-12', efdId: 'NY-124', feeCents: 25000, renewsOn: '2027-11-12' }, '2026-11-12');
    check('the renewal\'s result goes to the renewal order still open (not the cancelled one) and sets the next renewal date', !!r3 && st().NY.status === 'filed' && st().NY.renewsOn === '2027-11-12' && ren.lines[1].cents === 25000 && ren.dueCents === 30000 && ren2.lines[1].cents === null, { ren, ren2, NY: st().NY });
    check('placing an order with no state, or for an unknown offering, records nothing', B.placeOrder(ws, o, [], { by: 'x', data: T }) === null && B.placeOrder(ws, { id: 'nosuch' }, ['NY'], { by: 'x', data: T }) === null && ws.filings.orders.length === 3);
    check('each result is in the change log', calls.filter((c) => /State notice result recorded/.test(c.action)).length === 3, calls.map((c) => c.action));
  },

  partly({ check }) {
    const NS = load();
    const B = NS.bluesky;
    const F = NS.filings;
    const ws = sample();
    const o = ws.offerings[0];
    F.recordFiled(ws, 'o1', { type: 'D', filedOn: '2026-10-20', accession: '0001234567-26-000111', source: 'self' });
    const ord = B.placeOrder(ws, o, ['CA', 'NY'], { by: 'Ann Admin', data: NS.blueskyData });
    check('an order for two states (California and New York) is recorded', !!ord && ord.lines.filter((l) => l.state).length === 2 && ord.status === 'recorded', ord);
    const said = () => (typeof B.orderStatus === 'function' ? B.orderStatus(ws, ord) : 'no orderStatus()');
    check('before any result it reads Recorded, no state filed', J(said()) === J({ label: 'Recorded', filed: 0, total: 2, open: ['California', 'New York'] }), said());
    const r1 = B.recordResult(ws, 'o1', 'NY', { filedOn: '2026-11-10', efdId: 'NY-1', feeCents: 30000, renewsOn: '' }, '2026-11-12');
    check('New York\'s result is recorded', !!r1 && ws.filings.offerings.o1.states.NY.status === 'filed', r1);
    check('with one of two states filed the order is not filed and not done', ord.status !== 'filed' && ord.status !== 'done', ord.status);
    check('it is partly filed', ord.status === 'partly-filed', ord.status);
    check('it reads "Partly filed (1 of 2)" with California still open', J(said()) === J({ label: 'Partly filed (1 of 2)', filed: 1, total: 2, open: ['California'] }), said());
    const r2 = B.recordResult(ws, 'o1', 'CA', { filedOn: '2026-11-11', efdId: 'CA-1', feeCents: 20000, renewsOn: '' }, '2026-11-12');
    check('the second result makes the order filed (every state has its result; the filing system\'s fee is still open)', !!r2 && ord.status === 'filed' && ord.openFees === true, { status: ord.status, openFees: ord.openFees });
    check('it reads "Filed" with no state open', J(said()) === J({ label: 'Filed', filed: 2, total: 2, open: [] }), said());
    const r3 = B.recordResult(ws, 'o1', 'CA', { filedOn: '2026-11-11', efdId: 'CA-1', feeCents: 20000, renewsOn: '', systemFeeCents: 15000 }, '2026-11-12');
    check('with the filing system\'s fee known the order is done and reads "Done"', !!r3 && ord.status === 'done' && ord.openFees === false && said().label === 'Done', { status: ord.status, said: said() });
    const three = sample();
    F.recordFiled(three, 'o1', { type: 'D', filedOn: '2026-10-20', accession: '0001234567-26-000111', source: 'self' });
    const o3 = B.placeOrder(three, three.offerings[0], ['CA', 'NY', 'TX'], { by: 'Ann Admin', data: NS.blueskyData });
    B.recordResult(three, 'o1', 'TX', { filedOn: '2026-11-10', feeCents: 1000 }, '2026-11-12');
    const s3 = typeof B.orderStatus === 'function' ? B.orderStatus(three, o3) : null;
    check('three states with one result: "Partly filed (1 of 3)", California and New York still open', !!o3 && o3.status === 'partly-filed' && !!s3 && s3.label === 'Partly filed (1 of 3)' && J(s3.open) === J(['California', 'New York']), { status: o3 && o3.status, s3 });
  },

  matrix({ check }) {
    const NS = load();
    const D = NS.blueskyData;
    const B = NS.bluesky;
    const keys = Object.keys(D.table || {});
    const conf = keys.filter((k) => D.table[k].confirmed === true);
    const head = (SRC('assets/js/bluesky-data.js').match(/^\/\*[\s\S]*?\*\//) || [''])[0];
    check('the rule holds for every row of the shipped table', J(B.problems(D)) === '[]', B.problems(D));
    check('at least one row is confirmed from the matrix', conf.length > 0, conf.length);
    check('the table\'s header records the matrix\'s address and the SHA-256 of the file read', head.indexOf(MATRIX_URL) >= 0 && /SHA-256[^\n]*\b[0-9a-f]{64}\b/.test(head), head.slice(0, 400));
    check('asOf is a date', isDay(D.asOf), D.asOf);
    check('every confirmed row cites the matrix\'s address and a page, and was read on or after the matrix\'s date', conf.every((k) => new RegExp(`^${MATRIX_URL.replace(/[.]/g, '\\.')}, page [1-4]$`).test(D.table[k].source) && isDay(D.table[k].readOn) && D.table[k].readOn >= D.asOf), conf.filter((k) => !/page [1-4]$/.test(D.table[k].source) || D.table[k].readOn < D.asOf));
    // Every one of the 52 rows is either confirmed from the matrix or left unconfirmed with no amount (the rule above).
    const open = keys.filter((k) => D.table[k].confirmed !== true);
    console.log(`  matrix: ${conf.length} of ${keys.length} rows confirmed; unconfirmed: ${open.join(', ') || 'none'}`);
    check(`the rows the matrix does not settle are left unconfirmed, with no amount: ${open.join(', ')} (Montana: its rule reads "$200 plus .001 of average" with a combined maximum printed "$1.000"; West Virginia: "Fixed & Variable" with no variable calculation given)`, J(open) === J(['MT', 'WV']) && open.every((k) => D.table[k].fee === null && D.table[k].days === null && D.table[k].renewal === null), open);
    check('the filing system\'s fee is not in the matrix: it stays a line with no amount', D.systemFee.confirmed === false && D.systemFee.cents === null);
    check('the matrix gives no deadline: no row holds days (state reminders stay without a due date)', keys.every((k) => D.table[k].days === null), keys.filter((k) => D.table[k].days !== null));
    check('the only renewal period the matrix gives is New York\'s "Every four years. Same as New Notice Fee" (page 2): 48 months at the new notice fee', J(keys.filter((k) => D.table[k].renewal)) === '["NY"]' && D.table.NY.renewal.months === 48 && J(D.table.NY.renewal.fee) === J(D.table.NY.fee), D.table.NY.renewal);
    // Three whole orders worked by hand from the matrix (page references), against fees() and orderLines().
    const facts = (total, states) => ({ total, byState: states.reduce((a, c) => ((a[c] = { firstSale: '2026-11-02', sold: 50000, investors: 1 }), a), {}) });
    const work = (states, total) => {
      const q = B.fees(D, states, facts(total, states));
      const lines = NS.filings.orderLines('bluesky', { passThrough: q.lines });
      const byCode = {};
      q.lines.forEach((l) => l.state && (byCode[l.state] = l.cents));
      return { byCode, none: q.none, due: lines.dueCents, open: lines.openFees, system: q.lines.filter((l) => !l.state).map((l) => l.cents) };
    };
    // 1. Fixed fees only: Alabama $300 (p.1), California $300 (p.1), Illinois $100 (p.1). $100 + $700 = $800 due.
    const w1 = work(['AL', 'CA', 'IL'], 2000000);
    check('order 1 by hand (fixed fees only): Alabama $300, California $300, Illinois $100 (page 1); $100 service + $700 = $800 due, the filing system\'s fee open', J(w1.byCode) === J({ AL: 30000, CA: 30000, IL: 10000 }) && w1.due === 80000 && w1.open === true && J(w1.system) === '[null]', w1);
    // 2. Fees on the amount offered ("EDGAR offering"), $2,000,000 offered: New York $1,200 ($500,001+, p.2), Massachusetts
    //    $250 (up to $2M, p.2), Texas .1% of $2,000,000 = $2,000, max $500 (p.3), Utah $100 ($500,001+, p.3).
    //    $100 + $2,050 = $2,150 due. At $400,000 offered: New York $300, Massachusetts $250, Texas $400, Utah $0: $1,050 due.
    const w2 = work(['MA', 'NY', 'TX', 'UT'], 2000000);
    const w2b = work(['MA', 'NY', 'TX', 'UT'], 400000);
    check('order 2 by hand (fees on the amount offered), $2,000,000 offered: New York $1,200, Massachusetts $250, Texas $500 (its maximum), Utah $100; $2,150 due', J(w2.byCode) === J({ MA: 25000, NY: 120000, TX: 50000, UT: 10000 }) && w2.due === 215000, w2);
    check('the same order at $400,000 offered: New York $300, Massachusetts $250, Texas $400 (.1%), Utah $0; $1,050 due', J(w2b.byCode) === J({ MA: 25000, NY: 30000, TX: 40000, UT: 0 }) && w2b.due === 105000, w2b);
    check('an Indefinite amount offered leaves those fees without an amount', Object.values(work(['MA', 'NY', 'TX', 'UT'], 'Indefinite').byCode).every((c) => c === null));
    // 3. A state needing no notice: Florida * (p.1), Georgia $250 + $10 processing fee (p.1), Kansas $0 (p.1).
    //    No line for Florida; $100 + $260 + $0 = $360 due.
    const w3 = work(['FL', 'GA', 'KS'], 2000000);
    check('order 3 by hand (a state needing no notice): Florida * gives no line and is listed as needing none; Georgia $260 ($250 plus the $10 processing fee); Kansas $0; $360 due', J(w3.none) === '["FL"]' && J(w3.byCode) === J({ GA: 26000, KS: 0 }) && w3.due === 36000, w3);
    // Fees on the amount offered in the state ("State Offering"): the portal does not hold that amount, so no amount is given.
    const w4 = work(['AR', 'DE', 'MN', 'PR'], 2000000);
    check('a fee on the amount offered in the state (Arkansas, Delaware, Minnesota, Puerto Rico: "State Offering") gives no amount: the portal does not hold that amount', Object.values(w4.byCode).length === 4 && Object.values(w4.byCode).every((c) => c === null) && w4.open === true, w4);
    check('Minnesota keeps the matrix\'s own rule: $100 plus .1% of the state offering, the .1% at most $200, at most $300 combined (page 2)', J(D.table.MN.fee) === J({ kind: 'fixedPlusPercent', basis: 'stateOffering', cents: 10000, rate: 0.001, maxRateCents: 20000, maxCents: 30000 }), D.table.MN.fee);
    // The kind the three could not express, on a test row with an invented source.
    const T = copy(D);
    Object.assign(T.table.MN, { fee: { kind: 'fixedPlusPercent', basis: 'offered', cents: 10000, rate: 0.001, maxRateCents: 20000, maxCents: 30000 }, source: 'test row, invented for this check' });
    const mn = (total) => B.fees(T, ['MN'], facts(total, ['MN'])).lines[0].cents;
    check('fixedPlusPercent: $100 plus .1%: $50,000 gives $150; $150,000 gives $250; $1,000,000 gives $300 (the .1% capped at $200)', mn(50000) === 15000 && mn(150000) === 25000 && mn(1000000) === 30000, [mn(50000), mn(150000), mn(1000000)]);
    const T2 = copy(T);
    T2.table.MN.fee.maxCents = 25000;
    check('fixedPlusPercent: the combined maximum caps the sum', B.fees(T2, ['MN'], facts(1000000, ['MN'])).lines[0].cents === 25000);
    T2.table.MN.fee.rate = 2;
    check('fixedPlusPercent with a rate that is not between 0 and 1 breaks the rule', B.problems(T2).some((p) => /MN/.test(p)), B.problems(T2));
    const T3 = copy(D);
    T3.table.GA.fee.parts = [25000, 2000];
    check('a fixed fee given in parts (Georgia) whose parts do not add up to it breaks the rule', B.problems(T3).some((p) => /GA/.test(p)), B.problems(T3));
    const T4 = copy(D);
    Object.assign(T4.table.AL, { days: 15 });
    const ws = sample();
    ws.investors.push(inv('al', '1 Dexter Ave, Montgomery, AL 36104'));
    ws.requests.push(accept(ws, sub('r9', 'al', 'o1', 'approved', 5000000, '2026-11-02')));
    const dAL = NS.filings.due(ws, '2026-11-03', { states: T4.table }).find((x) => x.key === 'state-first:o1:AL');
    const dAL0 = NS.filings.due(ws, '2026-11-03', { states: D.table }).find((x) => x.key === 'state-first:o1:AL');
    check('a state reminder carries a date where a row gives its days (a test row: 15 days after 2026-11-02) and none where it does not (the shipped table)', !!dAL && !!dAL.due && !!dAL0 && !dAL0.due, { dAL, dAL0 });
    const at = process.argv.indexOf('--matrix-text');
    if (at < 0) return;
    const text = fs.readFileSync(process.argv[at + 1], 'utf8');
    const printed = (text.match(/\(As of ([A-Z][a-z]+ \d{1,2}, \d{4})\)/) || [])[1] || '';
    const printedIso = printed ? new Date(`${printed} 00:00:00 UTC`).toISOString().slice(0, 10) : '';
    check(`asOf equals the date printed on the matrix (${printed})`, !!printedIso && D.asOf === printedIso, { asOf: D.asOf, printed });
    const blocks = matrixBlocks(text);
    check('the matrix text gives a line for every one of the 52 jurisdictions', keys.every((k) => blocks[k]), keys.filter((k) => !blocks[k]));
    const bad = [];
    conf.forEach((k) => {
      const r = D.table[k];
      const b = blocks[k];
      if (!b) return bad.push(`${k}: no line in the matrix`);
      if (!r.source.endsWith(`page ${b.page}`)) bad.push(`${k}: source page is not ${b.page}`);
      if (r.noticeRequired === false) {
        if (!b.star) bad.push(`${k}: no notice required, but the matrix has no * on its line`);
        return;
      }
      if (b.star) bad.push(`${k}: the matrix marks it * (no Form D filing), the row says a notice is required`);
      feeFound(r.fee, b, `${k} fee`, bad);
      if (r.renewal && r.renewal.fee) feeFound(r.renewal.fee, b, `${k} renewal fee`, bad);
    });
    check('every confirmed row\'s amounts (fixed amount, each tier, each minimum and maximum, each rate) are on its state\'s line or block of the matrix text, on its page; a row saying no notice is required is marked * there', bad.length === 0, bad);
  },

  selfcheck({ check }) {
    const run = (args) => spawnSync(process.execPath, [__filename].concat(args), { encoding: 'utf8' });
    const u = run(['--case', 'nosuchcase']);
    check('an unknown --case name exits 1 with FAIL', u.status === 1 && /^FAIL /m.test(u.stdout) && /^BLUESKY MATH: FAIL \(cases run: 0\)/m.test(u.stdout), { status: u.status, out: u.stdout.slice(-300) });
    const e = run(['--case', '']);
    check('an empty case list exits 1 with FAIL', e.status === 1 && /^FAIL /m.test(e.stdout) && /^BLUESKY MATH: FAIL \(cases run: 0\)/m.test(e.stdout), { status: e.status, out: e.stdout.slice(-300) });
    const src = fs.readFileSync(__filename, 'utf8').split('\n');
    check('the gate markers are the first two lines, and the second gives the last line of a full run', src[0] === '// gate: node' && src[1] === `// last "BLUESKY MATH: PASS (cases run: ${Object.keys(cases).length})"`, src.slice(0, 2));
    const flow = fs.readFileSync(path.join(__dirname, 'bluesky-flow.js'), 'utf8').split('\n');
    check('the flow check\'s markers say a browser check of six parts', flow[0] === '// gate: browser' && flow[1] === '// last "BLUESKY FLOW: PASS (parts run: 6)"', flow.slice(0, 2));
  }
};

L.runParts(cases, { name: 'BLUESKY MATH', unit: 'cases', flag: '--case', browser: false });
