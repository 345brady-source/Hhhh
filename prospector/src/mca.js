// Classifies UCC secured parties so lien filings become alt-finance signals.
// Editable: extra funder names can be added in Settings (mca_funders, one per line).
import { setting } from './db.js';

// Merchant cash advance / revenue-based financing funders that commonly file UCC-1s on their merchants.
export const MCA_FUNDERS = [
  'lcf group', 'yellowstone capital', 'world global capital', 'pearl capital', 'pearl delta', 'itria ventures', 'fox capital',
  'kalamata capital', 'fora financial', 'forward financing', 'credibly', 'retail capital', 'libertas funding', 'everest business funding',
  'mantis funding', 'velocity capital group', 'bitty advance', 'cfg merchant solutions', 'global merchant cash', 'rapid capital funding',
  'unique funding solutions', 'vox funding', 'cloudfund', 'lendini', 'mulligan funding', 'national funding', 'rapid finance', 'rapid advance',
  'kapitus', 'strategic funding source', 'can capital', 'ondeck', 'on deck capital', 'square capital', 'shopify capital', 'paypal working capital',
  'stripe capital', 'fundbox', 'bluevine', 'headway capital', 'idea financial', 'iou central', 'liberty capital group', 'reliance financial',
  'channel partners capital', 'greenbox capital', 'tbf group', 'eaglemark', 'last chance funding', 'pinnacle business funding', 'samson mca',
  'sos capital', 'spartan capital', 'super g funding', 'wynwood capital', 'ace funding source', 'alpine funding partners', 'bizfund',
  'cardiff', 'clearview funding', 'diamond advances', 'elevate funding', 'emmy capital', 'epic advance', 'everlasting capital',
  'expansion capital group', 'fenix capital', 'fund-ex', 'fundamental capital', 'gotorro', 'green capital funding', 'hop capital',
  'instagreen capital', 'lg funding', 'legend advance', 'lendr', 'mr advance', 'newco capital', 'nyc advance', 'parkside funding',
  'premium merchant funding', 'quicksilver capital', 'qfs capital', 'redwood business capital', 'smart business funding', 'stage fund',
  'tiger capital', 'top choice financial', 'torro', 'ufs', 'vivian capital', 'west coast business capital', 'xuper capital', 'zen funding',
  'merchant capital source', 'brex', 'parafin', 'wayflyer', 'clearco', 'uplyft capital', 'loot funding', 'kings capital', 'monetaria',
  'oak capital', 'arsenal funding', 'ample funding', 'apex funding source', 'blackrock merchant', 'bmf capital', 'capybara capital',
];

// Registered agents filing on behalf of undisclosed lenders: very often MCA funders.
export const REPRESENTATIVE = /\b(c ?t corporation system|corporation service company|first corporate solutions|middesk|cogency global|incorp services|wolters kluwer|ucc filing services|national corporate research|vcorp)\b.*\b(as|its) (representative|agent)\b|\bas representative\b/i;

const SBA = /\b(u\.?s\.? small business administration|small business administration|\bsba\b)/i;
const TAX = /\b(internal revenue service|\birs\b|department of revenue|dept\.? of revenue|revenue services|tax collector|department of labor|employment security|comptroller|franchise tax board|treasurer)\b/i;
const MUNICIPAL = /^(city|town|village|borough|county) of\b|\btax (collector|department)\b|collector of revenue/i;
const EQUIPMENT = /\b(kubota|deere|caterpillar|cat financial|snap-?on|matco|mac tools|cnh|kioti|bobcat|volvo financial|daimler truck|paccar|navistar|isuzu|hitachi capital|de lage landen|dll|leaf commercial|marlin|balboa capital|pawnee leasing|ascentium|oakmont capital|wells fargo (vendor|equipment)|sheffield financial|ge capital|toyota industries|crestmark|first american equipment|navitas|amur equipment|tcf equipment|stearns bank|beacon bank|direct capital)\b/i;
const CONSUMER_SOLAR = /\b(goodleap|solar mosaic|sunnova|sunrun|tesla energy|sunlight financial|dividend finance|ygrene|renew financial|igs|chtd)\b/i;
const BANK = /\b(bank|n\.?a\.?|credit union|federal savings|trust company|bancorp|financial services)\b/i;

let extraCache = { raw: null, list: [] };
function extraFunders() {
  const raw = setting('mca_funders', '');
  if (raw !== extraCache.raw) extraCache = { raw, list: raw.split(/\r?\n/).map((s) => s.trim().toLowerCase()).filter(Boolean) };
  return extraCache.list;
}

const squash = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();

// -> 'mca' | 'mca_representative' | 'sba' | 'tax' | 'equipment' | 'bank' | 'consumer' | 'other'
export function classifySecuredParty(name) {
  const n = squash(name);
  if (!n) return 'other';
  if ([...MCA_FUNDERS, ...extraFunders()].some((f) => n.includes(f))) return 'mca';
  if (REPRESENTATIVE.test(name)) return 'mca_representative';
  if (SBA.test(name)) return 'sba';
  if (TAX.test(name) || MUNICIPAL.test(name)) return 'tax';
  if (CONSUMER_SOLAR.test(name)) return 'consumer';
  if (EQUIPMENT.test(name)) return 'equipment';
  if (BANK.test(name)) return 'bank';
  return 'other';
}
