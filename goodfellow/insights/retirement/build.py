# Goodfellow Insights: private markets and the retirement portfolio.
# Original Goodfellow text and chart designs. Every figure is credited to its source in the exhibit notes and endnotes.
# Builds paper.html; render.js prints it to PDF.
import html, re

INK = '#1B2638'; INK2 = '#334155'; MUTED = '#5B6576'; RULE = '#DDE3EA'; PAPER = '#F5F7F9'
EMERALD = '#0E766C'; EMERALD_SOFT = '#D8EEEB'; SLATE = '#64748B'; SLATE_LT = '#B4BECB'; COOL = '#3B6CB0'; RED = '#B4473A'
FONT = "IBM Plex Sans, Host Grotesk, Arial, sans-serif"
MINUS = '−'

def t(x, y, s, size=11, fill=INK2, anchor='start', weight=400, extra=''):
    return f'<text x="{x:.1f}" y="{y:.1f}" font-size="{size}" fill="{fill}" text-anchor="{anchor}" font-weight="{weight}" font-family="{FONT}" {extra}>{html.escape(s)}</text>'

def svg_open(W, H, label):
    return f'<svg viewBox="0 0 {W} {H}" width="100%" role="img" aria-label="{html.escape(label)}">'

def num(v, d=2, plus=False):
    s = f'{abs(v):.{d}f}'
    if v < 0: return MINUS + s
    return ('+' + s) if plus and v > 0 else s

def money(v):
    return f'${v:,.0f}'

# ---------------------------------------------------------------------------------------------
# Exhibit 1: 60/40 calendar-year returns 1976-2025 as a year-by-year tile grid
# (source: Venn diagram over a return histogram). Band membership is as printed in the source.
BANDS = {-5: [2008], -4: [2022], -3: [], -2: [2002], -1: [1977, 2000, 2001, 2018],
         0: [1978, 1981, 1987, 1990, 1994, 2005, 2011, 2015], 1: [1979, 1984, 1992, 1993, 2004, 2007, 2016],
         2: [1988, 1999, 2006, 2010, 2012, 2014, 2017, 2025],
         3: [1980, 1983, 1986, 1996, 2003, 2009, 2013, 2020, 2021, 2023, 2024],
         4: [1976, 1989, 1997, 1998, 2019], 5: [1982, 1985, 1991, 1995]}
YEAR_BAND = {y: b for b, ys in BANDS.items() for y in ys}
assert sorted(YEAR_BAND) == list(range(1976, 2026)), 'every year 1976-2025 must appear exactly once'
NEG_STOCK = {1977, 1981, 1990, 2000, 2001, 2002, 2008, 2018, 2022}
NEG_BOND = {1994, 1999, 2013, 2021, 2022}
NEG_6040 = sorted(y for y, b in YEAR_BAND.items() if b < 0)
BAND_COL = {-5: ('#8E2F25', '#FFFFFF'), -4: ('#B4473A', '#FFFFFF'), -3: ('#C9695D', '#FFFFFF'), -2: ('#D98B80', INK), -1: ('#F0CFCA', INK),
            0: ('#EAF4F2', INK), 1: ('#CDE7E2', INK), 2: ('#97CDC4', INK), 3: ('#4FA597', '#FFFFFF'), 4: ('#1F8577', '#FFFFFF'), 5: ('#0B5E55', '#FFFFFF')}

def band_label(b):
    lo, hi = 5 * b, 5 * b + 5
    f = lambda v: (MINUS + str(abs(v))) if v < 0 else str(v)
    return f'{f(lo)} to {f(hi)}%'

def ex1():
    W, H = 640, 316; tw, th = 64, 52; top = 44
    s = [svg_open(W, H, 'Calendar-year return band of a 60/40 US stock and bond portfolio for each year from 1976 to 2025, marking years when stocks or bonds fell')]
    # legend
    s.append(t(0, 14, 'S', 11, INK, weight=700)); s.append(t(12, 14, 'US stocks fell that year', 10.5, INK2))
    s.append(t(170, 14, 'B', 11, INK, weight=700)); s.append(t(182, 14, 'US bonds fell that year', 10.5, INK2))
    s.append(f'<rect x="338" y="4" width="18" height="13" fill="none" stroke="{INK}" stroke-width="2.2"/>')
    s.append(t(362, 14, 'Heavy outline: both fell (2022 only)', 10.5, INK2))
    s.append(t(0, 32, 'Each tile shows the band of the 60/40 portfolio’s total return that year. Red tiles are losing years.', 10, MUTED))
    for i, yr in enumerate(range(1976, 2026)):
        r, c = divmod(i, 10); x = c * tw; y = top + r * (th + 4)
        b = YEAR_BAND[yr]; fill, tc = BAND_COL[b]
        both = yr in NEG_STOCK and yr in NEG_BOND
        s.append(f'<rect x="{x+1.5}" y="{y+1.5}" width="{tw-3}" height="{th-3}" rx="2" fill="{fill}"' + (f' stroke="{INK}" stroke-width="2.6"' if both else '') + '/>')
        s.append(t(x + 7, y + 19, str(yr), 12, tc, weight=600))
        s.append(t(x + 7, y + 39, band_label(b), 9.5, tc))
        tags = ' '.join(k for k, setx in (('S', NEG_STOCK), ('B', NEG_BOND)) if yr in setx)
        if tags: s.append(t(x + tw - 7, y + 19, tags, 10, tc, 'end', 700))
    s.append('</svg>')
    return ''.join(s)

# ---------------------------------------------------------------------------------------------
# Correlation data, as printed in the source's two correlation matrices (rolling annual total returns).
# (name, with US equities 2002-12, 2013-25, with US bonds 2002-12, 2013-25)
CORR = [('Global equities', 0.97, 0.97, -0.29, 0.31), ('Global bonds', 0.01, 0.48, 0.65, 0.87),
        ('US bonds (aggregate)', -0.25, 0.31, None, None), ('US corporate bonds', 0.43, 0.53, 0.66, 0.95),
        ('US Treasuries', -0.70, 0.09, 0.69, 0.96), ('US high yield', 0.79, 0.85, 0.13, 0.46),
        ('Emerging markets equities', 0.83, 0.79, -0.21, 0.36), ('EAFE equities', 0.92, 0.87, -0.34, 0.22),
        ('Commodities', 0.52, 0.37, -0.07, -0.35), ('Private credit', 0.90, 0.71, -0.01, -0.14),
        ('Hedge funds (broad)', 0.72, 0.87, 0.02, 0.23), ('Real estate', 0.32, -0.29, -0.34, -0.33),
        ('Relative value', 0.73, 0.81, 0.18, 0.43), ('Equity hedge', 0.69, 0.86, -0.07, -0.03),
        ('Private equity', 0.79, 0.63, -0.43, 0.04), ('Hedge fund macro', -0.17, 0.16, -0.01, 0.07)]
BOND_CORR = [('US equities', -0.25, 0.31)] + [(n, c, d) for n, a, b, c, d in CORR if c is not None]

def ex2():
    rows = sorted(CORR, key=lambda r: -r[2])
    W = 640; top = 52; rh = 18.5; H = top + len(rows) * rh + 30
    left, right = 160, 432; lo, hi = -0.8, 1.0
    sx = lambda v: left + (v - lo) / (hi - lo) * (right - left)
    s = [svg_open(W, H, 'Correlation of US equities with sixteen other asset classes, 2002 to 2012 compared with 2013 to 2025')]
    s.append(f'<circle cx="{left+5}" cy="10" r="4.2" fill="#FFFFFF" stroke="{SLATE}" stroke-width="1.6"/>'); s.append(t(left + 14, 14, '2002–2012', 10.5, INK2))
    s.append(f'<rect x="{left+92}" y="6" width="8.5" height="8.5" fill="{EMERALD}"/>'); s.append(t(left + 106, 14, '2013–2025', 10.5, INK2))
    for x, lab in ((496, '2002–12'), (556, '2013–25'), (624, 'Change')):
        s.append(t(x, 38, lab, 10, MUTED, 'end', 600))
    for v in (-0.5, 0, 0.5, 1.0):
        x = sx(v); s.append(f'<line x1="{x:.1f}" y1="{top-8}" x2="{x:.1f}" y2="{top+len(rows)*rh}" stroke="{SLATE if v == 0 else RULE}"/>')
        s.append(t(x, top + len(rows) * rh + 15, num(v, 1) if v else '0', 10, MUTED, 'middle'))
    for i, (n, a, b, _, _) in enumerate(rows):
        y = top + i * rh + rh / 2
        if i % 2 == 0: s.append(f'<rect x="0" y="{y-rh/2:.1f}" width="{W}" height="{rh}" fill="{PAPER}" opacity="0.8"/>')
        s.append(t(left - 10, y + 4, n, 10.5, INK2, 'end'))
        s.append(f'<line x1="{sx(a):.1f}" y1="{y:.1f}" x2="{sx(b):.1f}" y2="{y:.1f}" stroke="{SLATE_LT}" stroke-width="2"/>')
        s.append(f'<circle cx="{sx(a):.1f}" cy="{y:.1f}" r="4.2" fill="#FFFFFF" stroke="{SLATE}" stroke-width="1.6"/>')
        s.append(f'<rect x="{sx(b)-4.25:.1f}" y="{y-4.25:.1f}" width="8.5" height="8.5" fill="{EMERALD}"/>')
        s.append(t(496, y + 4, num(a), 10.5, INK2, 'end'))
        s.append(t(556, y + 4, num(b), 10.5, INK, 'end', 600))
        s.append(t(624, y + 4, num(b - a, plus=True) if abs(b - a) > 0.001 else '0.00', 10.5, INK2, 'end'))
    s.append(t(left + (right - left) / 2, H - 1, 'Correlation coefficient', 10, MUTED, 'middle'))
    s.append('</svg>')
    return ''.join(s)

def ex3():
    rows = sorted(BOND_CORR, key=lambda r: -r[2])
    W = 640; top = 46; rh = 23; H = top + len(rows) * rh + 32
    left, right = 172, 580; lo, hi = -0.6, 1.0
    sx = lambda v: left + (v - lo) / (hi - lo) * (right - left)
    s = [svg_open(W, H, 'Correlation of US aggregate bonds with sixteen other asset classes in two periods')]
    s.append(f'<rect x="{left}" y="5" width="14" height="9" fill="{SLATE_LT}"/>'); s.append(t(left + 20, 14, '2002–2012', 10.5, INK2))
    s.append(f'<rect x="{left+100}" y="5" width="14" height="9" fill="{EMERALD}"/>'); s.append(t(left + 120, 14, '2013–2025', 10.5, INK2))
    s.append(t(sx(-0.3), 34, '← Moved opposite to bonds', 10, MUTED, 'middle'))
    s.append(t(sx(0.5), 34, 'Moved with bonds →', 10, MUTED, 'middle'))
    for v in (-0.5, -0.25, 0, 0.25, 0.5, 0.75, 1.0):
        x = sx(v); s.append(f'<line x1="{x:.1f}" y1="{top-4}" x2="{x:.1f}" y2="{top+len(rows)*rh}" stroke="{SLATE if v == 0 else RULE}"/>')
        s.append(t(x, top + len(rows) * rh + 15, num(v) if v else '0', 10, MUTED, 'middle'))
    for i, (n, a, b) in enumerate(rows):
        y = top + i * rh
        s.append(t(left - 10, y + 15, n, 10.5, INK2, 'end'))
        for v, yy, col in ((a, y + 2, SLATE_LT), (b, y + 12.5, EMERALD)):
            x0, x1 = sx(0), sx(v)
            s.append(f'<rect x="{min(x0,x1):.1f}" y="{yy:.1f}" width="{max(abs(x1-x0),1.2):.1f}" height="8.5" fill="{col}"/>')
            if v >= 0: s.append(t(max(x1, x0) + 4, yy + 8, num(v), 9.5, INK, 'start'))
            else: s.append(t(min(x1, x0) - 4, yy + 8, num(v), 9.5, INK, 'end'))
    s.append(t(left + (right - left) / 2, H - 1, 'Correlation coefficient with the Bloomberg US Aggregate Bond Index', 10, MUTED, 'middle'))
    s.append('</svg>')
    return ''.join(s)

