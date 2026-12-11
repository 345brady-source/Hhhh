// gate: tests 13
// The page model (plan 19-07; BR-09, BR-10, BR-11, BR-16; 19-UI-SPEC §10.1, §11.1, §11.2, §11.5, §11.6, §14): one JSON block
// list per tenant and page, the fixed areas that move but are never removed, the thirteen sponsor blocks with their limits,
// the four templates, and one validation shared by the browser and the server (assets/js/pageschema.js), with no markup
// and no script ever accepted. Test 12 runs the server's PUT /v1/workspace save path. Every document here is made by the
// test; every password is made by the test; full sessions are made by writing the stage and mfaAt of the test's own session.
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes, createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { withServer } from './helpers.mjs';

const S = createRequire(import.meta.url)('../../assets/js/pageschema.js');

const TEMPLATES = ['prospectus', 'private-bank', 'portfolio-first', 'statement'];
const KEYS = ['home', 'investment', 'investment:off-1', 'investments', 'distributions', 'documents', 'updates', 'messages', 'account', 'signin', 'invitation', 'custom:about-us'];
const PICS = Array.from({ length: 40 }, (_, i) => `pic-${i.toString(16).padStart(16, '0')}`);
const CTX = { pictures: PICS, offerings: ['off-open'] };
const clone = (x) => JSON.parse(JSON.stringify(x));
const home = (t = 'prospectus') => S.defaultsFor(t, 'home');
const fixedOf = (doc) => doc.blocks.filter((b) => b.type === 'fixed').map((b) => b.area);
const withBlocks = (doc, blocks) => Object.assign(clone(doc), { blocks });
const no = (r, path, code, msg) => assert.deepEqual([r.ok, r.path, r.code], [false, path, code], msg || JSON.stringify(r));
const textBlock = (id, o = {}) => Object.assign({ id, type: 'text', variant: 'one-column', heading: '', text: '' }, o);
const gallery = (id, n, from = 0) => ({ id, type: 'gallery', variant: 'grid', columns: 3, pictures: PICS.slice(from, from + n), captions: [] });

/* --- the page model (tests 1-11 and 13) --- */

test('1 every template and page key has a default document that validates and holds each fixed area once', () => {
  for (const t of TEMPLATES) {
    for (const k of KEYS) {
      const doc = S.defaultsFor(t, k);
      assert.equal(doc.version, 1);
      assert.equal(doc.page, k);
      assert.deepEqual(S.validate(doc, CTX), { ok: true }, `${t} ${k}`);
      const areas = S.fixedAreas(k);
      assert.deepEqual(fixedOf(doc).slice().sort(), areas.slice().sort(), `${t} ${k}: each fixed area exactly once`);
    }
  }
  assert.deepEqual(S.fixedAreas('home'), ['account-notices', 'portfolio', 'investments', 'latest-updates', 'latest-offerings', 'company-overview', 'recent-documents']);
  assert.deepEqual(S.fixedAreas('investment:any'), ['heading', 'your-investment', 'capital-account', 'key-terms', 'latest-update', 'distributions', 'documents', 'subscribe']);
  assert.deepEqual(S.fixedAreas('custom:x'), []);
  assert.deepEqual(S.fixedAreas('invitation'), ['steps']);
  assert.deepEqual(S.fixedAreas('signin'), ['form']);
});

test('2 a fixed area removed or repeated is refused', () => {
  for (const t of TEMPLATES) {
    for (const k of KEYS) {
      const doc = S.defaultsFor(t, k);
      doc.blocks.forEach((b, n) => {
        if (b.type !== 'fixed') return;
        no(S.validate(withBlocks(doc, doc.blocks.filter((_, i) => i !== n)), CTX), 'blocks', 'fixed-missing', `${t} ${k} without ${b.area}`);
        const again = Object.assign(clone(b), { id: 'again' });
        no(S.validate(withBlocks(doc, doc.blocks.concat([again])), CTX), `blocks.${doc.blocks.length}`, 'fixed-repeat', `${t} ${k} ${b.area} twice`);
      });
    }
  }
});

