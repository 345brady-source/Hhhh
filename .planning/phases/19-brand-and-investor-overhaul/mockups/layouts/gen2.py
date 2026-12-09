# Four structurally different investor Home layouts, same real sample content.
CR = {
 'arcade': ('https://commons.wikimedia.org/wiki/File:M%C3%BCnster,_Prinzipalmarkt,_Arkaden_--_2021_--_8931-3.jpg', 'Dietmar Rabich', 'CC BY-SA 4.0', 'A vaulted stone arcade with hanging lamps'),
 'barns': ('https://commons.wikimedia.org/wiki/File:2014_Fields_Swaledale_Gunnerside.jpg', 'Kreuzschnabel', 'CC BY-SA', 'Stone field barns on green meadows'),
 'bluehour': ('https://commons.wikimedia.org/wiki/File:M%C3%BCnster,_LVM,_B%C3%BCrogeb%C3%A4ude_--_2013_--_5149-51.jpg', 'Dietmar Rabich', 'CC BY-SA 4.0', 'A glass office building at blue hour'),
 'gothic': ('https://commons.wikimedia.org/wiki/File:Suzzallo_Reading_Room_University_of_Washington_restoration_Seattle_Washington_2026.jpg', 'Guywelch2000', 'CC BY 4.0', 'A gothic reading room with long tables and chandeliers'),
 'night': ('https://commons.wikimedia.org/wiki/File:Midtown_Manhattan_from_Jersey_City_September_2020_HDR.jpg', 'King of Hearts', 'CC BY-SA 4.0', 'Midtown Manhattan lit at night above the river'),
 'reading': ('https://commons.wikimedia.org/wiki/File:Salle_de_lecture_Bibliotheque_Sainte-Genevieve_n03.jpg', 'Marie-Lan Nguyen', 'CC BY 2.0 fr', 'An iron-vaulted reading room with long tables and green lamps'),
}
LOGO = '<svg class="mark" viewBox="0 0 40 40" aria-hidden="true" focusable="false"><path d="M4 16L20 5L36 16V22.5L20 11.5L4 22.5Z" class="mp"/><path d="M4 26L20 15L36 26V32.5L20 21.5L4 32.5Z" class="ma"/><rect x="4" y="33.5" width="32" height="3.5" class="mp"/></svg>'
NAV = ['Home', 'Investments', 'Distributions', 'Documents', 'Updates', 'Messages', 'Account']
INV = [  # name, kind, invested, distributions, value, exit, value number, photo
 ('Kestrel Bay Fund II, L.P.', 'Private equity fund', '$250,000', '$77,500', '$338,398', '2 years, 9 months remaining', 338398, 'barns'),
 ('Harlow Precision Co-Investment, LLC', 'Co-investment', '$100,000', '$3,000', '$93,980', 'Exit window opens in 3 months', 93980, 'bluehour'),
 ('Kestrel Bay Senior Note 2024-A', 'Private credit', '$150,000', '$37,125', '$152,151', '6 months remaining', 152151, 'arcade'),
]
FIGS = [('Contributed', '$500,000', '100% of commitment'), ('Commitment', '$500,000', '3 active investments'), ('Distributed', '$117,625', '$37,750 in 2026'), ('Current value', '$584,528', 'Unaudited, Nov 30, 2026')]
DOCS = [('Q3 2026 Investor Update', 'Kestrel Bay Fund II, L.P.', 'Nov 3, 2026'), ('Q3 2026 Investor Update', 'Harlow Precision Co-Investment', 'Nov 3, 2026'), ('Q3 2026 Investor Update', 'Kestrel Bay Senior Note 2024-A', 'Nov 3, 2026'), ('Capital Account Statement, Q3 2026', 'All investments', 'Oct 15, 2026')]
ABOUT = 'Kestrel Bay Capital invests in lower-middle-market industrial and business services companies alongside founders and management teams. The firm has raised two funds and a series of co-investments and private notes since 2014.'
DISCL = 'Information in this portal is provided to investors in Kestrel Bay funds and vehicles for informational purposes only. Projected exit dates are estimates and may change. Past performance is not indicative of future results.'

def head(title, css):
    return f'<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>{title}: Kestrel Bay investor home</title>\n<link rel="stylesheet" href="{css}">\n</head>\n'
