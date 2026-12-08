# known-all.json: the novelty list for set-e and every later fresh draw (plan 01.4-60, D-21).
# {sets: {name: {cik: [], accession: [], sha256: []}}, sources: {...}}
# Built ONLY from the sets' index files and the collectors' own records; never from a held-out document's files.
#  set-a: set-a/index.json (url, cik, source_sha256) + seta-work/chosen.json (collector record)
#  set-b: set-b/index.json documents (cik, accession, url) + setb-work/specs.json (collector record)
#  set-c: the issuers/accessions of every candidate set-c's own screen accepted (setc-work/progress.jsonl and
#         scan_review.json, via setc_accepted.py) + meta.json of the non-held-out set-c documents + held-out-b.json
#         sha256. setc-work/chosen.json is not on this machine; the accepted superset covers all 245 readable docs.
#  set-d: set-d/index.json (cik, source_sha256, doc_sha256 of all 44 documents)
#  d1:    the owner's own document (held-out A); it is not an EDGAR filing, so it has no CIK or accession; its
#         files are never opened, so no sha256 is listed.
#  held-out-a: ids only (they are documents of set-a, set-b and d1, covered above).
#  set-e and any fresh* set: from their own index.json / meta.json when present.
import os, json, re, sys
E = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(E, 'known-all.json')
ARCH = re.compile(r'/Archives/edgar/data/(\d+)/(\d{18})(?:/|$)')
ADSH_IN = re.compile(r'(\d{10}-\d{2}-\d{6})')

def jl(p):
    try: return json.load(open(p))
    except Exception: return None

def adsh18(a):
    return f'{a[:10]}-{a[10:12]}-{a[12:]}'

def from_urls(urls, d):
    for u in urls:
        if not u: continue
        m = ARCH.search(u)
        if m:
            d['cik'].add(str(int(m.group(1)))); d['accession'].add(adsh18(m.group(2)))
        else:
            m2 = re.search(r'/Archives/edgar/data/(\d+)/', u)
            if m2: d['cik'].add(str(int(m2.group(1))))
        m3 = ADSH_IN.search(u)
        if m3: d['accession'].add(m3.group(1))

def new(): return {'cik': set(), 'accession': set(), 'sha256': set()}

def from_log(p, d):
    if not os.path.exists(p): return 0
    n = 0
    for l in open(p):
        if '/Archives/edgar/data/' not in l: continue
        try: r = json.loads(l)
        except Exception: continue
        from_urls([r.get('url')], d); n += 1
    return n

def build():
    S = {}
    # set-a
    a = new(); A = jl(os.path.join(E, 'set-a/index.json')) or []
    for r in A:
        a['cik'].add(str(int(r['cik']))); from_urls([r.get('url')], a)
        if r.get('source_sha256'): a['sha256'].add(r['source_sha256'])
    for r in jl(os.path.join(E, 'seta-work/chosen.json')) or []:
        for c in (r.get('ciks') or []) + [r.get('cik')]:
            if c: a['cik'].add(str(int(c)))
        from_urls([r.get('url')], a)
        if r.get('_id'): from_urls([r['_id']], a)
    S['set-a'] = a
    # set-b
    b = new(); B = (jl(os.path.join(E, 'set-b/index.json')) or {}).get('documents', [])
    for r in B:
        b['cik'].add(str(int(r['cik']))); b['accession'].add(r['accession']); from_urls([r.get('url')], b)
    for r in jl(os.path.join(E, 'setb-work/specs.json')) or []:
        b['cik'].add(str(int(r['cik']))); b['accession'].add(r['adsh'])
    S['set-b'] = b
    # set-c
    # set-c (revised in run 8): the issuers and accessions of every candidate set-c's own screen ACCEPTED (dl ok/scan,
    # review ok, appendix found, scan_review ok; accession -> CIK from set-c's request URLs; setc_accepted.py), plus
    # cik/accession/source and doc sha256 from the meta.json of every set-c document that is NOT held out (245 of 308,
    # all 245 inside the accepted superset), plus held-out-b.json sha256. Held-out folders are never opened.
    c = new(); nc = 0
    acc = jl(os.path.join(E, 'sete-work/setc-accepted.json')) or {}
    c['cik'] |= set(acc.get('cik', [])); c['accession'] |= set(acc.get('accession', []))
    HB = jl(os.path.join(E, 'held-out-b.json')) or {}
    hb = set(HB.get('held_out_b', []))
    for dd in sorted(os.listdir(os.path.join(E, 'set-c'))):
        if not re.fullmatch(r'c\d+', dd) or dd in hb: continue
        m = jl(os.path.join(E, 'set-c', dd, 'meta.json')) or {}
        if m.get('cik'): c['cik'].add(str(int(m['cik'])))
        from_urls([m.get('url')], c); nc += 1
        for k in ('source_sha256', 'doc_sha256'):
            if m.get(k): c['sha256'].add(m[k])
    if not acc: from_log(os.path.join(E, 'setc-work/progress.jsonl'), c)
    for v in (HB.get('sha256') or {}).values(): c['sha256'].add(v)
    S['set-c'] = c
    # set-d
    d = new(); D = (jl(os.path.join(E, 'set-d/index.json')) or {}).get('docs', [])
    for r in D:
        if r.get('cik'): d['cik'].add(str(int(r['cik'])))
        for k in ('source_sha256', 'doc_sha256'):
            if r.get(k): d['sha256'].add(r[k])
    nd = 0   # set-d/index.json lists cik and both sha256 for all 44 documents: the index alone is complete; the
             # request-log superset (7,275 CIKs looked at) excluded issuers set-d never took (measured: 1,322 of 1,329 Reg A issuers)
    S['set-d'] = d
    S['d1'] = new()
    S['held-out-a'] = new()   # ids only; their documents are in set-a, set-b, d1 above
    # set-e and fresh sets
    for name in sorted(os.listdir(E)):
        if not (name == 'set-e' or name.startswith('fresh')): continue
        x = new(); idx = jl(os.path.join(E, name, 'index.json')) or {}
        for r in idx.get('docs', []):
            if r.get('cik'): x['cik'].add(str(int(r['cik'])))
            if r.get('accession'): x['accession'].add(r['accession'])
            for k in ('source_sha256', 'doc_sha256'):
                if r.get(k): x['sha256'].add(r[k])
        S[name] = x
    out = {'built_from': 'index files and collectors\' own records only (see sete-work/scripts/known_all.py)',
           'held_out_a_ids': (jl(os.path.join(E, 'held-out.json')) or {}).get('held_out', []),
           'held_out_b_ids': HB.get('held_out_b', []),
           'sets': {k: {kk: sorted(vv) for kk, vv in v.items()} for k, v in S.items()}}
    json.dump(out, open(OUT + '.part', 'w')); os.replace(OUT + '.part', OUT)
    print('known-all', {k: {kk: len(vv) for kk, vv in v.items()} for k, v in S.items()}, 'log lines c', nc, 'd', nd)

if __name__ == '__main__':
    build()
