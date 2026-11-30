# Goodfellow Insights: evergreen and drawdown private market funds.
# Original Goodfellow text and chart designs. Figures are credited to their sources in each exhibit and in the endnotes.
# Builds paper.html; render.js prints it to PDF.
import html, math, re

INK = '#1B2638'; INK2 = '#334155'; MUTED = '#5B6576'; RULE = '#DDE3EA'; PAPER = '#F5F7F9'
EMERALD = '#0E766C'; EMERALD_SOFT = '#D8EEEB'; SLATE = '#64748B'; SLATE_LT = '#B4BECB'; COOL = '#3B6CB0'; RED = '#B4473A'
FONT = "IBM Plex Sans, Host Grotesk, Arial, sans-serif"

def t(x, y, s, size=11, fill=INK2, anchor='start', weight=400, extra=''):
    return f'<text x="{x:.1f}" y="{y:.1f}" font-size="{size}" fill="{fill}" text-anchor="{anchor}" font-weight="{weight}" font-family="{FONT}" {extra}>{html.escape(s)}</text>'

def rect(x, y, w, h, fill, extra=''):
    return f'<rect x="{x:.1f}" y="{y:.1f}" width="{max(w, 0.8):.1f}" height="{h:.1f}" fill="{fill}" {extra}/>'

def line(x1, y1, x2, y2, stroke=RULE, w=1, extra=''):
    return f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{stroke}" stroke-width="{w}" {extra}/>'

# ---------- Data printed in the source (Exhibit 1 of the source: Cerulli Associates, Federal Reserve, US Census Bureau, 2023) ----------
TIERS = [  # name, range, households, household growth since 2011 (%), total financial assets ($bn)
    ('Ultra-high wealth', 'Over $20 million', 360_966, 578, 17_567),
    ('High wealth', '$10–$20 million', 693_888, 354, 9_383),
    ('Wealth', '$5–$10 million', 1_849_479, 292, 13_005),
    ('Affluent and mass market', 'Under $5 million', 129_097_980, 9, 38_503),
]
HH_ALL, ASSETS_ALL, HH_GROWTH_ALL = 132_002_313, 78_458, 11
assert sum(x[2] for x in TIERS) == HH_ALL and sum(x[4] for x in TIERS) == ASSETS_ALL
HH_SH = [x[2] / HH_ALL * 100 for x in TIERS]
AS_SH = [x[4] / ASSETS_ALL * 100 for x in TIERS]
TOP_HH = sum(HH_SH[:3]); TOP_AS = sum(AS_SH[:3])

# ---------- Exhibit 1: three small-multiple bar panels by wealth tier ----------
def ex1():
    W, H = 640, 262
    s = [f'<svg viewBox="0 0 {W} {H}" width="100%" role="img" aria-label="By wealth tier: share of US households, share of household financial assets, and growth in the number of households since 2011">']
    panels = [(150, 'Share of', 'households', HH_SH, 100, [0, 50, 100], '%', SLATE),
              (315, 'Share of household', 'financial assets', AS_SH, 100, [0, 50, 100], '%', EMERALD),
              (480, 'Growth in number of', 'households since 2011', [x[3] for x in TIERS], 600, [0, 300, 600], '%', COOL)]
    pw = 128; top = 52; rowh = 42
    for (x0, h1, h2, vals, hi, ticks, unit, col) in panels:
        s.append(t(x0, 16, h1, 11, INK, weight=600)); s.append(t(x0, 30, h2, 11, INK, weight=600))
        for tv in ticks:
            x = x0 + tv / hi * pw
            s.append(line(x, top - 6, x, top + rowh * 4, SLATE if tv == 0 else RULE))
            s.append(t(x, top + rowh * 4 + 15, f'{tv}{unit}', 9.5, MUTED, 'middle'))
        for i, v in enumerate(vals):
            y = top + i * rowh + 10; w = v / hi * pw
            s.append(rect(x0, y, w, 18, col))
            lab = (f'{v:.1f}%' if hi == 100 else f'{v:.0f}%')
            if w > 62: s.append(t(x0 + w - 5, y + 13, lab, 10.5, '#FFFFFF', 'end', 600))
            else: s.append(t(x0 + w + 5, y + 13, lab, 10.5, INK, 'start', 600))
    for i, (name, rng, *_r) in enumerate(TIERS):
        y = top + i * rowh
        s.append(t(0, y + 18, name if len(name) < 20 else 'Affluent and', 11, INK, weight=600))
        s.append(t(0, y + 32, rng if len(name) < 20 else 'mass market, ' + rng.lower(), 9.5, MUTED))
    s.append(t(0, H - 8, f'All households: {HH_ALL/1e6:.1f} million, holding US${ASSETS_ALL/1000:.1f} trillion in financial assets; household count up {HH_GROWTH_ALL}% since 2011.', 10, INK2))
    s.append('</svg>')
    return ''.join(s)

# ---------- Exhibit 2: minimum investment ranges on a logarithmic axis ----------
MINS = [('Mutual funds and', 'liquid alternatives', 1_000, 5_000, '$1,000–$5,000'),
        ('Evergreen funds', '', 2_500, 25_000, '$2,500–$25,000'),
        ('Feeder funds', '', 100_000, 100_000, '$100,000'),
        ('Traditional private', 'market funds', 1_000_000, 10_000_000, '$1 million–$10 million')]
def ex2():
    W, H = 640, 214; left, right = 175, 615; lo, hi = 3, 7
    sx = lambda v: left + (math.log10(v) - lo) / (hi - lo) * (right - left)
    top = 14; rowh = 40
    s = [f'<svg viewBox="0 0 {W} {H}" width="100%" role="img" aria-label="Typical minimum investment by fund type on a logarithmic scale">']
    for v, lab in [(1e3, '$1K'), (1e4, '$10K'), (1e5, '$100K'), (1e6, '$1M'), (1e7, '$10M')]:
        x = sx(v); s.append(line(x, top, x, top + rowh * 4 + 4)); s.append(t(x, top + rowh * 4 + 20, lab, 10, MUTED, 'middle'))
    for i, (n1, n2, a, b, lab) in enumerate(MINS):
        y = top + i * rowh + 20; hl = i == 1
        s.append(t(left - 14, y + (0 if n2 else 4), n1, 11, INK if hl else INK2, 'end', 600 if hl else 400))
        if n2: s.append(t(left - 14, y + 13, n2, 11, INK if hl else INK2, 'end', 600 if hl else 400))
        xa, xb = sx(a), sx(b); col = EMERALD if hl else SLATE
        if b > a: s.append(rect(xa, y - 6, xb - xa, 12, col, 'rx="6"'))
        s.append(f'<circle cx="{xa:.1f}" cy="{y}" r="6" fill="{col}"/>'); s.append(f'<circle cx="{xb:.1f}" cy="{y}" r="6" fill="{col}"/>')
        if xb + 10 + len(lab) * 6 < W: s.append(t(xb + 12, y + 4, lab, 10.5, INK, 'start', 600))
        else: s.append(t(xa - 12, y + 4, lab, 10.5, INK, 'end', 600))
    s.append('</svg>')
    return ''.join(s)