def lockup(): return f'<a class="lockup" href="#main" aria-label="Kestrel Bay Capital, home">{LOGO}<span class="lockup-name">Kestrel Bay<span class="lockup-sub">Capital</span></span></a>'
def navlinks(): return ''.join(f'<a href="#"{" aria-current=\"page\"" if n == "Home" else ""}>{n}</a>' for n in NAV)
def ask(): return '<label class="ask"><span class="vh">Ask me anything</span><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.5"/><path d="M13 13l4 4"/></svg><input type="search" placeholder="Ask me anything"></label>'
def menu(): return '<button class="menu" type="button" aria-expanded="false"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 6h14M3 10h14M3 14h14"/></svg><span>Menu</span></button>'
def figs(cls='figs'): return f'<dl class="{cls}">' + ''.join(f'<div><dt>{a}</dt><dd>{b}</dd><dd class="fig-note">{c}</dd></div>' for a, b, c in FIGS) + '</dl>'
def notice(): return '<div class="notice" role="status"><p><span class="notice-date">Nov 3, 2026</span>New documents are available in your investor portal.</p><p class="notice-acts"><a href="#">View documents</a><button type="button" class="link">Dismiss</button></p></div>'
def docs(): return '<ul class="docs">' + ''.join(f'<li><a href="#">{a}</a><span>{b}</span><span class="doc-date">{c}</span></li>' for a, b, c in DOCS) + '</ul>'
def ir(): return '<address><strong>Investor relations</strong><a href="tel:+12125550148">(212) 555-0148</a><a href="mailto:ir@kestrelbaycap.com">ir@kestrelbaycap.com</a><span>Mon–Fri, 8:30 a.m.–6:00 p.m. ET</span></address>'
def facts(): return '<dl class="firm-facts"><div><dt>Capital managed</dt><dd>$640M</dd></div><div><dt>Companies backed</dt><dd>14</dd></div><div><dt>Founded</dt><dd>2014</dd></div></dl>'
def img(k, cls='', slot=''): return f'<figure class="{cls}" data-slot="{slot}"><img src="img/{k}.jpg" alt="{CR[k][3]}"></figure>'
def foot(used):
    seen = []
    for k in used:
        if k not in seen: seen.append(k)
    cred = ', '.join(f'<a href="{CR[k][0]}">{CR[k][1]}</a> ({CR[k][2]})' for k in seen)
    return f'<footer class="foot"><div class="foot-in"><p>{DISCL}</p><p class="foot-row"><span>© 2026 Kestrel Bay Capital Management, LLC</span><a href="#">Security</a></p><p class="credits">Photographs, stand-ins for the sponsor’s own, from Wikimedia Commons: {cred}.</p></div></footer>'
TOTAL = '<p class="total-label">Total value</p><p class="total">$702,153</p><p class="total-note"><strong>1.40×</strong> the amount contributed, as of December 8, 2026</p>'

# H: Private Office, a sidebar application (UI UX Pro Max: Data-Dense Dashboard)
def H():
    alloc = sum(i[6] for i in INV)
    bar = '<div class="alloc" role="img" aria-label="Current value by investment: ' + '; '.join(f'{i[0]} {i[4]}' for i in INV) + '">' + ''.join(f'<span class="seg s{n}" style="flex: {i[6]} 1 0"></span>' for n, i in enumerate(INV)) + '</div>'
    legend = '<ul class="alloc-key">' + ''.join(f'<li><span class="key s{n}" aria-hidden="true"></span><span class="k-name">{i[0]}</span><span class="k-val">{i[4]}</span></li>' for n, i in enumerate(INV)) + '</ul>'
    rows = ''.join(f'<li class="hold"><img src="img/{i[7]}.jpg" alt="{CR[i[7]][3]}"><div class="hold-name"><a href="#">{i[0]}</a><span>{i[1]}</span></div><dl class="hold-figs"><div><dt>Invested</dt><dd>{i[2]}</dd></div><div><dt>Distributions</dt><dd>{i[3]}</dd></div><div><dt>Value</dt><dd>{i[4]}</dd></div></dl><p class="hold-exit">{i[5]}</p></li>' for i in INV)
    return head('Option 8, Private Office', 'h.css') + f'''<body>
<a class="skip" href="#main">Skip to content</a>
<div class="app">
<aside class="side">
  {lockup()}
  <nav class="side-nav" aria-label="Portal">{navlinks()}</nav>
  <div class="side-ir">{ir()}</div>
</aside>
<div class="body">
<header class="top">{lockup()}{menu()}{ask()}<div class="who"><span class="who-name">Jordan Davis</span><span class="who-acct">Davis Family Trust, KBC-1001</span></div><a class="out" href="#">Sign out</a></header>
<main id="main" tabindex="-1">
  <section class="overview" aria-labelledby="acct">
    <div class="ov-head"><h1 id="acct">Davis Family Trust</h1><p class="ov-acct">Account KBC-1001, Trust</p></div>
    <div class="ov-total">{TOTAL}</div>
    {figs()}
    <div class="ov-alloc"><h2 class="sub">Current value by investment</h2>{bar}{legend}</div>
  </section>
  {notice()}
  <div class="grid">
    <section class="holdings" aria-labelledby="inv"><div class="sec-head"><h2 id="inv">Investments</h2><a href="#">All investments</a></div><ul class="holds">{rows}</ul></section>
    <section class="docs-sec" aria-labelledby="docs"><div class="sec-head"><h2 id="docs">Recent documents</h2><a href="#">All documents</a></div>{docs()}</section>
  </div>
</main>
{foot([i[7] for i in INV])}
</div>
</div>
</body>
</html>
'''

