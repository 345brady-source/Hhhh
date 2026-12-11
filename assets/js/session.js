/*
 * The console on a page the integration server serves (plan 15-17, SE-07, W-03). The server injects
 * window.CVPortalConfig.signInServer (server/lib/pages.mjs); only then, and only in the self-serve edition, is this on.
 * In that mode the person's session decides who they are, the firm's workspace is read from GET /v1/workspace after the
 * session is known and every change is saved with PUT /v1/workspace and its version. Nothing of the workspace, no token
 * and no role is kept in browser storage: it is held in memory for as long as the page is open. Every call is same-origin
 * with the session cookie only (no Authorization header). A refusal is shown in the server's own words.
 * Off (the preview, the managed edition, a page opened from disk) nothing here makes a request.
 */
(function (NS) {
  'use strict';
  const E = NS.EDITION || {};
  const on = !!(window.CVPortalConfig && window.CVPortalConfig.signInServer) && !!E.diy;
  const CONFLICT = 'Someone else saved changes. Reload to see them.';
  const UNREACHABLE = 'The server could not be reached. Your change was not saved.';

  let who = null; // GET /v1/auth/me
  let held = null; // { version, ws } of the session's own workspace, in memory only
  let fresh = false; // the firm's first workspace, built here and not yet saved
  let lastAt = Date.now(); // the time of the last answer from the server (plan 15-16: the idle question counts from it)
  let first = null; // the firm's first workspace as the sign-up form built it (plan 15-16), until the session is full

  const U = () => NS.ui || {};
  const toast = (msg) => U().toast && U().toast(msg);

  /** One same-origin JSON call with the session cookie. Rejects with the server's sentence (err.status, err.code). */
  async function api(method, path, body, how) {
    const opts = { method, credentials: 'same-origin', headers: {} };
    if (body !== undefined) {
      opts.headers['Content-Type'] = 'application/json';
      opts.body = JSON.stringify(body);
    }
    let res;
    try {
      res = await fetch(location.origin + path, opts);
    } catch (e) {
      throw Object.assign(new Error(UNREACHABLE), { status: 0, code: 'network' });
    }
    // A background call (the Messages page's minute-by-minute check) is not the person's activity: it does not move the
    // idle question's clock (plan 15-16), or a console left open would never be signed out.
    if (!(how && how.background)) lastAt = Date.now();
    const text = await res.text();
    let json = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch (e) {
      json = null;
    }
    if (!res.ok) throw Object.assign(new Error((json && json.error) || UNREACHABLE), { status: res.status, code: (json && json.code) || '', body: json });
    return json;
  }

  const person = () => (who && who.person) || null;
  const kind = () => (person() ? person().kind : '');
  /** The console's role for the person: the server's role, one of roles.js's five (plan 15-08); an unknown one only reads. */
  function role() {
    const p = person();
    if (!p || p.kind === 'investor') return 'investor';
    return NS.roles && NS.roles.ROLES.indexOf(p.role) >= 0 ? p.role : 'readonly';
  }
  const workspaceId = () => (who && who.workspace && who.workspace.id) || '';

  /** The session, then (with a full session) the firm's workspace. */
  async function start() {
    if (!on) return { signedIn: false, stage: '', person: null, ws: null };
    if (NS.actions) NS.actions['session-reload'] = reload;
    who = null;
    held = null;
    try {
      who = await api('GET', '/v1/auth/me');
    } catch (e) {
      return { signedIn: false, stage: '', person: null, ws: null };
    }
    if (who.stage !== 'full') return { signedIn: true, stage: who.stage, person: person(), ws: null };
    await read();
    return { signedIn: true, stage: who.stage, person: person(), ws: held.ws };
  }
  /** GET /v1/workspace into memory; none stored yet (404 'empty'): the firm's first workspace, built from the template. */
  async function read() {
    try {
      const got = await api('GET', '/v1/workspace');
      held = { version: got.version, ws: got.ws };
      fresh = false;
    } catch (e) {
      if (!(e.status === 404 && e.code === 'empty')) throw e;
      const built = first && first.tenant && first.tenant.id === workspaceId() ? first : null;
      held = { version: 0, ws: built || firstOf() };
      first = null;
      fresh = true;
    }
    return held;
  }

  /**
   * The firm's first workspace when this page holds none from its sign-up (a reload or another device before two-step set-up
   * was finished): for the Owner of a self-serve firm, built as the sign-up builds it (diy.js firstWorkspace, from the Owner's
   * email and the firm's name); otherwise the template under the firm's name.
   */
  function firstOf() {
    const firm = (who.workspace && who.workspace.name) || 'New Client';
    const ws = NS.workspace.blank(firm, workspaceId());
    const p = person();
    if (!(NS.diy && NS.diy.firstWorkspace && p && p.kind === 'team' && p.role === 'owner' && /@/.test(String(p.email || '')))) return ws;
    return NS.diy.firstWorkspace(ws, { firm, name: String(p.name || ''), email: String(p.email), id: p.id });
  }

  /** The workspace in memory: only the session's own id. */
  const load = (id) => (held && held.ws && id === workspaceId() ? held.ws : null);

  let timer = 0;
  let busy = null;
  let again = false;
  /** Save the workspace (debounced 300 ms; now = at once): PUT { version, ws }. */
  function save(ws, now) {
    if (!on || !held) return Promise.resolve();
    held.ws = ws;
    fresh = false;
    clearTimeout(timer);
    if (now) return flush();
    timer = setTimeout(flush, 300);
    return Promise.resolve();
  }
  function flush() {
    if (busy) {
      again = true;
      return busy;
    }
    busy = (async () => {
      try {
        const r = await api('PUT', '/v1/workspace', { version: held.version, ws: held.ws });
        held.version = r.version;
        fresh = false;
      } catch (e) {
        await refused(e);
      } finally {
        busy = null;
        if (again) {
          again = false;
          flush();
        }
      }
    })();
    return busy;
  }
  /** A save the server did not take: its sentence, and the screen back on what is stored. */
  async function refused(e) {
    if (e.status === 409) return conflict();
    if (e.status === 401 && e.code === 'fresh') {
      if (await confirmPassword()) {
        again = true; // the same save once more, after the password
        return;
      }
      return restore();
    }
    if (e.status === 401) {
      who = null;
      held = null;
      if (NS.app) NS.app.go('signin');
      return;
    }
    toast(e.message);
    return restore();
  }
  /** GET /v1/workspace again and show it: the screen never keeps a change that was not saved. */
  async function restore() {
    try {
      await read();
    } catch (e) {
      return;
    }
    if (!NS.app || !NS.workspace) return;
    const w = NS.workspace.load(workspaceId());
    if (w) NS.app.useWorkspace(w);
    NS.app.render();
  }
  /** 409: someone else saved first. Their version is loaded with Reload. */
  function conflict() {
    const box = document.getElementById('toasts');
    if (!box) return;
    const old = box.querySelector('.toast-session');
    if (old) old.remove();
    const n = document.createElement('div');
    n.className = 'toast toast-session';
    n.style.pointerEvents = 'auto'; // the toasts let clicks through; this one has a button
    const p = document.createElement('span');
    p.textContent = CONFLICT;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'cs-btn cs-btn-sm';
    b.setAttribute('data-action', 'session-reload');
    b.textContent = 'Reload';
    n.appendChild(p);
    n.appendChild(document.createTextNode(' '));
    n.appendChild(b);
    box.appendChild(n);
  }
  async function reload() {
    const n = document.querySelector('#toasts .toast-session');
    if (n) n.remove();
    clearTimeout(timer);
    again = false;
    return restore();
  }

  /** 'Enter your password again': one password field, Continue and Cancel. Resolves true once the server took it. */
  function confirmPassword() {
    if (!on || !U().dialog) return Promise.resolve(false);
    return new Promise((resolve) => {
      let done = false;
      const end = (ok) => {
        if (done) return;
        done = true;
        dlg.removeEventListener('close', closed);
        if (U().closeDialog) U().closeDialog();
        resolve(ok);
      };
      U().dialog(
        `<div class="dlg-head"><div><h2>Enter your password again</h2></div></div>
        <form class="dlg-body" id="session-confirm" novalidate>
          <label class="cs-field" for="session-pw"><span>Password</span><input id="session-pw" name="password" type="password" autocomplete="current-password" required autofocus></label>
          <p class="cs-error" id="session-pw-err" hidden></p>
          <div class="cs-row cs-row-end"><button class="cs-btn" type="button" id="session-pw-cancel">Cancel</button><button class="cs-btn cs-btn-primary" type="submit">Continue</button></div>
        </form>`,
        'dlg-ntf dlg-session'
      );
      const dlg = document.getElementById('dlg');
      const closed = () => end(false);
      dlg.addEventListener('close', closed);
      const form = document.getElementById('session-confirm');
      const err = document.getElementById('session-pw-err');
      document.getElementById('session-pw-cancel').addEventListener('click', () => end(false));
      form.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        const pw = document.getElementById('session-pw').value;
        try {
          await api('POST', '/v1/auth/confirm-password', { password: pw });
          end(true);
        } catch (e) {
          err.textContent = e.message;
          err.hidden = false;
        }
      });
    });
  }

  /** The workspace's documents in the server's sealed file store (JSON base64 up, the bytes back). */
  const fileUrl = (id) => `/v1/workspace/files/${encodeURIComponent(id)}`;
  const files = {
    async get(id) {
      let res;
      try {
        res = await fetch(location.origin + fileUrl(id), { credentials: 'same-origin' });
      } catch (e) {
        return null;
      }
      if (!res.ok) return null;
      return res.blob();
    },
    async put(id, blob, meta) {
      meta = meta || {};
      const base64 = await new Promise((ok, no) => {
        const r = new FileReader();
        r.onload = () => ok(String(r.result).replace(/^data:[^,]*,/, ''));
        r.onerror = () => no(r.error);
        r.readAsDataURL(blob);
      });
      return api('PUT', fileUrl(id), { name: meta.name || (blob && blob.name) || String(id), type: meta.type || (blob && blob.type) || 'application/octet-stream', base64 });
    },
    async del(id) {
      try {
        await api('DELETE', fileUrl(id));
      } catch (e) {
        if (e.status !== 404) throw e;
      }
    }
  };

  async function signOut() {
    try {
      await api('POST', '/v1/auth/signout', {});
    } catch (e) {
      /* the session ends on the server either way */
    }
    who = null;
    held = null;
    if (NS.app) NS.app.go('signin');
  }

  NS.session = {
    on,
    start,
    me: () => who,
    person,
    role,
    kind,
    workspaceId,
    load,
    save,
    unsaved: () => fresh,
    /** The time (ms) of the last answer from the server: the server's idle limit counts from the last call. */
    lastCall: () => lastAt,
    /** The firm's first workspace as the sign-up built it: it is the one saved (version 0) once the session is full. */
    first: (ws) => {
      first = ws || null;
    },
    files,
    api,
    confirmPassword,
    reload,
    signOut
  };
})(window.CVPortal);
