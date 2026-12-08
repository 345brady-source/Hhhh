# a017: bootstrap sheet (plan 01.4-27, batch BT04)

Source: automatic labels (reader run out-33 at b82f84cd, joined with the measure's counted candidates), adjudicated with adjudicate.py. Every auto place was confirmed one by one (confirm-all: trust.json does not trust geometry).

- places: 33 (by kind {'total': 33, 'tickbox': 0, 'initials': 0, 'blank': 24, 'signature': 5, 'date': 4}; by owner {'co-investor': 1, 'firm': 4, 'investor': 9, 'investor-entity': 9, 'investor-individual': 10})
- boxed items decided: 1 (kept 1, of which kind changed 1; dropped 0); auto places confirmed 33 (yes 32, no 1); signature blocks answered 12
- doubt: places that both readers missed are not in this sheet (the review adds no place); wrong-kind confirms were re-answered with kind=<k> (adjudicate.py 4b77fb62), so those places are kept with the corrected kind.
- 'Offering Circular dated' blank answered no (issuer fills).
- Second individual signature ('all record holders must sign') given to co-investor.
