# set-e collector and builder (plan 01.4-60, D-21, D-28, D-10). Training only.
#   python3 -I collect.py pool                 cached set-b search hits -> sete-work/cands.jsonl (no requests)
#   python3 -I collect.py search [y0 y1]       EDGAR full-text search by year and form group -> cands.jsonl
#   python3 -I collect.py old                  1998-2000 quarterly form indexes -> cands.jsonl (filings to open)
#   python3 -I collect.py run [--max N] [--minutes M] [--target T]
# Every request goes through sec.py (generic identity, 0.34 s gap, the shared rate.lock of set-d). A candidate is
# refused when its accession, CIK or sha256 is in known-all.json (any set) or already in set-e. Kept per document:
# doc.pdf, meta.json, source.<ext>.gz (HTML/text only; filed PDFs keep sha256 and URL). Nothing else is stored.
import sys, os, re, json, gzip, hashlib, random, shutil, subprocess, time, html as H, collections, datetime
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sec
W = sec.W; E = os.path.dirname(W); SCR = os.path.dirname(E)
SET = os.path.join(E, 'set-e'); TMP = os.path.join(W, 'tmp')
CANDS = os.path.join(W, 'cands.jsonl'); SEEN = os.path.join(W, 'seen.jsonl'); MH = os.path.join(W, 'minhash.jsonl')
PROG = sec.PROG
for d in (SET, TMP): os.makedirs(d, exist_ok=True)
TARGET = 2000; CAP = TARGET // 3
FUND_SIC = {'6798', '6726', '6722', '6799', '6221'}
FUNDY = re.compile(r'\bFUNDS?\b|REIT|REAL ESTATE INVESTMENT|\bTRUST\b|\bINCOME\b|\bL\.?P\.?\b|PARTNERS|\bBDC\b|INTERVAL|FUTURES|PORTFOLIO|PROGRAM|LEASING|LENDING|CREDIT|PRIVATE|PROPERT|REALTY|EQUIPMENT|MORTGAGE', re.I)
FUND_FORMS = ('N-2', 'S-11', 'POS 8C', '424B', 'N-1A', 'N-CSR')
GROUPS = {'regd': '8-K,10-K,10-Q,10-KSB,10-QSB,10-12G',      # EDGAR full-text search returns almost nothing when an
          'small': 'S-1,SB-2',                              # amended form type ("/A") is in the list (measured 2015:
          'rega': '1-A,1-A POS,253G2',                      # 239 hits without, 10 with), so amendments are left out
          'fund': 'S-11,N-2,POS AM,424B3,POS 8C'}
QUERIES = ['"subscription agreement" "signature of subscriber"', '"subscription agreement" "print name"',
           '"subscription agreement" "social security"']

def log(rec): sec.log(rec)
def band(y):
    y = int(y)
    return '1998-2000' if y <= 2000 else '2001-2005' if y <= 2005 else '2006-2010' if y <= 2010 else '2011-2015' if y <= 2015 else '2016-2020' if y <= 2020 else '2021-2026'
def fundish(c):
    return (c.get('form') or '').startswith(FUND_FORMS) or bool(set(c.get('sics') or []) & FUND_SIC) or bool(FUNDY.search(c.get('name') or ''))
def kind_of(c, bd=False):
    f = c.get('form') or ''
    if bd and fundish(c): return 'non-traded REIT / BDC / interval or registered fund (broker-dealer form)'
    if f.startswith('1-A') or f.startswith(('253G', '1-K')): return 'Regulation A'
    if f.startswith(('C', 'C/A')) and not f.startswith('CORRESP'): return 'Regulation Crowdfunding'
    if fundish(c): return 'fund or LP/LLC program'
    if f.startswith(('S-1', 'SB-2')): return 'small-company registered offering (S-1/SB-2)'
    return 'Regulation D / private placement exhibit'
def jl(p):
    if not os.path.exists(p): return []
    out = []
    for l in open(p):
        try: out.append(json.loads(l))
        except Exception: pass
    return out
def cik_s(c): return str(int(c))

# ---------------------------------------------------------------- candidate pools
def add_cands(recs):
    have = {(r['adsh'], r['fn']) for r in jl(CANDS)}
    n = 0
    with open(CANDS, 'a') as fo:
        for r in recs:
            if (r['adsh'], r['fn']) in have: continue
            have.add((r['adsh'], r['fn'])); fo.write(json.dumps(r) + '\n'); n += 1
    return n

def from_hit(h, src):
    adsh, fn = h['id'].split(':', 1)
    return {'cik': cik_s(h['cik']), 'adsh': adsh, 'fn': fn, 'name': re.sub(r'\s*\(CIK.*$', '', (h.get('names') or [''])[0]).strip(),
            'form': h.get('form') or '', 'date': h.get('date') or '', 'type': h.get('type') or '', 'desc': h.get('desc') or '',
            'sics': h.get('sics') or [], 'src': src}

def do_pool():
    recs = []
    for f in ('hits.jsonl', 'hits_old.jsonl'):
        for h in jl(os.path.join(E, 'setb-work/search', f)):
            if not (h.get('type') or '').startswith('EX'): continue
            if not h.get('date'): continue
            recs.append(from_hit(h, 'setb-hits'))
    print('pool added', add_cands(recs))