# ---------- Exhibit 3: structural features as a dot matrix on a liquidity spectrum ----------
YES, NO, PART = 'yes', 'no', 'part'
COLS = [('Mutual funds,', 'liquid alts'), ('Evergreen', 'funds'), ('Feeder', 'funds'), ('Traditional', 'private funds')]
ROWS = [('Who can invest', ['All investors', 'Broad; varies by fund|and distributor', 'Qualified|purchasers', 'Qualified|purchasers']),
        ('What it holds', ['Public securities', 'Public and private|investments', 'Private|investments', 'Private|investments']),
        ('Continuous offering', [YES, YES, NO, NO]),
        ('Daily valuation', [YES, YES, NO, NO]),
        ('Capital calls', [NO, NO, NO, YES]),
        ('Cash drag', [YES, PART, NO, NO]),
        ('Tax reporting', ['Form 1099', 'Form 1099', 'Schedule K-1', 'Schedule K-1']),
        ('Liquidity', ['Daily', 'Quarterly', 'Limited', 'Locked up 10+ years'])]
def ex3():
    W = 640; left = 150; cw = 122; cx = [left + cw * (k + 0.5) for k in range(4)]
    rh = {0: 34, 1: 34}; top = 76
    heights = [34 if any('|' in str(c) for c in r[1]) else 24 for r in ROWS]
    H = top + sum(heights) + 46
    s = [f'<svg viewBox="0 0 {W} {H}" width="100%" role="img" aria-label="Structural features of mutual funds, evergreen funds, feeder funds and traditional private market funds">']
    # spectrum arrow
    s.append(line(left + 8, 12, W - 12, 12, SLATE, 1.5))
    s.append(f'<path d="M{W-20} 7 L{W-11} 12 L{W-20} 17" fill="none" stroke="{SLATE}" stroke-width="1.5"/>')
    s.append(t(left + 8, 28, 'More liquid, broader access', 9.5, MUTED)); s.append(t(W - 12, 28, 'Less liquid, narrower access', 9.5, MUTED, 'end'))
    s.append(rect(left + cw, 38, cw, H - 38 - 34, EMERALD_SOFT, 'rx="4"'))
    for k, (a, b) in enumerate(COLS):
        s.append(t(cx[k], 52, a, 11, INK, 'middle', 600)); s.append(t(cx[k], 66, b, 11, INK, 'middle', 600))
    y = top
    for (lab, cells), h in zip(ROWS, heights):
        s.append(line(0, y, W, y, RULE))
        s.append(t(0, y + 16, lab, 11, INK, weight=600))
        for k, c in enumerate(cells):
            if c in (YES, NO, PART):
                cy = y + h / 2
                if c == YES: s.append(f'<circle cx="{cx[k]-22:.1f}" cy="{cy:.1f}" r="5.5" fill="{EMERALD}"/>')
                elif c == NO: s.append(f'<circle cx="{cx[k]-22:.1f}" cy="{cy:.1f}" r="5" fill="#FFFFFF" stroke="{SLATE}" stroke-width="1.5"/>')
                else:
                    s.append(f'<circle cx="{cx[k]-22:.1f}" cy="{cy:.1f}" r="5" fill="#FFFFFF" stroke="{EMERALD}" stroke-width="1.5"/>')
                    s.append(f'<path d="M{cx[k]-22:.1f} {cy-5:.1f} A5 5 0 0 0 {cx[k]-22:.1f} {cy+5:.1f} Z" fill="{EMERALD}"/>')
                word = {YES: 'Yes', NO: 'No', PART: 'Less so'}[c]
                s.append(t(cx[k] - 12, cy + 4, word, 10.5, INK2))
            else:
                parts = c.split('|')
                for j, p in enumerate(parts):
                    s.append(t(cx[k], y + 15 + j * 13, p, 10, INK2, 'middle'))
        y += h
    s.append(line(0, y, W, y, RULE))
    lx = 0; ly = y + 22
    s.append(f'<circle cx="{lx+6}" cy="{ly-4}" r="5.5" fill="{EMERALD}"/>'); s.append(t(lx + 16, ly, 'Yes', 10, MUTED))
    s.append(f'<circle cx="{lx+56}" cy="{ly-4}" r="5" fill="#FFFFFF" stroke="{SLATE}" stroke-width="1.5"/>'); s.append(t(lx + 66, ly, 'No', 10, MUTED))
    s.append(f'<circle cx="{lx+102}" cy="{ly-4}" r="5" fill="#FFFFFF" stroke="{EMERALD}" stroke-width="1.5"/><path d="M{lx+102} {ly-9} A5 5 0 0 0 {lx+102} {ly+1} Z" fill="{EMERALD}"/>')
    s.append(t(lx + 112, ly, 'Yes, to a lesser extent', 10, MUTED))
    s.append(t(W, ly, 'Evergreen funds shaded', 10, MUTED, 'end'))
    s.append('</svg>')
    return ''.join(s)

