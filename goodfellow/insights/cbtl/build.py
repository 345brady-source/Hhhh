# Goodfellow Insights: the case for an illiquidity budget in private wealth portfolios.
# Original Goodfellow text and chart designs. Figures are credited to their sources in each exhibit and in the endnotes.
# Builds paper.html; render.js prints it to PDF.
import html, re

INK = '#1B2638'; INK2 = '#334155'; MUTED = '#5B6576'; RULE = '#DDE3EA'; PAPER = '#F5F7F9'
EMERALD = '#0E766C'; EMERALD_SOFT = '#D8EEEB'; EMERALD_MID = '#6FB3AA'; SLATE = '#64748B'; SLATE_LT = '#B4BECB'
COOL = '#3B6CB0'; RED = '#B4473A'
FONT = "IBM Plex Sans, Host Grotesk, Arial, sans-serif"
TITLE = 'Paid to wait: making room for illiquid assets in private wealth portfolios'

def t(x, y, s, size=11, fill=INK2, anchor='start', weight=400, extra=''):
    return f'<text x="{x:.1f}" y="{y:.1f}" font-size="{size}" fill="{fill}" text-anchor="{anchor}" font-weight="{weight}" font-family="{FONT}" {extra}>{html.escape(s)}</text>'

def wrap(s, n):
    words = s.split(); lines = []; cur = ''
    for w in words:
        if cur and len(cur) + 1 + len(w) > n: lines.append(cur); cur = w
        else: cur = (cur + ' ' + w).strip()
    lines.append(cur)
    return lines

# ---------- Exhibit 1: ten-year net returns, private vs public, as a grouped dot plot ----------
# Values as printed in the source (whole percentages), 10 years to December 31, 2023, net of fees.
RET = [('Credit', [('Private credit', 6, True), ('US high-yield bonds', 4, False), ('US aggregate bonds', 1, False)]),
       ('Equity', [('Private equity', 16, True), ('US equities', 11, False), ('Global equities', 7, False)]),
       ('Real estate', [('Private real estate', 6, True), ('REITs', 7, False)])]
def ex1():
    W = 640; left = 196; right = 590; hi = 18
    sx = lambda v: left + v / hi * (right - left)
    rows = sum(len(g[1]) for g in RET); rowh = 22; gh = 22
    top = 40; H = top + rows * rowh + len(RET) * gh + 30
    s = [f'<svg viewBox="0 0 {W} {H}" width="100%" role="img" aria-label="Ten-year annualized net returns of private and public asset classes, grouped by credit, equity and real estate">']
    s.append(f'<circle cx="{left+6}" cy="13" r="6" fill="{EMERALD}"/>'); s.append(t(left + 18, 17, 'Private market index', 11, INK2))
    s.append(f'<circle cx="{left+176}" cy="13" r="5.5" fill="#FFFFFF" stroke="{SLATE}" stroke-width="2"/>'); s.append(t(left + 188, 17, 'Public market index', 11, INK2))
    bottom = H - 26
    for v in range(0, 19, 3):
        x = sx(v)
        s.append(f'<line x1="{x:.1f}" y1="{top-6}" x2="{x:.1f}" y2="{bottom}" stroke="{SLATE if v == 0 else RULE}" stroke-width="1"/>')
        s.append(t(x, bottom + 16, f'{v}%', 10.5, MUTED, 'middle'))
    y = top
    for gname, items in RET:
        s.append(t(10, y + 15, gname.upper(), 10.5, EMERALD, 'start', 600, 'letter-spacing="0.06em"'))
        s.append(f'<line x1="10" y1="{y+21}" x2="{right}" y2="{y+21}" stroke="{RULE}" stroke-dasharray="2 3"/>')
        y += gh
        for name, v, priv in items:
            cy = y + rowh / 2
            s.append(t(left - 14, cy + 4, name, 11.5, INK if priv else INK2, 'end', 600 if priv else 400))
            s.append(f'<line x1="{sx(0):.1f}" y1="{cy}" x2="{sx(v):.1f}" y2="{cy}" stroke="{EMERALD if priv else SLATE_LT}" stroke-width="2"/>')
            if priv: s.append(f'<circle cx="{sx(v):.1f}" cy="{cy}" r="6.5" fill="{EMERALD}"/>')
            else: s.append(f'<circle cx="{sx(v):.1f}" cy="{cy}" r="5.5" fill="#FFFFFF" stroke="{SLATE}" stroke-width="2"/>')
            s.append(t(sx(v) + 12, cy + 4, f'{v}%', 11.5, INK, 'start', 600 if priv else 400))
            y += rowh
    s.append('</svg>')
    return ''.join(s), H

# ---------- Exhibit 2: family office allocations, as horizontal bars with indented sub-rows ----------
ALLOC = [('h', 'Traditional assets: 55% (as published)'),
         ('r', 'Equities', 31, False), ('s', 'Developed markets', 25, False), ('s', 'Emerging markets', 6, False),
         ('r', 'Fixed income', 15, False), ('s', 'Developed markets', 12, False), ('s', 'Emerging markets', 3, False),
         ('r', 'Cash', 9, False),
         ('h', 'Alternative assets: 45% (as published)'),
         ('r', 'Private equity', 19, True), ('s', 'Direct investments', 9, True), ('s', 'Funds and funds of funds', 10, True),
         ('r', 'Real estate', 13, True), ('r', 'Hedge funds', 7, False), ('r', 'Private debt', 2, True),
         ('r', 'Gold and precious metals', 2, False), ('r', 'Art and antiques', 2, True),
         ('r', 'Commodities', 1, False), ('r', 'Infrastructure', 1, False)]
