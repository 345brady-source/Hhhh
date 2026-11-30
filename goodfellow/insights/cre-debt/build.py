# Goodfellow Insights: commercial real estate debt paper.
# Original Goodfellow text and chart designs. Figures are credited to their sources in each exhibit and in the endnotes.
# Builds paper.html; render.js prints it to PDF.
import html

INK = '#1B2638'; INK2 = '#334155'; MUTED = '#5B6576'; RULE = '#DDE3EA'; PAPER = '#F5F7F9'
EMERALD = '#0E766C'; EMERALD_SOFT = '#D8EEEB'; SLATE = '#64748B'; SLATE_LT = '#B4BECB'; COOL = '#3B6CB0'; RED = '#B4473A'
FONT = "IBM Plex Sans, Host Grotesk, Arial, sans-serif"

def t(x, y, s, size=11, fill=INK2, anchor='start', weight=400, extra=''):
    return f'<text x="{x:.1f}" y="{y:.1f}" font-size="{size}" fill="{fill}" text-anchor="{anchor}" font-weight="{weight}" font-family="{FONT}" {extra}>{html.escape(s)}</text>'

# ---------- Exhibit 1: the capital stack, drawn as a building of floors ----------
def ex1():
    W, H = 640, 214
    floors = [('Equity', 'Owner capital. Paid last; keeps the upside and absorbs the first losses.', '#C9D2DD', INK, 'Highest risk'),
              ('Mezzanine / preferred', 'Sits between lender and owner; higher coupon, junior to the mortgage.', '#8FA3BA', '#FFFFFF', ''),
              ('Senior secured debt', 'First lien on the property. Paid first; protected by the equity and mezzanine below it in priority.', EMERALD, '#FFFFFF', 'Lowest risk')]
    s = [f'<svg viewBox="0 0 {W} {H}" width="100%" role="img" aria-label="Capital stack: senior secured debt at the base with the highest priority, mezzanine in the middle, equity on top with the lowest priority">']
    x0, bw = 40, 250; y = 8; fh = 56
    # roof
    for i, (name, desc, col, tc, tag) in enumerate(floors):
        yy = y + 10 + i * (fh + 6)
        s.append(f'<rect x="{x0}" y="{yy}" width="{bw}" height="{fh}" rx="4" fill="{col}"/>')
        s.append(t(x0 + 16, yy + fh/2 + 5, name, 14, tc, weight=600))
        # description to the right
        words = desc.split(); lines = []; cur = ''
        for w_ in words:
            if len(cur) + len(w_) > 46: lines.append(cur); cur = w_
            else: cur = (cur + ' ' + w_).strip()
        lines.append(cur)
        for j, ln in enumerate(lines):
            s.append(t(x0 + bw + 28, yy + 22 + j * 16, ln, 11.5, INK2))
    # priority arrow on the left
    s.append(f'<line x1="18" y1="{y+16}" x2="18" y2="{y+10+3*fh+12-6}" stroke="{SLATE}" stroke-width="1.5"/>')
    s.append(f'<path d="M12 {y+22} L18 {y+12} L24 {y+22}" fill="none" stroke="{SLATE}" stroke-width="1.5"/>')
    s.append(t(10, y + 10 + 3*fh + 26, 'Paid first', 10, MUTED))
    s.append(t(10, y + 8, 'Paid last', 10, MUTED))
    s.append('</svg>')
    return ''.join(s)

