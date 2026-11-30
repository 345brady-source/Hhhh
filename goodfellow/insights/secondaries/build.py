# Goodfellow Insights: private equity secondary underwriting paper.
# Original Goodfellow text and chart designs. All sources are credited in the numbered endnotes; exhibit titles carry the endnote number.
# Builds paper.html; render.js prints it to PDF.
import html, re

INK = '#1B2638'; INK2 = '#334155'; MUTED = '#5B6576'; RULE = '#DDE3EA'; PAPER = '#F5F7F9'
EMERALD = '#0E766C'; EMERALD_SOFT = '#D8EEEB'; SLATE = '#64748B'; SLATE_LT = '#B4BECB'; COOL = '#3B6CB0'; RED = '#B4473A'
FONT = "IBM Plex Sans, Host Grotesk, Arial, sans-serif"
TITLE = 'Beyond the discount: how private equity secondaries are underwritten'

def t(x, y, s, size=11, fill=INK2, anchor='start', weight=400, extra=''):
    return f'<text x="{x:.1f}" y="{y:.1f}" font-size="{size}" fill="{fill}" text-anchor="{anchor}" font-weight="{weight}" font-family="{FONT}" {extra}>{html.escape(s)}</text>'

# ---------- Exhibit 3: 2025 secondary volume by type (source: stacked 100% columns -> ranked horizontal bars, one scale) ----------
LP_SELLERS = [('Pension plans / sovereign wealth funds', 34), ('Asset managers', 22), ('Funds-of-funds', 15),
              ('Financial institutions', 12), ('Endowments and foundations', 12), ('Family offices', 5)]
GP_TYPES = [('Single-asset continuation vehicles', 53), ('Multi-asset continuation vehicles', 36),
            ('Other / structured', 9), ('Tender offers', 2)]
assert sum(v for _, v in LP_SELLERS) == 100 and sum(v for _, v in GP_TYPES) == 100

def ex3():
    W = 640; left = 262; right = W - 50; hi = 60
    sx = lambda v: left + v / hi * (right - left)
    rowh = 27; s = []
    y = 0
    def panel(title, rows, col, y):
        s.append(t(0, y + 14, title, 12.5, INK, weight=600))
        top = y + 24
        for v in range(0, hi + 1, 10):
            x = sx(v)
            s.append(f'<line x1="{x:.1f}" y1="{top}" x2="{x:.1f}" y2="{top + rowh*len(rows)}" stroke="{SLATE if v == 0 else RULE}" stroke-width="1"/>')
            s.append(t(x, top + rowh*len(rows) + 14, f'{v}%', 11, MUTED, 'middle'))
        for i, (name, v) in enumerate(rows):
            yy = top + i * rowh
            s.append(t(left - 10, yy + 18, name, 12.5, INK2, 'end'))
            s.append(f'<rect x="{sx(0):.1f}" y="{yy+5}" width="{sx(v)-sx(0):.1f}" height="17" fill="{col}"/>')
            s.append(t(sx(v) + 6, yy + 18, f'{v}%', 12.5, INK, 'start', 600))
        return top + rowh*len(rows) + 22
    y = panel('LP-led sales: share of LP-led volume, by type of seller', LP_SELLERS, SLATE, 0)
    y = panel('GP-led deals: share of GP-led volume, by type of deal', GP_TYPES, EMERALD, y + 14)
    H = y + 2
    return (f'<svg viewBox="0 0 {W} {H}" width="100%" role="img" aria-label="Share of 2025 LP-led secondary volume by seller type and of GP-led volume by deal type">'
            + ''.join(s) + '</svg>')

# ---------- Exhibit 5: where a secondary buyer enters (source: illustrative stacked columns -> conceptual timeline, no data) ----------
def ex5():
    W, H = 640, 214; left, right = 40, 600
    sx = lambda yr: left + yr / 10 * (right - left)
    s = [f'<svg viewBox="0 0 {W} {H}" width="100%" role="img" aria-label="Conceptual fund life timeline showing a primary investor committing at year 0 and an example secondary buyer entering around year 5">']
    s.append('<defs><linearGradient id="life" x1="0" x2="1" y1="0" y2="0">'
             f'<stop offset="0" stop-color="{SLATE_LT}"/><stop offset="0.5" stop-color="{EMERALD}"/><stop offset="1" stop-color="#9CCFC8"/></linearGradient></defs>')
    by = 128; bh = 28
    s.append(f'<rect x="{left}" y="{by}" width="{right-left}" height="{bh}" rx="3" fill="url(#life)"/>')
    s.append(t(sx(1.6), by + 18.5, 'Capital mostly uncalled', 12, INK, 'middle', 600))
    s.append(t(sx(5), by + 18.5, 'Capital mostly invested', 12, '#FFFFFF', 'middle', 600))
    s.append(t(sx(8.5), by + 18.5, 'Exits return capital', 12, INK, 'middle', 600))
    ax = by + bh + 12
    s.append(f'<line x1="{left}" y1="{ax}" x2="{right}" y2="{ax}" stroke="{SLATE}"/>')
    for yr in range(0, 11):
        x = sx(yr); s.append(f'<line x1="{x:.1f}" y1="{ax}" x2="{x:.1f}" y2="{ax+4}" stroke="{SLATE}"/>')
        s.append(t(x, ax + 17, str(yr), 11.5, MUTED, 'middle'))
    s.append(t(right, ax + 34, 'Year of fund life', 11.5, MUTED, 'end'))
    # markers
    for yr, head, l1, l2, col in [(0, 'Primary investor commits', 'Portfolio not yet built', '(blind pool)', SLATE),
                                  (5, 'Example secondary entry', 'Companies known; early', 'results can be reviewed', EMERALD)]:
        x = sx(yr)
        s.append(f'<line x1="{x:.1f}" y1="62" x2="{x:.1f}" y2="{by-8}" stroke="{col}" stroke-width="1.5" stroke-dasharray="4 3"/>')
        s.append(f'<path d="M{x-6:.1f} {by-10} L{x+6:.1f} {by-10} L{x:.1f} {by-2} Z" fill="{col}"/>')
        anchor = 'start' if yr == 0 else 'middle'
        tx = x - 2 if yr == 0 else x
        s.append(t(tx, 14, head, 13, col if col == EMERALD else INK, anchor, 600))
        s.append(t(tx, 33, l1, 12, INK2, anchor)); s.append(t(tx, 50, l2, 12, INK2, anchor))
    s.append('</svg>')
    return ''.join(s)