test('3 only Latest offerings and Company overview can be hidden', () => {
  const doc = home();
  const at = (area) => doc.blocks.findIndex((b) => b.area === area);
  const hide = (area) => withBlocks(doc, doc.blocks.map((b) => (b.area === area ? Object.assign(clone(b), { hidden: true }) : b)));
  no(S.validate(hide('portfolio'), CTX), `blocks.${at('portfolio')}.hidden`, 'fixed-hidden');
  no(S.validate(hide('account-notices'), CTX), `blocks.${at('account-notices')}.hidden`, 'fixed-hidden');
  assert.deepEqual(S.validate(hide('latest-offerings'), CTX), { ok: true });
  assert.deepEqual(S.validate(hide('company-overview'), CTX), { ok: true });
  assert.deepEqual(S.PAGES.home.hideable, ['latest-offerings', 'company-overview']);
  const inv = S.defaultsFor('prospectus', 'investment');
  no(S.validate(withBlocks(inv, inv.blocks.map((b, i) => (i === 0 ? Object.assign(clone(b), { hidden: true }) : b))), CTX), 'blocks.0.hidden', 'fixed-hidden');
  // a fixed area on a page that has none, or another page's area
  const custom = S.defaultsFor('prospectus', 'custom:about-us');
  no(S.validate(withBlocks(custom, [{ id: 'f-portfolio', type: 'fixed', area: 'portfolio' }]), CTX), 'blocks.0.area', 'area');
});

test('4 an unknown block type or variant is refused', () => {
  const doc = home();
  no(S.validate(withBlocks(doc, doc.blocks.concat([{ id: 'v1', type: 'video', variant: 'one' }])), CTX), `blocks.${doc.blocks.length}.type`, 'type');
  no(S.validate(withBlocks(doc, doc.blocks.concat([Object.assign(gallery('g1', 3), { variant: 'carousel' })])), CTX), `blocks.${doc.blocks.length}.variant`, 'variant');
  assert.deepEqual(Object.keys(S.BLOCKS), ['hero', 'gallery', 'picture', 'picture-text', 'team', 'quote', 'text', 'facts', 'map', 'divider', 'spacer', 'logos', 'cta']);
  // every listed variant of every type validates
  for (const [type, spec] of Object.entries(S.BLOCKS)) {
    for (const variant of spec.variants) {
      const b = { id: 'x', type, variant };
      if (type === 'cta') b.action = 'investments';
      assert.deepEqual(S.validate(withBlocks(doc, doc.blocks.concat([b])), CTX), { ok: true }, `${type} ${variant}`);
    }
  }
});

test('5 text over its limit is refused with its path', () => {
  const doc = home();
  const n = doc.blocks.length;
  no(S.validate(withBlocks(doc, doc.blocks.concat([textBlock('t1', { text: 'a'.repeat(1201) })])), CTX), `blocks.${n}.text`, 'length');
  assert.deepEqual(S.validate(withBlocks(doc, doc.blocks.concat([textBlock('t1', { text: 'a'.repeat(1200) })])), CTX), { ok: true });
  no(S.validate(withBlocks(doc, doc.blocks.concat([textBlock('t1', { heading: 'h'.repeat(81) })])), CTX), `blocks.${n}.heading`, 'length');
  no(S.validate(withBlocks(doc, doc.blocks.concat([{ id: 'h1', type: 'hero', variant: 'banner', text: 'x'.repeat(201) }])), CTX), `blocks.${n}.text`, 'length');
  no(S.validate(withBlocks(doc, doc.blocks.concat([textBlock('t1', { text: 42 })])), CTX), `blocks.${n}.text`, 'length');
  no(S.validate(withBlocks(doc, doc.blocks.concat([Object.assign(gallery('g1', 2), { captions: ['ok', 'c'.repeat(121)] })])), CTX), `blocks.${n}.captions.1`, 'length');
});