# ---------- Exhibit 2: annualized returns, 3-year and 10-year, as grouped horizontal bars ----------
ASSETS = ['Private real estate debt', 'Private real estate equity', 'US aggregate bonds', 'REITs', 'US equities']
R3 = [5.83, -6.21, 2.11, 2.72, 18.97]
R10 = [8.00, 4.42, 1.32, 5.94, 12.94]
def ex2():
    W, H = 640, 300; left = 190; right = W - 40; lo, hi = -10, 20
    sx = lambda v: left + (v - lo) / (hi - lo) * (right - left)
    s = [f'<svg viewBox="0 0 {W} {H}" width="100%" role="img" aria-label="Annualized returns over three and ten years by asset class">']
    top = 34; rowh = 50
    for v in range(-5, 21, 5):
        x = sx(v); s.append(f'<line x1="{x:.1f}" y1="{top-8}" x2="{x:.1f}" y2="{top+rowh*5}" stroke="{RULE if v else SLATE}" stroke-width="1"/>')
        s.append(t(x, top + rowh*5 + 16, f'{v}%', 10, MUTED, 'middle'))
    # legend
    s.append(f'<rect x="{left}" y="6" width="14" height="10" fill="{SLATE_LT}"/>'); s.append(t(left + 20, 15, '3-year', 10.5, INK2))
    s.append(f'<rect x="{left+80}" y="6" width="14" height="10" fill="{SLATE}"/>'); s.append(t(left + 100, 15, '10-year', 10.5, INK2))
    s.append(t(left + 170, 15, 'Private real estate debt shown in emerald', 10.5, MUTED))
    for i, a in enumerate(ASSETS):
        y = top + i * rowh; hl = i == 0
        s.append(t(left - 12, y + 24, a, 11.5, INK if hl else INK2, 'end', 600 if hl else 400))
        for k, (vals, h_off, col_hl, col) in enumerate([(R3, 4, EMERALD_SOFT, SLATE_LT), (R10, 22, EMERALD, SLATE)]):
            v = vals[i]; x0 = sx(0); x1 = sx(v)
            xa, wa = (min(x0, x1), abs(x1 - x0))
            s.append(f'<rect x="{xa:.1f}" y="{y+h_off}" width="{max(wa,1):.1f}" height="15" fill="{col_hl if hl else col}"' + (f' stroke="{EMERALD}" stroke-width="1"' if hl and k == 0 else '') + '/>')
            lx = x1 + 6 if v >= 0 else x0 + 6
            s.append(t(lx, y + h_off + 12, f'{v:.2f}%', 10.5, INK, 'start', 600 if hl else 400))
    s.append('</svg>')
    return ''.join(s)

# ---------- Exhibit 3: return and volatility side by side (butterfly) ----------
VOL = [2.6, 9.7, 5.5, 15.6, 15.2]   # approximate, read from the published chart; flagged in the exhibit note
def ex3():
    W, H = 640, 300; mid = W / 2; gap = 124; top = 40; rowh = 50
    s = [f'<svg viewBox="0 0 {W} {H}" width="100%" role="img" aria-label="Ten-year annualized return compared with volatility by asset class">']
    s.append(t(mid - gap/2 - 4, 18, 'Annualized return (10-year)', 11, INK, 'end', 600))
    s.append(t(mid + gap/2 + 4, 18, 'Volatility (standard deviation, approx.)', 11, INK, 'start', 600))
    scale = (mid - gap/2 - 64) / 16
    for i, a in enumerate(ASSETS):
        y = top + i * rowh; hl = i == 0
        s.append(t(mid, y + 18, a.replace('Private real estate', 'Private RE'), 10.5, INK if hl else INK2, 'middle', 600 if hl else 400))
        r = R10[i]; w = r * scale
        s.append(f'<rect x="{mid-gap/2-w:.1f}" y="{y+24}" width="{w:.1f}" height="14" fill="{EMERALD if hl else SLATE}"/>')
        s.append(t(mid - gap/2 - w - 6, y + 35, f'{r:.2f}%', 10.5, INK, 'end', 600 if hl else 400))
        v = VOL[i]; w2 = v * scale
        s.append(f'<rect x="{mid+gap/2:.1f}" y="{y+24}" width="{w2:.1f}" height="14" fill="{EMERALD_SOFT if hl else SLATE_LT}"' + (f' stroke="{EMERALD}"' if hl else '') + '/>')
        s.append(t(mid + gap/2 + w2 + 6, y + 35, f'≈{v:.1f}%', 10.5, INK, 'start', 600 if hl else 400))
    s.append(f'<line x1="{mid-gap/2}" y1="{top+16}" x2="{mid-gap/2}" y2="{top+rowh*5}" stroke="{RULE}"/>')
    s.append(f'<line x1="{mid+gap/2}" y1="{top+16}" x2="{mid+gap/2}" y2="{top+rowh*5}" stroke="{RULE}"/>')
    s.append('</svg>')
    return ''.join(s)

