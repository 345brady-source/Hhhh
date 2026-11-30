# Goodfellow Insights: private credit paper.
# Original Goodfellow text and chart designs. Figures are credited to their sources in each exhibit and in the endnotes.
# Builds paper.html; render.js prints it to PDF.
import html, re

INK = '#1B2638'; INK2 = '#334155'; MUTED = '#5B6576'; RULE = '#DDE3EA'; PAPER = '#F5F7F9'
EMERALD = '#0E766C'; EMERALD_SOFT = '#D8EEEB'; TEAL = '#4F9E94'; SLATE = '#64748B'; SLATE_LT = '#B4BECB'; COOL = '#3B6CB0'; RED = '#B4473A'
FONT = "IBM Plex Sans, Host Grotesk, Arial, sans-serif"

def t(x, y, s, size=11, fill=INK2, anchor='start', weight=400, extra=''):
    return f'<text x="{x:.1f}" y="{y:.1f}" font-size="{size}" fill="{fill}" text-anchor="{anchor}" font-weight="{weight}" font-family="{FONT}" {extra}>{html.escape(s)}</text>'

def marker(kind, x, y, col, r=5):
    if kind == 'circle':
        return f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r}" fill="{col}"/>'
    if kind == 'square':
        return f'<rect x="{x-r+0.5:.1f}" y="{y-r+0.5:.1f}" width="{2*r-1}" height="{2*r-1}" fill="{col}"/>'
    if kind == 'diamond':
        return f'<path d="M{x:.1f} {y-r-1:.1f} L{x+r+1:.1f} {y:.1f} L{x:.1f} {y+r+1:.1f} L{x-r-1:.1f} {y:.1f} Z" fill="{col}"/>'
    if kind == 'triangle':
        return f'<path d="M{x:.1f} {y-r:.1f} L{x+r:.1f} {y+r-1:.1f} L{x-r:.1f} {y+r-1:.1f} Z" fill="{col}"/>'

# ---------- Exhibit 1: global private debt AUM, 2006 to mid-2023 (line and band) ----------
# Values in US$ billions, measured from the bar geometry of the source's published chart (PitchBook data). Approximate.
YEARS1 = list(range(2006, 2024))
DRY = [85, 129, 114, 119, 124, 134, 159, 199, 209, 254, 303, 378, 418, 438, 527, 512, 487, 507]
REM = [94, 144, 189, 234, 288, 298, 313, 323, 338, 378, 433, 477, 562, 646, 766, 975, 1079, 1104]
TOT = [d + r for d, r in zip(DRY, REM)]
def r10(v): return int(round(v / 10.0) * 10)
def ex1():
    W, H = 640, 270; left, right, top, bot = 62, 548, 22, 226; hi = 1800
    sx = lambda i: left + i * (right - left) / (len(YEARS1) - 1)
    sy = lambda v: bot - v / hi * (bot - top)
    s = [f'<svg viewBox="0 0 {W} {H}" width="100%" role="img" aria-label="Global private debt assets under management rose from about 180 billion dollars in 2006 to about 1.6 trillion dollars in mid-2023">']
    for v in range(0, 1801, 400):
        y = sy(v); s.append(f'<line x1="{left}" y1="{y:.1f}" x2="{right}" y2="{y:.1f}" stroke="{SLATE if v == 0 else RULE}"/>')
        s.append(t(left - 8, y + 4, f'${v:,}B' if v else '$0', 10, MUTED, 'end'))
    tot_pts = ' '.join(f'{sx(i):.1f},{sy(v):.1f}' for i, v in enumerate(TOT))
    dry_pts = ' '.join(f'{sx(i):.1f},{sy(v):.1f}' for i, v in enumerate(DRY))
    dry_rev = ' '.join(f'{sx(i):.1f},{sy(v):.1f}' for i, v in reversed(list(enumerate(DRY))))
    s.append(f'<polygon points="{sx(0):.1f},{sy(0):.1f} {dry_pts} {sx(len(DRY)-1):.1f},{sy(0):.1f}" fill="{SLATE_LT}" opacity="0.55"/>')
    s.append(f'<polygon points="{tot_pts} {dry_rev}" fill="{EMERALD_SOFT}"/>')
    s.append(f'<polyline points="{dry_pts}" fill="none" stroke="{SLATE}" stroke-width="1.5" stroke-dasharray="4 3"/>')
    s.append(f'<polyline points="{tot_pts}" fill="none" stroke="{EMERALD}" stroke-width="2.2"/>')
    for i, v in enumerate(TOT):
        s.append(marker('circle', sx(i), sy(v), EMERALD, 3))
    for i, v in enumerate(DRY):
        s.append(marker('square', sx(i), sy(v), SLATE, 2.5))
    for i, yr in enumerate(YEARS1):
        if yr % 2 == 0 and yr <= 2020:
            s.append(t(sx(i), bot + 16, str(yr), 10, MUTED, 'middle'))
    s.append(t(sx(len(YEARS1) - 1), bot + 16, '2023*', 10, MUTED, 'middle'))
    for i in (2, 9):
        s.append(t(sx(i), sy(TOT[i]) - 9, f'≈${r10(TOT[i]):,}B', 10.5, INK, 'middle', 600))
    s.append(t(sx(14) - 7, sy(TOT[14]) - 3, f'≈${r10(TOT[14]):,}B', 10.5, INK, 'end', 600))
    n = len(YEARS1) - 1
    s.append(t(sx(n) + 9, sy(TOT[n]) + 4, f'≈${r10(TOT[n]):,}B', 10.5, INK, 'start', 600))
    s.append(t(sx(n) + 9, sy(TOT[n]) + 18, 'total', 10, MUTED))
    s.append(t(sx(n) + 9, sy(DRY[n]) + 4, f'≈${r10(DRY[n]):,}B', 10.5, INK2, 'start', 600))
    s.append(t(sx(n) + 9, sy(DRY[n]) + 18, 'dry powder', 10, MUTED))
    s.append(t(sx(15.2), sy(900), 'Capital invested', 11, EMERALD, 'middle', 600))
    s.append(t(sx(15.2), sy(900) + 14, '(remaining value)', 10, EMERALD, 'middle'))
    s.append(t(sx(15.4), sy(170), 'Dry powder', 11, INK, 'middle', 600))
    s.append('</svg>')
    return ''.join(s)