test('6 markup and script in any string are refused', () => {
  const doc = home();
  const n = doc.blocks.length;
  for (const bad of ['<b>x</b>', '<script>', 'javascript:alert(1)', 'a </p> b', 'JavaScript:void(0)']) {
    no(S.validate(withBlocks(doc, doc.blocks.concat([textBlock('t1', { text: bad })])), CTX), `blocks.${n}.text`, 'markup', bad);
    no(S.validate(withBlocks(doc, doc.blocks.concat([textBlock('t1', { heading: bad })])), CTX), `blocks.${n}.heading`, 'markup', bad);
    no(S.validate(withBlocks(doc, doc.blocks.concat([{ id: 'q1', type: 'quote', variant: 'rule', quote: 'fine', who: bad }])), CTX), `blocks.${n}.who`, 'markup', bad);
    no(S.validate(withBlocks(doc, doc.blocks.concat([Object.assign(gallery('g1', 2), { captions: ['', bad] })])), CTX), `blocks.${n}.captions.1`, 'markup', bad);
  }
  assert.deepEqual(S.validate(withBlocks(doc, doc.blocks.concat([textBlock('t1', { text: 'Returns < 5% and 3 > 2.\nA new line.' })])), CTX), { ok: true });
  assert.equal(S.validate(withBlocks(doc, doc.blocks.concat([textBlock('t1', { extra: 'x' })])), CTX).code, 'field', 'no field outside the schema');
  assert.equal(S.validate(withBlocks(doc, doc.blocks.concat([textBlock('<b>')])), CTX).code, 'id');
});

test('7 picture ids come from the library, and only the home default carries the reserved hero', () => {
  const doc = home();
  const n = doc.blocks.length;
  const hero = (pictures) => ({ id: 'h1', type: 'hero', variant: 'picture-only', pictures });
  no(S.validate(withBlocks(doc, doc.blocks.concat([hero(['pic-ffffffffffffffff'])])), CTX), `blocks.${n}.pictures.0`, 'picture');
  assert.deepEqual(S.validate(withBlocks(doc, doc.blocks.concat([hero(['hero'])])), CTX), { ok: true });
  assert.deepEqual(S.validate(withBlocks(doc, doc.blocks.concat([hero([PICS[0]])])), CTX), { ok: true });
  no(S.validate(withBlocks(doc, doc.blocks.concat([textBlock('t1', { background: { kind: 'picture', picture: 'pic-ffffffffffffffff' } })])), CTX), `blocks.${n}.background.picture`, 'picture');
  const heroes = (d) => d.blocks.filter((b) => b.type === 'hero');
  let withHero = 0;
  for (const t of TEMPLATES) {
    const on = S.defaultsFor(t, 'home', { hero: true });
    assert.deepEqual(S.validate(on, CTX), { ok: true }, t);
    for (const h of heroes(on)) assert.deepEqual(h.pictures, ['hero'], `${t} home with a hero`);
    withHero += heroes(on).length ? 1 : 0;
    for (const h of heroes(S.defaultsFor(t, 'home'))) assert.deepEqual(h.pictures, [], `${t} home without a hero`);
    for (const k of KEYS.filter((x) => x !== 'home')) for (const h of heroes(S.defaultsFor(t, k, { hero: true }))) assert.deepEqual(h.pictures, [], `${t} ${k}`);
  }
  assert.equal(withHero, 3, 'Prospectus, Private bank and Portfolio first have a cover; Statement has none');
  assert.equal(heroes(S.defaultsFor('statement', 'home', { hero: true })).length, 0);
});

