// gate: none
// Helpers for every phase 19 check (plan 19-01), built on P/checks/lib18.js (re-exported as X). Check files keep their own
// parts; what two or more of them need lives here.
//   X                  lib18 (ROOT, L, T, framedAt, PHONE, notePhone, freeze, record, mask, noVendor, style, rect, contrast,
//                      baseRoot, archiveTree, removeTree, serveDir)
//   P19                the phase folder
//   LAYOUT_KEYS        the ten investor layouts, brand.js LAYOUTS keys in order (19-26 L2)
//   FIRM               the sample firm the phase 19 checks open: Ashwell Ridge when tenants.js has it, else Kestrel Bay
//   look(target, o)    an init script (target: a Playwright page or context) run before the page's own scripts: when the
//                      sample workspace of o.firm (default FIRM) is seeded, o.tenant is merged (deep) into its tenant, o.ws
//                      into the workspace, tenant.theme.direction set to o.direction ('a' | 'b') when given, and
//                      tenant.theme.layout set to o.layout (one of LAYOUT_KEYS, plan 19-26) when given; nothing else.
//                      Open (or reload) the page after calling it.
//   pictures(dir)      generated picture files written into dir (nothing from the internet, nothing in assets/); resolves to
//                      { gps, wide, small, soft, logoPng, logoSvg, icon, webp, heic, huge, notimage } (paths)
//   hasExif(bytes)     true when a JPEG holds an APP1 'Exif' segment or a PNG holds an eXIf or tEXt chunk
//   floors(fr, o)      19-UI-SPEC §15 measured on the open screen; resolves to a list of failure strings (empty = pass).
//                      o.phone (default: viewport under 900px), o.allow24 (selectors measured at 24px inside a 44px row),
//                      o.focus (default true: tab through 5 controls), o.motion (default true: reduced-motion durations)
//   copy               the 19-UI-SPEC §14 table: { key: string | RegExp }; copy.has(text, key); copy.TEMPLATES (key -> the
//                      spec's text with its {slots}); slots: numbers as \d+, {r} as a decimal, {used} as a size, names [^.]+
//   investorText(fr)   the visible text of the investor page without the sponsor-entered strings of the workspace
//   shot(page, dir, name)  dir/name.png (the viewport) and dir/name-full.png (the whole page; a framed page's frame is
//                      stretched to its content for the full shot)
//   node lib19.js --self-test   pictures, floors, copy: "LIB19 SELF-TEST: PASS (cases run: 3)"
const fs = require('fs');
const os = require('os');
const path = require('path');
const X = require(path.join(__dirname, '../../18-ui-overhaul/checks/lib18.js'));

const P19 = path.resolve(__dirname, '..');
const FIRM = (() => {
  try {
    return /id:\s*'ashwell-ridge'/.test(fs.readFileSync(path.join(X.ROOT, 'assets/js/tenants.js'), 'utf8')) ? 'ashwell-ridge' : 'kestrel-bay';
  } catch (e) {
    return 'kestrel-bay';
  }
})();

/* ---------- look ---------- */
function lookScript(a) {
  /* runs in the page before its own scripts */
  const NS = (window.CVPortal = window.CVPortal || {});
  const plain = (v) => v && typeof v === 'object' && !Array.isArray(v);
  const deep = (t, s) => {
    Object.keys(s).forEach((k) => {
      if (plain(s[k]) && plain(t[k])) deep(t[k], s[k]);
      else t[k] = JSON.parse(JSON.stringify(s[k]));
    });
    return t;
  };
  let fn;
  Object.defineProperty(NS, 'seedWorkspace', {
    configurable: true,
    enumerable: true,
    get: () => fn,
    set: (orig) => {
      fn = function () {
        const ws = orig.apply(this, arguments);
        if (ws && ws.tenant && ws.tenant.id === a.firm) {
          if (a.tenant) deep(ws.tenant, a.tenant);
          if (a.ws) deep(ws, a.ws);
          if (a.direction) {
            ws.tenant.theme = plain(ws.tenant.theme) ? ws.tenant.theme : {};
            ws.tenant.theme.direction = a.direction;
          }
          if (a.layout) {
            ws.tenant.theme = plain(ws.tenant.theme) ? ws.tenant.theme : {};
            ws.tenant.theme.layout = a.layout;
          }
        }
        return ws;
      };
    }
  });
}
// 19-26 L2: brand.js LAYOUTS keys, in order.
const LAYOUT_KEYS = ['office', 'cinematic', 'bento', 'quarterly', 'split', 'monolith', 'atrium', 'gallery', 'nightdesk', 'timeline'];
async function look(target, o) {
  o = o || {};
  if (o.direction && ['a', 'b'].indexOf(o.direction) < 0) throw new Error(`look: direction must be a or b, not ${o.direction}`);
  if (o.layout && LAYOUT_KEYS.indexOf(o.layout) < 0) throw new Error(`look: layout must be one of ${LAYOUT_KEYS.join(', ')}, not ${o.layout}`);
  const a = { firm: o.firm || FIRM, tenant: o.tenant || null, ws: o.ws || null, direction: o.direction || '', layout: o.layout || '' };
  await target.addInitScript(`(${lookScript.toString()})(${JSON.stringify(a)});`);
  return a;
}

