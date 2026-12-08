// set-e printer: the same Chromium print as set-c's print.js (file:// only, no network, JavaScript off), kept open
// for the whole run. Reads one job per line on stdin: {src, out, landscape, background, headerFooter, url, date};
// writes "ok <out>" or "err <out> <message>" per job.
const { chromium } = require('playwright');
const readline = require('readline');
const esc = s => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;');
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const rl = readline.createInterface({ input: process.stdin });
  for await (const line of rl) {
    if (!line.trim()) continue;
    const j = JSON.parse(line);
    const page = await ctx.newPage();
    try {
      await page.route('**/*', r => {
        const u = r.request().url();
        if (u.startsWith('file:') || u.startsWith('data:')) return r.continue();
        return r.abort();
      });
      await page.goto('file://' + j.src, { waitUntil: 'load', timeout: 90000 });
      const opts = { path: j.out, format: 'Letter', landscape: !!j.landscape, printBackground: !!j.background,
        margin: { top: '0.4in', bottom: '0.4in', left: '0.4in', right: '0.4in' }, timeout: 120000 };
      if (j.headerFooter) {
        const title = await page.title();
        const st = 'font-size:8px;font-family:Arial,sans-serif;width:100%;padding:0 0.4in;display:flex;justify-content:space-between;';
        opts.displayHeaderFooter = true;
        opts.headerTemplate = `<div style="${st}"><span>${esc(j.date)}</span><span>${esc(title || j.url.split('/').pop())}</span><span></span></div>`;
        opts.footerTemplate = `<div style="${st}"><span>${esc(j.url)}</span><span><span class="pageNumber"></span>/<span class="totalPages"></span></span></div>`;
        opts.margin = { top: '0.5in', bottom: '0.5in', left: '0.4in', right: '0.4in' };
      }
      await page.pdf(opts);
      console.log('ok ' + j.out);
    } catch (e) { console.log('err ' + j.out + ' ' + String(e.message).split('\n')[0]); }
    await page.close();
  }
  await browser.close();
})();
