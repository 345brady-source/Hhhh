# a102: bootstrap sheet (plan 01.4-27, batch BT04)

Source: automatic labels (reader run out-33 at b82f84cd, joined with the measure's counted candidates), adjudicated with adjudicate.py. Every auto place was confirmed one by one (confirm-all: trust.json does not trust geometry).

- places: 131 (by kind {'total': 131, 'tickbox': 85, 'initials': 1, 'blank': 39, 'signature': 4, 'date': 2}; by owner {'firm': 3, 'investor': 128})
- boxed items decided: 26 (kept 20, of which kind changed 16; dropped 6); auto places confirmed 114 (yes 92, no 22); signature blocks answered 52
- doubt: places that both readers missed are not in this sheet (the review adds no place); wrong-kind confirms were re-answered with kind=<k> (adjudicate.py 4b77fb62), so those places are kept with the corrected kind.
- Underlined column headings (From/To/Institution/Degree, From/To/Employer/Position) dropped; the table cells under them have no printed line and are absent.
- Yes/No, income-type and liquidity check lines and the trust (a) line re-answered confirm kind=tickbox; the acknowledgement line kind=initials.
- The entity/trust accredited check lines (items) kept as tick boxes; '(Please initial ...)' acknowledgement line answered no (kind initials).
- Investor Address, Phone and SSN/EIN on the signature page have no printed line: absent.