test('8 the limits: 30 blocks, 24 pictures a page, 12 a gallery, 8 custom pages', () => {
  const doc = home();
  const fill = (k) => Array.from({ length: k }, (_, i) => textBlock(`t${i}`));
  const fixed = doc.blocks.filter((b) => b.type === 'fixed');
  assert.deepEqual(S.validate(withBlocks(doc, fixed.concat(fill(30 - fixed.length))), CTX), { ok: true });
  no(S.validate(withBlocks(doc, fixed.concat(fill(31 - fixed.length))), CTX), 'blocks', 'limit-blocks');
  assert.deepEqual(S.validate(withBlocks(doc, fixed.concat([gallery('g1', 12), gallery('g2', 12, 12)])), CTX), { ok: true });
  no(S.validate(withBlocks(doc, fixed.concat([gallery('g1', 12), gallery('g2', 12, 12), { id: 'p1', type: 'picture', variant: 'page', pictures: [PICS[30]] }])), CTX), 'blocks', 'limit-pictures');
  no(S.validate(withBlocks(doc, fixed.concat([gallery('g1', 13)])), CTX), `blocks.${fixed.length}.pictures`, 'limit-gallery');
  const pages = (k) => Array.from({ length: k }, (_, i) => ({ slug: `page-${'abcdefghij'[i]}`, name: `Page ${i}` }));
  assert.deepEqual(S.validateCustom(pages(8)), { ok: true });
  no(S.validateCustom(pages(9)), 'custom', 'limit-custom');
  assert.deepEqual(S.LIMITS, Object.assign({}, S.LIMITS, { blocks: 30, pictures: 24, gallery: 12, custom: 8, team: 24, offering: 12 }));
});

test('9 a call to action takes only an action from the fixed list', () => {
  const doc = home();
  const n = doc.blocks.length;
  const cta = (action) => withBlocks(doc, doc.blocks.concat([{ id: 'c1', type: 'cta', variant: 'button-text', line: 'Read the latest.', action }]));
  no(S.validate(cta('delete-account'), CTX), `blocks.${n}.action`, 'cta');
  no(S.validate(cta('https://example.com'), CTX), `blocks.${n}.action`, 'cta');
  no(S.validate(cta(undefined), CTX), `blocks.${n}.action`, 'cta');
  assert.deepEqual(S.validate(cta('subscribe:off-open'), CTX), { ok: true });
  no(S.validate(cta('subscribe:off-closed'), CTX), `blocks.${n}.action`, 'cta');
  for (const a of S.CTA_ACTIONS.filter((x) => x.key !== 'subscribe')) assert.deepEqual(S.validate(cta(a.key), CTX), { ok: true }, a.key);
  assert.deepEqual(S.CTA_ACTIONS.map((a) => a.label), ['View investments', 'View documents', 'View distributions', 'Open Messages', 'Open the data room', 'Review and subscribe']);
});

test('10 the invitation page takes only a Hero, above the steps', () => {
  const doc = S.defaultsFor('prospectus', 'invitation');
  const banner = { id: 'h1', type: 'hero', variant: 'banner', pictures: [PICS[0]] };
  assert.deepEqual(S.validate(withBlocks(doc, [banner].concat(doc.blocks)), CTX), { ok: true });
  no(S.validate(withBlocks(doc, doc.blocks.concat([textBlock('t1')])), CTX), 'blocks.1', 'invitation-order');
  no(S.validate(withBlocks(doc, doc.blocks.concat([banner])), CTX), 'blocks.1', 'invitation-order');
  no(S.validate(withBlocks(doc, [textBlock('t1')].concat(doc.blocks)), CTX), 'blocks.0', 'invitation-order');
});

test('11 slugs are letters and hyphens; two pages with one slug are refused', () => {
  assert.equal(S.slug('About us'), 'about-us');
  assert.equal(S.slug('Track record 2024!'), 'track-record');
  assert.equal(S.slug('  Our   Team -- 2 '), 'our-team');
  assert.match(S.slug('Ünïcode & more'), /^[a-z]+(-[a-z]+)*$|^$/);
  no(S.validateCustom([{ slug: 'about-us', name: 'About us' }, { slug: 'about-us', name: 'About Us' }]), 'custom.1.slug', 'slug-repeat');
  no(S.validateCustom([{ slug: 'about_us', name: 'About us' }]), 'custom.0.slug', 'slug');
  no(S.validateCustom([{ slug: 'about', name: '<b>About</b>' }]), 'custom.0.name', 'markup');
  no(S.validateCustom([{ slug: 'about', name: 'n'.repeat(41) }]), 'custom.0.name', 'length');
});