# ---------- Exhibit 4: correlation of private real estate debt with each asset (diverging bars) ----------
CORR = [('Private real estate equity', 0.36), ('REITs', 0.08), ('US equities', -0.07), ('US aggregate bonds', -0.10)]
def ex4():
    W, H = 640, 200; left = 200; right = W - 60; lo, hi = -0.5, 0.5
    sx = lambda v: left + (v - lo) / (hi - lo) * (right - left)
    top = 30; rowh = 36
    s = [f'<svg viewBox="0 0 {W} {H}" width="100%" role="img" aria-label="Correlation of private real estate debt with other asset classes">']
    for v in [-0.5, -0.25, 0, 0.25, 0.5]:
        x = sx(v); s.append(f'<line x1="{x:.1f}" y1="{top-6}" x2="{x:.1f}" y2="{top+rowh*4}" stroke="{SLATE if v == 0 else RULE}"/>')
        s.append(t(x, top + rowh*4 + 16, f'{v:+.2f}' if v else '0', 10, MUTED, 'middle'))
    s.append(t(sx(-0.25), 14, 'Tends to move opposite', 10.5, MUTED, 'middle'))
    s.append(t(sx(0.25), 14, 'Tends to move together', 10.5, MUTED, 'middle'))
    for i, (a, c) in enumerate(CORR):
        y = top + i * rowh
        s.append(t(left - 12, y + 18, a, 11.5, INK2, 'end'))
        x0, x1 = sx(0), sx(c)
        s.append(f'<rect x="{min(x0,x1):.1f}" y="{y+6}" width="{abs(x1-x0):.1f}" height="16" fill="{COOL if c < 0 else SLATE}"/>')
        s.append(t(x1 + (6 if c >= 0 else -6), y + 18, f'{c:+.2f}', 10.5, INK, 'start' if c >= 0 else 'end', 600))
    s.append('</svg>')
    return ''.join(s)

# ---------- Exhibit 5: stress periods, March 2015 to June 2025 (timeline) ----------
def ex5():
    W, H = 640, 190; left, right = 30, W - 30
    y0 = 2015 + 2/12; y1 = 2025 + 5/12
    sx = lambda yr: left + (yr - y0) / (y1 - y0) * (right - left)
    s = [f'<svg viewBox="0 0 {W} {H}" width="100%" role="img" aria-label="Timeline of market stress periods from 2015 to 2025">']
    ax = 92
    s.append(f'<line x1="{left}" y1="{ax}" x2="{right}" y2="{ax}" stroke="{SLATE}" stroke-width="1.5"/>')
    for yr in range(2016, 2026):
        x = sx(yr); s.append(f'<line x1="{x:.1f}" y1="{ax-4}" x2="{x:.1f}" y2="{ax+4}" stroke="{SLATE}"/>'); s.append(t(x, ax + 18, str(yr), 10, MUTED, 'middle'))
    events = [(2015.9, 2016.2, 'Oil and credit sell-off', 'Late 2015 to early 2016'),
              (2018.75, 2019.0, 'Q4 rate and growth scare', 'Late 2018'),
              (2020.15, 2020.4, 'Pandemic shock', 'March 2020'),
              (2022.0, 2023.8, 'Fastest rate hikes in decades', '2022 to 2023')]
    for i, (a, b, name, when) in enumerate(events):
        xa, xb = sx(a), sx(b); up = i % 2 == 0
        s.append(f'<rect x="{xa:.1f}" y="{ax-10}" width="{max(xb-xa,6):.1f}" height="20" fill="{RED}" opacity="0.18"/>')
        ty = ax - 46 if up else ax + 44
        cx = (xa + xb) / 2
        s.append(f'<line x1="{cx:.1f}" y1="{ax-10 if up else ax+10}" x2="{cx:.1f}" y2="{ty+(8 if up else -14)}" stroke="{RULE}"/>')
        s.append(t(cx, ty, name, 11, INK, 'middle', 600)); s.append(t(cx, ty + 14, when, 10, MUTED, 'middle'))
    s.append('</svg>')
    return ''.join(s)

