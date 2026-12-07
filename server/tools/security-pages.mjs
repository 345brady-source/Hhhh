// Writes the public security pages from assets/js/security-facts.js (plan 15-10, SE-12, D-01, W-20, C-13).
//   node server/tools/security-pages.mjs              writes security.html and disclosure.html at the checkout's root
//   node server/tools/security-pages.mjs --verify     exits 1 when either page differs from what it would write
//   node server/tools/security-pages.mjs --txt --contact <mailto:|https:> --expires <ISO date> --url <https base>
//                   writes .well-known/security.txt with the server's own builder (15-13's buildSecurityTxt, the same
//                   text its /.well-known/security.txt route serves); refuses (exit 1, nothing written) unless all three
//                   are given and valid. Run it only once the owner has given the security contact (plan 15-11).
//   --facts <file>  build from another copy of the facts (the check's proof that --verify fails on a change)
//   --root <dir>    read and write the pages under <dir> instead of the checkout's root
// The pages are static (no script), in the platform's own brand (they are read by sponsors and their counsel before
// they sign up), and link the design tokens' stylesheets. Every claim shown is a CLAIMS row; LATER rows are not shown.
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSecurityTxt } from '../lib/pages.mjs';

const CHECKOUT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const require = createRequire(import.meta.url);
/** The platform's name, shown on these sponsor-facing pages only (never on an investor's page). */
const PRODUCT = 'Carrow & Vale';

const h = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** An evidence entry in words: a server test or a check part, by its file and name. */
function evidenceText(ev) {
  const t = String(ev).match(/^server\/test\/([\w.-]+)\.test\.mjs::(.+)$/);
  if (t) return `server test ${t[1]}, “${t[2]}”`;
  const c = String(ev).match(/^\.planning\/phases\/([\w.-]+)\/checks\/([\w.-]+)\.js:([\w-]+)$/);
  if (c) return `check ${c[2]}, part “${c[3]}”`;
  return String(ev);
}

const STYLE = `
  .sp { max-width: 760px; margin: 0 auto; padding: var(--space-xl) var(--space-md) var(--space-2xl); }
  .sp h1 { font-size: var(--text-3xl); margin-bottom: var(--space-sm); }
  .sp h2 { font-size: var(--text-xl); margin: var(--space-xl) 0 var(--space-sm); }
  .sp p, .sp li { color: var(--fg-2); }
  .sp-lead { font-size: var(--text-lg); }
  .sp-claims { list-style: none; padding: 0; margin: 0; display: grid; gap: var(--space-md); }
  .sp-claims li { background: var(--surface); border: 1px solid var(--line); border-radius: 8px; padding: var(--space-md); }
  .sp-claim { margin: 0; color: var(--fg); }
  .sp-ev { margin: var(--space-xs) 0 0; font-size: var(--text-sm); color: var(--fg-3); }
  .sp-table { width: 100%; border-collapse: collapse; font-size: var(--text-sm); background: var(--surface); }
  .sp-table th, .sp-table td { text-align: left; vertical-align: top; padding: var(--space-xs) var(--space-sm); border-bottom: 1px solid var(--line); }
  .sp-table th { color: var(--fg-3); font-weight: 600; }
  .sp-status { display: inline-block; margin-left: var(--space-xs); padding: 0 var(--space-xs); border: 1px solid var(--line-strong); border-radius: 4px; font-size: var(--text-xs); color: var(--fg-2); }
  .sp-nav { display: flex; flex-wrap: wrap; gap: var(--space-md); margin: var(--space-xl) 0 0; padding: var(--space-md) 0 0; border-top: 1px solid var(--line); }
  @media (max-width: 640px) {
    .sp h1 { font-size: var(--text-2xl); }
    .sp-table thead { display: none; }
    .sp-table tr { display: block; border-bottom: 1px solid var(--line); padding: var(--space-xs) 0; }
    .sp-table td { display: block; border: 0; padding: var(--space-3xs) var(--space-sm); }
    .sp-table td::before { content: attr(data-label) ": "; color: var(--fg-3); font-weight: 600; }
  }`;

/** The page frame: the platform's header, the content, the links to the other page and to the sign-up page. */
function frame({ title, description, body, nav }) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${h(title)}</title>
  <meta name="description" content="${h(description)}">
  <link rel="stylesheet" href="assets/fonts/brygada-1918.css">
  <link rel="stylesheet" href="assets/fonts/ysabeau-office.css">
  <link rel="stylesheet" href="assets/fonts/ysabeau-sc.css">
  <link rel="stylesheet" href="assets/css/tokens.css">
  <link rel="stylesheet" href="assets/css/base.css">
  <link rel="stylesheet" href="assets/css/diy.css">
  <style>${STYLE}
  </style>
</head>
<body>
  <header class="sd-head"><div class="sd-head-in"><a class="sd-brand" href="portal.html"><span class="sd-word">${h(PRODUCT)}</span></a></div></header>
  <main class="sp" id="main">