# ---------------------------------------------------------------------------------------------
# Exhibit 4: CalSTRS target allocation, April 30 2022 vs May 31 2026 (source: table) -> paired horizontal bars
CALSTRS = [('Public equity', 45, 39), ('Real estate', 14, 15), ('Private equity', 13, 14), ('Fixed income', 12, 13),
           ('Risk mitigating strategies', 10, 10), ('Inflation sensitive', 4, 7), ('Cash / liquidity', 2, 2)]
ALT22 = 14 + 13 + 10 + 4; ALT26 = 15 + 14 + 10 + 7

def ex4():
    W = 640; top = 36; rh = 36; H = top + len(CALSTRS) * rh + 24
    left, right = 180, 540; hi = 50
    sx = lambda v: left + v / hi * (right - left)
    s = [svg_open(W, H, 'CalSTRS target asset allocation in April 2022 and May 2026 by asset class')]
    s.append(f'<rect x="{left}" y="5" width="14" height="10" fill="{SLATE_LT}"/>'); s.append(t(left + 20, 14, 'Target as of April 30, 2022', 10.5, INK2))
    s.append(f'<rect x="{left+190}" y="5" width="14" height="10" fill="{EMERALD}"/>'); s.append(t(left + 210, 14, 'Target as of May 31, 2026', 10.5, INK2))
    s.append(t(632, 30, 'Change', 10, MUTED, 'end', 600))
    for v in range(0, 51, 10):
        x = sx(v); s.append(f'<line x1="{x:.1f}" y1="{top-4}" x2="{x:.1f}" y2="{top+len(CALSTRS)*rh}" stroke="{SLATE if v == 0 else RULE}"/>')
        s.append(t(x, top + len(CALSTRS) * rh + 15, f'{v}%', 10, MUTED, 'middle'))
    for i, (n, a, b) in enumerate(CALSTRS):
        y = top + i * rh
        s.append(t(left - 10, y + 21, n, 11, INK2, 'end'))
        for v, yy, col in ((a, y + 5, SLATE_LT), (b, y + 18, EMERALD)):
            s.append(f'<rect x="{sx(0):.1f}" y="{yy}" width="{max(sx(v)-sx(0),1.2):.1f}" height="12" fill="{col}"/>')
            s.append(t(sx(v) + 5, yy + 10, f'{v}%', 10, INK, 'start', 600 if col == EMERALD else 400))
        d = b - a
        s.append(t(632, y + 21, ((f'+{d} pt' if d > 0 else f'{MINUS}{abs(d)} pt') + ('s' if abs(d) > 1 else '') if d else 'No change'), 10.5, INK, 'end', 600 if d else 400))
    s.append('</svg>')
    return ''.join(s)

# ---------------------------------------------------------------------------------------------
# Exhibit 5: vehicle comparison (source: feature table) -> minimum-investment range chart on a log scale + attribute strip
VEHICLES = [('Mutual funds and', 'liquid alternatives', 1000, 5000, '$1,000–$5,000'),
            ('Interval funds', '', 2500, 25000, '$2,500–$25,000'),
            ('Tender-offer funds', '', 2500, 25000, '$2,500–$25,000'),
            ('Traditional private', 'market funds', 1e6, 1e7, '$1M–$10M')]
ATTRS = [('Liquidity', ['Daily', 'Quarterly (required)', 'Quarterly, at board|discretion', '10+ year lockup']),
         ('Who can invest', ['All investors', 'Broad; varies by fund|and distributor', 'Broad; varies by fund|and distributor', 'Qualified purchasers']),
         ('Holdings', ['Public', 'Public and private', 'Public and private', 'Private']),
         ('Continuous offering', ['Yes', 'Yes', 'Yes', 'No']),
         ('Daily valuation', ['Yes', 'Yes', 'Yes', 'No']),
         ('Tax form', ['1099', '1099', '1099', 'K-1']),
         ('Capital calls', ['No', 'No', 'No', 'Yes']),
         ('Cash drag', ['Yes', 'Yes, to a lesser extent', 'Yes, to a lesser extent', 'No'])]

def ex5():
    import math
    W = 640; x0 = 96; cw = (W - x0) / 4; ptop, pbot = 34, 190
    sy = lambda v: pbot - (math.log10(v) - 3) / 4 * (pbot - ptop)
    arow = 270; arh = 22; H = arow + len(ATTRS) * arh + 6
    s = [svg_open(W, H, 'Typical minimum investment and key features of four fund structures, from daily-liquidity funds to traditional private funds')]
    s.append(t(0, 12, 'Typical minimum investment (log scale)', 10.5, INK, weight=600))
    for v, lab in ((1e3, '$1K'), (1e4, '$10K'), (1e5, '$100K'), (1e6, '$1M'), (1e7, '$10M')):
        y = sy(v); s.append(f'<line x1="{x0-6}" y1="{y:.1f}" x2="{W}" y2="{y:.1f}" stroke="{RULE}"/>'); s.append(t(x0 - 12, y + 4, lab, 10, MUTED, 'end'))
    for i, (n1, n2, lo, hi, lab) in enumerate(VEHICLES):
        cx = x0 + cw * i + cw / 2; col = EMERALD if i in (1, 2) else SLATE
        s.append(f'<rect x="{cx-15:.1f}" y="{sy(hi):.1f}" width="30" height="{sy(lo)-sy(hi):.1f}" rx="2" fill="{col}"/>')
        s.append(t(cx, sy(hi) - 7, lab, 10.5, INK, 'middle', 600))
        s.append(t(cx, 212, n1, 10.5, INK, 'middle', 600))
        if n2: s.append(t(cx, 225, n2, 10.5, INK, 'middle', 600))
    # evergreen bracket under columns 2 and 3
    bx0 = x0 + cw + 12; bx1 = x0 + cw * 3 - 12
    s.append(f'<path d="M{bx0:.1f} 232 L{bx0:.1f} 238 L{bx1:.1f} 238 L{bx1:.1f} 232" fill="none" stroke="{EMERALD}" stroke-width="1.4"/>')
    s.append(t((bx0 + bx1) / 2, 252, 'Evergreen funds', 10.5, EMERALD, 'middle', 600))
    for j, (name, vals) in enumerate(ATTRS):
        y = arow + j * arh
        if j % 2 == 0: s.append(f'<rect x="0" y="{y}" width="{W}" height="{arh}" fill="{PAPER}"/>')
        s.append(t(4, y + 15, name, 10, INK, weight=600))
        for i, v in enumerate(vals):
            cx = x0 + cw * i + cw / 2; parts = v.split('|')
            if len(parts) == 1: s.append(t(cx, y + 15, parts[0], 10, INK2, 'middle'))
            else:
                s.append(t(cx, y + 10, parts[0], 9.5, INK2, 'middle')); s.append(t(cx, y + 20, parts[1], 9.5, INK2, 'middle'))
    s.append('</svg>')
    return ''.join(s)

# ---------------------------------------------------------------------------------------------
# Exhibit 6: private capital AUM, 2025 vs PitchBook 2030 base case (source: column chart with forecast cone)
AUM = [('2025', 'Actual', 20.3, 3.2), ('2030', 'Base-case forecast', 26.7, 5.2)]

def ex6():
    W, H = 640, 178; left, right = 130, 600; hi = 30
    sx = lambda v: left + v / hi * (right - left)
    s = [svg_open(W, H, 'Global private capital assets under management in 2025 and PitchBook base-case forecast for 2030, split into drawdown and evergreen funds')]
    s.append(f'<rect x="{left}" y="5" width="14" height="10" fill="{SLATE}"/>'); s.append(t(left + 20, 14, 'Drawdown funds', 10.5, INK2))
    s.append(f'<rect x="{left+130}" y="5" width="14" height="10" fill="{EMERALD}"/>'); s.append(t(left + 150, 14, 'Evergreen funds', 10.5, INK2))
    top = 36; rh = 54
    for v in range(0, 31, 5):
        x = sx(v); s.append(f'<line x1="{x:.1f}" y1="{top-4}" x2="{x:.1f}" y2="{top+2*rh}" stroke="{SLATE if v == 0 else RULE}"/>')
        s.append(t(x, top + 2 * rh + 15, f'${v}T' if v else '$0', 10, MUTED, 'middle'))
    for i, (yr, kind, tot, ev) in enumerate(AUM):
        y = top + i * rh + 8; dd = tot - ev; approx = i == 0
        s.append(t(left - 12, y + 15, yr, 12, INK, 'end', 600)); s.append(t(left - 12, y + 29, kind, 9.5, MUTED, 'end'))
        s.append(f'<rect x="{sx(0):.1f}" y="{y}" width="{sx(dd)-sx(0):.1f}" height="30" fill="{SLATE}"/>')
        s.append(t(sx(dd) - 8, y + 20, ('≈' if approx else '') + f'${dd:.1f}T', 10.5, '#FFFFFF', 'end', 600))
        s.append(f'<rect x="{sx(dd):.1f}" y="{y}" width="{sx(tot)-sx(dd):.1f}" height="30" fill="{EMERALD}"/>')
        s.append(t((sx(dd) + sx(tot)) / 2, y + 20, f'${ev:.1f}T', 10.5, '#FFFFFF', 'middle', 600))
        s.append(t(sx(tot) + 8, y + 20, f'${tot:.1f}T total', 11, INK, 'start', 600))
    s.append('</svg>')
    return ''.join(s)

# ---------------------------------------------------------------------------------------------
# Exhibit 7: withdrawal illustration (source: table) -> grouped diverging bars
WD = [('Retired in 2022', [('60/40 return', -17.8, SLATE, ''), ('Withdrawal (4% + 8% inflation)', -12.0, COOL, ''), ('Total impact', -29.8, RED, '')]),
      ('Historical average, 1980–2025 excluding 2022', [('60/40 return', 9.7, SLATE, ''), ('Withdrawal (4% + 3% inflation)', -7.0, COOL, ''), ('Total impact', 2.5, EMERALD, '')])]

def ex7():
    W = 640; left, right = 196, 616; lo, hi = -35, 15
    sx = lambda v: left + (v - lo) / (hi - lo) * (right - left)
    rh = 26; gh = 24; top = 8
    H = top + 2 * (gh + 3 * rh) + 34
    s = [svg_open(W, H, 'Simplified illustration of portfolio return, withdrawal and net impact for a retiree in 2022 compared with the historical average')]
    y = top
    ys = []
    for g, rows in WD:
        s.append(t(0, y + 16, g, 11, INK, weight=600)); y += gh
        for lab, v, col, _ in rows:
            ys.append(y)
            s.append(t(left - 12, y + 17, lab, 10.5, INK2, 'end', 600 if lab == 'Total impact' else 400))
            x0, x1 = sx(0), sx(v)
            s.append(f'<rect x="{min(x0,x1):.1f}" y="{y+5}" width="{abs(x1-x0):.1f}" height="16" fill="{col}"/>')
            lab_v = (num(v, 1, plus=True) + '%') if lab == 'Total impact' else (num(v, 1) + '%')
            if v >= 0: s.append(t(x1 + 6, y + 17, lab_v, 10.5, INK, 'start', 600))
            elif v < -25: s.append(t(x1 + 6, y + 17, lab_v, 10.5, '#FFFFFF', 'start', 600))
            else: s.append(t(x1 - 6, y + 17, lab_v, 10.5, INK, 'end', 600))
            y += rh
    bottom = y + 4
    for v in range(-30, 16, 10):
        x = sx(v); s.append(f'<line x1="{x:.1f}" y1="{top+gh-4}" x2="{x:.1f}" y2="{bottom}" stroke="{SLATE if v == 0 else RULE}" />')
        s.append(t(x, bottom + 14, (num(v, 0) + '%') if v else '0%', 10, MUTED, 'middle'))
    s.append(t(sx(0), bottom + 28, 'Percent of portfolio value; withdrawals shown as negative', 10, MUTED, 'middle'))
    # redraw bars above gridlines: move grid to back by inserting after svg_open
    grid = [e for e in s if e.startswith('<line')]
    rest = [e for e in s[1:] if not e.startswith('<line')]
    return s[0] + ''.join(grid) + ''.join(rest) + '</svg>'