# ---------- Exhibit 6: commercial real estate loans maturing, by property type (horizontal stacked bars) ----------
WALL = [(2025, 456.2, 203.5), (2026, 409.3, 223.8), (2027, 398.3, 245.5), (2028, 393.8, 241.7), (2029, 395.4, 249.3)]
def ex6():
    W, H = 640, 270; left = 60; right = W - 90; hi = 700
    sx = lambda v: left + v / hi * (right - left)
    top = 40; rowh = 40
    s = [f'<svg viewBox="0 0 {W} {H}" width="100%" role="img" aria-label="Commercial real estate loans maturing each year from 2025 to 2029, split into nonresidential commercial and multifamily">']
    s.append(f'<rect x="{left}" y="8" width="14" height="10" fill="{SLATE}"/>'); s.append(t(left + 20, 17, 'Nonresidential commercial', 10.5, INK2))
    s.append(f'<rect x="{left+190}" y="8" width="14" height="10" fill="{EMERALD}"/>'); s.append(t(left + 210, 17, 'Multifamily', 10.5, INK2))
    for v in range(0, 701, 100):
        x = sx(v); s.append(f'<line x1="{x:.1f}" y1="{top-6}" x2="{x:.1f}" y2="{top+rowh*5}" stroke="{RULE}"/>'); s.append(t(x, top + rowh*5 + 16, f'${v}B' if v else '0', 10, MUTED, 'middle'))
    for i, (yr, nr, mf) in enumerate(WALL):
        y = top + i * rowh
        s.append(t(left - 10, y + 21, str(yr), 11.5, INK2, 'end', 600))
        s.append(f'<rect x="{sx(0):.1f}" y="{y+6}" width="{sx(nr)-sx(0):.1f}" height="22" fill="{SLATE}"/>')
        s.append(t(sx(nr) - 6, y + 21, f'${nr:.1f}B', 10, '#FFFFFF', 'end'))
        s.append(f'<rect x="{sx(nr):.1f}" y="{y+6}" width="{sx(nr+mf)-sx(nr):.1f}" height="22" fill="{EMERALD}"/>')
        s.append(t(sx(nr+mf) - 6, y + 21, f'${mf:.1f}B', 10, '#FFFFFF', 'end'))
        s.append(t(sx(nr+mf) + 8, y + 21, f'${nr+mf:.1f}B total', 10.5, INK, 'start', 600))
    s.append('</svg>')
    return ''.join(s)

TOTAL_26_29 = sum(nr + mf for yr, nr, mf in WALL if yr >= 2026)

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
.cover h1 {{ font-size: 28pt; line-height: 1.08; margin: 20pt 0 10pt; max-width: 5.8in; }}
.cover .sub {{ font-size: 13pt; color: {INK2}; max-width: 5.4in; margin-bottom: 18pt; }}
.cover .meta {{ font-size: 9.5pt; color: {MUTED}; margin-bottom: 18pt; }}
.cover .photo {{ height: 2.35in; background-size: cover; background-position: center; filter: grayscale(1) contrast(1.05); border-radius: 4pt; margin-bottom: 20pt; }}
.keys {{ display: grid; grid-template-columns: 1fr 1fr; gap: 10pt 22pt; }}
.keys div {{ border-top: 2px solid {EMERALD}; padding-top: 6pt; font-size: 9.8pt; }}
.keys b {{ display: block; color: {INK}; font-size: 10.5pt; margin-bottom: 2pt; }}
.pull {{ font-family: "Host Grotesk", Arial, sans-serif; font-size: 13pt; line-height: 1.4; color: {INK}; border-left: 3px solid {EMERALD}; padding: 2pt 0 2pt 12pt; margin: 12pt 0 14pt; }}
.stats {{ display: grid; grid-template-columns: repeat(3, 1fr); gap: 10pt; margin: 10pt 0 14pt; }}
.stats div {{ background: {PAPER}; border: 1px solid {RULE}; border-radius: 4pt; padding: 9pt 11pt; }}
.stats b {{ display: block; font-family: "IBM Plex Sans", Arial, sans-serif; font-weight: 500; font-size: 17pt; color: {INK}; line-height: 1.1; }}
.stats span {{ font-size: 8.8pt; color: {MUTED}; }}
.col {{ padding-left: 1.75in; }}
.exhibit {{ break-inside: avoid; margin: 12pt 0 14pt -1.75in; padding-top: 8pt; border-top: 1px solid {INK}; display: grid; grid-template-columns: 1.5in 1fr; gap: 0.25in; }}
.exhibit .rail b {{ display: block; font-family: "Host Grotesk", Arial, sans-serif; font-weight: 500; font-size: 11.5pt; line-height: 1.25; color: {EMERALD}; margin-bottom: 4pt; }}
.exhibit .rail span {{ font-size: 8.5pt; color: {MUTED}; }}
.exhibit .cap {{ display: flex; justify-content: space-between; align-items: baseline; gap: 12pt; margin-bottom: 6pt; }}
.exhibit .cap b {{ font-family: "Host Grotesk", Arial, sans-serif; font-weight: 500; font-size: 11.5pt; color: {INK}; }}
.exhibit .cap span {{ font-size: 8.8pt; color: {MUTED}; white-space: nowrap; }}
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