def do_search(y0=2001, y1=2026):
    for y in range(y0, y1 + 1):
        for g, forms in GROUPS.items():
            recs = []
            for q in QUERIES:
                for frm in (0, 100):
                    r = sec.search(q, forms, f'{y}-01-01', f'{y}-12-31', frm)
                    if not r: break
                    hits = (r.get('hits') or {}).get('hits') or []
                    for x in hits:
                        s = x.get('_source') or {}
                        ft = s.get('file_type') or ''
                        if not ft.startswith('EX'): continue
                        recs.append(from_hit({'id': x['_id'], 'cik': (s.get('ciks') or ['0'])[0], 'names': s.get('display_names') or [],
                                              'form': s.get('form') or (s.get('root_forms') or [''])[0], 'date': s.get('file_date'),
                                              'type': ft, 'desc': s.get('file_description') or '', 'sics': s.get('sics') or []}, f'efts:{g}'))
                    tot = ((r.get('hits') or {}).get('total') or {}).get('value', 0)
                    if len(hits) < 100 or tot <= frm + 100: break
            n = add_cands(recs)
            log({'ev': 'search', 'year': y, 'group': g, 'added': n})
            print('search', y, g, 'added', n, flush=True)

QUERIES2 = ['"subscription agreement" "accredited investor"', '"subscription agreement" "number of shares"', '"subscription booklet"',
            '"subscription application"', '"subscription agreement" "investor questionnaire"', '"subscription agreement" "tax identification"',
            '"subscription agreement" "joint tenants"', '"subscription agreement" "date"']
def do_search2(y0=2001, y1=2026, pages=5):
    # wider pass: more queries, up to 5 pages each; finished (year, group, query) recorded in search2.jsonl (resumable)
    donef = os.path.join(W, 'search2.jsonl'); done = {(r['y'], r['g'], r['q']) for r in jl(donef)}
    for y in range(y0, y1 + 1):
        for g, forms in GROUPS.items():
            for q in QUERIES + QUERIES2:
                if (y, g, q) in done: continue
                recs = []
                for frm in range(0, pages * 100, 100):
                    if q in QUERIES and frm < 200: continue      # first two pages already read by the first pass
                    r = sec.search(q, forms, f'{y}-01-01', f'{y}-12-31', frm)
                    if not r: break
                    hits = (r.get('hits') or {}).get('hits') or []
                    for x in hits:
                        s_ = x.get('_source') or {}
                        ft = s_.get('file_type') or ''
                        if not ft.startswith('EX'): continue
                        recs.append(from_hit({'id': x['_id'], 'cik': (s_.get('ciks') or ['0'])[0], 'names': s_.get('display_names') or [],
                                              'form': s_.get('form') or (s_.get('root_forms') or [''])[0], 'date': s_.get('file_date'),
                                              'type': ft, 'desc': s_.get('file_description') or '', 'sics': s_.get('sics') or []}, f'efts:{g}'))
                    tot = ((r.get('hits') or {}).get('total') or {}).get('value', 0)
                    if len(hits) < 100 or tot <= frm + 100: break
                n = add_cands(recs)
                with open(donef, 'a') as f: f.write(json.dumps({'y': y, 'g': g, 'q': q, 'added': n}) + '\n')
            print('search2', y, g, flush=True)

FUNDQ = ['"subscription agreement" custodian', '"subscription agreement" "broker-dealer"', '"subscription agreement" IRA',
         '"subscription agreement" "limited partnership"', '"subscription agreement" "limited liability company"', '"subscription agreement" "accredited investor"']
def do_search3(pages=3):
    # fund and broker-dealer forms one at a time (an amended form type works when it is the only one in the filter;
    # measured 2012: S-11/A 110, N-2/A 204 hits); resumable through search3.jsonl
    donef = os.path.join(W, 'search3.jsonl'); done = {(r['y'], r['g'], r['q']) for r in jl(donef)}
    for y in range(2001, 2027):
        for form in ('S-11/A', 'N-2/A', 'POS AM', 'S-11', 'N-2', '424B3', 'S-1/A'):
            for q in FUNDQ:
                if (y, form, q) in done: continue
                recs = []
                for frm in range(0, pages * 100, 100):
                    r = sec.search(q, form, f'{y}-01-01', f'{y}-12-31', frm)
                    if not r: break
                    hits = (r.get('hits') or {}).get('hits') or []
                    for x in hits:
                        s_ = x.get('_source') or {}
                        ft = s_.get('file_type') or ''
                        if not ft.startswith('EX'): continue
                        recs.append(from_hit({'id': x['_id'], 'cik': (s_.get('ciks') or ['0'])[0], 'names': s_.get('display_names') or [],
                                              'form': s_.get('form') or form, 'date': s_.get('file_date'),
                                              'type': ft, 'desc': s_.get('file_description') or '', 'sics': s_.get('sics') or []}, 'efts:fund3'))
                    tot = ((r.get('hits') or {}).get('total') or {}).get('value', 0)
                    if len(hits) < 100 or tot <= frm + 100: break
                n = add_cands(recs)
                with open(donef, 'a') as f: f.write(json.dumps({'y': y, 'g': form, 'q': q, 'added': n}) + '\n')
        print('search3', y, flush=True)