/* ---------- pictures ---------- */
const MB20 = 20 * 1024 * 1024;
/** An APP1 Exif segment: IFD0 with Software "CameraKit 9" and a GPS IFD (a made-up latitude). */
function exifSegment() {
  const tiff = Buffer.alloc(104);
  tiff.write('II', 0, 'ascii');
  tiff.writeUInt16LE(42, 2);
  tiff.writeUInt32LE(8, 4);
  // IFD0 at 8: 2 entries
  tiff.writeUInt16LE(2, 8);
  const entry = (at, tag, type, count, value) => {
    tiff.writeUInt16LE(tag, at);
    tiff.writeUInt16LE(type, at + 2);
    tiff.writeUInt32LE(count, at + 4);
    if (Buffer.isBuffer(value)) value.copy(tiff, at + 8);
    else tiff.writeUInt32LE(value, at + 8);
  };
  const soft = Buffer.from('CameraKit 9\0', 'ascii'); // 12 bytes at 38
  entry(10, 0x0131, 2, soft.length, 38);
  entry(22, 0x8825, 4, 1, 50);
  tiff.writeUInt32LE(0, 34);
  soft.copy(tiff, 38);
  // GPS IFD at 50: 2 entries
  tiff.writeUInt16LE(2, 50);
  entry(52, 0x0001, 2, 2, Buffer.from('N\0\0\0', 'ascii'));
  entry(64, 0x0002, 5, 3, 80);
  tiff.writeUInt32LE(0, 76);
  [[12, 1], [34, 1], [56, 1]].forEach(([n, d], i) => {
    tiff.writeUInt32LE(n, 80 + i * 8);
    tiff.writeUInt32LE(d, 84 + i * 8);
  });
  const body = Buffer.concat([Buffer.from('Exif\0\0', 'binary'), tiff]);
  const head = Buffer.from([0xff, 0xe1, 0, 0]);
  head.writeUInt16BE(body.length + 2, 2);
  return Buffer.concat([head, body]);
}
/** The JPEG padded after its SOI with COM segments to exactly `size` bytes. */
function padJpeg(jpg, size) {
  let pad = size - jpg.length;
  if (pad < 4) throw new Error('padJpeg: the picture is already too large');
  const segs = [];
  while (pad > 0) {
    let seg = Math.min(pad, 65537);
    if (pad - seg > 0 && pad - seg < 4) seg -= 4;
    const b = Buffer.alloc(seg);
    b[0] = 0xff;
    b[1] = 0xfe;
    b.writeUInt16BE(seg - 2, 2);
    segs.push(b);
    pad -= seg;
  }
  return Buffer.concat([jpg.subarray(0, 2)].concat(segs, [jpg.subarray(2)]));
}
async function pictures(dir) {
  fs.mkdirSync(dir, { recursive: true });
  const { chromium } = require('playwright');
  const browser = await chromium.launch();
  let made;
  try {
    const page = await browser.newPage();
    await page.setContent('<!doctype html><title>pictures</title>');
    made = await page.evaluate(async (specs) => {
      const out = {};
      for (const s of specs) {
        const c = document.createElement('canvas');
        c.width = s.w;
        c.height = s.h;
        const g = c.getContext('2d');
        if (!s.clear) {
          const gr = g.createLinearGradient(0, 0, s.w, s.h);
          gr.addColorStop(0, '#7A2E3A');
          gr.addColorStop(0.55, '#B38B59');
          gr.addColorStop(1, '#23303F');
          g.fillStyle = gr;
          g.fillRect(0, 0, s.w, s.h);
          // a building's outline and windows: shapes with edges, so the encoders have detail to keep
          g.fillStyle = 'rgba(255,255,255,0.82)';
          g.fillRect(s.w * 0.3, s.h * 0.25, s.w * 0.4, s.h * 0.6);
          g.fillStyle = '#23303F';
          for (let y = 0; y < 6; y++) for (let x = 0; x < 8; x++) g.fillRect(s.w * (0.32 + x * 0.045), s.h * (0.29 + y * 0.09), s.w * 0.03, s.h * 0.06);
          if (s.soft) {
            const t = document.createElement('canvas');
            t.width = s.w;
            t.height = s.h;
            const tg = t.getContext('2d');
            tg.filter = 'blur(6px)';
            tg.drawImage(c, 0, 0);
            g.clearRect(0, 0, s.w, s.h);
            g.drawImage(t, 0, 0);
          }
        } else {
          g.fillStyle = '#7A2E3A';
          g.beginPath();
          g.moveTo(20, s.h - 20);
          g.lineTo(s.h / 2, 20);
          g.lineTo(s.h - 20, s.h - 20);
          g.closePath();
          g.fill();
          g.font = `600 ${Math.round(s.h * 0.4)}px serif`;
          g.fillText('ASHWELL', s.h, s.h * 0.66);
        }
        const blob = await new Promise((r) => c.toBlob(r, s.type, 0.9));
        if (!blob || blob.type !== s.type) throw new Error(`the browser could not write ${s.name} as ${s.type} (got ${blob && blob.type})`);
        const u8 = new Uint8Array(await blob.arrayBuffer());
        let bin = '';
        for (let i = 0; i < u8.length; i += 0x8000) bin += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
        out[s.name] = btoa(bin);
      }
      return out;
    }, [
      { name: 'gps.jpg', w: 2600, h: 1700, type: 'image/jpeg' },
      { name: 'wide.png', w: 2400, h: 1000, type: 'image/png' },
      { name: 'small.jpg', w: 700, h: 500, type: 'image/jpeg' },
      { name: 'soft.jpg', w: 1300, h: 860, type: 'image/jpeg', soft: true },
      { name: 'logo.png', w: 600, h: 200, type: 'image/png', clear: true },
      { name: 'icon.png', w: 512, h: 512, type: 'image/png' },
      { name: 'webp.webp', w: 1800, h: 1200, type: 'image/webp' },
      { name: 'huge-base.jpg', w: 1600, h: 1000, type: 'image/jpeg' }
    ]);
  } finally {
    await browser.close();
  }
  const b = (n) => Buffer.from(made[n], 'base64');
  const files = {};
  const put = (key, name, bytes) => {
    const p = path.join(dir, name);
    fs.writeFileSync(p, bytes);
    files[key] = p;
  };
  const gps = b('gps.jpg');
  put('gps', 'gps.jpg', Buffer.concat([gps.subarray(0, 2), exifSegment(), gps.subarray(2)]));
  put('wide', 'wide.png', b('wide.png'));
  put('small', 'small.jpg', b('small.jpg'));
  put('soft', 'soft.jpg', b('soft.jpg'));
  put('logoPng', 'logo.png', b('logo.png'));
  put('logoSvg', 'logo.svg', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 200" width="600" height="200"><path d="M20 180 L100 20 L180 180 Z" fill="#7A2E3A"/><path d="M220 60 H580 V80 H220 Z M220 120 H520 V140 H220 Z" fill="#23303F"/></svg>\n');
  put('icon', 'icon.png', b('icon.png'));
  put('webp', 'webp.webp', b('webp.webp'));
  const ftyp = Buffer.alloc(24);
  ftyp.writeUInt32BE(24, 0);
  ftyp.write('ftypheic', 4, 'ascii');
  ftyp.writeUInt32BE(0, 12);
  ftyp.write('mif1heic', 16, 'ascii');
  put('heic', 'heic.heic', Buffer.concat([ftyp, Buffer.alloc(4096)]));
  put('huge', 'huge.jpg', padJpeg(b('huge-base.jpg'), MB20 + 1));
  put('notimage', 'notimage.jpg', '<!doctype html><html><head><title>Not a picture</title></head><body><p>This file is text named .jpg.</p></body></html>\n');
  return files;
}
function hasExif(bytes) {
  const u = Buffer.from(bytes);
  if (u.length > 4 && u[0] === 0xff && u[1] === 0xd8) {
    let i = 2;
    while (i + 4 <= u.length) {
      if (u[i] !== 0xff) return false;
      while (u[i + 1] === 0xff) i++;
      const m = u[i + 1];
      if (m === 0xda || m === 0xd9) return false;
      if (m === 0x01 || (m >= 0xd0 && m <= 0xd7)) {
        i += 2;
        continue;
      }
      const len = u.readUInt16BE(i + 2);
      if (m === 0xe1 && u.subarray(i + 4, i + 10).toString('binary') === 'Exif\0\0') return true;
      i += 2 + len;
    }
    return false;
  }
  const SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (u.length > 8 && u.subarray(0, 8).equals(SIG)) {
    let i = 8;
    while (i + 8 <= u.length) {
      const len = u.readUInt32BE(i);
      const type = u.subarray(i + 4, i + 8).toString('ascii');
      if (type === 'eXIf' || type === 'tEXt') return true;
      if (type === 'IEND') return false;
      i += 12 + len;
    }
  }
  return false;
}

/* ---------- floors (19-UI-SPEC §15) ---------- */
function floorsInFrame(o) {
  const fails = [];
  const vw = window.innerWidth;
  const phone = o.phone === null ? vw < 900 : !!o.phone;
  const sq = (s) => String(s || '').replace(/\s+/g, ' ').trim();
  const name = (el) => {
    const t = sq(el.getAttribute('aria-label') || el.textContent || el.value || el.getAttribute('placeholder') || '').slice(0, 40);
    const cls = typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/)[0] : '';
    return `${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}${cls}${t ? ` "${t}"` : ''}`;
  };
  const shown = (el) => {
    const s = getComputedStyle(el);
    if (s.visibility === 'hidden' || s.display === 'none') return false;
    const r = el.getBoundingClientRect();
    if (r.width <= 1 || r.height <= 1) return false;
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
      if (n.tagName === 'DETAILS' && !n.open && n !== el && !(n.querySelector(':scope > summary') || { contains: () => false }).contains(el)) return false;
      if (n.tagName === 'DIALOG' && !n.open) return false;
      const ns = getComputedStyle(n);
      if (ns.display === 'none') return false;
      if (ns.clip === 'rect(0px, 0px, 0px, 0px)' || ns.clipPath === 'inset(50%)') return false;
    }
    return true;
  };
  const de = document.documentElement;
  const sw = Math.max(de.scrollWidth, document.body ? document.body.scrollWidth : 0);
  if (sw > vw + 1) fails.push(`page wider than the viewport: ${sw}px on ${vw}px (sideways scroll)`);
  // elements past the right edge, apart from those inside a box that clips or scrolls sideways and itself fits
  const clippedFit = (el) => {
    for (let n = el.parentElement; n && n !== document.body; n = n.parentElement) {
      const ox = getComputedStyle(n).overflowX;
      if (ox !== 'visible' && n.getBoundingClientRect().right <= vw + 1) return true;
    }
    return false;
  };
  const past = Array.from(document.body ? document.body.querySelectorAll('*') : []).filter((el) => {
    if (el.namespaceURI === 'http://www.w3.org/2000/svg' && el.tagName !== 'svg') return false;
    const r = el.getBoundingClientRect();
    return r.width > 1 && r.height > 1 && r.right > vw + 1 && shown(el) && !clippedFit(el);
  });
  if (past.length) fails.push(`${past.length} elements past the right edge: ${past.slice(0, 3).map(name).join('; ')}`);
  // old: every control under 44x44 on the phone failed, its own box measured -> new: an e-sign field on the page (a control
  // with data-fid) also passes when its tap area does (orchestrator, wip/19-floors): signflow.js touchArea() lays a
  // .sf-hit[data-for=<fid>] under each field the signer completes, sized by esign.css:486 (44px on a phone), and the field's
  // own box stays its place on the page. It counts only when that .sf-hit is at least 44x44, holds the field's centre, and
  // the topmost element at the field's centre (scrolled into view) is the hit or the field itself; otherwise it fails as before.
  const hitPasses = (el) => {
    const fid = el.getAttribute('data-fid');
    const hit = fid && document.querySelector(`.sf-hit[data-for="${CSS.escape(fid)}"]`);
    if (!hit) return false;
    const field = el.closest('.es-f') || el;
    const kept = [];
    for (let n = field.parentElement; n; n = n.parentElement) kept.push([n, n.scrollLeft, n.scrollTop]);
    const wx = window.scrollX;
    const wy = window.scrollY;
    try {
      field.scrollIntoView({ block: 'center', inline: 'center' });
      const hr = hit.getBoundingClientRect();
      if (hr.width < 44 || hr.height < 44) return false;
      const fb = field.getBoundingClientRect();
      const cx = fb.left + fb.width / 2;
      const cy = fb.top + fb.height / 2;
      if (cx < hr.left || cx > hr.right || cy < hr.top || cy > hr.bottom) return false;
      const top = document.elementFromPoint(cx, cy);
      return !!top && (top === hit || field.contains(top));
    } finally {
      kept.forEach(([n, l, t]) => ((n.scrollLeft = l), (n.scrollTop = t)));
      window.scrollTo(wx, wy);
    }
  };
  if (phone) {
    const allow = (o.allow24 || []).filter(Boolean);
    const small = [];
    document.querySelectorAll('a, button, input, select, summary, [role="button"]').forEach((el) => {
      if (el.tagName === 'INPUT' && el.type === 'hidden') return;
      if (!shown(el)) return;
      const r = el.getBoundingClientRect();
      const w = Math.round(r.width * 100) / 100;
      const h = Math.round(r.height * 100) / 100;
      if (allow.some((s) => el.matches(s))) {
        let row = false;
        for (let n = el.parentElement, k = 0; n && k < 4; n = n.parentElement, k++) if (n.getBoundingClientRect().height >= 44) row = true;
        if (w >= 24 && h >= 24 && row) return;
        small.push(`${name(el)} ${w}x${h} (24px inside a 44px row allowed)`);
        return;
      }
      if ((w < 44 || h < 44) && !hitPasses(el)) small.push(`${name(el)} ${w}x${h}`);
    });
    if (small.length) fails.push(`${small.length} targets under 44x44 on the phone: ${small.slice(0, 4).join('; ')}`);
  }
  const fonts = [];
  // old: every shown text input under 16px failed -> new: an input that is readOnly AND inputmode=none at the measured width is
  // skipped where the page has a typing tray (.sf-tray-in), and then the tray's own input is measured instead and must be 16px
  // or more, shown or not (orchestrator, wip/19-floors): on a phone signflow.js makes the e-sign fields on the page readOnly with
  // inputmode=none and the signer types in the tray, so such a field never takes a keyboard and the browser never zooms on it.
  const tray = document.querySelector('.sf-tray-in');
  let trayed = 0;
  document.querySelectorAll('input, select, textarea').forEach((el) => {
    if (el.tagName === 'INPUT' && /^(hidden|checkbox|radio|range|color)$/.test(el.type)) return;
    if (!shown(el)) return;
    if (tray && el !== tray && el.readOnly && el.getAttribute('inputmode') === 'none') {
      trayed++;
      return;
    }
    const f = parseFloat(getComputedStyle(el).fontSize);
    if (f < 16) fails.push(`input font under 16px: ${name(el)} ${f}px`);
  });
  if (trayed) {
    const tf = parseFloat(getComputedStyle(tray).fontSize);
    if (tf < 16) fails.push(`input font under 16px: the typing tray's input ${name(tray)} ${tf}px (it types for ${trayed} read-only fields)`);
  }
  fonts.forEach((x) => fails.push(x));
  const mains = new Set(Array.from(document.querySelectorAll('main, [role="main"]')));
  if (mains.size !== 1) fails.push(`${mains.size} main landmarks (exactly one wanted)`);
  const navs = Array.from(document.querySelectorAll('nav, [role="navigation"]')).filter(shown);
  let currents = 0;
  navs.forEach((nav) => {
    const links = Array.from(nav.querySelectorAll('a[href]'));
    currents += links.filter((a) => a.getAttribute('aria-current') === 'page').length;
    const here = links.filter((a) => location.hash && a.getAttribute('href') === location.hash);
    if (here.length && !here.some((a) => a.getAttribute('aria-current') === 'page')) fails.push(`the nav's link to the open page has no aria-current="page": ${name(here[0])}`);
  });
  if (o.current && !currents) fails.push('no nav link carries aria-current="page"');
  return fails;
}
const ms = (v) =>
  String(v || '0s')
    .split(',')
    .map((x) => x.trim())
    .map((x) => (/ms$/.test(x) ? parseFloat(x) : parseFloat(x) * 1000))
    .reduce((a, b) => Math.max(a, isNaN(b) ? 0 : b), 0);