# ---------- Exhibit 4: how capital moves through each structure (stylized lifecycle lanes) ----------
def ex4():
    W, H = 640, 262; x0, x1 = 112, 620
    s = [f'<svg viewBox="0 0 {W} {H}" width="100%" role="img" aria-label="Stylized lifecycle of an evergreen fund and a drawdown fund">']
    # Evergreen lane
    s.append(t(0, 30, 'Evergreen', 12, EMERALD, weight=600)); s.append(t(0, 45, 'fund', 12, EMERALD, weight=600))
    s.append(t(0, 62, 'Open-ended', 9.5, MUTED))
    yb = 20; bh = 44
    s.append(rect(x0, yb, x1 - x0 - 14, bh, EMERALD))
    s.append(f'<path d="M{x1-14} {yb} L{x1} {yb+bh/2} L{x1-14} {yb+bh} Z" fill="{EMERALD}"/>')
    s.append(t(x0 + 12, yb + 18, 'Invested from the first day', 11.5, '#FFFFFF', weight=600))
    s.append(t(x0 + 12, yb + 34, 'Sale proceeds and income are reinvested; the fund has no end date', 10, '#FFFFFF'))
    for k in range(12):
        x = x0 + 22 + k * 40
        s.append(f'<path d="M{x} {yb+bh+4} L{x-4} {yb+bh+11} L{x+4} {yb+bh+11} Z" fill="{SLATE}"/>')
    s.append(t(x0, yb + bh + 26, 'Investors can subscribe on an ongoing basis', 10, INK2))
    s.append(t(x1, yb + bh + 26, '▲ Periodic redemption windows, often quarterly and capped', 10, INK2, 'end'))
    # Drawdown lane
    yt = 112; base = 222
    s.append(t(0, yt + 30, 'Drawdown', 12, INK, weight=600)); s.append(t(0, yt + 45, 'fund', 12, INK, weight=600))
    s.append(t(0, yt + 62, 'Finite life', 9.5, MUTED))
    xi, xh, xe = x0 + 150, x0 + 400, x0 + 470
    # stylized invested capital: steps up through calls, steps down through distributions
    pts = [(x0, base)]
    steps_up = [(x0 + 20, 25), (x0 + 55, 50), (x0 + 95, 72), (x0 + 130, 88), (xi, 100)]
    for (x, lvl) in steps_up:
        pts += [(x, pts[-1][1]), (x, base - lvl)]
    steps_dn = [(x0 + 210, 92), (x0 + 255, 74), (x0 + 300, 52), (x0 + 345, 30), (x0 + 380, 12), (xh, 0)]
    for (x, lvl) in steps_dn:
        pts += [(x, pts[-1][1]), (x, base - lvl)]
    s.append('<polygon points="' + ' '.join(f'{x:.0f},{y:.0f}' for x, y in pts) + f'" fill="{SLATE_LT}" stroke="{SLATE}" stroke-width="1"/>')
    s.append(line(x0, base, xe + 40, base, SLATE, 1.2))
    s.append(line(x0, base - 116, x0, base + 6, INK, 1.5))
    s.append(t(x0 + 6, base - 108, 'Commitment made', 10, INK, weight=600))
    s.append(line(xi, base - 116, xi, base + 6, SLATE, 1, 'stroke-dasharray="3 3"'))
    s.append(line(xh, base - 116, xh, base + 6, SLATE, 1, 'stroke-dasharray="3 3"'))
    s.append(t((x0 + xi) / 2 + 30, base + 20, 'Investment period', 10.5, INK, 'middle', 600))
    s.append(t((x0 + xi) / 2 + 30, base + 34, 'Capital called as deals are found', 9.5, MUTED, 'middle'))
    s.append(t((xi + xh) / 2, base + 20, 'Harvest period', 10.5, INK, 'middle', 600))
    s.append(t((xi + xh) / 2, base + 34, 'Assets sold; capital returned', 9.5, MUTED, 'middle'))
    s.append(t(xh + 8, base - 50, 'Fund closes.', 10, INK, weight=600))
    s.append(t(xh + 8, base - 36, 'Staying invested', 10, INK2)); s.append(t(xh + 8, base - 22, 'means committing', 10, INK2)); s.append(t(xh + 8, base - 8, 'to the next fund', 10, INK2))
    s.append(t(x0 + 262, base - 40, 'Capital at work (stylized)', 9.5, INK, 'middle'))
    s.append('</svg>')
    return ''.join(s)

# ---------- Exhibit 5: two hypothetical drawdown funds (grouped horizontal bars with multiples) ----------
FUNDS = [('Fund A', 100, 50, 100), ('Fund B', 100, 100, 170)]  # commitment, drawn, returned (illustrative, from the source)
def ex5():
    W, H = 640, 214; left = 150; right = 470; hi = 200
    sx = lambda v: left + v / hi * (right - left)
    s = [f'<svg viewBox="0 0 {W} {H}" width="100%" role="img" aria-label="Two hypothetical drawdown funds: committed, drawn and returned capital, with MOIC and MOCC">']
    for v in range(0, 201, 50):
        x = sx(v); s.append(line(x, 20, x, H - 26, SLATE if v == 0 else RULE)); s.append(t(x, H - 10, f'${v}', 10, MUTED, 'middle'))
    s.append(t(500, 14, 'Gain', 10.5, MUTED, 'start', 600)); s.append(t(552, 14, 'MOIC', 10.5, MUTED, 'start', 600)); s.append(t(602, 14, 'MOCC', 10.5, MUTED, 'start', 600))
    y = 26
    for name, com, drawn, ret in FUNDS:
        s.append(t(0, y + 16, name, 13, INK, weight=600))
        bars = [('Committed', com, '#FFFFFF', f'stroke="{SLATE}" stroke-width="1.2" stroke-dasharray="4 2"', INK),
                ('Drawn (invested)', drawn, SLATE, '', INK),
                ('Returned', ret, EMERALD, '', INK)]
        for j, (lab, v, col, ex, tc) in enumerate(bars):
            yy = y + j * 23
            s.append(t(left - 10, yy + 14, lab, 10.5, INK2, 'end'))
            s.append(rect(sx(0), yy + 2, sx(v) - sx(0), 17, col, ex))
            s.append(t(sx(v) + 6, yy + 15, f'${v}', 10.5, INK, 'start', 600))
        gain = ret - drawn; moic = ret / drawn; mocc = ret / com
        s.append(t(500, y + 40, f'${gain}', 13, INK, weight=600))
        s.append(t(552, y + 40, f'{moic:.1f}x', 13, INK, weight=600))
        s.append(t(602, y + 40, f'{mocc:.1f}x', 13, EMERALD, weight=600))
        y += 86
    s.append('</svg>')
    return ''.join(s)