# ---------- Exhibit 2: capital raised by region, 2008 to 2023 (multi-line) ----------
# US$ billions, measured from the source's stacked-column chart (PitchBook data). Approximate.
YEARS2 = list(range(2008, 2024))
NA = [96.3, 24.8, 48.6, 36.7, 51.8, 73.4, 72.5, 86.2, 99.5, 128.4, 125.2, 116.1, 142.2, 185.8, 153.7, 142.2]
EU = [10.6, 6.4, 9.6, 14.7, 12.4, 22.0, 36.2, 36.2, 34.4, 56.9, 45.4, 56.4, 58.3, 93.1, 56.9, 40.4]
OTH = [2.7, 3.2, 0.0, 1.8, 10.1, 1.4, 7.8, 8.3, 14.2, 14.6, 8.7, 19.3, 8.7, 9.6, 13.8, 3.7]
def ex2():
    W, H = 640, 270; left, right, top, bot = 52, 500, 22, 228; hi = 200
    sx = lambda i: left + i * (right - left) / (len(YEARS2) - 1)
    sy = lambda v: bot - v / hi * (bot - top)
    s = [f'<svg viewBox="0 0 {W} {H}" width="100%" role="img" aria-label="Private debt capital raised by region from 2008 to 2023; North America largest every year, Europe second">']
    for v in range(0, 201, 50):
        y = sy(v); s.append(f'<line x1="{left}" y1="{y:.1f}" x2="{right}" y2="{y:.1f}" stroke="{SLATE if v == 0 else RULE}"/>')
        s.append(t(left - 8, y + 4, f'${v}B' if v else '$0', 10, MUTED, 'end'))
    for i, yr in enumerate(YEARS2):
        if yr % 3 == 2 or yr == 2023:
            s.append(t(sx(i), bot + 16, str(yr), 10, MUTED, 'middle'))
    series = [(NA, EMERALD, 'circle', '', 2.2), (EU, COOL, 'square', '', 2), (OTH, SLATE, 'triangle', ' stroke-dasharray="4 3"', 1.5)]
    for vals, col, mk, dash, sw in series:
        pts = ' '.join(f'{sx(i):.1f},{sy(v):.1f}' for i, v in enumerate(vals))
        s.append(f'<polyline points="{pts}" fill="none" stroke="{col}" stroke-width="{sw}"{dash}/>')
        for i, v in enumerate(vals):
            s.append(marker(mk, sx(i), sy(v), col, 3.2))
    n = len(YEARS2) - 1
    # point labels
    s.append(t(sx(0) + 8, sy(NA[0]) - 5, f'≈${NA[0]:.0f}B', 10.5, INK, 'start', 600))
    s.append(t(sx(13), sy(NA[13]) - 9, f'≈${NA[13]:.0f}B', 10.5, INK, 'middle', 600))
    s.append(t(sx(13), sy(EU[13]) - 9, f'≈${EU[13]:.0f}B', 10.5, INK, 'middle', 600))
    # end labels
    for vals, col, name, dy in [(NA, EMERALD, 'North America', 0), (EU, COOL, 'Europe', -4), (OTH, SLATE, 'All other regions', 2)]:
        y = sy(vals[n]) + 4 + dy
        s.append(t(sx(n) + 10, y, f'≈${vals[n]:.0f}B', 10.5, INK, 'start', 600))
        s.append(t(sx(n) + 50, y, name, 10.5, col, 'start', 600))
    s.append('</svg>')
    return ''.join(s)

# ---------- Exhibit 3: order of repayment, drawn as a descending staircase ----------
def ex3():
    W, H = 640, 212
    steps = [('Senior debt', EMERALD, '#FFFFFF', ['Secured; first claim on', 'cash flow and assets']),
             ('Subordinated debt', TEAL, '#FFFFFF', ['Repaid after senior debt;', 'paid a higher yield']),
             ('Preferred equity', SLATE, '#FFFFFF', ['Not a loan; ranks ahead', 'of common shareholders']),
             ('Common equity', '#C9D2DD', INK, ['Owns what is left: first', 'to lose, keeps the upside'])]
    s = [f'<svg viewBox="0 0 {W} {H}" width="100%" role="img" aria-label="Order of repayment: senior debt first, then subordinated debt, preferred equity and common equity last">']
    s.append(t(8, 14, 'Paid first · lower risk', 10.5, INK, 'start', 600))
    s.append(t(W - 8, 14, 'Paid last · higher risk', 10.5, INK, 'end', 600))
    s.append(f'<line x1="150" y1="10" x2="{W-150}" y2="10" stroke="{SLATE}" stroke-width="1.2"/>')
    s.append(f'<path d="M{W-156} 6 L{W-148} 10 L{W-156} 14" fill="none" stroke="{SLATE}" stroke-width="1.2"/>')
    sw, gap, sh, drop = 140, 18, 40, 34
    for i, (name, col, tc, desc) in enumerate(steps):
        x = 8 + i * (sw + gap); y = 34 + i * drop
        s.append(f'<rect x="{x}" y="{y}" width="{sw}" height="{sh}" rx="3" fill="{col}"/>')
        s.append(t(x + 10, y + 25, name, 12, tc, 'start', 600))
        for j, ln in enumerate(desc):
            s.append(t(x + 2, y + sh + 17 + j * 14, ln, 10.2, INK2))
        if i < 3:
            x1 = x + sw; y1 = y + sh / 2; x2 = x + sw + gap + 14; y2 = y + drop - 2
            s.append(f'<path d="M{x1+2:.1f} {y1:.1f} Q{x2:.1f} {y1:.1f} {x2:.1f} {y2:.1f}" fill="none" stroke="{SLATE}" stroke-width="1.2"/>')
            s.append(f'<path d="M{x2-4:.1f} {y2-6:.1f} L{x2:.1f} {y2:.1f} L{x2+4:.1f} {y2-6:.1f}" fill="none" stroke="{SLATE}" stroke-width="1.2"/>')
    s.append('</svg>')
    return ''.join(s)

# ---------- Exhibit 4: relative risk and return of the main strategies (dot ratings) ----------
def ex4():
    W, H = 640, 184
    rows = [('Direct lending', 1, 1, ['Senior secured: first lien', 'or unitranche'], ['Contractual interest,', 'mostly floating rate']),
            ('Mezzanine', 2, 2, ['Subordinated, usually', 'unsecured'], ['Higher coupon, often with', 'an equity kicker']),
            ('Distressed credit', 3, 3, ['Debt of companies under', 'financial strain'], ['Recovery, restructuring', 'or sale of the borrower'])]
    cx = [0, 150, 236, 336, 492]
    s = [f'<svg viewBox="0 0 {W} {H}" width="100%" role="img" aria-label="Relative risk and return: direct lending lowest, mezzanine in the middle, distressed credit highest">']
    for x, h in zip(cx, ['Strategy', 'Relative risk', 'Return potential', 'Position in the capital structure', 'Main source of return']):
        s.append(t(x, 14, h, 10, MUTED, 'start', 600))
    s.append(f'<line x1="0" y1="22" x2="{W}" y2="22" stroke="{INK}" stroke-width="1"/>')
    for i, (name, rk, rt, pos, drv) in enumerate(rows):
        y = 26 + i * 52
        if i: s.append(f'<line x1="0" y1="{y}" x2="{W}" y2="{y}" stroke="{RULE}"/>')
        s.append(t(cx[0], y + 30, name, 12, INK, 'start', 600))
        for k, score in ((1, rk), (2, rt)):
            for d in range(3):
                x = cx[k] + 7 + d * 18; yy = y + 26
                if d < score: s.append(f'<circle cx="{x}" cy="{yy}" r="6" fill="{EMERALD}"/>')
                else: s.append(f'<circle cx="{x}" cy="{yy}" r="5.4" fill="none" stroke="{SLATE_LT}" stroke-width="1.2"/>')
        for j, ln in enumerate(pos): s.append(t(cx[3], y + 22 + j * 14, ln, 10.5, INK2))
        for j, ln in enumerate(drv): s.append(t(cx[4], y + 22 + j * 14, ln, 10.5, INK2))
    s.append(f'<line x1="0" y1="{26+3*52}" x2="{W}" y2="{26+3*52}" stroke="{RULE}"/>')
    s.append('</svg>')
    return ''.join(s)

