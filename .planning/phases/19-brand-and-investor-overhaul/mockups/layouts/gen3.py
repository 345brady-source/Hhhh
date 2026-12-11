# Six more investor Home layouts, each a different idea. Shares helpers and data with gen2.py.
src = open('gen2.py').read().split("for name, f in [('h', H)")[0]
exec(src)
CR['trees'] = ('https://commons.wikimedia.org/wiki/File:D%C3%BClmen,_Umland_--_2014_--_7056.jpg', 'Dietmar Rabich', 'CC BY-SA 4.0', 'Bare trees against a misty sunrise')
CR['stairwell'] = ('https://commons.wikimedia.org/wiki/File:Crest_kitchenette_motel_stairwell.jpg', 'Sarah Clark', 'CC BY-SA 4.0', 'A lit stairwell inside a dark building')

def mast(cls='mast'):
    return f'<header class="{cls}"><div class="mast-in">{lockup()}<nav class="tabs" aria-label="Portal">{navlinks()}</nav><div class="mast-r">{ask()}<a class="out" href="#">Sign out</a>{menu()}</div></div></header>'
def body_open(title, css):
    return head(title, css) + '<body>\n<a class="skip" href="#main">Skip to content</a>\n'

# L: Split Screen. The sponsor's photograph holds the left half while the account scrolls on the right.
def L():
    invs = ''.join(f'<li><a href="#">{i[0]}</a><span class="l-kind">{i[1]}, {i[5]}</span><dl><div><dt>Invested</dt><dd>{i[2]}</dd></div><div><dt>Distributions</dt><dd>{i[3]}</dd></div><div><dt>Value</dt><dd>{i[4]}</dd></div></dl></li>' for i in INV)
    return body_open('Option 12, Split Screen', 'l.css') + f'''<div class="split">
  <figure class="split-pic" data-slot="home-cover"><img src="img/arcade.jpg" alt="{CR['arcade'][3]}"></figure>
  <div class="split-side">
    {mast()}
    <main id="main" tabindex="-1">
      <section class="l-acct" aria-labelledby="acct"><h1 id="acct">Davis Family Trust</h1><p class="l-acct-no">Account KBC-1001, Trust</p>{TOTAL}</section>
      {figs()}
      {notice()}
      <section aria-labelledby="inv"><div class="sec-head"><h2 id="inv">Investments</h2><a href="#">All investments</a></div><ul class="l-invs">{invs}</ul></section>
      <section aria-labelledby="docs"><div class="sec-head"><h2 id="docs">Recent documents</h2><a href="#">All documents</a></div>{docs()}</section>
      <section class="l-firm" aria-labelledby="firm"><h2 id="firm">Kestrel Bay Capital</h2>{facts()}{ir()}</section>
    </main>
    {foot(['arcade'])}
  </div>
</div>
</body>
</html>
'''

# M: Monolith. One giant number, then the investments as huge typographic rows.
def M():
    rows = ''.join(f'<li><a href="#"><span class="m-name">{i[0]}</span><span class="m-val">{i[4]}</span></a><p class="m-meta">{i[1]}. Invested {i[2]}, distributions {i[3]}. {i[5]}.</p></li>' for i in INV)
    return body_open('Option 13, Monolith', 'm.css') + f'''{mast()}
<main id="main" tabindex="-1">
  <section class="m-hero" aria-labelledby="acct">
    <h1 id="acct">Davis Family Trust <span>Account KBC-1001, Trust</span></h1>
    <p class="total-label">Total value</p><p class="total">$702,153</p><p class="total-note"><strong>1.40×</strong> the amount contributed, as of December 8, 2026</p>
  </section>
  {figs()}
  {notice()}
  <section class="m-invs" aria-labelledby="inv"><div class="sec-head"><h2 id="inv">Investments</h2><a href="#">All investments</a></div><ol>{rows}</ol></section>
  <div class="m-pair">
    <section aria-labelledby="docs"><div class="sec-head"><h2 id="docs">Recent documents</h2><a href="#">All documents</a></div>{docs()}</section>
    <figure class="m-pic" data-slot="home-cover"><img src="img/stairwell.jpg" alt="{CR['stairwell'][3]}"></figure>
  </div>
  <section class="m-firm" aria-labelledby="firm"><h2 id="firm">Kestrel Bay Capital</h2><p>{ABOUT}</p>{facts()}{ir()}</section>
</main>
{foot(['stairwell'])}
</body>
</html>
'''