# ---------- Exhibit 6: exposure ranges and ending values (floating bars + horizontal bars) ----------
END_EVG, END_DD = 307, 247
def ex6():
    W, H = 640, 256; left = 150; right = 600
    s = [f'<svg viewBox="0 0 {W} {H}" width="100%" role="img" aria-label="Private markets exposure range and hypothetical ending value of US$100 after ten years, evergreen versus drawdown">']
    # Panel A
    s.append(t(0, 14, 'A. Exposure to private assets over the 10 years', 11.5, INK, weight=600))
    sx = lambda v: left + v / 100 * (right - left)
    ya = 30
    for v in range(0, 101, 25):
        x = sx(v); s.append(line(x, ya, x, ya + 72, SLATE if v == 0 else RULE)); s.append(t(x, ya + 86, f'{v}%', 10, MUTED, 'middle'))
    rows = [('Evergreen fund', 'consistent target', 85, 90, EMERALD), ('Drawdown fund', 'average over period', 40, 45, SLATE)]
    for i, (n, sub, a, b, col) in enumerate(rows):
        y = ya + 6 + i * 36
        s.append(t(left - 10, y + 9, n, 11, INK, 'end', 600)); s.append(t(left - 10, y + 21, sub, 9, MUTED, 'end'))
        s.append(rect(sx(a), y, sx(b) - sx(a), 20, col))
        s.append(t(sx(a) - 6, y + 14, f'{a}%–{b}%', 10.5, INK, 'end', 600))
    # Panel B
    yb = 142
    s.append(t(0, yb, 'B. Hypothetical value of US$100 after 10 years', 11.5, INK, weight=600))
    hi = 350; sx2 = lambda v: left + v / hi * (right - left); top = yb + 16
    for v in range(0, 351, 50):
        x = sx2(v); s.append(line(x, top, x, top + 76, SLATE if v == 0 else RULE)); s.append(t(x, top + 90, f'${v}', 10, MUTED, 'middle'))
    for i, (n, v, col) in enumerate([('Evergreen fund', END_EVG, EMERALD), ('Drawdown fund', END_DD, SLATE)]):
        y = top + 8 + i * 32
        s.append(t(left - 10, y + 15, n, 11, INK, 'end', 600))
        s.append(rect(sx2(0), y, sx2(v) - sx2(0), 22, col))
        s.append(t(sx2(v) + 6, y + 16, f'${v}' + ('' if v == END_EVG else f'  (${END_EVG - END_DD} less)'), 11, INK, 'start', 600))
    x100 = sx2(100)
    s.append(line(x100, top - 2, x100, top + 76, '#FFFFFF', 1.5, 'stroke-dasharray="4 3"'))
    s.append(t(x100 + 4, top + 74, 'US$100 invested', 9, MUTED))
    s.append('</svg>')
    return ''.join(s)

# ---------- Exhibit 7: IRR needed for each multiple (dumbbell) ----------
IRR = [('2.5x', 9.60, 13.46), ('3.0x', 11.61, 16.28), ('3.5x', 13.35, 18.71)]
def ex7():
    W, H = 640, 186; left = 120; right = 610; lo, hi = 8, 20
    sx = lambda v: left + (v - lo) / (hi - lo) * (right - left)
    top = 40; rowh = 39
    s = [f'<svg viewBox="0 0 {W} {H}" width="100%" role="img" aria-label="Net IRR required to reach a 2.5x, 3.0x and 3.5x multiple, evergreen versus drawdown">']
    s.append(f'<circle cx="{left+6}" cy="12" r="6" fill="{EMERALD}"/>'); s.append(t(left + 18, 16, 'Evergreen fund net IRR', 10.5, INK2))
    s.append(rect(left + 186, 6, 12, 12, SLATE)); s.append(t(left + 204, 16, 'Traditional / drawdown fund net IRR', 10.5, INK2))
    for v in range(8, 21, 2):
        x = sx(v); s.append(line(x, top - 4, x, top + rowh * 3, RULE)); s.append(t(x, top + rowh * 3 + 16, f'{v}%', 10, MUTED, 'middle'))
    s.append(t(0, top - 8, 'Target multiple', 9.5, MUTED))
    for i, (m, e, d) in enumerate(IRR):
        y = top + i * rowh + 22
        s.append(t(0, y + 5, m + ' MOIC', 11.5, INK, weight=600))
        s.append(line(sx(e), y, sx(d), y, SLATE_LT, 4))
        s.append(f'<circle cx="{sx(e):.1f}" cy="{y}" r="7" fill="{EMERALD}"/>')
        s.append(rect(sx(d) - 6.5, y - 6.5, 13, 13, SLATE))
        s.append(t(sx(e) - 12, y + 4, f'{e:.2f}%', 10.5, INK, 'end', 600))
        s.append(t(sx(d) + 12, y + 4, f'{d:.2f}%', 10.5, INK, 'start', 600))
        s.append(t((sx(e) + sx(d)) / 2, y - 9, f'{d - e:.2f} pts', 9.5, MUTED, 'middle'))
    s.append('</svg>')
    return ''.join(s)