# ---------- Exhibit 5: annualized returns, dot plot ----------
PERIODS = ['3 years', '5 years', '10 years']
PC = [10.4, 9.1, 8.8]; HY = [2.0, 5.4, 4.6]; AGG = [-3.3, 1.1, 1.8]
def ex5():
    W, H = 640, 192; left, right = 92, 612; lo, hi = -4, 12
    sx = lambda v: left + (v - lo) / (hi - lo) * (right - left)
    top = 58; rowh = 46
    s = [f'<svg viewBox="0 0 {W} {H}" width="100%" role="img" aria-label="Annualized returns over 3, 5 and 10 years: private credit ahead of US high yield and US aggregate bonds in each period">']
    lx = left
    for kind, col, name in [('circle', EMERALD, 'Private credit'), ('square', COOL, 'US high yield bonds'), ('diamond', SLATE, 'US aggregate bonds')]:
        s.append(marker(kind, lx + 5, 12, col, 5)); s.append(t(lx + 15, 16, name, 10.5, INK2))
        lx += 15 + len(name) * 6.2 + 28
    for v in range(-4, 13, 4):
        x = sx(v); s.append(f'<line x1="{x:.1f}" y1="{top-22}" x2="{x:.1f}" y2="{top+rowh*2+18}" stroke="{SLATE if v == 0 else RULE}"/>')
        s.append(t(x, top + rowh * 2 + 34, f'{v}%', 10, MUTED, 'middle'))
    for i, p in enumerate(PERIODS):
        y = top + i * rowh
        s.append(t(left - 14, y + 4, p, 11.5, INK, 'end', 600))
        vals = [PC[i], HY[i], AGG[i]]
        s.append(f'<line x1="{sx(min(vals)):.1f}" y1="{y}" x2="{sx(max(vals)):.1f}" y2="{y}" stroke="{SLATE_LT}" stroke-width="2"/>')
        for v, kind, col in [(AGG[i], 'diamond', SLATE), (HY[i], 'square', COOL), (PC[i], 'circle', EMERALD)]:
            s.append(marker(kind, sx(v), y, col, 6))
            s.append(t(sx(v), y - 11, f'{v:.1f}%', 10.5, INK, 'middle', 600 if kind == 'circle' else 400))
    s.append('</svg>')
    return ''.join(s)

# ---------- Exhibit 6: return and volatility side by side (paired bars, one shared scale) ----------
RISK = [('Private credit', 'Cliffwater Direct Lending Index', 8.9, 2.9), ('US bonds', 'Bloomberg US Aggregate Index', 1.3, 5.3)]
def ex6():
    W, H = 640, 150; mid = W / 2; gap = 150; top = 38; rowh = 50
    scale = (mid - gap / 2 - 56) / 10.0
    s = [f'<svg viewBox="0 0 {W} {H}" width="100%" role="img" aria-label="Ten-year annualized return and volatility: private credit about 8.9 percent return with 2.9 percent volatility; US bonds about 1.3 percent return with 5.3 percent volatility">']
    s.append(t(mid - gap / 2 - 4, 16, 'Annualized return', 11, INK, 'end', 600))
    s.append(t(mid + gap / 2 + 4, 16, 'Annualized volatility', 11, INK, 'start', 600))
    for i, (name, idx, r, v) in enumerate(RISK):
        y = top + i * rowh; hl = i == 0
        s.append(t(mid, y + 12, name, 11.5, INK, 'middle', 600))
        s.append(t(mid, y + 27, idx, 9.2, MUTED, 'middle'))
        w = r * scale
        s.append(f'<rect x="{mid-gap/2-w:.1f}" y="{y+5}" width="{w:.1f}" height="20" fill="{EMERALD if hl else SLATE}"/>')
        s.append(t(mid - gap / 2 - w - 6, y + 20, f'≈{r:.1f}%', 10.5, INK, 'end', 600))
        w2 = v * scale
        s.append(f'<rect x="{mid+gap/2:.1f}" y="{y+5}" width="{w2:.1f}" height="20" fill="{EMERALD_SOFT if hl else SLATE_LT}"' + (f' stroke="{EMERALD}"' if hl else '') + '/>')
        s.append(t(mid + gap / 2 + w2 + 6, y + 20, f'≈{v:.1f}%', 10.5, INK, 'start', 600))
    s.append(f'<line x1="{mid-gap/2}" y1="{top-4}" x2="{mid-gap/2}" y2="{top+rowh*2-14}" stroke="{SLATE}"/>')
    s.append(f'<line x1="{mid+gap/2}" y1="{top-4}" x2="{mid+gap/2}" y2="{top+rowh*2-14}" stroke="{SLATE}"/>')
    s.append(t(mid, H - 4, 'Both panels drawn to the same scale', 9.5, MUTED, 'middle'))
    s.append('</svg>')
    return ''.join(s)

# ---------- Exhibit 7: income by asset class (sorted horizontal bars) ----------
YIELDS = [('Private credit', 'Current yield, Dec. 31, 2023', 11.97, True),
          ('Private real estate', '10-year average income return', 4.19, False),
          ('US investment-grade bonds', '10-year average yield to maturity', 2.67, False),
          ('US large-cap stocks', '10-year average dividend yield', 1.84, False)]
def ex7():
    W, H = 640, 200; left = 214; right = W - 70; hi = 14
    sx = lambda v: left + v / hi * (right - left)
    top = 10; rowh = 44
    s = [f'<svg viewBox="0 0 {W} {H}" width="100%" role="img" aria-label="Yields: private credit 11.97 percent, private real estate 4.19, US investment-grade bonds 2.67, US large-cap stocks 1.84">']
    for v in range(0, 15, 2):
        x = sx(v); s.append(f'<line x1="{x:.1f}" y1="{top}" x2="{x:.1f}" y2="{top+rowh*4}" stroke="{SLATE if v == 0 else RULE}"/>')
        s.append(t(x, top + rowh * 4 + 15, f'{v}%', 10, MUTED, 'middle'))
    for i, (name, basis, v, hl) in enumerate(YIELDS):
        y = top + i * rowh
        s.append(t(left - 12, y + 19, name, 11.5, INK, 'end', 600))
        s.append(t(left - 12, y + 33, basis, 9.5, MUTED, 'end'))
        s.append(f'<rect x="{sx(0):.1f}" y="{y+10}" width="{sx(v)-sx(0):.1f}" height="22" fill="{EMERALD if hl else SLATE}"/>')
        s.append(t(sx(v) + 7, y + 26, f'{v:.2f}%', 11, INK, 'start', 600))
    s.append('</svg>')
    return ''.join(s)

# ---------- Exhibit 8: liquidity and access spectrum (plus comparison cards in HTML) ----------
def ex8():
    W, H = 640, 112; left, right = 70, 570; ay = 62
    s = [f'<svg viewBox="0 0 {W} {H}" width="100%" role="img" aria-label="Spectrum from mutual funds with daily liquidity, through registered funds with quarterly liquidity, to traditional private funds locked up for ten years or more">']
    s.append(t(0, 14, 'More liquid · lower minimums · open to more investors', 10.5, INK2, 'start', 600))
    s.append(t(W, 14, 'Less liquid · higher minimums · restricted', 10.5, INK2, 'end', 600))
    s.append(f'<defs><linearGradient id="lq" x1="0" x2="1"><stop offset="0" stop-color="{EMERALD_SOFT}"/><stop offset="1" stop-color="{SLATE}"/></linearGradient></defs>')
    s.append(f'<rect x="{left-40}" y="{ay-5}" width="{right-left+80}" height="10" rx="5" fill="url(#lq)"/>')
    pts = [(left, 'Mutual funds', 'Daily'), ((left + right) / 2, 'Registered funds', 'Quarterly repurchase offers*'), (right, 'Traditional private funds', 'Locked up 10+ years')]
    for x, name, liq in pts:
        s.append(f'<circle cx="{x:.1f}" cy="{ay}" r="8" fill="#FFFFFF" stroke="{INK}" stroke-width="1.6"/>')
        s.append(t(x, ay - 17, name, 11.5, INK, 'middle', 600))
        s.append(t(x, ay + 26, liq, 10.5, INK2, 'middle'))
    s.append('</svg>')
    return ''.join(s)

