# a027: bootstrap sheet (plan 01.4-27, batch BT04)

Source: automatic labels (reader run out-33 at b82f84cd, joined with the measure's counted candidates), adjudicated with adjudicate.py. Every auto place was confirmed one by one (confirm-all: trust.json does not trust geometry).

- places: 32 (by kind {'total': 32, 'tickbox': 9, 'initials': 0, 'blank': 18, 'signature': 4, 'date': 1}; by owner {'firm': 6, 'investor': 10, 'investor-entity': 12, 'investor-individual': 4})
- boxed items decided: 11 (kept 11, of which kind changed 10; dropped 0); auto places confirmed 24 (yes 18, no 6); signature blocks answered 14
- doubt: places that both readers missed are not in this sheet (the review adds no place); wrong-kind confirms were re-answered with kind=<k> (adjudicate.py 4b77fb62), so those places are kept with the corrected kind.
- CHECK ONE lines: three were proposed as blanks; re-answered confirm kind=tickbox (the other six were items made tick boxes).
- Price per share and Offering Circular date answered no (issuer fills).
- Company acceptance 'this ___ day of ___': the day piece kept; the box spanning 'day of' and the month answered no.
