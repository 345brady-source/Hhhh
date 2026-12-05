# Builds the Insights section of the Goodfellow site in src/:
#  - src/insights/index.html, from the Partnerships page shell
#  - one PDF per paper under src/insights/<slug>/
#  - an "Insights" tab in the top menu and a footer link on every page
# Release timer: papers whose release date has passed are written into the page as normal HTML (visible with or
# without scripting). Papers not yet released sit in a <template>; a small script reveals each one on its release
# date, judged by the calendar date in New York. The sitemap lists released papers only.
import os, re, glob, shutil, json, html, subprocess, datetime

ROOT = '/home/user/Hhhh/goodfellow'
SRC = f'{ROOT}/src'
TODAY = datetime.date(2026, 11, 30)  # build date; papers dated on or before it are published in the HTML itself

PAPERS = json.load(open(f'{ROOT}/v6/insights.json'))

def pages(pdf):
    out = subprocess.run(['pdfinfo', pdf], capture_output=True, text=True).stdout
    return int(re.search(r'Pages:\s+(\d+)', out).group(1))

def nice(d):
    d = datetime.date.fromisoformat(d)
    return d.strftime('%B ') + str(d.day) + d.strftime(', %Y')

def card(p, latest=False):
    n = pages(f"{ROOT}/insights/{p['folder']}/{p['pdf']}")
    href = f"/insights/{p['slug']}/{p['pdf']}"
    img = (f'<a class="ins-img" href="{href}" target="_blank" rel="noopener" tabindex="-1" aria-hidden="true"><img src="/insights/{p["slug"]}/cover.jpg" alt="" width="1200" height="{p["_h"]}" loading="lazy"></a>' if p.get('_h') else '')
    return (f'<article class="ins-card{" is-latest" if latest else ""}" data-release="{p["release"]}">{img}<div class="ins-body">'
            f'<p class="ins-meta"><span>{html.escape(p["topic"])}</span><time datetime="{p["release"]}">{nice(p["release"])}</time></p>'
            f'<h3><a href="{href}" target="_blank" rel="noopener">{html.escape(p["title"])}</a></h3>'
            f'<p>{html.escape(p["summary"])}</p>'
            f'<a class="more" href="{href}" target="_blank" rel="noopener">Read the paper <span class="ins-size">PDF, {n} pages</span> <span class="arr" aria-hidden="true">&rarr;</span></a>'
            f'</div></article>')

