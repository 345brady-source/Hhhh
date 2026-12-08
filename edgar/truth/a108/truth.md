# a108: bootstrap sheet (plan 01.4-27, batch BT04)

Source: automatic labels (reader run out-33 at b82f84cd, joined with the measure's counted candidates), adjudicated with adjudicate.py. Every auto place was confirmed one by one (confirm-all: trust.json does not trust geometry).

- places: 29 (by kind {'total': 29, 'tickbox': 2, 'initials': 0, 'blank': 19, 'signature': 4, 'date': 4}; by owner {'co-investor': 6, 'firm': 3, 'investor': 2, 'investor-entity': 10, 'investor-individual': 8})
- boxed items decided: 5 (kept 4, of which kind changed 4; dropped 1); auto places confirmed 25 (yes 25, no 0); signature blocks answered 21
- doubt: places that both readers missed are not in this sheet (the review adds no place); wrong-kind confirms were re-answered with kind=<k> (adjudicate.py 4b77fb62), so those places are kept with the corrected kind.
- Two columns: individual left, joint-owner right (co-investor); Joint Tenancy / Tenants in Common choice lines kept as tick boxes.
- Schedule of subscription agreements (a filled table) dropped.