def ex2():
    W = 640; left = 200; per = 10.6; rowh = 17; hh = 24
    sx = lambda v: left + v * per
    n_r = sum(1 for a in ALLOC if a[0] != 'h'); n_h = sum(1 for a in ALLOC if a[0] == 'h')
    top = 30; H = top + n_r * rowh + n_h * hh + 8
    s = [f'<svg viewBox="0 0 {W} {H}" width="100%" role="img" aria-label="Average family office asset allocation in 2022 by asset class">']
    colx = 586
    s.append(t(colx, 14, 'In illiquid', 10, MUTED, 'middle', 600)); s.append(t(colx, 26, 'sleeve (36%)', 10, MUTED, 'middle', 600))
    y = top
    for a in ALLOC:
        if a[0] == 'h':
            s.append(t(10, y + 18, a[1], 11, INK, 'start', 600))
            s.append(f'<line x1="10" y1="{y+23}" x2="{W-10}" y2="{y+23}" stroke="{RULE}"/>')
            y += hh; continue
        kind, name, v, illiq = a
        sub = kind == 's'
        cy = y + rowh / 2
        s.append(t(left - 12, cy + 4, name, 10 if sub else 11.2, MUTED if sub else INK2, 'end', 400 if sub else 500))
        bh = 7 if sub else 12
        col = (EMERALD_MID if sub else EMERALD) if illiq else (SLATE_LT if sub else SLATE)
        s.append(f'<rect x="{left}" y="{cy-bh/2:.1f}" width="{v*per:.1f}" height="{bh}" fill="{col}"/>')
        s.append(t(sx(v) + 6, cy + 4, f'{v}%', 10 if sub else 11, MUTED if sub else INK, 'start', 400 if sub else 600))
        if illiq and not sub:
            s.append(t(colx, cy + 4, '✓ yes', 10.5, EMERALD, 'middle', 600))
        y += rowh
    s.append('</svg>')
    return ''.join(s), H

# ---------- Exhibit 3: five-year allocation plans, as diverging bars with side columns ----------
PLANS = [('Private equity, direct', 41, 39, 13, 7), ('Private equity, funds', 35, 42, 14, 10), ('Real estate', 33, 48, 11, 7),
         ('Private credit', 26, 46, 11, 18), ('Hedge funds', 21, 48, 17, 13), ('Infrastructure', 20, 54, 3, 23)]
def ex3():
    W = 640; left = 170; lo, hi = -25, 45; zr = 440
    sx = lambda v: left + (v - lo) / (hi - lo) * (zr - left)
    top = 44; rowh = 30; H = top + rowh * len(PLANS) + 26
    s = [f'<svg viewBox="0 0 {W} {H}" width="100%" role="img" aria-label="Share of family offices planning to increase or decrease allocations over five years, by asset class">']
    s.append(t(sx(-12), 14, '◀ Decrease', 11, RED, 'middle', 600)); s.append(t(sx(22), 14, 'Increase ▶', 11, EMERALD, 'middle', 600))
    for x, lab in [(486, 'No change'), (546, 'Not invested'), (608, 'Net')]:
        s.append(t(x, 14, lab, 10.5, MUTED, 'middle', 600))
    s.append(t(608, 28, 'increase', 9.5, MUTED, 'middle')); s.append(t(608, 39, 'less decrease', 9.5, MUTED, 'middle'))
    bottom = top + rowh * len(PLANS)
    for v in [-20, -10, 0, 10, 20, 30, 40]:
        x = sx(v); s.append(f'<line x1="{x:.1f}" y1="{top-4}" x2="{x:.1f}" y2="{bottom}" stroke="{SLATE if v == 0 else RULE}"/>')
        s.append(t(x, bottom + 16, f'{abs(v)}%', 10, MUTED, 'middle'))
    s.append(f'<line x1="458" y1="{top-4}" x2="458" y2="{bottom}" stroke="{RULE}"/>')
    for i, (name, inc, same, dec, none) in enumerate(PLANS):
        y = top + i * rowh; cy = y + rowh / 2
        s.append(t(left - 12, cy + 4, name, 11.2, INK2, 'end'))
        s.append(f'<rect x="{sx(0):.1f}" y="{cy-8}" width="{sx(inc)-sx(0):.1f}" height="16" fill="{EMERALD}"/>')
        s.append(t(sx(inc) + 5, cy + 4, f'{inc}%', 10.5, INK, 'start', 600))
        s.append(f'<rect x="{sx(-dec):.1f}" y="{cy-8}" width="{sx(0)-sx(-dec):.1f}" height="16" fill="{RED}" opacity="0.85"/>')
        s.append(t(sx(-dec) - 5, cy + 4, f'{dec}%', 10.5, INK, 'end', 600))
        s.append(t(486, cy + 4, f'{same}%', 10.5, INK2, 'middle'))
        s.append(t(546, cy + 4, f'{none}%', 10.5, INK2, 'middle'))
        s.append(t(608, cy + 4, f'+{inc-dec}', 11, EMERALD, 'middle', 600))
    s.append('</svg>')
    return ''.join(s), H