# ---------------------------------------------------------------------------------------------
# Exhibit 8: roles of asset classes (source: puzzle graphic) -> dot matrix
ROLES = ['Growth', 'Income', 'Defensive', 'Inflation']
ROLE_HEAD = [('Growth', ''), ('Income', ''), ('Defensive /', 'non-correlating'), ('Inflation', 'hedging')]
ROLE_ROWS = [('Domestic equity', 'G'), ('International equity', 'G'), ('Private equity', 'G'), ('Secondaries', 'G'),
             ('Treasuries', 'I'), ('High yield', 'I'), ('Direct lending', 'I'), ('Asset-backed finance', 'I'),
             ('Cash', 'D'), ('Gold', 'D'), ('Commodities', 'DH'), ('TIPS', 'H'), ('Infrastructure', 'H'), ('Natural resources', 'H'),
             ('Real estate (equity and debt)', 'GIDH')]

def ex8():
    W = 640; top = 50; rh = 19; H = top + len(ROLE_ROWS) * rh + 8
    cols = [276, 370, 464, 558]; cnt_x = 630
    s = [svg_open(W, H, 'Matrix of which portfolio roles each asset class can play: growth, income, defensive and inflation hedging')]
    for (a, b), cx in zip(ROLE_HEAD, cols):
        s.append(t(cx, 18 if b else 26, a, 11, INK, 'middle', 600))
        if b: s.append(t(cx, 32, b, 10, INK2, 'middle'))
    s.append(t(cnt_x, 26, 'Roles', 10, MUTED, 'end', 600))
    s.append(f'<line x1="0" y1="{top-6}" x2="{W}" y2="{top-6}" stroke="{INK}"/>')
    prev = None
    for i, (n, roles) in enumerate(ROLE_ROWS):
        y = top + i * rh
        grp = roles[0] if len(roles) == 1 else ('M' if len(roles) > 2 else roles[0])
        if prev is not None and grp != prev: s.append(f'<line x1="0" y1="{y-2}" x2="{W}" y2="{y-2}" stroke="{RULE}"/>')
        prev = grp
        hl = len(roles) > 1
        s.append(t(4, y + 13, n, 10.5, INK if hl else INK2, weight=600 if hl else 400))
        for k, cx in zip('GIDH', cols):
            if k in roles: s.append(f'<circle cx="{cx}" cy="{y+9}" r="6" fill="{EMERALD}"/>')
            else: s.append(f'<line x1="{cx-4}" y1="{y+9}" x2="{cx+4}" y2="{y+9}" stroke="{SLATE_LT}" stroke-width="1.4"/>')
        s.append(t(cnt_x, y + 13, str(len(roles)), 11, INK, 'end', 600 if hl else 400))
    s.append('</svg>')
    return ''.join(s)

# ---------------------------------------------------------------------------------------------
# Exhibit 9: sample allocation funding (source: table) -> funding map plus resulting 100% bar
FUND = [('US large-cap equity', 25, 'Private equity', 10), ('REITs', 0, 'Private real estate equity', 5),
        ('Core fixed income', 25, 'Private credit', 10), ('Commodities', 0, 'Private real estate debt', 5),
        ('International developed (EAFE)', 10, None, 0), ('Emerging markets', 5, None, 0), ('Cash', 5, None, 0)]
assert sum(a for _, a, _, _ in FUND) + sum(b for *_, b in FUND) == 100

def ex9():
    W = 640; top = 34; rh = 27; n = len(FUND)
    barY = top + n * rh + 46; H = barY + 74
    s = [svg_open(W, H, 'Sample allocation showing which public sleeves fund each private market sleeve, and the resulting portfolio mix')]
    s.append(t(0, 14, 'Public sleeve', 10.5, INK, weight=600)); s.append(t(262, 14, 'Weight after', 10, MUTED, 'end', 600)); s.append(t(262, 26, 'funding', 10, MUTED, 'end', 600))
    s.append(t(400, 14, 'Private market sleeve funded', 10.5, INK, weight=600)); s.append(t(636, 14, 'Weight', 10, MUTED, 'end', 600))
    for i, (pub, w, priv, pw) in enumerate(FUND):
        y = top + i * rh
        s.append(f'<rect x="0" y="{y}" width="270" height="{rh-5}" rx="3" fill="{PAPER}" stroke="{RULE}"/>')
        s.append(t(10, y + 15, pub, 10.5, INK2)); s.append(t(262, y + 15, f'{w}%', 10.5, INK, 'end', 600))
        if priv:
            s.append(f'<line x1="274" y1="{y+12}" x2="388" y2="{y+12}" stroke="{EMERALD}" stroke-width="1.6"/>')
            s.append(f'<path d="M382 {y+7} L390 {y+12} L382 {y+17}" fill="{EMERALD}"/>')
            s.append(t(331, y + 7, f'{pw}% moved', 9.5, EMERALD, 'middle', 600))
            s.append(f'<rect x="394" y="{y}" width="246" height="{rh-5}" rx="3" fill="{EMERALD_SOFT}" stroke="{EMERALD}" stroke-width="0.8"/>')
            s.append(t(404, y + 15, priv, 10.5, INK)); s.append(t(632, y + 15, f'{pw}%', 10.5, INK, 'end', 600))
        else:
            s.append(t(404, y + 15, 'No private allocation', 10, MUTED, extra='font-style="italic"'))
    # resulting mix
    segs = [('US large cap', 25, '#64748B', '#FFFFFF'), ('EAFE', 10, '#8392A6', '#FFFFFF'), ('EM', 5, '#A3AFBF', INK), ('Core fixed income', 25, '#3B6CB0', '#FFFFFF'),
            ('Cash', 5, '#C9D2DD', INK), ('Private equity', 10, '#0E766C', '#FFFFFF'), ('Priv. RE equity', 5, '#2F8F84', '#FFFFFF'),
            ('Private credit', 10, '#5BAA9F', '#FFFFFF'), ('Priv. RE debt', 5, '#9CCFC7', INK)]
    x0, x1 = 0, 640; sc = (x1 - x0) / 100
    s.append(t(0, barY - 26, 'Resulting portfolio (100%)', 10.5, INK, weight=600))
    s.append(f'<path d="M0 {barY-6} L0 {barY-12} L{70*sc-2:.1f} {barY-12} L{70*sc-2:.1f} {barY-6}" fill="none" stroke="{SLATE}"/>'); s.append(t(35 * sc, barY - 16, 'Public markets 70%', 10, SLATE, 'middle', 600))
    s.append(f'<path d="M{70*sc+2:.1f} {barY-6} L{70*sc+2:.1f} {barY-12} L640 {barY-12} L640 {barY-6}" fill="none" stroke="{EMERALD}"/>'); s.append(t(85 * sc, barY - 16, 'Private markets 30%', 10, EMERALD, 'middle', 600))
    acc = 0
    for k, (name, w, col, tc) in enumerate(segs):
        xa = x0 + acc * sc; xb = x0 + (acc + w) * sc; cx = (xa + xb) / 2
        s.append(f'<rect x="{xa:.1f}" y="{barY}" width="{xb-xa-1:.1f}" height="24" fill="{col}"/>')
        s.append(t(cx, barY + 16, f'{w}%', 10, tc, 'middle', 600))
        lvl = 0 if k % 2 == 0 else 1
        ly = barY + 40 + lvl * 14
        s.append(f'<line x1="{cx:.1f}" y1="{barY+25}" x2="{cx:.1f}" y2="{ly-10}" stroke="{SLATE_LT}"/>')
        anchor = 'end' if k == len(segs) - 1 else 'middle'
        s.append(t(cx + (8 if anchor == 'end' else 0), ly, name, 9.5, INK2, anchor))
        acc += w
    s.append('</svg>')
    return ''.join(s)

# ---------------------------------------------------------------------------------------------
# Exhibits 10 and 12: household balance sheets (source: tables) -> butterfly bars on one scale
BS_A = [('Primary home', 1500000, 500000), ('Income: first earner', 1000000, 0), ('Income: second earner', 250000, 0),
        ('Annual outflows', 0, 250000), ('Personal investment accounts', 2000000, 0), ('Retirement accounts', 1000000, 0)]
BS_B = [('Primary home', 1000000, None), ('Income', 500000, 0), ('Annual outflows', 0, 100000),
        ('Personal investment accounts', 2000000, 0), ('Retirement accounts', 1000000, 0), ('Charitable trusts', 500000, 0)]
assert sum(a for _, a, _ in BS_A) == 5750000 and sum(l for _, _, l in BS_A) == 750000
assert sum(a for _, a, _ in BS_B) == 5000000 and sum((l or 0) for _, _, l in BS_B) == 100000

def balance(rows, tot_a, tot_l, label):
    W = 640; top = 34; rh = 25; n = len(rows); H = top + n * rh + 34
    mid = 392; side = 172; hi = 2000000
    sc = side / hi
    s = [svg_open(W, H, label)]
    s.append(t(mid - 8, 16, 'Liabilities', 11, INK, 'end', 600)); s.append(t(mid + 8, 16, 'Assets', 11, INK, 'start', 600))
    s.append(f'<line x1="{mid}" y1="{top-10}" x2="{mid}" y2="{top+n*rh}" stroke="{INK}"/>')
    for i, (name, a, l) in enumerate(rows):
        y = top + i * rh
        if i % 2 == 0: s.append(f'<rect x="0" y="{y}" width="{W}" height="{rh}" fill="{PAPER}"/>')
        s.append(t(6, y + 17, name, 10.5, INK2))
        if a:
            s.append(f'<rect x="{mid}" y="{y+5}" width="{a*sc:.1f}" height="15" fill="{EMERALD}"/>')
            s.append(t(mid + a * sc + 6, y + 17, money(a), 10.5, INK, 'start', 600))
        if l:
            s.append(f'<rect x="{mid-l*sc:.1f}" y="{y+5}" width="{l*sc:.1f}" height="15" fill="{SLATE}"/>')
            s.append(t(mid - l * sc - 6, y + 17, money(l), 10.5, INK, 'end', 600))
        elif l is None:
            s.append(t(mid - 8, y + 17, 'None', 10, MUTED, 'end'))
    y = top + n * rh
    s.append(f'<line x1="0" y1="{y}" x2="{W}" y2="{y}" stroke="{INK}"/>')
    s.append(t(6, y + 20, 'Total', 11, INK, weight=600))
    s.append(t(mid - 8, y + 20, money(tot_l), 11, INK, 'end', 600)); s.append(t(mid + 8, y + 20, money(tot_a), 11, INK, 'start', 600))
    s.append('</svg>')
    return ''.join(s)