# copy PDFs and cover photos into the site (each paper's photo is used only for that paper)
from PIL import Image
for p in PAPERS:
    d = f"{SRC}/insights/{p['slug']}"; os.makedirs(d, exist_ok=True)
    shutil.copy(f"{ROOT}/insights/{p['folder']}/{p['pdf']}", f"{d}/{p['pdf']}")
    ph = f"{ROOT}/insights/{p['folder']}/photo.jpg"
    if os.path.exists(ph):
        im = Image.open(ph).convert('RGB'); im = im.resize((1200, int(im.size[1] * 1200 / im.size[0])), Image.LANCZOS)
        # crop to a 16:9 frame around the upper-middle of the photo
        h = 675; top = max(0, min(im.size[1] - h, int(im.size[1] * 0.42) - h // 2))
        im.crop((0, top, 1200, top + h)).save(f"{d}/cover.jpg", quality=82, optimize=True); p['_h'] = 675
    elif os.path.exists(f"{d}/cover.jpg"):
        os.remove(f"{d}/cover.jpg")

released = sorted([p for p in PAPERS if datetime.date.fromisoformat(p['release']) <= TODAY], key=lambda p: p['release'], reverse=True)
scheduled = sorted([p for p in PAPERS if datetime.date.fromisoformat(p['release']) > TODAY], key=lambda p: p['release'])

SCRIPT = '''<script>
(function () {
  // Reveal scheduled papers on their release date (calendar date in New York), newest first.
  var tpl = document.getElementById('ins-scheduled'), list = document.getElementById('ins-list');
  if (!tpl || !list || !('content' in tpl)) return;
  var today;
  try { today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()); }
  catch (e) { var d = new Date(); today = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  var cards = Array.prototype.slice.call(tpl.content.querySelectorAll('.ins-card'));
  cards.filter(function (c) { return c.getAttribute('data-release') <= today; }).forEach(function (c) {
    var node = c.cloneNode(true), rel = node.getAttribute('data-release');
    var after = Array.prototype.slice.call(list.children).filter(function (x) { return x.getAttribute('data-release') > rel; }).pop();
    if (after) after.after(node); else list.prepend(node);
  });
  var first = list.querySelector('.ins-card');
  Array.prototype.forEach.call(list.querySelectorAll('.ins-card'), function (c) { c.classList.toggle('is-latest', c === first); });
})();
</script>'''

main = ('<main id="main" tabindex="-1"><section class="page-hero"><div class="container"><nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a><span>/</span>Insights</nav>'
        '<h1>Insights</h1><p class="lead">Research from Goodfellow Capital Markets on private markets, real estate capital and portfolio construction. A new paper is published on the first of each month.</p></div></section>'
        '<section class="section"><div class="container">'
        f'<div class="ins-list" id="ins-list">{"".join(card(p, i == 0) for i, p in enumerate(released))}</div>'
        f'<template id="ins-scheduled">{"".join(card(p) for p in scheduled)}</template>'
        '<p class="fine">These papers are for informational and educational purposes only and are not an offer to sell or a solicitation of an offer to buy any security. Past performance does not guarantee future results. Securities offered through registered representatives of MIT Associates, LLC, Member FINRA/SIPC.</p>'
        f'</div></section>{SCRIPT}</main>')

tpl = open(f'{SRC}/partnerships/index.html', encoding='utf-8').read()
s = tpl.index('<main'); e = tpl.index('</main>') + len('</main>')
h = tpl[:s] + main + tpl[e:]
h = re.sub(r'<title>.*?</title>', '<title>Insights | Goodfellow Capital Markets</title>', h, count=1)
h = h.replace('https://goodfellowcm.com/partnerships/', 'https://goodfellowcm.com/insights/')
desc = 'Research from Goodfellow Capital Markets on private markets, real estate capital and portfolio construction.'
for prop in ['name="description"', 'property="og:description"']:
    h = re.sub(r'(<meta ' + prop + r' content=")[^"]*(")', lambda m: m.group(1) + desc + m.group(2), h, count=1)
h = re.sub(r'(<meta property="og:title" content=")[^"]*(")', lambda m: m.group(1) + 'Insights | Goodfellow Capital Markets' + m.group(2), h, count=1)
open(f'{SRC}/insights/index.html', 'w', encoding='utf-8').write(h)

# Insights tab in the top menu and footer, on every page
for f in glob.glob(f'{SRC}/**/*.html', recursive=True):
    t = open(f, encoding='utf-8').read(); o = t
    if 'data-key="insights"' not in t:
        t = re.sub(r'(<li><a class="nav-link[^"]*"(?: aria-current="page")? data-key="partnerships" href="/partnerships/">Partnerships</a></li>)',
                   r'\1<li><a class="nav-link" data-key="insights" href="/insights/">Insights</a></li>', t, count=1)
    if 'href="/insights/">Insights</a></li><li><a href="/careers/">' not in t:
        t = t.replace('<li><a href="/partnerships/">Partnerships</a></li><li><a href="/careers/">',
                      '<li><a href="/partnerships/">Partnerships</a></li><li><a href="/insights/">Insights</a></li><li><a href="/careers/">', 1)
    if f.endswith('/insights/index.html'):
        t = t.replace('class="nav-link is-active" aria-current="page" data-key="partnerships"', 'class="nav-link" data-key="partnerships"')
        t = t.replace('<a class="nav-link" data-key="insights"', '<a class="nav-link is-active" aria-current="page" data-key="insights"')
    if t != o: open(f, 'w', encoding='utf-8').write(t)

# sitemap: the Insights page and released papers only
sm = open(f'{SRC}/sitemap.xml').read()
sm = re.sub(r'\s*<url><loc>https://goodfellowcm.com/insights/[^<]*</loc>.*?</url>', '', sm)
add = f'  <url><loc>https://goodfellowcm.com/insights/</loc><lastmod>{TODAY.isoformat()}</lastmod></url>\n'
sm = sm.replace('</urlset>', add + '</urlset>')
open(f'{SRC}/sitemap.xml', 'w').write(sm)
print('released:', [p['slug'] for p in released]); print('scheduled:', [(p['slug'], p['release']) for p in scheduled])