CARDS = [
    ('Mutual funds', [('Who can invest', 'All investors'),
                      ('What they hold', 'Mainly public; illiquid holdings capped at 15% of net assets<sup>15</sup>'),
                      ('Typical minimum', '$1,000–$5,000'),
                      ('Offered continuously', 'Yes'), ('Valued', 'Daily'),
                      ('Tax reporting', 'Form 1099'), ('Capital calls', 'No'), ('Liquidity', 'Daily')]),
    ('Registered funds<span>Interval funds, tender-offer funds, non-traded BDCs</span>',
                     [('Who can invest', 'All investors; some funds limited to accredited investors'),
                      ('What they hold', 'Public and private investments'),
                      ('Typical minimum', '$2,500–$25,000'),
                      ('Offered continuously', 'Yes'), ('Valued', 'Regularly; daily per the source, but varies by fund'),
                      ('Tax reporting', 'Form 1099'), ('Capital calls', 'No; invested up front'), ('Liquidity', 'Repurchase offers, typically quarterly*')]),
    ('Traditional private funds', [('Who can invest', 'Qualified purchasers'),
                      ('What they hold', 'Private investments'),
                      ('Typical minimum', '$1 million–$10 million'),
                      ('Offered continuously', 'No'), ('Valued', 'Periodically, not daily'),
                      ('Tax reporting', 'Schedule K-1'), ('Capital calls', 'Yes'), ('Liquidity', '10+ year lock-up; early exit unavailable or costly')]),
]
def cards():
    out = ['<div class="cards">']
    for title, rows in CARDS:
        out.append(f'<div class="card"><h4>{title}</h4><dl>')
        for k, v in rows:
            out.append(f'<dt>{k}</dt><dd>{v}</dd>')
        out.append('</dl></div>')
    out.append('</div>')
    return ''.join(out)

CSS = f'''
@page {{ size: Letter; margin: 0.7in 0.75in 0.8in 0.75in; }}
* {{ box-sizing: border-box; }}
html {{ -webkit-print-color-adjust: exact; print-color-adjust: exact; }}
body {{ margin: 0; font-family: "IBM Plex Sans", Arial, sans-serif; color: {INK2}; font-size: 10pt; line-height: 1.5; }}
h1, h2, h3, h4 {{ font-family: "Host Grotesk", "IBM Plex Sans", Arial, sans-serif; color: {INK}; font-weight: 500; letter-spacing: -0.01em; }}
h2 {{ font-size: 14pt; margin: 16pt 0 5pt; color: {EMERALD}; break-after: avoid; }}
h3 {{ font-size: 11.5pt; margin: 13pt 0 4pt; break-after: avoid; }}
p {{ margin: 0 0 8pt; }}
.cover {{ break-after: page; }}
.cover .brand {{ display: flex; align-items: center; justify-content: space-between; padding-bottom: 14pt; border-bottom: 1px solid {RULE}; }}
.cover .brand img {{ height: 46pt; }}
.cover .brand span {{ font-size: 10pt; color: {MUTED}; }}
.cover .bar {{ height: 4pt; background: linear-gradient(90deg, {EMERALD}, {COOL}); margin: 0 0 28pt; }}
.cover h1 {{ font-size: 28pt; line-height: 1.08; margin: 20pt 0 10pt; max-width: 5.9in; }}
.cover .sub {{ font-size: 13pt; color: {INK2}; max-width: 5.5in; margin-bottom: 18pt; }}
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
.col {{ padding-left: 1.75in; }}
.exhibit {{ break-inside: avoid; margin: 12pt 0 14pt -1.75in; padding-top: 8pt; border-top: 1px solid {INK}; display: grid; grid-template-columns: 1.5in 1fr; gap: 0.25in; }}
.exhibit .rail b {{ display: block; font-family: "Host Grotesk", Arial, sans-serif; font-weight: 500; font-size: 11.5pt; line-height: 1.25; color: {EMERALD}; margin-bottom: 4pt; }}
.exhibit .rail span {{ font-size: 8.5pt; color: {MUTED}; }}
.exhibit .note {{ font-size: 7.6pt; line-height: 1.4; color: {MUTED}; margin-top: 6pt; }}
.cards {{ display: grid; grid-template-columns: repeat(3, 1fr); gap: 8pt; margin-top: 8pt; }}
.card {{ border: 1px solid {RULE}; border-top: 3px solid {EMERALD}; border-radius: 3pt; padding: 6pt 8pt 4pt; background: {PAPER}; }}
.card h4 {{ font-size: 10pt; margin: 0 0 4pt; line-height: 1.25; min-height: 34pt; }}
.card h4 span {{ display: block; line-height: 1.3; margin-top: 2pt; font-family: "IBM Plex Sans", Arial, sans-serif; font-size: 7.6pt; color: {MUTED}; font-weight: 400; letter-spacing: 0; }}
.card dl {{ margin: 0; font-size: 8pt; line-height: 1.35; }}
.card dt {{ color: {MUTED}; font-size: 7.2pt; text-transform: uppercase; letter-spacing: 0.04em; margin-top: 4pt; }}
.card dd {{ margin: 0; color: {INK}; }}
ul {{ margin: 0 0 8pt; padding-left: 14pt; }} li {{ margin-bottom: 4pt; }}
.uses {{ display: grid; grid-template-columns: 1fr 1fr; gap: 8pt 16pt; margin: 8pt 0 12pt; break-inside: avoid; }}
.uses div {{ border: 1px solid {RULE}; border-radius: 4pt; padding: 6pt 9pt; font-size: 9pt; line-height: 1.4; }}
.uses b {{ display: block; color: {INK}; margin-bottom: 2pt; }}
.small {{ font-size: 7.6pt; line-height: 1.42; color: {MUTED}; }}
.small p {{ margin-bottom: 5pt; }}
.small b {{ color: {INK2}; }}
.endnotes {{ border-top: 1px solid {RULE}; margin-top: 16pt; padding-top: 6pt; }}
.endnotes ol {{ padding-left: 14pt; font-size: 7.4pt; line-height: 1.4; color: {MUTED}; columns: 2; column-gap: 18pt; margin: 0; }}
.endnotes li {{ margin-bottom: 2pt; break-inside: avoid; }}
.defs {{ columns: 3; column-gap: 16pt; font-size: 7.6pt; line-height: 1.4; }}
.defs p {{ margin-bottom: 6pt; }}
.defs p {{ break-inside: avoid; }}
.defs b {{ color: {INK}; display: block; }}
.pagebreak {{ break-before: auto; margin-top: 18pt; }}
.defs {{ break-inside: avoid; }}
.keep {{ break-inside: avoid; }}
sup {{ font-size: 7pt; color: {EMERALD}; line-height: 0; }}
'''

