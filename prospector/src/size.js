// Company size estimates from free data, always with the reason (D-03). Ratios are rules of thumb, not facts.
const PAYROLL_SHARE = { 23: 0.25, 31: 0.17, 32: 0.17, 33: 0.17, 42: 0.08, 44: 0.12, 45: 0.12, 48: 0.30, 49: 0.30, 51: 0.22, 52: 0.25, 53: 0.18, 54: 0.40, 56: 0.45, 62: 0.40, 72: 0.32, 81: 0.35 };
const REV_PER_EMPLOYEE = { 23: 300e3, 31: 350e3, 32: 350e3, 33: 350e3, 42: 900e3, 44: 300e3, 45: 300e3, 48: 250e3, 49: 250e3, 54: 200e3, 62: 150e3, 72: 75e3 };
const n2 = (naics) => Number(String(naics || '').slice(0, 2)) || 0;
export const money = (n) => n >= 1e9 ? `$${(n / 1e9).toFixed(1)}B` : n >= 1e6 ? `$${(n / 1e6).toFixed(1)}M` : `$${Math.round(n / 1e3)}K`;

export function band(revenue) {
  if (!revenue) return 'unknown';
  if (revenue < 2.5e6) return 'below';
  if (revenue < 50e6) return 'lmm';
  if (revenue <= 500e6) return 'mm';
  return 'large';
}
export const BAND_LABEL = { below: 'under $2.5M', lmm: '$2.5M-$50M (priority)', mm: '$50M-$500M', large: 'over $500M', unknown: 'unknown' };

function combine(estimates, basis, reasonParts) {
  const vals = estimates.filter((v) => v > 0);
  if (!vals.length) return null;
  const est = Math.exp(vals.reduce((a, v) => a + Math.log(v), 0) / vals.length);
  const low = Math.min(...vals), high = Math.max(...vals);
  return { revenue: Math.round(est), revenue_low: Math.round(low), revenue_high: Math.round(high), band: band(est), basis, reason: `${reasonParts.join(' and ')} -> est. revenue ${money(low)}-${money(high)}` };
}

// PPP: loan is about 2.5 months of payroll (3.5 for second-draw restaurants and hotels).
export function fromPPP({ loan, jobs, naics, draw = 'PPP' }) {
  const s = n2(naics);
  const mult = draw === 'PPS' && s === 72 ? 3.5 : 2.5;
  const payroll = loan * 12 / mult;
  const ests = [payroll / (PAYROLL_SHARE[s] || 0.25)];
  if (jobs > 0) ests.push(jobs * (REV_PER_EMPLOYEE[s] || 200e3));
  const r = combine(ests, 'ppp', [`PPP loan ${money(loan)} (about ${money(payroll)}/yr payroll)`, ...(jobs > 0 ? [`${jobs} jobs`] : [])]);
  if (r && loan >= 9.9e6) r.reason += ' (loan at the PPP $10M cap: likely larger)';
  if (r) r.employees = jobs || null;
  return r;
}

export function fromEmployees(employees, naics, basis = 'employees', why = '') {
  if (!employees) return null;
  const r = combine([employees * (REV_PER_EMPLOYEE[n2(naics)] || 200e3)], basis, [why || `${employees} employees`]);
  if (r) r.employees = employees;
  return r;
}

// Website text -> size signals (founded, employees, locations, ownership).
const WORDNUM = { two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, fifteen: 15, twenty: 20, thirty: 30, forty: 40, fifty: 50 };
const num = (s) => WORDNUM[String(s).toLowerCase()] ?? Number(String(s).replace(/,/g, ''));
export function sizeSignals(text, year = new Date().getFullYear()) {
  const t = String(text || '').replace(/\s+/g, ' ');
  const out = {};
  const f = t.match(/\b(?:since|established(?: in)?|est\.?|founded(?: in)?|in business since)\s*(1[89]\d\d|20[0-2]\d)\b/i);
  if (f) out.founded = Number(f[1]);
  const yrs = t.match(/\b(?:over|more than|nearly|almost)?\s*(\d{2,3}|[a-z]+)\+?\s+years (?:in business|of service|serving)/i);
  if (!out.founded && yrs && num(yrs[1]) >= 5 && num(yrs[1]) < 150) out.founded = year - num(yrs[1]);
  const e = t.match(/\b(?:over|more than|nearly|approximately|about)?\s*([\d,]{2,6}|[a-z]+)\+?\s+(?:full[- ]time\s+)?(?:employees|team members|staff members|professionals|technicians|associates|workers)\b/i);
  if (e && num(e[1]) >= 5 && num(e[1]) < 100000) out.employees = num(e[1]);
  const l = t.match(/\b(\d{1,3}|[a-z]+)\s+(?:convenient\s+)?(?:locations|offices|branches|stores|facilities|warehouses|showrooms)\b/i);
  if (l && num(l[1]) >= 2 && num(l[1]) < 1000) out.locations = num(l[1]);
  if (/family[- ]owned|family[- ]run|family business/i.test(t)) out.familyOwned = true;
  const g = t.match(/\b(second|third|fourth|fifth|2nd|3rd|4th|5th)[- ]generation\b/i);
  if (g) out.generation = { second: 2, third: 3, fourth: 4, fifth: 5, '2nd': 2, '3rd': 3, '4th': 4, '5th': 5 }[g[1].toLowerCase()];
  if (/(?:&|\band)\s+sons\b/i.test(t)) out.andSons = true;
  if (/employee[- ]owned|\bESOP\b/.test(t)) out.employeeOwned = true;
  if (/portfolio company of|backed by [A-Z][\w ]+ (Capital|Partners)|subsidiary of|a division of/.test(t)) out.notIndependent = true;
  return out;
}