# I: Cinematic, full-screen chapters (UI UX Pro Max: Parallax Storytelling, without the motion)
def I():
    chapters = ''.join(f'''<section class="chapter" aria-labelledby="c{n}">
    <figure class="ch-pic" data-slot="investment-{n+1}"><img src="img/{i[7]}.jpg" alt="{CR[i[7]][3]}"></figure>
    <div class="ch-in">
      <p class="ch-kind">{i[1]}</p>
      <h2 id="c{n}"><a href="#">{i[0]}</a></h2>
      <dl class="ch-figs"><div><dt>Invested</dt><dd>{i[2]}</dd></div><div><dt>Distributions</dt><dd>{i[3]}</dd></div><div><dt>Value</dt><dd>{i[4]}</dd></div></dl>
      <p class="ch-exit">{i[5]}</p>
      <p class="ch-upd"><a href="#">Q3 2026 investor update</a>, Nov 3, 2026</p>
    </div>
  </section>''' for n, i in enumerate(INV))
    return head('Option 9, Cinematic', 'i.css') + f'''<body>
<a class="skip" href="#main">Skip to content</a>
<header class="mast">{lockup()}<nav class="tabs" aria-label="Portal">{navlinks()}</nav><div class="mast-r">{ask()}<a class="out" href="#">Sign out</a>{menu()}</div></header>
<main id="main" tabindex="-1">
  <section class="hero" aria-labelledby="acct">
    <figure class="hero-pic" data-slot="home-cover"><img src="img/gothic.jpg" alt="{CR['gothic'][3]}"></figure>
    <div class="hero-in">
      <p class="hello">Jordan Davis</p>
      <h1 id="acct">Davis Family Trust</h1>
      <p class="hero-acct">Account KBC-1001, Trust</p>
      {TOTAL}
    </div>
  </section>
  <section class="statement" aria-label="Your account">
    {figs()}
    {notice()}
  </section>
  <h2 class="ch-title">Your investments</h2>
  {chapters}
  <section class="closing" aria-labelledby="docs">
    <div class="cl-docs"><div class="sec-head"><h2 id="docs">Recent documents</h2><a href="#">All documents</a></div>{docs()}</div>
    <div class="cl-firm"><h2>Kestrel Bay Capital</h2><p>{ABOUT}</p>{facts()}{ir()}</div>
  </section>
</main>
{foot(['gothic'] + [i[7] for i in INV])}
</body>
</html>
'''