CSS = f'''
@page {{ size: Letter; margin: 0.7in 0.75in 0.8in 0.75in; }}
* {{ box-sizing: border-box; }}
html {{ -webkit-print-color-adjust: exact; print-color-adjust: exact; }}
body {{ margin: 0; font-family: "IBM Plex Sans", Arial, sans-serif; color: {INK2}; font-size: 10pt; line-height: 1.5; }}
h1, h2, h3 {{ font-family: "Host Grotesk", "IBM Plex Sans", Arial, sans-serif; color: {INK}; font-weight: 500; letter-spacing: -0.01em; line-height: 1.2; }}
h2 {{ font-size: 14pt; margin: 14pt 0 5pt; color: {EMERALD}; break-after: avoid; }}
h3 {{ font-size: 11.5pt; margin: 14pt 0 4pt; break-after: avoid; }}
p {{ margin: 0 0 8pt; }}
.cover {{ break-after: page; }}
.cover .brand {{ display: flex; align-items: center; justify-content: space-between; padding-bottom: 14pt; border-bottom: 1px solid {RULE}; }}
.cover .brand img {{ height: 46pt; }}
.cover .brand span {{ font-size: 10pt; color: {MUTED}; }}
.cover .bar {{ height: 4pt; background: linear-gradient(90deg, {EMERALD}, {COOL}); margin: 0 0 28pt; }}
.cover h1 {{ font-size: 28pt; line-height: 1.08; margin: 20pt 0 10pt; max-width: 5.8in; }}
.cover .sub {{ font-size: 13pt; color: {INK2}; max-width: 5.6in; margin-bottom: 18pt; }}
.cover .meta {{ font-size: 9.5pt; color: {MUTED}; margin-bottom: 18pt; }}
.cover .photo {{ height: 2.35in; background-size: cover; background-position: center; filter: grayscale(1) contrast(1.05); border-radius: 4pt; margin-bottom: 20pt; }}
.keys {{ display: grid; grid-template-columns: 1fr 1fr; gap: 10pt 22pt; }}
.keys div {{ border-top: 2px solid {EMERALD}; padding-top: 6pt; font-size: 9.8pt; }}
.keys b {{ display: block; color: {INK}; font-size: 10.5pt; margin-bottom: 2pt; }}
.pull {{ font-family: "Host Grotesk", Arial, sans-serif; font-size: 13pt; line-height: 1.4; color: {INK}; border-left: 3px solid {EMERALD}; padding: 2pt 0 2pt 12pt; margin: 12pt 0 14pt; }}
.stats {{ display: grid; grid-template-columns: repeat(3, 1fr); gap: 10pt; margin: 10pt 0 14pt; break-inside: avoid; }}
.stats div {{ background: {PAPER}; border: 1px solid {RULE}; border-radius: 4pt; padding: 9pt 11pt; }}
.stats b {{ display: block; font-family: "IBM Plex Sans", Arial, sans-serif; font-weight: 500; font-size: 17pt; color: {INK}; line-height: 1.1; }}
.stats span {{ font-size: 8.8pt; color: {MUTED}; }}
.box {{ background: {PAPER}; border: 1px solid {RULE}; border-radius: 4pt; padding: 7pt 11pt 0; margin: 0 0 8pt; break-inside: avoid; font-size: 9pt; line-height: 1.45; }}
.box p {{ margin-bottom: 7pt; }}
.box b.h {{ display: block; font-family: "Host Grotesk", Arial, sans-serif; font-weight: 500; font-size: 11pt; color: {INK}; margin-bottom: 4pt; }}
.col {{ padding-left: 1.75in; }}
.exhibit {{ break-inside: avoid; margin: 12pt 0 11pt -1.75in; padding-top: 8pt; border-top: 1px solid {INK}; display: grid; grid-template-columns: 1.5in 1fr; gap: 0.25in; }}
.exhibit .rail b {{ display: block; font-family: "Host Grotesk", Arial, sans-serif; font-weight: 500; font-size: 11.5pt; line-height: 1.25; color: {EMERALD}; margin-bottom: 4pt; }}
.exhibit .rail span {{ font-size: 8.5pt; color: {MUTED}; }}
.exhibit .note {{ font-size: 7.6pt; line-height: 1.4; color: {MUTED}; margin-top: 6pt; }}
ul {{ margin: 0 0 8pt; padding-left: 14pt; }} li {{ margin-bottom: 3pt; }}
.uses {{ display: grid; grid-template-columns: 1fr 1fr; gap: 8pt 16pt; margin: 8pt 0 10pt; break-inside: avoid; }}
.uses div {{ border: 1px solid {RULE}; border-radius: 4pt; padding: 8pt 10pt; font-size: 9.6pt; }}
.uses b {{ display: block; color: {INK}; margin-bottom: 2pt; }}
.small {{ font-size: 8pt; line-height: 1.45; color: {MUTED}; }}
.small b {{ color: {INK2}; }}
.endnotes {{ border-top: 1px solid {RULE}; margin-top: 16pt; padding-top: 6pt; }}
.endnotes ol {{ padding-left: 14pt; font-size: 8pt; color: {MUTED}; }}
.defs {{ columns: 2; column-gap: 20pt; font-size: 8.2pt; line-height: 1.45; }}
.defs p {{ break-inside: avoid; }}
.defs b {{ color: {INK}; display: block; }}
.pagebreak {{ break-before: page; }}
sup {{ font-size: 7pt; color: {EMERALD}; }}
'''

SRC = 'Franklin Templeton Institute, “Accessing private markets: Evergreen and drawdown funds,” April 2025'
PP = '<b>Past performance does not guarantee future results.</b>'
HYPO = 'Hypothetical results are not actual performance and do not represent any specific fund; they depend entirely on the assumptions used.'

TITLE = 'Two doors into private markets: evergreen and drawdown funds'

doc = f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><title>{TITLE}</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Host+Grotesk:wght@400;500;600&family=IBM+Plex+Sans:wght@400;500;600&display=swap">
<style>{CSS}</style></head><body>

<section class="cover">
  <div class="brand"><img src="logo.png" alt="Goodfellow Capital Markets"><span>Goodfellow Insights</span></div>
  <div class="bar"></div>
  <div class="meta">December 2026 &nbsp;&nbsp;|&nbsp;&nbsp; Private markets</div>
  <h1>Two doors into private markets: evergreen and drawdown funds</h1>
  <p class="sub">Private equity, private credit and private real estate are now open to far more investors than a decade ago. The vehicle chosen shapes how much of the money is actually invested, when it can come back, and how results should be judged.</p>
  <div class="photo" style="background-image:url('photo.jpg')"></div>
  <div class="keys">
    <div><b>A much wider door</b>Funds once limited to investors with US$5 million or more in investments now come in forms open to accredited and, in some cases, all investors.</div>
    <div><b>Two structures, two trade-offs</b>Drawdown funds call capital over several years and lock it up. Evergreen funds invest at once and offer periodic, limited liquidity.</div>
    <div><b>Different yardsticks</b>IRR, MOIC, MOCC and total return each answer a different question. A fair comparison starts with knowing which measure is in use.</div>
    <div><b>Often better together</b>Many institutions and families hold both: evergreen funds for immediate and continuing exposure, drawdown funds for commitments to specific vintages.</div>
  </div>
</section>

<h2>The individual investor arrives</h2>
<p>For most of their history, private equity, private credit and private real estate funds were sold almost entirely to pension plans, endowments, insurers and family offices. Eligibility rules and minimums measured in millions of dollars kept most individuals out. That has begun to change. By one industry estimate, the net worth of individual households, roughly US$150 trillion, now matches the scale of institutional assets worldwide,<sup>1</sup> and managers that once raised money only from institutions are now designing funds for advisors and their clients.</p>
<p>US household data show how narrow the old door was. Only about {TOP_HH:.1f}% of households hold US$5 million or more in financial assets, close to the level of investments that defines a qualified purchaser, the standard most early private market funds required. Those households hold {TOP_AS:.0f}% of household financial assets; the other {HH_SH[3]:.1f}% hold the remaining {AS_SH[3]:.0f}%.<sup>2</sup> The top tiers are also growing fastest: households with more than US$20 million are up 578% since 2011, against 9% for those below US$5 million.</p>

