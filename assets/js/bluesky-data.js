/*
 * The state notice table: one row per jurisdiction of the Form D states-of-solicitation list (the 50 states, the District
 * of Columbia and Puerto Rico), loaded as a script (never fetched).
 *
 * A row is filled only from the official state fee matrix, with the address it was read from (source) and the date it
 * was read (readOn), and only then marked confirmed. Until a row is confirmed it holds no fee, no deadline and no renewal,
 * and nothing on screen shows an amount for that state.
 *
 * The matrix read: https://www.nasaa.org/wp-content/uploads/efd/Form-D-fees-matrix.pdf ("EFD - Form D Fee Schedule",
 * "(As of December 1, 2026)", 4 pages, 327,477 bytes), read on 2026-12-07.
 * SHA-256 of the file read: 30ad66dd47b302cff6f2fdf67a063a38279baddc6906717b51097bb83a8ce982
 * Each confirmed row's source is that address and the page its line is on.
 *
 *   asOf        the date of the matrix the confirmed rows were read from ('' until one is)
 *   systemFee   the filing system's own fee: { confirmed, cents, appliesTo: 'initial' | 'all' | null, source, readOn }
 *   table[code] { code, name, confirmed, noticeRequired, online, fee, days, renewal, source, readOn }
 *     fee       { kind: 'fixed', cents, parts? } | { kind: 'tiered', basis, tiers: [ { upTo: dollars | null, cents } ] }
 *               | { kind: 'percent', basis, rate, minCents, maxCents } | { kind: 'fixedPlusPercent', basis, cents, rate, maxRateCents, maxCents }
 *               basis 'offered' (the offering's total), 'soldInState', or 'stateOffering' (the amount offered in the state,
 *               not held by the portal: no amount); parts: the amounts a fixed fee adds up (Georgia's $250 + $10)
 *     days      the days after the first sale in the state within which the notice is due (null: not known)
 *     renewal   { months, fee? } | null: how long a notice lasts and, where the matrix gives one, the renewal fee (same shapes)
 */