SRC = 'Franklin Templeton Institute, “Private credit: Opportunities in today’s market environment,” April 2024'
PB = 'PitchBook, <i>2023 Annual Global Private Market Fundraising Report</i>'
APPROX = ('Values are approximate (≈), read from the source chart: it has no data labels, so the figures were measured from its bar heights against its axis and rounded. '
          'They may differ from the underlying data.')
PAST = '<b>Past performance does not guarantee future results.</b>'

doc = f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Beyond the bank loan: where private credit fits in a portfolio</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Host+Grotesk:wght@400;500;600&family=IBM+Plex+Sans:wght@400;500;600&display=swap">
<style>{CSS}</style></head><body>

<section class="cover">
  <div class="brand"><img src="logo.png" alt="Goodfellow Capital Markets"><span>Goodfellow Insights</span></div>
  <div class="bar"></div>
  <div class="meta">September 2026 &nbsp;&nbsp;|&nbsp;&nbsp; Private markets</div>
  <h1>Beyond the bank loan: where private credit fits in a portfolio</h1>
  <p class="sub">Over two decades, lending to mid-sized companies has moved from banks to private funds. What private credit is, what it has delivered against public bonds, what it costs investors in liquidity and risk, and how individuals can now gain access.</p>
  <div class="photo" style="background-image:url('photo.jpg')"></div>
  <div class="keys">
    <div><b>A market built outside the banks</b>Global private debt assets grew from about US$300 billion in 2008 to more than US$1.6 trillion by mid-2023.</div>
    <div><b>Paid for illiquidity</b>In the ten years to 2023, a widely used direct lending index returned 8.8% a year before fees, against 4.6% for US high yield and 1.8% for US investment-grade bonds.</div>
    <div><b>Income tied to rates</b>Most private loans pay floating rates, so income rose sharply in 2022 and 2023. It falls again when rates are cut.</div>
    <div><b>Real trade-offs</b>Illiquidity, below-investment-grade borrowers, smoothed valuations and fees all need to be weighed, along with the choice of vehicle.</div>
  </div>
</section>

<h2>Why investors are looking past stocks and bonds</h2>
<p>For decades, the default portfolio for many individual investors has been some version of 60% stocks and 40% bonds. The mix still has a place, but recent years have pushed investors and their advisors to ask more of it: income that does not depend on bond yields alone, returns that do not simply track the stock market, some protection when markets fall, and some defence against inflation.</p>
<p>Private credit has become one of the most discussed answers. Put simply, it is lending done by investors other than banks. The loans are negotiated directly between a borrower and a lender, are held privately rather than traded on an exchange, and are made by asset managers and specialist funds rather than by commercial banks.</p>
<p>This paper covers how the market grew, the main kinds of private credit, what the asset class has delivered against public bonds, its risks, and the ways individuals can invest. Unless noted, figures are drawn from published industry research and the data providers it cites, and most are as of 2023.<sup>1</sup> Interest rates have changed since, and we point out where that matters.</p>

<div class="pull">Private credit is, at heart, a simple exchange: investors lend money that banks no longer want to lend, or cannot, and expect to be paid for the work involved and for tying up their capital.</div>

<h2>How lending moved away from the banks</h2>
<h3>Two decades of bank consolidation</h3>
<p>Until fairly recently, a mid-sized company that needed a loan went to a bank. The bank either kept the loan on its own balance sheet or arranged for it to be sold to investors as a traded security. Changes in regulation began to wear that model down in the 1990s. The Riegle-Neal Act of 1994 allowed banks to operate and acquire across state lines, and larger institutions bought smaller regional banks to extend their reach. In 1999 the Gramm-Leach-Bliley Act removed the Glass-Steagall barrier between commercial and investment banking, which rewarded size further.<sup>2</sup></p>
<p>As banks grew, they cut costs, including loan officers who served smaller borrowers, and lending concentrated on the largest clients. Lower and core middle-market companies found fewer lenders willing to learn their businesses.</p>
<h3>The financial crisis and after</h3>
<p>The 2008 financial crisis accelerated the shift. Under stricter regulation and capital requirements, banks pulled back from lending to small and mid-sized businesses. Non-bank lenders filled the space, often on terms that suited them, and private credit firms have since accounted for most of the growth in middle-market lending, even though private credit is still a small share of all credit outstanding worldwide.</p>
<p>Assets under management, which count both capital already lent and capital committed but not yet drawn (dry powder), rose from roughly US$300 billion in 2008 to more than US$1.6 trillion by June 2023, increasing in almost every year along the way.<sup>3</sup></p>

<div class="exhibit"><div class="cap"><b>Exhibit 1: Private debt assets under management, 2006 to mid-2023<sup>3</sup></b><span>Global, US$ billions. *2023 as of June 30, 2023</span></div>{ex1()}
<p class="note">Assets under management are total committed capital: capital invested (remaining value) plus dry powder. {APPROX}</p></div>

<h3>A decade of low rates, then a sharp reversal</h3>
<p>Low interest rates after the crisis added a second push. Central banks held rates down to support growth, and at the peak roughly US$19 trillion of debt worldwide carried negative yields.<sup>4</sup> The Federal Reserve kept its policy rate close to zero for much of the following decade. Investors who needed income moved into real estate investment trusts (REITs), master limited partnerships and dividend-paying stocks. Those holdings paid more than bonds, but they behave more like stocks, so they brought equity-market risk into the income portion of many portfolios.</p>
<p>The reversal came quickly. US consumer prices rose 9.1% in the year to June 2022, the steepest increase in more than four decades, and the Federal Reserve had begun raising rates in March of that year.<sup>5,6</sup> Because most private loans pay floating rates, their coupons rose with policy rates while fixed-rate bonds lost value. Then the failure of Silicon Valley Bank in March 2023, and concern about other regional banks, made many banks more cautious still.<sup>7</sup> For private lenders with capital to put to work, less competition from banks meant more room to negotiate on pricing, terms and covenants.</p>
<p>The same mechanism works in reverse. The Federal Reserve began cutting rates in September 2024, and floating-rate coupons reset lower as base rates fall.<sup>6</sup> The high income private credit paid in 2023 reflected that period’s rate environment. It is not a permanent feature of the asset class.</p>

<h3>A global market</h3>
<p>The growth has not been limited to the United States. North America supplied the large majority of the capital raised by private debt funds in every year from 2008 to 2023. Fundraising in Europe grew substantially after 2010, and managers raised smaller amounts in Asia, Oceania, the Middle East and Africa. Annual fundraising peaked in 2021 and eased in 2022 and 2023, in both North America and Europe.<sup>3</sup></p>

<div class="exhibit"><div class="cap"><b>Exhibit 2: Private debt capital raised each year, by region<sup>3</sup></b><span>US$ billions, 2008 to 2023. As of December 31, 2023</span></div>{ex2()}
<p class="note">“All other regions” combines Asia, Oceania, the Middle East, Africa and the rest of the world, which the source chart shows separately. {APPROX}</p></div>