PRECQ = ['"this subscription agreement"', '"hereby subscribes"', '"hereby irrevocably subscribes"']
PRECF = ('8-K', '10-K', '10-Q', '10-KSB', '10-QSB', '10-12G', 'S-1', 'S-1/A', 'SB-2', 'SB-2/A', 'S-11', 'S-11/A', 'N-2', 'N-2/A', 'POS AM', '1-A', '1-A/A', '1-A POS')
def do_search4(pages=5):
    # precise phrases that sit inside a subscription agreement itself, one form type at a time; resumable (search4.jsonl)
    donef = os.path.join(W, 'search4.jsonl'); done = {(r['y'], r['g'], r['q']) for r in jl(donef)}
    for y in range(2001, 2027):
        for form in PRECF:
            if form.startswith('1-A') and y < 2012: continue
            for q in PRECQ:
                if (y, form, q) in done: continue
                recs = []
                for frm in range(0, pages * 100, 100):
                    r = sec.search(q, form, f'{y}-01-01', f'{y}-12-31', frm)
                    if not r: break
                    hits = (r.get('hits') or {}).get('hits') or []
                    for x in hits:
                        s_ = x.get('_source') or {}
                        ft = s_.get('file_type') or ''
                        if not ft.startswith('EX'): continue
                        recs.append(from_hit({'id': x['_id'], 'cik': (s_.get('ciks') or ['0'])[0], 'names': s_.get('display_names') or [],
                                              'form': s_.get('form') or form, 'date': s_.get('file_date'),
                                              'type': ft, 'desc': s_.get('file_description') or '', 'sics': s_.get('sics') or []}, 'efts:prec'))
                    tot = ((r.get('hits') or {}).get('total') or {}).get('value', 0)
                    if len(hits) < 100 or tot <= frm + 100: break
                n = add_cands(recs)
                with open(donef, 'a') as f: f.write(json.dumps({'y': y, 'g': form, 'q': q, 'added': n}) + '\n')
        print('search4', y, flush=True)

def do_old():
    # 1998-2000: quarterly form indexes; filings of small-company and fund forms whose full submission text is
    # opened later (one request each) and searched for an exhibit that is a subscription agreement.
    recs = []
    pat = re.compile(r'^(SB-2|SB-2/A|S-1|S-1/A|S-11|S-11/A|N-2|N-2/A|1-A|1-A/A|10-SB12G|S-4)\s{2,}(.+?)\s{2,}(\d+)\s{2,}(\d{4}-\d{2}-\d{2})\s{2,}(\S+)')
    for y in (1998, 1999, 2000):
        for q in (1, 2, 3, 4):
            t = sec.get(f'https://www.sec.gov/Archives/edgar/full-index/{y}/QTR{q}/form.idx')
            if not t: continue
            for line in t.splitlines():
                m = pat.match(line)
                if not m: continue
                form, name, cik, date, path = m.groups()
                adsh = path.rsplit('/', 1)[-1].replace('.txt', '')
                recs.append({'cik': cik_s(cik), 'adsh': adsh, 'fn': '', 'path': path, 'name': name.strip(), 'form': form, 'date': date,
                             'type': '', 'desc': '', 'sics': [], 'src': 'oldidx'})
            del t
    random.Random(1998).shuffle(recs)
    one = {}
    for r in recs: one.setdefault(r['cik'], r)
    recs = list(one.values())[:3000]
    print('old filings added', add_cands(recs))

# ---------------------------------------------------------------- screening (as set-c's screen.py)
def html_text(raw):
    raw = re.sub(r'(?is)<(script|style)[^>]*>.*?</\1>', ' ', raw)
    return H.unescape(re.sub(r'(?s)<[^>]+>', ' ', raw))
def feats(t, h=''):
    tl = t.lower()
    return {'underscores': len(re.findall(r'_{5,}', t)), 'boxes': len(re.findall(r'[☐☑☒□■❏]|\[\s?\]|\(\s\)|type\s*=\s*"?checkbox', t + h, re.I)),
            'tables': len(re.findall(r'(?i)<table', h)), 'imgs': len(re.findall(r'(?i)<img', h)),
            'custodian': 'custodian' in tl, 'ira': bool(re.search(r'\bira\b', tl)), 'brokerdealer': bool(re.search(r'broker[- ]dealer|registered representative|financial advisor', tl)),
            'joint': 'joint tenant' in tl, 'questionnaire': 'questionnaire' in tl, 'countersign': bool(re.search(r'accepted (and agreed|this|by)', tl)),
            'purchase_agmt_title': bool(re.search(r'(stock|share|securities|unit|note) purchase agreement', tl[:1500]))}
