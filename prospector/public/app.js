// Prospector UI: plain JS, talks to /api.
const $ = (s, el = document) => el.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const DESKS = { alt_finance: 'Alt Finance', hnw: 'HNW', ib: 'IB' };
const deskTag = (id) => `<span class="desk-tag" style="--c:var(--${id})">${DESKS[id] || id || 'engine'}</span>`;
const ago = (t) => { if (!t) return '—'; const s = (Date.now() - new Date(t.endsWith('Z') || t.includes('T') ? t : t.replace(' ', 'T') + 'Z')) / 1000; return s < 60 ? 'just now' : s < 3600 ? `${Math.round(s / 60)}m ago` : s < 86400 ? `${Math.round(s / 3600)}h ago` : `${Math.round(s / 86400)}d ago`; };
const STATUS_CLASS = { warm: 'good', ready: 'good', enrolled: 'good', contacted: '', bounced: 'bad', no_contact: 'warn', disqualified: 'bad', unsubscribed: 'warn', below_threshold: '', ok: 'good', error: 'bad', untested: 'warn', synced: 'good' };
const pill = (s) => `<span class="pill ${STATUS_CLASS[s] || ''}">${esc(String(s).replace(/_/g, ' '))}</span>`;

async function api(path, opts = {}) {
  const r = await fetch('/api' + path, { ...opts, headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) }, body: opts.body && typeof opts.body !== 'string' && !(opts.body instanceof Blob) ? JSON.stringify(opts.body) : opts.body });
  if (r.status === 401) { location.reload(); throw new Error('signed out'); }
  const data = await r.json();
  if (!r.ok) throw new Error(data.error || r.statusText);
  return data;
}
function toast(msg) { const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), 2600); }
const act = (fn) => async (e) => { try { e?.preventDefault?.(); await fn(e); } catch (err) { toast(err.message); } };
function modal(html) { $('#modalBody').innerHTML = html; $('#modal').classList.remove('hidden'); return $('#modalBody'); }
$('#modal').addEventListener('click', (e) => { if (e.target.id === 'modal' || e.target.dataset.close !== undefined) $('#modal').classList.add('hidden'); });
const deskSelect = (name, value, any = true) => `<select name="${name}">${any ? '<option value="">All desks</option>' : ''}${Object.entries(DESKS).map(([k, v]) => `<option value="${k}" ${k === value ? 'selected' : ''}>${v}</option>`).join('')}</select>`;
const formData = (form) => Object.fromEntries(new FormData(form).entries());

// ---------------- views ----------------
const views = {};
let timer;
function show(view) {
  clearInterval(timer);
  $('#modal').classList.add('hidden');
  document.querySelectorAll('#nav a').forEach((a) => a.classList.toggle('active', a.dataset.view === view));
  if (location.hash !== '#' + view) history.pushState(null, '', '#' + view);
  views[view]().catch((e) => { $('#main').innerHTML = `<div class="card">Error: ${esc(e.message)}</div>`; });
}
document.querySelectorAll('#nav a').forEach((a) => a.addEventListener('click', () => show(a.dataset.view)));

views.dashboard = async () => {
  const render = async () => {
    const o = await api('/overview');
    $('#main').innerHTML = `
      <h1>Dashboard</h1>
      ${!o.hubspot ? '<div class="card small" style="margin-bottom:12px">HubSpot is not connected yet — add a token in <a data-go="settings">Settings</a> so warm leads sync.</div>' : ''}
      <div class="grid">${o.desks.map((d) => `
        <div class="card desk-card" style="--c:var(--${d.id})">
          <div class="row" style="justify-content:space-between"><h3>${esc(d.name)}</h3>
            <label class="inline"><input type="checkbox" data-toggle="${d.id}" ${d.enabled ? 'checked' : ''}> ${d.enabled ? 'On' : 'Off'}</label></div>
          <div class="row small">${d.running ? pill('ok').replace('ok', 'engine running') : '<span class="pill bad">engine not running</span>'}
            ${d.in_window ? '<span class="pill">in send window</span>' : '<span class="pill">outside send window</span>'}
            <span class="pill ${d.inboxes_ok ? 'good' : 'warn'}">${d.inboxes_ok}/${d.inboxes_total} inboxes ready</span></div>
          ${d.paused_reason ? `<div class="small" style="color:var(--bad);margin-top:6px">${esc(d.paused_reason)} <a data-resume="${d.id}">Resume</a></div>` : ''}
          <div class="stats">
            <div class="stat"><b>${d.sent_today}<span class="muted" style="font-size:13px">/${d.daily_cap}</span></b><span>sent today</span></div>
            <div class="stat"><b>${d.replies_7d}</b><span>replies (7d)</span></div>
            <div class="stat"><b>${d.warm_total}</b><span>warm leads</span></div>
            <div class="stat"><b>${d.active_sequences}</b><span>in sequence</span></div>
            <div class="stat"><b>${(d.lead_counts.ready || 0) + (d.lead_counts.new || 0)}</b><span>leads to work</span></div>
            <div class="stat"><b>${d.bounced_total}</b><span>bounced</span></div>
          </div>
          <div class="small muted">${Object.entries(d.lead_counts).map(([k, v]) => `${k.replace(/_/g, ' ')}: ${v}`).join(' · ') || 'No leads yet'}</div>
        </div>`).join('')}</div>
      <h2>Activity</h2>
      <div class="card feed">${o.events.map((e) => `<div class="${e.level}">${deskTag(e.desk_id)} <span class="muted small">${ago(e.created_at)}</span> <b>${esc(e.kind)}</b> ${esc(e.message)}</div>`).join('') || '<div class="muted">Nothing yet.</div>'}</div>`;
    $('#main').querySelectorAll('[data-toggle]').forEach((el) => el.addEventListener('change', act(async () => { await api(`/desks/${el.dataset.toggle}`, { method: 'PUT', body: { enabled: el.checked } }); render(); })));
    $('#main').querySelectorAll('[data-resume]').forEach((el) => el.addEventListener('click', act(async () => { await api(`/desks/${el.dataset.resume}`, { method: 'PUT', body: { paused_reason: '' } }); render(); })));
    $('#main').querySelectorAll('[data-go]').forEach((el) => el.addEventListener('click', () => show(el.dataset.go)));
  };
  await render();
  timer = setInterval(() => render().catch(() => {}), 10000);
};

