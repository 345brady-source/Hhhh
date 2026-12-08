# Remove set-e documents without a subscription title at their start (collect.has_title on doc.pdf text, first 3
# pages), renumber the rest e0001.. in order, rewrite index.json and minhash.jsonl, record removals in seen.jsonl
# (status screen-title) so the same exhibit is not taken again; the issuer may be taken again from another exhibit.
import os, sys, json, shutil, subprocess
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import collect as C
ix = C.load_index(); mh = {r['id']: r['mh'] for r in C.jl(C.MH)}
keep, drop = [], []
for d in ix['docs']:
    t = subprocess.run(['pdftotext', os.path.join(C.SET, d['id'], 'doc.pdf'), '-'], capture_output=True, text=True).stdout
    (keep if C.has_title(t) else drop).append(d)
print('keep', len(keep), 'drop', len(drop))
if '--dry' in sys.argv: sys.exit()
with open(C.SEEN, 'a') as f:
    for d in drop:
        m = json.load(open(os.path.join(C.SET, d['id'], 'meta.json')))
        fn = '' if m['url'].startswith('https://www.sec.gov/Archives/edgar/data/') is False else m['url'].rsplit('/', 1)[-1]
        f.write(json.dumps({'cik': d['cik'], 'adsh': d['accession'], 'fn': fn, 'status': 'screen-title', 'src': 'purge'}) + '\n')
        shutil.rmtree(os.path.join(C.SET, d['id']))
tmp = os.path.join(C.SET, '_renum'); os.makedirs(tmp)
for d in keep: os.rename(os.path.join(C.SET, d['id']), os.path.join(tmp, d['id']))
newdocs, newmh = [], []
for i, d in enumerate(keep, 1):
    nid = 'e%04d' % i; dest = os.path.join(C.SET, nid)
    os.rename(os.path.join(tmp, d['id']), dest)
    mp = os.path.join(dest, 'meta.json'); m = json.load(open(mp)); m['id'] = nid; json.dump(m, open(mp, 'w'), indent=2)
    newmh.append({'id': nid, 'mh': mh[d['id']]}); d = dict(d, id=nid, pdf=os.path.join(dest, 'doc.pdf')); newdocs.append(d)
os.rmdir(tmp)
ix['docs'] = newdocs; C.save_index(ix)
with open(C.MH, 'w') as f:
    for r in newmh: f.write(json.dumps(r) + '\n')
print('renumbered', len(newdocs))