TITLE = re.compile(r'subscription\s+(agreement|booklet|application|documents?|form|instructions|package|materials|procedures)|subscriber information|application form|purchase application|order form', re.I)
def title_head(t, n=1500):
    # the document's own start: EDGAR SGML tags, the "EX-10.1 3 file.htm DESCRIPTION" line and the printed browser
    # header are not part of it
    L = [l for l in t.splitlines() if l.strip() and not re.match(r'\s*</?[A-Z]+>', l) and not re.match(r'\s*EX-?[\w.()-]*\s+\d+\s+\S+\.(htm|html|txt)', l, re.I)
         and not re.match(r'\s*\d{1,2}/\d{1,2}/\d{2},\s+\d', l)]
    return re.sub(r'\s+', ' ', ' '.join(L))[:n]
OTHER = re.compile(r"escrow agreement|this warrant|warrant to purchase|warrant certificate|warrant agreement|purchase warrant|this note|promissory note|convertible note|debenture|indenture|opinion|ladies and gentlemen|dear (sir|madam)|underwriting agreement|dealer (manager )?agreement|placement agen(t|cy) agreement|selling agreement|purchase agreement|custod(ian|y) agreement|services agreement|stockholders.? agreement|shareholders.? agreement|business combination|merger|certificate of|articles of|bylaws|operating agreement|partnership agreement|employment agreement|consulting agreement|loan agreement|security agreement|registration rights|lock-?up|voting agreement|license|software|saas|customer subscription|platform|prospectus summary|table of contents", re.I)
def has_title(t):
    # the subscription title must open the document: it comes before any other document-type title
    h = title_head(t)
    m = TITLE.search(h)
    if not m: return False
    o = OTHER.search(h[:m.start()])
    if o: return False
    tl = t.lower()   # a securities subscription: the Securities Act, accredited investors, or shares/units/interests offered
    return bool(re.search(r'securities act|accredited investor', tl) or len(re.findall(r'\b(shares|units|interests|stock)\b', tl)) >= 3)

def screen(t, h=''):
    tl = t.lower(); f = feats(t, h)
    head = re.sub(r'\s+', ' ', tl[:6000])
    sub_head = bool(re.search(r'subscription\s+(agreement|booklet|application|documents?|form|instructions|package)', head))
    sub_head = sub_head and has_title(t)   # D-28 audit: a subscription title must open the document (first 1,500 chars)
    border = (len(re.findall(r'(?i)border-(bottom|top)(-style)?\s*:[^;"]*(solid|[0-9.]+\s*(pt|px))', h)) + len(re.findall(r'(?i)<hr[^>]*width\s*=\s*"?\d{1,2}%', h))) if h else 0
    sigblock = bool(re.search(r"(signature of (subscriber|investor|purchaser)|subscriber'?s? signature|signature:|\(signature\)|authorized signature|print name|name of subscriber)", tl))
    tail = tl[-int(len(tl) * 0.5):]
    words = re.sub(r'[^a-z ]', '', re.sub(r'\s+', ' ', tl)).split()
    ok = sub_head and (sigblock or f['underscores'] >= 3 or border >= 2 or f['boxes'] > 0) and len(words) > 120
    executed = len(re.findall(r'/s/', tail)) >= 1 and f['underscores'] < 3
    if executed: ok = False
    if f['purchase_agmt_title'] and not re.search(r'subscription', head[:600]): ok = False
    why = 'ok' if ok else ('executed' if executed else 'no-sub-head' if not sub_head else 'short' if len(words) <= 120 else 'no-blanks' if not (sigblock or f['underscores'] >= 3 or border >= 2 or f['boxes'] > 0) else 'purchase-agreement')
    return ok, why, f, words

# near-duplicate texts inside set-e: word 6-shingles, MinHash (128) estimate of Jaccard
NP = 128; PR = (1 << 61) - 1
_rng = random.Random(60); A_ = [_rng.randrange(1, PR) for _ in range(NP)]; B_ = [_rng.randrange(0, PR) for _ in range(NP)]
def minhash(words):
    sh = {int(hashlib.blake2b(' '.join(words[k:k + 6]).encode(), digest_size=8).hexdigest(), 16) for k in range(0, max(1, len(words) - 5))}
    if not sh: return [0] * NP
    return [min((a * s + b) % PR for s in sh) for a, b in zip(A_, B_)]
def jacc(m1, m2): return sum(1 for x, y in zip(m1, m2) if x == y) / NP

# ---------------------------------------------------------------- pdf checks
def pdf_pages_text(p):
    info = subprocess.run(['pdfinfo', p], capture_output=True, text=True, timeout=120).stdout
    m = re.search(r'Pages:\s+(\d+)', info); n = int(m.group(1)) if m else 0
    t = subprocess.run(['pdftotext', '-layout', p, '-'], capture_output=True, text=True, timeout=300).stdout
    pages = t.split('\f')[:n] if n else []
    tp = sum(1 for x in pages if len(re.sub(r'\s', '', x)) >= 20)
    return n, tp, t