# ---------- Exhibit 7: two portfolios, price as % of NAV (hypothetical example given in the source text) ----------
def ex7():
    W, H = 640, 224; x0, x1 = 160, 600
    sx = lambda v: x0 + v / 100 * (x1 - x0)
    s = [f'<svg viewBox="0 0 {W} {H}" width="100%" role="img" aria-label="Hypothetical portfolio A bought at 90 percent of NAV and portfolio B bought at 80 percent of NAV">']
    rows = [('Portfolio A', 90, 'Conservatively valued, strong growth outlook:', 'room for value to rise above reported NAV', EMERALD),
            ('Portfolio B', 80, 'Fully valued or structurally challenged:', 'little upside; the discount may be most of the return', SLATE)]
    top = 36
    s.append(f'<line x1="{sx(100):.1f}" y1="{top-14}" x2="{sx(100):.1f}" y2="{top+2*78-12}" stroke="{INK}" stroke-width="1.2"/>')
    s.append(t(sx(100), top - 18, 'Reported NAV = 100%', 11.5, INK, 'end', 600))
    s.append(f'<rect x="{x0}" y="{top-28}" width="22" height="12" fill="#FFFFFF" stroke="{SLATE}" stroke-dasharray="3 2"/>')
    s.append(t(x0 + 28, top - 18, 'Discount to NAV', 11.5, INK2))
    for i, (name, p, n1, n2, col) in enumerate(rows):
        y = top + i * 78
        s.append(t(x0 - 12, y + 18, name, 13, INK, 'end', 600))
        s.append(t(x0 - 12, y + 33, f'price {p}% of NAV', 11, MUTED, 'end'))
        s.append(f'<rect x="{x0}" y="{y+4}" width="{sx(p)-x0:.1f}" height="24" fill="{col}"/>')
        s.append(t(sx(p) - 8, y + 21, f'{p}% of NAV', 12, '#FFFFFF', 'end', 600))
        s.append(f'<rect x="{sx(p):.1f}" y="{y+4}" width="{sx(100)-sx(p):.1f}" height="24" fill="#FFFFFF" stroke="{col}" stroke-dasharray="3 2"/>')
        s.append(t((sx(p) + sx(100)) / 2, y + 21, f'−{100-p}%', 12, INK, 'middle', 600))
        s.append(t(x0, y + 47, n1, 12, INK2, weight=600)); s.append(t(x0, y + 63, n2, 12, INK2))
    ay = top + 2 * 78 - 4
    s.append(f'<line x1="{x0}" y1="{ay}" x2="{x1}" y2="{ay}" stroke="{SLATE}"/>')
    for v in range(0, 101, 20):
        s.append(f'<line x1="{sx(v):.1f}" y1="{ay}" x2="{sx(v):.1f}" y2="{ay+4}" stroke="{SLATE}"/>')
        s.append(t(sx(v), ay + 16, f'{v}%', 11.5, MUTED, 'middle'))
    s.append(t(x0 - 24, ay + 16, 'Price as % of NAV', 11, MUTED, 'end'))
    s.append('</svg>')
    return ''.join(s)