SRC_FT = 'Franklin Templeton Institute, “Commercial real estate debt: Another way to access real estate,” October 2025, analysis of Giliberto-Levy, NCREIF, Bloomberg, FTSE and S&amp;P Dow Jones Indices data'
IDX_NOTE = ('Indexes: private real estate debt, Giliberto-Levy High-Yield Real Estate Debt Index; private real estate equity, NCREIF Fund Index Open End Diversified Core Equity (ODCE); '
            'US aggregate bonds, Bloomberg US Aggregate Index; REITs, FTSE Nareit All Equity REITs Index; US equities, S&amp;P 500 Total Return Index. As published by the source, returns are net of fees: '
            '0.43% a year deducted for US aggregate bonds and 0.63% a year for REITs and US equities; the private real estate indexes are net of fees. Indexes are unmanaged and cannot be invested in directly. '
            '<b>Past performance does not guarantee future results.</b>')

doc = f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Lending into the gap: the case for commercial real estate debt</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Host+Grotesk:wght@400;500;600&family=IBM+Plex+Sans:wght@400;500;600&display=swap">
<style>{CSS}</style></head><body>

<section class="cover">
  <div class="brand"><img src="logo.png" alt="Goodfellow Capital Markets"><span>Goodfellow Insights</span></div>
  <div class="bar"></div>
  <div class="meta">November 2026 &nbsp;&nbsp;|&nbsp;&nbsp; Real estate capital</div>
  <h1>Lending into the gap: the case for commercial real estate debt</h1>
  <p class="sub">Banks are lending less, a large share of property loans must be refinanced, and senior lenders sit first in line. A look at what commercial real estate debt has delivered, and why the next few years may suit lenders with capital to deploy.</p>
  <div class="photo" style="background-image:url('photo.jpg')"></div>
  <div class="keys">
    <div><b>First in line</b>Senior real estate lenders are repaid before mezzanine and equity holders, and are protected by the capital beneath them.</div>
    <div><b>Steady track record</b>Over the ten years to June 2025, private real estate debt returned 8.00% a year, ahead of real estate equity, REITs and bonds.</div>
    <div><b>A different driver</b>Its returns have shown little or negative correlation with stocks, bonds and REITs.</div>
    <div><b>A refinancing wall</b>About US${TOTAL_26_29/1000:.1f} trillion of commercial real estate loans mature from 2026 through 2029.</div>
  </div>
</section>

<h2>Stocks and bonds are not always enough</h2>
<p>The traditional mix of stocks and bonds rests on the idea that one cushions the other. 2022 tested that idea: the S&amp;P 500 lost 18.1% and the Bloomberg US Aggregate Bond Index lost 13.0%, a year in which both fell by double digits.<sup>1</sup> Investors who held only the two had nowhere to hide.</p>
<p>Since then, more investors and advisors have looked to private markets for income and for returns that do not simply follow public markets. Access has widened as experienced managers have brought institutional strategies to a broader set of investors.</p>
<p>Within real estate, most investors know ownership: buying an apartment building, an industrial park or an office tower. Fewer look at the other side of the transaction, the loan that finances it. Commercial real estate debt is often held inside a broader real estate fund rather than owned on its own. We think it deserves a place of its own, and that today's market makes the case stronger.</p>

<div class="pull">Every property purchase and every refinancing needs a lender. When banks step back, the investors who step in can set the terms.</div>

<h2>Where commercial real estate debt sits</h2>
<p>A property is usually financed in layers. The owner puts in equity, a senior lender provides a mortgage secured by the property, and sometimes a mezzanine lender or preferred investor fills the gap between the two. If the property runs into trouble, cash flows down the stack in order: senior lenders first, then mezzanine, then equity.</p>
<p>That order is the heart of the case for senior debt. The lender's return comes from contractual interest rather than from the property rising in value, and the equity beneath it absorbs the first losses.</p>