# ---------------------------------------------------------------- printer
class Printer:
    def __init__(self):
        npath = subprocess.run(['npm', 'root', '-g'], capture_output=True, text=True).stdout.strip()
        heavy = os.path.join(SCR, 'exec-011/heavy.sh')
        cmd = (['bash', heavy] if os.path.exists(heavy) else []) + ['node', os.path.join(W, 'scripts', 'printd.js')]
        self.p = subprocess.Popen(cmd, stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True, bufsize=1, env=dict(os.environ, NODE_PATH=npath))
    def run(self, job):
        self.p.stdin.write(json.dumps(job) + '\n'); self.p.stdin.flush()
        return self.p.stdout.readline().strip()
    def close(self):
        try: self.p.stdin.close(); self.p.wait(timeout=60)
        except Exception: self.p.kill()

# ---------------------------------------------------------------- prospectus appendices (as set-c's appx.py)
AHEAD = re.compile(r"^(appendix|exhibit|annex|schedule)\s+([a-z]|[ivx]+|\d+)\b[\w\s\-\.:]{0,40}$", re.I)
ASUB = re.compile(r"subscription agreement|subscription application|subscription form|application form|signature page|order form|subscription document|purchase application", re.I)
ASTOP = re.compile(r"^(part ii\b|information not required in prospectus|exhibit index|index to exhibits)", re.I)
def do_appx_pool():
    known_cik, _, _ = load_known(); by = collections.defaultdict(list)
    for f in ('hits.jsonl', 'hits_old.jsonl'):
        for h in jl(os.path.join(E, 'setb-work/search', f)):
            ft = h.get('type') or ''
            if ft.startswith('EX') or ft != h.get('form') or not h.get('date'): continue
            if not re.match(r'(424B|POS AM|S-11|N-2|POS 8C)', h['form']): continue
            r = from_hit(h, 'appx')
            if r['cik'] in known_cik or not r['fn'].lower().endswith(('.htm', '.html', '.txt')): continue
            by[r['cik']].append(r)
    recs = []
    pref = {'424B3': 0, 'POS AM': 1, 'S-11/A': 2, 'S-11': 2, 'N-2/A': 3, 'N-2': 3}
    for cik, rs in by.items():
        rs.sort(key=lambda r: (pref.get(r['form'], 5), r['date'])); recs.extend(rs[:2])
    print('appendix candidates added', add_cands(recs))
def appx_cut(raw, fn):
    from htmlcut import leaf_blocks, cut_blocks
    import lxml.html
    nrm = lambda x: re.sub(r"\s+", " ", x).strip()
    txt = fn.lower().endswith('.txt')
    h = raw.decode('utf-8', 'replace') if b'charset=utf-8' in raw[:3000].lower() else raw.decode('latin-1')
    if txt: units = [nrm(l) for l in h.splitlines()]
    else:
        try: doc = lxml.html.document_fromstring(re.sub(r'^\s*<\?xml[^>]*\?>', '', h))
        except Exception: return None
        units = [nrm(e.text_content()) for e in leaf_blocks(doc)]
    n = len(units)
    stop = next((i for i in range(int(n * 0.5), n) if ASTOP.match(units[i])), n)
    res = []
    for i in range(int(n * 0.4), stop):
        u = units[i]
        if u and len(u) < 70 and AHEAD.match(u) and not u.endswith('.') and ASUB.search(u + ' ' + ' '.join(units[i:i + 12])[:400]):
            e = next((j for j in range(i + 3, stop) if units[j] and len(units[j]) < 70 and AHEAD.match(units[j]) and not units[j].endswith('.') and not ASUB.search(' '.join(units[j:j + 6])[:300])), stop)
            seg = ' '.join(units[i:e]); shead = ' | '.join(u for u in units[i:i + 4] if u)[:140]
            res.append({'s': i, 'e': e, 'chars': len(seg), 'sig': len(re.findall(r'signature', seg, re.I)), 'subhead': bool(ASUB.search(shead)), 'shead': shead[:60], 'ehead': (units[e] if e < n else 'END')[:40]})
    if not res: return None
    b = sorted(res, key=lambda r: (not r['subhead'], not (2000 < r['chars'] < 70000), -r['sig']))[0]
    if not (2500 < b['chars'] < 90000) or b['sig'] < 1: return None
    if txt: return '\n'.join(h.splitlines()[b['s']:b['e']]), 'txt', b
    return cut_blocks(h, b['s'], b['e']), 'htm', b

# ---------------------------------------------------------------- state
def load_known():
    k = json.load(open(os.path.join(E, 'known-all.json')))['sets']
    o = {n: v for n, v in k.items() if n != 'set-e'}
    return (set().union(*[set(v['cik']) for v in o.values()]), set().union(*[set(v['accession']) for v in o.values()]),
            set().union(*[set(v['sha256']) for v in o.values()]))
def load_index():
    p = os.path.join(SET, 'index.json')
    return json.load(open(p)) if os.path.exists(p) else {'set': 'set-e', 'training_only': True, 'docs': []}
def save_index(ix):
    p = os.path.join(SET, 'index.json'); json.dump(ix, open(p + '.part', 'w'), indent=1); os.replace(p + '.part', p)