async function focusRings(fr) {
  const page = fr.page();
  const out = [];
  const seen = [];
  for (let k = 0; k < 12 && seen.length < 5; k++) {
    await page.keyboard.press('Tab');
    const r = await fr.evaluate(() => {
      const el = document.activeElement;
      if (!el || el === document.body || el === document.documentElement) return null;
      const s = getComputedStyle(el);
      const props = s.transitionProperty.split(',').map((x) => x.trim());
      const durs = s.transitionDuration.split(',').map((x) => x.trim());
      const moving = props.some((p, i) => /^(all|outline|outline-.*)$/.test(p) && parseFloat(durs[i % durs.length]) > 0);
      const t = String(el.getAttribute('aria-label') || el.textContent || el.value || '').replace(/\s+/g, ' ').trim().slice(0, 40);
      return { id: el.tagName + '|' + (el.id || '') + '|' + t, name: `${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}${t ? ` "${t}"` : ''}`, style: s.outlineStyle, width: parseFloat(s.outlineWidth) || 0, moving };
    });
    if (!r || seen.indexOf(r.id) >= 0) continue;
    seen.push(r.id);
    if (r.style === 'none' || r.width < 2) out.push(`focus on ${r.name} shows no 2px outline (${r.style} ${r.width}px)`);
    if (r.moving) out.push(`focus on ${r.name}: the outline has a transition (rings appear at once)`);
  }
  // old: 5 controls wanted on every page -> new: min(5, the page's own count of keyboard-focusable controls) wanted, so a
  // page with fewer than five controls (signin-code, reset, accept, coinvestor, taxdoc) passes only when Tab reaches every one
  // of them (orchestrator, wip/19-floors). The count: controls in the tab order that are not hidden, disabled, inert or in a
  // closed details/dialog; a radio group counts once (Tab stops on one radio of a group).
  const own = await fr.evaluate(() => {
    const sel = 'a[href], button, input:not([type="hidden"]), select, textarea, summary, [tabindex], [contenteditable="true"]';
    const radios = new Set();
    let n = 0;
    document.querySelectorAll(sel).forEach((el) => {
      if (el.disabled || el.tabIndex < 0 || el.closest('[inert]')) return;
      for (let p = el; p && p.nodeType === 1; p = p.parentElement) {
        const s = getComputedStyle(p);
        if (s.display === 'none' || s.visibility === 'hidden') return;
        if (p.tagName === 'DIALOG' && !p.open) return;
        if (p.tagName === 'DETAILS' && !p.open && p !== el && !(p.querySelector(':scope > summary') || { contains: () => false }).contains(el)) return;
      }
      if (el.tagName === 'INPUT' && el.type === 'radio' && el.name) {
        if (radios.has(el.name)) return;
        radios.add(el.name);
      }
      n++;
    });
    return n;
  });
  const want = Math.min(5, own);
  if (seen.length < want) out.push(`tabbing reached ${seen.length} controls (${want} wanted; the page has ${own})`);
  await fr.evaluate(() => document.activeElement && document.activeElement.blur && document.activeElement.blur()).catch(() => {});
  return out;
}
async function reducedMotion(fr) {
  const page = fr.page();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  try {
    await fr.waitForTimeout(60);
    const slow = await fr.evaluate(() =>
      Array.from(document.querySelectorAll('*'))
        .map((el) => {
          const s = getComputedStyle(el);
          return { el: `${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}${typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/)[0] : ''}`, t: s.transitionDuration, a: s.animationName !== 'none' ? s.animationDuration : '0s' };
        })
        .filter((x) => x.t !== '0s' || x.a !== '0s')
    );
    const bad = slow.filter((x) => ms(x.t) > 0.01 || ms(x.a) > 0.01);
    return bad.length ? [`${bad.length} elements move under reduced motion (over 0.01ms): ${bad.slice(0, 3).map((x) => `${x.el} transition ${x.t} animation ${x.a}`).join('; ')}`] : [];
  } finally {
    await page.emulateMedia({ reducedMotion: null });
  }
}
async function floors(fr, o) {
  o = o || {};
  const fails = await fr.evaluate(floorsInFrame, { phone: o.phone === undefined ? null : !!o.phone, allow24: o.allow24 || [], current: !!o.current });
  if (o.focus !== false) (await focusRings(fr)).forEach((x) => fails.push(x));
  if (o.motion !== false) (await reducedMotion(fr)).forEach((x) => fails.push(x));
  return fails;
}

