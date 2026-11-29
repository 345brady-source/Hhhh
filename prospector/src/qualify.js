// Is this lead a real opportunity? Scores 0-100 with a visible breakdown, plus hard disqualifiers.
// Base scores can be overridden in Settings (scoring_overrides: {"mca_stack": 80, ...}).
import { setting, json } from './db.js';

export const US = new Set('AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA PR RI SC SD TN TX UT VT VA WA WV WI WY'.split(' '));
const HIGH_EARNING = /orthop|neurosurg|plastic|cardio|dermatol|ophthalm|gastro|radiol|anesthes|urolog|oral (and|&) maxillofacial|orthodont|periodont|endodont|oncol|otolaryng|vascular|spine|pain/i;
const BUSINESS_WORDS = /\b(llc|inc|corp|co|company|ltd|lp|llp|pllc|pc|group|holdings|services|enterprises|associates|partners|restaurant|construction|auto|trucking|transport|logistics|medical|dental|salon|market|store|shop|farm|realty|properties|contracting|plumbing|electric|roofing|landscap|cleaning|motors|cafe|pizza|grill|bar|deli|supply|industries|manufacturing|solutions|systems|technologies|design|studio|clinic|center|pharmacy)\b/i;

// 'tx, ny,XX,,ct' -> ['TX','NY','CT'] (valid codes only, order kept, deduped)
export function parseStates(value) {
  const list = Array.isArray(value) ? value : String(value || '').split(/[\s,;]+/);
  return [...new Set(list.map((s) => String(s).trim().toUpperCase()).filter((s) => US.has(s)))];
}

const days = (d) => d ? (Date.now() - new Date(d)) / 86400000 : 999;

export const BASE = {
  small_business: 45, professional: 40, retiree_company_sold: 60, retiree_former_officer: 50, retiree_licensee: 45, retiree_senior_professional: 50, retiree_foundation_trustee: 50, mca_stack: 72, mca_position: 55, tax_lien: 50, sba_loan: 48, equipment_finance: 35, gov_contract: 42, practice_owner: 50,
  formd_raise: 30, mm_company: 50, special_situation: 55, going_concern: 58, strategic_alternatives: 60,
  formd_executive: 35, formd_fund_principal: 40, form144_sale: 52, registry_record: 40, list_record: 40,
};