const LEAD_STATUSES = ['new', 'ready', 'enrolled', 'contacted', 'warm', 'no_contact', 'below_threshold', 'bounced', 'unsubscribed', 'disqualified', 'duplicate', 'no_campaign', 'suppressed'];
views.leads = async (filter = { limit: 100, offset: 0 }) => {
  const qs = new URLSearchParams(Object.entries(filter).filter(([, v]) => v !== '' && v != null));
  const r = await api('/leads?' + qs);
  $('#main').innerHTML = `
    <h1>Leads <span class="muted small">${r.total.toLocaleString()}</span></h1>
    <form id="lf" class="row" style="margin-bottom:12px">${deskSelect('desk', filter.desk)}
      <select name="status"><option value="">Any status</option>${LEAD_STATUSES.map((s) => `<option ${s === filter.status ? 'selected' : ''}>${s}</option>`).join('')}</select>
      <input name="q" placeholder="Search company, person, email" value="${esc(filter.q || '')}"><button>Filter</button></form>
    <table><thead><tr><th>Desk</th><th>Score</th><th>Lead</th><th>Contact</th><th>Status</th><th>Updated</th></tr></thead><tbody>
    ${r.rows.map((l) => `<tr class="click" data-id="${l.id}"><td>${deskTag(l.desk_id)}</td><td><b>${l.score}</b></td>
      <td class="wrap"><b>${esc(l.company || '')}</b> <span class="muted small">${esc([l.city, l.state].filter(Boolean).join(', '))}</span><div class="small muted">${esc(l.signal_summary)}</div></td>
      <td class="small">${esc(l.contact_name || '')}${l.contact_title ? `<div class="muted">${esc(l.contact_title)}</div>` : ''}<div>${esc(l.contact_email || '')}</div></td>
      <td>${pill(l.status)}<div class="small muted">${esc((l.status_reason || '').slice(0, 90))}</div></td><td class="small muted">${ago(l.updated_at)}</td></tr>`).join('')}
    </tbody></table>
    <div class="row" style="margin-top:10px">${filter.offset > 0 ? '<button class="ghost" id="prev">Previous</button>' : ''}${filter.offset + 100 < r.total ? '<button class="ghost" id="next">Next</button>' : ''}</div>`;
  $('#lf').addEventListener('submit', act(() => views.leads({ ...formData($('#lf')), limit: 100, offset: 0 })));
  $('#prev')?.addEventListener('click', () => views.leads({ ...filter, offset: filter.offset - 100 }));
  $('#next')?.addEventListener('click', () => views.leads({ ...filter, offset: filter.offset + 100 }));
  $('#main').querySelectorAll('tr[data-id]').forEach((tr) => tr.addEventListener('click', () => leadModal(Number(tr.dataset.id))));
};

function sizeBox(l) {
  const size = l.facts?.size || (l.company?.size ? JSON.parse(l.company.size) : null);
  const sig = l.company?.size_signals ? JSON.parse(l.company.size_signals) : {};
  if (!size && !Object.keys(sig).length) return '';
  const label = { below: 'under $2.5M', lmm: '$2.5M-$50M', mm: '$50M-$500M', large: 'over $500M' };
  const facts = [sig.founded && `founded ${sig.founded}`, sig.employees && `${sig.employees} employees (website)`, sig.locations && `${sig.locations} locations`, sig.familyOwned && 'family-owned', sig.generation && `generation ${sig.generation}`, sig.notIndependent && 'part of a larger company', sig.employeeOwned && 'employee-owned'].filter(Boolean);
  return `<h3 style="margin-top:14px">Size</h3><div class="small">${size ? `<b>${label[size.band] || size.band}</b> estimated revenue · ${esc(size.reason)}` : ''}${facts.length ? `<div class="muted">${esc(facts.join(' · '))}</div>` : ''}</div>`;
}