# ---------- Exhibit 4: fund structures along a liquidity spectrum, with a feature grid ----------
STRUCT = ['Mutual funds and liquid alternatives', 'Interval funds', 'Tender-offer funds', 'Traditional private funds']
def ex4():
    W = 640; lab = 128; cw = 124; cx = [lab + 10 + cw * i + cw / 2 for i in range(4)]
    s = []
    # bracket over registered funds that can hold private assets
    s.append(f'<path d="M{cx[1]-54} 22 V14 H{cx[2]+54} V22" fill="none" stroke="{EMERALD}" stroke-width="1.2"/>')
    s.append(t((cx[1] + cx[2]) / 2, 9, 'Registered funds that can hold private assets', 10, EMERALD, 'middle', 600))
    for i, n in enumerate(STRUCT):
        for j, ln in enumerate(wrap(n, 18)):
            s.append(t(cx[i], 38 + j * 13, ln, 11, INK, 'middle', 600))
    # liquidity spectrum
    ay = 84
    s.append(f'<defs><linearGradient id="lg" x1="0" x2="1"><stop offset="0" stop-color="{EMERALD_SOFT}"/><stop offset="1" stop-color="{SLATE}"/></linearGradient></defs>')
    s.append(f'<rect x="{cx[0]-50}" y="{ay-4}" width="{cx[3]-cx[0]+100}" height="8" rx="4" fill="url(#lg)"/>')
    s.append(t(lab - 4, ay - 4, 'Liquidity', 10.5, INK2, 'end', 600)); s.append(t(lab - 4, ay + 9, 'more → less', 9.5, MUTED, 'end'))
    liq = [('Daily', ''), ('Quarterly', '(required)'), ('Quarterly', '(at board discretion)'), ('10+ year', 'lock-up')]
    for i, (a, b) in enumerate(liq):
        s.append(f'<circle cx="{cx[i]}" cy="{ay}" r="6" fill="#FFFFFF" stroke="{INK}" stroke-width="1.6"/>')
        s.append(t(cx[i], ay + 22, a, 10.5, INK, 'middle', 600))
        if b: s.append(t(cx[i], ay + 34, b, 9.5, MUTED, 'middle'))
    # text rows
    rows = [('Who can invest', ['All investors', 'Broad; varies by fund and distributor', 'Broad; varies by fund and distributor', 'Qualified purchasers']),
            ('What it holds', ['Public securities', 'Public and private', 'Public and private', 'Private investments']),
            ('Typical minimum', ['$1,000–$5,000', '$2,500–$25,000', '$2,500–$25,000', '$1M–$10M']),
            ('Tax reporting', ['Form 1099', 'Form 1099', 'Form 1099', 'Schedule K-1'])]
    y = ay + 50
    for name, vals in rows:
        lines = [wrap(v, 20) for v in vals]; nh = max(len(l) for l in lines); rh = 10 + nh * 13
        s.append(f'<line x1="0" y1="{y}" x2="{W}" y2="{y}" stroke="{RULE}"/>')
        s.append(t(lab - 4, y + 17, name, 10.5, INK2, 'end', 600))
        for i, l in enumerate(lines):
            for j, ln in enumerate(l):
                s.append(t(cx[i], y + 17 + j * 13, ln, 10.5, INK2, 'middle'))
        y += rh
    # yes/no feature grid: filled = yes, half = partly, open = no; always labelled in words
    feats = [('Offered continuously', ['y', 'y', 'y', 'n']), ('Valued daily', ['y', 'y', 'y', 'n']),
             ('Capital calls', ['n', 'n', 'n', 'y']), ('Cash drag', ['y', 'p', 'p', 'n'])]
    word = {'y': 'Yes', 'n': 'No', 'p': 'Yes, smaller'}
    for name, vals in feats:
        s.append(f'<line x1="0" y1="{y}" x2="{W}" y2="{y}" stroke="{RULE}"/>')
        s.append(t(lab - 4, y + 17, name, 10.5, INK2, 'end', 600))
        for i, v in enumerate(vals):
            x = cx[i] - 30 if v != 'p' else cx[i] - 42; cy = y + 13
            if v == 'y': s.append(f'<circle cx="{x}" cy="{cy}" r="5" fill="{EMERALD}"/>')
            elif v == 'n': s.append(f'<circle cx="{x}" cy="{cy}" r="4.5" fill="#FFFFFF" stroke="{SLATE}" stroke-width="1.4"/>')
            else:
                s.append(f'<circle cx="{x}" cy="{cy}" r="4.5" fill="#FFFFFF" stroke="{EMERALD}" stroke-width="1.4"/>')
                s.append(f'<path d="M{x} {cy-4.5} A4.5 4.5 0 0 1 {x} {cy+4.5} Z" fill="{EMERALD}"/>')
            s.append(t(x + 10, cy + 4, word[v], 10.5, INK2))
        y += 26
    s.append(f'<line x1="0" y1="{y}" x2="{W}" y2="{y}" stroke="{RULE}"/>')
    H = y + 4
    return f'<svg viewBox="0 0 {W} {H}" width="100%" role="img" aria-label="Four fund structures arranged from most to least liquid, with eligibility, holdings, minimums, tax reporting and features">' + ''.join(s) + '</svg>', H

# ---------- Exhibit 5: a goals-based planning sequence, drawn as a linear flow with a feedback loop ----------
STEPS = ['Discovery: needs, cash flows, horizon', 'Review trust and estate matters', 'Set goals and objectives',
         'Build the asset allocation', 'Select investments', 'Monitor progress against goals']
def ex5():
    W = 640; bw = 96; gap = 10.8; x0 = 2; H = 150
    s = [f'<svg viewBox="0 0 {W} {H}" width="100%" role="img" aria-label="Six-step planning sequence from discovery to monitoring, repeated as circumstances change">']
    for i, st in enumerate(STEPS):
        x = x0 + i * (bw + gap)
        fill = EMERALD if i == 3 else PAPER
        s.append(f'<rect x="{x:.1f}" y="10" width="{bw}" height="84" rx="5" fill="{fill}" stroke="{EMERALD if i == 3 else RULE}"/>')
        s.append(t(x + 12, 32, f'{i+1:02d}', 15, '#FFFFFF' if i == 3 else EMERALD, 'start', 600))
        for j, ln in enumerate(wrap(st, 14)):
            s.append(t(x + 10, 54 + j * 14.5, ln, 11.4, '#FFFFFF' if i == 3 else INK, 'start', 500))
        if i < 5:
            ax = x + bw + 1.5
            s.append(f'<path d="M{ax:.1f} 52 l{gap-4:.1f} 6 l-{gap-4:.1f} 6" fill="none" stroke="{SLATE}" stroke-width="1.4"/>')
    xl = x0 + 5 * (bw + gap) + bw / 2; xf = x0 + bw / 2
    s.append(f'<path d="M{xl:.1f} 96 V122 H{xf:.1f} V100" fill="none" stroke="{SLATE}" stroke-width="1.4" stroke-dasharray="4 3"/>')
    s.append(f'<path d="M{xf-5:.1f} 106 L{xf:.1f} 97 L{xf+5:.1f} 106" fill="none" stroke="{SLATE}" stroke-width="1.4"/>')
    s.append(t(W / 2, 140, 'Revisit the plan as goals, wealth and liquidity needs change', 11, MUTED, 'middle'))
    s.append(t(x0 + 3 * (bw + gap) + bw / 2, 112, 'Illiquidity budget set here', 9.5, EMERALD, 'middle', 600))
    s.append('</svg>')
    return ''.join(s), H

# ---------- Exhibit 6: five allocation questions, drawn as a narrowing funnel ----------
QS = [('Goals', 'What is the family trying to achieve, and over what time frame?'),
      ('Asset mix', 'What blend of traditional and alternative assets fits those goals?'),
      ('Investments', 'Which kinds of investment give the best chance of meeting them?'),
      ('Sizing', 'How much capital should go to each strategy?'),
      ('Structure', 'Which fund type suits the investor’s wealth and liquidity profile?')]