<div class="exhibit"><div class="cap"><b>Exhibit 1: The capital stack</b><span>For illustration only</span></div>{ex1()}
<p class="note">Simplified illustration; actual financing structures vary and may include several tranches within each layer.</p></div>

<h2>The track record</h2>
<p>We looked at how private real estate debt has performed against the main alternatives across four measures: returns, returns relative to volatility, correlation and behaviour in market stress. The figures below use index data through June 30, 2025.<sup>2</sup></p>

<h3>Returns</h3>
<p>Over ten years, private real estate debt returned 8.00% a year, almost twice private real estate equity and well ahead of REITs and bonds. Over three years, a period that included the sharpest rise in interest rates in four decades, it returned 5.83% a year while private real estate equity lost 6.21% a year. Only US equities, carried by a handful of the largest companies, did better in both periods.</p>

<div class="exhibit"><div class="cap"><b>Exhibit 2: Annualized returns, 3-year and 10-year<sup>2</sup></b><span>As of June 30, 2025</span></div>{ex2()}
<p class="note">Returns are net of fees: 0.43% a year is deducted for US aggregate bonds and 0.63% a year for REITs and US equities; the private real estate indexes are reported net of fees. The indexes are described under About the indexes; they are unmanaged and cannot be invested in directly. <b>Past performance does not guarantee future results.</b></p></div>

<h3>Return for the risk taken</h3>
<p>Returns matter most alongside the volatility needed to earn them. Private real estate debt delivered its 8.00% with volatility of roughly 2.6%, the lowest of the group. Private real estate equity and bonds were each about twice as volatile or more, and REITs and US equities about six times as volatile.</p>

<div class="exhibit"><div class="cap"><b>Exhibit 3: Ten-year return compared with volatility<sup>2</sup></b><span>10 years ending June 30, 2025</span></div>{ex3()}
<p class="note">Volatility is the standard deviation of one-year rolling returns measured at each quarter end. Volatility values marked ≈ are approximate: they were read from the source's published chart and rounded. Indexes and fee treatment as in Exhibit 2. <b>Past performance does not guarantee future results.</b></p></div>

<h3>A different driver of returns</h3>
<p>An asset only diversifies a portfolio if it does not move in step with what the portfolio already holds. Measured on one-year rolling returns over ten years, private real estate debt showed slightly negative correlation with US equities and US bonds, almost none with REITs, and only a modest link to private real estate equity. Its returns come mainly from interest income, not from market prices.</p>

<div class="exhibit"><div class="cap"><b>Exhibit 4: Correlation of private real estate debt with other assets<sup>2</sup></b><span>June 2015 to June 2025, net of fees</span></div>{ex4()}
<p class="note">Correlation is calculated on one-year rolling returns measured at each quarter end. A value of +1 means two assets moved perfectly together, 0 means no relationship, and −1 means they moved in opposite directions. Indexes and fee treatment as in Exhibit 2. <b>Past performance does not guarantee future results.</b></p></div>

<h3>Holding up in stress</h3>
<p>The last decade brought several sharp shocks, from the oil and credit sell-off of 2015 and 2016 to the pandemic and the rate hikes of 2022 and 2023. In a drawdown analysis of the same decade, private real estate debt's declines stayed shallow and short, while US aggregate bonds, US investment-grade corporate bonds and US real estate bonds each fell by double digits during the 2022 rate shock.<sup>2</sup></p>

<div class="exhibit"><div class="cap"><b>Exhibit 5: Market stress periods, March 2015 to June 2025<sup>2</sup></b><span>Quarterly data</span></div>{ex5()}
<p class="note">Shaded periods are for orientation only. The drawdown comparison covers the the Giliberto-Levy High-Yield Real Estate Debt Index, Bloomberg US Aggregate Index, Bloomberg US Corporate Bond Index and ICE BofA US Real Estate Index, using quarterly data, net of fees. <b>Past performance does not guarantee future results.</b></p></div>

<h2>Why the opportunity may be larger now</h2>
<p>Commercial real estate runs on credit, and the largest lenders have pulled back. After the failure of Silicon Valley Bank in 2023, many banks tightened their lending standards. Banks still hold the largest share of commercial and multifamily mortgages, about US$1.8 trillion, or 38%, of the roughly US$4.8 trillion outstanding.<sup>3</sup> When they lend less, borrowers look elsewhere.</p>