<h2>The main kinds of private credit</h2>
<p>Private credit covers a wide range of risk. At one end is a new senior loan to a growing, profitable company; at the other is the debt of a business that is running short of cash. Most strategies fall into four groups.</p>
<ul>
  <li><b>Direct lending.</b> Senior secured loans to middle-market companies, either first-lien loans or unitranche loans, which combine senior and subordinated debt in one facility at a single blended rate. Direct lending is the largest and most conservative part of the market.</li>
  <li><b>Mezzanine lending.</b> Subordinated, usually unsecured loans that rank below senior debt and above equity, often used to help finance a private equity buyout. Mezzanine loans frequently carry an equity “kicker”, such as warrants or a conversion right, which gives the lender a share of the company’s upside.</li>
  <li><b>Distressed credit.</b> The debt of companies under financial strain, usually bought at a discount in the expectation of a recovery, a restructuring or a sale. Distressed investors often expect the borrower to default and plan around it.</li>
  <li><b>Specialty finance.</b> Lending against specific assets or cash flows, such as aircraft, royalties and life insurance settlements. It is a smaller but growing part of the market.</li>
</ul>

<h3>Risk and return across strategies</h3>
<p>The strategies differ in both expected return and risk. Direct lending sits lowest on both: it is senior, secured and paid mainly in contractual interest. Mezzanine sits in the middle. Distressed credit offers the highest potential return in exchange for the highest risk and the widest range of outcomes. Steady income points toward direct lending; accepting losses on some positions for larger gains on others points further along the spectrum.</p>

<div class="exhibit"><div class="cap"><b>Exhibit 3: How the main strategies compare<sup>8</sup></b><span>Relative positioning, for illustration only</span></div>{ex4()}
<p class="note">For illustration only. More filled dots mean more risk or more return potential relative to the other strategies shown. The ratings are qualitative and relative to one another; they are not measured values and do not describe any particular fund.</p></div>

<h3>Where each claim ranks</h3>
<p>What a lender recovers if the borrower gets into trouble depends on where its claim sits in the capital structure. Senior debt is repaid first. Subordinated debt, including mezzanine, comes next, and its holders receive a higher yield for standing behind the senior lenders. Preferred equity ranks ahead of common shares and also pays more than senior debt, but it is not a loan and is generally unsecured; some preferred shares can be converted into common shares at a set price, which gives holders part of the upside. Common shareholders own whatever is left once every other claim has been met. They gain the most when a company does well and lose first when it does not.</p>
<div class="exhibit"><div class="cap"><b>Exhibit 4: Who gets paid first<sup>8</sup></b><span>For illustration only</span></div>{ex3()}
<p class="note">For illustration only. Arrows show cash left after each claim is met passing to the next claim in line. Simplified; actual structures vary, and a company may have several layers within each category.</p></div>

<p>The difference shows most clearly in a default. A senior lender may recover its loan in full, while a subordinated lender to the same company may recover only a fraction. Mezzanine debt in particular faces lower recoveries and larger potential losses than more senior debt.</p>

<h2>What private credit has delivered</h2>
<p>The case for private credit rests on four claims: higher returns than comparable public debt, as payment for giving up liquidity; competitive returns for the volatility taken; high current income; and some protection when rates rise. The data below test each one, using the Cliffwater Direct Lending Index, a measure of US middle-market direct loans, to represent private credit.</p>
<p>Two cautions apply throughout. First, the index returns are gross of fees, so investors in actual funds would have earned less. Second, private loans are valued using models and appraisals rather than daily market prices. That smooths reported returns and can make private credit look less volatile than it really is.</p>

<h3>A premium for illiquidity</h3>
<p>Over three, five and ten years to the end of 2023, the direct lending index returned more than both US high yield bonds and the broad US investment-grade bond market. Over ten years it returned 8.8% a year, compared with 4.6% for high yield and 1.8% for the Bloomberg US Aggregate Index. The gap was widest over three years, a period that included the 2022 bond sell-off: 10.4% a year for direct lending, 2.0% for high yield and a loss of 3.3% a year for investment-grade bonds.<sup>9</sup> The size of this premium varies with the strategy and with market conditions, and investors should not expect it to hold at any particular level.</p>

<div class="exhibit"><div class="cap"><b>Exhibit 5: Annualized total returns, gross of fees<sup>9</sup></b><span>Periods ending December 31, 2023</span></div>{ex5()}
<p class="note">Indexes: private credit, Cliffwater Direct Lending Index; US high yield bonds, Bloomberg US Corporate High Yield Total Return Index (unhedged, USD); US aggregate bonds, Bloomberg US Aggregate Total Return Index (unhedged, USD). Total returns in US dollars, gross of fees; they do not reflect fees, expenses or sales charges. Indexes are unmanaged and cannot be invested in directly. {PAST}</p></div>

<h3>Return for the volatility taken</h3>
<p>On quarterly data over ten years, the direct lending index returned close to 9% a year with volatility under 3%, while the US aggregate bond index returned a little over 1% with volatility above 5%. Valuation smoothing means the true volatility of private loans is probably higher than reported, but the gap in returns is large either way.<sup>10</sup></p>

<div class="exhibit"><div class="cap"><b>Exhibit 6: Ten-year return and volatility<sup>10</sup></b><span>Quarterly data, 10 years ending December 31, 2023</span></div>{ex6()}
<p class="note">Indexes: private credit, Cliffwater Direct Lending Index; US bonds, Bloomberg US Aggregate Bond Total Return Index (USD). Values are approximate (≈), read from the source chart, which plots the points without data labels. These returns differ from those in Exhibit 5 for the same indexes; the source does not explain why, and the calculation method may differ. Volatility is annualized standard deviation. Indexes are unmanaged, cannot be invested in directly and do not reflect fees, expenses or sales charges. {PAST}</p></div>

<h3>Income</h3>
<p>For many investors the main attraction is income. At the end of 2023, the current yield on the direct lending index was 11.97%. Over the preceding ten years, the yield to maturity on the Bloomberg US Aggregate Index averaged 2.67%, the income return on core private real estate averaged 4.19%, and the dividend yield on the S&amp;P 500 averaged 1.84%.<sup>11</sup> The comparison is not like for like. The private credit figure is a yield at a single date, taken when short-term rates were high, while the others are ten-year averages. Even so, the difference in income is wide.</p>

<div class="exhibit"><div class="cap"><b>Exhibit 7: Yield by asset class<sup>11</sup></b><span>As of December 31, 2023. Yield measures differ; see labels</span></div>{ex7()}
<p class="note">Private credit: Cliffwater Direct Lending Index current yield as of December 31, 2023 (the source chart is titled “10-year average” but identifies this figure as the current yield). Private real estate: ten-year average income return of the NCREIF Fund Index Open End Diversified Core Equity (ODCE). US large-cap stocks: ten-year average dividend yield of the S&amp;P 500. US investment-grade bonds: ten-year average yield to maturity of the Bloomberg US Aggregate Index. Indexes are unmanaged, cannot be invested in directly and do not reflect fees, expenses or sales charges. {PAST}</p></div>

<h3>Protection when rates rise</h3>
<p>More than 80% of private credit is estimated to pay floating rates, while fixed coupons dominate the investment-grade and high yield bond markets.<sup>12</sup> When rates rise, floating-rate coupons reset higher and the loan’s price is largely unaffected, while a fixed-rate bond loses value. That is also why private credit is sometimes called a partial inflation hedge, since central banks tend to raise rates when inflation climbs.</p>

