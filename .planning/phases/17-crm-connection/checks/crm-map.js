// gate: node
// last "CRM MAP: PASS (cases run: 6)"
// The one pure function that turns the workspace into the records the CRM may hold (plan 17-02; CRM-04, CRM-05, CRM-07;
// 17-RESEARCH 3.1-3.4; D-05, PD-9..PD-12). No server, no browser, no CRM: assets/js/crm-map.js on plain data only.
//   node crm-map.js [--case allow,stages,coinvestors,ref,amounts,export]
// Cases:
//   allow        two planted investors (every never-sent field of research 3.4 filled, lib17.planted) with a sent
//                invitation, a funded request and an envelope, the first with a co-investor with an email: first 3 contact
//                records and 2 deal records, each email the email field of one contact (so the absence test cannot pass on
//                an empty result); then every record's field names are in FIELDS[kind], the JSON of the records holds none
//                of the planted values, and the workspace is unchanged.
//   stages       one investor per row of research 3.3: stageOf gives the expected word; a server invitation overrides
//                the console's; the firm's accreditation rule is read from ws.integrations.rules ('all' keeps a 506(b)
//                signer at signed, 'none' makes a 506(c) signer accredited; 17-03, the 17-02 bug).
//   coinvestors  D-05, PD-9, PD-10: a co-investor with an email is its own contact on the main investor's deal; a joint
//                holder without an email is not sent; one address on two investor records is one contact.
//   ref          PD-11: refOf is 24 hex, stable, different per workspace, investor and offering; portal_ref equals it;
//                dealname '<shortName> · <title>'; an unmapped stage leaves dealstage out; PD-12 amounts.
//   amounts      no amount above 0, an empty phone, a one-word name and an investor without a valid email.
//   export       plan 17-04 (D-04, CRM-18, PD-28, PD-32, PD-33): COLUMNS exact; rows() for two planted investors (one
//                with a co-investor, one with emailPrefs.offering false) first gives exactly 3 rows, each planted email
//                the Email cell of one row; the main and co-investor rows on the same offering, 'yes' for the opted-out
//                one, the stage words; csv() neutralises '=1+2' and quotes 'A, B'; no planted value in the csv text;
//                it ends '\r\n'.
// assets/js/crm-map.js is required inside each case, so a missing or broken module is a FAIL line of that case.
const path = require('path');
const crypto = require('crypto');

const ROOT = path.resolve(__dirname, '..', '..', '..', '..');
const L = () => require('./lib17.js');
const M = () => require(path.join(ROOT, 'assets/js/crm-map.js'));
const sha256hex = (x) => crypto.createHash('sha256').update(x).digest('hex');
const clone = (x) => JSON.parse(JSON.stringify(x));
const WS = 'ws_crm_map_check';
const SETTINGS = Object.freeze({ pipelineId: 'default', stages: { invited: 'appointmentscheduled', started: 'qualifiedtobuy', signed: 'presentationscheduled', accredited: 'contractsent', funded: 'closedwon', cancelled: 'closedlost' }, on: true });
const refFor = (map, ws = WS) => (i, o) => map.refOf(ws, i, o, sha256hex);
const off = () => false;
/** An investor with the console's plain fields only (no planted values). */
const plain = (id, contact, email, extra = {}) => Object.assign({ id, contact, title: contact, type: 'individual', email, phone: '', onboarding: { status: 'invited' }, positions: [] }, extra);
const OFFERINGS = () => [
  { id: 'F-C', name: 'Harbor Ridge Fund C', shortName: 'Fund C', structure: { exemption: 'Rule 506(c)' } },
  { id: 'F-B', name: 'Harbor Ridge Fund B', shortName: 'Fund B', structure: { exemption: 'Rule 506(b)' } }
];
/** Every planted value as it stands, with the portal references taken out first (they are hex made from ids, not data). */
const textOf = (records) => JSON.stringify(records.map((r) => Object.assign({}, r, { fields: Object.assign({}, r.fields, r.fields.portal_ref ? { portal_ref: '<ref>' } : {}) })));

