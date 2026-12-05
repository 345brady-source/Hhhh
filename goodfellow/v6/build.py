import re, os, shutil, sys
src, out = sys.argv[1], sys.argv[2]
if os.path.exists(out): shutil.rmtree(out)
shutil.copytree(src, out)
FONT = '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Host+Grotesk:wght@400;500;700&amp;family=IBM+Plex+Sans:wght@400;500&amp;display=swap">'
LOGOS=['gfam-logo','mav-equity-logo','mav-equity-logo-t','sponsor-bluerock-value-exchange-logo','sponsor-cantor-fitzgerald-logo','sponsor-capital-square-logo','sponsor-exchangeright-logo','sponsor-griffin-capital-logo','sponsor-passco-companies-logo']
n=0
for root,_,files in os.walk(out):
  for f in files:
    if not f.endswith('.html'): continue
    p=os.path.join(root,f); h=open(p,encoding='utf-8').read()
    if '<style>' not in h: continue
    h=re.sub(r'<style>.*?</style>', '<link rel="stylesheet" href="/css/site.css">', h, count=1, flags=re.S)
    h,k=re.subn(r'<link rel="stylesheet" href="https://fonts\.googleapis\.com/css2\?[^"]*">', FONT, h)
    assert k==1, p
    h=h.replace('src="/images/eland-logo-ondark.png"','src="/images/eland-logo.png"')
    # owner: no status tags on offerings
    h=re.sub(r'(<div class="off-card-top">(?:(?!</div>).)*?)<ul class="job-meta">.*?</ul>', r'\1', h, flags=re.S)
    h=re.sub(r'<div class="fh-chips">.*?</div>', '', h, flags=re.S)
    open(p,'w',encoding='utf-8').write(h); n+=1
os.makedirs(os.path.join(out,'css'),exist_ok=True)
shutil.copy('v6/site.css', os.path.join(out,'css','site.css'))
shutil.copy('v6/images/eland-logo.png', os.path.join(out,'images'))
print('pages', n)