/* ---------- copy: 19-UI-SPEC §14, exactly ---------- */
const TEMPLATES = {
  studioPublish: 'Publish changes',
  editorPublish: 'Publish',
  studioTitle: 'Your Brand Studio: customize every investor-facing page of your portal with your own logo, colors, type and photos.',
  draftBar: '{n} changes not yet published. Investors see the published portal until you publish.',
  // fix-gate19a: one change is singular (each *1 key is the {n} = 1 form of its key; copy.has(text, key) accepts either)
  draftBar1: '1 change not yet published. Investors see the published portal until you publish.',
  tabBrandAssets: 'Brand assets',
  tabBrandAssetsSub: 'Logo files, colors, photos',
  tabTheme: 'Theme',
  tabThemeSub: 'Type, header, footer, corners',
  tabPages: 'Pages',
  tabPagesSub: 'Arrange every investor page',
  tabPreview: 'Preview',
  tabPreviewSub: 'See it across the portal',
  showsOn: 'Shows on',
  seeAcross: 'See it across the portal',
  logoFull: 'Full logo',
  logoFullHint: 'SVG, or PNG 480 pixels wide or more',
  logoMark: 'Mark only',
  logoMarkHint: 'Used where the full logo does not fit',
  logoDark: 'Logo for dark backgrounds',
  logoDarkHint: 'Not set. Made from your mark until you upload one.',
  logoIcon: 'Browser tab icon',
  logoIconHint: 'Square, 512 pixels or more',
  uploadDark: 'Upload dark logo',
  uploadIcon: 'Upload icon',
  useMark: 'No logo file yet? Use a mark',
  suggestColors: 'Suggest colors from my logo',
  contrastAsYouType: 'Checked for contrast as you type',
  picturesSub: 'Your own photos, placed by you in Pages',
  picturesRules: 'Uploads are resized and saved as JPG, and camera and location details are removed. JPG, PNG, WebP or HEIC, up to 20 MB each.',
  describe: 'Describe this picture',
  describeHint: 'Read aloud to investors who use a screen reader. Say what it shows, such as the building and its city.',
  describeCount: '{n} of 150',
  decorative: 'Decorative picture: there is nothing to describe',
  focalValue: 'Focal point, {x}% across and {y}% down. Arrow keys move it.',
  focalHint: 'The point stays in view on every screen. Click, drag, or use the arrow keys.',
  cropDesktop: 'Desktop, 21:9',
  cropPhone: 'Phone, 4:3',
  cropBrand: 'Brand preview, 3:2',
  placeInPages: 'Place it in Pages',
  lowRes: 'Lower resolution. This picture is {w} pixels wide, so it may look soft on large screens. A picture {rec} pixels wide or more looks sharp everywhere.',
  emptyLibrary: 'No pictures yet. Upload your own photos of your properties, your team and your firm, then place them on any investor page in Pages.',
  emptyPages: 'No custom pages yet. Add a page such as About us, Track record, Team or FAQ, built from blocks and shown in your investor menu.',
  emptyBlock: 'No picture yet. Choose one from your pictures.',
  errTooLarge: 'This picture is larger than 20 MB. Choose a smaller file or export it at a smaller size.',
  errType: 'This file is not a picture the portal can use. Choose a JPG, PNG, WebP or HEIC file.',
  errHeic: 'This browser cannot open HEIC pictures. Export the picture as JPG and upload that.',
  errTooSmall: 'This picture is {w} pixels wide. Choose one at least {min} pixels wide.',
  errStorage: 'Your pictures use {used} of 100 MB. Remove pictures you no longer use to add more.',
  errContrast: 'Text on this background is {r}:1; it needs 4.5:1. Choose a darker tint or another color.',
  errPublishBlocked: '{n} blocks need attention before you can publish.',
  errPublishBlocked1: '1 block needs attention before you can publish.',
  errBlockLimit: 'This page has 30 blocks, the most a page can hold. Remove one to add another.',
  errSaveFailed: 'Your changes could not be saved. Check your connection and try again.',
  errServerRefused: 'This page could not be saved: {field} is not valid. Undo the last change and try again.',
  darkLogoHint: 'This logo is hard to see on a dark background. Upload a logo for dark backgrounds.',
  addABlock: 'Add a block',
  addABlockHint: 'Drag a block onto the page, or choose it to add it after the selected block.',
  requiredHere: 'Required on this page',
  requiredHint: 'Move them and restyle them; they cannot be removed or changed.',
  requiredName: '{name} (required)',
  blockOf: 'Block {i} of {n}',
  chooseFromPictures: 'Choose from your pictures',
  focalAndDescription: 'Focal point and description',
  headingOptional: 'Heading (optional)',
  layout: 'Layout',
  background: 'Background',
  spacing: 'Spacing',
  width: 'Width',
  alignment: 'Alignment',
  showOn: 'Show on',
  phones: 'Phones',
  desktops: 'Desktops',
  textOnBackground: 'Text on this background',
  duplicate: 'Duplicate',
  deleteBlock: 'Delete block',
  moveUp: 'Move up',
  moveDown: 'Move down',
  addBlock: 'Add block',
  preview: 'Preview',
  previewAsInvestor: 'Preview as an investor',
  saveDraft: 'Save draft',
  draftSaved: 'Draft saved. {n} changes not published.',
  draftSaved1: 'Draft saved. 1 change not published.',
  releaseHere: '{block}: release to place it here',
  backToStudio: 'Brand Studio',
  liveMoved: '{block} moved to position {i} of {n}.',
  liveAdded: '{block} added after {block}.',
  liveRemoved: '{block} removed.',
  undo: 'Undo',
  discardAsk: 'Discard {n} changes? Your published portal stays as it is.',
  discardAsk1: 'Discard 1 change? Your published portal stays as it is.',
  discardYes: 'Discard changes',
  discardNo: 'Keep editing',
  revertAsk: 'Revert {page} to the published version? Your draft changes to {page} are removed.',
  revertYes: 'Revert {page}',
  revertNo: 'Keep draft',
  deletePageAsk: 'Delete the page {name}? It is removed from the investor menu when you publish.',
  deletePageYes: 'Delete page',
  deletePageNo: 'Keep page',
  removePictureAsk: 'This picture is used in {n} places. Removing it removes it from those places when you publish.',
  removePictureAsk1: 'This picture is used in 1 place. Removing it removes it from those places when you publish.',
  removePictureYes: 'Remove picture',
  removePictureNo: 'Keep picture',
  leavingAsk: 'Your last change is not saved yet.',
  leavingYes: 'Leave without saving',
  leavingNo: 'Stay',
  previewBar: 'Preview of your unpublished changes',
  previewBack: 'Back to the page creator',
  heroHint: "A wide photo across the top of each investor's home page and beside the sign-in form. JPG, PNG, WebP or HEIC.",
  header: 'Header',
  sideRail: 'Side rail',
  sideRailHint: 'Navigation down the left',
  band: 'Band with tabs',
  bandHint: 'Your color or graphite band',
  topBar: 'Top bar',
  topBarHint: 'Logo and links in one line',
  centered: 'Centered logo',
  centeredHint: 'Logo above the links',
  headerColor: 'Header color',
  white: 'White',
  brandColor: 'Brand color',
  graphite: 'Graphite',
  phoneNav: 'Navigation on phones',
  bottomTabs: 'Bottom tabs',
  tabStrip: 'Tab strip',
  menuButton: 'Menu button',
  corners: 'Corners',
  square: 'Square',
  rounded: 'Rounded',
  round: 'Round',
  density: 'Density',
  compact: 'Compact',
  standard: 'Standard',
  generous: 'Generous',
  buttons: 'Buttons',
  filled: 'Filled',
  outlined: 'Outlined',
  fontsServed: 'Served from your portal, never from an outside font service',
  oneChoice: 'One choice for every investor page',
  pairB: 'Bona Nova & Hanken',
  pairBHint: 'Engraved, private bank',
  previewSub: 'Your unpublished theme on every investor-facing page',
  open: 'Open',
  page: 'Page',
  phone: 'Phone',
  desktop: 'Desktop',
  configuration: "Back up or move your portal's settings: Configuration",
  // 19-11 (orchestrator ruling 2026-12-08): the Shows on surfaces, the type notes, the footer and links words, its field
  // errors and the Pages list link, added to §14 word for word as built
  onSignIn: 'Sign-in',
  onHeader: 'Every page header',
  onEmails: 'Emails',
  onInvitations: 'Invitations and activation',
  onEsign: 'E-sign signer view',
  onDataRoom: 'Data room',
  onBrowserTab: 'Browser tab',
  onButtons: 'Buttons',
  onLinks: 'Links',
  onCurrentPage: 'Current page in the navigation',
  onCharts: 'Charts',
  onEmailAccent: 'Email accent',
  onFocusRings: 'Focus rings',
  onEveryPage: 'Every investor page',
  onSignInFlows: 'Sign-in, invitation and activation',
  onHomeCover: 'Home (cover block)',
  onSignInUntil: 'Sign-in, until a sign-in picture is set',
  onBrandPreview: 'Brand preview',
  noteBrygada: 'Classic, institutional',
  noteFunnel: 'Light, calm',
  noteHanken: 'Clean, neutral',
  noteSerif: 'Traditional, institutional',
  notePlex: 'Technical, precise',
  noteFranklin: 'Sturdy, official',
  noteManrope: 'Modern, geometric',
  footerLayout: 'Footer layout',
  footerColumns: 'Columns',
  footerSingle: 'Single line',
  footerLinks: 'Footer links',
  footerLabel: 'Label',
  footerAddress: 'Address',
  footerAdd: 'Add link',
  footerRemove: 'Remove {label}',
  errFooterHttps: 'Use an address that starts with https://.',
  errFooterMax: 'Up to 4 links.',
  errFooterLabel: 'Enter a label of up to 32 characters.',
  arrangePage: 'Arrange this page',
  viewAllPhotos: 'View all {n} photos',
  slideOf: '{i} of {n}',
  prevPicture: 'Previous picture',
  nextPicture: 'Next picture',
  pictureN: 'Picture {i}',
  swipeMore: 'Pictures, swipe for more',
  aboutFirm: 'About {short name}',
  team: 'Team',
  // 19-30: the Layouts rows (studio and investor), word for word; the ten labels and notes of 19-26 L2 are layoutLabels and
  // layoutNotes (arrays, LAYOUT_KEYS order), each label and note also a key of its own so copy19.any finds it
  layoutPanel: 'Layout',
  layoutSets: '{Layout} sets this.',
  layoutOwnType: "The layout's own type",
  layoutPairNote: '{display} over {body}',
  investmentPhotos: 'Investment photos',
  investmentPhotosHint: "Up to 12 photos for each investment. The first one shows with the investment on your investors' home page, in their lists of investments and offerings, and at the top of its invitation page; all of them show as a gallery on the investment's own page and its subscribe page.",
  uploadPhoto: 'Upload photo',
  replacePhoto: 'Replace photo',
  photoFor: 'Photo for {name}',
  valueByInvestment: 'Current value by investment: {list}',
  inThisAccount: 'In this account',
  scrollSideways: 'Investments, scroll sideways',
  readTheUpdate: 'Read the update'
};
const LAYOUT_COPY = [
  ['Private Office', 'A navy side rail, every figure aligned'],
  ['Cinematic', 'Your photo fills the screen; each investment is its own chapter'],
  ['Bento', 'Tiles of different sizes on soft grey'],
  ['Quarterly', 'The front page of a private quarterly'],
  ['Split Screen', 'Your photo holds the left half while the account scrolls'],
  ['Monolith', 'One very large total, the investments in large type'],
  ['Atrium', 'Centred and symmetrical, photos in arches'],
  ['Gallery', 'Investments as large photos to swipe through'],
  ['Night Desk', 'Dark, with a value ring and a ledger'],
  ['Timeline', "A summary beside the account's activity by date"]
];
LAYOUT_KEYS.forEach((k, i) => {
  TEMPLATES['layoutLabel_' + k] = LAYOUT_COPY[i][0];
  TEMPLATES['layoutNote_' + k] = LAYOUT_COPY[i][1];
});
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const SLOT = { r: '\\d+(?:\\.\\d+)?', used: '\\d+(?:\\.\\d+)?(?: [KMG]B)?' };
const NUMERIC = ['n', 'i', 'w', 'rec', 'min', 'x', 'y'];
function slotRe(t) {
  const parts = t.split(/(\{[A-Za-z ]+\})/);
  return new RegExp(
    parts
      .map((p) => {
        const m = /^\{([A-Za-z ]+)\}$/.exec(p);
        if (!m) return esc(p);
        if (SLOT[m[1]]) return SLOT[m[1]];
        return NUMERIC.indexOf(m[1]) >= 0 ? '\\d+' : '[^.]+';
      })
      .join('')
  );
}
const copy = {};
Object.keys(TEMPLATES).forEach((k) => (copy[k] = /\{[A-Za-z ]+\}/.test(TEMPLATES[k]) ? slotRe(TEMPLATES[k]) : TEMPLATES[k]));
Object.defineProperty(copy, 'layoutLabels', { value: LAYOUT_COPY.map((x) => x[0]), enumerable: false });
Object.defineProperty(copy, 'layoutNotes', { value: LAYOUT_COPY.map((x) => x[1]), enumerable: false });
Object.defineProperty(copy, 'TEMPLATES', { value: TEMPLATES, enumerable: false });
Object.defineProperty(copy, 'has', {
  enumerable: false,
  value: (text, key) => {
    if (!(key in TEMPLATES)) throw new Error(`copy: no key ${key}`);
    const t = String(text || '').replace(/\s+/g, ' ');
    const one = (k) => {
      const v = copy[k];
      return v instanceof RegExp ? v.test(t) : t.indexOf(v) >= 0;
    };
    // fix-gate19a: a count's singular form (key + '1') counts as the key
    return one(key) || (key + '1' in TEMPLATES && one(key + '1'));
  }
});