test('13 the fixed areas take exactly their listed layout variants', () => {
  assert.deepEqual(S.FIXED_VARIANTS.home, {
    'account-notices': ['beside', 'stacked'],
    investments: ['rows', 'plates', 'cards'],
    portfolio: ['with-ladder', 'without-ladder'],
    'latest-updates': ['beside', 'stacked'],
    'recent-documents': ['beside', 'stacked'],
    'latest-offerings': [],
    'company-overview': []
  });
  assert.deepEqual(S.FIXED_VARIANTS.investment, { heading: ['gallery-above', 'gallery-below'], 'your-investment': [], 'capital-account': [], 'key-terms': [], 'latest-update': [], distributions: [], documents: [], subscribe: [] });
  assert.deepEqual(S.FIXED_VARIANTS.documents, { content: ['table', 'by-year'] });
  assert.deepEqual(S.FIXED_VARIANTS.distributions, { content: ['chart-above', 'chart-beside'] });
  assert.deepEqual(S.FIXED_VARIANTS.signin, { form: ['left-paper', 'left-plate', 'right-paper', 'right-plate', 'above-paper', 'above-plate'] });
  for (const k of ['investments', 'updates', 'messages', 'account']) assert.deepEqual(S.FIXED_VARIANTS[k], { content: [] }, k);
  assert.deepEqual(S.FIXED_VARIANTS.invitation, { steps: [] });
  // each listed variant on its fixed area validates
  for (const [page, areas] of Object.entries(S.FIXED_VARIANTS)) {
    const doc = S.defaultsFor('prospectus', page);
    for (const [area, list] of Object.entries(areas)) {
      for (const v of list) {
        const d = withBlocks(doc, doc.blocks.map((b) => (b.area === area ? Object.assign(clone(b), { variant: v }) : b)));
        assert.deepEqual(S.validate(d, CTX), { ok: true }, `${page} ${area} ${v}`);
      }
    }
  }
  // account-notices 'beside' directly after a Hero, and directly after a non-Hero block (it then draws stacked)
  const pb = S.defaultsFor('private-bank', 'home');
  const ai = pb.blocks.findIndex((b) => b.area === 'account-notices');
  assert.equal(pb.blocks[ai].variant, 'beside');
  assert.equal(pb.blocks[ai - 1].type, 'hero');
  const moved = clone(pb);
  moved.blocks.splice(ai, 0, textBlock('t1'));
  assert.deepEqual(S.validate(moved, CTX), { ok: true });
  // a variant outside the list is refused with the block's path
  const bad = (page, area, v) => {
    const doc = S.defaultsFor('prospectus', page);
    const i = doc.blocks.findIndex((b) => b.area === area);
    no(S.validate(withBlocks(doc, doc.blocks.map((b, j) => (j === i ? Object.assign(clone(b), { variant: v }) : b))), CTX), `blocks.${i}.variant`, 'variant', `${page} ${area} ${v}`);
  };
  bad('home', 'portfolio', 'cards');
  bad('home', 'investments', 'grid');
  bad('home', 'account-notices', 'band');
  bad('signin', 'form', 'diagonal');
  bad('home', 'latest-offerings', 'beside');
  // every variant a default document writes on a fixed area is listed
  for (const t of TEMPLATES) {
    for (const k of KEYS) {
      for (const b of S.defaultsFor(t, k).blocks) {
        if (b.type !== 'fixed' || b.variant === undefined) continue;
        const base = k.split(':')[0];
        assert.ok(S.FIXED_VARIANTS[base][b.area].includes(b.variant), `${t} ${k} ${b.area} ${b.variant}`);
      }
    }
  }
});