# J: Bento, modular tiles of varied size (UI UX Pro Max: Bento Box Grid)
def J():
    tiles = ''.join(f'''<article class="tile t-inv t-inv{n}" aria-labelledby="iv{n}">
      <figure data-slot="investment-{n+1}"><img src="img/{i[7]}.jpg" alt="{CR[i[7]][3]}"></figure>
      <div class="t-body"><p class="t-kind">{i[1]}</p><h2 id="iv{n}"><a href="#">{i[0]}</a></h2>
      <dl class="t-figs"><div><dt>Value</dt><dd>{i[4]}</dd></div><div><dt>Invested</dt><dd>{i[2]}</dd></div><div><dt>Distributions</dt><dd>{i[3]}</dd></div></dl>
      <p class="t-exit">{i[5]}</p></div>
    </article>''' for n, i in enumerate(INV))
    return head('Option 10, Bento', 'j.css') + f'''<body>
<a class="skip" href="#main">Skip to content</a>
<header class="mast"><div class="mast-in">{lockup()}<nav class="tabs" aria-label="Portal">{navlinks()}</nav><div class="mast-r">{ask()}<a class="out" href="#">Sign out</a>{menu()}</div></div></header>
<main id="main" tabindex="-1">
  <h1 class="greet" id="acct">Davis Family Trust <span>Account KBC-1001, Trust</span></h1>
  <div class="bento">
    <section class="tile t-total" aria-label="Total value">{TOTAL}</section>
    <figure class="tile t-pic" data-slot="home-cover"><img src="img/night.jpg" alt="{CR['night'][3]}"></figure>
    <section class="tile t-figs-tile" aria-label="Capital">{figs()}</section>
    <section class="tile t-notice" aria-label="Notice">{notice()}</section>
    {tiles}
    <section class="tile t-docs" aria-labelledby="docs"><div class="sec-head"><h2 id="docs">Recent documents</h2><a href="#">All documents</a></div>{docs()}</section>
    <section class="tile t-firm" aria-labelledby="firm"><h2 id="firm">Kestrel Bay Capital</h2>{facts()}{ir()}</section>
  </div>
</main>
{foot(['night'] + [i[7] for i in INV])}
</body>
</html>
'''

# K: Quarterly, an editorial magazine page (UI UX Pro Max: Editorial Grid / Magazine)
def K():
    toc = ''.join(f'<li><span class="toc-n">{n+1:02d}</span><div class="toc-name"><a href="#">{i[0]}</a><span>{i[1]} · {i[5]}</span></div><span class="toc-val">{i[4]}</span></li>' for n, i in enumerate(INV)).replace(' · ', ', ')
    return head('Option 11, Quarterly', 'k.css') + f'''<body>
<a class="skip" href="#main">Skip to content</a>
<header class="mast">
  <div class="mast-top"><span class="dateline">December 8, 2026</span>{lockup()}<span class="mast-who">Jordan Davis, <a class="out" href="#">Sign out</a></span>{menu()}</div>
  <nav class="tabs" aria-label="Portal">{navlinks()}</nav>
</header>
<main id="main" tabindex="-1">
  <div class="spread">
    <section class="lead" aria-labelledby="acct">
      <p class="kicker">Account KBC-1001, Trust</p>
      <h1 id="acct">Davis Family Trust</h1>
      <div class="lead-total">{TOTAL}</div>
    </section>
    <figure class="lead-pic" data-slot="home-cover"><img src="img/reading.jpg" alt="{CR['reading'][3]}"><figcaption>{CR['reading'][3]}</figcaption></figure>
    <aside class="column" aria-label="Capital">{figs()}{notice()}</aside>
  </div>
  <div class="spread two">
    <section class="toc-sec" aria-labelledby="inv"><div class="sec-head"><h2 id="inv">In this account</h2><a href="#">All investments</a></div><ol class="toc">{toc}</ol></section>
    <section class="story" aria-labelledby="firm"><h2 id="firm">Kestrel Bay Capital</h2><p class="dropcap">{ABOUT}</p>{facts()}{ir()}</section>
  </div>
  <div class="spread three">
    <section class="upd-sec" aria-labelledby="upd"><div class="sec-head"><h2 id="upd">Latest updates</h2><a href="#">All updates</a></div>
      <ul class="upds">{''.join(f'<li><a href="#"><figure data-slot="update-{n+1}"><img src="img/{i[7]}.jpg" alt="{CR[i[7]][3]}"></figure><span class="up-what">Q3 2026 investor update</span><span class="up-of">{i[0]}</span><span class="up-date">Nov 3, 2026</span></a></li>' for n, i in enumerate(INV))}</ul></section>
    <section class="docs-sec" aria-labelledby="docs"><div class="sec-head"><h2 id="docs">Recent documents</h2><a href="#">All documents</a></div>{docs()}</section>
  </div>
</main>
{foot(['reading'] + [i[7] for i in INV])}
</body>
</html>
'''

for name, f in [('h', H), ('i', I), ('j', J), ('k', K)]:
    open(f'{name}.html', 'w').write(f())
print('ok')
