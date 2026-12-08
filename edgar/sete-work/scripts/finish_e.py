# Task 3 of plan 01.4-60: re-check set-e (novelty against known-all.json and inside set-e; text pages of a seeded 50
# doc.pdf with pypdfium2), write train/manifest-e.json and set-e/README.md, rebuild known-all.json with set-e.
# usage: python3 -I finish_e.py
import os, sys, json, random, collections, subprocess, statistics
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sec, known_all
W = sec.W; E = os.path.dirname(W); SET = os.path.join(E, 'set-e')
ix = json.load(open(os.path.join(SET, 'index.json'))); D = ix['docs']
k = json.load(open(os.path.join(E, 'known-all.json')))['sets']
o = {n: v for n, v in k.items() if n != 'set-e'}
OC = {n: (set(v['cik']), set(v['accession']), set(v['sha256'])) for n, v in o.items()}
bad = []
for d in D:
    for n, (c, a, s) in OC.items():
        if d['cik'] in c or d['accession'] in a or d['source_sha256'] in s or d['doc_sha256'] in s: bad.append((d['id'], n))
dup = {f: [x for x, m in collections.Counter(d[f] for d in D).items() if m > 1] for f in ('cik', 'accession', 'source_sha256', 'doc_sha256')}
print('novelty: overlaps with other sets', len(bad), bad[:5], '| repeats inside set-e', {f: len(v) for f, v in dup.items()})
# text pages with pypdfium2 on a seeded 50
import pypdfium2 as pdfium
rs = random.Random(6050).sample(D, min(50, len(D))); low = []
for d in rs:
    pdf = pdfium.PdfDocument(os.path.join(SET, d['id'], 'doc.pdf')); n = len(pdf); tp = 0
    for i in range(n):
        tp += len(''.join(pdf[i].get_textpage().get_text_range().split())) >= 20
    pdf.close()
    if tp < 0.95 * n: low.append((d['id'], tp, n))
print('pypdfium2 re-check: sampled', len(rs), 'under 95% text pages', len(low), low[:5])
# manifest-e: all ids train, folds 1-5 by document (seeded, spread over band and kind)
ids = [d['id'] for d in D]
rnd = random.Random(20261208); strata = collections.defaultdict(list)
for d in D: strata[(d['band'], d['offering_kind'])].append(d['id'])
folds = {str(i): [] for i in range(1, 6)}; j = 0
for key in sorted(strata):
    xs = strata[key][:]; rnd.shuffle(xs)
    for x in xs: folds[str(j % 5 + 1)].append(x); j += 1
for f in folds.values(): f.sort()
man = {'note': 'set-e: training only (plan 01.4-60). No held-out A or B document; every id is a set-e document new by accession, CIK and sha256.',
       'built_by': 'sete-work/scripts/finish_e.py', 'seed': 20261208, 'strata_rule': 'documents spread over folds round-robin inside (5-year band, offering kind) strata',
       'train_e': sorted(ids), 'folds_e': folds}
os.makedirs(os.path.join(E, 'train'), exist_ok=True)
json.dump(man, open(os.path.join(E, 'train', 'manifest-e.json'), 'w'), indent=1)
# measured numbers
reqs = [json.loads(l) for l in open(sec.PROG) if '"ev": "req"' in l]
runs = [json.loads(l) for l in open(sec.PROG) if '"ev": "run"' in l]
seen = [json.loads(l) for l in open(os.path.join(W, 'seen.jsonl'))]
st = collections.Counter(r['status'].split(':')[0] for r in seen)
sizes = sorted(sum(os.path.getsize(os.path.join(SET, d['id'], f)) for f in os.listdir(os.path.join(SET, d['id']))) / 1e6 for d in D)
mb = int(subprocess.run(['du', '-sm', SET], capture_output=True, text=True).stdout.split()[0])
wmb = int(subprocess.run(['du', '-sm', W], capture_output=True, text=True).stdout.split()[0])
def tab(title, c):
    return f'### {title}\n\n| | Documents |\n|---|---|\n' + ''.join(f'| {kk} | {vv} |\n' for kk, vv in sorted(c.items())) + '\n'