<h3>Closer to the borrower</h3>
<p>Private lenders also see far more of the borrower than public bond investors do. A buyer of a new public bond relies largely on the offering documents, public filings and the underwriter, who bears little cost if the bond later goes bad. A private lender spends an extended period on its own diligence: detailed financial statements, site visits, interviews with management and employees, accounting reviews and background checks. It negotiates the covenants and usually holds the loan until repaid, so whoever underwrites the loan also bears the loss if the judgement is wrong.</p>

<h2>Risks to weigh</h2>
<p>Private credit shares some risks with public bonds and adds others of its own.</p>
<ul>
  <li><b>Interest rates.</b> Most public corporate bonds, apart from syndicated loans, pay fixed coupons and lose value when rates rise. Private loans mostly float, so they carry less price risk, but their income falls when rates come down, and rates that stay high for long strain borrowers’ ability to pay.</li>
  <li><b>Default and credit quality.</b> Rating agencies do not generally rate private loans, so credit risk is harder to measure. Studies suggest the average direct lending borrower would carry an implied rating of around B, below investment grade.<sup>12</sup> Borrowers are typically smaller and less diversified than investment-grade issuers. In distressed debt, a default is usually expected and planned for.</li>
  <li><b>Prepayment.</b> Borrowers may repay early when rates fall or their credit improves, cutting short the lender’s income. Private loans usually carry call protection, a fee for repaying early; investment-grade bonds are often callable, and prepayment penalties are uncommon in syndicated loans and high yield. Distressed borrowers rarely refinance unless their cost of borrowing falls substantially.</li>
  <li><b>Liquidity.</b> Liquidity in high yield and bank loans comes and goes, and public markets make it tempting to sell at the wrong time. Private loans are less liquid still: managers mark down troubled loans but generally hold them until repaid or refinanced, and distressed positions are usually exited after several years through a sale or public offering. Illiquidity is why investors are paid a premium, and why private credit should be funded only with money that will not be needed for years.</li>
  <li><b>Valuation, fees and manager selection.</b> Model- and appraisal-based values can lag real changes in credit quality. Fees and expenses reduce returns below the index figures shown here. Results vary by manager with sourcing, underwriting, documentation and skill in working out problem loans.</li>
</ul>

<h2>How individual investors can invest</h2>
<p>The first private credit funds were built for pension funds, endowments and family offices that could commit large sums for many years. As demand from high-net-worth individuals grew, managers developed registered funds with lower minimums and some liquidity. No structure is right for everyone; each trades off access, liquidity, cost and paperwork differently (Exhibit 8).</p>
<div class="exhibit"><div class="cap"><b>Exhibit 8: Ways to hold private credit<sup>14</sup></b><span>Typical features as of December 31, 2023</span></div>{ex8()}{cards()}
<p class="note">*Interval funds must make repurchase offers at set intervals, commonly quarterly; tender-offer funds make them at their boards’ discretion, so liquidity is not assured. The source lists registered funds as valued daily; frequency in practice varies by fund. Mutual fund liquidity limits and interval fund rules are Goodfellow additions.<sup>13,15</sup> Minimums, terms and eligibility vary; read each fund’s offering documents.</p></div>
<p><b>Traditional private funds</b> draw down committed capital through capital calls as the manager finds loans, and return it only as loans are repaid. Their Schedule K-1s often arrive late and are sometimes amended, which advisors should discuss with clients in advance. <b>Registered funds</b>, meaning interval funds, tender-offer funds and non-traded business development companies (BDCs), usually invest an investor’s money at purchase. To meet periodic withdrawals they hold some cash, which can weigh on returns. Interval funds must offer to repurchase between 5% and 25% of their shares at set intervals under SEC rules, commonly 5% of net asset value each quarter; tender-offer funds make such offers when their boards decide.<sup>13</sup> Publicly traded BDCs, listed on exchanges, also report on Form 1099. Registered funds have grown significantly in recent years as more individuals have sought access to private markets.</p>



<h2>Putting private credit to work</h2>
<p>Private credit can play several roles, so it can sit in more than one part of an allocation. Before investing, it helps to settle four questions.</p>
<ul class="qs">
  <li><b>What is the allocation for?</b> Income, returns that differ from stocks and bonds, a complement to core fixed income, or a mix. The answer points to a strategy along the risk spectrum.</li>
  <li><b>Where does the money come from?</b> Funding from bonds trades fixed-rate exposure for floating; funding from REITs, MLPs or dividend stocks may reduce equity-market sensitivity in the income sleeve.</li>
  <li><b>How much liquidity is needed?</b> Match the vehicle to the time horizon: daily, quarterly or locked up for a decade. Money needed in the next few years does not belong in a long lock-up.</li>
  <li><b>Who is the manager?</b> Look at sourcing, underwriting standards, experience with problem loans, fees and how the manager’s interests line up with investors’.</li>
</ul>



<p>Private credit has moved from an institutional niche to an established part of the lending market, and registered funds have opened it to many more investors. Its record against public bonds has been strong, but it comes with limited liquidity, sub-investment-grade borrowers, lagging valuations, fees and income that falls with rates. Investors who weigh those trade-offs and choose strategy, structure and manager to fit are best placed to use it well.</p>
<p>Goodfellow Capital Markets works with companies, sponsors and investors across the private markets. We help middle-market businesses and real estate owners raise debt and equity capital, including senior, unitranche and mezzanine financing; advise on 1031 exchanges; and offer qualified investors access to private offerings through MIT Associates, LLC. To discuss how private credit could fit a portfolio or a financing, contact our team at (657) 831-3559 or info@goodfellowcm.com.</p>

<div class="endnotes"><ol>
  <li>Franklin Templeton Institute, “Private credit: Opportunities in today’s market environment,” April 2024, the reference study for this paper. Unless otherwise noted, data are as published in that paper, mostly as of December 31, 2023.</li>
  <li>Riegle-Neal Interstate Banking and Branching Efficiency Act of 1994 (Pub. L. 103-328); Gramm-Leach-Bliley Act of 1999 (Pub. L. 106-102), which repealed the provisions of the Glass-Steagall Act that separated commercial and investment banking.</li>
  <li>Exhibits 1 and 2 and related text: PitchBook, <i>2023 Annual Global Private Market Fundraising Report</i>, as published in Franklin Templeton Institute (2024; note 1). Exhibit 1 data as of June 30, 2023 for 2023; Exhibit 2 as of December 31, 2023. Values in both exhibits were measured by Goodfellow from the published charts and are approximate.</li>
  <li>Franklin Templeton Institute (2024; note 1).</li>
  <li>US Bureau of Labor Statistics, Consumer Price Index for All Urban Consumers, 12 months ending June 2022, the largest 12-month increase since the period ending November 1981.</li>
  <li>Board of Governors of the Federal Reserve System, Federal Open Market Committee statements of March 16, 2022 (first rate increase of the cycle) and September 18, 2024 (first rate cut of the cycle).</li>
  <li>Federal Deposit Insurance Corporation, Silicon Valley Bank, Santa Clara, California, closed March 10, 2023.</li>
  <li>Exhibits 3 and 4: Goodfellow Capital Markets illustrations, based on the relative risk and return positioning of private credit strategies and the capital structure hierarchy shown in Franklin Templeton Institute (2024; note 1).</li>
  <li>Exhibit 5 and related text: Cliffwater, Bloomberg and Macrobond data; analysis by the Franklin Templeton Institute, as published in Franklin Templeton Institute (2024; note 1). Indexes: Cliffwater Direct Lending Index; Bloomberg US Corporate High Yield Total Return Index Value Unhedged USD; Bloomberg US Aggregate Total Return Value Unhedged USD Index. Total returns in US dollars, gross of fees, periods ending December 31, 2023.</li>
  <li>Exhibit 6 and related text: Bloomberg, Cliffwater, Morningstar and Macrobond data; prepared by Franklin Templeton Capital Market Insights Group, as published in Franklin Templeton Institute (2024; note 1). Indexes: Cliffwater Direct Lending Index; Bloomberg US Agg Bond TR USD. Quarterly data, ten years ending December 31, 2023.</li>
  <li>Exhibit 7 and related text: NCREIF, Cliffwater, S&amp;P Dow Jones Indices and Bloomberg data; analysis by the Franklin Templeton Institute, as published in Franklin Templeton Institute (2024; note 1). The source’s text rounds the private credit and bond yields to 11.8% and 2.7%; this paper uses the figures in its exhibit.</li>
  <li>Estimates cited in Franklin Templeton Institute (2024; note 1).</li>
  <li>US Securities and Exchange Commission, Rule 23c-3 under the Investment Company Act of 1940 (periodic repurchase offers for 5% to 25% of outstanding shares); quarterly offer of up to 5% of net asset value as described in Franklin Templeton Institute (2024; note 1).</li>
  <li>Exhibit 8: comparison of investment structures as of December 31, 2023, from Franklin Templeton Institute (2024; note 1); presented by Goodfellow Capital Markets with the additions in notes 13 and 15.</li>
  <li>US Securities and Exchange Commission, Rule 22e-4 under the Investment Company Act of 1940, which limits an open-end fund’s illiquid investments to 15% of net assets.</li>
