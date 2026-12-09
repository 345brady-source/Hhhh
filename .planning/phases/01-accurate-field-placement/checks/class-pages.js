/*
 * Made-up pages, one printed convention each, for the reader of text agreements. Every caption, heading, party and
 * fund name here is invented: a page shows the SHAPE of a convention (where the heading stands, what a label names,
 * how a line is captioned), never the words of any real agreement. Run by classes.js.
 *
 * A page is written like a fixture of fixtures.js (the same helpers, the same data-x keys) and may carry:
 *   read     { investorPages, firmPages, otherPages, left }: compared with the reading's own record when given
 *   summary  patterns the read summary must match
 *   saves    true: the agreement as read can be saved with nothing changed; false: something must hold it
 *   todo     a pattern the sentence that stops the save must match
 *   marks    exactly this many fields marked for review
 *   apart    no two fields that share a stretch of the page's width come closer than this many points
 *   guard    true: the page describes what the reader already does right; it is green before any change to the
 *            reader and must stay green
 *   walk     true: the page has an investor signature block or a block of the firm and can be taken through the
 *            real flow (classes.js --walk)
 *
 * Two keys of data-x beside those of fixtures.js (compared by harness.js only when a page gives them):
 *   other    the party a place for somebody else belongs to (one of the reader's own party names: Custodian,
 *            Broker-dealer, Representative, Adviser, Transfer agent, Third party), or true for whoever it is
 *   review   true: a review mark is the right outcome; false: the reader is sure and must not mark it
 * and three that classes.js compares itself:
 *   why      words the review reason must contain
 *   kinds    the reader's own kind words the field may carry (a plain text blank is 'other' or 'text')
 *   fill     on a drawn box: every edge of the field lies within this many points of the box's own edge
 * and two more page options, also compared by classes.js:
 *   notSaid  patterns the read summary must never match
 *   inert    true: the page is also opened in the editor through the upload dialog, where nothing printed on it may
 *            become an element or run (its captions are shown as characters only)
 *
 * A place for somebody else is nobody's required field: second, other, optional, never filled in from the investor's
 * onboarding, not marked. It is written with else_() below.
 *
 * Form pages (the conventions of a printed form) are set at exact places with at() and cellAt(): x and top in points
 * from the page's top-left corner. A ruled cell is four separate strokes with empty paper inside, as a word processor
 * draws a bordered table cell; the expected line of a cell is its bottom edge.
 */
const { CSS, blank, rule, box, U, attr } = require('./fixtures');

const CLASS_CSS = `${CSS}
.cap{font-size:9pt} .hd{margin-top:22pt} .gap{margin-top:34pt} .ind{margin-left:.35in} .small{font-size:10.5pt}
.grid{border-collapse:collapse;width:100%;margin:6pt 0} .grid td{border:1px solid #000;padding:5pt 6pt;height:22pt;font-size:10pt} .grid td:first-child{width:42%}
.secrule{border:0;border-top:1px solid #000;margin:16pt 0 6pt} .run{font-size:9pt;margin:0 0 14pt}
.t{border-collapse:collapse;width:100%;margin:8pt 0 14pt} .t td{border:.75pt solid #000;padding:3pt 5pt;height:16pt;font-size:10pt;vertical-align:top}
.t ul{margin:0;padding-left:12pt}`;

const U30 = U(30);
const U28 = U(28);
const inv = (type, more) => Object.assign({ type, role: 'investor' }, more || {});
const firm = (type, more) => Object.assign({ type, role: 'firm' }, more || {});
/** A place for somebody else: optional, nobody's, never filled in from onboarding, not marked. */
const else_ = (type, party, more) => Object.assign({ type, role: 'investor', second: true, other: party, required: false, key: '', review: false }, more || {});
/** A drawn line with its caption printed underneath. */
const under = (x, caption, width) => `<p class="gap">${rule(x, width || '3in')}<br><span class="cap">${caption}</span></p>`;
const pg = (inner) => `<div class="pg">${inner}</div>`;
const WITNESS = '<p>IN WITNESS WHEREOF, the undersigned has executed this Subscription Agreement as of the date set forth below.</p>';
/** The investor's own block: signature, printed name, date. */
const investorBlock = (more) => `<p><b>SUBSCRIBER:</b></p><p>Signature: ${blank(inv('signature', more), U30)}</p><p>Print Name: ${blank(inv('name', more), U28)}</p><p>Date: ${blank(inv('date', more), U28)}</p>`;
/** The other side's block of a partnership agreement: a blank line for the partner's name captioned underneath, "By", name and title lines. */
const partnerLines = (name, sig, who, title) => `<p class="gap">${rule(name, '3.5in')}<br><span class="cap">(Print name of Limited Partner)</span></p>
<p class="gap">By: ${rule(sig, '3.2in')}</p><p>Name: ${rule(who, '3in')}</p><p>Title: ${rule(title, '3in')}</p>`;
/** A block of the firm: its heading, an entity name printed in full, "By" and a drawn rule, the signatory's name and title printed under the rule. */
const firmBlock =(heading, entity, signatory, title, x) => `<p class="hd"><b>${heading}</b></p><p>${entity}</p><p class="gap">By: ${rule(x, '3.2in')}</p>${signatory ? `<p class="ind small">${signatory}, ${title}</p>` : ''}`;
const firmSig = () => firm('signature', { required: true, review: false });
const EXECUTED = '<p>IN WITNESS WHEREOF, the parties have executed this Agreement as of the date first written above.</p>';

/* ---------- form pages: words and ruled cells at exact places ---------- */
const LH = 1.15;
/** Words at an exact place (x, top in points; size in points). */
const at = (x, top, size, words, more) => `<div style="position:absolute;left:${x}pt;top:${top}pt;font-size:${size}pt;line-height:${LH};white-space:nowrap;${more || ''}">${words}</div>`;
const SW = 0.75;
const stroke = (l, t, w, h) => `<div style="position:absolute;left:${l}pt;top:${t}pt;width:${w}pt;height:${h}pt;background:#000"></div>`;
/** A ruled cell: four separate strokes around empty paper. exp: what belongs in it (left out: a cell no field may take). */
const cellAt = (x, top, w, h, exp, inner) => `<div${exp ? ` data-k="cell" data-x='${attr(exp)}'` : ''} style="position:absolute;left:${x}pt;top:${top}pt;width:${w}pt;height:${h}pt">${stroke(0, 0, w, SW)}${stroke(0, h - SW, w, SW)}${stroke(0, 0, SW, h)}${stroke(w - SW, 0, SW, h)}${inner || ''}</div>`;
/** The top of a caption of n lines in this size whose last line ends just above a cell's top edge. */
const capTop = (top, size, n) => top - n * size * LH - 1;
/** A ruled cell with its caption just above it (lines joined with <br>), in the given size. */
const capCell = (x, top, w, h, caption, size, exp, more) => at(x + 1.5, capTop(top, size, caption.split('<br>').length), size, caption, more) + cellAt(x, top, w, h, exp);
/** A full-width rule that divides sections. */
const sectionRule = (top) => stroke(72, top, 468, 1);
/** A text field named by a caption: optional unless the caption says required, never filled in from onboarding. */
const capText = (label, more) => inv('text', Object.assign({ fillIn: true, label, key: '', required: false, other: false, review: false }, more || {}));
/** An empty cell of a ruled grid row, named by the words in the cell to its left. */
const gcell = (x) => `<td data-k="cell" data-x='${attr(x)}'></td>`;
/** A second investor's place: the co-investor's own field (kept apart as a second signer's, nobody else's). */
const co = (type, more) => inv(type, Object.assign({ second: true, other: false }, more || {}));
/** An initials blank opening an item of a lettered list. */
const ini = (label, forType, more) => ({ type: 'initials', role: 'investor', fillIn: true, label, forType, key: '', required: false, review: false, other: false, ...(more || {}) });
/** Two pages of prose that speak of a signature page and a signature block attached to the agreement. */
const SIG_PAGE_PROSE = [
  `<h3 style="text-align:center">SUBSCRIPTION TERMS</h3><p>1. The Subscriber offers to buy units of the Fund on the terms of this Agreement. The offer is made when the Subscriber signs the signature page attached to this Agreement and delivers it to the Fund with the payment for the units.</p>
<p>2. The Fund may accept the offer in whole or in part, or decline it, at any time before the closing. Units are issued only when the Fund has accepted the offer and received the payment in full.</p>
<p>3. The signature block attached hereto forms part of this Agreement. A copy of the signed signature page delivered by e-mail has the same effect as the original.</p>`,
  `<p>4. The Subscriber has had the chance to ask questions of the Fund and has received answers it finds complete. It relies on no statement that is not in the offering documents.</p>
<p>5. This Agreement is governed by the law named in the offering documents. If one of its terms cannot be enforced, the others stay in force.</p>
<p>6. The Subscriber confirms the statements above by signing the signature page that follows this Agreement.</p>`
];
/** A tick box drawn as a box character, with its own words after it. */
const glyph = (label, more) => `<span data-k="bracket" data-x='${attr(Object.assign({ type: 'checkbox', role: 'investor', fillIn: true, required: false, label, review: false }, more || {}))}'>&#9744;</span> `;

/** A tick box printed as a fallback glyph: the box character of a symbol font shown in a text font (a lone U+00A8), or a lone letter. */
const fallback = (ch, label, more) => `<span data-k="bracket" data-x='${attr(Object.assign({ type: 'checkbox', role: 'investor', fillIn: true, required: false, label, review: false }, more || {}))}'>${ch}</span>`;
/** A line of words at an exact place, nothing expected on it. */
const words = (x, top, s, size) => at(x, top, size || 10, s);