# ---------------------------------------------------------------------------------------------
# Exhibits 11 and 13: hypothetical results (source: donut + table) -> 100% bar + paired bars per measure
CASE_A = dict(mix=[('Equity', 55, SLATE), ('Fixed income', 25, COOL), ('Private markets', 20, EMERALD)],
              mixnote='Private markets split equally: private equity, private real estate equity, private real estate debt',
              label='55/25/20', end=(2834427, 2312291), ret=(7.6, 6.1), sd=(8.9, 9.8), cum=(183.4, 131.2), yld=(2.66, 2.29), diff=522136, alpha=1.5)
CASE_B = dict(mix=[('Equity', 55, SLATE), ('Fixed income', 30, COOL), ('Private markets', 15, EMERALD)],
              mixnote='Private markets split equally: private credit, private real estate equity, private real estate debt',
              label='55/30/15', end=(2512762, 2312291), ret=(6.7, 6.1), sd=(8.6, 9.8), cum=(151.3, 131.2), yld=(3.12, 2.29), diff=200471, alpha=0.6)
for c in (CASE_A, CASE_B):
    assert c['end'][0] - c['end'][1] == c['diff'] and abs(c['ret'][0] - c['ret'][1] - c['alpha']) < 1e-9

def results(c):
    W = 640; s = []
    H = 322
    s.append(svg_open(W, H, f"Hypothetical allocation and results of a {c['label']} portfolio compared with a 60/40 portfolio, January 2012 to March 2026"))
    s.append(t(0, 14, f"Allocation of the {c['label']} portfolio", 10.5, INK, weight=600))
    acc = 0; sc = 640 / 100
    for name, w, col in c['mix']:
        xa = acc * sc; xb = (acc + w) * sc
        s.append(f'<rect x="{xa:.1f}" y="22" width="{xb-xa-1.5:.1f}" height="32" fill="{col}"/>')
        s.append(t(xa + 8, 35, name, 10, '#FFFFFF', 'start', 600)); s.append(t(xa + 8, 49, f'{w}%', 10, '#FFFFFF', 'start'))
        acc += w
    s.append(t(640, 68, c['mixnote'], 9.5, MUTED, 'end'))
    # measures
    top = 96
    s.append(f'<rect x="196" y="{top-20}" width="14" height="10" fill="{EMERALD}"/>'); s.append(t(216, top - 11, f"{c['label']} with private markets", 10.5, INK2))
    s.append(f'<rect x="440" y="{top-20}" width="14" height="10" fill="{SLATE_LT}"/>'); s.append(t(460, top - 11, '60/40 equity/bond', 10.5, INK2))
    meas = [('Ending value', 'from US$1,000,000', c['end'], 'money', f"Difference: {money(c['diff'])}"),
            ('Annualized return', '', c['ret'], 'pct1', f"Difference: {c['alpha']:.1f} pts a year"),
            ('Standard deviation', 'lower is less volatile', c['sd'], 'pct1', ''),
            ('Cumulative return', '', c['cum'], 'pct1', ''),
            ('Weighted portfolio yield', '', c['yld'], 'pct2', '')]
    left, right = 196, 548; rh = 44
    for i, (name, sub, (a, b), f, extra) in enumerate(meas):
        y = top + i * rh
        s.append(f'<line x1="0" y1="{y-3}" x2="{W}" y2="{y-3}" stroke="{RULE}"/>')
        s.append(t(0, y + 13, name, 11, INK, weight=600))
        if sub: s.append(t(0, y + 25.5, sub, 9.5, MUTED))
        if extra: s.append(t(0, y + (36 if sub else 26), extra, 9.5, EMERALD, weight=600))
        mx = max(a, b)
        for v, yy, col in ((a, y + 3, EMERALD), (b, y + 20, SLATE_LT)):
            w = v / mx * (right - left)
            s.append(f'<rect x="{left}" y="{yy}" width="{w:.1f}" height="15" fill="{col}"/>')
            lab = money(v) if f == 'money' else (f'{v:.1f}%' if f == 'pct1' else f'{v:.2f}%')
            s.append(t(left + w + 6, yy + 12, lab, 10.5, INK, 'start', 600 if col == EMERALD else 400))
        s.append(f'<line x1="{left}" y1="{y}" x2="{left}" y2="{y+37}" stroke="{SLATE}"/>')
    s.append('</svg>')
    return ''.join(s)

# ---------------------------------------------------------------------------------------------
# Exhibit 14: distribution path (source: 25-year table) -> two stacked panels on a shared age axis
DIST = [(65, 100000, 1000000, None), (66, 102000, 1066758, None), (67, 104040, 1137973, None), (68, 106121, 1213942, None),
        (69, 108243, 1294982, None), (70, 110408, 1381433, None), (71, 112616, 1473655, None), (72, 114869, 1509152, 58946),
        (73, 117166, 1545761, 60125), (74, 119509, 1583531, 61328), (75, 121899, 1622515, 62554), (76, 124337, 1662766, 63805),
        (77, 126824, 1704343, 65081), (78, 129361, 1747307, 66383), (79, 131948, 1791723, 67711), (80, 134587, 1837660, 69065),
        (81, 137279, 1885190, 70446), (82, 140024, 1934390, 71855), (83, 142825, 1985341, 73292), (84, 145681, 2038130, 74758),
        (85, 148595, 2092848, 76253), (86, 151567, 2149592, 77778), (87, 154598, 2208464, 79334), (88, 157690, 2269575, 80920),
        (89, 160844, 2333038, 82539), (90, 164061, 2398977, 84190)]
assert abs(DIST[7][3] - round(DIST[6][2] * 0.04)) <= 1

def ex14():
    W, H = 640, 384; left, right = 70, 600
    sx = lambda age: left + (age - 65) / 25 * (right - left)
    s = [svg_open(W, H, 'Hypothetical portfolio value, annual distributions and household expenses from age 65 to 90')]
    # Panel A
    aT, aB = 30, 146; ay = lambda v: aB - v / 2500000 * (aB - aT)
    s.append(t(0, 14, 'A. Portfolio value at year end', 11, INK, weight=600))
    for v, lab in ((0, '$0'), (1e6, '$1.0M'), (2e6, '$2.0M')):
        y = ay(v); s.append(f'<line x1="{left}" y1="{y:.1f}" x2="{right}" y2="{y:.1f}" stroke="{SLATE if v == 0 else RULE}"/>'); s.append(t(left - 8, y + 4, lab, 10, MUTED, 'end'))
    s.append(f'<rect x="{sx(65):.1f}" y="{aT}" width="{sx(71.5)-sx(65):.1f}" height="{aB-aT}" fill="{PAPER}"/>')
    s.append(t((sx(65) + sx(71.5)) / 2, aB - 10, 'No distributions before 72', 9.5, MUTED, 'middle'))
    pts = ' '.join(f'{sx(a):.1f},{ay(v):.1f}' for a, _, v, _ in DIST)
    s.append(f'<polyline points="{pts}" fill="none" stroke="{EMERALD}" stroke-width="2.2"/>')
    for a, _, v, _ in DIST: s.append(f'<circle cx="{sx(a):.1f}" cy="{ay(v):.1f}" r="2.6" fill="{EMERALD}"/>')
    for a in (65, 72, 80, 90):
        v = DIST[a - 65][2]
        s.append(t(sx(a) + (0 if a not in (65, 90) else (4 if a == 65 else -2)), ay(v) + (16 if a == 65 else -9), money(v), 10, INK, 'start' if a == 65 else ('end' if a == 90 else 'middle'), 600))
    # Panel B
    bT, bB = 200, 330; by = lambda v: bB - v / 180000 * (bB - bT)
    s.append(t(0, 178, 'B. Annual distributions compared with household expenses', 11, INK, weight=600))
    s.append(f'<rect x="{left+300}" y="169" width="12" height="10" fill="{EMERALD}"/>'); s.append(t(left + 317, 178, 'Distribution', 10.5, INK2))
    s.append(f'<line x1="{left+400}" y1="174" x2="{left+418}" y2="174" stroke="{SLATE}" stroke-width="2"/>'); s.append(f'<circle cx="{left+409}" cy="174" r="2.6" fill="{SLATE}"/>'); s.append(t(left + 424, 178, 'Expenses', 10.5, INK2))
    for v, lab in ((0, '$0'), (50000, '$50K'), (100000, '$100K'), (150000, '$150K')):
        y = by(v); s.append(f'<line x1="{left}" y1="{y:.1f}" x2="{right}" y2="{y:.1f}" stroke="{SLATE if v == 0 else RULE}"/>'); s.append(t(left - 8, y + 4, lab, 10, MUTED, 'end'))
    bw = 13
    for a, e, _, d in DIST:
        if d: s.append(f'<rect x="{sx(a)-bw/2:.1f}" y="{by(d):.1f}" width="{bw}" height="{bB-by(d):.1f}" fill="{EMERALD}"/>')
    pts = ' '.join(f'{sx(a):.1f},{by(e):.1f}' for a, e, _, _ in DIST)
    s.append(f'<polyline points="{pts}" fill="none" stroke="{SLATE}" stroke-width="2"/>')
    for a, e, _, _ in DIST: s.append(f'<circle cx="{sx(a):.1f}" cy="{by(e):.1f}" r="2.4" fill="{SLATE}"/>')
    for a in (65, 72, 90):
        e = DIST[a - 65][1]
        s.append(t(sx(a) + (4 if a == 65 else (-2 if a == 90 else 0)), by(e) - 9, money(e), 10, INK2, 'start' if a == 65 else ('end' if a == 90 else 'middle'), 600))
    for a in (72, 90):
        d = DIST[a - 65][3]
        s.append(t(sx(a) + (-2 if a == 90 else 0), by(d) - 6, money(d), 10, EMERALD, 'end' if a == 90 else 'middle', 600))
    for k, line in enumerate(('From age 72, each', 'distribution covers', '51% of expenses')):
        s.append(t((sx(65) + sx(71.4)) / 2, by(72000) + k * 12, line, 9.5, INK2, 'middle', 600))
    for a in range(65, 91, 5):
        s.append(t(sx(a), bB + 16, str(a), 10, MUTED, 'middle'))
    s.append(t((left + right) / 2, bB + 32, 'Age', 10, MUTED, 'middle'))
    s.append('</svg>')
    return ''.join(s)

