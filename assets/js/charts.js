/*
 * Column chart for distributions received (18-UI-SPEC §7.11): slim columns (16px; the latest 20px in the sponsor's
 * --brand-fill, the earlier ones in the second colour), each column's value set above it (on phones, 900px and under,
 * the latest only), the column labels under a 1px ink baseline, no gridlines and no axis box. A tooltip on hover or
 * keyboard focus (arrow keys move between columns), as before.
 */
(function (NS) {
  'use strict';

  function niceTicks(max, count) {
    const raw = max / (count || 4) || 1;
    const pow = Math.pow(10, Math.floor(Math.log10(raw)));
    const step = [1, 2, 2.5, 5, 10].map((x) => x * pow).find((x) => x >= raw);
    const top = Math.ceil(max / step) * step || step;
    const ticks = [];
    for (let v = 0; v <= top + step / 1000; v += step) ticks.push(Math.round(v));
    return { top, ticks };
  }
  const trim = (n) => String(Number(n.toFixed(2)));
  function compact(v) {
    if (v >= 1e6) return '$' + trim(v / 1e6) + 'M';
    if (v >= 1e3) return '$' + trim(v / 1e3) + 'K';
    return '$' + Math.round(v);
  }
  const full = (v) => '$' + Math.round(v).toLocaleString('en-US');

  function el(tag, attrs, parent) {
    const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  function text(parent, x, y, str, cls, anchor, baseline) {
    const t = el('text', { x, y, class: cls, 'text-anchor': anchor || 'start', 'dominant-baseline': baseline || 'auto' }, parent);
    t.textContent = str;
    return t;
  }

  function columns(host, cfg) {
    host.textContent = '';
    const W = Math.max(280, host.clientWidth || 640);
    const H = cfg.height || 220;
    const m = { t: 28, r: 8, b: 28, l: 8 };
    const iw = W - m.l - m.r;
    const ih = H - m.t - m.b;
    const n = cfg.values.length;
    const { top } = niceTicks(Math.max.apply(null, cfg.values) * 1.1, 4);
    const band = iw / n;
    const y = (v) => m.t + ih - (v / top) * ih;
    const base = y(0);
    // phones and tablets (the investor menu's breakpoint): only the latest value is set above its column
    const narrow = !!(window.matchMedia && window.matchMedia('(max-width: 900px)').matches);
    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img', tabindex: '0', 'aria-label': cfg.ariaLabel || '' });
    host.appendChild(svg);
    const every = Math.ceil(n / Math.max(2, Math.floor(iw / 64)));
    const bars = cfg.values.map((v, i) => {
      const last = i === n - 1;
      const cx = m.l + band * i + band / 2;
      const bw = Math.min(last ? 20 : 16, Math.max(2, band - 4));
      const yt = Math.min(y(v), base);
      const bar = el('rect', { x: cx - bw / 2, y: yt, width: bw, height: base - yt, class: last ? 'c-bar c-last' : 'c-bar', style: `fill:${last ? `var(--brand-fill, ${cfg.color})` : 'var(--accent)'}` }, svg);
      if (last || !narrow) text(svg, cx, yt - 8, compact(v), last ? 'c-val c-val-last' : 'c-val', 'middle');
      if ((n - 1 - i) % every === 0) text(svg, cx, H - 8, cfg.labels[i], 'c-lab', 'middle');
      return { bar, cx, yt };
    });
    el('line', { x1: m.l, x2: W - m.r, y1: base, y2: base, class: 'c-base' }, svg);

    const tip = document.createElement('div');
    tip.className = 'c-tip';
    tip.hidden = true;
    host.appendChild(tip);
    let idx = -1;
    function show(i) {
      if (idx >= 0) bars[idx].bar.classList.remove('is-hover');
      idx = i;
      bars[i].bar.classList.add('is-hover');
      tip.textContent = '';
      const v = document.createElement('strong');
      v.textContent = full(cfg.values[i]);
      const l = document.createElement('span');
      l.textContent = cfg.labels[i];
      tip.append(v, l);
      tip.hidden = false;
      const w = tip.offsetWidth;
      let left = bars[i].cx + 14;
      if (left + w > host.clientWidth) left = bars[i].cx - w - 14;
      tip.style.left = Math.max(0, left) + 'px';
      tip.style.top = Math.max(0, Math.min(bars[i].yt, H - 60)) + 'px';
    }
    function hide() {
      if (idx >= 0) bars[idx].bar.classList.remove('is-hover');
      idx = -1;
      tip.hidden = true;
    }
    cfg.values.forEach((v, i) => {
      const hr = el('rect', { x: m.l + band * i, y: m.t, width: band, height: ih, fill: 'transparent' }, svg);
      hr.addEventListener('pointerenter', () => show(i));
      hr.addEventListener('pointerleave', hide);
    });
    svg.addEventListener('focus', () => show(n - 1));
    svg.addEventListener('blur', hide);
    svg.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        show(Math.max(0, Math.min(n - 1, (idx < 0 ? n - 1 : idx) + (e.key === 'ArrowLeft' ? -1 : 1))));
      } else if (e.key === 'Escape') hide();
    });
  }

  /** Redraw when the container width changes. */
  function watch(host, draw) {
    if (!window.ResizeObserver) return;
    let w = host.clientWidth;
    const ro = new ResizeObserver(() => {
      if (!host.isConnected) return ro.disconnect();
      if (Math.abs(host.clientWidth - w) > 2) {
        w = host.clientWidth;
        draw();
      }
    });
    ro.observe(host);
  }

  NS.charts = { columns, watch, compact, full };
})(window.CVPortal);