const parts = {
  allow({ check }) {
    const map = M();
    const lib = L();
    const a = lib.planted('INV-11', 'Ana Example');
    const b = lib.planted('INV-12', 'Ben Sample');
    a.investor.coInvestor = { first: 'Cy', last: 'Example', name: 'Cy Example', email: 'cy.example@investor.example', added: '2026-11-01T00:00:00.000Z' };
    a.investor.onboarding = { status: 'invited', offeringId: 'F-C' };
    b.investor.onboarding = { status: 'invited', offeringId: 'F-C' };
    a.investor.positions = [];
    b.investor.positions = [];
    const ws = {
      offerings: OFFERINGS(),
      investors: [a.investor, b.investor],
      invitations: [
        { id: 'ivt_a', investorId: 'INV-11', offeringId: 'F-C', status: 'sent', cents: 2500000 },
        { id: 'ivt_b', investorId: 'INV-12', offeringId: 'F-C', status: 'sent', cents: 5000000 }
      ],
      requests: [
        { id: 'req_a', type: 'subscription', investorId: 'INV-11', offeringId: 'F-C', cents: 2500000, status: 'funded', envelopeId: 'env_a' },
        { id: 'req_b', type: 'subscription', investorId: 'INV-12', offeringId: 'F-C', cents: 5000000, status: 'funded', envelopeId: 'env_b' }
      ],
      envelopes: [
        { id: 'env_a', status: 'completed', signers: [{ investorId: 'INV-11', status: 'signed' }, { co: true, status: 'signed' }] },
        { id: 'env_b', status: 'completed', signers: [{ investorId: 'INV-12', status: 'signed' }] }
      ]
    };
    const before = clone(ws);
    const recs = map.records(ws, [], SETTINGS, off, refFor(map));
    const contacts = recs.filter((r) => r.kind === 'contact');
    const deals = recs.filter((r) => r.kind === 'deal');
    check('records() gives exactly 3 contact records and 2 deal records', contacts.length === 3 && deals.length === 2, [contacts.length, deals.length]);
    const emails = contacts.map((r) => r.fields.email).sort();
    check("each planted investor's email and the co-investor's is one contact's email field", JSON.stringify(emails) === JSON.stringify([a.investor.email, b.investor.email, 'cy.example@investor.example'].sort()), emails);
    const FIELDS = map.FIELDS;
    check('FIELDS is frozen and is exactly the allow-list', Object.isFrozen(FIELDS) && Object.isFrozen(FIELDS.contact) && Object.isFrozen(FIELDS.deal) && JSON.stringify(FIELDS) === JSON.stringify({ contact: ['email', 'firstname', 'lastname', 'phone', 'portal_offering_emails_off'], deal: ['dealname', 'amount', 'pipeline', 'dealstage', 'portal_ref'] }));
    const outside = recs.flatMap((r) => Object.keys(r.fields).filter((k) => !FIELDS[r.kind].includes(k)).map((k) => `${r.key}.${k}`));
    check("every record's field names are in FIELDS[kind]", recs.length > 0 && outside.length === 0, outside);
    const text = textOf(recs);
    const leaked = a.secrets.concat(b.secrets).filter((s) => text.includes(s));
    check(`the records hold none of the ${a.secrets.length + b.secrets.length} planted values`, leaked.length === 0, `${leaked.length} found`);
    check('records() did not change the workspace', JSON.stringify(ws) === JSON.stringify(before));
  },

  stages({ check }) {
    const map = M();
    check('STAGES and LABELS are the six portal stages', JSON.stringify(map.STAGES) === JSON.stringify(['invited', 'started', 'signed', 'accredited', 'funded', 'cancelled']) && map.LABELS.accredited === 'Accredited' && map.LABELS.cancelled === 'Cancelled');
    const ws = { offerings: OFFERINGS(), investors: [], invitations: [], requests: [], envelopes: [] };
    const signedEnv = (id, investorId) => ({ id, status: 'completed', signers: [{ investorId, status: 'signed' }] });
    const row = (id, off, { inv = 'sent', req = null, env = null, verify = null, positions = [], onboarding } = {}) => {
      const i = plain(id, `Stage ${id}`, `${id.toLowerCase()}@investor.example`, { positions, onboarding: onboarding || { status: 'invited', offeringId: off } });
      if (verify) i.verify = { accreditation: verify };
      ws.investors.push(i);
      if (inv) ws.invitations.push({ id: `ivt_${id}`, investorId: id, offeringId: off, status: inv });
      if (env) ws.envelopes.push(env);
      if (req) ws.requests.push(Object.assign({ id: `req_${id}`, type: 'subscription', investorId: id, offeringId: off, cents: 1000000 }, req));
      return [id, off];
    };
    const cases = [
      ['sent', row('S1', 'F-C', { inv: 'sent' }), 'invited'],
      ['opened', row('S2', 'F-C', { inv: 'opened' }), 'invited'],
      ['in_progress', row('S3', 'F-C', { inv: 'in_progress' }), 'started'],
      ['completed with a completed envelope', row('S4', 'F-C', { inv: 'completed', req: { status: 'pending', envelopeId: 'env_S4' }, env: signedEnv('env_S4', 'S4') }), 'signed'],
      ['signed, accreditation verified', row('S5', 'F-C', { inv: 'completed', req: { status: 'approved', envelopeId: 'env_S5' }, env: { id: 'env_S5', status: 'sent', signers: [{ investorId: 'S5', status: 'signed' }, { co: true, status: 'sent' }] }, verify: { status: 'verified', connection: 'provider' } }), 'accredited'],
      ['signed, self-certified on a 506(c) offering', row('S6', 'F-C', { inv: 'completed', req: { status: 'approved', envelopeId: 'env_S6' }, env: signedEnv('env_S6', 'S6'), verify: { status: 'verified', connection: 'self' } }), 'signed'],
      ['signed on a 506(b) offering', row('S7', 'F-B', { inv: 'completed', req: { status: 'approved', envelopeId: 'env_S7' }, env: signedEnv('env_S7', 'S7') }), 'accredited'],
      ['funded request', row('S8', 'F-C', { inv: 'completed', req: { status: 'funded', envelopeId: 'env_S8' }, env: signedEnv('env_S8', 'S8') }), 'funded'],
      ['position with an amount', row('S9', 'F-B', { inv: null, positions: [{ offeringId: 'F-B', amount: 50000, date: '2026-10-01' }] }), 'funded'],
      ['cancelled', row('S10', 'F-C', { inv: 'cancelled' }), 'cancelled'],
      ['expired with nothing signed', row('S11', 'F-C', { inv: 'expired' }), 'cancelled'],
      ['expired after signing', row('S12', 'F-C', { inv: 'expired', req: { status: 'approved', envelopeId: 'env_S12' }, env: signedEnv('env_S12', 'S12') }), 'signed'],
      ['rejected request', row('S13', 'F-C', { inv: 'completed', req: { status: 'rejected' } }), 'cancelled'],
      ['onboarding in progress for that offering', row('S14', 'F-C', { inv: null, onboarding: { status: 'in_progress', offeringId: 'F-C' } }), 'started'],
      ['nothing yet', row('S15', 'F-C', { inv: null }), '']
    ];
    for (const [name, [id, offId], want] of cases) {
      const inv = ws.investors.find((x) => x.id === id);
      const got = map.stageOf(ws, inv, offId, []);
      check(`${name}: ${want || "''"}`, got === want, got);
    }
    const s1 = ws.investors.find((x) => x.id === 'S1');
    const server = [{ investorId: 'S1', offeringId: 'F-C', status: 'in_progress' }];
    check("a server invitation 'in_progress' overrides a console 'sent'", map.stageOf(ws, s1, 'F-C', server) === 'started', map.stageOf(ws, s1, 'F-C', server));
    const s10 = ws.investors.find((x) => x.id === 'S10');
    check("a server invitation 'expired' with nothing signed is cancelled", map.stageOf(ws, s10, 'F-C', [{ investorId: 'S10', offeringId: 'F-C', status: 'expired' }]) === 'cancelled');
    // The firm's "Require verified accreditation" rule, where the console keeps it (assets/js/integrations.js
    // ensure(ws).rules = ws.integrations.rules; the server refuses a top-level 'rules' key).
    const withRule = (rule) => Object.assign({}, ws, { integrations: { rules: { accreditationFor: rule } } });
    const s7 = ws.investors.find((x) => x.id === 'S7');
    const s4 = ws.investors.find((x) => x.id === 'S4');
    const all = map.stageOf(withRule('all'), s7, 'F-B', []);
    check("rule 'all' (ws.integrations.rules): signed on a 506(b) offering without verification stays 'signed'", all === 'signed', all);
    const none = map.stageOf(withRule('none'), s4, 'F-C', []);
    check("rule 'none' (ws.integrations.rules): signed on a 506(c) offering is 'accredited'", none === 'accredited', none);
  },

  coinvestors({ check }) {
    const map = M();
    const ana = plain('INV-1', 'Ana Example', 'ana@investor.example', {
      coInvestor: { first: 'Ben', last: 'Example', name: 'Ben Example', email: 'ben@investor.example', added: '2026-11-01T00:00:00.000Z' },
      holders: [{ first: 'Holly', last: 'Holder' }]
    });
    const ws = { offerings: OFFERINGS(), investors: [ana], invitations: [{ id: 'ivt_1', investorId: 'INV-1', offeringId: 'F-C', status: 'sent', cents: 1000000 }] };
    let recs = map.records(ws, [], SETTINGS, off, refFor(map));
    const contacts = recs.filter((r) => r.kind === 'contact');
    check("two contacts: the main one 'c:INV-1' and 'c:INV-1:co'", JSON.stringify(contacts.map((r) => r.key)) === JSON.stringify(['c:INV-1', 'c:INV-1:co']), contacts.map((r) => r.key));
    const co = contacts.find((r) => r.key === 'c:INV-1:co');
    check("the co-investor's contact is ben@investor.example, firstname 'Ben', lastname 'Example'", co && co.fields.email === 'ben@investor.example' && co.fields.firstname === 'Ben' && co.fields.lastname === 'Example', co && co.fields);
    check('the joint holder without an email is not sent', !JSON.stringify(recs).includes('Holly') && !JSON.stringify(recs).includes('Holder'));
    const deal = recs.find((r) => r.kind === 'deal');
    check("the deal's contacts list both keys", deal && JSON.stringify(deal.contacts) === JSON.stringify(['c:INV-1', 'c:INV-1:co']), deal && deal.contacts);

    const twin = plain('INV-2', 'Ana Example', '  ANA@Investor.Example ', { title: 'Ana Example IRA' });
    const ws2 = {
      offerings: OFFERINGS(),
      investors: [plain('INV-1', 'Ana Example', 'ana@investor.example'), twin],
      invitations: [
        { id: 'ivt_1', investorId: 'INV-1', offeringId: 'F-C', status: 'sent', cents: 1000000 },
        { id: 'ivt_2', investorId: 'INV-2', offeringId: 'F-C', status: 'sent', cents: 2000000 }
      ]
    };
    recs = map.records(ws2, [], SETTINGS, off, refFor(map));
    const c2 = recs.filter((r) => r.kind === 'contact');
    check('two investor records with one address (case and spaces differ) give one contact listing both ids', c2.length === 1 && c2[0].key === 'c:INV-1' && JSON.stringify(c2[0].investorIds) === JSON.stringify(['INV-1', 'INV-2']), c2.map((r) => [r.key, r.investorIds]));
    const d2 = recs.filter((r) => r.kind === 'deal');
    check('each keeps its own deal, both on the one contact', d2.length === 2 && d2.every((d) => JSON.stringify(d.contacts) === JSON.stringify(['c:INV-1'])) && d2[0].key !== d2[1].key, d2.map((d) => [d.key, d.contacts]));
  },

  ref({ check }) {
    const map = M();
    const r = map.refOf(WS, 'INV-1', 'F-C', sha256hex);
    check('refOf is 24 hex characters', /^[0-9a-f]{24}$/.test(r), r);
    check('the same three ids give the same reference', map.refOf(WS, 'INV-1', 'F-C', sha256hex) === r);
    check('another workspace, investor or offering gives another reference', new Set([r, map.refOf('ws_other', 'INV-1', 'F-C', sha256hex), map.refOf(WS, 'INV-2', 'F-C', sha256hex), map.refOf(WS, 'INV-1', 'F-B', sha256hex)]).size === 4);
    const ws = {
      offerings: OFFERINGS().concat([{ id: 'F-O', name: 'Harbor Ridge Open Fund', shortName: 'Open Fund', structure: { exemption: 'Rule 506(b)' } }, { id: 'F-R', name: 'Harbor Ridge Fund R', structure: { exemption: 'Rule 506(b)' } }]),
      investors: [
        plain('INV-1', 'Ana Example', 'ana@investor.example', { title: 'Ana Example IRA', positions: [{ offeringId: 'F-C', amount: 0, commitment: 250000, date: '2026-10-01' }, { offeringId: 'F-O', amount: 40000.5, date: '2026-10-02' }] })
      ],
      invitations: [
        { id: 'ivt_1', investorId: 'INV-1', offeringId: 'F-C', status: 'in_progress', cents: 100 },
        { id: 'ivt_3', investorId: 'INV-1', offeringId: 'F-B', status: 'sent', cents: 1234567 }
      ],
      requests: [{ id: 'req_r', type: 'subscription', investorId: 'INV-1', offeringId: 'F-R', cents: 7500000, status: 'pending' }]
    };
    const settings = { pipelineId: 'default', stages: Object.assign({}, SETTINGS.stages, { started: '' }), on: true };
    const recs = map.records(ws, [], settings, off, refFor(map));
    const deal = (o) => recs.find((x) => x.kind === 'deal' && x.offeringId === o);
    const dc = deal('F-C');
    check("the deal's portal_ref equals refOf", dc && dc.fields.portal_ref === r, dc && dc.fields.portal_ref);
    check("dealname is '<shortName> · <title>'", dc && dc.fields.dealname === 'Fund C · Ana Example IRA', dc && dc.fields.dealname);
    check("the name when there is no short name: 'Harbor Ridge Fund R · Ana Example IRA'", deal('F-R') && deal('F-R').fields.dealname === 'Harbor Ridge Fund R · Ana Example IRA', deal('F-R') && deal('F-R').fields.dealname);
    check("an unmapped stage ('started': '') leaves dealstage out", dc && dc.stage === 'started' && !('dealstage' in dc.fields) && dc.fields.pipeline === 'default', dc && [dc.stage, dc.fields]);
    check("a mapped stage is sent: 'invited' → appointmentscheduled", deal('F-B') && deal('F-B').fields.dealstage === 'appointmentscheduled', deal('F-B') && deal('F-B').fields);
    check("a closed fund's amount is the commitment: '250000.00'", dc && dc.fields.amount === '250000.00', dc && dc.fields.amount);
    check("an open fund's amount is the position's amount: '40000.50'", deal('F-O') && deal('F-O').fields.amount === '40000.50', deal('F-O') && deal('F-O').fields.amount);
    check("a request only: its cents / 100, '75000.00'", deal('F-R') && deal('F-R').fields.amount === '75000.00', deal('F-R') && deal('F-R').fields.amount);
    check("an invitation's cents only: '12345.67'", deal('F-B') && deal('F-B').fields.amount === '12345.67', deal('F-B') && deal('F-B').fields.amount);
    check('one deal per offering seen (invitations, requests, positions): 4', recs.filter((x) => x.kind === 'deal').length === 4, recs.filter((x) => x.kind === 'deal').map((x) => x.offeringId));
  },

  amounts({ check }) {
    const map = M();
    const ws = {
      offerings: OFFERINGS(),
      investors: [
        plain('INV-1', '  Ana  ', 'ana@investor.example', { phone: '' }),
        plain('INV-2', 'No Mail', 'not-an-address'),
        plain('INV-3', 'Also None', '')
      ],
      invitations: [
        { id: 'ivt_1', investorId: 'INV-1', offeringId: 'F-C', status: 'sent', cents: 0 },
        { id: 'ivt_2', investorId: 'INV-2', offeringId: 'F-C', status: 'sent', cents: 1000000 },
        { id: 'ivt_3', investorId: 'INV-3', offeringId: 'F-C', status: 'sent', cents: 1000000 }
      ]
    };
    const recs = map.records(ws, [], SETTINGS, off, refFor(map));
    const deal = recs.find((r) => r.kind === 'deal');
    check('no amount above 0 leaves amount out', deal && !('amount' in deal.fields), deal && deal.fields);
    const c = recs.find((r) => r.kind === 'contact');
    check("phone '' leaves phone out", c && !('phone' in c.fields), c && Object.keys(c.fields));
    check("a contact '  Ana  ' sends firstname 'Ana' and no lastname", c && c.fields.firstname === 'Ana' && !('lastname' in c.fields), c && c.fields);
    check("portal_offering_emails_off is 'false' when the investor did not turn offering emails off", c && c.fields.portal_offering_emails_off === 'false');
    check('an investor without a valid email gives no record', recs.length === 2 && recs.every((r) => (r.investorIds || [r.investorId]).every((i) => i === 'INV-1')), recs.map((r) => r.key));
    const offWs = { offerings: OFFERINGS(), investors: [plain('INV-1', 'Ana Example', 'ana@investor.example', { emailPrefs: { offering: false } }), plain('INV-4', 'Dee Example', 'dee@investor.example')] };
    const offRecs = map.records(offWs, [], SETTINGS, (e) => e === 'dee@investor.example', refFor(map));
    check("portal_offering_emails_off is 'true' from the workspace's choice and from offeringOff", offRecs.length === 2 && offRecs.every((r) => r.fields.portal_offering_emails_off === 'true'), offRecs.map((r) => r.fields.portal_offering_emails_off));
    const phone = map.records({ offerings: OFFERINGS(), investors: [plain('INV-5', 'Eve Example', 'eve@investor.example', { phone: ' (212) 555-0105 ' })] }, [], SETTINGS, off, refFor(map));
    check('a phone is sent trimmed', phone.length === 1 && phone[0].fields.phone === '(212) 555-0105', phone[0] && phone[0].fields);
  },
  export({ check }) {
    const map = M();
    const lib = L();
    const COLUMNS = ['First name', 'Last name', 'Email', 'Phone', 'Offering', 'Commitment amount', 'Stage', 'Offering emails off'];
    check('COLUMNS is exactly the eight columns', Array.isArray(map.COLUMNS) && JSON.stringify(map.COLUMNS) === JSON.stringify(COLUMNS), map.COLUMNS);
    const a = lib.planted('INV-21', 'Ana Example');
    const b = lib.planted('INV-22', 'Ben Sample');
    a.investor.coInvestor = { first: 'Cy', last: 'Example', name: 'Cy Example', email: 'cy.example@investor.example', added: '2026-11-01T00:00:00.000Z' };
    a.investor.onboarding = { status: 'invited', offeringId: 'F-C' };
    b.investor.onboarding = { status: 'invited', offeringId: 'F-B' };
    a.investor.positions = [];
    b.investor.positions = [];
    b.investor.emailPrefs = { offering: false };
    const ws = {
      offerings: OFFERINGS(),
      investors: [b.investor, a.investor],
      invitations: [
        { id: 'ivt_a', investorId: 'INV-21', offeringId: 'F-C', status: 'in_progress', cents: 2500000 },
        { id: 'ivt_b', investorId: 'INV-22', offeringId: 'F-B', status: 'sent', cents: 5000000 }
      ]
    };
    const before = clone(ws);
    const rows = map.rows(ws, [], off);
    check('rows() gives exactly 3 rows of 8 strings', Array.isArray(rows) && rows.length === 3 && rows.every((r) => Array.isArray(r) && r.length === 8 && r.every((c) => typeof c === 'string')), rows && rows.length);
    const emails = rows.map((r) => r[2]).sort();
    check("each planted investor's email and the co-investor's is the Email cell of one row", JSON.stringify(emails) === JSON.stringify([a.investor.email, b.investor.email, 'cy.example@investor.example'].sort()), emails);
    const byEmail = (e) => rows.find((r) => r[2] === e) || [];
    const ana = byEmail(a.investor.email);
    const cy = byEmail('cy.example@investor.example');
    const ben = byEmail(b.investor.email);
    check("the main investor and the co-investor have rows on the same offering 'Fund C' with the same amount and stage", ana[4] === 'Fund C' && cy[4] === 'Fund C' && ana[5] === '25000.00' && cy[5] === '25000.00' && ana[6] === 'Started' && cy[6] === 'Started', [ana.slice(4), cy.slice(4)]);
    check("names split: 'Ana' 'Example', 'Cy' 'Example'; the main row has the phone, the co-investor's none", ana[0] === 'Ana' && ana[1] === 'Example' && cy[0] === 'Cy' && cy[1] === 'Example' && ana[3] === a.investor.phone.trim() && cy[3] === '', [ana.slice(0, 4), cy.slice(0, 4)]);
    check("the opted-out investor reads 'yes', the others 'no'", ben[7] === 'yes' && ana[7] === 'no' && cy[7] === 'no', [ana[7], cy[7], ben[7]]);
    check("the stage word is the portal's own: 'Invited' on Fund B", ben[4] === 'Fund B' && ben[6] === 'Invited' && ben[5] === '50000.00', ben.slice(4));
    check('rows are ordered by last name, first name, offering', JSON.stringify(rows.map((r) => r[2])) === JSON.stringify([a.investor.email, 'cy.example@investor.example', b.investor.email]), rows.map((r) => r[2]));
    const noDeal = map.rows({ offerings: OFFERINGS(), investors: [plain('INV-30', 'Dee Example', 'dee@investor.example')] }, [], (e) => e === 'dee@investor.example');
    check("a contact with no deal is one row with the three deal cells '' and the offeringOff choice 'yes'", noDeal.length === 1 && JSON.stringify(noDeal[0]) === JSON.stringify(['Dee', 'Example', 'dee@investor.example', '', '', '', '', 'yes']), noDeal);
    const text = map.csv(rows);
    check("csv() starts with the header line and ends with '\\r\\n'", typeof text === 'string' && text.startsWith(COLUMNS.join(',') + '\r\n') && text.endsWith('\r\n') && text.split('\r\n').length === 5, typeof text === 'string' ? text.split('\r\n').length : typeof text);
    const leaked = a.secrets.concat(b.secrets).filter((s) => text.includes(s));
    check(`the csv text holds none of the ${a.secrets.length + b.secrets.length} planted values`, leaked.length === 0, `${leaked.length} found`);
    const cells = map.csv([['=1+2', 'A, B', 'say "hi"', '+1', '-1', '@x', '\tx', 'plain']]).split('\r\n')[1];
    check(`csv() neutralises and quotes cells: ${JSON.stringify(cells)}`, cells === `'=1+2,"A, B","say ""hi""",'+1,'-1,'@x,'\tx,plain`, cells);
    check('rows() and csv() did not change the workspace', JSON.stringify(ws) === JSON.stringify(before));
  }
};

L().runParts(parts, { name: 'CRM MAP', unit: 'cases', flag: '--case' });