def ex6():
    W = 640; lh = 36; g = 5; top = 6; wmax = 250; wmin = 110; cxf = 135
    H = top + len(QS) * (lh + g) + 4
    s = [f'<svg viewBox="0 0 {W} {H}" width="100%" role="img" aria-label="Five questions to answer before allocating to private markets, from broad goals to fund structure">']
    for i, (k, q) in enumerate(QS):
        y = top + i * (lh + g)
        w1 = wmax - (wmax - wmin) * i / len(QS); w2 = wmax - (wmax - wmin) * (i + 1) / len(QS)
        col = [EMERALD, '#2F8A80', '#4E9E95', '#7DB7AF', '#A9D0CA'][i]
        tc = '#FFFFFF' if i < 3 else INK
        s.append(f'<path d="M{cxf-w1/2:.1f} {y} H{cxf+w1/2:.1f} L{cxf+w2/2:.1f} {y+lh} H{cxf-w2/2:.1f} Z" fill="{col}"/>')
        s.append(t(cxf, y + lh / 2 + 5, f'{i+1}. {k}', 12, tc, 'middle', 600))
        s.append(f'<line x1="{cxf+w1/2+8:.1f}" y1="{y+lh/2}" x2="292" y2="{y+lh/2}" stroke="{RULE}"/>')
        s.append(t(300, y + lh / 2 + 4.5, q, 11.5, INK2))
    s.append('</svg>')
    return ''.join(s), H

# ---------- Exhibit 7: loss aversion, an illustrative value curve (prospect theory) ----------
def ex7():
    W = 640; H = 234; cx = 330; cy = 100; sxu = 1.7; syu = 0.85
    v = lambda x: x ** 0.88 if x >= 0 else -2.25 * (-x) ** 0.88
    P = lambda x: (cx + x * sxu, cy - v(x) * syu)
    s = [f'<svg viewBox="0 0 {W} {H}" width="100%" role="img" aria-label="Illustrative value curve: a loss of 100 is felt about 2.25 times as strongly as a gain of 100">']
    s.append(f'<line x1="{cx-215}" y1="{cy}" x2="{cx+215}" y2="{cy}" stroke="{SLATE}"/>')
    s.append(f'<line x1="{cx}" y1="14" x2="{cx}" y2="{cy+108}" stroke="{SLATE}"/>')
    s.append(t(cx + 215, cy - 6, 'Gains →', 10.5, MUTED, 'end')); s.append(t(cx - 215, cy + 16, '← Losses', 10.5, MUTED, 'start'))
    s.append(t(cx + 6, 22, 'How it feels', 10.5, MUTED, 'start'))
    pts = ' '.join(f'{P(x)[0]:.1f},{P(x)[1]:.1f}' for x in [i / 2 for i in range(-200, 201)])
    s.append(f'<polyline points="{pts}" fill="none" stroke="{EMERALD}" stroke-width="2.5"/>')
    g = P(100); l = P(-100)
    s.append(f'<line x1="{g[0]:.1f}" y1="{cy}" x2="{g[0]:.1f}" y2="{g[1]:.1f}" stroke="{EMERALD}" stroke-dasharray="3 3"/>')
    s.append(f'<line x1="{l[0]:.1f}" y1="{cy}" x2="{l[0]:.1f}" y2="{l[1]:.1f}" stroke="{RED}" stroke-dasharray="3 3"/>')
    s.append(f'<line x1="{cx}" y1="{g[1]:.1f}" x2="{g[0]:.1f}" y2="{g[1]:.1f}" stroke="{EMERALD}" stroke-dasharray="3 3"/>')
    s.append(f'<circle cx="{g[0]:.1f}" cy="{g[1]:.1f}" r="5" fill="{EMERALD}"/>')
    s.append(f'<rect x="{l[0]-5:.1f}" y="{l[1]-5:.1f}" width="10" height="10" fill="{RED}"/>')
    s.append(t(g[0] + 12, g[1] - 4, 'Gain of 100', 11, INK, 'start', 600)); s.append(t(g[0] + 12, g[1] + 10, 'felt as +58', 11, INK2))
    s.append(t(l[0] + 12, l[1] + 4, 'Loss of 100', 11, INK, 'start', 600)); s.append(t(l[0] + 12, l[1] + 18, 'felt as −129, about 2.25× as strongly', 11, INK2))
    s.append(t(cx + 100 * sxu, cy + 16, '+100', 10, MUTED, 'middle')); s.append(t(cx - 100 * sxu, cy - 6, '−100', 10, MUTED, 'middle'))
    s.append('</svg>')
    return ''.join(s), H

