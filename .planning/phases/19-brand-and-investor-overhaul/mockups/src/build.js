const fs = require('fs'), path = require('path');
const M = '/home/user/Hhhh/.planning/phases/19-brand-and-investor-overhaul/mockups';
const A = Object.assign({}, require('./a'), require('./a2')), B = Object.assign({}, require('./b'), require('./b2')), S = Object.assign({}, require('./studio'), require('./editor'));
const out = {
  'direction-a/home.html': A.home(), 'direction-a/investment.html': A.investment(), 'direction-a/sign-in.html': A.signin(), 'direction-a/brand-studio.html': S.studioA(),
  'direction-b/home.html': B.home(), 'direction-b/investment.html': B.investment(), 'direction-b/sign-in.html': B.signin(), 'direction-b/brand-studio.html': S.studioB()
};
for (const k of Object.keys(A)) if (/^x_/.test(k)) out['direction-a/' + k.slice(2) + '.html'] = A[k]();
for (const k of Object.keys(B)) if (/^x_/.test(k)) out['direction-b/' + k.slice(2) + '.html'] = B[k]();
for (const k of Object.keys(S)) if (/^x_/.test(k)) out[k.slice(2).replace('__', '/') + '.html'] = S[k]();
for (const [f, html] of Object.entries(out)) { fs.writeFileSync(path.join(M, f), html); }
console.log(Object.keys(out).join('\n'));
// new copy must carry no dashes of its own (copy: verbatim masks gate 19): allowed dashes are today's strings only
const allowed = ['Mon–Fri, 8:00 a.m.–5:00 p.m. CT', '2027–2029', '5–7 years', 'Jun 2027 – Jun 2029'];
for (const [f, html] of Object.entries(out)) { let t = html.replace(/<style>[\s\S]*?<\/style>/, ''); for (const a of allowed) t = t.split(a).join(''); const m = t.match(/.{0,30}[–—].{0,30}/g); if (m) console.log('DASH in', f, m); }