${body}
    <nav class="sp-nav" aria-label="More">${nav.map(([href, label]) => `<a href="${h(href)}">${h(label)}</a>`).join('')}</nav>
  </main>
</body>
</html>
`;
}

/** security.html from the facts. */
export function securityPage(F) {
  const claims = F.CLAIMS.map(
    (c) => `      <li><p class="sp-claim">${h(c.text)}</p><p class="sp-ev">Proved by: ${c.evidence.map((e) => h(evidenceText(e))).join('; ')}.</p></li>`
  ).join('\n');
  const rows = F.RETENTION.map(
    (r) => `        <tr><td data-label="Record">${h(r.record)}</td><td data-label="Kept">${h(r.kept)}</td><td data-label="Then">${h(r.then)}</td><td data-label="Setting">${r.setting ? `Standard setting (${h(r.setting)})` : 'Fixed'}</td></tr>`
  ).join('\n');
  const body = `    <h1>Security</h1>
    <p class="sp-lead">How ${h(PRODUCT)} protects your firm’s portal and your investors’ information. Each statement below names the automated test that proves it.</p>
    <h2>What we do</h2>
    <ul class="sp-claims">
${claims}
    </ul>
    <h2>How long records are kept</h2>
    <table class="sp-table">
      <thead><tr><th scope="col">Record</th><th scope="col">Kept</th><th scope="col">Then</th><th scope="col">Setting</th></tr></thead>
      <tbody>
${rows}
      </tbody>
    </table>
    <h2>Report a security problem</h2>
    <p>Security contact: ${h(F.CONTACT.email)}. The <a href="disclosure.html">disclosure page</a> says what to include and what we promise.</p>`;
  return frame({
    title: `${PRODUCT} · Security`,
    description: `How ${PRODUCT} protects your portal and your investors’ information.`,
    body,
    nav: [
      ['disclosure.html', 'Report a security problem'],
      ['portal.html', 'Create your portal']
    ]
  });
}

/** disclosure.html from the facts (15-RESEARCH 6.3). */
export function disclosurePage(F) {
  const parts = F.DISCLOSURE.map((d) => {
    const status = d.status ? ` <span class="sp-status">${h(d.status)}</span>` : '';
    const text = d.text ? `\n    <p>${h(d.text)}${status}</p>` : '';
    const contact = d.id === 'how' ? `\n    <p>Security contact: ${h(F.CONTACT.email)}</p>` : '';
    const items = d.items ? `\n    <ul>${d.items.map((x) => `<li>${h(x)}</li>`).join('')}</ul>` : '';
    return `    <h2>${h(d.title)}</h2>${d.id === 'how' ? contact + text : text}${items}`;
  }).join('\n');
  const body = `    <h1>Report a security problem</h1>
    <p class="sp-lead">If you find a security problem in ${h(PRODUCT)}, please tell us. This page says how, and what we promise in return.</p>
${parts}`;
  return frame({
    title: `${PRODUCT} · Report a security problem`,
    description: `How to report a security problem in ${PRODUCT}, and what we promise in return.`,
    body,
    nav: [
      ['security.html', 'Security'],
      ['portal.html', 'Create your portal']
    ]
  });
}

/** Every page this tool writes: file name -> text. */
export function buildPages(F) {
  return { 'security.html': securityPage(F), 'disclosure.html': disclosurePage(F) };
}

function main(argv) {
  const opt = (name) => (argv.indexOf(name) >= 0 ? String(argv[argv.indexOf(name) + 1] || '') : '');
  const root = resolve(opt('--root') || CHECKOUT);
  if (argv.includes('--txt')) {
    const body = buildSecurityTxt({ contact: opt('--contact'), expires: opt('--expires'), publicUrl: opt('--url') });
    if (!body) {
      console.log('REFUSED: give --contact (mailto: or https:), --expires (a future ISO date) and --url (the https address); nothing written');
      return 1;
    }
    mkdirSync(join(root, '.well-known'), { recursive: true });
    writeFileSync(join(root, '.well-known/security.txt'), body);
    console.log('wrote .well-known/security.txt');
    return 0;
  }
  const factsFile = resolve(opt('--facts') || join(CHECKOUT, 'assets/js/security-facts.js'));
  delete require.cache[factsFile];
  const F = require(factsFile);
  const pages = buildPages(F);
  if (argv.includes('--verify')) {
    const differ = Object.keys(pages).filter((f) => !existsSync(join(root, f)) || readFileSync(join(root, f), 'utf8') !== pages[f]);
    for (const f of differ) console.log(`STALE ${f}: run node server/tools/security-pages.mjs`);
    if (differ.length) return 1;
    console.log(`OK ${Object.keys(pages).join(', ')} match the facts`);
    return 0;
  }
  for (const [f, text] of Object.entries(pages)) {
    writeFileSync(join(root, f), text);
    console.log(`wrote ${f}`);
  }
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exit(main(process.argv.slice(2)));