async function leadModal(id) {
  const l = await api(`/leads/${id}`);
  const c = l.company || {};
  const body = modal(`
    <div class="row">${deskTag(l.desk_id)} ${pill(l.status)} <span class="pill">score ${l.score}</span> <span class="pill">${esc(l.signal_type)}</span></div>
    <h2 style="margin-top:10px">${esc(c.name)}</h2>
    <p>${esc(l.signal_summary)}</p>
    <p class="small muted">${esc(l.status_reason)}</p>
    <div class="grid">
      <div><h3>Score</h3>${l.score_detail.map(([p, why]) => `<div class="small">${p > 0 ? '+' : ''}${p} ${esc(why)}</div>`).join('')}</div>
      <div><h3>Company</h3><div class="small">${esc([c.address, c.city, c.state, c.zip].filter(Boolean).join(', '))}<br>${esc(c.phone)}<br>${c.website ? `<a href="${esc(c.website)}" target="_blank" rel="noopener">${esc(c.domain)}</a>` : '<span class="muted">website: ' + esc(c.crawl_status) + '</span>'}<br><span class="muted">${esc(c.domain_evidence)}</span>${c.email_pattern ? `<br>email pattern: ${esc(c.email_pattern)}` : ''}<br>${c.site_emails.map(esc).join(', ')}</div></div>
    </div>
    ${sizeBox(l)}
    <h3 style="margin-top:14px">Contact</h3>
    <div class="small">${esc(l.contact_name)} ${esc(l.contact_title)} <b>${esc(l.contact_email || 'none yet')}</b></div>
    <h3 style="margin-top:14px">People</h3>
    <table><tbody>${l.people.map((p) => `<tr><td>${esc(p.full_name)}</td><td class="small">${esc(p.title)}</td><td class="small">${esc(p.email)} ${p.email_status ? pill(p.email_status) : ''}</td><td class="small muted">${esc(p.source)}</td></tr>`).join('') || '<tr><td class="muted">None found</td></tr>'}</tbody></table>
    ${l.messages.length ? `<h3 style="margin-top:14px">Emails</h3>${l.messages.map((m) => `<div class="small muted" style="margin-top:8px">${m.direction === 'out' ? 'Sent' : 'Received'} ${ago(m.created_at)} · ${esc(m.subject)} ${m.classification ? pill(m.classification) : ''}</div><div class="email">${esc(m.body)}</div>`).join('')}` : ''}
    <h3 style="margin-top:14px">Evidence</h3><pre>${esc(JSON.stringify(l.evidence, null, 1))}</pre>
    <div class="row" style="margin-top:12px">
      <button data-a="enrich">Re-crawl & find contact</button><button data-a="enroll" class="secondary">Enroll now</button>
      <button data-a="requeue" class="secondary">Requeue</button><button data-a="mark_warm" class="secondary">Mark warm</button><button data-a="disqualify" class="danger">Disqualify</button></div>
    <form id="sc" class="row" style="margin-top:10px"><input name="email" placeholder="Set contact email" required><input name="name" placeholder="Name"><button class="secondary">Set contact</button></form>`);
  body.querySelectorAll('[data-a]').forEach((b) => b.addEventListener('click', act(async () => { b.disabled = true; b.textContent = 'Working…'; await api(`/leads/${id}/${b.dataset.a}`, { method: 'POST', body: {} }); leadModal(id); })));
  $('#sc').addEventListener('submit', act(async () => { await api(`/leads/${id}/set_contact`, { method: 'POST', body: formData($('#sc')) }); leadModal(id); }));
}

views.warm = async () => {
  const rows = await api('/warm');
  $('#main').innerHTML = `<h1>Warm leads <span class="muted small">${rows.length}</span></h1>
    <table><thead><tr><th>Desk</th><th>Who</th><th>Reply</th><th>HubSpot</th><th>When</th></tr></thead><tbody>
    ${rows.map((l) => `<tr class="click" data-id="${l.id}"><td>${deskTag(l.desk_id)}</td><td><b>${esc(l.contact_name || l.contact_email)}</b><div class="small">${esc(l.contact_email)}</div><div class="small muted">${esc(l.company)}</div></td>
      <td class="wrap small">${esc((l.reply || '').slice(0, 400))}</td><td>${pill(l.hubspot_status || 'not synced')}<div class="small muted">${esc(l.hubspot_error || '')}</div></td><td class="small muted">${ago(l.replied_at)}</td></tr>`).join('') || '<tr><td colspan="5" class="muted">No replies yet.</td></tr>'}
    </tbody></table>`;
  $('#main').querySelectorAll('tr[data-id]').forEach((tr) => tr.addEventListener('click', () => leadModal(Number(tr.dataset.id))));
};