<div class="stats">
  <div><b>US$4.8T</b><span>Commercial and multifamily mortgage debt outstanding<sup>3</sup></span></div>
  <div><b>38%</b><span>Share held by banks, about US$1.8 trillion<sup>3</sup></span></div>
  <div><b>US${TOTAL_26_29/1000:.1f}T</b><span>Loans maturing from 2026 through 2029<sup>4</sup></span></div>
</div>

<p>At the same time, a large volume of loans is coming due. Many were written when interest rates were far lower and property values higher. Morgan Stanley has estimated that office and retail values could fall as much as 40% from peak to trough, and that the maturity wall would peak in 2027.<sup>5</sup> Borrowers with sound properties will still need new loans, often at lower leverage and on stricter terms; borrowers with weaker properties will need rescue capital or will have to sell.</p>
<p>For lenders with capital to deploy, that combination is attractive: strong demand for loans, less competition from banks, more conservative valuations and the ability to choose the best properties and sponsors. The office sector remains under pressure, and some loans will default. Careful underwriting, choosing which properties to finance and which to avoid, is what separates good outcomes from poor ones.</p>

<div class="exhibit"><div class="cap"><b>Exhibit 6: Commercial real estate loans maturing, by property type<sup>4</sup></b><span>US$ billions</span></div>{ex6()}
<p class="note">As of the third quarter of 2024. Nonresidential commercial includes office, retail, industrial, hotel and other income-producing property. Totals may not add because of rounding.</p></div>

<h2>Putting commercial real estate debt to work</h2>
<p>Commercial real estate debt can add income, diversification and downside protection to a portfolio. Because it can serve several roles, it can be funded from more than one part of an allocation:</p>
<div class="uses">
  <div><b>Alongside fixed income</b>A source of income that has not moved in step with bond prices, funded from part of a core bond allocation.</div>
  <div><b>Alongside real estate</b>Exposure to property through the senior position, complementing direct ownership, private real estate funds or REITs.</div>
  <div><b>For income goals</b>Interest-based returns suited to retirement income, foundations and other investors who rely on regular cash flow.</div>
  <div><b>For capital preservation</b>A senior, secured position for investors who want real estate exposure with a cushion beneath them.</div>
</div>
<p>Goodfellow Capital Markets works on both sides of the market: arranging senior, unitranche, mezzanine and asset-based financing for property owners, developers and sponsors, and helping investors evaluate real estate credit opportunities. To discuss how commercial real estate debt could fit a portfolio or a transaction, contact our team at (657) 831-3559 or info@goodfellowcm.com.</p>

<h2>Risks to weigh</h2>
<ul>
  <li><b>Credit and default risk.</b> Borrowers can default, and recoveries depend on the value of the property and the strength of the loan terms.</li>
  <li><b>Property-market risk.</b> Falling values, rising vacancies or a weak sector, such as office, can reduce the security behind a loan.</li>
  <li><b>Liquidity.</b> Private loans and the vehicles that hold them can be hard to sell and may require a long holding period.</li>
  <li><b>Interest rates.</b> Rate changes affect borrowers' ability to refinance and the value of fixed-rate loans.</li>
  <li><b>Valuation and data limits.</b> Private real estate indexes are based on appraisals and may understate volatility and correlation compared with daily-priced public markets.</li>
  <li><b>Manager and structure risk.</b> Results depend on underwriting, servicing and the terms of each investment.</li>
</ul>

<div class="endnotes"><ol>
  <li>S&amp;P Dow Jones Indices, S&amp;P 500 Total Return Index, calendar year 2022; Bloomberg US Aggregate Bond Index, calendar year 2022.</li>
  <li>Franklin Templeton Institute, “Commercial real estate debt: Another way to access real estate,” October 2025. Data as of June 30, 2025.</li>
  <li>Mortgage Bankers Association, commercial and multifamily mortgage debt outstanding, as of March 31, 2025, as cited by the Franklin Templeton Institute (October 2025).</li>
  <li>Trepp, commercial real estate loan maturities, as of the third quarter of 2024, as cited by the Franklin Templeton Institute (October 2025).</li>
  <li>Morgan Stanley, as reported in Neil Callanan, “A $1.5 Trillion Wall of Debt Is Looming for US Commercial Properties,” WealthManagement.com, April 10, 2023.</li>
