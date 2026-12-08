// gate: none
// Plan 19-10: the golden files of today's emails. Run once, on the start tree (before emails.js changes), from the repo
// root: `node .planning/phases/19-brand-and-investor-overhaul/checks/emails19-golden.mjs`. It renders every message kind
// and every variant of emails.js KINDS (the list server/test/emails-kinds.test.mjs walks) with that kind's sample data
// (the test firm Harbor Ridge Capital), plus the quarterly notice with a PNG logo and with a WebP logo, into
// server/test/fixtures/emails19/<kind>.<variant>.html (logo-png.notice.quarterly.html, logo-webp.notice.quarterly.html),
// and writes logos.json (the two logos) and SOURCE.txt (the start commit and this command line). The server suite
// compares against these files; no git history is read at test time.
import { createRequire } from 'node:module';
import { writeFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

const ROOT = execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();
const E = createRequire(import.meta.url)(join(ROOT, 'assets/js/emails.js'));
const OUT = join(ROOT, 'server/test/fixtures/emails19');
mkdirSync(OUT, { recursive: true });

// A 1x1 PNG and a 1x1 WebP, written out here (no file from outside the repository).
const LOGOS = {
  png: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGNgYGD4DwABBAEAwS2OUAAAAABJRU5ErkJggg==',
  webp: 'data:image/webp;base64,UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA'
};
writeFileSync(join(OUT, 'logos.json'), `${JSON.stringify(LOGOS, null, 2)}\n`);

let n = 0;
for (const [kind, k] of Object.entries(E.KINDS)) {
  for (const variant of k.variants) {
    writeFileSync(join(OUT, `${kind}.${variant}.html`), E.render(kind, k.sample(variant)).html);
    n++;
  }
}
for (const [name, logo] of Object.entries(LOGOS)) {
  const data = E.KINDS.notice.sample('quarterly');
  data.firm = Object.assign({}, data.firm, { logo });
  writeFileSync(join(OUT, `logo-${name}.notice.quarterly.html`), E.render('notice', data).html);
  n++;
}
const commit = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim();
writeFileSync(
  join(OUT, 'SOURCE.txt'),
  `Rendered by assets/js/emails.js at commit ${commit} (the start of plan 19-10, before its changes).\n` +
    `Command (from the repository root): node .planning/phases/19-brand-and-investor-overhaul/checks/emails19-golden.mjs\n` +
    `Files: ${n} HTML files (every kind and variant of KINDS with its sample data; the quarterly notice with a PNG and a WebP logo) and logos.json.\n`
);
console.log(`EMAILS19 GOLDEN: wrote ${n} files`);