# ---------------------------------------------------------------------------------------------
CSS = f'''
@page {{ size: Letter; margin: 0.7in 0.75in 0.8in 0.75in; }}
* {{ box-sizing: border-box; }}
html {{ -webkit-print-color-adjust: exact; print-color-adjust: exact; }}
body {{ margin: 0; font-family: "IBM Plex Sans", Arial, sans-serif; color: {INK2}; font-size: 9.6pt; line-height: 1.46; }}
h1, h2, h3 {{ font-family: "Host Grotesk", "IBM Plex Sans", Arial, sans-serif; color: {INK}; font-weight: 500; letter-spacing: -0.01em; }}
h2 {{ font-size: 14pt; margin: 14pt 0 4pt; color: {EMERALD}; break-after: avoid; }}
h3 {{ font-size: 11.5pt; margin: 14pt 0 4pt; break-after: avoid; }}
p {{ margin: 0 0 7pt; }}
.cover {{ break-after: page; }}
.cover .brand {{ display: flex; align-items: center; justify-content: space-between; padding-bottom: 14pt; border-bottom: 1px solid {RULE}; }}
.cover .brand img {{ height: 46pt; }}
.cover .brand span {{ font-size: 10pt; color: {MUTED}; }}
.cover .bar {{ height: 4pt; background: linear-gradient(90deg, {EMERALD}, {COOL}); margin: 0 0 28pt; }}
.cover h1 {{ font-size: 28pt; line-height: 1.08; margin: 20pt 0 10pt; max-width: 6.2in; }}
.cover .sub {{ font-size: 13pt; color: {INK2}; max-width: 5.6in; margin-bottom: 18pt; }}
.cover .meta {{ font-size: 9.5pt; color: {MUTED}; margin-bottom: 18pt; }}
.cover .photo {{ height: 2.35in; background-size: cover; background-position: center; filter: grayscale(1) contrast(1.05); border-radius: 4pt; margin-bottom: 20pt; }}
.keys {{ display: grid; grid-template-columns: 1fr 1fr; gap: 10pt 22pt; }}
.keys div {{ border-top: 2px solid {EMERALD}; padding-top: 6pt; font-size: 9.8pt; }}
.keys b {{ display: block; color: {INK}; font-size: 10.5pt; margin-bottom: 2pt; }}
.pull {{ font-family: "Host Grotesk", Arial, sans-serif; font-size: 13pt; line-height: 1.4; color: {INK}; border-left: 3px solid {EMERALD}; padding: 2pt 0 2pt 12pt; margin: 12pt 0 14pt; break-inside: avoid; }}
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
.uses {{ display: grid; grid-template-columns: 1fr 1fr; gap: 8pt 16pt; margin: 8pt 0 10pt; break-inside: avoid; }}
.uses div {{ border: 1px solid {RULE}; border-radius: 4pt; padding: 8pt 10pt; font-size: 9.6pt; }}
.uses b {{ display: block; color: {INK}; margin-bottom: 2pt; }}
.checks {{ margin: 8pt 0 12pt; break-inside: avoid; border-top: 2px solid {EMERALD}; }}
.checks .row {{ display: grid; grid-template-columns: 1.35in 1fr 1fr; gap: 12pt; padding: 7pt 0; border-bottom: 1px solid {RULE}; font-size: 9.4pt; }}
.checks .row.head {{ font-size: 8.4pt; color: {MUTED}; text-transform: uppercase; letter-spacing: 0.04em; padding: 5pt 0; }}
.checks .row b {{ color: {INK}; }}
.case {{ background: {PAPER}; border: 1px solid {RULE}; border-left: 4px solid {EMERALD}; border-radius: 4pt; padding: 10pt 14pt; margin: 10pt 0 12pt; break-inside: avoid; }}
.case .tag {{ font-size: 8.5pt; text-transform: uppercase; letter-spacing: 0.05em; color: {EMERALD}; font-weight: 600; }}
.case h3 {{ margin: 2pt 0 4pt; }}
.case p {{ margin: 0; font-size: 9.6pt; }}
.small {{ font-size: 8pt; line-height: 1.45; color: {MUTED}; }}
.small b {{ color: {INK2}; }}
.endnotes {{ border-top: 1px solid {RULE}; margin-top: 16pt; padding-top: 6pt; }}
.endnotes .lead {{ font-size: 8pt; color: {MUTED}; margin: 0 0 4pt; }}
.endnotes ol {{ padding-left: 14pt; font-size: 8pt; color: {MUTED}; }}
.method {{ font-size: 8.2pt; line-height: 1.45; }}
.method table {{ width: 100%; border-collapse: collapse; margin: 4pt 0 10pt; }}
.method th {{ text-align: left; font-weight: 600; color: {INK}; border-bottom: 1.5px solid {INK}; padding: 4pt 6pt 4pt 0; font-size: 8.4pt; }}
.method td {{ border-bottom: 1px solid {RULE}; padding: 4pt 6pt 4pt 0; vertical-align: top; }}
.defs {{ columns: 3; column-gap: 16pt; font-size: 7.8pt; line-height: 1.45; }}
.defs p {{ break-inside: avoid; }}
.defs b {{ color: {INK}; display: block; }}
.pagebreak {{ break-before: page; }}
sup {{ font-size: 7pt; color: {EMERALD}; }}
'''

PUBF = 'Franklin Templeton Institute, “Building Better Portfolios with Private Markets: Rethinking Retirement,” August 2026'
NOTE_TEXT = {
 'markowitz': 'Harry Markowitz, “Portfolio Selection,” <i>The Journal of Finance</i>, vol. 7, no. 1, March 1952.',
 'census': 'US Census Bureau, “Older Adults Outnumber Children in 11 States and Nearly Half of U.S. Counties,” press release CB25-99, June 26, 2025, as cited in ' + PUBF + '.',
 'undesa': 'United Nations Department of Economic and Social Affairs (UNDESA) and Macrobond; analysis by the Franklin Templeton Institute as of July 2024, based on UNDESA medium-fertility population projections, as published in ' + PUBF + '. There is no assurance that any projection will be realized.',
 'callan': 'Callan, “Unprecedented Territory—and the Inherent Limits of Diversification,” May 13, 2022, as cited in ' + PUBF + '.',
 'ex1': PUBF + ', Exhibit 1. Data: FactSet, MSCI and Bloomberg Indices. Stocks: MSCI USA Index; bonds: Bloomberg US Aggregate Index; calendar-year total returns, 1976–2025.',
 'stats6040': 'MSCI, Bloomberg and FactSet; analysis by the Franklin Templeton Institute as of December 31, 2025, using the MSCI USA Total Return Index and the Bloomberg US Aggregate Total Return Index with annual rebalancing, as published in ' + PUBF + '.',
 'corr': PUBF + ', Exhibits 2 and 3. Data: Bloomberg. Index providers: S&amp;P Dow Jones Indices, MSCI, Bloomberg, Cliffwater, HFR, NCREIF and Burgiss.',
 'calstrs': 'California State Teachers’ Retirement System (CalSTRS), Investment Portfolio, May 2026 (target allocations as of April 30, 2022 and May 31, 2026; assets as of May 31, 2026), as reported in ' + PUBF + '.',
 'dcalta': 'Defined Contribution Alternatives Association (DCALTA) and CEM Benchmarking, report of September 2025, as cited in ' + PUBF + '.',
 'ex5': PUBF + ', Exhibit 5 and accompanying text, citing Interval Fund Tracker (2021) and Investment Company Institute, “Interval Funds: Operational Challenges and the Industry’s Way Forward” (accessed January 17, 2022).',
 'rule23c3': 'US Securities and Exchange Commission, Rule 23c-3 under the Investment Company Act of 1940 (periodic repurchase offers by interval funds).',
 'pitchbook': 'PitchBook, 2030 Private Market Horizons report, forecasts generated April 17, 2026, as reported in ' + PUBF + ', Exhibit 6 and accompanying text, which is also the source of the US$3.2 trillion estimate of evergreen fund assets. Geography: global. PitchBook historical data do not include evergreen structures; “evergreen” includes insurance assets of Blackstone, KKR, Blue Owl Capital, The Carlyle Group, Ares Management, Apollo Global and Brookfield.',
 'eo': 'Executive Order “Democratizing Access to Alternative Assets for 401(k) Investors,” August 7, 2025; US Department of Labor guidance on selecting plan investments, March 2026, as described in ' + PUBF + '.',
 'ex7': PUBF + ', Exhibit 7. Data: S&amp;P Dow Jones Indices, Bloomberg and US Bureau of Labor Statistics; analysis by the Franklin Templeton Institute.',
 'cdc': 'Centers for Disease Control and Prevention, National Center for Health Statistics, “Mortality in the United States, 2022,” NCHS Data Brief No. 492, March 2024.',
 'irs': 'Internal Revenue Service, “Retirement plan and IRA required minimum distributions FAQs”; SECURE 2.0 Act of 2022, sections 107 and 325.',
 'ex8': 'Role framework of T. Davidow Consulting, LLC and the FT Academy, as published in ' + PUBF + ', Exhibit 8; adapted by Goodfellow Capital Markets.',
 'ex9': PUBF + ', Exhibit 9 and accompanying text (sample asset allocation, for illustration only).',
 'cases': PUBF + ', case studies and Exhibits 10–14. Hypothetical results calculated by the Franklin Templeton Institute using data from MSCI, Bloomberg, MSCI Private Capital Solutions, Cliffwater, NCREIF, Giliberto-Levy and PitchBook, with fee assumptions based on Morningstar, “Global Investor Experience Study: Fees and Expenses,” March 30, 2022. See the Appendix for indexes and methodology.',
}
NOTE_ORDER = []
def n(key):
    assert key in NOTE_TEXT, key
    if key not in NOTE_ORDER: NOTE_ORDER.append(key)
    return f'<sup>{NOTE_ORDER.index(key) + 1}</sup>'

CORR_IDX = ('Indexes: US equities, S&amp;P 500; global equities, MSCI AC World; global bonds, Bloomberg Global Aggregate; US bonds, Bloomberg US Aggregate; '
            'US corporate bonds, Bloomberg US Corporate; US Treasuries, Bloomberg US Treasury; US high yield, Bloomberg US Corporate High Yield; emerging markets, MSCI Emerging Markets; '
            'EAFE, MSCI EAFE; commodities, Bloomberg Commodity; private credit, Cliffwater Direct Lending; hedge funds, HFRX Global Hedge Fund; real estate, NCREIF Property; '
            'relative value, HFRX Relative Value Arbitrage; equity hedge, HFRX Equity Hedge; private equity, Burgiss Private Equity; hedge fund macro, HFRX Macro/CTA.')
CASE_NOTE = ('Hypothetical, back-tested results calculated from index data, January 2012 to March 2026, rebalanced quarterly, after the fee assumptions described in the Appendix. '
             'They do not represent any actual account or investment and do not reflect the performance of any Goodfellow offering. “Difference” in annualized return is the figure labelled alpha in the original analysis. '
             'Sharpe ratios reported in that analysis are not shown: the same 60/40 portfolio is given 0.36 in one case study and 0.62 in the other, with identical return and volatility, and we could not reconcile the two. '
             'Indexes are unmanaged and cannot be invested in directly. <b>Past performance, actual or hypothetical, does not guarantee future results.</b>')
CASE_NOTE_B = ('Hypothetical, back-tested results calculated from index data, January 2012 to March 2026, rebalanced quarterly, after the fee assumptions described in the Appendix; not any actual account or Goodfellow offering. “Difference” and the omission of Sharpe ratios are as explained under Exhibit 11. '
             'Indexes are unmanaged and cannot be invested in directly. <b>Past performance, actual or hypothetical, does not guarantee future results.</b>')

doc = f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Retirement beyond stocks and bonds: where private markets fit</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Host+Grotesk:wght@400;500;600&family=IBM+Plex+Sans:ital,wght@0,400;0,500;0,600;1,400&display=swap">
<style>{CSS}</style></head><body>

<section class="cover">
  <div class="brand"><img src="logo.png" alt="Goodfellow Capital Markets"><span>Goodfellow Insights</span></div>
  <div class="bar"></div>
  <div class="meta">January 2027 &nbsp;&nbsp;|&nbsp;&nbsp; Private markets and retirement</div>
  <h1>Retirement beyond stocks and bonds: where private markets fit</h1>
  <p class="sub">Retirements are getting longer, inflation is harder to predict and the stock-bond hedge failed in 2022. What large institutions do differently, how access has opened up for individual investors, and two hypothetical households that show the trade-offs.</p>
  <div class="photo" style="background-image:url('photo.jpg')"></div>
  <div class="keys">
    <div><b>2022 broke the pattern</b>In fifty years of data from 1976, 2022 was the only calendar year in which US stocks and US bonds both lost money.{n('ex1')}</div>
    <div><b>The hedge has weakened</b>The correlation of US stocks with US bonds moved from {num(-0.25)} in 2002–2012 to +0.31 in 2013–2025.{n('corr')}</div>
    <div><b>An access gap</b>Defined benefit plans hold roughly 30% in alternative investments; defined contribution plans hold less than 1%.{n('dcalta')}</div>
    <div><b>Doors are opening</b>Evergreen funds have brought minimums as low as US$2,500, but they come with limited liquidity and their own costs.{n('ex5')}</div>
  </div>
