const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const M = '/home/user/Hhhh/.planning/phases/19-brand-and-investor-overhaul/mockups', OUT = path.join(M, 'shots');
const only = process.argv[2] ? new RegExp(process.argv[2]) : null;
(async () => {
  const b = await chromium.launch(); const log = [];
  const files = ['direction-a', 'direction-b'].flatMap((d) => fs.readdirSync(path.join(M, d)).filter((f) => f.endsWith('.html')).map((f) => d + '/' + f)).filter((f) => !only || only.test(f));
  for (const f of files) for (const [sz, vp, shoot] of [['desktop', { width: 1280, height: 800 }, 1], ['phone', { width: 390, height: 844 }, 1], ['w375', { width: 375, height: 667 }, 0], ['w1440', { width: 1440, height: 900 }, 0]]) {
    const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 2, isMobile: sz === 'phone' || sz === 'w375', hasTouch: sz === 'phone' || sz === 'w375' });
    const p = await ctx.newPage(); const reqs = [];
    p.on('request', (r) => { if (!r.url().startsWith('file:')) reqs.push(r.url()); });
    await p.goto('file://' + path.join(M, f) + (/editor/.test(f) && sz !== 'desktop' && sz !== 'w1440' ? '#sel' : '')); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(200);
    const name = f.replace('direction-', '').replace('/', '-').replace('.html', '') + '-' + sz;
    if (shoot) { await p.screenshot({ path: path.join(OUT, name + '.png') }); await p.screenshot({ path: path.join(OUT, name + '-full.png'), fullPage: true }); }
    const m = await p.evaluate(() => {
      const W = document.documentElement.clientWidth; let over = 0; const bad = [];
      for (const e of document.querySelectorAll('body *')) { const r = e.getBoundingClientRect(); if (r.width && r.right > W + 1) { let q = e.parentElement, inScroll = false; while (q) { const s = getComputedStyle(q); if (/(auto|scroll)/.test(s.overflowX) || s.position === 'fixed') { inScroll = true; break; } q = q.parentElement; } if (!inScroll) { over++; if (bad.length < 3) bad.push(e.tagName + '.' + e.className); } } }
      const smallE = [...document.querySelectorAll('a,button,input,select,textarea')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.height < 24 || r.width < 24); }); const small = smallE.length + (smallE.length ? ' [' + smallE.slice(0, 3).map((e) => e.tagName + '.' + e.className + ' ' + (e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 20) + ' ' + Math.round(e.getBoundingClientRect().width) + 'x' + Math.round(e.getBoundingClientRect().height)).join('; ') + ']' : '');
      const clipped = [...document.querySelectorAll('body *')].filter((e) => { const cs = getComputedStyle(e); if (cs.display === 'none' || !e.getClientRects().length) return false; let q = e, scroll = false; while (q) { if (/(auto|scroll)/.test(getComputedStyle(q).overflowX)) { scroll = q !== e; break; } q = q.parentElement; } if (scroll || /(auto|scroll)/.test(cs.overflowX) || e.clientWidth <= 1) return false; return cs.whiteSpace === 'nowrap' && e.scrollWidth > e.clientWidth + 1 && e.clientWidth > 0; }).slice(0, 4).map((e) => e.tagName + '.' + e.className + ' ' + (e.textContent || '').trim().slice(0, 24));
      const fonts = [...document.fonts].filter((x) => x.status === 'loaded').map((x) => x.family).join('|');
      return { scrollW: document.documentElement.scrollWidth, W, over, bad, small, fonts, clipped };
    });
    log.push(`${name}: page ${m.scrollW}/${m.W} wide, outside-edge ${m.over} ${m.bad.join(' ')}, targets<24px ${m.small}, text wider than its box ${m.clipped.length}${m.clipped.length ? ' [' + m.clipped.join('; ') + ']' : ''}, outside requests ${reqs.length}, fonts ${m.fonts}`);
    await ctx.close();
  }
  await b.close(); fs.writeFileSync(path.join(OUT, only ? 'measured-partial.txt' : 'measured.txt'), log.join('\n') + '\n'); console.log(log.join('\n'));
})();