views.campaigns = async () => {
  const camps = await api('/campaigns');
  $('#main').innerHTML = `<h1>Emails</h1>
    <p class="muted small">Each desk sends its own campaigns. A lead goes into the first enabled campaign whose signal types match (empty = any). Merge fields: {{first_name|there}} {{company}} {{city}} {{state}} {{signal}} {{ai_line}} {{sender_name}} {{sender_first}} {{firm}}. The footer (signature, address, unsubscribe link) is added automatically.</p>
    ${Object.keys(DESKS).map((d) => `<h2>${deskTag(d)} ${DESKS[d]}</h2>${camps.filter((c) => c.desk_id === d && !c.name.endsWith('(deleted)')).map((c) => `
      <div class="card" style="margin-bottom:12px" data-camp="${c.id}">
        <div class="row" style="justify-content:space-between"><div class="row"><b>${esc(c.name)}</b> <span class="pill">${c.active} in sequence</span></div>
          <label class="inline"><input type="checkbox" data-en ${c.enabled ? 'checked' : ''}> Enabled</label></div>
        <form class="form" data-cform style="margin-top:8px"><label>Name<input name="name" value="${esc(c.name)}"></label>
          <label>Signal types (comma separated)<input name="signal_types" value="${esc(c.signal_types.join(', '))}"></label>
          <label>Min score<input name="min_score" type="number" value="${c.min_score}"></label><button class="secondary">Save campaign</button></form>
        ${c.templates.map((t) => `<form class="step" data-tid="${t.id}"><div class="row"><b>Step ${t.step}</b><label class="inline">wait <input name="delay_days" type="number" step="0.5" style="width:70px" value="${t.delay_days}"> days</label>
          <label class="inline"><input type="checkbox" name="enabled" ${t.enabled ? 'checked' : ''}> on</label></div>
          <label>Subject ${t.step > 1 ? '(follow-ups reply in the same thread)' : ''}<input name="subject" value="${esc(t.subject)}"></label>
          <label>Body<textarea name="body" rows="8">${esc(t.body)}</textarea></label>
          <div class="row"><button>Save step</button><button type="button" class="secondary" data-preview>Preview</button><button type="button" class="danger" data-del>Delete</button></div></form>`).join('')}
        <button class="ghost" data-addstep="${c.id}" data-next="${c.templates.length + 1}">+ Add step</button>
      </div>`).join('')}<button class="secondary" data-addcamp="${d}">+ New ${DESKS[d]} campaign</button>`).join('')}`;
  const m = $('#main');
  m.querySelectorAll('[data-camp]').forEach((card) => {
    const id = card.dataset.camp;
    card.querySelector('[data-en]').addEventListener('change', act(async (e) => { await api(`/campaigns/${id}`, { method: 'PUT', body: { enabled: e.target.checked } }); toast('Saved'); }));
    card.querySelector('[data-cform]').addEventListener('submit', act(async (e) => { const f = formData(e.target); await api(`/campaigns/${id}`, { method: 'PUT', body: { ...f, min_score: Number(f.min_score), signal_types: f.signal_types.split(',').map((s) => s.trim()).filter(Boolean) } }); toast('Saved'); }));
  });
  m.querySelectorAll('form[data-tid]').forEach((f) => {
    const id = f.dataset.tid;
    f.addEventListener('submit', act(async (e) => { const d = formData(f); await api(`/templates/${id}`, { method: 'PUT', body: { subject: d.subject, body: d.body, delay_days: Number(d.delay_days), enabled: !!d.enabled } }); toast('Saved'); }));
    f.querySelector('[data-preview]').addEventListener('click', act(async () => { const p = await api(`/templates/${id}/preview`); modal(`<h3>Preview</h3><div class="small muted">To: ${esc(p.to)}</div><div class="small"><b>${esc(p.subject)}</b></div><div class="email" style="margin-top:8px">${esc(p.body)}</div>`); }));
    f.querySelector('[data-del]').addEventListener('click', act(async () => { if (confirm('Delete this step?')) { await api(`/templates/${id}`, { method: 'DELETE' }); views.campaigns(); } }));
  });
  m.querySelectorAll('[data-addstep]').forEach((b) => b.addEventListener('click', act(async () => { await api('/templates', { method: 'POST', body: { campaign_id: Number(b.dataset.addstep), step: Number(b.dataset.next), delay_days: 4, subject: '(follow-up: same thread)', body: 'Hi {{first_name|there}},\n\n\n\n{{sender_first}}' } }); views.campaigns(); })));
  m.querySelectorAll('[data-addcamp]').forEach((b) => b.addEventListener('click', act(async () => { await api('/campaigns', { method: 'POST', body: { desk_id: b.dataset.addcamp, name: 'New campaign', templates: [{ step: 1, subject: 'Subject', body: 'Hi {{first_name|there}},\n\n{{ai_line}}\n\n\n\n{{sender_name}}\n{{firm}}' }] } }); views.campaigns(); })));
};

