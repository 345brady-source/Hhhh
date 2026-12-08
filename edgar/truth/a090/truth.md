# a090: bootstrap sheet (plan 01.4-27, batch BT04)

Source: automatic labels (reader run out-33 at b82f84cd, joined with the measure's counted candidates), adjudicated with adjudicate.py. Every auto place was confirmed one by one (confirm-all: trust.json does not trust geometry).

- places: 18 (by kind {'total': 18, 'tickbox': 6, 'initials': 0, 'blank': 10, 'signature': 2, 'date': 0}; by owner {'firm': 2, 'investor': 16})
- boxed items decided: 7 (kept 6, of which kind changed 3; dropped 1); auto places confirmed 14 (yes 12, no 2); signature blocks answered 3
- doubt: places that both readers missed are not in this sheet (the review adds no place); wrong-kind confirms were re-answered with kind=<k> (adjudicate.py 4b77fb62), so those places are kept with the corrected kind.
- Ownership choices printed with a dingbat (no box) kept as tick boxes.
- Acceptance 'this ___ day of ___' run kept (firm), the day piece dropped.
- 'Below is my (circle one) Social Security # - Passport # ...' line kept as a blank.