# ---------- Exhibit 8: a one-year, 50% deferral as a cumulative payment step chart ----------
def ex8():
    W, H = 640, 220; x0, x1 = 92, 560; y0, y1 = 176, 34
    sx = lambda m: x0 + m / 13 * (x1 - x0)
    sy = lambda p: y0 - p / 100 * (y0 - y1)
    s = [f'<svg viewBox="0 0 {W} {H}" width="100%" role="img" aria-label="Cumulative share of purchase price paid: 50 percent at closing and the remaining 50 percent twelve months later">']
    for p in (0, 50, 100):
        s.append(f'<line x1="{x0}" y1="{sy(p):.1f}" x2="{x1}" y2="{sy(p):.1f}" stroke="{SLATE if p == 0 else RULE}"/>')
        s.append(t(x0 - 8, sy(p) + 4, f'{p}%', 11.5, MUTED, 'end'))
    s.append(t(10, 22, 'Cumulative share of purchase price paid', 12.5, INK, weight=600))
    for m in range(0, 14):
        s.append(f'<line x1="{sx(m):.1f}" y1="{y0}" x2="{sx(m):.1f}" y2="{y0+4}" stroke="{SLATE}"/>')
        if m in (0, 3, 6, 9, 12):
            s.append(t(sx(m), y0 + 17, 'Closing' if m == 0 else f'Month {m}', 11.5, MUTED, 'middle'))
    pts = f'{sx(0):.1f},{y0} {sx(0):.1f},{sy(50):.1f} {sx(12):.1f},{sy(50):.1f} {sx(12):.1f},{sy(100):.1f} {sx(13):.1f},{sy(100):.1f} {sx(13):.1f},{y0}'
    s.append(f'<polygon points="{pts}" fill="{EMERALD_SOFT}"/>')
    s.append(f'<polyline points="{sx(0):.1f},{y0} {sx(0):.1f},{sy(50):.1f} {sx(12):.1f},{sy(50):.1f} {sx(12):.1f},{sy(100):.1f} {sx(13):.1f},{sy(100):.1f}" fill="none" stroke="{EMERALD}" stroke-width="2.5"/>')
    s.append(f'<circle cx="{sx(0):.1f}" cy="{sy(50):.1f}" r="4" fill="{EMERALD}"/><circle cx="{sx(12):.1f}" cy="{sy(100):.1f}" r="4" fill="{EMERALD}"/>')
    s.append(t(sx(0) + 10, sy(50) - 8, '50% paid at closing', 13, INK, weight=600))
    s.append(t(sx(12) - 10, sy(100) - 8, 'Remaining 50% paid at month 12', 13, INK, 'end', 600))
    s.append(t(sx(6), sy(25) + 4, 'Deferral period: distributions from the portfolio', 12.5, INK2, 'middle'))
    s.append(t(sx(6), sy(25) + 22, 'may help the buyer fund the second payment', 12.5, INK2, 'middle'))
    s.append('</svg>')
    return ''.join(s)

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
.cover .sub {{ font-size: 13pt; color: {INK2}; max-width: 5.6in; margin-bottom: 18pt; }}
.cover .meta {{ font-size: 9.5pt; color: {MUTED}; margin-bottom: 18pt; }}
.cover .photo {{ height: 2.75in; background-size: cover; background-position: center; filter: grayscale(1) contrast(1.05); border-radius: 4pt; margin-bottom: 20pt; }}
.keys {{ display: grid; grid-template-columns: 1fr 1fr; gap: 10pt 22pt; }}
.keys div {{ border-top: 2px solid {EMERALD}; padding-top: 6pt; font-size: 9.8pt; }}
.keys b {{ display: block; color: {INK}; font-size: 10.5pt; margin-bottom: 2pt; }}
.pull {{ font-family: "Host Grotesk", Arial, sans-serif; font-size: 13pt; line-height: 1.4; color: {INK}; border-left: 3px solid {EMERALD}; padding: 2pt 0 2pt 12pt; margin: 12pt 0 14pt; break-inside: avoid; }}
.stats {{ display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8pt; margin: 10pt 0 14pt; break-inside: avoid; }}
.stats div {{ background: {PAPER}; border: 1px solid {RULE}; border-radius: 4pt; padding: 8pt 9pt; }}
.stats b {{ display: block; font-family: "IBM Plex Sans", Arial, sans-serif; font-weight: 500; font-size: 15pt; color: {INK}; line-height: 1.1; white-space: nowrap; }}
.stats span {{ font-size: 8.4pt; line-height: 1.35; color: {MUTED}; display: block; margin-top: 3pt; }}
.col {{ padding-left: 1.75in; }}
.exhibit {{ break-inside: avoid; margin: 12pt 0 14pt -1.75in; padding-top: 8pt; border-top: 1px solid {INK}; display: grid; grid-template-columns: 1.5in 1fr; gap: 0.25in; }}
.exhibit .rail b {{ display: block; font-family: "Host Grotesk", Arial, sans-serif; font-weight: 500; font-size: 11.5pt; line-height: 1.25; color: {EMERALD}; margin-bottom: 4pt; }}
.exhibit .rail span {{ font-size: 8.5pt; color: {MUTED}; }}
.exhibit .note {{ font-size: 7.6pt; line-height: 1.4; color: {MUTED}; margin-top: 6pt; margin-bottom: 0; }}
table.matrix {{ width: 100%; border-collapse: collapse; font-size: 8.5pt; line-height: 1.34; }}
table.matrix th {{ text-align: left; font-family: "Host Grotesk", Arial, sans-serif; font-weight: 500; font-size: 10pt; color: {INK}; padding: 0 8pt 5pt 0; border-bottom: 2px solid {EMERALD}; }}
table.matrix th.lp {{ border-bottom-color: {SLATE}; }}
table.matrix td {{ vertical-align: top; padding: 3.5pt 8pt 3.5pt 0; border-bottom: 1px solid {RULE}; }}
table.matrix td:first-child {{ color: {INK}; font-weight: 500; width: 1.05in; }}
.steps {{ display: grid; grid-template-columns: 1fr 1fr; gap: 0 18pt; }}
.steps h4 {{ margin: 0 0 6pt; font-family: "Host Grotesk", Arial, sans-serif; font-weight: 500; font-size: 10pt; color: {INK}; padding-bottom: 4pt; border-bottom: 2px solid {SLATE}; }}
.steps .gp h4 {{ border-bottom-color: {EMERALD}; }}
.steps ol {{ list-style: none; margin: 0; padding: 0; counter-reset: s; }}
.steps li {{ counter-increment: s; position: relative; padding: 0 0 0 22pt; margin: 0 0 5pt; font-size: 8.8pt; line-height: 1.38; }}
.steps li::before {{ content: counter(s); position: absolute; left: 0; top: 0; width: 15pt; height: 15pt; border-radius: 50%; background: {SLATE}; color: #fff; font-size: 8pt; font-weight: 600; text-align: center; line-height: 15pt; }}
.steps .gp li::before {{ background: {EMERALD}; }}
.groups {{ display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 10pt; }}
.groups div {{ border: 1px solid {RULE}; border-top: 3px solid {EMERALD}; border-radius: 3pt; padding: 7pt 9pt 4pt; }}
.groups div:nth-child(2) {{ border-top-color: {COOL}; }}
.groups div:nth-child(3) {{ border-top-color: {SLATE}; }}
.groups b {{ display: block; font-family: "Host Grotesk", Arial, sans-serif; font-weight: 500; color: {INK}; font-size: 10pt; margin-bottom: 4pt; }}
.groups ul {{ margin: 0; padding-left: 12pt; font-size: 8.8pt; line-height: 1.38; }}
.groups li {{ margin-bottom: 3pt; }}
table.info {{ width: 100%; border-collapse: collapse; font-size: 8.7pt; line-height: 1.38; }}
table.info th {{ text-align: left; font-weight: 600; font-size: 8.4pt; color: {MUTED}; text-transform: uppercase; letter-spacing: 0.04em; padding: 0 8pt 4pt 0; border-bottom: 1px solid {INK}; }}
table.info td {{ vertical-align: top; padding: 6pt 8pt 6pt 0; border-bottom: 1px solid {RULE}; }}
table.info td:first-child {{ color: {INK}; font-weight: 500; width: 1.35in; }}
.flow {{ display: grid; grid-template-columns: 1fr 1.25in; gap: 12pt; align-items: stretch; }}
.flow .tiers div {{ border: 1px solid {RULE}; border-left: 4px solid {EMERALD}; border-radius: 3pt; padding: 6pt 9pt; font-size: 8.8pt; line-height: 1.38; background: #fff; }}
.flow .tiers div b {{ color: {INK}; font-weight: 600; }}
.flow .tiers .arrow {{ border: 0; background: none; text-align: center; color: {SLATE}; padding: 1pt 0; font-size: 10pt; line-height: 1; }}
.flow .tiers .out {{ border-left-color: {INK}; background: {PAPER}; }}
.flow .side {{ background: {EMERALD_SOFT}; border-radius: 3pt; padding: 8pt 9pt; font-size: 8.6pt; line-height: 1.4; color: {INK}; }}
.flow .side b {{ display: block; margin-bottom: 4pt; }}
.flow .side ul {{ margin: 0; padding-left: 11pt; }}
ul {{ margin: 0 0 8pt; padding-left: 14pt; }} li {{ margin-bottom: 3pt; }}
.uses {{ display: grid; grid-template-columns: 1fr 1fr; gap: 8pt 16pt; margin: 8pt 0 10pt; break-inside: avoid; }}
.uses.three {{ grid-template-columns: 1fr 1fr 1fr; gap: 8pt 10pt; }}
.uses div {{ border: 1px solid {RULE}; border-radius: 4pt; padding: 8pt 10pt; font-size: 9.4pt; }}
.uses b {{ display: block; color: {INK}; margin-bottom: 2pt; }}
.qs {{ counter-reset: q; display: grid; grid-template-columns: 1fr 1fr; gap: 8pt 16pt; margin: 8pt 0 12pt; break-inside: avoid; }}
.qs div {{ counter-increment: q; border-top: 2px solid {EMERALD}; padding-top: 5pt; font-size: 9.5pt; }}
.qs div::before {{ content: "Question " counter(q); display: block; font-size: 8pt; font-weight: 600; color: {EMERALD}; text-transform: uppercase; letter-spacing: 0.04em; margin-bottom: 2pt; }}
.small {{ font-size: 7.7pt; line-height: 1.4; color: {MUTED}; }}
.small p {{ margin-bottom: 6pt; }}
.small b {{ color: {INK2}; }}
.endnotes {{ border-top: 1px solid {RULE}; margin-top: 14pt; padding-top: 4pt; }}
.endnotes h3 {{ font-size: 10pt; margin: 4pt 0 2pt; }}
.endnotes.first {{ border-top: 0; margin-top: 0; padding-top: 0; }}
.endnotes ol {{ padding-left: 14pt; font-size: 7.8pt; line-height: 1.4; color: {MUTED}; margin: 0; }}
.defs {{ columns: 2; column-gap: 20pt; font-size: 7.9pt; line-height: 1.4; }}
.defs p {{ margin-bottom: 4pt; }}
.risks {{ columns: 2; column-gap: 18pt; font-size: 9.4pt; }}
.risks li {{ break-inside: avoid; }}
.last h2 {{ margin-top: 9pt; margin-bottom: 4pt; font-size: 12.5pt; }}
.last h2:first-child {{ margin-top: 0; }}
.defs p {{ break-inside: avoid; }}
.defs b {{ color: {INK}; display: block; }}
.pagebreak {{ break-before: page; }}
.keep {{ break-inside: avoid; }}
.stats, .groups, .uses {{ margin-right: 2px; }}
sup {{ font-size: 7pt; color: {EMERALD}; }}
'''

SRC = 'Franklin Templeton and Lexington Partners, “Secondary Spotlight: The art and discipline of secondary underwriting,” as of June 2026'

doc = f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><title>{TITLE}</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Host+Grotesk:wght@400;500;600&family=IBM+Plex+Sans:wght@400;500;600&display=swap">
<style>{CSS}</style></head><body>

<section class="cover">
  <div class="brand"><img src="logo.png" alt="Goodfellow Capital Markets"><span>Goodfellow Insights</span></div>
  <div class="bar"></div>
  <div class="meta">February 2027 &nbsp;&nbsp;|&nbsp;&nbsp; Private markets</div>
  <h1>Beyond the discount: how private equity secondaries are underwritten</h1>
  <p class="sub">The secondary market is larger and more complex than ever. A practical look at how buyers assess fund portfolios and continuation vehicles, why a headline discount says little on its own, and what investors should ask a secondary manager.</p>
  <div class="photo" style="background-image:url('photo.jpg')"></div>
  <div class="keys">
    <div><b>Two different deals</b>LP-led portfolio sales and GP-led continuation vehicles share a name but call for different diligence and pricing.</div>
    <div><b>A broad seller base</b>Pension plans and sovereign wealth funds were 34% of 2025 LP-led volume; single-asset continuation vehicles were 53% of GP-led volume.</div>
    <div><b>Paying over time</b>An estimated 23% of secondary transactions in 2025 deferred part of the purchase price.</div>
    <div><b>Discount is not value</b>A deep discount can signal weak assets. Price has to be judged against what the assets are likely to earn.</div>
  </div>
</section>

<h2>A bigger market, a wider range of outcomes</h2>
<p>A secondary transaction is the sale of an existing private equity interest. Rather than commit to a new fund and wait for a portfolio to be built, the buyer acquires a stake that is already invested: a limited partner’s interest in one or more funds or, increasingly, an interest in specific companies that a manager has moved into a new vehicle.</p>
<p>The market has grown in size, in the number of buyers and sellers, and in the variety of structures used. Sellers range from pension plans rebalancing their allocations to sponsors that want to hold a prized company for longer; buyers, from large dedicated secondary funds to specialists in single assets, credit, real estate or infrastructure.</p>
<p>Growth widens the spread of results. With more capital chasing deals and more complex structures in use, broad discounts to reported value do less of the work, and the gap between careful and careless underwriting is wider. This paper looks at how secondary transactions are assessed, where pricing comes from, and which questions investors and advisors should put to any manager investing in the market.</p>
<p>The economic backdrop shapes every assumption. In stressed markets, sellers who need cash accept lower prices and bid-ask gaps widen, which can favor buyers; in calmer markets, rising values and quicker exits support higher prices. Neither removes the need for scenario analysis, conservative valuation and steady deployment.</p>

<h2>Two transactions that share a name</h2>
<p>Both main forms of secondary transaction give investors a way out of an illiquid position before a fund ends. Beyond that, they differ in who starts the process, what the buyer receives and where the risks lie. Each needs its own approach to diligence and pricing.</p>
<div class="exhibit"><div class="cap"><b>Exhibit 1: How each transaction works, step by step<sup>3</sup></b><span>Simplified</span></div>
<div class="steps">
<div><h4>LP-led sale</h4><ol>
<li>Seller and buyer agree a price, usually as a percentage of reported NAV.</li>
<li>The fund manager consents and the transfer documents are signed.</li>
<li>The buyer pays the seller and takes on the interest and uncalled capital.</li>
<li>The fund and its companies are unchanged; only the owner changes.</li>
</ol></div>
<div class="gp"><h4>GP-led deal (continuation vehicle)</h4><ol>
<li>The manager picks assets from an existing fund and forms a new vehicle.</li>
<li>New investors commit the capital needed to pay the purchase price.</li>
<li>The vehicle pays the old fund; existing LPs take cash or roll over.</li>
<li>The manager runs the assets under new terms and a new time horizon.</li>
</ol></div>
</div>
<p class="note">Simplified; actual steps and consents vary.</p></div>
<h3>LP-led sales</h3>
<p>In an LP-led sale, an investor in one or more funds sells its interests to a secondary buyer. The reasons are usually portfolio-level: the seller may hold more private equity than its policy allows, need cash, be changing strategy or staff, or face a regulatory or allocation change. The buyer steps into the seller’s position, taking on its share of each fund’s companies and any capital the funds have yet to call. One portfolio can contain anywhere from a single fund interest to several hundred, spread across vintages, strategies, sectors, regions and managers. The price is normally quoted as a percentage of the funds’ most recently reported net asset value (NAV), whose reliability depends on each manager’s valuation discipline and reporting.</p>
<h3>GP-led deals</h3>
<p>In a GP-led deal, the fund manager (the general partner) starts the process, most often by moving one company or a small group of companies from an older fund into a new continuation vehicle (CV) that it will also manage. Existing investors choose either to sell and take cash or to roll their interest into the new vehicle; new investors provide the capital to buy the assets. The manager gains time and capital to keep building value beyond the original fund term, and existing investors gain an option to exit. Because the exposure is concentrated, the buyer’s work centers on each company’s fundamentals, growth path, capital structure and likely exit.</p>

<div class="exhibit"><div class="cap"><b>Exhibit 2: LP-led and GP-led transactions compared<sup>3</sup></b><span>Typical features</span></div>
<table class="matrix">
<tr><th></th><th class="lp">LP-led sale</th><th>GP-led deal</th></tr>
<tr><td>Who starts it</td><td>A limited partner, the seller</td><td>The general partner, the fund manager</td></tr>
<tr><td>Usual reasons</td><td>Rebalancing, need for cash, change of strategy or team, regulatory or allocation change</td><td>Liquidity for existing investors, more time and capital for selected assets, recapitalization</td></tr>
<tr><td>What the buyer gets</td><td>Interests in one to hundreds of funds, each holding many companies at different stages</td><td>One asset (single-asset CV) or a small group (multi-asset CV)</td></tr>
<tr><td>How price is set</td><td>Percentage of reported NAV, assessed fund by fund</td><td>Negotiated valuation, often tested by an auction and an independent fairness opinion</td></tr>
<tr><td>Other features</td><td>Capital the funds have yet to call, which the buyer must provide; holding period set by each fund’s remaining life</td><td>A new, reset holding period; rollover choices; governance, reporting, waterfall and preferred return terms</td></tr>
<tr><td>Main complications</td><td>Manager consents, transfer documents, side letters, tax and settlement across jurisdictions; fit with the buyer’s existing holdings</td><td>The manager acts for both the selling fund and the new vehicle; the manager knows more about the asset than buyers do</td></tr>
</table>
<p class="note">Features are typical, not universal; terms vary by transaction.</p></div>


<h2>Who sold in 2025</h2>
<p>Industry data for 2025 show how varied the seller base has become.<sup>1</sup> Pension plans and sovereign wealth funds were the largest group of LP-led sellers, at 34% of LP-led volume, followed by asset managers at 22% and funds-of-funds at 15%. Financial institutions and endowments and foundations each accounted for 12%, and family offices for 5%.</p>
<p>On the GP-led side, continuation vehicles dominated. Single-asset CVs made up 53% of GP-led volume and multi-asset CVs another 36%, leaving 9% for other structured deals and 2% for tender offers, in which a manager invites a fund’s existing investors to sell at a set price.</p>

<div class="exhibit"><div class="cap"><b>Exhibit 3: Secondary volume by type, 2025<sup>1</sup></b><span>Share of each segment’s volume</span></div>{ex3()}
<p class="note">LP-led shares add to 100% of LP-led volume and GP-led shares to 100% of GP-led volume; neither panel shows a share of total market volume. Both panels use the same scale.</p></div>

<p>Selling has also become more routine. About 60% of the limited partners that sold in 2025 had sold before,<sup>1</sup> and market participants report a marked rise in institutions using the secondary market as a regular portfolio management tool rather than an occasional exit.<sup>2</sup></p>

<div class="stats">
  <div><b>34%</b><span>Pension plans and sovereign wealth funds’ share of 2025 LP-led volume<sup>1</sup></span></div>
  <div><b>53%</b><span>Single-asset continuation vehicles’ share of 2025 GP-led volume<sup>1</sup></span></div>
  <div><b>≈60%</b><span>Share of 2025 LP sellers that had sold before<sup>1</sup></span></div>
  <div><b>23%</b><span>Estimated share of 2025 secondary deals with deferred payment<sup>1</sup></span></div>
</div>

<h2>Finding the deal</h2>
<p>A steady flow of opportunities is the basis of consistent portfolio construction: the more transactions a buyer sees, the more selective it can afford to be. Deals come directly from limited partners and fund managers or through specialist advisors. Many take a long time to arrive, and a conversation with a potential seller may begin years before a formal sale. Buyers that have stayed in touch with institutions and managers through those years tend to understand a seller’s motives and constraints better when a process finally begins.</p>
<div class="keep"><p>Specialist intermediaries now run many processes, particularly large and complex sales of LP portfolios, which few selling organizations are staffed to manage on their own. Their work generally covers three areas:</p>
<div class="uses three">
  <div><b>Price discovery</b>Gathering bids from many buyers and narrowing the gap between buyer and seller expectations, in a market where NAVs vary in reliability and prices vary widely.</div>
  <div><b>Running the process</b>Preparing diligence materials, setting bid deadlines and coordinating legal documents and transfers; in GP-led deals, also managing conflicts, rollover elections and the new vehicle’s structure.</div>
  <div><b>Finding the right buyer</b>Identifying buyers best placed to meet the seller’s priority, whether that is the highest price, certainty of closing or one solution for a whole portfolio.</div>
</div></div>

<h2>The diligence process</h2>
<p>Once a buyer decides to pursue a deal, it usually works from two directions. A top-down view looks at the portfolio as a whole: its managers, vintages and sectors, and how it would fit the buyer’s existing holdings. A bottom-up view values the largest underlying companies one by one, with forecasts of earnings, debt, and the timing and value of exits. Diligence on a typical transaction can take one to three months, depending on how many fund interests and companies are involved; large, complex or highly concentrated deals can take considerably longer.<sup>2</sup></p>
<p>Information is the scarce input. Private companies report less, less often and less uniformly than public ones, despite years of industry efforts to standardize reporting. A buyer that has held interests in the same funds before, or has priced similar portfolios through earlier cycles, starts with reference points that a newcomer must build from scratch. Exhibit 4 sets out the main sources of that advantage and what each helps a buyer test.</p>

<div class="exhibit"><div class="cap"><b>Exhibit 4: Where an information advantage comes from<sup>3</sup></b><span>And what it helps a buyer test</span></div>
<table class="info">
<tr><th>Source</th><th>What it is</th><th>What it helps test</th></tr>
<tr><td>Historical pricing data</td><td>Prices paid across fund interests, vintages, managers and market cycles</td><td>Whether today’s assumptions are consistent with what happened in comparable past deals</td></tr>
<tr><td>Repeat dealings with a seller</td><td>Experience from an institution’s earlier sales</td><td>Speed of diligence and early identification of known issues</td></tr>
<tr><td>Long relationships with managers</td><td>Regular, direct dialogue with the general partner</td><td>Company plans, exit timing and capital needs beyond what quarterly reports show</td></tr>
<tr><td>Exposure to several funds of one manager</td><td>Holdings in more than one fund run by the same firm</td><td>Patterns in how the manager values, operates and exits companies, and how widely its results vary</td></tr>
</table>
<p class="note">For illustration only.</p></div>

<h2>Buying later in a fund’s life</h2>
<p>A primary investor commits to a fund before the fund owns anything. It relies on the manager’s strategy and record, without knowing which companies it will end up owning or what they will cost; this is often called blind pool risk. A secondary buyer usually enters years later, when most of the capital has been invested and the companies are known (Exhibit 5).</p>
<div class="exhibit"><div class="cap"><b>Exhibit 5: Where a secondary buyer enters<sup>3</sup></b><span>Conceptual illustration</span></div>{ex5()}
<p class="note">For illustration only. Conceptual; the exhibit contains no data. The year-5 entry is an example; secondary buyers enter funds at many stages, and the pace of investment and exits varies by fund.</p></div>
<p>That changes the nature of diligence. The buyer can:</p>
<ul>
  <li>see how each company has performed under the sponsor so far;</li>
  <li>place each investment in its life cycle and, where possible, avoid the early years of ownership, which tend to carry the most risk; and</li>
  <li>judge companies closer to their eventual sale, including what might affect the timing and value of an exit.</li>
</ul>
<p>Known assets are not the same as low risk. A buyer can still overpay for companies it can see clearly, and a later entry leaves less time to fix problems. But underwriting rests more on observed facts and less on assumptions.</p>


<h2>What sets the price</h2>
<p>A secondary price is the sum of many separate judgments. Exhibit 6 groups the main inputs into three families: the assets themselves, the sponsor managing them, and the terms and market conditions surrounding the deal. Some inputs are specific to a company, such as its growth outlook and debt. Others, such as the amount of capital competing for deals, apply to the whole market and can move prices even when the assets have not changed.</p>

<div class="exhibit"><div class="cap"><b>Exhibit 6: Inputs to a secondary price<sup>3</sup></b><span>Grouped by family</span></div>
<div class="groups">
<div><b>The assets</b><ul><li>Underwriting of each significant asset</li><li>Growth outlook of the portfolio companies</li><li>Leverage</li><li>How cyclical the sectors are</li><li>Vintage year of the funds</li></ul></div>
<div><b>The sponsor</b><ul><li>Quality and record of the general partner</li><li>Exit options and likely timing</li></ul></div>
<div><b>The deal and the market</b><ul><li>Unfunded commitments the buyer assumes</li><li>Transaction structure, including any deferral</li><li>Capital available to secondary buyers</li></ul></div>
</div>
<p class="note">For illustration only. The grouping into three families is Goodfellow’s.</p></div>

<h2>Why the discount is the wrong headline</h2>
<p>Secondary prices are commonly described as a discount to NAV, and a discount does provide a buffer: if valuations fall, a buyer that paid less than reported value has some room before it loses money. A discount can also offset part of the dip in returns that private equity investors often see in a fund’s early years, known as the J-curve.</p>
<p>How large the discount should be depends heavily on the deal. In LP-led portfolios, older and tail-end funds usually trade at deeper discounts, and portfolios of newer funds at smaller ones. In GP-led deals, continuation vehicles holding high-quality assets are generally priced at or close to NAV, occasionally above it; a CV priced at a steep discount may point to a riskier plan or a weaker asset.<sup>2</sup></p>
<p>The trouble starts when one average discount is used to compare different deals. That comparison assumes every NAV is equally reliable, every manager marks its companies with the same timing and caution, growth prospects are similar and exits are expected at about the same time. Those conditions are rarely met. A portfolio bought at 90% of NAV that is conservatively valued and growing quickly may offer more upside than one bought at 80% of NAV that is fully valued or structurally challenged (Exhibit 7).<sup>2</sup></p>

<div class="exhibit"><div class="cap"><b>Exhibit 7: A bigger discount is not always the better deal<sup>4</sup></b><span>Hypothetical example</span></div>{ex7()}
<p class="note">Hypothetical example, for illustration only; not based on actual transactions or results. NAV: net asset value as reported by the fund manager. Either portfolio could lose value.</p></div>

<p>Price and discount are two ways of stating the same number, and both reflect what the buyer expects the assets to earn. A very large discount often means the market sees little upside and lower-quality assets. When most of the expected return comes from the entry price, there are fewer ways for the investment to succeed. Lasting results in secondaries depend mainly on the assets growing in value; the discount is protection, not the plan.</p>

<div class="pull">A higher discount does not by itself mean better value. It has to be read against asset quality and forward return potential.</div>

<h2>Deferred payment: price with a time element</h2>
<p>Deferred payment has become a common feature of secondary pricing. An estimated 23% of secondary transactions completed in 2025 included a deferral.<sup>1</sup> Under a deferral, the buyer pays part of the price at closing and the rest later. A one-year deferral of 50%, for example, means half the price is paid at closing and the other half twelve months afterward (Exhibit 8).</p>
<p>Both sides can benefit. The seller can report a higher headline price. The buyer gains flexibility in deploying capital: it may need less third-party borrowing, with the covenants and repayment schedules that come with it, and it may be able to fund part of the deferred amount from distributions the portfolio pays in the meantime.<sup>2</sup></p>

<div class="exhibit"><div class="cap"><b>Exhibit 8: A one-year, 50% deferral<sup>4</sup></b><span>Example structure</span></div>{ex8()}
<p class="note">Hypothetical example, for illustration only. Actual deferral amounts and timing vary by transaction, and portfolio distributions during the deferral period are not assured.</p></div>

<p>Deferrals also deserve scrutiny. Money paid a year from now is worth less than money paid today, so a deferred price overstates what the seller effectively receives, and for the buyer a deferral works much like borrowing from the seller. Investors comparing prices or reported entry discounts should ask whether figures are stated on a headline or present-value basis, and how deferrals and other leverage contribute to projected returns.</p>

<h2>Continuation vehicles: the extra questions</h2>
<p>Continuation vehicles raise issues that portfolio purchases do not. The manager sits on both sides of the transaction: it acts for the selling fund, whose investors want the highest price, and it will manage the new vehicle, whose investors want a fair entry price. Common safeguards include an independent fairness opinion, a competitive process to set or test the price, full disclosure, and negotiated terms covering governance, advisory committee roles, reporting, the distribution waterfall and any preferred return.</p>
<p>Concentration and time also matter. A single-asset vehicle depends on one company. Because the holding period resets, the buyer has to judge how much value creation remains, when an exit is realistic, whether capital markets are likely to be receptive at that point, and whether the company’s debt can be supported throughout the hold. Existing investors face their own choice between cash now and continued exposure, and should weigh it with the same care.</p>

<h2>Underwriting through the cycle</h2>
<p>No one can reliably time private markets, and secondary deals take months or quarters to negotiate and close. Disciplined buyers therefore tend to invest steadily through cycles and focus on making each price defensible. In practice, that means building conservative company-level models, rolling them up into fund-level and transaction-level views, and then testing how the result changes under different valuations, interest rates and exit timings (Exhibit 9). The downside cases deserve the most attention. If the expected return does not compensate for the risks identified, the buyer walks away. Two levers carry the most weight, which assets to buy and what to pay, and both are refined through negotiation as the underwriting sharpens.</p>

<div class="exhibit"><div class="cap"><b>Exhibit 9: From company models to a price<sup>3</sup></b><span>Simplified process</span></div>
<div class="flow">
<div class="tiers">
<div><b>Company level.</b> Forecasts for each significant portfolio company: earnings, debt, and the likely timing and value of an exit.</div>
<div class="arrow">&#8595;</div>
<div><b>Fund level.</b> Company forecasts combined with each fund’s terms, fees, uncalled capital and expected cash flows.</div>
<div class="arrow">&#8595;</div>
<div><b>Transaction level.</b> All funds or assets combined, with the proposed price, any deferral and the deal structure applied.</div>
<div class="arrow">&#8595;</div>
<div class="out"><b>Decision.</b> Base and downside cases reviewed; the deal proceeds only if the expected return compensates for the risks found.</div>
</div>
<div class="side"><b>Stress tests at each level</b><ul><li>Changes in valuations</li><li>Changes in interest rates</li><li>Timing of exits and distributions</li></ul></div>
</div>
<p class="note">Simplified; practices differ across buyers.</p></div>

<p>Fit with the existing portfolio matters too. A buyer can often acquire the same exposure from different sellers at the same time, so it can favor deals that add the exposures and cash flow profile its portfolio needs, rather than buying whatever is available. Among the attributes many buyers screen for first are an information or relationship edge, familiarity with the assets and their managers, and a seller that values certainty, scale or breadth over the highest bid.</p>

<h2>Where technology fits</h2>
<p>Software, and AI in particular, is changing the mechanics of underwriting. It can gather and standardize data from fund reports, run scenarios, test sensitivities and draft investment memos far faster than an analyst working by hand. That frees time for the work that depends on people: dialogue with sponsors, often the only source of current information on a private company, and the final judgment on price. Technology can make a sound process faster; it does not replace detailed company work or the relationships behind it.</p>

<h2>Questions to ask a secondary manager</h2>
<div class="keep"><p>For investors and advisors evaluating a secondary fund or a specific transaction, the points above lead to a short list of questions:</p>
<div class="qs">
  <div>What returns does the manager present to its investment committee, and are they calculated without leverage?</div>
  <div>How much of the projected return comes from the entry discount, and how much from growth in the assets?</div>
  <div>How are deferred payments and fund-level borrowing reflected in reported prices and returns?</div>
  <div>How reliable are the NAVs being bought: who set them, when, and how conservatively?</div>
  <div>What do the downside cases assume, and at what point would the manager decline a deal?</div>
  <div>In GP-led deals, how are conflicts managed, and was the price tested by a competitive process or a fairness opinion?</div>
</div></div>

<h2>How Goodfellow can help</h2>
<p>Goodfellow Capital Markets provides investment banking and capital raising services, real estate capital, 1031 exchange solutions and distribution of private offerings. For sponsors considering liquidity options for their investors, and for investors and advisors reviewing private market opportunities, our team can help frame the questions above and identify potential sources of capital. To start a conversation, contact us at (657) 831-3559 or info@goodfellowcm.com.</p>

<h2>Risks to weigh</h2>
<ul class="risks">
  <li><b>Illiquidity.</b> Secondary fund interests and continuation vehicle stakes are hard to sell and may need to be held for many years.</li>
  <li><b>Valuation risk.</b> Reported NAVs are estimates that may be stale or optimistic; a price based on them can prove too high.</li>
  <li><b>Concentration.</b> Single-asset and multi-asset vehicles depend on a small number of companies.</li>
  <li><b>Conflicts of interest.</b> In GP-led deals the manager acts on both sides of the transaction.</li>
  <li><b>Unfunded commitments.</b> Buyers of fund interests must meet future capital calls.</li>
  <li><b>Leverage and deferrals.</b> Borrowing and deferred payments can raise reported returns and magnify losses.</li>
  <li><b>Market and exit risk.</b> Weak capital markets, higher interest rates or slower exits can delay distributions and reduce value.</li>
  <li><b>Manager risk.</b> Results depend on the skill, resources and judgment of the secondary buyer and the underlying sponsors.</li>
</ul>


<section class="pagebreak last">
<h2>Notes</h2>
<div class="endnotes first"><ol>
  <li>Jefferies, “Global Secondary Market Review,” January 2026, as cited in {SRC}. Data for Exhibit 3 and for the shares of repeat sellers and of deals with deferred pricing in 2025.</li>
  <li>{SRC}.</li>
  <li>Goodfellow Capital Markets designs adapted from the transaction diagrams (Exhibit 1), feature comparison (Exhibit 2), information advantages (Exhibit 4), fund-life illustration (Exhibit 5), pricing factors (Exhibit 6) and underwriting process (Exhibit 9) in {SRC}.</li>
  <li>Goodfellow Capital Markets drawings of hypothetical examples described in {SRC}.</li>
</ol></div>
<h2>About the terms</h2>
<div class="defs">
<p><b>Secondary transaction</b>The purchase of an existing interest in a private fund or its assets from a current holder, as opposed to a new commitment to a fund (a primary investment).</p>
<p><b>Limited partner (LP) and general partner (GP)</b>LPs are the investors in a private fund. The GP is the firm that manages the fund and makes its investment decisions.</p>
<p><b>LP-led transaction</b>A sale initiated by an investor of its interests in one or more funds.</p>
<p><b>GP-led transaction</b>A transaction initiated by the fund manager, most often to move assets into a continuation vehicle or to offer existing investors liquidity.</p>
<p><b>Continuation vehicle (CV)</b>A new fund, managed by the same GP, that buys one asset (single-asset CV) or several (multi-asset CV) from an existing fund. Existing investors may sell or roll over; new investors fund the purchase.</p>
<p><b>Tender offer</b>An offer, usually arranged by the GP, inviting a fund’s existing investors to sell their interests at a set price.</p>
<p><b>Net asset value (NAV)</b>The value of a fund’s holdings, less liabilities, as reported by its manager, typically each quarter. Secondary prices are often quoted as a percentage of NAV.</p>
<p><b>Unfunded commitment</b>Capital an investor has promised to a fund but that the fund has not yet called. A buyer of a fund interest takes on this obligation.</p>
<p><b>Blind pool risk</b>The risk of committing to a fund before knowing which assets it will buy.</p>
<p><b>J-curve</b>The common pattern in which a private fund’s reported returns are low or negative in its early years, as fees and costs come before gains, and improve as investments mature.</p>
<p><b>Tail-end fund</b>A fund late in its life, holding a small number of remaining assets.</p>
<p><b>Deferred payment</b>A pricing structure in which part of the purchase price is paid at closing and the rest at one or more later dates.</p>
<p><b>Fairness opinion</b>An independent assessment, usually by a financial advisor, of whether the price in a transaction is fair from a financial point of view.</p>
<p><b>Distribution waterfall and preferred return</b>The order in which a fund’s cash is shared between investors and the manager, and the minimum return investors receive before the manager shares in profits.</p>
</div>

<h2>Important information</h2>
<div class="small">
<p><b>This material is for informational and educational purposes only.</b> It is not an offer to sell or a solicitation of an offer to buy any security, and it is not investment, legal or tax advice. Any offer of securities is made only through the offering documents of the specific investment, to investors who qualify.</p>
<p><b>All investments involve risk, including possible loss of principal.</b> Alternative investments, including private equity and secondary fund interests, are speculative, may be illiquid and are suitable only for investors who can bear the risk of losing their entire investment. Secondary investments are subject to valuation, concentration, leverage, conflict-of-interest and liquidity risks, and buyers of fund interests may be required to meet future capital calls. Diversification does not guarantee a profit or protect against loss.</p>
<p><b>Past performance does not guarantee future results.</b> Examples in this paper are hypothetical or illustrative and do not represent actual transactions or results. Figures from third parties, including those credited in the notes, are believed to be reliable but have not been independently verified, and remain the property of their owners. Opinions and estimates are as of the date of publication and may change without notice. Forward-looking statements are not guarantees and actual results may differ.</p>
<p>Securities offered through registered representatives of MIT Associates, LLC, Member FINRA/SIPC, 85 Eastview Avenue, Tiburon, CA 94920. Goodfellow Capital Markets, LLC and MIT Associates, LLC are separate, unaffiliated entities. Check the background of MIT Associates, LLC on FINRA’s BrokerCheck.</p>
<p>Goodfellow Capital Markets, 353 Lexington Avenue, 4th Floor, Ste 407, New York, NY 10016. (657) 831-3559. info@goodfellowcm.com. © 2027 Goodfellow Capital Markets, LLC.</p>
</div>
</section>
</body></html>'''

doc = re.sub(r'<div class="exhibit"><div class="cap"><b>(.*?)</b><span>(.*?)</span></div>', r'<div class="exhibit"><div class="rail"><b>\1</b><span>\2</span></div><div class="body">', doc)
doc = re.sub(r'(<p class="note">.*?</p>)</div>', r'\1</div></div>', doc, flags=re.S)
doc = doc.replace('</section>\n\n<h2>A bigger market', '</section>\n<main class="col">\n<h2>A bigger market', 1)
doc = doc.replace('<section class="pagebreak last">', '</main>\n<section class="pagebreak last">', 1)
assert doc.count('<main class="col">') == 1 and doc.count('</main>') == 1
open('paper.html', 'w', encoding='utf-8').write(doc)
print('written')