views.sources = async () => {
  const [sources, types] = await Promise.all([api('/sources'), api('/source-types')]);
  $('#main').innerHTML = `<h1>Sources</h1>
    <table><thead><tr><th>Desk</th><th>Source</th><th>Every</th><th>Last run</th><th></th></tr></thead><tbody>
    ${sources.map((s) => `<tr><td>${deskTag(s.desk_id)}</td><td><b>${esc(s.name)}</b><div class="small muted">${esc(types[s.type]?.label || s.type)}</div></td>
      <td class="small">${s.interval_hours}h</td><td class="small">${ago(s.last_run_at)}<div class="muted">${esc(s.last_status)}</div></td>
      <td class="row"><label class="inline"><input type="checkbox" data-en="${s.id}" ${s.enabled ? 'checked' : ''}> on</label><button class="secondary" data-run="${s.id}">Run now</button><button class="ghost" data-edit="${s.id}">Edit</button></td></tr>`).join('')}
    </tbody></table>
    <h2>Add a source</h2>
    <form id="addSrc" class="card form">${deskSelect('desk_id', 'alt_finance', false)}
      <label>Type<select name="type">${Object.entries(types).map(([k, v]) => `<option value="${k}">${esc(v.label)}</option>`).join('')}</select></label>
      <label>Name<input name="name" required></label><label>Run every (hours)<input name="interval_hours" type="number" value="24"></label>
      <label class="full">Params (JSON) <span id="ph" class="muted"></span><textarea name="params" rows="4">{}</textarea></label><button>Add source</button></form>
    <div id="uccCov"></div>
    <p class="small muted">The research catalogues in <code>.planning/research/SOURCES-*.md</code> list many more public sources. Ask Claude to build a connector for any of them.</p>`;
  const m = $('#main');
  api('/ucc-coverage').then((cov) => {
    const cls = { automated: 'good', excluded: 'bad', blocked: 'bad' };
    $('#uccCov').innerHTML = `<h2>UCC coverage (50 states + DC)</h2><p class="small">${cov.counts.automated} automated · ${cov.counts.not_covered} not covered · ${cov.counts.excluded} excluded</p>
      <table><thead><tr><th>State</th><th>Mode</th><th>Coverage</th><th>Why</th></tr></thead><tbody>${cov.rows.map((r) => `<tr><td><b>${r.code}</b> <span class="small muted">${esc(r.name)}</span></td><td class="small">${esc(r.mode.replace('_', ' '))}</td>
      <td><span class="pill ${cls[r.status] || (r.status.startsWith('enabled') ? '' : 'warn')}">${esc(r.status)}</span></td><td class="small">${esc(r.why)}${r.terms ? `<div class="muted">Terms: ${esc(r.terms)}</div>` : ''}${r.override ? `<div class="muted">${esc(r.override)}</div>` : ''}</td></tr>`).join('')}</tbody></table>`;
  }).catch(() => {});
  const ph = () => { $('#ph').textContent = types[$('#addSrc [name=type]').value]?.params || ''; };
  $('#addSrc [name=type]').addEventListener('change', ph); ph();
  $('#addSrc').addEventListener('submit', act(async () => { const f = formData($('#addSrc')); await api('/sources', { method: 'POST', body: { ...f, params: JSON.parse(f.params || '{}'), interval_hours: Number(f.interval_hours) } }); views.sources(); }));
  m.querySelectorAll('[data-en]').forEach((el) => el.addEventListener('change', act(async () => { await api(`/sources/${el.dataset.en}`, { method: 'PUT', body: { enabled: el.checked } }); toast('Saved'); })));
  m.querySelectorAll('[data-run]').forEach((el) => el.addEventListener('click', act(async () => { const r = await api(`/sources/${el.dataset.run}/run`, { method: 'POST' }); toast(r.note); })));
  m.querySelectorAll('[data-edit]').forEach((el) => el.addEventListener('click', () => {
    const s = sources.find((x) => x.id === Number(el.dataset.edit));
    const b = modal(`<h3>${esc(s.name)}</h3><form id="es" class="form"><label class="full">Name<input name="name" value="${esc(s.name)}"></label>
      <label>Run every (hours)<input name="interval_hours" type="number" value="${s.interval_hours}"></label>
      <label class="full">Params (JSON) <span class="muted">${esc(types[s.type]?.params || '')}</span><textarea name="params" rows="10">${esc(JSON.stringify(s.params, null, 2))}</textarea></label>
      <label class="inline"><input type="checkbox" name="reset_cursor"> Start over (forget what was already read)</label>
      <div class="row full"><button>Save</button><button type="button" class="danger" id="delSrc">Delete source</button></div></form>
      ${s.type === 'csv' ? '<h3 style="margin-top:14px">Upload a CSV</h3><input type="file" id="csvFile" accept=".csv,text/csv"> <button id="upl" class="secondary">Upload and run</button>' : ''}
      <h3 style="margin-top:14px">Read position</h3><pre>${esc(JSON.stringify(s.cursor))}</pre>`);
    $('#es').addEventListener('submit', act(async () => { const f = formData($('#es')); await api(`/sources/${s.id}`, { method: 'PUT', body: { name: f.name, interval_hours: Number(f.interval_hours), params: JSON.parse(f.params), reset_cursor: !!f.reset_cursor } }); $('#modal').classList.add('hidden'); views.sources(); }));
    $('#delSrc').addEventListener('click', act(async () => { if (confirm('Delete this source?')) { await api(`/sources/${s.id}`, { method: 'DELETE' }); $('#modal').classList.add('hidden'); views.sources(); } }));
    b.querySelector('#upl')?.addEventListener('click', act(async () => { const file = $('#csvFile').files[0]; if (!file) return; await fetch(`/api/sources/${s.id}/upload?name=${encodeURIComponent(file.name)}`, { method: 'POST', body: file }); toast('Uploaded; the desk engine will import it shortly'); $('#modal').classList.add('hidden'); }));
  }));
};