/* --- the server (test 12) --- */

const ORIGIN = 'http://127.0.0.1';
const ABC = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
const letters = (n) => Array.from(randomBytes(n), (b) => ABC[b % 52]).join('');
const sha = (x) => createHash('sha256').update(x).digest('hex');
const env = () => ({ NODE_ENV: 'test', DATA_KEY: randomBytes(32).toString('base64'), PUBLIC_URL: ORIGIN, AUTH_SIGNIN_PER_15MIN: '1000' });
async function call(base, method, path, { body, cookie } = {}) {
  const h = { Origin: ORIGIN };
  if (body !== undefined) h['Content-Type'] = 'application/json';
  if (cookie) h.Cookie = cookie;
  const res = await fetch(base + path, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    /* not JSON */
  }
  const set = res.headers.getSetCookie();
  return { status: res.status, body: json, text, cookie: set.length ? set[0].split(';')[0] : '' };
}

test('12 the server refuses a workspace save whose page documents are not valid', async () => {
  await withServer({ env: env() }, async (base, server) => {
    const r = await call(base, 'POST', '/v1/auth/signup', { body: { firm: 'Harbor Ridge Capital', name: 'Pat Owner', email: 'pat@harborridge.example', password: letters(16) } });
    assert.equal(r.status, 201, r.text);
    server.store.put('sessions', { id: sha(r.cookie.split('=')[1]), stage: 'full', mfaAt: new Date().toISOString() });
    const cookie = r.cookie;
    const save = async (tenant) => {
      const cur = await call(base, 'GET', '/v1/workspace', { cookie });
      const version = cur.status === 200 ? cur.body.version : 0;
      const ws = Object.assign({}, cur.status === 200 ? cur.body.ws : {}, { tenant, offerings: [{ id: 'off-open', name: 'Open fund', status: 'Raising' }] });
      return call(base, 'PUT', '/v1/workspace', { cookie, body: { version, ws } });
    };
    const good = S.defaultsFor('private-bank', 'home');
    const bad = withBlocks(good, good.blocks.concat([textBlock('t1', { text: '<script>alert(1)</script>' })]));
    const path = `tenant.draft.pages.home.blocks.${good.blocks.length}.text`;
    const refused = await save({ name: 'Harbor Ridge Capital', draft: { pages: { home: bad } } });
    assert.equal(refused.status, 400, refused.text);
    assert.equal(refused.body.error, `This page could not be saved: ${path} is not valid. Undo the last change and try again.`);
    assert.equal(refused.body.path, path);
    // published pages and the custom page list are checked as well
    const noPortfolio = withBlocks(good, good.blocks.filter((b) => b.area !== 'portfolio'));
    const r2 = await save({ name: 'Harbor Ridge Capital', pages: { template: 'private-bank', published: { home: noPortfolio } } });
    assert.deepEqual([r2.status, r2.body && r2.body.path], [400, 'tenant.pages.published.home.blocks']);
    const r3 = await save({ name: 'Harbor Ridge Capital', pages: { custom: [{ slug: 'a', name: 'A' }, { slug: 'a', name: 'B' }] } });
    assert.deepEqual([r3.status, r3.body && r3.body.path], [400, 'tenant.pages.custom.1.slug']);
    // a valid document is stored
    const cta = withBlocks(good, good.blocks.concat([{ id: 'c1', type: 'cta', variant: 'button', action: 'subscribe:off-open' }]));
    const ok = await save({ name: 'Harbor Ridge Capital', pages: { template: 'private-bank', published: { home: good } }, draft: { pages: { home: cta } } });
    assert.equal(ok.status, 200, ok.text);
    const after = await call(base, 'GET', '/v1/workspace', { cookie });
    assert.deepEqual(after.body.ws.tenant.draft.pages.home, cta);
  });
});