(function (NS) {
  'use strict';
  const NAMES = [
    ['AL', 'Alabama'], ['AK', 'Alaska'], ['AZ', 'Arizona'], ['AR', 'Arkansas'], ['CA', 'California'], ['CO', 'Colorado'], ['CT', 'Connecticut'], ['DE', 'Delaware'],
    ['DC', 'District of Columbia'], ['FL', 'Florida'], ['GA', 'Georgia'], ['HI', 'Hawaii'], ['ID', 'Idaho'], ['IL', 'Illinois'], ['IN', 'Indiana'], ['IA', 'Iowa'],
    ['KS', 'Kansas'], ['KY', 'Kentucky'], ['LA', 'Louisiana'], ['ME', 'Maine'], ['MD', 'Maryland'], ['MA', 'Massachusetts'], ['MI', 'Michigan'], ['MN', 'Minnesota'],
    ['MS', 'Mississippi'], ['MO', 'Missouri'], ['MT', 'Montana'], ['NE', 'Nebraska'], ['NV', 'Nevada'], ['NH', 'New Hampshire'], ['NJ', 'New Jersey'], ['NM', 'New Mexico'],
    ['NY', 'New York'], ['NC', 'North Carolina'], ['ND', 'North Dakota'], ['OH', 'Ohio'], ['OK', 'Oklahoma'], ['OR', 'Oregon'], ['PA', 'Pennsylvania'], ['RI', 'Rhode Island'],
    ['SC', 'South Carolina'], ['SD', 'South Dakota'], ['TN', 'Tennessee'], ['TX', 'Texas'], ['UT', 'Utah'], ['VT', 'Vermont'], ['VA', 'Virginia'], ['WA', 'Washington'],
    ['WV', 'West Virginia'], ['WI', 'Wisconsin'], ['WY', 'Wyoming'], ['PR', 'Puerto Rico']
  ];
  const table = {};
  NAMES.forEach(([code, name]) => {
    table[code] = { code, name, confirmed: false, noticeRequired: null, online: null, fee: null, days: null, renewal: null, source: '', readOn: '' };
  });
  const MATRIX = 'https://www.nasaa.org/wp-content/uploads/efd/Form-D-fees-matrix.pdf';
  const READ_ON = '2026-12-07';
  /** A row read from the matrix: its page, then what the matrix gives (fee, or noticeRequired false). */
  const read = (code, page, more) => Object.assign(table[code], { confirmed: true, noticeRequired: true, source: `${MATRIX}, page ${page}`, readOn: READ_ON }, more);
  const fixed = (dollars) => ({ kind: 'fixed', cents: Math.round(dollars * 100) });
  const tiers = (basis, list) => ({ kind: 'tiered', basis, tiers: list.map(([upTo, dollars]) => ({ upTo, cents: Math.round(dollars * 100) })) });
  // "State Offering" in the matrix is the amount offered in that state, which the portal does not hold: such a fee is read
  // with its rule and gives no amount (basis stateOffering); "EDGAR offering" is the offering's total amount (basis offered).
  const percent = (basis, rate, minDollars, maxDollars) => ({ kind: 'percent', basis, rate, minCents: Math.round(minDollars * 100), maxCents: Math.round(maxDollars * 100) });
  // Page 1
  read('AL', 1, { fee: fixed(300) });
  read('AK', 1, { fee: fixed(600) });
  read('AZ', 1, { fee: fixed(250) });
  read('AR', 1, { fee: percent('stateOffering', 0.001, 100, 500) }); // ".1% of State Offering, min $100 max $500"
  read('CA', 1, { fee: fixed(300) });
  read('CO', 1, { fee: fixed(50) });
  read('CT', 1, { fee: fixed(150) });
  read('DE', 1, { fee: percent('stateOffering', 0.005, 200, 1000) }); // "$200 minimum; Variable: .5% of state offering max $1000"
  read('DC', 1, { fee: fixed(250) });
  read('FL', 1, { noticeRequired: false }); // "Florida(FL)*": * "Indicates state does not require a Form D filing"
  read('GA', 1, { fee: { kind: 'fixed', cents: 26000, parts: [25000, 1000] } }); // "$250 (in addition to a $10 processing fee)"
  read('HI', 1, { fee: fixed(100) });
  read('ID', 1, { fee: fixed(50) });
  read('IL', 1, { fee: fixed(100) });
  read('IN', 1, { fee: fixed(0) }); // "No Fee" (no *: a notice is filed)
  read('IA', 1, { fee: fixed(100) });
  read('KS', 1, { fee: fixed(0) }); // "$0"
  read('KY', 1, { fee: fixed(250) });
  read('LA', 1, { fee: fixed(300) });
  read('ME', 1, { fee: fixed(300) });
  read('MD', 1, { fee: fixed(100) });
  // Page 2
  read('MA', 2, { fee: tiers('offered', [[2000000, 250], [7500000, 500], [null, 750]]) }); // "EDGAR offering up to $2M: $250. $2,000,000.01-$7,500,000: $500. $7,500,000.01+: $750."
  read('MI', 2, { fee: fixed(100) });
  // "$100 plus .1% of state offering max $200; max combined $300"
  read('MN', 2, { fee: { kind: 'fixedPlusPercent', basis: 'stateOffering', cents: 10000, rate: 0.001, maxRateCents: 20000, maxCents: 30000 } });
  read('MS', 2, { fee: fixed(300) });
  read('MO', 2, { fee: fixed(100) });
  // MT left unconfirmed: "If >$100,000, $200 plus .001 of average, max $800", combined maximum printed "$1.000".
  read('NE', 2, { fee: fixed(200) });
  read('NV', 2, { fee: fixed(500) });
  read('NH', 2, { fee: fixed(500) });
  read('NJ', 2, { fee: fixed(750) });
  read('NM', 2, { fee: fixed(350) });
  // "$300 for EDGAR offering amounts $0-$500,000; $1,200 for $500,001+"; renewal "Every four years. Same as New Notice Fee"
  read('NY', 2, { fee: tiers('offered', [[500000, 300], [null, 1200]]), renewal: { months: 48, fee: tiers('offered', [[500000, 300], [null, 1200]]) } });
  read('NC', 2, { fee: fixed(350) });
  // Page 3
  read('ND', 3, { fee: fixed(100) });
  read('OH', 3, { fee: fixed(100) });
  read('OK', 3, { fee: fixed(250) });
  read('OR', 3, { fee: fixed(250) });
  read('PA', 3, { fee: fixed(525) }); // "For multi-issuer filings, a Form D notice and the $525 fee must be submitted for each issuer."
  read('PR', 3, { fee: percent('stateOffering', 0.002, 350, 1500) }); // "$350-$1,500", ".2% of State Offering"
  read('RI', 3, { fee: fixed(300) });
  read('SC', 3, { fee: fixed(300) });
  read('SD', 3, { fee: fixed(250) });
  read('TN', 3, { fee: fixed(500) });
  read('TX', 3, { fee: percent('offered', 0.001, 0, 500) }); // "$0-$500", ".1% of EDGAR Offering; max $500"
  read('UT', 3, { fee: tiers('offered', [[500000, 0], [null, 100]]) }); // "$0 for EDGAR Offerings up to $500K; $100 for $500,001+"
  read('VT', 3, { fee: fixed(820) });
  // Page 4
  read('VA', 4, { fee: fixed(250) });
  read('WA', 4, { fee: fixed(300) });
  // WV left unconfirmed: New Notice Fee "$125", Type "Fixed & Variable", Variable Calculation "N/A".
  read('WI', 4, { fee: fixed(200) });
  read('WY', 4, { fee: fixed(200) });
  // Not in the table: the matrix's U.S. Virgin Islands (VI) line, which is not on the Form D states list.
  const DATA = { asOf: '2026-12-01', systemFee: { confirmed: false, cents: null, appliesTo: null, source: '', readOn: '' }, table };
  if (NS) NS.blueskyData = DATA;
  if (typeof module !== 'undefined' && module && module.exports) module.exports = DATA;
})(typeof window !== 'undefined' && window.CVPortal ? window.CVPortal : typeof globalThis !== 'undefined' && globalThis.CVPortal ? globalThis.CVPortal : null);