views.desks = async () => {
  const [desks, inboxes] = await Promise.all([api('/desks'), api('/inboxes')]);
  const f = (d, name, label, type = 'text', extra = '') => `<label>${label}<input name="${name}" type="${type}" value="${esc(d[name])}" ${extra}></label>`;
  const chk = (d, name, label) => `<label class="inline"><input type="checkbox" name="${name}" ${d[name] ? 'checked' : ''}> ${label}</label>`;
  $('#main').innerHTML = `<h1>Desks &amp; inboxes</h1>
    <p class="muted small">Each desk runs as its own engine with its own inboxes and limits. An inbox only sends after it passes the SMTP/IMAP login test; every recipient address is verified (MX + mailbox check) before each email.</p>
    ${desks.map((d) => `<div class="card desk-card" style="--c:var(--${d.id});margin-bottom:14px"><h3>${esc(d.name)}</h3>
      <form class="form" data-desk="${d.id}">${chk(d, 'enabled', 'Desk on')}${f(d, 'daily_cap', 'Daily send cap', 'number')}${f(d, 'send_start', 'Send from (local)')}${f(d, 'send_end', 'Send until')}
        ${f(d, 'timezone', 'Time zone')}${f(d, 'send_days', 'Days (1=Mon … 5=Fri)')}${f(d, 'min_score', 'Min lead score', 'number')}${f(d, 'excluded_states', 'Excluded states (e.g. TX)')}
        ${f(d, 'from_name', 'Default sender name')}${f(d, 'company_name', 'Firm name in footer')}${f(d, 'physical_address', 'Mailing address in footer')}
        <label class="full">Signature<textarea name="signature" rows="2">${esc(d.signature)}</textarea></label>
        ${chk(d, 'personalize', 'Claude writes a personal first line')}${chk(d, 'allow_catch_all', 'Send to catch-all domains (unconfirmed mailbox)')}${chk(d, 'allow_unverified', 'Send when the mailbox check is impossible (port 25 blocked)')}
        <button>Save ${esc(d.name)}</button></form>
      <h3 style="margin-top:14px">Inboxes</h3>
      <table><tbody>${inboxes.filter((i) => i.desk_id === d.id).map((i) => `<tr><td><b>${esc(i.email)}</b><div class="small muted">${esc(i.from_name)} · ${esc(i.smtp_host)}</div></td>
        <td>${pill(i.status)}<div class="small muted">${esc(i.last_error)}</div></td><td class="small">${i.sent_day === new Date().toISOString().slice(0, 10) ? i.sent_today : 0}/${i.daily_cap} today</td>
        <td class="row"><label class="inline"><input type="checkbox" data-ien="${i.id}" ${i.enabled ? 'checked' : ''}> on</label><button class="secondary" data-test="${i.id}">Test</button><button class="ghost" data-iedit="${i.id}">Edit</button></td></tr>`).join('') || '<tr><td class="muted">No inboxes yet.</td></tr>'}</tbody></table>
      <details style="margin-top:10px"><summary>Add an inbox to ${esc(d.name)}</summary>
        <form class="form" data-addinbox="${d.id}" style="margin-top:10px">
          <label>Provider<select name="provider"><option value="google">Google Workspace</option><option value="microsoft">Microsoft 365</option><option value="zoho">Zoho</option><option value="">Other (enter servers)</option></select></label>
          <label>Email<input name="email" type="email" required></label><label>Sender name<input name="from_name"></label>
          <label>Password / app password<input name="smtp_pass" type="password" required></label><label>Daily cap<input name="daily_cap" type="number" value="40"></label>
          <label>SMTP host (Other)<input name="smtp_host"></label><label>SMTP port<input name="smtp_port" type="number" placeholder="465"></label>
          <label>IMAP host (Other)<input name="imap_host"></label><button>Add inbox</button></form></details>
    </div>`).join('')}`;
  const m = $('#main');
  m.querySelectorAll('form[data-desk]').forEach((form) => form.addEventListener('submit', act(async () => {
    const d = formData(form);
    for (const k of ['enabled', 'personalize', 'allow_catch_all', 'allow_unverified']) d[k] = !!d[k];
    d.daily_cap = Number(d.daily_cap); d.min_score = Number(d.min_score);
    await api(`/desks/${form.dataset.desk}`, { method: 'PUT', body: d }); toast('Saved');
  })));
  m.querySelectorAll('form[data-addinbox]').forEach((form) => form.addEventListener('submit', act(async () => {
    const d = formData(form);
    const body = { desk_id: form.dataset.addinbox, email: d.email, from_name: d.from_name, smtp_pass: d.smtp_pass, daily_cap: Number(d.daily_cap), provider: d.provider };
    if (!d.provider) Object.assign(body, { smtp_host: d.smtp_host, smtp_port: Number(d.smtp_port || 465), smtp_secure: Number(d.smtp_port || 465) === 465 ? 1 : 0, imap_host: d.imap_host });
    const i = await api('/inboxes', { method: 'POST', body });
    toast('Added — testing login…');
    const t = await api(`/inboxes/${i.id}/test`, { method: 'POST', body: {} });
    toast(t.status === 'ok' ? 'Inbox works' : t.problems.join('; '));
    views.desks();
  })));
  m.querySelectorAll('[data-ien]').forEach((el) => el.addEventListener('change', act(async () => { await api(`/inboxes/${el.dataset.ien}`, { method: 'PUT', body: { enabled: el.checked } }); toast('Saved'); })));
  m.querySelectorAll('[data-test]').forEach((el) => el.addEventListener('click', act(async () => {
    const to = prompt('Send a test email to (leave empty to only test the login):', '');
    if (to === null) return;
    el.disabled = true; el.textContent = 'Testing…';
    const t = await api(`/inboxes/${el.dataset.test}/test`, { method: 'POST', body: { send_to: to } });
    toast(t.status === 'ok' ? (to ? 'Works — test email sent' : 'Login works') : t.problems.join('; '));
    views.desks();
  })));
  m.querySelectorAll('[data-iedit]').forEach((el) => el.addEventListener('click', () => {
    const i = inboxes.find((x) => x.id === Number(el.dataset.iedit));
    modal(`<h3>${esc(i.email)}</h3><form id="ie" class="form">${['from_name', 'daily_cap', 'smtp_host', 'smtp_port', 'smtp_user', 'imap_host', 'imap_port', 'imap_user'].map((k) => `<label>${k}<input name="${k}" value="${esc(i[k])}"></label>`).join('')}
      <label>smtp_pass<input name="smtp_pass" type="password" placeholder="unchanged"></label><label>imap_pass<input name="imap_pass" type="password" placeholder="unchanged"></label>
      <label class="inline"><input type="checkbox" name="smtp_secure" ${i.smtp_secure ? 'checked' : ''}> SSL (port 465)</label>
      <div class="row full"><button>Save</button><button type="button" class="danger" id="delInbox">Remove inbox</button></div></form>`);
    $('#ie').addEventListener('submit', act(async () => { const d = formData($('#ie')); d.smtp_secure = !!d.smtp_secure; for (const k of ['daily_cap', 'smtp_port', 'imap_port']) d[k] = Number(d[k]); await api(`/inboxes/${i.id}`, { method: 'PUT', body: d }); $('#modal').classList.add('hidden'); views.desks(); }));
    $('#delInbox').addEventListener('click', act(async () => { if (confirm('Remove this inbox?')) { await api(`/inboxes/${i.id}`, { method: 'DELETE' }); $('#modal').classList.add('hidden'); views.desks(); } }));
  }));
};

