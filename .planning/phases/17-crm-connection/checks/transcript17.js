// gate: none
// Plan 17-07 (PD-37): the owner's transcript of exactly what a CRM receives. One test investor holding every field that
// must never be sent (lib17.planted: never-issued values), with a co-investor (an example address), is invited, starts
// onboarding and is funded on the CRM stand-in (server/test/hubspot-fake.mjs), through the integration server's own
// routes only: sign-up, PUT /v1/workspace, PUT /v1/crm/connection and /v1/crm/settings, POST /v1/invitations, the
// investor's PUT /v1/invite/progress, POST /v1/crm/sync. No real CRM account, no key, no network.
// It prints every request that left the server for the stand-in, in order: 'METHOD path', then one indented
// 'name: value' line per property sent (a batch: each input's properties under its id), association requests as their
// ids only. The access key is never printed (the stand-in cuts it; no header is printed at all).
// Then '<n> requests, <c> contact creates, <d> deal upserts' and the last line:
//   'TRANSCRIPT17: no planted value sent'                    none of planted().secrets is in any request body
//   'TRANSCRIPT17: PLANTED VALUE SENT: <field names>'        exit 1
//   'TRANSCRIPT17: NOTHING SENT'                             no contact create or no deal upsert was printed; exit 1
//   node transcript17.js > transcript.txt
'use strict';
const L = require('./lib17.js');

const FIRM = 'Harbor Ridge Capital';
const INV = 'HRC-1701';
const OFF = 'HRC-F1';
const CENTS = 25000000;

// Full taxpayer numbers are refused by the server's workspace (SE-11): the record keeps every other never-sent field.
const TIN_KEY = /^(tin|ftin|ssn|ein|itin|usTin|w8UsTin|ownerTin|e8UsTin|e8Owner\d{1,2}Tin)$/;
const stored = (investor) => Object.fromEntries(Object.entries(investor).filter(([k]) => !TIN_KEY.test(k)));

function wsOf(workspace, investor, funded) {
  const inv = Object.assign({}, stored(investor), {
    title: investor.contact,
    coInvestor: { first: 'Cora', last: 'Coinvest', name: 'Cora Coinvest', email: 'cora.coinvest@coinvestor.example', added: '2026-12-08T12:00:00.000Z' },
    onboarding: { status: 'invited', step: 0, invited: '2026-12-08', completed: '' },
    edelivery: true,
    positions: funded ? [{ offeringId: OFF, amount: CENTS / 100, date: '2026-12-08', ref: 'rq-1' }] : []
  });
  return {
    v: 2,
    tenant: { id: workspace, name: FIRM, shortName: 'Harbor Ridge', postalAddress: '100 Example Plaza, Suite 1, New York, NY 10001' },
    offerings: [{ id: OFF, name: 'Harbor Ridge Open Fund', shortName: 'Open Fund', type: 'Hedge fund', status: 'Raising', structure: { exemption: 'Rule 506(b)' } }],
    investors: [inv],
    invitations: [{ id: 'ivt_1', investorId: INV, offeringId: OFF, status: 'sent', cents: CENTS }],
    runs: [],
    notices: [],
    audit: [],
    calls: [],
    requests: funded ? [{ id: 'rq-1', type: 'subscription', investorId: INV, offeringId: OFF, cents: CENTS, status: 'funded', submitted: '2026-12-08', dealing: '2026-12-08', completed: '2026-12-08' }] : [],
    docs: []
  };
}

/** The lines of one stand-in request. */
function linesOf(r) {
  const out = [`${r.method} ${r.path}`];
  const b = r.body && typeof r.body === 'object' ? r.body : null;
  if (!b) return out;
  if (/\/associations\//.test(r.path)) {
    for (const x of b.inputs || []) out.push(`  ${x.from && x.from.id} -> ${x.to && x.to.id}`);
    return out;
  }
  const props = (p, pad) => Object.entries(p || {}).forEach(([k, v]) => out.push(`${pad}${k}: ${v}`));
  if (b.properties && typeof b.properties === 'object' && !Array.isArray(b.properties)) props(b.properties, '  ');
  if (Array.isArray(b.inputs))
    for (const x of b.inputs) {
      out.push(`  ${x.idProperty ? `${x.idProperty} ` : ''}${x.id !== undefined ? x.id : ''}`.trimEnd());
      props(x.properties, '    ');
    }
  for (const [k, v] of Object.entries(b)) if (k !== 'properties' && k !== 'inputs') out.push(`  ${k}: ${typeof v === 'object' ? JSON.stringify(v) : v}`);
  return out;
}