def disk_stop(ix):
    free = shutil.disk_usage(SCR).free
    if free >= 3e9: return False
    sizes = []
    for d in ix['docs']:
        dd = os.path.join(SET, d['id']); sizes.append(sum(os.path.getsize(os.path.join(dd, f)) for f in os.listdir(dd)) / 1e6)
    sizes.sort()
    other = {n: int(subprocess.run(['du', '-sm', os.path.join(E, n)], capture_output=True, text=True).stdout.split()[0]) for n in sorted(os.listdir(E)) if os.path.isdir(os.path.join(E, n))}
    with open(os.path.join(W, 'STOPPED-DISK.md'), 'w') as f:
        f.write('# set-e stopped at the disk floor\n\n')
        f.write(f'- documents done: {len(ix["docs"])}\n- MB per document: mean {sum(sizes)/max(1,len(sizes)):.2f}, p95 {sizes[int(0.95*(len(sizes)-1))] if sizes else 0:.2f}\n')
        f.write(f'- free GB: {free/1e9:.2f}\n\n## Space other folders hold (MB; nothing was deleted)\n\n')
        for n, v in other.items(): f.write(f'- {n}: {v}\n')
    return True

# ---------------------------------------------------------------- one candidate
def old_extract(c):
    # open the 1998-2000 full submission text, pick the first exhibit that is a subscription agreement
    t = sec.get('https://www.sec.gov/Archives/' + c['path'])
    if not t: return None, 'nofetch'
    for m in re.finditer(r'(?s)<DOCUMENT>(.*?)</DOCUMENT>', t):
        doc = m.group(1)
        ty = re.search(r'<TYPE>([^\n]+)', doc); ty = ty.group(1).strip() if ty else ''
        if not ty.startswith('EX'): continue
        fnm = re.search(r'<FILENAME>([^\n]+)', doc); fnm = fnm.group(1).strip() if fnm else ty
        body = re.search(r'(?s)<TEXT>(.*)</TEXT>', doc); body = body.group(1) if body else doc
        head = re.sub(r'<[^>]+>', ' ', body[:4000]).lower()
        if re.search(r'subscription\s+(agreement|application|form)', head):
            ext = 'htm' if re.search(r'(?i)<html|<p[ >]|<table', body[:3000]) else 'txt'
            c['type'] = ty; c['fn'] = fnm
            return (body.encode('latin-1', 'replace'), ext), 'ok'
    return None, 'no-sub-exhibit'