</ol></div>

<section class="pagebreak">
<h2>About the indexes and terms</h2>
<div class="defs">
<p><b>Cliffwater Direct Lending Index</b>Measures the unlevered, gross-of-fee performance of US middle-market corporate loans held by business development companies, weighted by asset value. Used in this paper to represent private credit.</p>
<p><b>Bloomberg US Aggregate Bond Index</b>Tracks the US investment-grade, fixed-rate, taxable bond market, including Treasuries, government-related and corporate bonds, and mortgage-backed and asset-backed securities.</p>
<p><b>Bloomberg US Corporate High Yield Index</b>Tracks US-dollar, fixed-rate corporate bonds rated below investment grade.</p>
<p><b>NCREIF Fund Index Open End Diversified Core Equity (ODCE)</b>A capitalization-weighted index of open-end private real estate funds pursuing a core strategy of stabilized, diversified US properties with low leverage.</p>
<p><b>S&amp;P 500</b>A market-capitalization-weighted index of about 500 large US public companies, widely used as a gauge of US large-cap stocks.</p>
<p><b>Accredited investor</b>Under SEC rules, generally an individual with income above US$200,000 (US$300,000 with a spouse or partner) in each of the past two years, or net worth above US$1 million excluding a primary residence, among other categories.</p>
<p><b>Qualified purchaser</b>Under the Investment Company Act of 1940, generally an individual or family business with at least US$5 million in investments, or an investor managing at least US$25 million for itself or others.</p>
<p><b>Business development company (BDC)</b>A closed-end investment company that lends to and invests in smaller US businesses. BDCs may be listed on an exchange or non-traded.</p>
<p><b>Interval fund and tender-offer fund</b>Closed-end funds that are not listed on an exchange. An interval fund must offer to repurchase shares at set intervals; a tender-offer fund does so only when its board decides.</p>
<p><b>Capital call</b>A request by a private fund for investors to contribute part of the capital they have committed, typically made as the manager finds investments.</p>
<p><b>Dry powder</b>Capital committed to private funds but not yet invested.</p>
<p><b>Unitranche loan</b>A single loan that combines senior and subordinated debt, with one set of terms and a blended interest rate.</p>
<p><b>Schedule K-1</b>A US tax form that reports an investor’s share of a partnership’s income, gains, losses and deductions.</p>
<p><b>Standard deviation (volatility)</b>A statistical measure of how widely returns vary around their average. A higher figure means returns have been less predictable.</p>
</div>

<h2>Important information</h2>
<div class="small">
<p><b>This material is for informational and educational purposes only.</b> It is not an offer to sell or a solicitation of an offer to buy any security, and it is not investment, legal or tax advice. Any offer of securities is made only through the offering documents of the specific investment, to investors who qualify.</p>
<p><b>All investments involve risk, including possible loss of principal.</b> Alternative investments, including private credit, are speculative, may be illiquid and are suitable only for investors who can bear the risk of losing their entire investment. Private credit investments are exposed to borrower default, below-investment-grade credit quality, interest rate changes, prepayment, valuation uncertainty and limited or no liquidity; periodic repurchase offers by registered funds may be limited or suspended. Fixed income investments are subject to interest rate, credit, inflation and reinvestment risk; high yield bonds carry greater price volatility, illiquidity and risk of default. Equity securities are subject to price fluctuation. Real estate investments are subject to changes in property values, occupancy, operating costs, interest rates and financing availability. Diversification does not guarantee a profit or protect against loss.</p>
<p><b>Past performance does not guarantee future results.</b> Index returns are shown for illustration only, are gross of fees unless noted, do not reflect the fees and expenses of any actual investment and cannot be invested in directly. Figures from third parties, including the Franklin Templeton Institute, PitchBook, Cliffwater, Bloomberg, Macrobond, Morningstar, NCREIF, S&amp;P Dow Jones Indices, the US Bureau of Labor Statistics, the Federal Reserve, the FDIC and the SEC, are believed to be reliable but have not been independently verified, and remain the property of their owners. “Cliffwater” and “Cliffwater Direct Lending Index” are trademarks of Cliffwater LLC, which does not sponsor, endorse or have any affiliation with Goodfellow Capital Markets. Opinions and estimates are as of the date of publication and may change without notice. Forward-looking statements are not guarantees and actual results may differ.</p>
<p>Securities offered through registered representatives of MIT Associates, LLC, Member FINRA/SIPC, 85 Eastview Avenue, Tiburon, CA 94920. Goodfellow Capital Markets, LLC and MIT Associates, LLC are separate, unaffiliated entities. Check the background of MIT Associates, LLC on FINRA’s BrokerCheck.</p>
<p>Goodfellow Capital Markets, 353 Lexington Avenue, 4th Floor, Ste 407, New York, NY 10016. (657) 831-3559. info@goodfellowcm.com. © 2026 Goodfellow Capital Markets, LLC.</p>
</div>
</section>
</body></html>'''

doc = re.sub(r'<div class="exhibit"><div class="cap"><b>(.*?)</b><span>(.*?)</span></div>', r'<div class="exhibit"><div class="rail"><b>\1</b><span>\2</span></div><div class="body">', doc)
doc = re.sub(r'(<p class="note">.*?</p>)</div>', r'\1</div></div>', doc, flags=re.S)
doc = doc.replace('</section>\n\n<h2>Why investors', '</section>\n<main class="col">\n<h2>Why investors', 1)
doc = doc.replace('<section class="pagebreak">', '</main>\n<section class="pagebreak">', 1)
open('paper.html', 'w', encoding='utf-8').write(doc)
print('written; totals 2008/2015/2020/2023:', TOT[2], TOT[9], TOT[14], TOT[17], 'dry 2023', DRY[17])