<div class="exhibit"><div class="cap"><b>Exhibit 1: US households and financial assets by wealth tier<sup>2</sup></b><span>As of 2023</span></div>{ex1()}
<p class="note">Tiers are defined by household financial assets. Shares of households and of financial assets are Goodfellow calculations from the published household counts and total financial assets by tier; growth is cumulative since 2011.</p></div>

<p>Wealth is rising abroad as well. Global high-net-worth wealth grew 4.7% in 2023 and the high-net-worth population 5.1%, led by North America (7.2% and 7.1%), ahead of Asia-Pacific (4.2% and 4.8%) and Europe (3.9% and 4.0%).<sup>3</sup> As access widens, advisors face a question institutions have long answered for themselves: which vehicle? This paper explains how the two main structures work, what each asks of the investor, how results should be measured and why many allocators use both.</p>

<h2>Why private markets reached the wealth channel</h2>
<p>Three forces explain most of the growth. <b>Markets:</b> in 2022 the S&amp;P 500 lost 18.1% and the Bloomberg US Aggregate Bond Index lost 13.0%,<sup>4</sup> showing investors who expected bonds to cushion stocks how closely public markets can move together under stress. <b>Products:</b> lower minimums and more flexible terms let advisors offer private markets across their client base, and continuous offering gives clients time to decide rather than a subscription deadline. <b>Managers:</b> private investing takes specialist teams, and evergreen structures let established institutional managers hold illiquid assets for the long term, often seven to ten years, while serving individual investors.</p>

<h2>Sorting out the vocabulary</h2>
<p><b>Drawdown funds</b> are the original form and still the institutional standard, usually organized as limited partnerships. An investor commits an amount; the manager calls it in stages, often over several years, as it finds investments, and returns it as they are sold. The fund has a fixed life and reports on Schedule K-1. That suits institutions with long horizons and little need for liquidity. Individuals have found it harder: many did not qualify, and those who did faced high minimums, years without access to their capital and K-1s that often arrived late or were amended.</p>
<p><b>Feeder funds</b> pool smaller investors into a drawdown fund and bring minimums down to around US$100,000, but they are still generally limited to qualified purchasers and keep the drawdown structure. <b>Evergreen</b>, or perpetual, <b>funds</b> are offered continuously rather than during a set subscription period, with lower minimums, Form 1099 reporting and redemptions at set intervals. Many are open to accredited investors, some to all investors. The group includes interval funds, tender-offer funds, non-traded business development companies (BDCs) and REITs, collective investment trusts, and UCITS and SICAV funds outside the United States. Many are registered with a regulator such as the SEC, with the disclosure and governance duties that brings, and are often called registered funds.</p>

<div class="exhibit"><div class="cap"><b>Exhibit 2: Typical minimum investment by vehicle<sup>5</sup></b><span>Logarithmic scale</span></div>{ex2()}
<p class="note">Typical minimums; they vary by fund and distributor. Logarithmic scale: each gridline is ten times the one before it.</p></div>

<div class="box"><p><b>Who qualifies.</b> Under SEC rules, an <b>accredited investor</b> generally has net worth above US$1 million excluding the primary residence, or income above US$200,000 (US$300,000 jointly) in each of the past two years. A <b>qualified purchaser</b> owns at least US$5 million in investments.<sup>6</sup></p></div>

<div class="exhibit"><div class="cap"><b>Exhibit 3: How the vehicles compare on structure<sup>7</sup></b><span>Typical features</span></div>{ex3()}
<p class="note">Features are typical and vary by fund. Interval funds must offer to repurchase shares at set intervals, usually quarterly; tender-offer funds and non-traded REITs generally offer quarterly repurchases at the board's discretion.</p></div>

<h2>How the two structures behave</h2>
<p>Choosing between the structures means weighing results against liquidity, operational burden and timing. Three features of drawdown funds shape everything else:</p>
<ul>
  <li><b>Capital is committed, then called.</b> The investor must keep cash available to meet each call when the general partner (GP) has a deal to fund.</li>
  <li><b>The fund has an end.</b> Capital is returned as investments mature and the fund then closes. Staying with the manager means committing to its next fund, with fresh due diligence.</li>
  <li><b>There is no early exit.</b> Capital comes back only as assets are realized.</li>
</ul>
<p>Evergreen funds were built to remove that friction. Money is invested when it is subscribed, so the portfolio has its intended exposure from the start; sale proceeds are reinvested; and investors can ask to redeem at set intervals, usually quarterly and subject to limits. A new evergreen investor also buys into an existing portfolio, which reduces blind-pool risk and spreads exposure across market cycles. A drawdown investor takes more blind-pool risk but gets exposure to one vintage's conditions without inheriting legacy assets.</p>

<p>Evergreen convenience has costs of its own. To meet redemptions, many evergreen funds keep part of their assets in cash or liquid credit, which can dilute returns. Their liquidity is also conditional: repurchases are usually capped at a set share of the fund, and when requests are heavy, investors may get back only part of what they ask for. A drawdown fund avoids both by asking for patience instead.</p>

<div class="exhibit"><div class="cap"><b>Exhibit 4: How capital moves through each structure<sup>8</sup></b><span>Stylized; not to scale</span></div>{ex4()}
<p class="note">For illustration only. The drawdown shape is stylized and does not represent any actual fund; the length of each period and the pace of calls and distributions vary. Evergreen redemptions may be limited, prorated or suspended.</p></div>

<h2>Measuring results: different structures, different yardsticks</h2>
<p>Private market funds are usually judged on the internal rate of return (IRR) and the multiple on invested capital (MOIC), not a single total return. <b>IRR</b>, the measure GPs and institutions use most, reflects the size and timing of every cash flow, so it measures the return on capital actually put to work. <b>MOIC</b> is total value returned divided by the amount invested: US$200 invested and US$300 returned is 1.5x. It ignores any commitment the manager never called. The <b>multiple on committed capital (MOCC)</b> divides value returned by the full commitment, so it rewards putting all of an investor's commitment to work.</p>