def process(c, st, printer):
    """returns (status, meta or None)"""
    known_cik, known_adsh, known_sha, e_cik, e_adsh, e_sha, e_mh = st
    if c['cik'] in known_cik or c['cik'] in e_cik: return 'known-cik', None
    if c['adsh'] in known_adsh or c['adsh'] in e_adsh: return 'known-accession', None
    if c.get('src') == 'oldidx':
        got, why = old_extract(c)
        if not got: return why, None
        raw, ext = got
        url = 'https://www.sec.gov/Archives/' + c['path']
    else:
        fn = c['fn']; ext = fn.rsplit('.', 1)[-1].lower() if '.' in fn else ''
        ext = 'htm' if ext == 'html' else ext
        if ext not in ('htm', 'txt', 'pdf'): return 'ext-' + ext, None
        url = sec.doc_url(c['cik'], c['adsh'], fn)
        raw = sec.get(url, binary=True)
        if raw is None: return 'nofetch', None
        if c.get('src') == 'appx':
            got = appx_cut(raw, fn); del raw
            if not got: return 'no-appendix', None
            cut, ext, c['_cut'] = got
            raw = cut.encode('utf-8') if ext == 'htm' else cut.encode('latin-1', 'replace')   # the prospectus is dropped; the cut is the source
    ssha = hashlib.sha256(raw).hexdigest()
    if ssha in known_sha or ssha in e_sha: return 'known-sha', None
    work = os.path.join(TMP, 'w'); shutil.rmtree(work, ignore_errors=True); os.makedirs(work)
    try:
        src = os.path.join(work, 'source.' + ext); open(src, 'wb').write(raw)
        if ext == 'pdf':
            if len(raw) > 40e6: return 'pdf-too-big', None
            n, tp, t = pdf_pages_text(src)
            if n == 0: return 'pdf-unreadable', None
            if tp < 0.95 * n: return 'pictures-or-scan', None
            ok, why, f, words = screen(t)
            if not ok: return 'screen-' + why, None
            how = 'filed-pdf'; land = False; ps = None; doc = src
        else:
            h = raw.decode('utf-8', 'replace') if b'charset=utf-8' in raw[:3000].lower() else raw.decode('latin-1')
            t = html_text(h) if ext == 'htm' else h
            ok, why, f, words = screen(t, h if ext == 'htm' else '')
            if not ok: return 'screen-' + why, None
            if ext == 'htm':
                imgs = list(dict.fromkeys(re.findall(r'<img[^>]+src\s*=\s*["\']?([^"\' >]+)', h, re.I)))
                if imgs and len(words) < 250 * len(imgs): return 'pictures-html', None   # pages that are pictures (D-28)
                base = url.rsplit('/', 1)[0] + '/'
                for s in imgs[:4]:
                    if s.startswith(('http', 'data:')) or '/' in s: continue
                    b = sec.get(base + s, binary=True)
                    if b: open(os.path.join(work, s), 'wb').write(b)
                if '<meta charset' not in h.lower() and ext == 'htm':
                    page = os.path.join(work, 'page.html'); open(page, 'w', encoding='utf-8').write(h.replace('<head>', '<head><meta charset="utf-8">', 1) if '<head>' in h else '<meta charset="utf-8">' + h)
                else: page = src
            else:
                page = src
            rnd = random.Random('e-' + c['cik'] + c['adsh'])
            land = rnd.random() < 0.2 and c.get('src') != 'appx'   # appendix cuts printed portrait, as set-c                     # the owner's landscape method for a seeded one in five
            hf = land or rnd.random() < 0.25
            ps = {'browser': 'Chromium (headless, Playwright)', 'paper': 'Letter', 'orientation': 'landscape' if land else 'portrait',
                  'background_graphics': True, 'headers_and_footers': hf, 'margins_in': 0.4, 'scale': 1.0}
            doc = os.path.join(work, 'doc.pdf')
            r = printer.run({'src': page, 'out': doc, 'landscape': land, 'background': True, 'headerFooter': hf, 'url': url, 'date': '12/8/26, 9:40 AM'})
            if not r.startswith('ok') or not os.path.exists(doc): return 'print-error', None
            how = 'browser-landscape' if land else 'browser-portrait'
        n, tp, _ = pdf_pages_text(doc)
        if n == 0 or tp < 0.95 * n: return 'pictures-or-scan', None
        if os.path.getsize(doc) > 90e6: return 'doc-over-90mb', None
        dsha = hashlib.sha256(open(doc, 'rb').read()).hexdigest()
        if dsha in known_sha or dsha in e_sha: return 'known-sha', None
        mh = minhash(words)
        for o, om in e_mh:
            if jacc(mh, om) > 0.5: return 'near-dup:' + o, None
        bd = bool(f.get('brokerdealer') or f.get('custodian'))
        okind = kind_of(c, bd)
        cak = 'pdf' if how == 'filed-pdf' else 'landscape' if land else ('bd' if okind.startswith('non-traded') or c.get('src') == 'appx' else 'general')
        ex_ = {'cut': {'from': 'prospectus appendix', 'start_heading': c['_cut']['shead'], 'end_heading': c['_cut']['ehead']}} if c.get('_cut') else {}
        return 'ok', {**ex_, 'url': url, 'cik': c['cik'], 'accession': c['adsh'], 'issuer': c.get('name', ''), 'form': c['form'], 'file_date': c['date'],
                      'year': int(c['date'][:4]), 'exhibit': c.get('type'), 'exhibit_description': c.get('desc'), 'offering_kind': okind,
                      'collected_as': cak, 'source_ext': ext, 'source_sha256': ssha, 'doc_sha256': dsha, 'how_made': how,
                      'owner_method': bool(land), 'print_settings': ps, 'pages': n, 'text_pages': tp,
                      'features': {k: f.get(k) for k in ('boxes', 'tables', 'questionnaire', 'joint', 'custodian', 'ira', 'brokerdealer', 'countersign', 'imgs', 'underscores')},
                      'broker_dealer': bool(f.get('brokerdealer')), 'source_bytes': len(raw), '_doc': doc, '_src': src, '_mh': mh}
    finally:
        pass

def commit(meta, ix):
    did = 'e%04d' % (len(ix['docs']) + 1)
    dest = os.path.join(SET, did); os.makedirs(dest, exist_ok=True)
    shutil.copy2(meta.pop('_doc'), os.path.join(dest, 'doc.pdf'))
    src = meta.pop('_src'); mh = meta.pop('_mh')
    ext = meta.pop('source_ext')
    if ext != 'pdf':
        with open(src, 'rb') as fi, gzip.open(os.path.join(dest, 'source.' + ext + '.gz'), 'wb') as fo: fo.write(fi.read())
        meta['source_file'] = 'source.' + ext + '.gz'
    else:
        meta['source_file'] = None; meta['source_note'] = 'filed PDF: doc.pdf is the file as filed (sha256 and URL kept)'
    meta['id'] = did
    meta['page_content'] = 'real text'
    json.dump(meta, open(os.path.join(dest, 'meta.json'), 'w'), indent=2)
    ix['docs'].append({'id': did, 'pdf': os.path.join(dest, 'doc.pdf'), 'how_made': meta['how_made'], 'collected_as': meta['collected_as'],
                       'offering_kind': meta['offering_kind'], 'form': meta['form'], 'year': meta['year'], 'band': band(meta['year']),
                       'pages': meta['pages'], 'text_pages': meta['text_pages'], 'page_content': 'real text', 'owner_method': meta['owner_method'],
                       'broker_dealer': meta['broker_dealer'], 'cik': meta['cik'], 'accession': meta['accession'],
                       'source_sha256': meta['source_sha256'], 'doc_sha256': meta['doc_sha256']})
    save_index(ix)
    with open(MH, 'a') as f: f.write(json.dumps({'id': did, 'mh': mh}) + '\n')
    return did, mh