CSS = f'''
@page {{ size: Letter; margin: 0.7in 0.75in 0.8in 0.75in; }}
* {{ box-sizing: border-box; }}
html {{ -webkit-print-color-adjust: exact; print-color-adjust: exact; }}
body {{ margin: 0; font-family: "IBM Plex Sans", Arial, sans-serif; color: {INK2}; font-size: 10pt; line-height: 1.5; }}
h1, h2, h3 {{ font-family: "Host Grotesk", "IBM Plex Sans", Arial, sans-serif; color: {INK}; font-weight: 500; letter-spacing: -0.01em; }}
h2 {{ font-size: 14pt; margin: 16pt 0 5pt; color: {EMERALD}; break-after: avoid; }}
h3 {{ font-size: 11.5pt; margin: 14pt 0 4pt; break-after: avoid; }}
p {{ margin: 0 0 8pt; }}
.cover {{ break-after: page; }}
.cover .brand {{ display: flex; align-items: center; justify-content: space-between; padding-bottom: 14pt; border-bottom: 1px solid {RULE}; }}
.cover .brand img {{ height: 46pt; }}
.cover .brand span {{ font-size: 10pt; color: {MUTED}; }}
.cover .bar {{ height: 4pt; background: linear-gradient(90deg, {EMERALD}, {COOL}); margin: 0 0 28pt; }}
.cover h1 {{ font-size: 28pt; line-height: 1.08; margin: 20pt 0 10pt; max-width: 6.2in; }}
.cover .sub {{ font-size: 12.5pt; color: {INK2}; max-width: 5.8in; margin-bottom: 18pt; }}
.cover .meta {{ font-size: 9.5pt; color: {MUTED}; margin-bottom: 18pt; }}
.cover .photo {{ height: 2.2in; background-size: cover; background-position: center 40%; filter: grayscale(1) contrast(1.05); border-radius: 4pt; margin-bottom: 20pt; }}
.keys {{ display: grid; grid-template-columns: 1fr 1fr; gap: 10pt 22pt; }}
.keys div {{ border-top: 2px solid {EMERALD}; padding-top: 6pt; font-size: 9.8pt; }}
.keys b {{ display: block; color: {INK}; font-size: 10.5pt; margin-bottom: 2pt; }}
.pull {{ font-family: "Host Grotesk", Arial, sans-serif; font-size: 13pt; line-height: 1.4; color: {INK}; border-left: 3px solid {EMERALD}; padding: 2pt 0 2pt 12pt; margin: 12pt 0 14pt; }}
.stats {{ display: grid; grid-template-columns: repeat(3, 1fr); gap: 10pt; margin: 10pt 0 14pt; break-inside: avoid; }}
.stats div {{ background: {PAPER}; border: 1px solid {RULE}; border-radius: 4pt; padding: 9pt 11pt; }}
.stats b {{ display: block; font-family: "IBM Plex Sans", Arial, sans-serif; font-weight: 500; font-size: 17pt; color: {INK}; line-height: 1.1; }}
.stats span {{ font-size: 8.8pt; color: {MUTED}; }}
.col {{ padding-left: 1.75in; }}
.exhibit {{ break-inside: avoid; margin: 12pt 0 14pt -1.75in; padding-top: 8pt; border-top: 1px solid {INK}; display: grid; grid-template-columns: 1.5in 1fr; gap: 0.25in; }}
.exhibit .rail b {{ display: block; font-family: "Host Grotesk", Arial, sans-serif; font-weight: 500; font-size: 11.5pt; line-height: 1.25; color: {EMERALD}; margin-bottom: 4pt; }}
.exhibit .rail span {{ font-size: 8.5pt; color: {MUTED}; }}
.exhibit .note {{ font-size: 7.6pt; line-height: 1.4; color: {MUTED}; margin-top: 6pt; }}
ul {{ margin: 0 0 8pt; padding-left: 14pt; }} li {{ margin-bottom: 3pt; }}
.small {{ font-size: 8pt; line-height: 1.45; color: {MUTED}; }}
.small b {{ color: {INK2}; }}
.endnotes {{ border-top: 1px solid {RULE}; margin-top: 16pt; padding-top: 6pt; }}
.endnotes ol {{ padding-left: 14pt; font-size: 8pt; color: {MUTED}; }}
.defs {{ columns: 2; column-gap: 20pt; font-size: 8.2pt; line-height: 1.45; }}
.defs p {{ break-inside: avoid; }}
.defs b {{ color: {INK}; display: block; }}
table.meth {{ width: 100%; border-collapse: collapse; font-size: 8.2pt; line-height: 1.4; margin: 4pt 0 6pt; }}
table.meth th {{ text-align: left; color: {EMERALD}; font-weight: 600; border-bottom: 1px solid {INK}; padding: 3pt 6pt 3pt 0; }}
table.meth td {{ border-bottom: 1px solid {RULE}; padding: 4pt 6pt 4pt 0; vertical-align: top; }}
table.meth td:first-child {{ color: {INK}; font-weight: 500; white-space: nowrap; }}
.pagebreak {{ break-before: page; }}
.meth-block {{ break-inside: avoid; }}
sup {{ font-size: 7pt; color: {EMERALD}; }}
'''

SRC_FT = 'Franklin Templeton Institute, “The cost of being too liquid,” May 2024'
SRC_UBS = f'UBS, <i>Global Family Office Report 2023</i>, as cited in {SRC_FT}'
NP = 'For illustration only.'
PP = '<b>Past performance does not guarantee future results.</b>'

E1, _ = ex1(); E2, _ = ex2(); E3, _ = ex3(); E4, _ = ex4(); E5, _ = ex5(); E6, _ = ex6(); E7, _ = ex7()

doc = f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><title>{TITLE}</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Host+Grotesk:wght@400;500;600&family=IBM+Plex+Sans:wght@400;500;600&display=swap">
<style>{CSS}</style></head><body>

<section class="cover">
  <div class="brand"><img src="logo.png" alt="Goodfellow Capital Markets"><span>Goodfellow Insights</span></div>
  <div class="bar"></div>
  <div class="meta">October 2026 &nbsp;&nbsp;|&nbsp;&nbsp; Private markets</div>
  <h1>Paid to wait: making room for illiquid assets in private wealth portfolios</h1>
  <p class="sub">Most individual investors can sell almost everything they own on any business day. The largest long-term investors deliberately do not. We look at what private markets have returned over a decade, how endowments and family offices put illiquidity to work, and how a household can decide how much of its wealth it can afford to lock away.</p>
  <div class="photo" style="background-image:url('photo.jpg')"></div>
  <div class="keys">
    <div><b>A return for patience, mostly</b>Over the ten years to 2023, private equity and private credit indexes beat their closest public counterparts after estimated fees. Private real estate did not beat REITs.</div>
    <div><b>Institutions lean in</b>Family offices in a 2023 global survey held about 45% of their portfolios in alternatives, and about 36% in assets that cannot be sold quickly.</div>
    <div><b>Access has widened</b>Interval and tender-offer funds now offer private-market exposure from minimums of a few thousand dollars, with periodic rather than daily liquidity.</div>
    <div><b>Size the budget first</b>Decide how much can be committed for seven to ten years before deciding what to buy with it.</div>
  </div>
</section>

<h2>Liquidity is not free</h2>
<p>Being able to sell any holding at a moment’s notice feels like safety. For money that will be needed soon, it is. But a household that keeps its entire portfolio in daily-traded securities is paying for a feature it may never use, and the payment is invisible: it shows up as returns that might have been earned elsewhere.</p>
<p>Investors who commit capital to private equity, private credit or private real estate typically cannot get it back for years, and they have historically been paid more for it. That extra return is usually called the illiquidity premium.<sup>1</sup> It rewards something specific: a manager who knows the capital will stay put can buy assets that need time, restructure businesses and wait for the right moment to sell, without meeting redemptions in a falling market.</p>
<p>Few investors made this case more forcefully than David Swensen, who ran Yale University’s endowment for more than three decades. In his view, accepting illiquidity on purpose, paired with a disciplined value orientation, was not a gamble but a sensible and conservative way to manage a long-horizon portfolio.<sup>2</sup> Under his approach, Yale typically held 70% to 80% of its portfolio in alternative investments and was willing to tie up as much as half of the total.<sup>3</sup></p>

<div class="stats">
  <div><b>US$41B</b><span>Yale endowment, end of fiscal 2023 (approximate)<sup>3</sup></span></div>
  <div><b>50%</b><span>Share of the endowment Yale was prepared to hold in illiquid assets<sup>3</sup></span></div>
  <div><b>7–10 years</b><span>Typical period capital in an illiquid allocation is expected to stay committed</span></div>
</div>

<p>An individual is not an endowment. Yale has a permanent horizon, a dedicated staff, privileged access to managers and donors it can call on for cash. Few families would lock up half of what they own. But many share one feature with Yale: part of their wealth is meant for goals ten or twenty years away, and that part does not need to be liquid every day.</p>