</section>
<main class="col">

<h2>A retirement portfolio now has two harder jobs</h2>
<p>Every retirement portfolio has to do two things. While its owner is working, it has to grow. Once the paychecks stop, it has to pay, year after year, without running dry. For most of the past four decades, a mix of about 60% stocks and 40% bonds did both jobs well enough that few people questioned it. Inflation and interest rates were falling for much of that time, so bonds tended to rally when stocks struggled, and the combination was smoother than either half on its own.</p>
<p>The idea behind the mix goes back to Harry Markowitz’s 1952 work on portfolio selection, which showed that holding assets that do not move together can lower the risk of a portfolio for a given expected return.{n('markowitz')} The insight still holds. What has changed is whether stocks and bonds, by themselves, still provide enough of it, and whether a portfolio built for a shorter, lower-inflation retirement fits the one people now face.</p>

<h3>Four pressures on the old approach</h3>
<div class="uses">
  <div><b>People live longer</b>A longer retirement means more years of withdrawals and more exposure to bad market years along the way. The portfolio has to keep growing after retirement, not just preserve what was saved.</div>
  <div><b>Inflation is less predictable</b>Higher or more volatile inflation raises the income a retiree needs each year and erodes the value of fixed payments, including bond coupons.</div>
  <div><b>Careers are less linear</b>With defined contribution plans, workers carry the saving and investing risk themselves. Gig work, career changes and automation, including artificial intelligence, can interrupt contributions.</div>
  <div><b>Markets move together more</b>Correlations among traditional assets have risen over the past two decades and tend to jump in a crisis, just when diversification is needed most.</div>
</div>
<p>The demographic shift is already visible in the data. The US population aged 65 and over reached 61.2 million in 2024, up 3.1% in a year. From 2020 to 2024 that group grew 13.0%, while the working-age population, those aged 18 to 64, grew 1.4% and the number of children fell 1.7%.{n('census')} US life expectancy has risen from roughly 75 years in the 1990s to about 79 today, and United Nations projections put it near 81 within the next decade.{n('undesa')}</p>
<p>None of this means the 60/40 portfolio is broken. It means the job description has grown. A retirement portfolio may now need more sources of return, more sources of income and more protection against inflation than two asset classes can supply. Private markets, such as private equity, private credit, private real estate and infrastructure, are one place to look. They also bring real costs: limited liquidity, higher fees, complex structures and valuations that are estimated rather than priced every day. The rest of this paper looks at both sides.</p>

<h2>When stocks and bonds fall together</h2>
<p>In 2022, US stocks and US bonds both fell by double digits. For investors taught that bonds cushion stock losses, it was a jolt. It was also rare: Callan has found that the only other calendar years since 1926 in which both stocks and bonds lost money were 1931 and 1969.{n('callan')}</p>
<p>Exhibit 1 shows every calendar year from 1976 to 2025 for a portfolio of 60% US stocks and 40% US bonds. US stocks fell in nine of those fifty years and US bonds in five, but 2022 is the only year in which both fell. In the four other years when bonds lost money, rising stocks carried the portfolio to a gain. The 60/40 mix had a negative year seven times; only 2008 was worse than 2022.</p>

<div class="exhibit"><div class="cap"><b>Exhibit 1: Fifty years of a 60/40 portfolio{n('ex1')}</b><span>Calendar-year total return band, 1976–2025</span></div>{ex1()}
<p class="note">Stocks are represented by the MSCI USA Index and bonds by the Bloomberg US Aggregate Index; total returns. Annual returns are published only within five-percentage-point bands, so exact annual returns are not shown. Indexes are unmanaged, do not reflect fees, expenses or sales charges, and cannot be invested in directly. <b>Past performance does not guarantee future results.</b></p></div>

<p>Over the long run the mix has served investors well. From 1980 through 2025 it returned 10.3% a year with a standard deviation of 11.2%, based on the MSCI USA Index and the Bloomberg US Aggregate Index rebalanced annually.{n('stats6040')} The question is not whether it worked, but whether the conditions that made it work, above all the tendency of bonds to rise when stocks fall, can be relied on in the decades ahead.</p>

<h3>The hedge has weakened</h3>
<p>Correlation measures how closely two investments move together, from +1 (in lockstep) through 0 (no relationship) to −1 (opposite directions). Comparing the eleven years from 2002 to 2012 with the thirteen years from 2013 to 2025 shows how much the relationships have shifted. The correlation of US stocks with US bonds rose from {num(-0.25)} to +0.31, and with global bonds from 0.01 to 0.48. Stocks and bonds still diversify each other to a degree, but far less reliably than before.</p>
<p>Within equities, there was little diversification to begin with: global, developed international and emerging markets stocks all showed correlations of roughly 0.8 or higher with US stocks in both periods. Several hedge fund strategies were also closely tied to stocks in the later period, between 0.81 and 0.87. The clearest exception was private real estate, whose correlation with US stocks moved from 0.32 to {num(-0.29)}.</p>

<div class="exhibit"><div class="cap"><b>Exhibit 2: How closely other assets tracked US stocks{n('corr')}</b><span>Correlation with US equities, two periods</span></div>{ex2()}
<p class="note">Correlations are based on rolling annual total returns over 2002–2012 and 2013–2025. Rows are sorted by the 2013–2025 value. {CORR_IDX} Private real estate and private equity indexes are based on appraisals and reported with a lag, which can make them look less correlated with public markets than they are. Indexes are unmanaged and cannot be invested in directly. <b>Past performance does not guarantee future results.</b></p></div>

<p>The same two periods seen from the bond side tell a similar story. US bonds became almost interchangeable with Treasuries and corporate bonds, their link to stocks and emerging markets turned positive, and their link to high yield grew stronger. A few assets kept a low or negative correlation with bonds in the later period: commodities, private credit, real estate and, at close to zero, equity hedge, hedge fund macro and private equity.</p>

<div class="exhibit"><div class="cap"><b>Exhibit 3: How closely other assets tracked US bonds{n('corr')}</b><span>Correlation with US aggregate bonds, two periods</span></div>{ex3()}
<p class="note">Values are the US bonds row and column of the published correlation matrices. Correlations are based on rolling annual total returns. Indexes as listed under Exhibit 2. Correlation is an imperfect measure: it captures whether two assets move in the same direction, not how far, and smoothed or lagged index data can understate it. <b>Past performance does not guarantee future results.</b></p></div>

<h2>What large institutions do differently</h2>
<p>Pension funds and endowments started from the same 60/40 template, using it as a stand-in for the market as a whole. Over several decades many of them moved well beyond it, adding real estate, private equity, hedge fund strategies and inflation-linked assets. Their aims were the ones retirees now share: more sources of growth, steadier income, protection against inflation and less dependence on the direction of public markets.</p>
<p>The California State Teachers’ Retirement System (CalSTRS), which managed about US$417.3 billion as of May 31, 2026, is a useful example.{n('calstrs')} Its 2026 targets put only about half of the portfolio, 52%, in public stocks and bonds. Between April 2022 and May 2026 it cut its public equity target by six percentage points and raised its targets for inflation-sensitive assets, real estate, private equity and fixed income. By our addition of its targets, the sleeves outside public equity, fixed income and cash rose from {ALT22}% to {ALT26}% of the portfolio.</p>

<div class="exhibit"><div class="cap"><b>Exhibit 4: A large pension fund’s target mix{n('calstrs')}</b><span>CalSTRS target allocation, 2022 and 2026</span></div>{ex4()}
<p class="note">Targets for collaborative strategies and strategic overlay were 0% at both dates and are not shown. Targets are policy weights, not actual holdings, and may change.</p></div>

<p>Institutions have advantages individuals usually lack: long horizons, no need to sell in a hurry, dedicated teams to find and vet managers, and the scale to negotiate fees. The gap shows up clearly in retirement plans. Research by the Defined Contribution Alternatives Association (DCALTA) and CEM Benchmarking found that defined benefit pension plans hold roughly 30% in alternative investments, while defined contribution plans such as 401(k)s hold less than 1%.{n('dcalta')} The reasons include access, investor education, product structure and fiduciary concerns about liquidity, fees and valuation.</p>
<div class="pull">Defined benefit plans hold about 30% in alternatives. The 401(k) plans that now carry most Americans’ retirement savings hold less than 1%.</div>

<h2>How access has opened up</h2>
<p>Until recently, most private market funds were open only to investors with about US$5 million or more in investments, required commitments of US$1 million or more and locked up capital for seven to ten years. Newer structures have changed that. Interval funds and tender-offer funds, often grouped as evergreen funds, are offered continuously, value their holdings regularly, report on a Form 1099 rather than a K-1, do not call capital over time and can have minimums as low as US$2,500.{n('ex5')}</p>
<p>They are not a liquid substitute for a mutual fund. An interval fund must offer to buy back between 5% and 25% of its shares at set intervals, usually quarterly; a tender-offer fund makes repurchase offers when its board decides to.{n('rule23c3')} In a period of heavy redemption requests, investors may get back only part of what they ask for. The assets inside remain illiquid and should be treated as long-term holdings.</p>

<div class="exhibit"><div class="cap"><b>Exhibit 5: Four ways to hold private market assets{n('ex5')}</b><span>Typical minimums and features by structure</span></div>{ex5()}
<p class="note">Typical ranges in US dollars; terms vary by fund. Interval funds are required to make periodic repurchase offers; tender-offer funds and non-traded REITs typically offer quarterly liquidity at the board’s discretion. Valuation frequency, fees and liquidity terms differ between funds; read each fund’s offering documents.</p></div>

<p>Investor demand is already visible in the evergreen market, and policy is moving in the same direction. Evergreen fund assets have been estimated at about US$3.2 trillion, and PitchBook projects that they could approach US$5.2 trillion within five years, with private credit and infrastructure at the center, and that total private capital assets could grow from US$20.3 trillion in 2025 to US$26.7 trillion in 2030 in its base case.{n('pitchbook')}</p>

<div class="exhibit"><div class="cap"><b>Exhibit 6: The private capital market, now and in 2030{n('pitchbook')}</b><span>Global assets under management, US$ trillions</span></div>{ex6()}
<p class="note">The 2025 total, the 2030 totals and the 2030 split are as published. The 2025 evergreen figure is a published estimate of evergreen fund assets; the 2025 drawdown figure (≈) is our subtraction, US$20.3 trillion less US$3.2 trillion, and is approximate. Evergreen includes the insurance assets of several large managers. The forecaster also publishes a range around its base case and annual figures for 2015–2024, which are not reproduced here. Forecasts are not guarantees.</p></div>

<p>An August 2025 executive order directed the Department of Labor to revisit its guidance on alternative assets in 401(k) plans. In March 2026 the department issued guidance on how plan fiduciaries should select investments. As described in published commentary, it does not list permitted or prohibited asset classes; it sets out a process, with a safe harbor that names factors to weigh, including performance, fees, liquidity, valuation, benchmarks and complexity.{n('eo')} Plan sponsors are likely to move carefully, and target-date funds have so far been slow to add private assets.</p>