def bucket(c):
    return band(c['date'][:4]), kind_of(c, bd=fundish(c) and (c.get('form') or '').startswith(FUND_FORMS + ('POS AM',)))

def do_run(mx=10 ** 9, minutes=105, target=TARGET):
    t0 = time.time(); n0 = len([1 for l in open(PROG)]) if os.path.exists(PROG) else 0
    known_cik, known_adsh, known_sha = load_known()
    ix = load_index()
    e_cik = {d['cik'] for d in ix['docs']}; e_adsh = {d['accession'] for d in ix['docs']}
    e_sha = {d['source_sha256'] for d in ix['docs']} | {d['doc_sha256'] for d in ix['docs']}
    e_mh = [(r['id'], r['mh']) for r in jl(MH)]
    seen = jl(SEEN); tried = {(r['adsh'], r.get('fn', '')) for r in seen}
    tried_cik_fail = collections.Counter(r['cik'] for r in seen if r['status'] != 'ok')
    cands = [c for c in jl(CANDS) if (c['adsh'], c.get('fn', '')) not in tried and c.get('date')]
    # one document per issuer: group candidates by CIK; subscription-looking descriptions first
    byc = collections.defaultdict(list)
    for c in cands: byc[c['cik']].append(c)
    rnd = random.Random(6001)
    pools = collections.defaultdict(list)
    for cik, cs in byc.items():
        if cik in known_cik or cik in e_cik: continue
        cs.sort(key=lambda c: (not re.search(r'subscri', (c.get('desc') or '') + c.get('fn', ''), re.I), c['date']))
        pools[bucket(cs[0])].append(cs[:4])
    for k in pools: rnd.shuffle(pools[k])
    cnt_b = collections.Counter(d['band'] for d in ix['docs']); cnt_k = collections.Counter(d['offering_kind'] for d in ix['docs'])
    cnt_bk = collections.Counter((d['band'], d['offering_kind']) for d in ix['docs'])
    printer = Printer(); done = 0; fseen = open(SEEN, 'a')
    print('candidate issuers', sum(len(v) for v in pools.values()), 'buckets', len(pools), flush=True)
    try:
        while len(ix['docs']) < target and done < mx and time.time() - t0 < minutes * 60:
            live = [k for k, v in pools.items() if v and cnt_b[k[0]] < CAP and cnt_k[k[1]] < CAP]
            if not live: print('sources exhausted for open buckets', flush=True); break
            k = min(live, key=lambda k: (cnt_bk[k], cnt_b[k[0]], cnt_k[k[1]], rnd.random()))
            group = pools[k].pop()
            for c in group:
                st = (known_cik, known_adsh, known_sha, e_cik, e_adsh, e_sha, e_mh)
                try: status, meta = process(c, st, printer)
                except Exception as ex: status, meta = 'error-' + type(ex).__name__, None
                fseen.write(json.dumps({'cik': c['cik'], 'adsh': c['adsh'], 'fn': c.get('fn', ''), 'status': status, 'src': c.get('src')}) + '\n'); fseen.flush()
                if status == 'ok':
                    did, mh = commit(meta, ix)
                    e_cik.add(meta['cik']); e_adsh.add(meta['accession']); e_sha |= {meta['source_sha256'], meta['doc_sha256']}; e_mh.append((did, mh))
                    b, kk = band(meta['year']), meta['offering_kind']; cnt_b[b] += 1; cnt_k[kk] += 1; cnt_bk[(b, kk)] += 1
                    log({'ev': 'doc', 'id': did, 'how': meta['how_made'], 'band': b, 'kind': kk[:12]})
                    print('DOC', did, b, kk[:30], meta['how_made'], meta['pages'], flush=True)
                    done += 1
                    shutil.rmtree(os.path.join(TMP, 'w'), ignore_errors=True)
                    if disk_stop(ix): print('DISK FLOOR: stopped', flush=True); return
                    break
                shutil.rmtree(os.path.join(TMP, 'w'), ignore_errors=True)
                if status.startswith(('known', 'near-dup')): break
    finally:
        printer.close(); fseen.close()
        n1 = len([1 for l in open(PROG)]) if os.path.exists(PROG) else 0
        rec = {'ev': 'run', 'docs_total': len(ix['docs']), 'docs_this_run': done, 'minutes': round((time.time() - t0) / 60, 1), 'log_lines': n1 - n0}
        log(rec); print('RUN', rec, flush=True)

if __name__ == '__main__':
    a = sys.argv[1:]
    if a[0] == 'pool': do_pool()
    elif a[0] == 'search': do_search(*(int(x) for x in a[1:3])) if len(a) > 2 else do_search()
    elif a[0] == 'old': do_old()
    elif a[0] == 'search2': do_search2()
    elif a[0] == 'search3': do_search3()
    elif a[0] == 'appxpool': do_appx_pool()
    elif a[0] == 'search4': do_search4()
    elif a[0] == 'run':
        o = {a[i]: a[i + 1] for i in range(1, len(a) - 1, 2)}
        do_run(int(o.get('--max', 10 ** 9)), float(o.get('--minutes', 105)), int(o.get('--target', TARGET)))
