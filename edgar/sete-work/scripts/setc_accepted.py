# set-c issuer superset from its log: only candidates that passed set-c's screen (dl ok/scan, review ok, appx found,
# scan_review ok). Accession -> CIK from set-c's own request URLs. Coverage checked on non-held-out set-c meta.json.
import json, os, re, sys
E = sys.argv[1]
HB = set(json.load(open(os.path.join(E, 'held-out-b.json')))['held_out_b'])
acc_cik = {}; acc_ok = set(); cik_ok = set()
for l in open(os.path.join(E, 'setc-work/progress.jsonl')):
    r = json.loads(l)
    if r['ev'] == 'req':
        m = re.search(r'/Archives/edgar/data/(\d+)/(\d{18})', r['url'])
        if m: acc_cik.setdefault(m.group(2), set()).add(m.group(1).lstrip('0'))
    elif r['ev'] == 'dl' and r.get('screen') in ('ok', 'scan'): acc_ok.add(r['key'].split(':')[0])
    elif r['ev'] == 'review' and r.get('ok'): acc_ok.add(r['key'].split(':')[0])
    elif r['ev'] == 'appx' and r.get('found'): cik_ok.add(str(r['cik']).lstrip('0'))
for k, v in json.load(open(os.path.join(E, 'setc-work/scan_review.json'))).items():
    if v.get('ok'): acc_ok.add(k.split(':')[0])
unmapped = 0
for a in acc_ok:
    c = acc_cik.get(a.replace('-', ''))
    if c: cik_ok |= c
    else: unmapped += 1
# coverage on set-c training docs (held-out folders never opened)
cov = miss = 0; missing = []
for d in sorted(os.listdir(os.path.join(E, 'set-c'))):
    if not re.fullmatch(r'c\d+', d) or d in HB: continue
    m = json.load(open(os.path.join(E, 'set-c', d, 'meta.json')))
    c = str(m.get('cik', '')).lstrip('0'); a = m.get('accession') or ''
    if c in cik_ok or a in acc_ok: cov += 1
    else: miss += 1; missing.append(d)
print('accepted accessions', len(acc_ok), 'unmapped', unmapped, 'cik superset', len(cik_ok), 'covered', cov, 'missed', miss, missing[:10])
json.dump({'cik': sorted(cik_ok), 'accession': sorted(acc_ok)}, open(os.path.join(E, 'sete-work/setc-accepted.json'), 'w'))