/* ---------- investor text ---------- */
const investorText = (fr) =>
  fr.evaluate(() => {
    const NS = window.CVPortal || {};
    const ws = (NS.state || {}).ws || {};
    const strings = [];
    const walk = (v, d) => {
      if (d > 8 || v === null || v === undefined) return;
      if (typeof v === 'string') {
        const s = v.replace(/\s+/g, ' ').trim();
        if (s.length >= 3 && !/^(data:|blob:|https?:)/.test(s)) strings.push(s);
        return;
      }
      if (Array.isArray(v)) return v.forEach((x) => walk(x, d + 1));
      if (typeof v === 'object') Object.keys(v).forEach((k) => walk(v[k], d + 1));
    };
    // what the sponsor typed: the firm's brand and texts, its offerings, documents, updates and custom pages
    ['tenant', 'offerings', 'docs', 'updates', 'news', 'notices', 'pages'].forEach((k) => walk(ws[k], 0));
    let text = (document.body ? document.body.innerText : '').replace(/[ \t]+/g, ' ');
    strings
      .filter((s, i, a) => a.indexOf(s) === i)
      .sort((a, b) => b.length - a.length)
      .forEach((s) => (text = text.split(s).join(' ')));
    return text.replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n').trim();
  });

/* ---------- screenshots ---------- */
async function shot(page, dir, name) {
  fs.mkdirSync(dir, { recursive: true });
  const view = path.join(dir, `${name}.png`);
  const full = path.join(dir, `${name}-full.png`);
  await page.screenshot({ path: view });
  const art = await page.$('#art');
  if (art) {
    const fr = await art.contentFrame();
    const h = await fr.evaluate(() => Math.max(document.documentElement.scrollHeight, document.body ? document.body.scrollHeight : 0));
    const vh = page.viewportSize().height;
    await art.evaluate((el, h) => (el.style.height = h + 'px'), Math.max(h, vh));
    await fr.waitForTimeout(250);
    await page.screenshot({ path: full, fullPage: true });
    await art.evaluate((el) => (el.style.height = '100vh'));
    await fr.waitForTimeout(150);
  } else await page.screenshot({ path: full, fullPage: true });
  return { view, full };
}