views.sent = async () => {
  const [msgs, queue] = await Promise.all([api('/messages?limit=150'), api('/queue')]);
  $('#main').innerHTML = `<h1>Sent &amp; queue</h1>
    <h2>Up next <span class="muted small">${queue.length}</span></h2>
    <table><thead><tr><th>Desk</th><th>To</th><th>Step</th><th>Due</th></tr></thead><tbody>${queue.slice(0, 50).map((e) => `<tr><td>${deskTag(e.desk_id)}</td><td>${esc(e.email)}<div class="small muted">${esc(e.company)} · score ${e.score}</div></td><td>${e.step}</td><td class="small">${e.next_send_at ? new Date(e.next_send_at).toLocaleString() : ''}</td></tr>`).join('') || '<tr><td class="muted" colspan="4">Nothing queued.</td></tr>'}</tbody></table>
    <h2>Messages</h2>
    <table><thead><tr><th>Desk</th><th></th><th>From → To</th><th>Subject</th><th>When</th></tr></thead><tbody>${msgs.map((m) => `<tr class="click" data-lead="${m.lead_id}"><td>${deskTag(m.desk_id)}</td><td>${m.direction === 'out' ? '↗' : '↙'} ${m.classification ? pill(m.classification) : ''}</td><td class="small">${esc(m.from_addr)}<br>${esc(m.to_addr)}</td><td class="wrap small">${esc(m.subject)}</td><td class="small muted">${ago(m.created_at)}</td></tr>`).join('') || '<tr><td class="muted" colspan="5">No emails yet.</td></tr>'}</tbody></table>`;
  $('#main').querySelectorAll('tr[data-lead]').forEach((tr) => tr.addEventListener('click', () => tr.dataset.lead !== 'null' && leadModal(Number(tr.dataset.lead))));
};

views.settings = async () => {
  const [s, sup] = await Promise.all([api('/settings'), api('/suppressions')]);
  const field = (k, label, hint = '', type = 'text') => `<label>${label}${hint ? ` <span class="muted">${hint}</span>` : ''}<input name="${k}" type="${type}" value="${esc(s[k])}"></label>`;
  $('#main').innerHTML = `<h1>Settings</h1>
    <form id="sf" class="card form">
      ${field('sec_user_agent', 'SEC User-Agent', 'required by the SEC: "Firm Name you@firm.com"')}
      ${field('crawler_user_agent', 'Website crawler User-Agent')}
      ${field('hubspot_token', 'HubSpot private app token / service key', '', 'password')}
      ${field('anthropic_api_key', 'Anthropic API key (optional)', 'leave empty to use your Claude account login on this PC', 'password')}
      <label>Background email features on your Claude login<select name="claude_login_background"><option value="0" ${s.claude_login_background !== '1' ? 'selected' : ''}>Off (recommended without an API key)</option><option value="1" ${s.claude_login_background === '1' ? 'selected' : ''}>On (slower; uses your plan's limits)</option></select></label>
      ${field('claude_fast_model', 'Model for emails and extraction', 'default claude-haiku-5-5')}
      ${field('claude_operator_model', 'Model for the Claude panel', 'default claude-opus-5-5')}
      ${field('verify_from', 'Mailbox-check sender address', 'e.g. verify@yourdomain.com')}
      ${field('verify_helo', 'Mailbox-check HELO name', 'your server hostname')}
      <label>Mailbox check over SMTP<select name="verify_smtp"><option value="1" ${s.verify_smtp !== '0' ? 'selected' : ''}>On</option><option value="0" ${s.verify_smtp === '0' ? 'selected' : ''}>Off (MX only)</option></select></label>
      ${field('millionverifier_api_key', 'MillionVerifier API key', 'optional: verifies mailboxes when port 25 is blocked', 'password')}
      ${field('brave_api_key', 'Brave Search API key', 'optional, finds company websites', 'password')}
      ${field('ib_min_raise', 'IB minimum Form D raise ($)', 'default 1000000')}
      ${field('socrata_app_token', 'Socrata app token', 'optional, faster state data', 'password')}
      <label class="full">Extra MCA funder names (one per line)<textarea name="mca_funders" rows="4">${esc(s.mca_funders)}</textarea></label>
      <label class="full">Score overrides (JSON, e.g. {"mca_stack": 80})<textarea name="scoring_overrides" rows="2">${esc(s.scoring_overrides)}</textarea></label>
      <button>Save settings</button></form>
    <h2>Check an email address</h2>
    <form id="vf" class="row"><input name="email" placeholder="name@company.com" style="min-width:280px"><button class="secondary">Check</button><span id="vr" class="small"></span></form>
    <h2>Do not email <span class="muted small">${sup.length}</span></h2>
    <form id="supf" class="row" style="margin-bottom:10px"><input name="email" placeholder="email or @domain.com"><input name="reason" placeholder="reason"><button class="secondary">Add</button></form>
    <table><tbody>${sup.slice(0, 300).map((x) => `<tr><td>${esc(x.email)}</td><td class="small">${esc(x.reason)}</td><td class="small muted">${ago(x.created_at)}</td><td><button class="ghost" data-unsup="${esc(x.email)}">Remove</button></td></tr>`).join('') || '<tr><td class="muted">Empty.</td></tr>'}</tbody></table>`;
  $('#sf').addEventListener('submit', act(async () => { await api('/settings', { method: 'PUT', body: formData($('#sf')) }); toast('Saved'); views.settings(); }));
  $('#vf').addEventListener('submit', act(async () => { $('#vr').textContent = 'Checking…'; const r = await api('/verify', { method: 'POST', body: formData($('#vf')) }); $('#vr').innerHTML = `${pill(r.status)} ${esc(r.detail)}`; }));
  $('#supf').addEventListener('submit', act(async () => { await api('/suppressions', { method: 'POST', body: formData($('#supf')) }); views.settings(); }));
  $('#main').querySelectorAll('[data-unsup]').forEach((b) => b.addEventListener('click', act(async () => { await api(`/suppressions/${encodeURIComponent(b.dataset.unsup)}`, { method: 'DELETE' }); views.settings(); })));
};