async function main() {
  const { investor, secrets } = L.planted(INV, 'Lena Lead');
  const names = [];
  const walkNames = (o, pre) => {
    for (const [k, v] of Object.entries(o)) {
      if (v && typeof v === 'object') walkNames(v, `${pre}${k}.`);
      else if (secrets.includes(String(v))) names.push({ name: `${pre}${k}`, value: String(v) });
    }
  };
  walkNames(investor, '');
  const kept = JSON.stringify(stored(investor));
  const onRecord = names.filter((x) => kept.indexOf(JSON.stringify(x.value).slice(1, -1)) >= 0).length;
  const hub = await L.hub();
  const srv = await L.served({ hub });
  try {
    const must = (r, what) => {
      if (r.status < 200 || r.status > 299) throw new Error(`${what}: ${r.status} ${String(r.text).slice(0, 200)}`);
      return r;
    };
    const o = await L.owner(srv, FIRM);
    const { version } = await L.seed(srv, o.cookie, wsOf(o.workspace, investor, false));
    const got = srv.opened(o.workspace);
    const rec = JSON.stringify(got && got.ws.investors[0]);
    const held = names.filter((x) => rec.indexOf(JSON.stringify(x.value).slice(1, -1)) >= 0).length;
    if (held !== onRecord) throw new Error(`the stored investor holds ${held} of the ${onRecord} planted values`);
    console.log(`The test investor's record holds ${held} never-issued values that must never be sent (bank, address, birth date, tax form, ID check, accreditation, notes, documents, messages, the last four of the taxpayer number); the ${names.length - held} full taxpayer numbers are refused by the server before they could be stored.`);
    console.log('');
    must(await srv.call('PUT', '/v1/crm/connection', { cookie: o.cookie, body: { key: hub.addKey() } }), 'connect');
    const p = must(await srv.call('GET', '/v1/crm/pipelines', { cookie: o.cookie }), 'pipelines');
    must(await srv.call('PUT', '/v1/crm/settings', { cookie: o.cookie, body: { pipelineId: 'default', stages: p.body.suggested.default, on: true } }), 'settings');
    // invited
    const inv = must(
      await srv.call('POST', '/v1/invitations', {
        cookie: o.cookie,
        body: { workspace: o.workspace, sendEmail: false, portalUrl: `${srv.base}/portal.html`, firm: { name: FIRM, supportEmail: 'ir@harborridge.example' }, investor: { id: INV, contact: investor.contact, title: investor.contact, type: 'individual', email: investor.email }, offering: { id: OFF, name: 'Harbor Ridge Open Fund' }, invitation: { cents: CENTS } }
      }),
      'invitation'
    );
    must(await srv.call('POST', '/v1/crm/sync', { cookie: o.cookie, body: {} }), 'sync');
    await srv.server.crm.run(o.workspace);
    // started: the investor's first onboarding step, with the invitation's token
    const res = await fetch(srv.base + '/v1/invite/progress', { method: 'PUT', headers: { 'Content-Type': 'application/json', Origin: srv.base, 'X-Invite-Token': inv.body.token }, body: JSON.stringify({ stepKey: 'welcome', stepLabel: 'Welcome', stepIndex: 1, stepCount: 9 }) });
    if (res.status !== 200) throw new Error(`progress: ${res.status}`);
    await srv.server.crm.run(o.workspace);
    // funded: the console's save of the funded subscription
    must(await srv.call('PUT', '/v1/workspace', { cookie: o.cookie, body: { version, ws: wsOf(o.workspace, investor, true) } }), 'funded save');
    await srv.server.crm.run(o.workspace);
  } finally {
    await srv.close();
    await hub.close();
  }
  for (const r of hub.requests) for (const l of linesOf(r)) console.log(l);
  const path = (r) => String(r.path).split('?')[0];
  const c = hub.requests.filter((r) => r.method === 'POST' && path(r) === '/crm/objects/2026-03/contacts').length;
  const d = hub.requests.filter((r) => r.method === 'POST' && path(r) === '/crm/objects/2026-03/deals/batch/upsert').length;
  console.log('');
  console.log(`${hub.requests.length} requests, ${c} contact creates, ${d} deal upserts`);
  const bodies = hub.requests.map((r) => (typeof r.body === 'string' ? r.body : JSON.stringify(r.body)));
  const sent = names.filter((x) => bodies.some((b) => b.indexOf(x.value) >= 0)).map((x) => x.name);
  const missing = secrets.filter((s) => !names.some((x) => x.value === s)).length;
  if (missing) throw new Error(`${missing} planted values have no field name`);
  if (sent.length) {
    console.log(`TRANSCRIPT17: PLANTED VALUE SENT: ${Array.from(new Set(sent)).join(', ')}`);
    process.exit(1);
  }
  if (!c || !d) {
    console.log('TRANSCRIPT17: NOTHING SENT');
    process.exit(1);
  }
  console.log('TRANSCRIPT17: no planted value sent');
}

main().catch((e) => {
  console.log(`FAIL transcript17 ran to the end :: ${String(e && e.message).split('\n')[0]}`);
  console.log('TRANSCRIPT17: NOTHING SENT');
  process.exit(1);
});