<h2>Planning rules that deserve a second look</h2>
<p>Retirement planning has long relied on simple rules. They are easy to explain and easy to follow, which is their strength. Each one, though, rests on assumptions that are worth testing against today’s conditions.</p>
<div class="checks">
  <div class="row head"><span>Rule</span><span>What it assumes</span><span>What to ask now</span></div>
  <div class="row"><b>Age in bonds</b><span>Hold your age as a percentage in bonds, so a 60-year-old holds 60% bonds and 40% stocks. Risk should fall steadily with age.</span><span>Will a retirement that may last decades need more growth than the rule allows? It was devised when people retired at 65 and life expectancy was in the low 70s.</span></div>
  <div class="row"><b>The 4% rule</b><span>Withdraw 4% of the portfolio in the first year of retirement, then raise the dollar amount with inflation each year.</span><span>What if inflation and returns differ from the history behind the rule? After 2021 US inflation rose to levels last seen in the 1980s.</span></div>
  <div class="row"><b>Monte Carlo odds</b><span>Thousands of simulated paths, built from historical returns, volatility and correlations, give a probability of success.</span><span>Which data drive the simulations? Inputs drawn from a period of higher returns, lower correlations and lower inflation can make a 90% success rate look sturdier than it is.</span></div>
</div>
<p>The last point matters most. A planning tool is only as good as its inputs. If they assume bonds will offset stock losses and inflation will stay low, the plan inherits those assumptions. A bad year such as 2022 can then push investors to take on more risk to make up the shortfall, at exactly the wrong time. Advisors should ask what data a tool uses, how recent it is and what happens to the plan if the next ten years look nothing like the last forty.</p>

<h3>Sequence risk: when the bad year arrives matters</h3>
<p>Standard deviation measures how much returns vary. Retirees face two risks it does not capture. The first is sequence-of-returns risk: a large loss early in retirement does far more damage than the same loss later, because withdrawals lock it in and leave less capital to recover.</p>
<p>One published illustration makes the point with a deliberately severe example: a retiree whose withdrawal is set at 4% plus the inflation rate. In 2022, with the 60/40 portfolio down 17.8% and inflation at 8.0%, that withdrawal would have been 12% of the portfolio, for a combined hit of 29.8%. In an average year from 1980 to 2025, excluding 2022, the portfolio returned 9.7% against inflation of 3.2%, leaving a small gain after withdrawals.</p>

<div class="exhibit"><div class="cap"><b>Exhibit 7: A bad first year compared with an average one{n('ex7')}</b><span>Simplified withdrawal illustration</span></div>{ex7()}
<p class="note">The 60/40 portfolio is 60% S&amp;P 500 Index and 40% Bloomberg US Aggregate Index; inflation is the Consumer Price Index for All Urban Consumers. The historical average covers calendar years 1980 to 2025 excluding 2022. Figures are as published; the historical withdrawal is rounded to 7% (4% + 3%), and the total impact of +2.5% appears to use the unrounded 3.2% inflation figure. This simplification adds the inflation rate to the withdrawal rate. Under the conventional 4% rule the dollar withdrawal rises with inflation, so a 2022 retiree’s second-year withdrawal would be 4.32% of the starting balance (4% × 1.08), not 12%; the exhibit is a stress illustration, not a description of that rule. For illustration only. <b>Past performance does not guarantee future results.</b></p></div>

<p>One common defence is a cash reserve, sometimes called a bucket approach: keeping one to two years of planned withdrawals in cash or short-term holdings so that a market fall does not force sales at low prices. The rest of the portfolio stays invested and has time to recover. A reserve has a cost, since cash usually earns less than a diversified portfolio over time, but it can make a long-term plan easier to stick to.</p>
<p>The second risk is longevity, the chance of outliving savings. US life expectancy at birth was 74.8 years for men and 80.2 years for women in 2022, according to the Centers for Disease Control and Prevention.{n('cdc')} Those averages include deaths at younger ages, so people who reach 65 can usually expect to live past them, and many retirees now travel, work part time and spend more in the early years of retirement than older rules of thumb assumed. A plan should provide for that.</p>

<h2>Accounts, taxes and required distributions</h2>
<p>Institutions rarely pay tax; individuals do. That makes asset location, the choice of which account holds which investment, almost as important as asset allocation. Tax-deferred accounts such as IRAs can be a sensible home for alternatives with long holding periods or income taxed at ordinary rates, such as private credit interest. Some private partnerships, particularly those that use leverage, can generate unrelated business taxable income inside an IRA, so the structure of each holding needs review with a tax advisor.</p>
<p>It also helps to look across all of a household’s retirement accounts rather than one at a time. Many 401(k) plans offer a short menu with few or no private market options. An IRA usually offers more choice, so a household might hold a larger share of its alternatives in IRAs to balance the limits of its workplace plan.</p>
<p>Required minimum distributions (RMDs) add another constraint. Under the SECURE 2.0 Act, traditional IRAs, SEP and SIMPLE IRAs and most workplace plans must begin paying out at age 73 for people who turn 72 after 2022, rising to age 75 in 2033. Roth IRAs have no RMDs during the owner’s lifetime, and from 2024 the same applies to Roth accounts in workplace plans.{n('irs')} Because RMDs must be paid in cash or in kind each year, an account that holds illiquid investments needs enough liquid assets alongside them to meet the payments.</p>
<h2>Building the allocation</h2>
<p>Once the goals are clear, building income for later or sustaining income now, the question is which investments serve them and where the money should come from. A practical way to frame this is by the role each holding plays: growth, income, defence or inflation protection. Some assets play more than one role. Real estate, held as equity or as debt, appears in all four in the framework below; commodities appear in two.</p>

<div class="exhibit"><div class="cap"><b>Exhibit 8: The roles different assets can play{n('ex8')}</b><span>Assets grouped by portfolio role</span></div>{ex8()}
<p class="note">Adapted by Goodfellow from a published role framework. The original lists real estate equity and real estate debt separately under growth, income and defensive roles, and real estate in general under inflation hedging; they are combined in one row here. Classifications are general and an individual investment may behave differently.</p></div>

<p>Thinking in roles also suggests where to fund a private allocation. In one published sample portfolio,{n('ex9')} private equity is funded from US large-cap stocks, private real estate equity from listed REITs, private credit from core fixed income and private real estate debt from the commodity sleeve, treated there as a defensive holding; real estate debt could also be funded from fixed income. Together the private sleeves make up 30% of the portfolio.</p>

<div class="exhibit"><div class="cap"><b>Exhibit 9: Where a private allocation can come from{n('ex9')}</b><span>Sample allocation and funding sources</span></div>{ex9()}
<p class="note">Weights are as published; the public sleeves after funding (70%) and the private sleeves (30%) together sum to 100%. A hypothetical illustration only, not a recommendation and not the composition of any fund or Goodfellow offering.</p></div>

<h2>Two hypothetical households</h2>
<p>To show how this might work in practice, a published analysis models two households, one saving for retirement and one beginning to draw on its savings. We describe them in our own terms. In both cases the analysis focuses on a US$1 million retirement account and compares a portfolio with private markets against a 60/40 portfolio from January 2012 to March 2026. The results are hypothetical and back-tested, built from index returns after assumed fees; the Appendix explains how.</p>

<div class="case"><div class="tag">Case 1 · Accumulation</div><h3>Household A: saving for a retirement 20 years away</h3>
<p>A married couple, both 45, plan to retire in 20 years. One works in asset management; the other owns a design business. They have two children, aged 15 and 12, whose education is funded through 529 plans. Their goal for the retirement account is long-term growth, and their income, balance sheet, experience with investing and long horizon make them reasonable candidates for illiquid investments.</p></div>

<p>With growth as the aim, the model allocates 55% to equities (tax-managed), 25% to fixed income and 20% to private markets, split equally among private equity, private real estate equity and private real estate debt. Over the period, the US$1 million would have grown to about US$2.83 million, against about US$2.31 million for the 60/40 portfolio. The annualized return was 1.5 percentage points higher, 7.6% against 6.1%, and the standard deviation was lower, 8.9% against 9.8%.{n('cases')}</p>

<div class="exhibit"><div class="cap"><b>Exhibit 10: Household A balance sheet{n('cases')}</b><span>Hypothetical, US$</span></div>{balance(BS_A, 5750000, 750000, 'Hypothetical balance sheet of Household A, showing assets and liabilities by category')}
<p class="note">As in the original, annual income is listed with assets and annual spending with liabilities. For illustration only.</p></div>


<div class="exhibit"><div class="cap"><b>Exhibit 11: Household A, hypothetical results{n('cases')}</b><span>January 2012–March 2026</span></div>{results(CASE_A)}
<p class="note">Bars are scaled within each measure and start at zero. {CASE_NOTE}</p></div>

<div class="case"><div class="tag">Case 2 · Decumulation</div><h3>Household B: turning savings into income</h3>
<p>A married couple, both 65, are entering retirement. One has already stopped working; the other will step down from running the family’s construction company at the end of the year. Their son is 45 and has 13-year-old twins. Both spouses are healthy and active and plan to travel. Having built their savings, they now want the retirement portfolio to keep growing while it pays them an income.</p></div>

<div class="exhibit"><div class="cap"><b>Exhibit 12: Household B balance sheet{n('cases')}</b><span>Hypothetical, US$</span></div>{balance(BS_B, 5000000, 100000, 'Hypothetical balance sheet of Household B, showing assets and liabilities by category')}
<p class="note">As in the original, annual income is listed with assets and annual spending with liabilities. The home carries no mortgage. For illustration only.</p></div>

<p>Because this household needs income and may be retired for a long time, the model uses a smaller private allocation, 15%, split equally among private credit, private real estate equity and private real estate debt, alongside 55% equities and 30% fixed income. Private credit and real estate debt are mainly sources of income, and their contractual payments may help steady the portfolio in weak markets, which matters most when withdrawals have begun.</p>
<p>Over the same period the account would have grown to about US$2.51 million, against about US$2.31 million for the 60/40 portfolio, with a higher annualized return (6.7% against 6.1%) and a lower standard deviation (8.6% against 9.8%). For an income-focused household the more important change is yield: the estimated portfolio yield rises from 2.29% to 3.12%.{n('cases')}</p>


<div class="exhibit"><div class="cap"><b>Exhibit 13: Household B, hypothetical results{n('cases')}</b><span>January 2012–March 2026</span></div>{results(CASE_B)}
<p class="note">Bars are scaled within each measure and start at zero. {CASE_NOTE_B}</p></div>

<p>These cases show what a diversified allocation did over one particular period on paper. They do not show what it will do. The period from 2012 to 2026 included a long stretch of low interest rates, and results for private markets depend heavily on the indexes, fees and time frame chosen. Private market indexes based on appraisals report smoother returns than a real investor would experience, and an actual portfolio would face manager selection, cash drag, liquidity limits and costs that an index does not.</p>

<h3>A 25-year income path</h3>
<p>The same analysis projects Household B’s retirement account from age 65 to 90. Its assumptions: the portfolio grows at the historical average of its underlying asset classes, net of fees; expenses start at US$100,000 a year and rise 2% a year; distributions begin at 72, set at 4% of the previous year-end value and then raised 2% a year. On those assumptions the account grows from US$1.0 million to about US$2.4 million while paying out a rising income that covers about half of the household’s expenses each year, leaving room to spend more or to leave more to heirs.</p>

<div class="exhibit"><div class="cap"><b>Exhibit 14: Household B, a hypothetical 25-year projection{n('cases')}</b><span>55/30/15 portfolio, ages 65 to 90</span></div>{ex14()}
<p class="note">Year-end values. Assets grow at the portfolio’s assumed average total return, net of fees, after the distribution is deducted. The first distribution, at age 72, is 4% of the prior year-end value; later distributions grow 2% a year; expenses grow 2% a year. All 26 annual values are plotted as published; labels show selected years. A projection based on assumptions, not a forecast; actual returns will vary from year to year and may be negative, which would change the outcome. For illustration only.</p></div>


