// Warm leads -> HubSpot (works on the free tier): upsert the company and contact, then add a note with the reply.
import { get, all, run, now, log, setting } from './db.js';
import { fetchText } from './http.js';

const API = 'https://api.hubapi.com';
const token = () => setting('hubspot_token', process.env.HUBSPOT_TOKEN || '');

async function hs(method, path, body) {
  const r = await fetchText(API + path, { method, body: body ? JSON.stringify(body) : undefined, gap: 120, retries: 2,
    headers: { Authorization: `Bearer ${token()}`, 'Content-Type': 'application/json', Accept: 'application/json' } });
  const data = r.text ? JSON.parse(r.text) : {};
  if (!r.ok) { const e = new Error(`HubSpot ${r.status}: ${data.message || r.text.slice(0, 200)}`); e.status = r.status; e.data = data; throw e; }
  return data;
}

export function queueHubspot(leadId) {
  run("INSERT INTO hubspot_sync (lead_id, status) VALUES (?, 'pending') ON CONFLICT(lead_id) DO UPDATE SET status = 'pending', updated_at = CURRENT_TIMESTAMP", leadId);
}

async function findBy(objectType, property, value) {
  const r = await hs('POST', `/crm/v3/objects/${objectType}/search`, { filterGroups: [{ filters: [{ propertyName: property, operator: 'EQ', value }] }], limit: 1 });
  return r.results?.[0]?.id || null;
}

export async function pushLead(leadId) {
  const lead = get('SELECT * FROM leads WHERE id = ?', leadId);
  const company = get('SELECT * FROM companies WHERE id = ?', lead.company_id) || {};
  const desk = get('SELECT * FROM desks WHERE id = ?', lead.desk_id);
  const replies = all("SELECT * FROM messages WHERE lead_id = ? ORDER BY id", leadId);
  const [first, ...rest] = (lead.contact_name || '').split(' ');
  const props = { email: lead.contact_email, firstname: first || '', lastname: rest.join(' '), company: company.name || '', jobtitle: lead.contact_title || '', phone: company.phone || '', website: company.domain || '', city: company.city || '', state: company.state || '', lifecyclestage: 'lead', hs_lead_status: 'OPEN' };
  let contactId = await findBy('contacts', 'email', lead.contact_email);
  if (contactId) await hs('PATCH', `/crm/v3/objects/contacts/${contactId}`, { properties: { ...props, lifecyclestage: undefined } });
  else contactId = (await hs('POST', '/crm/v3/objects/contacts', { properties: props })).id;

  let companyId = null;
  if (company.domain) {
    companyId = await findBy('companies', 'domain', company.domain);
    if (!companyId) companyId = (await hs('POST', '/crm/v3/objects/companies', { properties: { name: company.name, domain: company.domain, city: company.city || '', state: company.state || '', phone: company.phone || '' } })).id;
    await hs('PUT', `/crm/v4/objects/contacts/${contactId}/associations/default/companies/${companyId}`).catch(() => {});
  }
  const thread = replies.map((m) => `${m.direction === 'out' ? 'Sent' : 'REPLY'} ${m.created_at} — ${m.subject}\n${m.body.slice(0, 1500)}`).join('\n\n');
  const note = `Warm lead from the ${desk?.name || lead.desk_id} desk\nSignal: ${lead.signal_summary}\nScore: ${lead.score}\n\n${thread}`;
  await hs('POST', '/crm/v3/objects/notes', {
    properties: { hs_timestamp: new Date().toISOString(), hs_note_body: note.replace(/\n/g, '<br>').slice(0, 60000) },
    associations: [{ to: { id: contactId }, types: [{ associationCategory: 'HUBSPOT_DEFINED', associationTypeId: 202 }] }],
  });
  return contactId;
}

export async function syncPending(deskId) {
  if (!token()) return 0;
  let n = 0;
  const rows = all("SELECT h.* FROM hubspot_sync h JOIN leads l ON l.id = h.lead_id WHERE h.status IN ('pending', 'error') AND h.attempts < 6 AND (? IS NULL OR l.desk_id = ?) ORDER BY h.updated_at LIMIT 20", deskId ?? null, deskId ?? null);
  for (const row of rows) {
    try {
      const id = await pushLead(row.lead_id);
      run("UPDATE hubspot_sync SET status = 'synced', contact_id = ?, error = '', attempts = attempts + 1, updated_at = ? WHERE lead_id = ?", id, now(), row.lead_id);
      n++;
    } catch (e) {
      run("UPDATE hubspot_sync SET status = 'error', error = ?, attempts = attempts + 1, updated_at = ? WHERE lead_id = ?", e.message, now(), row.lead_id);
      log(null, 'hubspot_error', `lead ${row.lead_id}: ${e.message}`, 'error');
    }
  }
  return n;
}