export function scoreLead(c) {
  const f = c.facts || {}; const e = c.evidence || {};
  const overrides = json(setting('scoring_overrides', '{}'), {});
  const parts = [];
  const add = (pts, why) => { if (pts) parts.push([pts, why]); };
  add(overrides[c.signal_type] ?? BASE[c.signal_type] ?? 40, `base for ${c.signal_type}`);
  const state = String(c.company?.state || '').trim().toUpperCase();

  // Hard disqualifiers: not a real opportunity.
  if (state && !US.has(state)) return { score: 0, parts: [[0, `outside the U.S. (${state})`]], disqualify: `non-U.S. location (${state})` };
  if (!c.company?.name) return { score: 0, parts, disqualify: 'no company name' };

  // Website size signals (added after the crawl) apply to any company lead.
  const sig = f.siteSignals || {};
  const yearNow = new Date().getFullYear();
  if (c.signal_type === 'mm_company' || /^(formd_raise|going_concern|strategic_alternatives|special_situation)$/.test(c.signal_type)) {
    if (sig.founded && sig.founded <= yearNow - 25) add(10, `founded ${sig.founded}: owner succession likely`);
    if (sig.generation >= 2 || sig.andSons) add(-5, 'family succession already in place');
    if (sig.notIndependent) add(-15, 'part of a larger company or PE-owned');
    if (sig.employeeOwned) add(-10, 'employee-owned');
  }
  switch (c.signal_type) {
    case 'mm_company': {
      const size = f.size || {};
      if (size.band === 'below' || size.band === 'large') return { score: 0, parts: [...parts, [0, `size ${size.band}`]], disqualify: size.band === 'below' ? 'estimated revenue under $2.5M' : 'estimated revenue over $500M' };
      if (size.band === 'lmm') add(25, 'est. revenue $2.5M-$50M (top priority)');
      else if (size.band === 'mm') add(15, 'est. revenue $50M-$500M');
      if (/new business|2 years or less/i.test(f.businessAge || '')) add(-10, 'young business');
      if (sig.locations >= 3) add(5, `${sig.locations} locations`);
      break;
    }
    case 'professional': {
      const earn = { physician: 15, dentist: 15, attorney: 10, cpa: 8, engineer: 5, architect: 5 }[f.profession] || 0;
      if (earn) add(earn, `profession: ${f.profession}`);
      if (HIGH_EARNING.test(f.specialty || '')) add(10, `high-earning specialty (${f.specialty})`);
      const yrs = f.since ? new Date().getFullYear() - f.since : 0;
      if (yrs >= 20) add(10, `licensed/admitted ${yrs} years`); else if (yrs >= 10) add(5, `licensed/admitted ${yrs} years`);
      if (/owner|founder|founding|principal|managing|partner|president|ceo|proprietor|shareholder/i.test(f.siteTitle || '')) add(15, `${f.siteTitle} (firm website)`);
      if (f.soleProprietor) add(10, 'sole proprietor (owns the practice)');
      break;
    }
    case 'retiree_senior_professional': case 'retiree_licensee': {
      const earn = { physician: 15, dentist: 15, attorney: 10, cpa: 8, engineer: 5, architect: 5 }[f.profession] || 0;
      if (earn) add(earn, `profession: ${f.profession}`);
      const yrs = f.since ? new Date().getFullYear() - f.since : 0;
      if (yrs >= 35) add(10, `licensed/admitted ${yrs} years (retirement age)`);
      if (/emeritus|of counsel|senior counsel|retired|founding|founder|senior partner|name partner/i.test(f.siteTitle || '')) add(15, `${f.siteTitle} (firm website)`);
      break;
    }
    case 'retiree_former_officer':
      if (f.value >= 5e6) add(15, 'sale of $5M+'); if (f.value >= 20e6) add(10, 'sale of $20M+');
      break;
    case 'retiree_foundation_trustee':
      if (f.assets >= 5e6) add(10, 'foundation assets $5M+'); if (f.assets >= 25e6) add(10, 'foundation assets $25M+');
      break;
    case 'small_business':
      if (f.alsoLien) add(15, 'also has an MCA, tax or SBA lien on file');
      if (sig.founded && sig.founded <= new Date().getFullYear() - 2) add(10, `in business since ${sig.founded}`);
      if (sig.locations >= 2) add(5, `${sig.locations} locations`);
      if (sig.employees >= 10) add(5, `${sig.employees} employees`);
      if (f.hasHours) add(3, 'posted opening hours');
      if (sig.notIndependent) add(-20, 'part of a chain or larger company');
      break;
    case 'mca_stack':
      add(Math.min(15, (f.recentMca - 2) * 5), `${f.recentMca} recent MCA positions`);
      if (days(f.latest) <= 30) add(10, 'newest position under 30 days old');
      if (f.representativeOnly) add(-12, 'funders hidden behind registered agents');
      if (f.hasTax) add(5, 'also has a tax lien');
      break;
    case 'mca_position':
      if (days(f.latest) <= 30) add(10, 'filed in the last 30 days');
      if (f.representativeOnly) add(-10, 'funder hidden behind a registered agent');
      if (f.hasTax) add(5, 'also has a tax lien');
      break;
    case 'tax_lien':
      if (f.mcaCount) add(10, 'also carries MCA debt');
      if (days(f.latest) <= 45) add(8, 'recent lien');
      if (!BUSINESS_WORDS.test(c.company.name)) add(-10, 'debtor may be an individual');
      break;
    case 'sba_loan':
      if (days(f.latest) <= 90) add(12, 'SBA lien filed in the last 90 days');
      if (f.mcaCount) add(10, 'also carries MCA debt (refinance into term debt)');
      break;
    case 'gov_contract':
      if (f.amount >= 1e6) add(12, 'award of $1M+');
      if (f.amount >= 5e6) add(10, 'award of $5M+');
      break;
    case 'practice_owner':
      if (HIGH_EARNING.test(f.specialty || '')) add(15, `high-earning specialty (${f.specialty})`);
      if (f.since && days(f.since) > 3650) add(5, 'practice open 10+ years');
      break;
    case 'formd_raise':
      if (f.pooled) return { score: 0, parts, disqualify: 'pooled investment fund, not an operating company' };
      if (!f.indefinite && f.offering < Number(setting('ib_min_raise', '1000000'))) return { score: 0, parts, disqualify: `raise too small ($${Math.round(f.offering).toLocaleString()})` };
      if (/real estate|residential|commercial|reits/i.test(f.industry || '')) add(-15, 'real-estate vehicle');
      if (f.noAgent) add(20, 'no placement agent on the raise');
      if (f.offering >= 5e6) add(10, 'raise of $5M+');
      if (f.offering >= 20e6) add(10, 'raise of $20M+');
      if (f.indefinite) add(-10, 'open-ended amount');
      if (f.offering && f.sold < f.offering) add(5, 'still raising');
      if (/\$1 - \$5|\$5 - \$25|\$25 - \$100|over \$100/i.test(f.revenue || '')) add(8, `revenue ${f.revenue}`);
      if (/decline|not disclose/i.test(f.revenue || '')) add(0, 'revenue not disclosed');
      break;
    case 'formd_executive':
      if (!f.indefinite && f.offering < 1e6) return { score: 0, parts, disqualify: 'company raise too small to signal wealth' };
      if (f.offering >= 10e6) add(15, 'company raising $10M+');
      if (f.sold >= 5e6) add(10, '$5M+ already sold');
      if (/Executive Officer/i.test(f.relationship || '')) add(5, 'executive officer');
      break;
    case 'formd_fund_principal':
      if (f.offering >= 50e6) add(12, 'fund raising $50M+');
      break;
    case 'form144_sale':
      if (f.value >= 5e6) add(15, 'sale of $5M+');
      if (f.value >= 20e6) add(10, 'sale of $20M+');
      if (/officer|director|ceo|president|founder/i.test(f.relationship || '')) add(10, `relationship: ${f.relationship}`);
      break;
    case 'special_situation': case 'going_concern': case 'strategic_alternatives':
      if (/large accelerated/i.test(f.category || '')) return { score: 0, parts, disqualify: 'large-cap company (large accelerated filer), outside the target market' };
      if (/smaller reporting|non-accelerated/i.test(f.category || '')) add(8, 'small-cap / smaller reporting company');
      if (f.public) add(5, 'public company');
      break;
  }
  const score = Math.max(0, Math.min(100, Math.round(parts.reduce((a, [p]) => a + p, 0))));
  return { score, parts };
}