<h2>What to take from this</h2>
<p>Stocks and bonds remain the foundation of most retirement portfolios. The case for looking further rests on the job they are now asked to do: fund retirements that may last decades, keep pace with less predictable inflation and hold up when both fall at once. Institutions answered that challenge long ago; individual investors now have access to many of the same tools, with lower minimums and more flexible terms.</p>
<p>Several practical points follow:</p>
<ul>
  <li><b>Plan for two phases.</b> Saving and spending call for different mixes. Growth-oriented private assets suit the accumulation years; income-oriented assets such as private credit and real estate debt suit decumulation.</li>
  <li><b>Start from roles, not products.</b> Decide what each holding is meant to do, then fund it from the part of the portfolio that does the same job today.</li>
  <li><b>Use the whole household.</b> Look across workplace plans, IRAs and taxable accounts, and place illiquid holdings where taxes, RMDs and cash needs can be managed.</li>
  <li><b>Size for liquidity.</b> Keep enough liquid assets to meet withdrawals, RMDs and emergencies without relying on fund repurchase offers.</li>
  <li><b>Revisit the plan.</b> Test planning tools against current assumptions and review the plan regularly, especially after a large market move.</li>
</ul>
<p>We expect more target-date funds and managed accounts to include private assets over time, but the shift will be gradual as plan sponsors, regulators and investors grow comfortable with the trade-offs. Used with care and sized appropriately, private markets can broaden the sources of growth and income in a retirement plan. They are not suitable for every investor.</p>

<h3>How Goodfellow can help</h3>
<p>Goodfellow Capital Markets is an investment banking and capital markets firm. We help sponsors raise capital and we work with investors and their advisors on private offerings, including real estate programs and 1031 exchange solutions, with securities offered through MIT Associates, LLC, Member FINRA/SIPC. To discuss how private market investments might fit a retirement plan or a capital raise, contact our team at (657) 831-3559 or info@goodfellowcm.com.</p>

<h3>Risks to weigh</h3>
<ul>
  <li><b>Illiquidity.</b> Private investments and the funds that hold them can be hard or impossible to sell quickly. Evergreen funds limit repurchases, and requests may be met only in part.</li>
  <li><b>Loss of capital.</b> Private equity, private credit and private real estate can lose value, and investors can lose some or all of their investment.</li>
  <li><b>Fees and complexity.</b> Private market funds generally charge more than traditional funds, may include performance fees, and have complex terms.</li>
  <li><b>Valuation.</b> Holdings are valued by estimates or appraisals rather than market prices, so reported values may lag and may understate volatility.</li>
  <li><b>Hypothetical results.</b> Back-tested and projected figures in this paper are based on indexes and assumptions, not on actual investments.</li>
  <li><b>Taxes and distributions.</b> Some structures create tax reporting or IRA tax issues, and illiquid holdings can complicate required distributions.</li>
</ul>

<div class="endnotes">
<p class="lead">Goodfellow has not independently verified third-party data. Figures are as published by the sources below.</p>
<ol>
{''.join(f'<li>{NOTE_TEXT[k]}</li>' for k in NOTE_ORDER)}
</ol></div>
</main>

<section>
<div style="break-inside: avoid"><h2>Appendix: how the case-study figures were built</h2>
<div class="method">
<p>The hypothetical results in Exhibits 11, 13 and 14 come from the published analysis cited in endnote {NOTE_ORDER.index('cases') + 1}. We summarize its stated method here; we did not recalculate the results.</p>
<table>
<tr><th style="width:22%">Portfolio component</th><th style="width:34%">Index used</th><th>How returns were made net of fees</th></tr>
<tr><td>Equity</td><td>MSCI ACWI Total Return Index</td><td>1.46% a year deducted from quarterly returns</td></tr>
<tr><td>Fixed income</td><td>Bloomberg Global Aggregate Total Return Index (unhedged, US$)</td><td>0.43% a year deducted from quarterly returns</td></tr>
<tr><td>Private equity</td><td>MSCI Private Capital Solutions US Private Equity (all categories)</td><td>Index based on fund returns that are already net of fees</td></tr>
<tr><td>Private credit (direct lending)</td><td>Cliffwater Direct Lending Index</td><td>1.381% a year deducted from quarterly returns, plus carried interest of 16.669% of positive returns above a 7% annual hurdle, with no carry charged until earlier losses are recovered; fee and carry levels are averages for private credit funds from 2016 to 2025, based on PitchBook data</td></tr>
<tr><td>Private real estate equity</td><td>NCREIF Fund Index Open End Diversified Core Equity (ODCE)</td><td>Net returns as reported by the index provider</td></tr>
<tr><td>Private real estate debt</td><td>Giliberto-Levy High-Yield Real Estate Debt Index</td><td>Net returns as reported by the index provider</td></tr>
</table></div></div>
<div class="method">
<p><b>Other assumptions, as stated in the analysis.</b> Portfolios start in 2012, use index total returns in US dollars and are valued and rebalanced to fixed weights each quarter, matching the frequency of the private market index data. Standard deviation is calculated from rolling annual portfolio returns. The equity and fixed income fee assumptions are based on Morningstar’s “Global Investor Experience Study: Fees and Expenses” (March 30, 2022). The weighted portfolio yield applies each asset class’s ten-year average yield to its portfolio weight. The analysis uses the average ten-year US Treasury yield over the period as the risk-free rate for its Sharpe ratios, which we do not show.</p>
<p><b>A note on sources.</b> The original endnotes describe private real estate debt as represented by PitchBook search results for US real estate debt funds, while its appendix names the Giliberto-Levy High-Yield Real Estate Debt Index. We show the appendix version above and flag the difference.</p>
</div>

<h2>About the indexes and terms</h2>
<div class="defs">
<p><b>S&amp;P 500 Index</b>A market-capitalization-weighted index of about 500 large US companies.</p>
<p><b>MSCI USA Index</b>Covers the large- and mid-cap segments of the US stock market.</p>
<p><b>MSCI AC World (ACWI) Index</b>Large- and mid-cap stocks across developed and emerging markets.</p>
<p><b>MSCI EAFE Index</b>Large- and mid-cap stocks in developed markets of Europe, Australasia and the Far East, excluding the US and Canada.</p>
<p><b>MSCI Emerging Markets Index</b>Large- and mid-cap stocks in emerging market countries.</p>
<p><b>Bloomberg US Aggregate Bond Index</b>US investment-grade, fixed-rate taxable bonds, including Treasuries, government-related and corporate bonds and securitized debt.</p>
<p><b>Bloomberg Global Aggregate Bond Index</b>Investment-grade bonds from developed and emerging market issuers in many currencies.</p>
<p><b>Bloomberg US Corporate, US Treasury and US Corporate High Yield indexes</b>Track, respectively, US investment-grade corporate bonds, US Treasury securities and US-dollar high-yield corporate bonds.</p>
<p><b>Bloomberg Commodity Index</b>A diversified index of commodity futures across energy, metals and agriculture.</p>
<p><b>Cliffwater Direct Lending Index</b>Tracks the performance of US middle-market corporate loans held by business development companies, weighted by asset value.</p>
<p><b>HFRX Global Hedge Fund, Relative Value Arbitrage, Equity Hedge and Macro/CTA indexes</b>Investable hedge fund indexes covering the broad hedge fund universe and, respectively, relative value, long-short equity and macro and managed-futures strategies.</p>
<p><b>NCREIF Property Index</b>An appraisal-based index of unleveraged US commercial properties held by institutional investors.</p>
<p><b>NCREIF Fund Index Open End Diversified Core Equity (ODCE)</b>A capitalization-weighted index of open-end private real estate funds with core strategies and low leverage.</p>
<p><b>Burgiss Private Equity Index and MSCI Private Capital Solutions US Private Equity</b>Benchmarks built from the cash flows and reported values of private equity funds; Burgiss is now part of MSCI.</p>
<p><b>Giliberto-Levy High-Yield Real Estate Debt Index</b>Tracks higher-yielding commercial real estate debt, such as subordinate and mezzanine loans.</p>
<p><b>Consumer Price Index for All Urban Consumers (CPI-U)</b>The Bureau of Labor Statistics’ measure of changes in prices paid by urban consumers for a basket of goods and services.</p>
<p><b>Correlation</b>A measure, from −1 to +1, of how consistently two return series move in the same direction.</p>
<p><b>Standard deviation</b>A measure of how widely returns vary around their average; higher values mean more volatility.</p>
<p><b>Sequence-of-returns risk</b>The risk that poor returns early in retirement, combined with withdrawals, permanently reduce how long savings last.</p>
<p><b>Evergreen fund</b>A fund without a fixed end date that accepts new money continuously and offers limited, periodic liquidity. Interval funds and tender-offer funds are common examples.</p>
<p><b>Drawdown fund</b>A traditional closed-end private fund that calls committed capital over time and returns it as investments are sold, usually over ten years or more.</p>
<p><b>Required minimum distribution (RMD)</b>The minimum amount that must be withdrawn each year from most tax-deferred retirement accounts once the owner reaches the required age.</p>
</div>

<h2>Important information</h2>
<div class="small">
<p><b>This material is for informational and educational purposes only.</b> It is not an offer to sell or a solicitation of an offer to buy any security, and it is not investment, legal or tax advice. Any offer of securities is made only through the offering documents of the specific investment, to investors who qualify. Investors should consult their own financial, tax and legal advisors before making any investment decision.</p>
<p><b>All investments involve risk, including possible loss of principal.</b> Alternative investments, including private equity, private credit, private real estate and the funds that hold them, are speculative, may be illiquid and are suitable only for investors who can bear the risk of losing their entire investment. Interval and tender-offer funds offer only limited liquidity, and repurchase requests may not be met in full. Real estate investments are subject to changes in property values, occupancy, operating costs, interest rates, financing availability, economic conditions and environmental and regulatory risks. Equity securities are subject to price fluctuation; fixed income investments are subject to interest rate, credit, inflation and reinvestment risk. Diversification and asset allocation do not guarantee a profit or protect against loss.</p>
<p><b>Hypothetical and back-tested results</b> have inherent limitations. They are prepared with the benefit of hindsight, do not reflect actual trading or the effect of material economic and market factors on decision-making, and are based on assumptions that may not be realized. Projections are not guarantees. Actual results will differ, possibly materially.</p>
<p><b>Past performance does not guarantee future results.</b> Index returns are shown for illustration only, do not reflect the fees and expenses of any actual investment except as noted, and cannot be invested in directly. Figures from the third parties cited in the endnotes are believed to be reliable but have not been independently verified, and remain the property of their owners. Cliffwater Direct Lending Index is a trademark of Cliffwater LLC, which does not sponsor, endorse or have any affiliation with Goodfellow Capital Markets or this material. Opinions and estimates are as of the date of publication and may change without notice. Forward-looking statements are not guarantees and actual results may differ.</p>
<p>Securities offered through registered representatives of MIT Associates, LLC, Member FINRA/SIPC, 85 Eastview Avenue, Tiburon, CA 94920. Goodfellow Capital Markets, LLC and MIT Associates, LLC are separate, unaffiliated entities. Check the background of MIT Associates, LLC on FINRA’s BrokerCheck.</p>
<p>Goodfellow Capital Markets, 353 Lexington Avenue, 4th Floor, Ste 407, New York, NY 10016. (657) 831-3559. info@goodfellowcm.com. © 2027 Goodfellow Capital Markets, LLC.</p>
</div>
</section>
</body></html>'''

doc = re.sub(r'<div class="exhibit"><div class="cap"><b>(.*?)</b><span>(.*?)</span></div>', r'<div class="exhibit"><div class="rail"><b>\1</b><span>\2</span></div><div class="body">', doc)
doc = re.sub(r'(<p class="note">.*?</p>)</div>', r'\1</div></div>', doc, flags=re.S)
open('paper.html', 'w', encoding='utf-8').write(doc)
print('written; negative 60/40 years', NEG_6040, '; alt sleeves', ALT22, '->', ALT26)