<p>By MOIC, Fund A looks stronger, yet Fund B made US$20 more and has the higher MOCC because it invested the whole commitment. Neither multiple says anything about time: 1.7x over four years is very different from 1.7x over twelve. Drawdown funds, driven by cash flows, report IRR. Evergreen funds are priced on net asset value (NAV) and report <b>total return</b>, the annualized gain including income and changes in value.</p>

<div class="exhibit"><div class="cap"><b>Exhibit 5: Two hypothetical drawdown funds<sup>9</sup></b><span>Illustrative only</span></div>{ex5()}
<p class="note">For illustration only; not based on any actual fund. Gain is returned minus drawn capital; MOIC is returned ÷ drawn capital; MOCC is returned ÷ committed capital.</p></div>

<h2>Time in the market: the exposure gap</h2>
<p>An evergreen fund may aim to keep 85% to 90% of its assets in private investments at all times. A single drawdown commitment ramps up as capital is called and runs off as investments are sold; in one hypothetical example, private assets average only 40% to 45% of the investment over ten years.<sup>10</sup> Institutions manage this with a pacing plan of calls, distributions and new commitments that keeps the allocation near target. A hypothetical model of US$100 placed in each structure over ten years shows what the gap can mean.</p>

<div class="exhibit"><div class="cap"><b>Exhibit 6: Exposure and outcome over ten years, hypothetical<sup>10</sup></b><span>US$100 in each structure</span></div>{ex6()}
<p class="note">Hypothetical. Panel A shows the stated exposure ranges; Panel B shows year-10 values only. Main assumptions: 15% cash drag for the evergreen fund; a single US$100 drawdown commitment with no follow-on funds, a ten-year fund life and a four-year investment period; capital not invested in private assets earning 2.8% a year (evergreen) or 6.7% a year in a 60/40 portfolio (drawdown). Full assumptions in endnote 10. {HYPO} {PP}</p></div>

<div class="exhibit"><div class="cap"><b>Exhibit 7: Net IRR required to reach the same multiple<sup>10</sup></b><span>Hypothetical</span></div>{ex7()}
<p class="note">Hypothetical. Net IRR each structure needs to reach the target multiple under the assumptions in endnote 10. Gaps in percentage points are Goodfellow calculations. {HYPO} {PP}</p></div>

<p>The same model shows the rate of return each structure needs for the same multiple (Exhibit 7). Evergreen money is invested from the start and recycled, so it can reach a given MOIC at a lower IRR; drawdown capital is at work for a shorter time and must earn more. A higher IRR on a drawdown fund is therefore not, by itself, evidence of a better investment. The evergreen investor holds more exposure for longer; the drawdown investor may earn more on each dollar invested but takes years to become fully invested. A fair comparison accounts for how much capital was working, and for how long.</p>

<h2>Using both</h2>
<p>Institutions and family offices increasingly hold both. An evergreen fund gives immediate exposure while drawdown commitments are being called and keeps the allocation on target as drawdown funds pay out; drawdown funds give access to managers and vintages that may not exist in evergreen form. Families often split along eligibility lines, with children and trusts below qualified purchaser thresholds using evergreen funds and larger pools committing to drawdown funds. For advisors, evergreen funds are usually simpler to run: lower minimums, no calls or distributions to manage, and no subscription deadline. The right mix depends on the investor's eligibility, the size of the portfolio relative to fund minimums, how much cash must stay available for calls or other needs, and the time horizon and administrative capacity the investor brings.</p>
</div>
<p>We think a combined allocation can be an efficient way to build and keep private markets exposure, provided each part is sized to the investor's liquidity needs and eligibility.</p>

<h2>Risks to weigh</h2>
<ul>
  <li><b>Illiquidity.</b> Drawdown funds offer no redemptions before the end of their term. Evergreen repurchases are limited and can be prorated or suspended; interval funds, for example, repurchase between 5% and 25% of outstanding shares at each interval.<sup>11</sup></li>
  <li><b>Valuation.</b> Private assets are valued by appraisal or models; reported NAVs may lag markets and understate volatility.</li>
  <li><b>Capital calls and blind pools.</b> Missing a call can bring penalties, including loss of part of an interest. Drawdown investors commit before investments are chosen, and results vary widely by vintage.</li>
  <li><b>Fees, leverage and cash drag.</b> Private funds can charge more than public funds and may use leverage; cash held for redemptions can reduce returns.</li>
  <li><b>Manager, tax and reporting risk.</b> Outcomes depend heavily on the manager, and dispersion is wide. K-1s can arrive late and be amended.</li>
</ul>

<h3>How Goodfellow can help</h3>
<p>Goodfellow Capital Markets works with sponsors and investors across the private markets: helping sponsors raise capital and distribute private offerings, arranging real estate capital and advising on 1031 exchanges. Our registered representatives, through MIT Associates, LLC, can discuss with eligible investors how a private offering's structure, liquidity terms and eligibility requirements fit their circumstances. Contact our team at (657) 831-3559 or info@goodfellowcm.com.</p>