/* ---------- self-test ---------- */
const STANDIN = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>floors stand-in</title><style>
body{margin:0;font:16px/1.5 sans-serif}main{padding:16px}
button{display:block;min-width:48px;min-height:48px;margin:8px 0;font-size:16px;outline:none}
button:focus-visible{outline:2px solid #123456;outline-offset:2px}
#tiny{min-width:0;min-height:0;width:30px;height:30px;padding:0}
</style></head><body><main><h1>Stand-in</h1>
<button>One</button><button>Two</button><button>Three</button><button>Four</button><button>Five</button>
<button id="tiny" aria-label="Tiny">t</button></main></body></html>`;
async function selfTest() {
  const L = X.L;
  await L.runParts(
    {
      pictures: async ({ check }) => {
        const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lib19-pics-'));
        try {
          const p = await pictures(dir);
          const names = ['gps', 'wide', 'small', 'soft', 'logoPng', 'logoSvg', 'icon', 'webp', 'heic', 'huge', 'notimage'];
          check('every picture file written into the given folder only', names.every((n) => p[n] && path.dirname(p[n]) === dir && fs.existsSync(p[n])), p);
          const gps = fs.readFileSync(p.gps);
          check('gps.jpg carries an Exif segment (GPS IFD, Software "CameraKit 9")', hasExif(gps) && gps.indexOf(Buffer.from('CameraKit 9')) > 0 && gps[0] === 0xff && gps[1] === 0xd8);
          const others = ['wide', 'small', 'soft', 'logoPng', 'icon', 'huge'].filter((n) => hasExif(fs.readFileSync(p[n])));
          check('no other generated JPEG or PNG carries Exif or text chunks', others.length === 0, others);
          const huge = fs.statSync(p.huge).size;
          check(`huge.jpg is 20,971,521 bytes (${huge})`, huge === 20971521);
          const dims = (b) => {
            if (b.subarray(1, 4).toString('ascii') === 'PNG') return [b.readUInt32BE(16), b.readUInt32BE(20)];
            for (let i = 2; i + 9 < b.length; ) {
              const m = b[i + 1];
              if (m === 0xc0 || m === 0xc2) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)];
              i += 2 + b.readUInt16BE(i + 2);
            }
            return null;
          };
          const want = { gps: [2600, 1700], wide: [2400, 1000], small: [700, 500], soft: [1300, 860], logoPng: [600, 200], icon: [512, 512] };
          const off = Object.keys(want).filter((n) => JSON.stringify(dims(fs.readFileSync(p[n]))) !== JSON.stringify(want[n]));
          check('each picture has its stated size in pixels', off.length === 0, off.map((n) => `${n} ${JSON.stringify(dims(fs.readFileSync(p[n])))}`));
          const w = fs.readFileSync(p.webp);
          check('webp.webp is a WebP file', w.subarray(0, 4).toString('ascii') === 'RIFF' && w.subarray(8, 12).toString('ascii') === 'WEBP');
          const h = fs.readFileSync(p.heic);
          check('heic.heic has an ftyp heic box and 4 KB of zero bytes', h.subarray(4, 12).toString('ascii') === 'ftypheic' && h.length === 24 + 4096);
          check('notimage.jpg is text named .jpg', /^<!doctype html>/.test(fs.readFileSync(p.notimage, 'utf8')));
          check('logo.svg holds no script', !/<script/i.test(fs.readFileSync(p.logoSvg, 'utf8')));
        } finally {
          fs.rmSync(dir, { recursive: true, force: true });
        }
      },
      floors: async ({ check }) => {
        const { chromium } = require('playwright');
        const browser = await chromium.launch();
        try {
          const ctx = await browser.newContext(Object.assign({}, X.PHONE));
          const page = await ctx.newPage();
          await page.setContent(STANDIN);
          const r = await floors(page.mainFrame(), {});
          check('a 30px button on the phone is exactly one failure, naming it', r.length === 1 && /Tiny/.test(r[0]) && /30x30/.test(r[0]), r);
          await page.evaluate(() => document.getElementById('tiny').remove());
          const ok = await floors(page.mainFrame(), {});
          check('the same page without it passes every floor', ok.length === 0, ok);
          await page.evaluate(() => {
            const s = document.createElement('style');
            s.textContent = 'button{transition:outline-color .3s} input{font-size:14px}';
            document.head.appendChild(s);
            document.querySelector('main').insertAdjacentHTML('beforeend', '<input aria-label="Small" style="width:100px;height:48px">');
          });
          const two = await floors(page.mainFrame(), {});
          check('a 14px input and an outline that fades in are both caught', two.some((x) => /input font under 16px/.test(x)) && two.some((x) => /outline has a transition/.test(x)) && two.some((x) => /reduced motion/.test(x)), two);
          // wip/19-floors negatives: the tray rule and the tap-area rule do not let a plain small field through
          await page.setContent(STANDIN);
          await page.evaluate(() => {
            document.getElementById('tiny').remove();
            document.querySelector('main').insertAdjacentHTML(
              'beforeend',
              '<input class="sf-tray-in" aria-label="Tray" style="font-size:16px;width:200px;height:48px">' +
                '<input id="ro" readonly aria-label="Read only" style="font-size:12px;width:200px;height:48px">' +
                '<div style="position:relative;height:120px"><span class="sf-hit" data-for="f1" style="position:absolute;left:0;top:0;width:30px;height:30px"></span>' +
                '<button class="es-f" data-fid="f1" aria-label="Field" style="position:absolute;left:5px;top:5px;min-width:0;min-height:0;width:20px;height:20px;margin:0;padding:0">f</button></div>'
            );
          });
          const neg = await floors(page.mainFrame(), { focus: false, motion: false });
          check('a read-only input without inputmode=none still fails the 16px floor, with a typing tray on the page', neg.some((x) => /input font under 16px: input#ro/.test(x)), neg);
          check('a field whose .sf-hit is under 44px still fails the 44px target', neg.some((x) => /targets under 44x44/.test(x) && /Field/.test(x)), neg);
          await page.evaluate(() => {
            document.getElementById('ro').setAttribute('inputmode', 'none');
            const hit = document.querySelector('.sf-hit');
            hit.style.width = '44px';
            hit.style.height = '44px';
            hit.style.left = '0';
            hit.style.top = '0';
          });
          const pos = await floors(page.mainFrame(), { focus: false, motion: false });
          check('read-only with inputmode=none beside a 16px tray, and a field over a 44px .sf-hit holding its centre, both pass', pos.length === 0, pos);
          await page.evaluate(() => (document.querySelector('.sf-tray-in').style.fontSize = '14px'));
          const tr = await floors(page.mainFrame(), { focus: false, motion: false });
          check("a typing tray under 16px fails in the read-only field's place", tr.some((x) => /typing tray's input/.test(x)), tr);
          await ctx.close();
        } finally {
          await browser.close();
        }
      },
      copy: async ({ check }) => {
        const spec = fs.readFileSync(path.join(P19, '19-UI-SPEC.md'), 'utf8');
        const a = spec.indexOf('## 14. Copywriting contract');
        const b = spec.indexOf('## 15.', a);
        const sec = spec.slice(a, b).replace(/\*\*/g, '');
        const missing = Object.keys(TEMPLATES).filter((k) => sec.indexOf(TEMPLATES[k]) < 0);
        check(`every copy string (${Object.keys(TEMPLATES).length}) is in 19-UI-SPEC §14 word for word`, missing.length === 0, missing.map((k) => `${k}: ${TEMPLATES[k]}`));
        const rows = sec.split('\n').filter((l) => /^\| [^-|]/.test(l) && !/^\| Element/.test(l));
        const unused = rows.filter((l) => {
          const cell = l.split('|')[2] || '';
          return !Object.keys(TEMPLATES).some((k) => cell.indexOf(TEMPLATES[k]) >= 0);
        });
        check(`every §14 row (${rows.length}) has its strings in copy`, unused.length === 0, unused.map((l) => l.slice(0, 80)));
        check('copy.has: a filled slot matches', copy.has('Lower resolution. This picture is 1300 pixels wide, so it may look soft on large screens. A picture 2400 pixels wide or more looks sharp everywhere.', 'lowRes') && copy.has('Text on this background is 3.2:1; it needs 4.5:1. Choose a darker tint or another color.', 'errContrast') && copy.has('About Ashwell Ridge', 'aboutFirm') && copy.has('3 changes not yet published. Investors see the published portal until you publish.', 'draftBar'));
        check('copy.has: a changed word does not match', !copy.has('3 changes not yet saved. Investors see the published portal until you publish.', 'draftBar') && !copy.has('Publish change', 'studioPublish'));
      }
    },
    { name: 'LIB19 SELF-TEST', unit: 'cases', flag: '--case' }
  );
}

module.exports = { X, P19, FIRM, LAYOUT_KEYS, look, pictures, hasExif, padJpeg, exifSegment, floors, copy, investorText, shot };
if (require.main === module && process.argv.indexOf('--self-test') >= 0) selfTest();