</ol></div>

<section class="pagebreak">
<h2>About the indexes</h2>
<div class="defs">
<p><b>Giliberto-Levy High-Yield Real Estate Debt Index</b>Tracks the performance of higher-yielding commercial real estate debt, including second mortgages, mezzanine loans and preferred equity.</p>
<p><b>NCREIF Fund Index Open End Diversified Core Equity (ODCE)</b>A capitalization-weighted index of open-end private real estate funds that follow a core strategy: low leverage and stabilized US properties diversified by region and property type.</p>
<p><b>Bloomberg US Aggregate Bond Index</b>Measures the US investment-grade, fixed-rate, taxable bond market, including Treasuries, government-related and corporate bonds, mortgage-backed and asset-backed securities.</p>
<p><b>FTSE Nareit All Equity REITs Index</b>A free-float-adjusted, market-capitalization-weighted index of US equity REITs.</p>
<p><b>S&amp;P 500 Total Return Index</b>A market-capitalization-weighted index of about 500 of the largest US public companies, including reinvested dividends.</p>
<p><b>Bloomberg US Corporate Bond Index</b>Measures the US investment-grade, fixed-rate, taxable corporate bond market.</p>
<p><b>ICE BofA US Real Estate Index</b>The real estate issuers within the ICE BofA US Corporate Index of US-dollar investment-grade corporate debt.</p>
</div>

<h2>Important information</h2>
<div class="small">
<p><b>This material is for informational and educational purposes only.</b> It is not an offer to sell or a solicitation of an offer to buy any security, and it is not investment, legal or tax advice. Any offer of securities is made only through the offering documents of the specific investment, to investors who qualify.</p>
<p><b>All investments involve risk, including possible loss of principal.</b> Alternative investments, including private real estate debt, are speculative, may be illiquid and are suitable only for investors who can bear the risk of losing their entire investment. Real estate investments are subject to changes in property values, occupancy, operating costs, interest rates, financing availability, local and national economic conditions, and environmental and regulatory risks. Fixed income investments are subject to interest rate, credit, inflation and reinvestment risk. Diversification does not guarantee a profit or protect against loss.</p>
<p><b>Past performance does not guarantee future results.</b> Index returns are shown for illustration only, do not reflect the fees and expenses of any actual investment except as noted, and cannot be invested in directly. Figures from third parties, including the Franklin Templeton Institute, Trepp, the Mortgage Bankers Association, Morgan Stanley, Bloomberg, S&amp;P Dow Jones Indices, FTSE Russell, NCREIF and Giliberto-Levy, are believed to be reliable but have not been independently verified, and remain the property of their owners. Opinions and estimates are as of the date of publication and may change without notice. Forward-looking statements are not guarantees and actual results may differ.</p>
<p>Securities offered through registered representatives of MIT Associates, LLC, Member FINRA/SIPC, 85 Eastview Avenue, Tiburon, CA 94920. Goodfellow Capital Markets, LLC and MIT Associates, LLC are separate, unaffiliated entities. Check the background of MIT Associates, LLC on FINRA’s BrokerCheck.</p>
<p>Goodfellow Capital Markets, 353 Lexington Avenue, 4th Floor, Ste 407, New York, NY 10016. (657) 831-3559. info@goodfellowcm.com. © 2026 Goodfellow Capital Markets, LLC.</p>
</div>
</section>
</body></html>'''

import re
doc = re.sub(r'<div class="exhibit"><div class="cap"><b>(.*?)</b><span>(.*?)</span></div>', r'<div class="exhibit"><div class="rail"><b>\1</b><span>\2</span></div><div class="body">', doc)
doc = re.sub(r'(<p class="note">.*?</p>)</div>', r'\1</div></div>', doc, flags=re.S)
doc = doc.replace('</section>\n\n<h2>Stocks and bonds', '</section>\n<main class="col">\n<h2>Stocks and bonds', 1)
doc = doc.replace('<section class="pagebreak">', '</main>\n<section class="pagebreak">', 1)
open('paper.html', 'w', encoding='utf-8').write(doc)
print('written; 2026-2029 total', round(TOTAL_26_29, 1))