const CLASS_PAGES = {
  /* ---------- tick boxes printed as a fallback glyph (Phase 01.4 class 8) ---------- */
  // A column of five options under a question, each opening with a lone U+00A8 (a word processor's box character
  // printed in a text font that has no box), a wide space, then the option's words. Five tick boxes, none marked.
  glyphFallback: {
    marks: 0,
    html: pg(`${words(72, 80, '<b>2. FORM OF OWNERSHIP</b>', 11)}${words(72, 100, 'How will the units be held?')}
${['Individual', 'Joint tenants', 'Trust', 'Corporation', 'Retirement account'].map((l, i) => at(90, 122 + i * 18, 10, `${fallback('&#168;', l)}&nbsp;&nbsp;&nbsp;&nbsp;${l}`)).join('')}`)
  },
  // Two options under a check-one caption, each opening with a lone letter o in the text font, set at the same left
  // edge on two lines: two tick boxes.
  glyphChoice: {
    marks: 0,
    html: pg(`${words(72, 80, 'Distributions (check one):')}
${at(90, 100, 10, `${fallback('o', 'Pay distributions in cash')}&nbsp; Pay distributions in cash`)}${at(90, 118, 10, `${fallback('o', 'Reinvest distributions')}&nbsp; Reinvest distributions`)}`)
  },
  // Guard: three statements, each a long sentence opening with a lone letter o set as a bullet, with no words of
  // choice above them or in them. No field.
  glyphBullet: {
    guard: true,
    html: pg(`${words(72, 80, '<b>RISK FACTORS</b>', 11)}${words(72, 100, 'Before investing, read the following statements carefully.')}
${['The value of the units may go down as well as up and past results do not guide the future.', 'There is no public market for the units and none is expected to develop for many years to come.', 'The manager may call for capital at short notice and a late payment may cost the investor dearly.'].map((s, i) => at(90, 122 + i * 18, 9, `o&nbsp; ${s}`)).join('')}`)
  },

  // Guard: a bulleted list whose item runs on to a second line, with a sub-list set further in under it, each sub-item
  // opening with a lone letter o (a word processor's second-level bullet) and short words, no words of choice. No field.
  glyphSubBullet: {
    guard: true,
    html: pg(`${words(72, 80, 'Evidence of the investor\'s status may be given by:')}
${words(72, 100, '&#8226;&nbsp;&nbsp;Net worth of more than one million, shown by one of the documents below, each dated')}${words(72, 114, 'within the last three months:')}
${['Bank statements in the investor\'s name', 'Statements of an investment account', 'A letter from the investor\'s accountant'].map((s, i) => at(108, 130 + i * 14, 10, `o&nbsp; ${s}`)).join('')}`)
  },
  /* ---------- typed and drawn squares, short-rule choices, lines shared by captions (Phase 01.4 classes 23, 20, 5) ---------- */
  // Three tick boxes beside options: "[ ]" typed with a non-breaking space inside, a drawn square of 7 pt, and "|_|"
  // typed in a fixed-pitch font (a plain-text filing's box). One tick field each.
  typedBoxMissed: {
    html: pg(`${words(72, 80, 'Send reports by (check all that apply):')}
${at(90, 100, 10, `<span data-k="bracket" data-x='${attr({ type: 'checkbox', role: 'investor', fillIn: true, required: false })}'>[&nbsp;]</span> Post`)}
${at(90, 118, 10, `<span class="sq" style="width:7pt;height:7pt" data-x='${attr({ type: 'checkbox', role: 'investor', fillIn: true, required: false })}'></span> E-mail`)}
${at(90, 136, 10, `<span style="font-family:'Courier New',monospace"><span data-k="bracket" data-x='${attr({ type: 'checkbox', role: 'investor', fillIn: true, required: false })}'>|_|</span> Fax</span>`)}`)
  },
  // Three options under a choose-one caption, each opening with a drawn rule of 14 pt (shorter than any blank): three
  // tick fields on the rules, and no text field.
  shortRuleChoice: {
    html: pg(`${words(72, 80, 'Tax status of the investor (choose one):')}
${['A natural person resident in the country', 'A company formed in the country', 'Any other person'].map((l, i) => at(90, 100 + i * 20, 10, `<span class="rule" style="width:14pt" data-x='${attr({ type: 'checkbox', role: 'investor', fillIn: true, required: false })}'></span>&nbsp;&nbsp;${l}`)).join('')}`)
  },
  // One drawn rule of 400 pt with three captions printed under it, each at the start of its part: three text fields,
  // the first from the rule's start, each ending 8 pt before the next caption.
  lineCaptionsUnder: {
    html: pg(`${words(72, 80, '<b>INVESTOR DETAILS</b>', 11)}${stroke(72, 130, 400, SW)}
${at(72, 134, 8, 'Name of Investor')}${at(250, 134, 8, 'Tax Identification Number')}${at(380, 134, 8, 'Date of Birth')}
${['72:242', '250:372', '380:472'].map((x) => { const [a, b] = x.split(':').map(Number); return `<span data-k="rule" data-x='${attr({ type: 'text', role: 'investor' })}' style="position:absolute;left:${a}pt;top:${116 + SW}pt;width:${b - a}pt;height:14pt"></span>`; }).join('')}`),
  },
  // Captions standing on one drawn rule: "City", then a free stretch, "State", a free stretch, "Zip", a free stretch.
  // Three text fields, one on each stretch.
  lineInlineCaptions: {
    html: pg(`${words(72, 80, 'Mailing address of the investor:')}
<div style="position:absolute;left:72pt;top:100pt;display:inline-block;border-bottom:.75pt solid #000;font-size:10pt;line-height:1.15;white-space:nowrap">City<span data-k="rule" style="display:inline-block;width:200pt;height:10pt" data-x='${attr({ type: 'text', role: 'investor' })}'></span>State<span data-k="rule" style="display:inline-block;width:90pt;height:10pt" data-x='${attr({ type: 'text', role: 'investor' })}'></span>Zip<span data-k="rule" style="display:inline-block;width:60pt;height:10pt" data-x='${attr({ type: 'text', role: 'investor' })}'></span></div>`)
  },
  // Guard: a heading with a drawn rule right under it, and a rule set between two blocks right above the printed name of
  // a party (a separator, nothing to write on). No field.
  lineDecorationGuard: {
    guard: true,
    html: pg(`${at(72, 80, 12, '<b>PART 3. REPRESENTATIONS OF THE INVESTOR</b>')}${stroke(72, 96, 300, SW)}
${words(72, 104, 'The investor confirms that it has read the memorandum and understands the risks set out in it.')}
${words(72, 120, 'The investor confirms that it is acquiring the units for its own account and not for resale.')}
${stroke(72, 168, 468, SW)}${at(72, 176, 11, '<b>NORTHGATE FUND I, LP</b>')}${words(72, 194, 'A limited partnership formed under the laws of the State of Delaware.')}`)
  },
  /* ---------- single lines and hyphen blanks (Phase 01.4 classes 4 and 9) ---------- */
  // A drawn rule of 150 pt after a label the portal has no word for, and a drawn rule alone under a question: one text
  // field each.
  lineIsPlace: {
    html: pg(`${at(72, 80, 10, `Name of the investor's favourite charity: ${rule(inv('text', { fillIn: true }), '150pt')}`)}
${words(72, 120, 'Describe how the investor first heard of the offering.')}
${at(72, 136, 10, rule(inv('text', { fillIn: true }), '300pt'))}`)
  },
  // Plain text typed in a fixed-pitch font: "Name: ------------------" and a run of hyphens inside a sentence. One field
  // each.
  hyphenBlanks: {
    html: pg(`<div style="font-family:'Courier New',monospace;font-size:10pt">${at(72, 80, 10, `Name: ${blank(inv('name'), '-'.repeat(24))}`, "font-family:'Courier New',monospace")}
${at(72, 110, 10, `The investor subscribes for ${blank(inv('text', { fillIn: true }), '-'.repeat(14))} units of the fund.`, "font-family:'Courier New',monospace")}</div>`)
  },
  // Guard, the same fixed-pitch text: a heading underlined with a line of hyphens, and a table whose column headings
  // are ruled off with runs of hyphens, its rows filled in. No field.
  hyphenHeadingGuard: {
    guard: true,
    html: pg(`${at(72, 80, 10, 'SUBSCRIPTION TERMS', "font-family:'Courier New',monospace")}${at(72, 92, 10, '-'.repeat(18), "font-family:'Courier New',monospace")}
${at(72, 116, 10, 'Class&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;Minimum&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;Fee', "font-family:'Courier New',monospace")}
${at(72, 128, 10, `${'-'.repeat(10)}&nbsp;&nbsp;${'-'.repeat(10)}&nbsp;&nbsp;${'-'.repeat(5)}`, "font-family:'Courier New',monospace")}
${at(72, 140, 10, 'A&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;10,000&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;1.0%', "font-family:'Courier New',monospace")}
${at(72, 152, 10, 'B&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;50,000&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;0.5%', "font-family:'Courier New',monospace")}`)
  },
  /* ---------- places for somebody else ---------- */
  // An investor block and, lower on the same page, a heading in capitals ending in a colon that names a custodian and
  // says it applies only in some cases, with six blanks under it: four labelled, two unlabelled lines under the address.
  otherHeading: {
    walk: true,
    read: { investorPages: [1], otherPages: [1] },
    summary: [/6 places on page 1 are for someone else to complete, such as a custodian or an adviser: they are optional, and nobody is asked to complete them\./],
    html: pg(`<h3 style="text-align:center">SIGNATURE PAGE</h3>${WITNESS}${investorBlock()}
<p class="hd"><b>CUSTODIAN DETAILS (ONLY FOR ACCOUNTS HELD THROUGH A CUSTODIAN):</b></p>
<p>Name of custodian: ${blank(else_('text', 'Custodian', { label: 'Name of custodian' }), U(34))}</p>
<p>Telephone: ${blank(else_('text', 'Custodian', { label: 'Telephone' }), U(26))}</p>
<p>Account number: ${blank(else_('text', 'Custodian', { label: 'Account number' }), U(26))}</p>
<p>Mailing address: ${blank(else_('text', 'Custodian', { label: 'Mailing address' }), U(40))}<br>${blank(else_('text', 'Custodian'), U(40))}<br>${blank(else_('text', 'Custodian'), U(40))}</p>`)
  },
  // The heading stands on the page before: bold, underlined, in capitals, ending in a colon, naming an intermediary
  // firm, with running text only to the foot of its page. The next page opens with that firm's blanks and two signature
  // lines captioned underneath; then a new heading for the investor with one blank of the investor's own.
  otherHeadingCarried: {
    read: { investorPages: [], otherPages: [2] },
    html: `${pg(`<h3>SCHEDULE C</h3><p><b><u>TO BE COMPLETED BY THE INTRODUCING DEALER FIRM OR ADVISER:</u></b></p>
<p>The firm that introduced the Subscriber to the offering completes the following page. It confirms there that it has given the Subscriber the offering documents, that it has a reasonable basis to believe the investment is suitable for the Subscriber, and that it keeps the records the rules of its regulator require.</p>
<p>The firm sends the completed page to the administrator of the Fund together with the pages the Subscriber has completed. A page that is not complete delays the acceptance of the subscription.</p>
<p>Nothing on the following page changes what the Subscriber has agreed to in the body of this Agreement, and the firm is not a party to it.</p>`)}
${pg(`<p>Name of firm: ${blank(else_('text', true, { label: 'Name of firm' }), U(36))}</p>
<p>Branch office: ${blank(else_('text', true, { label: 'Branch office' }), U(30))}</p>
<p>Registration number: ${blank(else_('text', true, { label: 'Registration number' }), U(24))}</p>
${under(else_('signature', true), 'Signature of the registered representative')}
${under(else_('signature', true), 'Signature of the supervising principal')}
<p class="hd"><b>SUBSCRIBER INFORMATION:</b></p>
<p>Occupation of the Subscriber: ${blank(inv('text', { fillIn: true, key: '' }), U(30))}</p>`)}`
  },
  // No heading: each label, ending in a colon and standing directly before its blank, itself names a dealer firm or an
  // adviser, with no word of signing. Guards on the same page, each as the reader gives it today: a sentence that
  // mentions an adviser with a blank of the investor's inside it; a label for an entity's authorised representative;
  // a block of the firm headed by a managing member.
  otherLabel: {
    html: pg(`<h3>ACCOUNT INFORMATION</h3>
<p>Name of dealer firm: ${blank(else_('text', 'Broker-dealer', { label: 'Name of dealer firm' }), U(34))}</p>
<p>Dealer firm branch number: ${blank(else_('text', 'Broker-dealer', { label: 'Dealer firm branch number' }), U(22))}</p>
<p>Name of investment adviser: ${blank(else_('text', 'Adviser', { label: 'Name of investment adviser' }), U(30))}</p>
<p>Investment adviser's telephone: ${blank(else_('text', 'Adviser', { label: "Investment adviser's telephone" }), U(24))}</p>
<p class="hd">The Subscriber has spoken with its own tax adviser about this investment and files its returns in the county of ${blank(inv('text', { fillIn: true, label: 'in the county of', key: '', required: true, other: false }), U(18))}.</p>
<p>Name of authorized representative of the Subscriber (entities only): ${blank(inv('text', { fillIn: true, label: 'Name of authorized representative of the Subscriber', key: '', required: true, other: false, review: false }), U(26))}</p>
${firmBlock('MANAGING MEMBER:', 'ORCHARD LANE CAPITAL, LLC', '', '', firm('signature', { required: true, other: false, review: false }))}`)
  },
  // A signature line captioned underneath for a registered representative and, in the same column under it, a printed
  // name line, a date line and a phone line. All four follow the signature: somebody else's, optional, unmarked; the
  // date and the name never ask whether the investor or the firm fills them in.
  otherSignatureBlock: {
    read: { investorPages: [], otherPages: [1] },
    html: pg(`<h3>CONFIRMATION OF THE SELLING REPRESENTATIVE</h3><p>The representative named below confirms that the Subscriber was given the offering documents before subscribing.</p>
${under(else_('signature', 'Representative', { label: 'Signature of registered representative' }), 'Signature of registered representative')}
${under(else_('name', 'Representative', { label: 'Print name' }), 'Print name')}
${under(else_('date', 'Representative', { label: 'Date' }), 'Date', '1.6in')}
${under(else_('text', 'Representative', { label: 'Telephone' }), 'Telephone', '2.2in')}`)
  },
  // A one-page letter that speaks of the investor in the third person and of its writer in the first person singular:
  // two blanks inside a sentence (a licence number and a state), a closing word, a bare signature line, then printed
  // name, date and phone lines. All six are the letter writer's; the state blank is a plain text field.
  letterClosing: {
    read: { investorPages: [], otherPages: [1] },
    summary: [/No signature line for the investor was found/],
    notSaid: [/The investor’s signature line was found/],
    html: pg(`<p>To the General Partner of Halden Ridge Opportunity Fund, LP</p><p>Re: Confirmation of the Subscriber's status</p>
<p>I am a certified public accountant in good standing. I hold licence number ${blank(else_('text', 'Third party'), U(14))} issued by the state of ${blank(else_('text', 'Third party'), U(16))}. I have looked at the Subscriber's tax filings for the two most recent years, and I confirm that in each of them the Subscriber's income was above the amount the rules set for an accredited investor.</p>
<p>The Subscriber is my client and asked me to write this letter. I have no interest in the Fund.</p>
<p>Sincerely,</p>
<p class="gap">${rule(else_('signature', 'Third party'), '3in')}</p>
<p>Print name: ${blank(else_('name', 'Third party', { label: 'Print name' }), U28)}</p>
<p>Date: ${blank(else_('date', 'Third party', { label: 'Date' }), U(20))}</p>
<p>Telephone: ${blank(else_('text', 'Third party', { label: 'Telephone' }), U(24))}</p>`)
  },
  // A bare line under a closing word of a letter, with no other cue to whose it is: optional, marked with the reader's
  // own reason for a line it cannot attribute, and never counted as the investor's signature line.
  closingBare: {
    read: { investorPages: [] },
    marks: 1,
    html: pg(`<p>Thank you for your interest in Halden Ridge Opportunity Fund, LP. The offering documents are enclosed with this letter. Please keep this page with your records.</p>
<p>Very truly yours,</p>
<p class="gap">${rule(inv('signature', { required: false, review: true, why: 'could not tell what it is for', other: false }), '3in')}</p>`)
  },
  // An agreement whose only signature place is a bare line directly under words of execution. Guard: frozen as the
  // reader gave it before any change of this phase (the investor's signature line, required, marked with the reason
  // for a line it cannot attribute, held until the sponsor has looked).
  executionBare: {
    guard: true,
    read: { investorPages: [1], firmPages: [] },
    marks: 1,
    saves: false,
    todo: /Confirm or move the field marked for review/,
    html: pg(`<h3 style="text-align:center">ADOPTION AGREEMENT</h3><p>The undersigned agrees to be bound by the limited partnership agreement of the Fund as a limited partner from the date of its admission.</p>
<p>IN WITNESS WHEREOF, the undersigned has signed below.</p>
<p class="gap">${rule(inv('signature', { required: true, review: true, why: 'could not tell what it is for', other: false }), '3in')}</p>`)
  },

  /* ---------- labels, captions and kinds ---------- */
  // A label ending in a colon, an empty line, then an underscore line across the page starting at the label's left
  // edge, in a column that goes on with two signature lines captioned underneath. The blank gets a field with the
  // label's own words, clear of the signature field under it. Guard on the same page: a heading ending in a colon
  // directly above a rule across the page that sets off text is no place (a field there is a field on no place).
  colonLabelAbove: {
    apart: 1,
    read: { investorPages: [1] },
    html: pg(`<h3 style="margin-bottom:2pt">How notices are given:</h3><hr style="border:0;border-top:1px solid #000;margin:0 0 12pt">
<p>Notices under this Agreement are sent by e-mail and are treated as received on the next business day.</p>
<p>E-mail address for capital call notices:</p><p>&nbsp;</p>
<p>${blank(inv('text', { fillIn: true, label: 'E-mail address for capital call notices', key: '' }), U(74))}</p>
${under(inv('signature', { review: false }), 'Signature of Subscriber')}
${under(inv('signature', { review: false }), 'Signature of second authorized signatory of the Subscriber, if two must sign')}`)
  },
  // A signature line whose caption underneath runs on to a second printed line at the same left edge and size: the
  // label is both lines joined.
  captionTwoLines: {
    html: pg(`<h3 style="text-align:center">SIGNATURE PAGE</h3>${WITNESS}<p><b>SUBSCRIBER:</b></p>
<p class="gap">${rule(inv('signature', { label: 'Signature of the trustee or other authorized person signing for the Subscriber named above' }), '3.4in')}<br><span class="cap">Signature of the trustee or other authorized person</span><br><span class="cap">signing for the Subscriber named above</span></p>
${under(inv('date'), 'Date', '1.6in')}`)
  },
  // A blank inside a sentence after words for a jurisdiction is a plain text field. Guard on the same page: a label
  // that is the single word for a state, with its blank, keeps its kind and its filling in from onboarding.
  sentenceState: {
    html: pg(`<h3>SUBSCRIBER INFORMATION</h3>
<p>The Subscriber is organized under the laws of the state of ${blank(inv('text', { fillIn: true, key: '', kinds: ['other', 'text'] }), U(18))} and keeps its books and records there.</p>
<p>Address: ${blank(inv('text', { fillIn: true, label: 'Address', key: 'street', required: true }), U(46))}</p>
<p>City: ${blank(inv('text', { fillIn: true, label: 'City', key: 'city' }), U(18))} State: ${blank(inv('text', { fillIn: true, label: 'State', key: 'state' }), U(8))} Zip: ${blank(inv('text', { fillIn: true, label: 'ZIP code', key: 'zip' }), U(10))}</p>`)
  },

  /* ---------- whose block it is ---------- */
  // Two blocks of the firm one under the other, each with its heading in bold capitals, an entity name printed in
  // full, "By" and a drawn rule, and a printed name and title under the rule. The second heading is a word the reader's
  // lists do not know, and the title under the first rule is not one of its words for the firm.
  firmBlockByName: {
    read: { investorPages: [], firmPages: [1] },
    marks: 0,
    html: pg(`<h3 style="text-align:center">SIGNATURE PAGE</h3>${EXECUTED}
${firmBlock('GENERAL PARTNER:', 'HARROWGATE MILL PARTNERS GP, LLC', 'Odette Varga', 'President', firmSig())}
${firmBlock('CLASS B PARTNER:', 'HARROWGATE MILL CARRY VEHICLE, LLC', 'Odette Varga', 'President', firmSig())}`)
  },
  // The same with no printed name under the rules and a second heading that names a kind of limited partner.
  firmBlockBare: {
    read: { investorPages: [], firmPages: [1] },
    marks: 0,
    html: pg(`<h3 style="text-align:center">SIGNATURE PAGE</h3>${EXECUTED}
${firmBlock('GENERAL PARTNER:', 'HARROWGATE MILL PARTNERS GP, LLC', '', '', firmSig())}
${firmBlock('SPECIAL LIMITED PARTNER:', 'HARROWGATE MILL CARRY VEHICLE, LLC', '', '', firmSig())}`)
  },
  // A block of the firm, then a block for an investor under a heading the reader does not know and with no company
  // name of its own. Guard: frozen as the reader gave it before any change of this phase, its review marks included:
  // a block under a heading the reader does not know is real doubt, so those three marks are right and stay.
  investorAfterFirm: {
    guard: true,
    read: { investorPages: [1], firmPages: [1] },
    marks: 3,
    saves: false,
    todo: /Confirm or move the 3 fields marked for review/,
    html: pg(`<h3 style="text-align:center">SIGNATURE PAGE</h3>${EXECUTED}
${firmBlock('GENERAL PARTNER:', 'HARROWGATE MILL PARTNERS GP, LLC', 'Odette Varga', 'President', firmSig())}
<p class="hd"><b>COUNTERPART SIGNATURE PAGE:</b></p>
${partnerLines(inv('text', { label: 'Investor name', key: 'investorName', required: true, review: false }), inv('signature', { required: true, review: true, why: 'investor or your firm' }), inv('name', { review: true, why: 'investor or your firm' }), inv('text', { label: 'Title', required: false, review: true, why: 'investor or your firm' }))}`)
  },
  // A block of the firm and a limited partner's page: a blank name line, a "By" line and name and title lines. Guard:
  // one signature of the firm and four fields of the investor, none marked; the agreement can be saved as read. Its
  // walk takes the firm's countersigning through the screens as well.
  partnerPage: {
    guard: true,
    walk: true,
    read: { investorPages: [1], firmPages: [1] },
    marks: 0,
    saves: true,
    html: pg(`<h3 style="text-align:center">SIGNATURE PAGE</h3>${EXECUTED}
${firmBlock('GENERAL PARTNER:', 'HARROWGATE MILL PARTNERS GP, LLC', 'Odette Varga', 'President', firmSig())}
<p class="hd"><b>LIMITED PARTNER:</b></p>
${partnerLines(inv('text', { label: 'Investor name', key: 'investorName', required: true, review: false }), inv('signature', { required: true, review: false }), inv('name', { review: false }), inv('text', { label: 'Title', required: false, review: false }))}`)
  },
  // Two signature rules of the firm, laid out as in firmBlockByName, and no place of any kind for an investor. The
  // titles under the rules are a word the reader knows for the firm, so that this page measures only what a document
  // signed by the firm alone is told and offered.
  firmOnly: {
    walk: true,
    read: { investorPages: [], firmPages: [1] },
    marks: 0,
    // Said to be signed only by the firm, never asked for the investor's signature field, and never saved as the
    // agreement investors sign: the firm signs it from the editor (the walk follows that to the finished PDF).
    saves: false,
    summary: [/No signature line for the investor was found: this document is signed only by your firm, and no investor signs it\./, /Your firm’s 2 signature lines are on page 1\./, /The agreement investors sign during onboarding is a separate upload\./],
    notSaid: [/add a signature field for the investor/i, /Your firm’s signature line was found/],
    todo: /^No signature line for the investor was found in this agreement: it is signed only by your firm, so it cannot be the agreement investors sign during onboarding\. Use “Sign it for your firm”\.$/,
    html: pg(`<h3 style="text-align:center">SIGNATURE PAGE</h3>${EXECUTED}
${firmBlock('GENERAL PARTNER:', 'HARROWGATE MILL PARTNERS GP, LLC', 'Odette Varga', 'Manager', firmSig())}
${firmBlock('CLASS B PARTNER:', 'HARROWGATE MILL CARRY VEHICLE, LLC', 'Odette Varga', 'Manager', firmSig())}`)
  },
  // An agreement page with nothing to complete but the investor's signature block under plain words of signing.
  // Guard: the three fields exactly as the reader gives them today; the walk on this page passes every stage.
  investorBlock: {
    guard: true,
    walk: true,
    saves: true,
    marks: 0,
    read: { investorPages: [1], firmPages: [] },
    summary: [/\b0 tick boxes, 2 blanks and 1 signature line got a field, each on a place the agreement prints\./],
    notSaid: [/places? for initials/],
    html: pg(`<h3 style="text-align:center">SIGNATURE PAGE</h3>${WITNESS}${investorBlock({ review: false, other: false })}`)
  },

  /* ---------- the places of a printed form: ruled cells and their captions ---------- */
  // A row of four ruled cells 10 to 11 pt tall with a narrow gap between them, each with a caption in small capitals
  // just above it and no colon. Each gets a text field named by its caption, unmarked, inside its cell.
  cellShallow: {
    html: pg(`<h3>SECTION 2. EMPLOYMENT AND FUNDS</h3><p>Write in capital letters, one answer to a box.</p>
${capCell(72, 190, 144, 10.5, 'EMPLOYER', 7, capText('EMPLOYER', { kinds: ['other', 'text'] }))}
${capCell(222, 190, 120, 10.5, 'OCCUPATION', 7, capText('OCCUPATION', { kinds: ['other', 'text'] }))}
${capCell(348, 190, 110, 11, 'NATURE OF BUSINESS', 7, capText('NATURE OF BUSINESS', { kinds: ['other', 'text'] }))}
${capCell(464, 190, 76, 11, 'SOURCE OF FUNDS', 7, capText('SOURCE OF FUNDS', { kinds: ['other', 'text'] }))}`)
  },
  // Cells captioned with known kinds, and two whose captions are of no known kind: one says it applies only in some
  // cases, one prints the word for required. Every field carries its caption's own words (label rule 1), with its kind
  // in kind (the portal's kind word: every part of an address is of the kind address, told apart by what it is filled
  // in with); optional unless the caption says required; filled in from onboarding only where the caption is the
  // kind's plain word for the investor (label rule 3).
  cellCaptionKinds: {
    html: pg(`<h3>SECTION 1. THE SUBSCRIBER</h3><p>Complete every box that applies to the Subscriber.</p>
${capCell(72, 180, 180, 18, 'City', 7.5, capText('City', { key: 'city', kinds: ['address'] }))}
${capCell(258, 180, 120, 18, 'State', 7.5, capText('State', { key: 'state', kinds: ['address'] }))}
${capCell(384, 180, 156, 18, 'Postal code', 7.5, capText('Postal code', { key: 'zip', kinds: ['address'] }))}
${capCell(72, 222, 228, 18, 'Telephone', 7.5, capText('Telephone', { key: 'phone', kinds: ['phone'] }))}
${capCell(306, 222, 234, 18, 'Email', 7.5, capText('Email', { key: 'email', kinds: ['email'] }))}
${capCell(72, 264, 228, 18, 'Date of birth', 7.5, capText('Date of birth'))}
${capCell(306, 264, 234, 18, 'Tax identification number', 7.5, capText('Tax identification number', { kinds: ['taxId'] }))}
${capCell(72, 306, 228, 18, 'Employer, if applicable', 7.5, capText('Employer', { kinds: ['other', 'text'] }))}
${capCell(306, 306, 234, 18, 'Country of citizenship (required)', 7.5, capText('Country of citizenship', { required: true, kinds: ['other', 'text'] }))}`)
  },
  // A cell under a caption of two lines, a cell under a caption of three lines, one caption centred over two cells of
  // a row, and a section heading in a larger bold size directly above a caption. Each label is all the caption's lines
  // joined; the two cells under one caption both take it; the section heading is in no label.
  cellCaptionLines: {
    html: pg(`<h3>ACCOUNT DETAILS</h3><p>Please complete the boxes below.</p>
${at(72, 160, 11, '<b>SECTION 3. THE ACCOUNT</b>')}
${capCell(72, 184, 468, 18, 'Account nickname', 7.5, capText('Account nickname'))}
${capCell(72, 250, 220, 18, 'Bank or institution that<br>keeps the account', 7.5, capText('Bank or institution that keeps the account'))}
${capCell(310, 250, 100, 18, 'Reason for<br>opening the<br>account', 7.5, capText('Reason for opening the account'))}
${at(72, capTop(312, 7.5, 1), 7.5, 'Country and region of tax residence', 'width:322pt;text-align:center')}
${cellAt(72, 312, 158, 18, capText('Country and region of tax residence'))}${cellAt(236, 312, 158, 18, capText('Country and region of tax residence'))}`)
  },
  // Three rows of captioned cells stacked so tightly that the caption of the next row sits right under the cell above.
  // Every cell takes the caption over it, never the caption of the row below, and none becomes a signature.
  cellStackedRows: {
    html: pg(`<h3>SECTION 4. WORK AND INCOME</h3><p>One answer to a box.</p>
${[['Employer', 'Position held'], ['Years with employer', 'Nature of business'], ['Annual income band', 'Source of funds']]
      .map(([a, b], i) => {
        const top = 190 + i * 23.5;
        return capCell(72, top, 228, 14, a, 7.5, capText(a)) + capCell(306, top, 234, 14, b, 7.5, capText(b));
      })
      .join('\n')}`)
  },
  // A full-width cell whose caption stands 28 pt above it at the cell's left edge, with a block of tick boxes filling
  // the right column in between. The cell is named by that caption; each tick box has its own words.
  cellCaptionLeftColumn: {
    html: pg(`<h3>SECTION 5. INVESTMENT AIMS</h3><p>Describe the aims of the investment and tick each that applies.</p>
${at(73.5, 160, 7.5, 'Investment aims in your own words')}
${at(330, 164, 9, `${box({ label: 'Growth', review: false })}Growth`)}${at(430, 164, 9, `${box({ label: 'Income', review: false })}Income`)}
${at(330, 177, 9, `${box({ label: 'Capital preservation', review: false })}Capital preservation`)}${at(450, 177, 9, `${box({ label: 'Speculation', review: false })}Speculation`)}
${cellAt(72, 196, 468, 22, capText('Investment aims in your own words'))}`)
  },
  // The last body line of page 1 is a label ending in a colon with no blank after it; page 2 opens, under a running
  // header, with an empty cell that has no caption. The cell is named by the label of page 1; the running header is in
  // no label.
  cellAcrossPage: {
    html: `${pg(`<h3>SECTION 6. NOTICES</h3><p>The Fund sends notices to the address the Subscriber gives in Section 1. A Subscriber who wants notices sent in another way, or to another person, writes its instructions in the box that follows.</p>
<p>Instructions given here stay in force until the Subscriber changes them in writing.</p>
${at(72, 680, 12, 'Special instructions for the delivery of notices:')}`)}
${pg(`${at(72, 40, 8, 'Investor Questionnaire (continued)')}
${cellAt(72, 80, 468, 48, inv('text', { fillIn: true, label: 'Special instructions for the delivery of notices', key: '', required: false, other: false }))}
<p style="margin-top:80pt">The Subscriber confirms that the answers given in this questionnaire are complete and true.</p>`)}`
  },
  // A row of a signature cell with a small printed sign-here mark at its left edge, a date cell and a text cell, each
  // captioned above. The marked cell is a signature, the date cell a date, the text cell a text field; the mark names
  // no neighbour.
  cellSignHere: {
    read: { investorPages: [1] },
    html: pg(`<h3 style="text-align:center">SIGNATURE</h3>${WITNESS}
${at(73.5, capTop(240, 7.5, 1), 7.5, 'Signature of Subscriber')}${cellAt(72, 240, 228, 26, inv('signature', { label: 'Signature of Subscriber', required: true, other: false }), at(2.5, 14, 8, 'X'))}
${capCell(306, 240, 94, 26, 'Date', 7.5, inv('date', { label: 'Date', required: true, other: false }))}
${capCell(406, 240, 134, 26, 'Account number', 7.5, capText('Account number'))}`)
  },
  // A run of underscores ending a caption row, about 0.8 pt above the top edge of a wide cell below it; on the same
  // page a run of underscores with its own underline of the same extent. The blank and the cell each have a field;
  // the underlined run is one blank.
  underscoresOverRule: {
    html: pg(`<h3>SECTION 7. STATEMENTS</h3><p>Statements are sent by post unless the Subscriber gives other instructions.</p>
${at(72, 170, 9, 'Instructions for mailing statements')}${at(330, 170, 9, `Account reference ${blank(inv('text', { fillIn: true, label: 'Account reference', key: '', required: true, other: false }), U(30))}`)}
${cellAt(72, 180.1, 468, 30, capText('Instructions for mailing statements'))}
${at(72, 250, 11, `Bank reference: <u>${blank(inv('text', { fillIn: true, label: 'Bank reference', key: '', required: true, other: false }), U(20))}</u>`)}`)
  },
  // Guard: an ordinary table of figures with empty cells among cells with words, an empty cell under a price range, an
  // empty cell under a bulleted list, a grid with a header row, and a column of empty cells each to the right of a
  // figure (an amount, a count). No field anywhere on the page, and no page is named as left without a field.
  tableGuard: {
    guard: true,
    read: { left: [] },
    html: pg(`<h3>SCHEDULE B. THE OFFERING IN FIGURES</h3><p>The tables below are for information only.</p>
<table class="t"><tr><td>Year</td><td>Units issued</td><td>Price per unit</td><td>Notes</td></tr><tr><td>2023</td><td>1,200</td><td>$10.00</td><td>First close</td></tr><tr><td>2024</td><td></td><td>$10.50</td><td>Second close</td></tr><tr><td></td><td>2,450</td><td>$11.00</td><td>Final close</td></tr><tr><td>2026</td><td>Not yet set</td><td></td><td>To be decided</td></tr></table>
<table class="t"><tr><td>$0 to $99,999</td><td>$100,000 to $499,999</td><td>$500,000 and above</td></tr><tr><td></td><td></td><td></td></tr></table>
<table class="t"><tr><td><ul><li>Quarterly reports</li><li>Annual audited statements</li></ul></td><td>Sent by e-mail</td></tr><tr><td></td><td></td></tr></table>
<table class="t"><tr><td>Date</td><td>Description</td><td>Amount</td></tr><tr><td></td><td></td><td></td></tr><tr><td></td><td></td><td></td></tr><tr><td></td><td></td><td></td></tr></table>
<table class="t"><tr><td>Class A</td><td>$10.00</td><td></td></tr><tr><td>Class B</td><td>1,200</td><td></td></tr><tr><td>Class C</td><td>$12.50</td><td></td></tr></table>`)
  },
  // A drawn square 36 pt high for initials beside a paragraph, and a box 58 pt high captioned for a seal. Each field
  // fills its box to within 1.5 pt on every side.
  tallBox: {
    html: pg(`<h3>SECTION 8. CONFIRMATIONS</h3>
${at(72, 150, 11, 'I confirm that I have read the section on risks in the<br>memorandum and kept a copy of it for my records.<br>I initial the box to the right to say so.', 'white-space:normal;width:360pt')}
${at(471.5, capTop(150, 7.5, 1), 7.5, 'Initials')}<div data-k="box" data-x='${attr({ type: 'initials', role: 'investor', fillIn: true, label: 'Initials', required: true, other: false, fill: 1.5 })}' style="position:absolute;left:470pt;top:150pt;width:36pt;height:36pt;border:.75pt solid #000;box-sizing:border-box"></div>
${at(73.5, capTop(262, 7.5, 1), 7.5, 'Seal of the Subscriber, if any')}<div data-k="box" data-x='${attr({ type: 'text', role: 'investor', fillIn: true, label: 'Seal of the Subscriber', key: '', required: false, other: false, fill: 1.5 })}' style="position:absolute;left:72pt;top:262pt;width:160pt;height:58pt;border:.75pt solid #000;box-sizing:border-box"></div>`)
  },
  // A row of three captioned cells and a fourth cell of the same row with no caption. Three fields, none on the fourth
  // cell; the reading names the page as one with a printed place left without a field, and the summary says so.
  leftSaid: {
    read: { left: [1] },
    summary: [/Not every printed place got a field/],
    html: pg(`<h3>SECTION 9. BANK DETAILS</h3><p>Distributions are paid to the account given here.</p>
${capCell(72, 190, 108, 18, 'Bank', 7.5, capText('Bank'))}${capCell(186, 190, 114, 18, 'Branch', 7.5, capText('Branch'))}${capCell(306, 190, 114, 18, 'Account type', 7.5, capText('Account type'))}${cellAt(426, 190, 114, 18, null)}`)
  },
  // A cell whose caption contains an angle-bracket tag with an event attribute. One text field whose label is the
  // caption as plain characters; in the editor nothing printed on the page becomes an element or runs.
  cellCaptionMarkup: {
    inert: true,
    html: pg(`<h3>SECTION 10. REFERENCE</h3><p>Give the reference printed on your welcome letter.</p>
${capCell(72, 190, 300, 18, '&lt;img src=x onerror="window.__pwn=2"&gt; ref', 7.5, capText('<img src=x onerror="window.__pwn=2"> ref'))}`)
  },
  // Tick boxes in three columns whose rows do not share baselines (the middle column is set 4 pt higher in a smaller
  // size), and one box whose words are in another size. Every box is a tick box with its own words, none marked.
  boxColumns: {
    marks: 0,
    html: pg(`<h3>SECTION 11. SOURCE OF THE MONEY INVESTED</h3><p>Tick every source that applies.</p>
${['Savings', 'Salary', 'Gift'].map((l, i) => at(72, 170 + i * 16, 10, `${glyph(l)}${l}`)).join('')}
${['Inheritance', 'Sale of a business', 'Pension'].map((l, i) => at(230, 166 + i * 16, 8, `${glyph(l)}${l}`)).join('')}
${['Real estate', 'Investments'].map((l, i) => at(400, 170 + i * 16, 10, `${glyph(l)}${l}`)).join('')}${at(400, 202, 10, `${glyph('Other assets')}<span style="font-size:7.5pt">Other assets</span>`)}`)
  },
  // A blank after a currency sign with the words that name the amount right after it on the line; two blanks ending
  // an indented line directly after a colon; a short rule with a small caption centred under it and nothing else
  // under it. An amount field with no currency sign written again, two text fields named by the last clause before
  // the colon, a text field named by the caption under the rule; none marked.
  sureBlanks: {
    marks: 0,
    html: pg(`<h3>SECTION 12. THE SUBSCRIPTION</h3>
<p>The Subscriber will pay $${blank(inv('text', { fillIn: true, label: 'Commitment amount', key: 'amount', required: false, other: false, review: false }), U(16))} subscription amount by wire within five business days of acceptance.</p>
<p class="ind">If the account holds two classes, give the units in each: ${blank(capText('give the units in each'), U(8))}&nbsp;&nbsp;&nbsp;${blank(capText('give the units in each'), U(8))}</p>
<div style="margin-top:40pt;width:1.8in;text-align:center">${rule(capText('Country of tax residence', { required: true }), '1.8in')}<br><span class="cap">Country of tax residence</span></div>`)
  },
  // Two sections divided by full-width rules: the first is headed as applying only in some cases and holds three
  // captioned cells, one of whose captions prints the word for required; the second is for every investor and holds a
  // captioned cell whose caption prints the word for required. Every cell of the first section is optional, the one
  // with the required caption included; the cell of the second section is required.
  requiredInSection: {
    html: pg(`${sectionRule(110)}${at(72, 118, 11, '<b>SECTION 13. ONLY FOR ACCOUNTS HELD IN A FOREIGN CURRENCY</b>')}
${capCell(72, 160, 150, 18, 'Currency of the account (required)', 7.5, capText('Currency of the account'))}
${capCell(228, 160, 150, 18, 'Exchange rate source', 7.5, capText('Exchange rate source'))}
${capCell(384, 160, 156, 18, 'Settlement instructions', 7.5, capText('Settlement instructions'))}
${sectionRule(200)}${at(72, 208, 11, '<b>SECTION 14. EVERY INVESTOR</b>')}
${capCell(72, 250, 300, 18, 'Primary purpose of the investment (required)', 7.5, capText('Primary purpose of the investment', { required: true }))}`)
  },

  /* ---------- who completes a place ---------- */
  // A cell whose caption, in capitals, names a second investor; 40 pt below it a tick box and a labelled blank; a
  // second investor's tax-number cell and date-of-birth cell; a cell whose caption contains a term for entities; a tick
  // box and a blank after that. The captioned cells are the co-investor's (the tax number a text field of the
  // tax-number kind and never a signature, the date of birth a text field and never a signing date); the tick boxes
  // and blanks that follow are the investor's, for every kind of investor. (The captions stand in the cell to the
  // left of their own cell, so the cells are read before plan 06; what is measured is that a caption which names its
  // own place is not a heading.)
  captionNotHeading: {
    summary: [/\bplaces? on page 1 (is|are) for a co-investor\./],
    html: pg(`<h3>SECTION 2. ACCOUNT HOLDERS</h3><p>Complete one row for each holder of the account.</p>
<table class="grid"><tr><td>JOINT INVESTOR'S OCCUPATION</td>${gcell(co('text', { label: "JOINT INVESTOR'S OCCUPATION", key: '', required: false }))}</tr></table>
<p style="margin-top:40pt">${box({ label: 'Send statements by post', forType: '', review: false })}Send statements by post</p>
<p>Preferred language: ${blank(inv('text', { fillIn: true, label: 'Preferred language', key: '', required: true, forType: '', other: false }), U(24))}</p>
<table class="grid"><tr><td>JOINT INVESTOR TAX ID NUMBER</td>${gcell(co('text', { label: 'JOINT INVESTOR TAX ID NUMBER', key: '', required: false, kinds: ['taxId'] }))}</tr>
<tr><td>JOINT INVESTOR DATE OF BIRTH</td>${gcell(co('text', { label: 'JOINT INVESTOR DATE OF BIRTH', key: '', required: false }))}</tr>
<tr><td>Registration number of the company or other entity, if any</td>${gcell(inv('text', { label: 'Registration number of the company or other entity', key: '', required: false, other: false }))}</tr></table>
<p style="margin-top:14pt">${box({ label: 'Paper copies requested', forType: '', review: false })}Paper copies requested</p>
<p>Number of copies: ${blank(inv('text', { fillIn: true, label: 'Number of copies', key: '', required: true, forType: '', other: false }), U(12))}</p>`)
  },
  // Three sections divided by full-width rules: the investor's, then one whose heading says an adviser completes it
  // (cells for a firm name, a phone, an email, a city; a signature cell with a date cell on the same row), then the
  // investor's again. The adviser's section continues at the top of page 2 under the same running heading before a new
  // section begins. Every place of the adviser's section, on both pages, is somebody else's (Adviser), optional,
  // unmarked, not filled in from onboarding, with its own words; the investor's sections are unchanged.
  otherSection: {
    read: { investorPages: [2], otherPages: [1, 2] },
    html: `${pg(`<h3>SECTION 1. THE SUBSCRIBER</h3><p>Occupation: ${blank(inv('text', { fillIn: true, label: 'Occupation', key: '', required: true, other: false }), U(40))}</p>
<hr class="secrule"><p><b>SECTION 2. TO BE COMPLETED BY THE FINANCIAL ADVISER</b></p><p>The adviser who introduced the Subscriber completes this section.</p>
<table class="grid"><tr><td>Firm name</td>${gcell(else_('text', 'Adviser', { label: 'Firm name' }))}</tr><tr><td>Telephone</td>${gcell(else_('text', 'Adviser', { label: 'Telephone' }))}</tr>
<tr><td>Email</td>${gcell(else_('text', 'Adviser', { label: 'Email' }))}</tr><tr><td>City</td>${gcell(else_('text', 'Adviser', { label: 'City' }))}</tr></table>`)}
${pg(`<p class="run"><b>SECTION 2. TO BE COMPLETED BY THE FINANCIAL ADVISER (continued)</b></p>
<table class="grid"><tr><td style="width:24%">Signature of adviser</td>${gcell(else_('signature', 'Adviser', { label: 'Signature of adviser' }))}<td style="width:12%">Date</td>${gcell(else_('date', 'Adviser', { label: 'Date' }))}</tr></table>
<hr class="secrule"><p><b>SECTION 3. CONFIRMATION BY THE SUBSCRIBER</b></p><p>Country of residence: ${blank(inv('text', { fillIn: true, label: 'Country of residence', key: '', required: true, other: false }), U(30))}</p>
${WITNESS}${investorBlock({ review: false, other: false })}`)}`
  },
  // Two lettered lists of short initials blanks, the first under a lead-in sentence of more than twelve words ending in
  // a colon that says it is for individuals, the second under one for entities; above both an instruction to initial
  // the ones that apply, phrased with a synonym of "applicable"; one item's letter printed without its bracket. Every
  // blank is an initials field, optional, labelled by its item's own printed mark; the first list for individuals
  // only, the second for entities only; the item with the misprinted letter is an initials field like its neighbours.
  initialsLists: {
    summary: [/\b0 tick boxes, 0 blanks, 0 signature lines and 7 places for initials got a field, each on a place the agreement prints\./],
    html: pg(`<h3>SECTION 4. QUALIFYING STATUS</h3><p>Please initial each statement below that is appropriate to the Subscriber.</p>
<p>If the Subscriber is a natural person, it qualifies to invest in the Fund for the reason or reasons initialled here:</p>
<p class="ind">(a) ${blank(ini('(a)', 'person'), U(7))} its own assets, less what it owes, are well above the level the offering sets.</p>
<p class="ind">(b) ${blank(ini('(b)', 'person'), U(7))} its yearly earnings have been above the level the offering sets for two years.</p>
<p class="ind">c ${blank(ini('c', 'person'), U(7))} it holds a professional licence the offering accepts.</p>
<p class="ind">(d) ${blank(ini('(d)', 'person'), U(7))} it is a member of the investment committee of the Fund.</p>
<p>If the Subscriber is a company, partnership or other entity, it qualifies to invest in the Fund for the reason or reasons initialled here:</p>
<p class="ind">(a) ${blank(ini('(a)', 'entity'), U(7))} every one of its owners would qualify on their own.</p>
<p class="ind">(b) ${blank(ini('(b)', 'entity'), U(7))} its assets are well above the level the offering sets.</p>
<p class="ind">(c) ${blank(ini('(c)', 'entity'), U(7))} it is a bank, an insurer or a registered fund.</p>`)
  },
  // Guard: a list whose instruction asks for initials on every item, and a page foot asking for initials on every page.
  // Required, for every investor, as the unchanged reader gives them.
  initialsRequired: {
    guard: true,
    html: pg(`<h3>SECTION 5. ACKNOWLEDGEMENTS</h3><p>Initial each statement below.</p>
<p>${blank(ini('', '', { required: true }), U(7))} I have read the memorandum and its risk factors.</p>
<p>${blank(ini('', '', { required: true }), U(7))} I understand that the units cannot be sold freely.</p>
<p>${blank(ini('', '', { required: true }), U(7))} I can bear the loss of the whole investment.</p>
<div class="foot">Subscriber's Initials (every page): ${blank(ini('', '', { required: true }), U(10))}</div>`)
  },
  // An investor signature block, then a last row with a signature cell and a date cell under a caption that carries
  // terms of acceptance and names a dealer. Both places are somebody else's and marked for review, optional; the
  // reading records no signature line of the firm and the investor's on page 1.
  acceptanceOtherParty: {
    read: { investorPages: [1], firmPages: [] },
    summary: [/A signature place on page 1 carries words of acceptance but names another party, so it is marked Review/],
    notSaid: [/Your firm’s signature line was found/],
    html: pg(`<h3 style="text-align:center">SIGNATURE PAGE</h3>${WITNESS}${investorBlock({ review: false, other: false })}
<p class="hd"><b>ACCEPTED ON BEHALF OF THE FUND BY ITS PLACEMENT DEALER:</b></p>
<table class="grid"><tr><td style="width:18%">Signature</td>${gcell(else_('signature', true, { label: 'Signature', review: true }))}<td style="width:12%">Date</td>${gcell(else_('date', true, { label: 'Date', review: true }))}</tr></table>`)
  },

  // Two shallow ruled cells side by side, each with its caption in small capitals just above it: one names a second
  // investor, one a term for entities. Under them, in the left column, a tick box and a labelled blank. A caption that
  // stands right over the cell it names speaks for that cell only, so the tick box and the blank are the investor's,
  // for every kind of investor. Each cell is named by its caption (label rule 1): the second investor's tax number is
  // the co-investor's, a text field of the tax-number kind; the entity's registration number is the investor's, for
  // every kind of investor, optional.
  captionOverCell: {
    html: pg(`<h3>SECTION 2. ACCOUNT HOLDERS</h3><p>Write one answer to a box.</p>
${at(73.5, capTop(200, 7, 1), 7, 'JOINT INVESTOR TAX ID NUMBER')}${cellAt(72, 200, 228, 10.5, co('text', { fillIn: true, label: 'JOINT INVESTOR TAX ID NUMBER', key: '', required: false, review: false, kinds: ['taxId'] }))}
${at(307.5, capTop(200, 7, 1), 7, 'ENTITY REGISTRATION NUMBER')}${cellAt(306, 200, 234, 10.5, capText('ENTITY REGISTRATION NUMBER', { forType: '' }))}
${at(72, 244, 10, `${glyph('Send statements by post', { forType: '' })}Send statements by post`)}
${at(72, 272, 10, `Preferred language: ${blank(inv('text', { fillIn: true, label: 'Preferred language', key: '', required: true, forType: '', other: false, review: false }), U(24))}`)}`)
  },
  // A section a custodian completes runs to the foot of page 1 and goes on at the top of page 2 with no heading of its
  // own there, down to the investor's heading; at the end of page 2, on one printed row, a signature line whose label
  // names the custodian and a date. The places of the section on both pages, and the date on the custodian's row, are
  // somebody else's (Custodian); the investor's places are unchanged.
  otherRowCarried: {
    read: { investorPages: [2], otherPages: [1, 2] },
    html: `${pg(`<h3>SECTION 5. THE SUBSCRIBER</h3><p>Occupation: ${blank(inv('text', { fillIn: true, label: 'Occupation', key: '', required: true, other: false }), U(40))}</p>
<p class="hd"><b>SECTION 6. TO BE COMPLETED BY THE CUSTODIAN</b></p><p>The custodian that holds the account for the Subscriber completes this section and the top of the next page.</p>
<p>Name of firm: ${blank(else_('text', 'Custodian', { label: 'Name of firm' }), U(36))}</p>
<p>Branch office: ${blank(else_('text', 'Custodian', { label: 'Branch office' }), U(36))}</p>`)}
${pg(`<p>Account number: ${blank(else_('text', 'Custodian', { label: 'Account number' }), U(30))}</p>
<p>Branch telephone: ${blank(else_('text', 'Custodian', { label: 'Branch telephone' }), U(26))}</p>
${WITNESS}${investorBlock({ review: false, other: false })}
<p class="gap">Signature of custodian: ${blank(else_('signature', 'Custodian', { label: 'Signature of custodian' }), U(26))} Date: ${blank(else_('date', 'Custodian', { label: 'Date' }), U(16))}</p>`)}`
  },

  /* ---------- labels ---------- */
  // An investor's information page of labelled blanks. Plain labels for the investor, written as the pinned check
  // pages write them, keep the portal's standard label for their kind and their filling in from onboarding. Labels
  // that say more (which phone, which address, an alternate email, another person) carry their own printed text,
  // colon removed, keep their kind in kind, and are never filled in from onboarding. Every label on these pages is the
  // printed words as the pinned pages already read them: a remark in brackets or after ", if" is not part of a label
  // (the page grid pins "Name of beneficial owner" for "Name of beneficial owner, if different from the Subscriber").
  qualifiedLabels: {
    html: pg(`<h3>INVESTOR INFORMATION</h3>
<p>Name of Subscriber: ${blank(inv('text', { fillIn: true, label: 'Investor name', key: 'investorName', required: true, other: false }), U(40))}</p>
<p>Address: ${blank(inv('text', { fillIn: true, label: 'Address', key: 'street', required: true, other: false }), U(46))}</p>
<p>City: ${blank(inv('text', { fillIn: true, label: 'City', key: 'city', required: true, other: false }), U(18))} State: ${blank(inv('text', { fillIn: true, label: 'State', key: 'state', required: true, other: false }), U(8))} Zip: ${blank(inv('text', { fillIn: true, label: 'ZIP code', key: 'zip', required: true, other: false }), U(10))}</p>
<p>Email: ${blank(inv('text', { fillIn: true, label: 'Email', key: 'email', required: true, other: false }), U(36))}</p>
<p>Telephone: ${blank(inv('text', { fillIn: true, label: 'Phone', key: 'phone', required: true, other: false }), U(30))}</p>
<p>Taxpayer Identification No.: ${blank(inv('text', { fillIn: true, label: 'Taxpayer ID', key: '', required: true, other: false }), U(24))}</p>
<p>Business telephone: ${blank(inv('text', { fillIn: true, label: 'Business telephone', key: '', other: false, kinds: ['phone'] }), U(26))}</p>
<p>Mailing address (if different): ${blank(inv('text', { fillIn: true, label: 'Mailing address', key: '', other: false, kinds: ['address'] }), U(30))}</p>
<p>Alternate email: ${blank(inv('text', { fillIn: true, label: 'Alternate email', key: '', other: false, kinds: ['email'] }), U(32))}</p>
<p>Name of the account's trading contact: ${blank(inv('text', { fillIn: true, label: "Name of the account's trading contact", key: '', other: false }), U(30))}</p>
<p>Previous address: ${blank(inv('text', { fillIn: true, label: 'Previous address', key: '', other: false, kinds: ['address'] }), U(36))}</p>`)
  },

  /* ---------- a signature page the PDF does not contain ---------- */
  // Two pages of prose that speak of a signature page and of a signature block attached to the agreement, with no place
  // of any kind printed. No field, and no investor signature line read. (The summary's sentence for this case is fixed
  // in a later plan, which adds its pattern here.)
  // Blocks of captioned cells. A street address that prints the word for required, with city, state and postal code
  // cells under it: the parts are required and filled in from onboarding as the street is. An alternate address under
  // it, if applicable, with its own parts: all optional, none filled in. A cell captioned for the custodian's name and
  // the mailing address under it, above a section headed as completed by the custodian: the two cells are the
  // investor's (the form marks off what the custodian completes), the address is not filled in from the investor's
  // onboarding; the cell in the custodian's section is the custodian's. A ruled row of a second investor's signature
  // and a date: both the co-investor's. A ruled row of a representative's signature, a cell for the investor's state
  // of residence and a date: all the representative's. A ruled row of words of acceptance that name a placement dealer
  // and a date: both in doubt, marked.
  cellBlocks: {
    html: pg(`${at(72, 70, 11, '<b>SECTION 1. THE SUBSCRIBER</b>')}
${capCell(72, 110, 468, 14, 'Street address (required)', 7.5, capText('Street address', { key: 'street', required: true, kinds: ['address'] }))}
${capCell(72, 140, 228, 14, 'City', 7.5, capText('City', { key: 'city', required: true, kinds: ['address'] }))}${capCell(306, 140, 110, 14, 'State', 7.5, capText('State', { key: 'state', required: true, kinds: ['address'] }))}${capCell(422, 140, 118, 14, 'Postal code', 7.5, capText('Postal code', { key: 'zip', required: true, kinds: ['address'] }))}
${capCell(72, 180, 468, 14, 'Alternate mailing address, if applicable', 7.5, capText('Alternate mailing address', { kinds: ['address'] }))}
${capCell(72, 210, 228, 14, 'City', 7.5, capText('City', { kinds: ['address'] }))}${capCell(306, 210, 110, 14, 'State', 7.5, capText('State', { kinds: ['address'] }))}${capCell(422, 210, 118, 14, 'Postal code', 7.5, capText('Postal code', { kinds: ['address'] }))}
${capCell(72, 255, 468, 14, 'NAME OF CUSTODIAN', 7.5, capText('NAME OF CUSTODIAN'))}
${capCell(72, 285, 468, 14, 'MAILING ADDRESS', 7.5, capText('MAILING ADDRESS', { kinds: ['address'] }))}
${at(72, 318, 8, '<b>TO BE COMPLETED BY THE CUSTODIAN</b>')}
${capCell(72, 342, 228, 14, 'CUSTODIAN ACCOUNT NUMBER', 7.5, else_('text', 'Custodian', { label: 'CUSTODIAN ACCOUNT NUMBER' }))}
${capCell(72, 400, 300, 14, 'Signature of joint investor (required)', 7.5, co('signature', { label: 'Signature of joint investor', required: true, review: false }))}${capCell(378, 400, 162, 14, 'Date (required)', 7.5, co('date', { label: 'Date', review: false }))}
${capCell(72, 450, 200, 14, 'Signature of registered representative', 7.5, else_('signature', 'Representative', { label: 'Signature of registered representative' }))}${capCell(278, 450, 150, 14, 'Investor state of residence', 7.5, else_('text', 'Representative', { label: 'Investor state of residence' }))}${capCell(434, 450, 106, 14, 'Date', 7.5, else_('date', 'Representative', { label: 'Date' }))}
${capCell(72, 510, 360, 14, 'ACCEPTANCE BY THE PLACEMENT DEALER', 7.5, else_('signature', 'Broker-dealer', { label: 'ACCEPTANCE BY THE PLACEMENT DEALER', review: true }))}${capCell(438, 510, 102, 14, 'DATE', 7.5, else_('date', 'Broker-dealer', { label: 'DATE', review: true }))}`)
  },
  // A blank that belongs to a tick box's choice: "Other: ____" after the last box of a row, and a blank closing the
  // indented line under a box's statement. Both optional (completed only when the box is ticked), unmarked. Initials
  // opening a statement the investor may elect ("if I choose this option") are optional; initials under an instruction
  // to initial every statement stay required. A section that is one of the alternatives a line above asks the investor
  // to choose between: its cell is optional although its caption prints the word for required.
  choiceBlanks: {
    html: pg(`${at(72, 80, 10, 'Form of account (choose one):')}
${at(72, 96, 10, `${glyph('Individual')}Individual&nbsp;&nbsp;&nbsp;${glyph('Company')}Company&nbsp;&nbsp;&nbsp;${glyph('Other')}Other: ${blank(inv('text', { fillIn: true, label: 'Other', key: '', required: false, other: false, review: false }), U(20))}`)}
${at(72, 126, 10, `${glyph('Family account of an employee of the manager')}Family account of an employee of the manager`)}
${at(96, 139, 10, `Name of the relative: ${blank(inv('text', { fillIn: true, label: 'Name of the relative', key: '', required: false, other: false, review: false }), U(24))}`)}
${at(72, 180, 10, '<b>ELECTRONIC STATEMENTS (insert your initials on the line)</b>')}
${at(72, 196, 10, `${blank(inv('initials', { fillIn: true, required: false, review: false, other: false }), U(6))}&nbsp;&nbsp;I ask for statements by e-mail instead of by post, if I choose this option.`)}
${at(72, 236, 10, '<b>CONFIRMATIONS (initial each statement)</b>')}
${at(72, 252, 10, `${blank(inv('initials', { fillIn: true, required: true, review: false, other: false }), U(6))}&nbsp;&nbsp;I have read the section on risks in the memorandum.`)}
${at(72, 296, 10, '<b>ACCOUNT TYPE (choose Account Type A or Account Type B):</b>')}
${sectionRule(314)}${at(72, 322, 10, 'Account Type B - for accounts held through a trust')}
${capCell(72, 360, 300, 14, 'Trust registration number (required)', 7.5, capText('Trust registration number'))}`)
  },
  /* ---------- blocks as the unit of person (Phase 01.4 plan 33: the meaning layer, D-30, ANY-02) ---------- */
  // A joint subscribers' block: the first subscriber's and the joint subscriber's signature and printed name, and one
  // date. Every place is the investor's (D-30): nothing is kept apart for a second signer.
  blockJoint: {
    read: { investorPages: [1], firmPages: [] },
    html: pg(`<h3 style="text-align:center">SIGNATURE PAGE</h3>${WITNESS}
<p class="hd"><b>JOINT SUBSCRIBERS</b></p>
<p>Signature of first subscriber: ${blank(inv('signature', { other: false }), U30)}</p>
<p>Print name: ${blank(inv('name', { other: false }), U28)}</p>
<p>Signature of joint subscriber: ${blank(inv('signature', { other: false }), U30)}</p>
<p>Print name of joint subscriber: ${blank(inv('name', { other: false }), U28)}</p>
<p>Date: ${blank(inv('date', { other: false }), U28)}</p>`)
  },
  // An individual's block and, under it, a block for entities only: the entity's places are the investor's, for
  // entities only; the individual's for persons only.
  blockEntityOnly: {
    read: { investorPages: [1], firmPages: [] },
    html: pg(`<h3 style="text-align:center">SIGNATURE PAGE</h3>${WITNESS}
<p class="hd"><b>IF THE SUBSCRIBER IS AN INDIVIDUAL:</b></p>
<p>Signature: ${blank(inv('signature', { forType: 'person', other: false }), U30)}</p>
<p>Date: ${blank(inv('date', { forType: 'person', other: false }), U28)}</p>
<p class="hd"><b>IF THE SUBSCRIBER IS AN ENTITY:</b></p>
<p>By: ${blank(inv('signature', { forType: 'entity', other: false }), U30)}</p>
<p>Name: ${blank(inv('name', { forType: 'entity', other: false }), U28)}</p>
<p>Title: ${blank(inv('text', { forType: 'entity', label: 'Title', other: false }), U28)}</p>
<p>Date: ${blank(inv('date', { forType: 'entity', other: false }), U28)}</p>`)
  },
  // The investor's block, then a block the custodian completes: its places are the investor's (D-30), optional.
  blockCustodian: {
    read: { investorPages: [1], firmPages: [] },
    html: pg(`<h3 style="text-align:center">SIGNATURE PAGE</h3>${WITNESS}${investorBlock({ other: false })}
<p class="hd"><b>TO BE COMPLETED BY THE CUSTODIAN</b></p>
<p>Name of custodian: ${blank(inv('text', { other: false }), U(36))}</p>
<p>Authorized signature of custodian: ${blank(inv('signature', { other: false }), U30)}</p>
<p>Date: ${blank(inv('date', { other: false }), U28)}</p>`)
  },
  // The investor's block, then the fund's acceptance: "By", name, title and date under the acceptance heading are the
  // sponsor's, the signature required.
  blockAcceptance: {
    read: { investorPages: [1], firmPages: [1] },
    html: pg(`<h3 style="text-align:center">SIGNATURE PAGE</h3>${WITNESS}${investorBlock({ other: false })}
<p class="hd"><b>ACCEPTED AND AGREED:</b></p><p>GREYSTONE MEADOW INCOME FUND I, LP</p>
<p>By: ${blank(firmSig(), U30)}</p>
<p>Name: ${blank(firm('name'), U28)}</p>
<p>Title: ${blank(firm('text', { label: 'Title', required: false }), U28)}</p>
<p>Date: ${blank(firm('date'), U28)}</p>`)
  },
  // The investor's last place stands right on the line above the fund's acceptance heading, with no space between
  // them: it is the investor's (the heading that precedes it is the investor's); the place under the heading is the
  // sponsor's.
  blockBoundary: {
    read: { investorPages: [1], firmPages: [1] },
    html: pg(`<h3 style="text-align:center">SIGNATURE PAGE</h3>${WITNESS}
<p><b>SUBSCRIBER:</b></p><p>Signature: ${blank(inv('signature', { other: false }), U30)}</p>
<p style="margin-bottom:0">Date: ${blank(inv('date', { other: false }), U28)}</p>
<p style="margin-top:0"><b>ACCEPTED BY THE FUND:</b></p>
<p>By: ${blank(firmSig(), U30)}</p>`)
  },
  // A page of terms with no heading, and a drawn line with no caption over, under or beside it: one text field whose
  // label is the standard word of its kind, not marked for that reason.
  noCaption: {
    html: pg(`<p>The Subscriber agrees that the units are bought for its own account and not with a view to their sale. The
Subscriber will hold the units until the Fund lets it transfer them, and knows that this may take many years.</p>
<p>The Subscriber has read the memorandum and has had the chance to ask the Fund any question about it.</p>
<p class="gap">${rule(inv('text', { label: 'Text', review: false, other: false }), '3in')}</p>`)
  },
  signaturePageMention: {
    read: { investorPages: [] },
    summary: [/No signature line for the investor was found/, /The agreement refers to a signature page that this PDF does not contain/],
    html: `${pg(SIG_PAGE_PROSE[0])}${pg(SIG_PAGE_PROSE[1])}`
  },
  // Guard: the same prose followed by an investor signature block on the last page. The block's fields as the
  // unchanged reader gives them; the investor's signature line is read on that page, and the summary never says that
  // the agreement refers to a signature page the PDF does not contain.
  signaturePageWithBlock: {
    guard: true,
    read: { investorPages: [2], firmPages: [] },
    marks: 0,
    summary: [/The investor’s signature line was found on page 2\./],
    notSaid: [/signature page[^.]*\b(not|no)\b[^.]*(contain|includ|print|in (this|the) PDF)/i, /(does not|doesn't) (contain|include|print)[^.]*signature page/i],
    html: `${pg(SIG_PAGE_PROSE[0])}${pg(`${SIG_PAGE_PROSE[1]}${investorBlock({ review: false, other: false })}`)}`
  },

  /* ---------- dates in parts and letter-box rows (Phase 01.4 plan 19, D-20, D-22: classes 6 and 16) ---------- */
  // A date written in words in a sentence: the day's blank before "day of", the month's blank, and a two-figure year
  // after a printed 20. Each blank stays a typed blank of its own, with no parts: the answer sheets call them typed
  // blanks (orchestrator ruling, 2026-12-08, the default while the owner has not answered). Never joined into a date
  // field filled with the signing date.
  dateInParts: {
    html: pg(`<h3 style="text-align:center">EXECUTION</h3><p>The Subscriber has signed this Agreement at the place named below.</p>
<p>Signed this ${blank(inv('text', { other: false }), U(6))} day of ${blank(inv('text', { other: false }), U(16))}, 20${blank(inv('text', { other: false }), U(3))}.</p>
<p>Signature: ${blank(inv('signature', { other: false }), U30)}</p>`)
  },
  // A date caption and three blanks parted by slashes: one date field with three parts (month, day, year).
  dateInPartsYear: {
    html: pg(`<h3>SECTION 2. THE SUBSCRIBER</h3><p>Give the date the Subscriber was formed or born.</p>
<p>Date: ${blank(inv('date', { other: false, parts: 3 }), `${U(5)} / ${U(5)} / ${U(8)}`)}</p>
<p>Signature: ${blank(inv('signature', { other: false }), U30)}</p>`)
  },
  // Nine drawn cells touching edge to edge after a caption for a tax number: one text field over the row with nine
  // letter boxes, never one field per cell.
  combDrawn: {
    html: pg(`<h3>SECTION 3. TAX DETAILS</h3><p>Write one figure in each box.</p>
${at(72, 172, 10, 'Taxpayer number')}<div data-k="bracket" data-x='${attr(capText('Taxpayer number', { comb: 9, fill: 2.5 }))}' style="position:absolute;left:170pt;top:166pt;width:${9 * 16}pt;height:18pt">${Array.from({ length: 9 }, (_, i) => cellAt(i * 16, 0, 16, 18, null)).join('')}</div>`)
  },
  // A row of letter boxes typed as bars and underscores after a caption: one text field with five letter boxes.
  combTyped: {
    html: pg(`<h3>SECTION 4. ACCOUNT CODE</h3><p>Copy the code printed on the account statement.</p>
<p style="font-family:'Courier New',monospace">Account code: <span data-k="bracket" data-x='${attr(capText('Account code', { comb: 5 }))}'>|_|_|_|_|_|</span></p>`)
  },
  /* ---------- fill-in table cells and signature blocks (Phase 01.4 plan 19, D-01, D-03: classes 11 and 7) ---------- */
  // A table the investor is asked to complete: a caption row of three columns and two empty rows. Six text fields,
  // each named by its column's caption.
  cellFillTable: {
    html: pg(`<h3>SECTION 5. BENEFICIAL OWNERS</h3><p>List below each person who owns a quarter or more of the Subscriber.</p>
<table class="t"><tr><td>Beneficial owner</td><td>Share held</td><td>Country of residence</td></tr>
<tr>${gcell(capText('Beneficial owner'))}${gcell(capText('Share held'))}${gcell(capText('Country of residence'))}</tr>
<tr>${gcell(capText('Beneficial owner'))}${gcell(capText('Share held'))}${gcell(capText('Country of residence'))}</tr></table>`)
  },
  // Guard: a schedule of figures whose empty cells stand beside filled figures. No field, and no page left.
  cellTableGuard: {
    guard: true,
    read: { left: [] },
    html: pg(`<h3>SCHEDULE C. CAPITAL CALLS</h3><p>The schedule below shows the calls made to date.</p>
<table class="t"><tr><td>Call</td><td>Amount</td><td>Paid</td></tr><tr><td>First call</td><td>$25,000</td><td></td></tr><tr><td>Second call</td><td>$40,000</td><td>$40,000</td></tr><tr><td>Third call</td><td></td><td>$15,000</td></tr></table>`)
  },
  // A signature block opening with "By": the signature, then Name, Title and Date lines.
  sigBlockBy: {
    read: { investorPages: [1], firmPages: [] },
    html: pg(`<h3 style="text-align:center">SIGNATURE PAGE</h3>${WITNESS}<p><b>SUBSCRIBER:</b></p>
<p>By: ${blank(inv('signature', { other: false }), U30)}</p>
<p>Name: ${blank(inv('name', { other: false }), U28)}</p>
<p>Title: ${blank(inv('text', { label: 'Title', other: false }), U28)}</p>
<p>Date: ${blank(inv('date', { other: false }), U28)}</p>`)
  },
  // A drawn line with the subscriber's signature caption printed under it: a signature field on the line.
  sigBlockCaptionUnder: {
    read: { investorPages: [1], firmPages: [] },
    html: pg(`<h3 style="text-align:center">SIGNATURE PAGE</h3>${WITNESS}${under(inv('signature', { other: false }), 'Signature of Subscriber')}`)
  },
  // A signature caption printed with no line to sign on (nothing printed over it, no sign-here mark): no field is
  // invented, and the read summary names the page.
  sigCaptionNoLine: {
    read: { investorPages: [] },
    summary: [/A signature caption on page 1 has no line printed to sign on/],
    html: pg(`<h3 style="text-align:center">SIGNATURE PAGE</h3>${WITNESS}<p class="gap" style="margin-top:60pt"><span class="cap">Signature of Subscriber</span></p>`)
  },
  // An entity's block: a line for the entity's name, then "By" and "Its": an entity-name text field, a signature and a
  // title field.
  sigBlockNameTitleDate: {
    read: { investorPages: [1], firmPages: [] },
    html: pg(`<h3 style="text-align:center">SIGNATURE PAGE</h3>${WITNESS}<p><b>IF THE SUBSCRIBER IS AN ENTITY:</b></p>
${under(inv('text', { other: false, forType: 'entity' }), '(Name of Entity)')}
<p>By: ${blank(inv('signature', { other: false, forType: 'entity' }), U30)}</p>
<p>Its: ${blank(inv('text', { other: false, forType: 'entity' }), U28)}</p>`)
  }
};

module.exports = { CLASS_PAGES, CLASS_CSS };