<div class="pull">The useful question is not whether to accept illiquidity, but how much of it a household can carry without ever being forced to sell.</div>

<h2>What a decade of returns shows</h2>
<p>One published analysis compared ten-year annualized returns, net of estimated fees, for private-market indexes and their nearest public equivalents through the end of 2023.<sup>4</sup> We regrouped those figures so that each private index sits beside the public market it most resembles.</p>

<div class="exhibit"><div class="rail"><b>Exhibit 1: Ten-year annualized return, net of fees, private against public<sup>4</sup></b><span>10 years to December 31, 2023</span></div><div class="body">{E1}
<p class="note">Values are whole percentages as published by the source. Indexes: private credit, Cliffwater Direct Lending Index; US high-yield bonds, Bloomberg US Corporate High Yield Index; US aggregate bonds, Bloomberg US Aggregate Index; private equity, Burgiss US Private Equity (all categories); US equities, S&amp;P 500; global equities, MSCI ACWI; private real estate, NCREIF Fund Index Open End Diversified Core Equity (ODCE); REITs, FTSE Nareit All Equity REITs Index. Total returns in US dollars, valued quarterly, net of the fees described under “How the returns in Exhibit 1 were calculated.” Indexes are unmanaged and cannot be invested in directly. {PP}</p></div></div>

<p>In equity and credit, the gap was meaningful. Private equity returned about five percentage points a year more than US stocks and well over twice global stocks. Private credit, made up largely of floating-rate loans to mid-sized companies, returned about two points more than high-yield bonds and far more than the investment-grade bond market, which was held back by the sharp rise in interest rates in 2022.</p>
<p>Real estate is the exception. Over this decade the core private real estate index returned slightly less than listed REITs. Investors should not assume that every private market earns a premium in every period.</p>
<p>Two cautions apply. Private assets are valued by appraisal or by the manager rather than by daily trading, which smooths reported swings, so true volatility is higher than the figures suggest. And an index average hides a wide range of outcomes: the gap between strong and weak private managers is far larger than in public markets, so manager selection matters as much as the asset class.</p>

<h2>How long-term investors use illiquidity</h2>
<p>Large family offices behave much like endowments. A 2023 survey of global family offices found that, on average, they held about 45% of their portfolios in alternative investments, with private equity and real estate the two largest positions at 19% and 13%.<sup>5</sup> Counting private equity, real estate, private debt and art, the average family office had roughly 36% of its portfolio in assets that could not be turned into cash quickly.</p>

<div class="exhibit"><div class="rail"><b>Exhibit 2: Where family offices keep their capital<sup>5</sup></b><span>Average allocation, 2022</span></div><div class="body">{E2}
<p class="note">Average allocation of responding family offices, as of 2022. Indented rows break down the row above them. Traditional components sum to the published 55%. The alternative components, as published, sum to 47%, two points more than the 45% subtotal the source reports; the source does not explain the difference, and both are shown as published. The illiquid sleeve (private equity, real estate, private debt, and art and antiques; marked ✓) is about 36% according to the source.</p></div></div>

<p>These families are not standing still. Asked about their plans for the next five years, more family offices expected to raise their private-market allocations than to cut them in every category the survey covered. The tilt was strongest in private equity, both direct deals and fund investments, and in real estate.</p>

<div class="exhibit"><div class="rail"><b>Exhibit 3: Family office plans for the next five years<sup>5</sup></b><span>Share of family offices, 2023</span></div><div class="body">{E3}
<p class="note">Share of responding family offices planning to increase, keep the same, decrease or not invest in each asset class over the next five years, as of 2023. Rows may not sum to 100% because of rounding in the source. Net figures (percentage points) are calculated by Goodfellow Capital Markets from the published values.</p></div></div>

<h2>Private markets are no longer closed to individuals</h2>
<p>For most of their history, private funds were built for institutions: open only to qualified purchasers, broadly individuals with at least US$5 million in investments,<sup>6</sup> with minimums of a million dollars or more, capital called in stages, K-1 tax reporting and a lock-up of a decade or longer. That suits a pension fund, not a family that cannot commit seven figures to one fund.</p>
<p>Registered interval and tender-offer funds have changed the picture. Like mutual funds, they are offered continuously, priced daily, report on Form 1099 and accept minimums of a few thousand dollars. Unlike mutual funds, they can own private investments, and in exchange offer liquidity only periodically.<sup>7</sup> An interval fund must offer to buy back a set percentage of its shares, between 5% and 25%, on a fixed schedule;<sup>8</sup> a tender-offer fund’s board decides whether and how much to repurchase each period.</p>

<div class="exhibit"><div class="rail"><b>Exhibit 4: Fund structures from most to least liquid<sup>7</sup></b><span>Typical features</span></div><div class="body">{E4}
<p class="note">Features are typical, not universal; individual funds vary. Interval funds make repurchase offers on a schedule set in their policies; tender-offer funds repurchase at the board’s discretion. Neither guarantees that an investor can sell all the shares they wish to in any period.</p></div></div>

<p>Periodic liquidity has a cost. To meet repurchases, these funds hold some cash and liquid securities, which earn less than their private holdings. Their liquidity is also limited by design: if many investors ask to leave at once, requests may be met only in part. They work best as long-term holdings with an exit valve, not as a substitute for a savings account.</p>

<h2>Sizing the illiquidity budget</h2>
<p>The right allocation to illiquid assets starts with the investor, not the investments. The practical tool is an illiquidity budget: the share of a portfolio an investor is willing and able to commit for seven to ten years. Sized properly, it keeps everything a household may need soon liquid, while money with a genuinely long horizon goes to work in markets that reward patience.</p>
<p>Setting the budget belongs inside a goals-based planning process. The conversation should cover cash needed in the next few years, such as tuition, a home or large gifts; how stable income is; how much wealth is already illiquid through a business or property; and how the family would handle an emergency. What remains after those needs, with a margin to spare, is the upper limit of the budget, not the target.</p>

<div class="exhibit"><div class="rail"><b>Exhibit 5: A goals-based planning sequence<sup>9</sup></b><span>For illustration only</span></div><div class="body">{E5}
<p class="note">Goodfellow Capital Markets illustration of a generic sequence. For illustration only; each client’s process will differ.</p></div></div>

<p>One analysis suggests that a budget of 10% to 20% may suit many high-net-worth investors, depending on their wealth, income and cash needs.<sup>9</sup> We treat that range as a starting point for discussion, not a rule; some families should hold less, and a few with long horizons and ample liquidity elsewhere may hold more. Once the budget is set, the decisions narrow from goals to the choice of vehicle.</p>

