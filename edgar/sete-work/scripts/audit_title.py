# audit: does each set-e doc.pdf carry a subscription title near its start (first 1,500 characters of text)?
import json, os, re, subprocess, sys, collections
SET = sys.argv[1]; out = {}
for d in json.load(open(os.path.join(SET, 'index.json')))['docs']:
    t = subprocess.run(['pdftotext', '-l', '3', os.path.join(SET, d['id'], 'doc.pdf'), '-'], capture_output=True, text=True).stdout
    t = re.sub(r'\s+', ' ', t)[:1500].lower()
    out[d['id']] = bool(re.search(r'subscription\s+(agreement|booklet|application|documents?|form|instructions|package|materials|procedures)|subscriber information|application form|purchase application|order form', t))
json.dump(out, open(sys.argv[2], 'w'))
c = collections.Counter(out.values()); print('title near start', c)