// ---------------- Claude panel ----------------
let convId = null;
const log = $('#chatLog');
function addMsg(cls, text) { const d = document.createElement('div'); d.className = 'msg ' + cls; d.textContent = text; log.appendChild(d); log.scrollTop = log.scrollHeight; return d; }
async function loadConversations() {
  const list = await api('/claude/conversations');
  $('#convSelect').innerHTML = '<option value="">New conversation</option>' + list.map((c) => `<option value="${c.id}" ${c.id === convId ? 'selected' : ''}>${esc(c.title)}</option>`).join('');
}
$('#claudeToggle').addEventListener('click', () => { $('#claude').classList.toggle('hidden'); loadConversations().catch(() => {}); try { localStorage.setItem('claudeOpen', $('#claude').classList.contains('hidden') ? '0' : '1'); } catch {} });
$('#claudeClose').addEventListener('click', () => { $('#claude').classList.add('hidden'); try { localStorage.setItem('claudeOpen', '0'); } catch {} });
$('#convSelect').addEventListener('change', act(async (e) => {
  convId = e.target.value ? Number(e.target.value) : null;
  log.innerHTML = '';
  if (!convId) return;
  const c = await api(`/claude/conversations/${convId}`);
  for (const m of c.messages) { addMsg(m.role, m.content.text || ''); if (m.content.tools?.length) addMsg('tool', 'used: ' + [...new Set(m.content.tools.map((t) => t.replace('mcp__prospector__', '')))].join(', ')); }
}));
$('#chatInput').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('#chatForm').requestSubmit(); } });
$('#chatForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const text = $('#chatInput').value.trim(); if (!text) return;
  $('#chatInput').value = ''; log.querySelector('.hint')?.remove();
  addMsg('user', text);
  const btn = $('#chatForm button'); btn.disabled = true; btn.textContent = 'Working…';
  try {
    const res = await fetch('/api/claude/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ conversation_id: convId, message: text }) });
    const reader = res.body.getReader(); const dec = new TextDecoder(); let buf = '';
    for (;;) {
      const { done, value } = await reader.read(); if (done) break;
      buf += dec.decode(value, { stream: true });
      let i;
      while ((i = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, i); buf = buf.slice(i + 1); if (!line) continue;
        const ev = JSON.parse(line);
        if (ev.type === 'conversation') convId = ev.id;
        else if (ev.type === 'text') addMsg('assistant', ev.text);
        else if (ev.type === 'tool') addMsg('tool', `→ ${ev.name} ${ev.input && Object.keys(ev.input).length ? JSON.stringify(ev.input).slice(0, 140) : ''}`);
        else if (ev.type === 'error') addMsg('err', ev.error);
        else if (ev.type === 'done' && ev.cost) addMsg('tool', `done · $${ev.cost.toFixed(3)}`);
      }
    }
    loadConversations().catch(() => {});
    const active = document.querySelector('#nav a.active')?.dataset.view; if (active && active !== 'campaigns') show(active);
  } catch (err) { addMsg('err', err.message); }
  btn.disabled = false; btn.textContent = 'Send';
});
try { if (localStorage.getItem('claudeOpen') === '1') $('#claude').classList.remove('hidden'); } catch {}

const fromHash = () => { const v = (location.hash || '#dashboard').slice(1); return v in views ? v : 'dashboard'; };
window.addEventListener('hashchange', () => { if (document.querySelector('#nav a.active')?.dataset.view !== fromHash()) show(fromHash()); });
show(fromHash());