# N: Atrium. Centred and symmetrical, photographs framed in arches, inscriptional capitals.
def N():
    arches = ''.join(f'<li><a href="#"><figure class="arch" data-slot="investment-{n+1}"><img src="img/{i[7]}.jpg" alt="{CR[i[7]][3]}"></figure><span class="n-name">{i[0]}</span><span class="n-kind">{i[1]}</span><span class="n-val">{i[4]}</span><span class="n-meta">Invested {i[2]}, distributions {i[3]}</span><span class="n-meta">{i[5]}</span></a></li>' for n, i in enumerate(INV))
    return body_open('Option 14, Atrium', 'n.css') + f'''<header class="mast"><div class="n-top">{lockup()}<div class="mast-r">{ask()}<a class="out" href="#">Sign out</a>{menu()}</div></div><nav class="tabs" aria-label="Portal">{navlinks()}</nav></header>
<main id="main" tabindex="-1">
  <section class="n-hero" aria-labelledby="acct">
    <figure class="arch big" data-slot="home-cover"><img src="img/gothic.jpg" alt="{CR['gothic'][3]}"></figure>
    <div class="n-hero-text"><h1 id="acct">Davis Family Trust</h1><p class="n-acct">Account KBC-1001, Trust</p>{TOTAL}</div>
  </section>
  {figs()}
  {notice()}
  <section class="n-invs" aria-labelledby="inv"><h2 id="inv">Investments</h2><ul>{arches}</ul></section>
  <div class="n-pair">
    <section aria-labelledby="docs"><h2 id="docs">Recent documents</h2>{docs()}<a class="n-all" href="#">All documents</a></section>
    <section class="n-firm" aria-labelledby="firm"><h2 id="firm">Kestrel Bay Capital</h2><p>{ABOUT}</p>{facts()}{ir()}</section>
  </div>
</main>
{foot(['gothic'] + [i[7] for i in INV])}
</body>
</html>
'''

# O: Gallery. The investments are a sideways gallery of large photographs you swipe through.
def O():
    cards = ''.join(f'<li class="o-card"><figure data-slot="investment-{n+1}"><img src="img/{i[7]}.jpg" alt="{CR[i[7]][3]}"></figure><div class="o-body"><span class="o-n">{n+1:02d} of 03</span><h3><a href="#">{i[0]}</a></h3><p class="o-kind">{i[1]}, {i[5]}</p><dl><div><dt>Value</dt><dd>{i[4]}</dd></div><div><dt>Invested</dt><dd>{i[2]}</dd></div><div><dt>Distributions</dt><dd>{i[3]}</dd></div></dl></div></li>' for n, i in enumerate(INV))
    return body_open('Option 15, Gallery', 'o.css') + f'''{mast()}
<main id="main" tabindex="-1">
  <section class="o-head" aria-labelledby="acct">
    <div><h1 id="acct">Davis Family Trust</h1><p class="o-acct">Account KBC-1001, Trust</p></div>
    <div class="o-total">{TOTAL}</div>
  </section>
  {figs()}
  <section class="o-gallery" aria-labelledby="inv"><div class="sec-head"><h2 id="inv">Your investments</h2><a href="#">All investments</a></div>
    <ul class="o-track" tabindex="0" aria-label="Investments, scroll sideways">{cards}</ul></section>
  {notice()}
  <div class="o-pair">
    <section aria-labelledby="docs"><div class="sec-head"><h2 id="docs">Recent documents</h2><a href="#">All documents</a></div>{docs()}</section>
    <section class="o-firm" aria-labelledby="firm"><h2 id="firm">Kestrel Bay Capital</h2><p>{ABOUT}</p>{facts()}{ir()}</section>
  </div>
</main>
{foot([i[7] for i in INV])}
</body>
</html>
'''