<div class="exhibit"><div class="rail"><b>Exhibit 6: Five questions before allocating to private markets<sup>9</sup></b><span>From broad to specific</span></div><div class="body">{E6}
<p class="note">Goodfellow Capital Markets illustration. For illustration only.</p></div></div>

<p>Lower minimums mean even a modest budget can be spread across private equity, private credit and private real estate; larger budgets can also diversify by manager and by the year capital is committed. Each fund needs scrutiny of its strategy, fees, valuation policy, liquidity terms and manager. Because this due diligence is specialized, many advisors rely on their firm or an independent research provider.</p>

<h2>Illiquidity as a behavioral guardrail</h2>
<p>Illiquidity has a second benefit: it protects investors from themselves. Research by Daniel Kahneman, awarded the Nobel Memorial Prize in Economic Sciences in 2002, and Amos Tversky showed that people do not weigh gains and losses evenly.<sup>10</sup> A loss hurts roughly twice as much as an equal gain pleases; in their 1992 estimate, about 2.25 times as much.<sup>11</sup></p>

<div class="exhibit"><div class="rail"><b>Exhibit 7: Why losses loom larger than gains<sup>11</sup></b><span>Illustrative value curve</span></div><div class="body">{E7}
<p class="note">Goodfellow Capital Markets illustration using the parameters estimated by Tversky and Kahneman (1992): felt value equals x<span style="vertical-align:super;font-size:6pt">0.88</span> for a gain of x and −2.25 × x<span style="vertical-align:super;font-size:6pt">0.88</span> for a loss of x. Units are arbitrary. For illustration only; individual behavior varies.</p></div></div>

<p>In investing, loss aversion pushes people to sell after markets fall, sit in cash too long and abandon sound strategies midway, and calm judgment is hardest exactly when markets are most volatile. Money in an illiquidity budget is largely out of reach of that impulse: it cannot be sold in a panic or switched into last quarter’s winner. That is not a reason to buy an investment, but it is a real advantage for investors who know their own tendencies.</p>

<h2>Weighing the trade-offs</h2>
<ul>
  <li><b>Liquidity.</b> Capital may be tied up for years; repurchase programs can be limited, suspended or oversubscribed.</li>
  <li><b>Valuation.</b> Private assets are valued infrequently and by estimate, and may not fetch their reported value in a sale.</li>
  <li><b>Fees and complexity.</b> Private funds usually cost more than public ones, and performance fees can be complex.</li>
  <li><b>Manager dispersion.</b> Results vary widely by manager; an index average may overstate a typical investor’s result.</li>
  <li><b>Loss of capital.</b> Private investments can lose money, and the historical premium may be smaller, or absent, in future.</li>
  <li><b>Suitability.</b> Many private offerings are limited to accredited investors or qualified purchasers who can bear a total loss.</li>
</ul>

<h2>How Goodfellow can help</h2>
<p>Goodfellow Capital Markets works across private markets: raising capital for companies and real estate sponsors, arranging real estate financing, assisting with 1031 exchanges and distributing private offerings to qualified investors through MIT Associates, LLC. If you are considering how private investments could fit a portfolio, or how to bring an offering to investors, contact our team at (657) 831-3559 or info@goodfellowcm.com.</p>

<div class="endnotes"><ol>
  <li>CAIA Association, “The Illiquidity Premium and the Market for Private Assets,” <i>Portfolio for the Future</i> series, as cited in {SRC_FT}.</li>
  <li>David F. Swensen, <i>Pioneering Portfolio Management: An Unconventional Approach to Institutional Investment</i>, fully revised and updated edition (New York: Free Press, 2009).</li>
  <li>{SRC_FT}, citing Yale University, <i>Financial Report 2022–2023</i>. The approximate US$41 billion endowment value, the 50% illiquidity budget and the 70% to 80% allocation to alternatives are as described in that paper.</li>
  <li>{SRC_FT}. Source of Exhibit 1 and of the net-of-fee method summarized under “How the returns in Exhibit 1 were calculated”: ten-year annualized total returns in US dollars to December 31, 2023, valued quarterly; analysis by the Franklin Templeton Institute of data from MSCI, S&amp;P Dow Jones Indices, Burgiss, Cliffwater, NCREIF, FTSE, Bloomberg and Macrobond, with PitchBook data used for private credit fee assumptions.</li>
  <li>{SRC_UBS}. Source of Exhibit 2 (allocations as of 2022) and Exhibit 3 (five-year plans as of 2023).</li>
  <li>Investment Company Act of 1940, section 2(a)(51) (qualified purchaser); Securities Act of 1933, Regulation D, Rule 501(a) (accredited investor).</li>
  <li>Investment Company Institute, <i>Interval Fund Tracker 2021</i>, and Investment Company Institute, “Interval Funds: Operational Challenges and the Industry’s Way Forward,” as cited in {SRC_FT}, which is the source of the comparison in Exhibit 4.</li>
  <li>US Securities and Exchange Commission, Rule 23c-3 under the Investment Company Act of 1940 (17 CFR 270.23c-3).</li>
  <li>{SRC_FT}. The planning sequence in Exhibit 5, the allocation questions in Exhibit 6 and the suggested 10% to 20% illiquidity budget are adapted from this paper.</li>
  <li>Daniel Kahneman, <i>Thinking, Fast and Slow</i> (New York: Farrar, Straus and Giroux, 2011).</li>
  <li>Amos Tversky and Daniel Kahneman, “Advances in Prospect Theory: Cumulative Representation of Uncertainty,” <i>Journal of Risk and Uncertainty</i> 5 (1992): 297–323. Source of the parameters used in Exhibit 7.</li>
</ol></div>

<section>