<div class="endnotes"><ol>
  <li>CAIA Association (UniFi by CAIA), “Crossing the Threshold,” June 2024, as cited in {SRC}.</li>
  <li>Household counts, growth since 2011 and total financial assets by wealth tier: Cerulli Associates, Federal Reserve and US Census Bureau, data as of 2023, as published in {SRC}. Shares of households and of financial assets are Goodfellow Capital Markets calculations from those figures. Exhibit 1 is a Goodfellow chart of these data.</li>
  <li>Capgemini, World Wealth Report 2024, data for 2023, as cited in {SRC}.</li>
  <li>S&amp;P Dow Jones Indices, S&amp;P 500 Total Return Index, calendar year 2022; Bloomberg US Aggregate Bond Index, calendar year 2022.</li>
  <li>Typical minimum investments: {SRC}. Exhibit 2 is a Goodfellow chart of these ranges.</li>
  <li>US Securities and Exchange Commission: Rule 501(a) of Regulation D under the Securities Act of 1933 (accredited investor); Section 2(a)(51) of the Investment Company Act of 1940 (qualified purchaser).</li>
  <li>Structural features: Goodfellow Capital Markets, adapted from {SRC}, which cites the Investment Company Institute, “Interval Funds: Operational Challenges and the Industry's Way Forward,” and the Interval Fund Tracker 2021.</li>
  <li>Goodfellow Capital Markets illustration, based on the comparison of evergreen and drawdown funds in {SRC}.</li>
  <li>Hypothetical example from {SRC} (analysis by Franklin Templeton), redrawn by Goodfellow Capital Markets.</li>
  <li>Exposure ranges, year-10 values and required IRRs: hypothetical analysis by Franklin Templeton in {SRC}, redrawn by Goodfellow Capital Markets. Assumptions as published: the evergreen fund earns the time-weighted annualized return a fully funded investment needs to reach the target multiple with continuous reinvestment, with 15% cash drag and uninvested capital earning 2.8% a year in liquid credit, cash and Treasuries, based on the J.P. Morgan Global Cash 3-month Index. The drawdown investment is a one-time US$100 commitment in year 0 with no follow-on commitments; the study states that drawn capital is held in a 60/40 portfolio of global equities and bonds returning 6.7% a year (we read this as capital not yet invested in the fund), using 8% for bonds and 4.7% for equities as stated, based on long-term returns of the MSCI World Index and Bloomberg Global Aggregate Index since 1990. Fund life is ten years with a four-year investment period; capital calls follow a set schedule and distributions follow the Takahashi-Alexander model with a bow parameter of 2. IRR is the net return required to reach the target MOIC.</li>
  <li>US Securities and Exchange Commission, Rule 23c-3 under the Investment Company Act of 1940.</li>
</ol></div>

<section class="pagebreak">
<h2>Key terms</h2>
<div class="defs">
<p><b>Blind-pool risk</b>The risk of committing money to a fund before its investments have been chosen.</p>
<p><b>Capital call</b>A notice from a drawdown fund's manager asking investors to send part of their commitment so it can be invested.</p>
<p><b>Cash drag</b>The drag on returns from holding cash or liquid assets, for example to meet redemptions, rather than the target investments.</p>
<p><b>Harvest period</b>The later years of a drawdown fund, when the manager works to increase the value of investments and then sells them and returns capital.</p>
<p><b>Internal rate of return (IRR)</b>The annualized rate at which the present value of all of an investment's cash flows equals zero. It reflects both the size and the timing of the flows.</p>
<p><b>Multiple on committed capital (MOCC)</b>Total value returned divided by the total amount the investor committed, whether or not all of it was called.</p>
<p><b>Multiple on invested capital (MOIC)</b>Total value returned divided by the amount actually invested.</p>
<p><b>Net asset value (NAV)</b>The value of a fund's assets minus its liabilities, usually expressed per share. Evergreen funds issue and redeem shares at NAV.</p>
<p><b>Takahashi-Alexander model</b>A widely used model, developed at the Yale endowment, for projecting a private fund's capital calls, distributions and value over its life. Its bow parameter controls how distributions are spread over time.</p>
<p><b>Total return</b>The change in an investment's value over a period, including income, usually stated as an annual rate.</p>
<p><b>Vintage</b>The year a fund begins investing. Market conditions at the time can lead to large differences between vintages.</p>
<p><b>Bloomberg Global Aggregate Index</b>A broad measure of investment-grade fixed-rate debt from developed and emerging-market issuers in many currencies.</p>
<p><b>MSCI World Index</b>A market-capitalization-weighted index of large and mid-sized companies across developed equity markets.</p>
<p><b>J.P. Morgan Global Cash 3-month Index</b>A J.P. Morgan index of returns on three-month cash deposits, used in the cited analysis as a proxy for cash.</p>
</div>

<h2>Important information</h2>
<div class="small">
<p><b>This material is for informational and educational purposes only.</b> It is not an offer to sell or a solicitation of an offer to buy any security, and it is not investment, legal or tax advice. Any offer of securities is made only through the offering documents of the specific investment, to investors who qualify.</p>
<p><b>All investments involve risk, including possible loss of principal.</b> Alternative investments, including private equity, private credit and private real estate funds, are speculative, may be illiquid and are suitable only for investors who can bear the risk of losing their entire investment. Evergreen funds may limit, prorate or suspend redemptions, and drawdown funds generally offer no redemptions before the end of their term. Private assets are valued using estimates that may not reflect the price at which they could be sold. Diversification does not guarantee a profit or protect against loss.</p>
<p><b>Past performance does not guarantee future results.</b> Hypothetical and illustrative examples in this material are not actual results, do not represent any specific fund, and depend on assumptions that may not be realized. Index returns are shown for illustration only and cannot be invested in directly. Figures from the third parties cited in the endnotes, including Cerulli Associates, the Federal Reserve, the US Census Bureau, Capgemini, the CAIA Association, the Investment Company Institute, S&amp;P Dow Jones Indices, Bloomberg, MSCI and J.P. Morgan, are believed to be reliable but have not been independently verified, and remain the property of their owners. Opinions and estimates are as of the date of publication and may change without notice. Forward-looking statements are not guarantees and actual results may differ.</p>
<p>Securities offered through registered representatives of MIT Associates, LLC, Member FINRA/SIPC, 85 Eastview Avenue, Tiburon, CA 94920. Goodfellow Capital Markets, LLC and MIT Associates, LLC are separate, unaffiliated entities. Check the background of MIT Associates, LLC on FINRA’s BrokerCheck.</p>
<p>Goodfellow Capital Markets, 353 Lexington Avenue, 4th Floor, Ste 407, New York, NY 10016. (657) 831-3559. info@goodfellowcm.com. © 2026 Goodfellow Capital Markets, LLC.</p>
</div>
</section>
</body></html>'''

doc = re.sub(r'<div class="exhibit"><div class="cap"><b>(.*?)</b><span>(.*?)</span></div>', r'<div class="exhibit"><div class="rail"><b>\1</b><span>\2</span></div><div class="body">', doc)
doc = re.sub(r'(<p class="note">.*?</p>)</div>', r'\1</div></div>', doc, flags=re.S)
doc = doc.replace('</section>\n\n<h2>The individual investor arrives', '</section>\n<main class="col">\n<h2>The individual investor arrives', 1)
doc = doc.replace('<section class="pagebreak">', '</main>\n<section class="pagebreak">', 1)
open('paper.html', 'w', encoding='utf-8').write(doc)
print('written; top-3 tiers share of households %.2f%%, of assets %.2f%%' % (TOP_HH, TOP_AS), [round(x, 2) for x in HH_SH], [round(x, 2) for x in AS_SH])