# P: Night Desk. A dark desk: the value ring, a ledger table and a right rail.
def P():
    total = sum(i[6] for i in INV)
    stops, acc = [], 0
    for n, i in enumerate(INV):
        a = acc / total * 100; acc += i[6]; b = acc / total * 100
        stops.append(f'var(--seg-{n}) {a:.2f}% {b:.2f}%')
    rows = ''.join(f'<tr><th scope="row"><span class="key s{n}" aria-hidden="true"></span><a href="#">{i[0]}</a><span>{i[1]}</span></th><td class="num">{i[2]}</td><td class="num">{i[3]}</td><td class="num">{i[4]}</td><td>{i[5]}</td></tr>' for n, i in enumerate(INV))
    return body_open('Option 16, Night Desk', 'p.css') + f'''{mast()}
<main id="main" tabindex="-1">
  <div class="desk">
    <div class="desk-main">
      <section class="p-top" aria-labelledby="acct">
        <div class="ring" role="img" aria-label="Current value by investment: {'; '.join(f'{i[0]} {i[4]}' for i in INV)}" style="background: conic-gradient({', '.join(stops)})"><div class="ring-in"><span>Current value</span><strong>$584,528</strong></div></div>
        <div class="p-acct"><h1 id="acct">Davis Family Trust</h1><p class="p-no">Account KBC-1001, Trust</p>{TOTAL}</div>
      </section>
      {figs()}
      <section aria-labelledby="inv"><div class="sec-head"><h2 id="inv">Investments</h2><a href="#">All investments</a></div>
        <div class="table-scroll"><table class="ledger"><thead><tr><th scope="col">Investment</th><th scope="col" class="num">Invested</th><th scope="col" class="num">Distributions</th><th scope="col" class="num">Value</th><th scope="col">Time to exit</th></tr></thead><tbody>{rows}</tbody></table></div></section>
    </div>
    <aside class="rail">
      {notice()}
      <figure class="p-pic" data-slot="home-cover"><img src="img/night.jpg" alt="{CR['night'][3]}"></figure>
      <section aria-labelledby="docs"><div class="sec-head"><h2 id="docs">Recent documents</h2><a href="#">All</a></div>{docs()}</section>
      <section class="p-firm" aria-labelledby="firm"><h2 id="firm">Kestrel Bay Capital</h2>{facts()}{ir()}</section>
    </aside>
  </div>
</main>
{foot(['night'])}
</body>
</html>
'''

# Q: Timeline. The summary holds still on the left; the account's activity runs down the right by date.
def Q():
    events = [
        ('Nov 3, 2026', 'New documents are available in your investor portal.', '<a href="#">View documents</a>', None),
    ] + [('Nov 3, 2026', f'Q3 2026 investor update: {i[0]}', '<a href="#">Read the update</a>', i[7]) for i in INV] + [
        ('Oct 15, 2026', 'Capital Account Statement, Q3 2026', '<a href="#">Open the statement</a>', None),
    ]
    feed = ''.join(f'<li><span class="q-date">{d}</span><div class="q-item"><p>{t}</p>{(f"<figure data-slot=\"update\"><img src=\"img/{p}.jpg\" alt=\"{CR[p][3]}\"></figure>" if p else "")}{a}</div></li>' for d, t, a, p in events)
    invs = ''.join(f'<li><a href="#">{i[0]}</a><span>{i[4]}</span></li>' for i in INV)
    return body_open('Option 17, Timeline', 'q.css') + f'''{mast()}
<main id="main" tabindex="-1">
  <div class="q-wrap">
    <aside class="q-sum" aria-labelledby="acct">
      <figure class="q-pic" data-slot="home-cover"><img src="img/trees.jpg" alt="{CR['trees'][3]}"></figure>
      <h1 id="acct">Davis Family Trust</h1><p class="q-no">Account KBC-1001, Trust</p>
      {TOTAL}
      {figs()}
      <h2 class="q-sub">Investments</h2><ul class="q-invs">{invs}</ul>
      <div class="q-ir">{ir()}</div>
    </aside>
    <section class="q-feed" aria-labelledby="act"><h2 id="act">Activity</h2><ol>{feed}</ol></section>
  </div>
</main>
{foot(['trees'] + [i[7] for i in INV])}
</body>
</html>
'''

for name, f in [('l', L), ('m', M), ('n', N), ('o', O), ('p', P), ('q', Q)]:
    open(f'{name}.html', 'w').write(f())
print('ok')