<h2>About the indexes and terms</h2>
<div class="defs">
<p><b>Accredited investor</b>Under SEC Regulation D, broadly an individual with income above US$200,000 (US$300,000 with a spouse or partner) in each of the last two years, or net worth above US$1 million excluding a primary residence, among other categories.<sup>6</sup></p>
<p><b>Qualified purchaser</b>Under the Investment Company Act, broadly an individual or family company with at least US$5 million in investments, or other investors with at least US$25 million.<sup>6</sup></p>
<p><b>Illiquidity premium</b>The additional return investors may earn for holding assets that cannot readily be sold. It is not guaranteed and varies over time.</p>
<p><b>Illiquidity budget</b>The share of a portfolio an investor can commit for an extended period, typically seven to ten years, without needing access to it.</p>
<p><b>Interval fund</b>A closed-end fund, typically not listed on an exchange, that offers to repurchase a set percentage of its shares at fixed intervals under SEC Rule 23c-3.</p>
<p><b>Tender-offer fund</b>A closed-end fund, typically not listed on an exchange, whose board decides periodically whether to offer to repurchase shares and how many.</p>
<p><b>Capital call</b>A demand by a private fund for committed capital to be paid in, usually in stages over several years.</p>
<p><b>Cash drag</b>The reduction in return from holding cash or liquid securities, rather than the fund’s main investments, to meet redemptions.</p>
<p><b>Schedule K-1</b>A US tax form reporting an investor’s share of a partnership’s income, gains and losses.</p>
<p><b>Cliffwater Direct Lending Index</b>Tracks the unlevered performance of US middle-market corporate loans held by direct lending vehicles.</p>
<p><b>Burgiss US Private Equity</b>A benchmark built from cash flows and valuations of US private equity funds, here across buyout, growth and venture strategies.</p>
<p><b>NCREIF ODCE</b>A capitalization-weighted index of open-end core private real estate funds investing in stabilized US properties.</p>
<p><b>FTSE Nareit All Equity REITs Index</b>A market-capitalization-weighted index of US-listed equity real estate investment trusts.</p>
<p><b>Bloomberg US Aggregate Index</b>Measures the US investment-grade, fixed-rate, taxable bond market.</p>
<p><b>Bloomberg US Corporate High Yield Index</b>Measures the US-dollar, fixed-rate, below-investment-grade corporate bond market.</p>
<p><b>S&amp;P 500</b>A market-capitalization-weighted index of about 500 large US companies.</p>
<p><b>MSCI ACWI</b>A market-capitalization-weighted index of large and mid-sized companies in developed and emerging markets.</p>
</div>

<div class="meth-block"><h2>How the returns in Exhibit 1 were calculated</h2>
<p class="small">The analysis behind Exhibit 1 converted index returns to an estimated net-of-fee basis as follows. We summarize the published method; Goodfellow has not recalculated the figures.<sup>4</sup></p>
<table class="meth">
<tr><th>Asset class</th><th>Index</th><th>Fee treatment applied by the source</th></tr>
<tr><td>Global equities</td><td>MSCI ACWI Total Return Index</td><td>1.46% a year deducted from quarterly returns</td></tr>
<tr><td>US equities</td><td>S&amp;P 500 Total Return Index</td><td>0.63% a year deducted from quarterly returns</td></tr>
<tr><td>US bonds</td><td>Bloomberg US Aggregate and Bloomberg US Corporate High Yield total return indexes (unhedged, US dollars)</td><td>0.43% a year deducted from quarterly returns</td></tr>
<tr><td>REITs</td><td>FTSE Nareit All Equity REITs Index, gross total return</td><td>0.63% a year deducted from quarterly returns</td></tr>
<tr><td>Private equity</td><td>Burgiss US Private Equity, all categories (buyout, growth and venture)</td><td>Based on fund returns already reported net of fees</td></tr>
<tr><td>Private credit</td><td>Cliffwater Direct Lending Index</td><td>1.342% a year deducted from quarterly returns, plus 16.844% carried interest on positive returns above a 6% annual hurdle, not charged until earlier losses are recovered; both are averages for private credit funds from 2014 to 2022, from PitchBook data</td></tr>
<tr><td>Private real estate</td><td>NCREIF Fund Index Open End Diversified Core Equity (ODCE), total return</td><td>Net returns as published by NCREIF</td></tr>
</table></div>

<h2 class="pagebreak">Important information</h2>
<div class="small">
<p><b>This material is for informational and educational purposes only.</b> It is not an offer to sell or a solicitation of an offer to buy any security, and it is not investment, legal or tax advice. Any offer of securities is made only through the offering documents of the specific investment, to investors who qualify.</p>
<p><b>All investments involve risk, including possible loss of principal.</b> Alternative investments, including private equity, private credit and private real estate, are speculative, may be illiquid and are suitable only for investors who can bear the risk of losing their entire investment. Interval and tender-offer funds are typically not listed on an exchange, no secondary market for their shares is generally expected, and their repurchase offers are limited; investors should treat them as illiquid and may not be able to sell all or any of their shares in a given period. Real estate investments are subject to changes in property values, occupancy, operating costs, interest rates, financing availability, economic conditions and environmental and regulatory risks. Fixed income investments are subject to interest rate, credit, inflation and reinvestment risk; high-yield bonds carry greater risk of default. Equity securities are subject to price fluctuation. Diversification does not guarantee a profit or protect against loss.</p>
<p><b>Past performance does not guarantee future results.</b> Index returns are shown for illustration only, reflect fees only as estimated by their source, and cannot be invested in directly. Figures from third parties, including the Franklin Templeton Institute, UBS, the Investment Company Institute, Yale University, the CAIA Association, MSCI, S&amp;P Dow Jones Indices, Bloomberg, FTSE Russell, Nareit, Burgiss, Cliffwater, NCREIF, Macrobond and PitchBook, are believed to be reliable but have not been independently verified, and remain the property of their owners. Cliffwater Direct Lending Index is a trademark of Cliffwater LLC, which does not sponsor or endorse Goodfellow Capital Markets or this material. Opinions and estimates are as of the date of publication and may change without notice. Forward-looking statements are not guarantees and actual results may differ.</p>
<p>Securities offered through registered representatives of MIT Associates, LLC, Member FINRA/SIPC, 85 Eastview Avenue, Tiburon, CA 94920. Goodfellow Capital Markets, LLC and MIT Associates, LLC are separate, unaffiliated entities. Check the background of MIT Associates, LLC on FINRA’s BrokerCheck.</p>
<p>Goodfellow Capital Markets, 353 Lexington Avenue, 4th Floor, Ste 407, New York, NY 10016. (657) 831-3559. info@goodfellowcm.com. © 2026 Goodfellow Capital Markets, LLC.</p>
</div>
</section>
</body></html>'''

doc = doc.replace('</section>\n\n<h2>Liquidity is not free', '</section>\n<main class="col">\n<h2>Liquidity is not free', 1)
doc = doc.replace('<section>\n', '</main>\n<section>\n', 1)
open('paper.html', 'w', encoding='utf-8').write(doc)
print('written')