bands = collections.Counter(d['band'] for d in D); kinds = collections.Counter(d['offering_kind'] for d in D)
target = 2000; per_band = target // 6
short = [f'- {b}: {bands.get(b, 0)} (even share {per_band})' for b in ('1998-2000', '2001-2005', '2006-2010', '2011-2015', '2016-2020', '2021-2026') if bands.get(b, 0) < per_band]
R = f"""# Set E: about 2,000 more typed and filed subscription agreements (phase 01.4, plan 01.4-60, D-21, D-28)

Training only. {len(D)} real subscription agreements from SEC EDGAR (target about 2,000, at least 1,800), {len(set(d['cik'] for d in D))} distinct
issuers (one document per issuer). None shares an EDGAR accession, an issuer (CIK) or a sha256 (source or doc.pdf) with
set-a, set-b, set-c, set-d, d1 or held-out A/B (checked against `../known-all.json`, built only from the sets' index
files and the collectors' own records). Near-identical texts inside set-e (word 6-shingle Jaccard over 0.5, MinHash
estimate) kept once. Typed and filed only (D-28): every doc.pdf has a text layer on at least 95 % of its pages; candidates
whose pages are pictures or scans were skipped ({st.get('pictures-or-scan', 0) + st.get('pictures-html', 0)} skipped).
All requests used the generic identity `SubDocResearch research-bot@example.org` through `../sete-work/scripts/sec.py`
(set-d's fixed client: in-process gap of 0.34 s plus the cross-process lock `setd-work/rate.lock` shared by every collector).

Each folder `e0001` ... holds `doc.pdf` (what the reader gets), `meta.json` and, for HTML and text exhibits,
`source.<ext>.gz` (the exhibit as filed). Filed PDFs keep their sha256 and URL in meta.json instead of a second copy.
`index.json` lists them (`docs`: id, pdf, how made, collected as, offering kind, form, year, band, pages, text pages,
cik, accession, sha256 of source and doc).

## How doc.pdf was made

- `filed-pdf`: the PDF as filed (born digital, text layer checked page by page).
- `browser-portrait`: the HTML or text exhibit printed by headless Chromium (Playwright), Letter portrait, 0.4 in margins,
  background graphics on, a seeded quarter with the browser's header and footer (date, title, URL, page numbers).
- `browser-landscape`: the owner's landscape method as text, for a seeded one in five HTML/text exhibits: Letter
  landscape, background graphics on, header and footer on, the EDGAR page as served.

{tab('How made', collections.Counter(d['how_made'] for d in D))}{tab('Offering kind', kinds)}{tab('Filing year (5-year bands; 1998-2000 is three years)', bands)}{tab('Form filed with', collections.Counter(d['form'] for d in D))}
## Shortfalls

{chr(10).join(short) if short else '- none against an even share per band'}
- No band or offering kind above a third of the target (cap {target // 3}): {'met' if max(list(bands.values()) + list(kinds.values()) + [0]) <= target // 3 else 'NOT met'}.
- Total: {len(D)} of about 2,000 ({'met' if len(D) >= 1800 else 'NOT met: under 1,800'}).

## Measured

- Requests: {len(reqs)} ({sum(1 for r in reqs if r.get('status') == 200)} answered 200, {sum(1 for r in reqs if r.get('status') == 404)} 404, {sum(1 for r in reqs if r.get('status') not in (200, 404))} other or errors).
- Collection minutes (sum of runs): {round(sum(r['minutes'] for r in runs), 1)} over {len(runs)} runs.
- Candidates opened and why refused: {dict(st.most_common())}.
- MB per document: mean {statistics.mean(sizes):.3f}, p95 {sizes[int(0.95 * (len(sizes) - 1))]:.3f}; set-e {mb} MB; sete-work {wmb} MB.
- Text-layer re-check with pypdfium2 on a seeded 50: {len(rs) - len(low)} of {len(rs)} at 95 % or more pages with text.
"""
open(os.path.join(SET, 'README.md'), 'w').write(R)
known_all.build()
print('manifest', len(ids), 'folds', {kk: len(v) for kk, v in folds.items()})
print(R[R.index('## Shortfalls'):])
