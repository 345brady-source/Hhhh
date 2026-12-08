# a061: bootstrap sheet (plan 01.4-27, batch BT04)

Source: automatic labels (reader run out-33 at b82f84cd, joined with the measure's counted candidates), adjudicated with adjudicate.py. Every auto place was confirmed one by one (confirm-all: trust.json does not trust geometry).

- places: 87 (by kind {'total': 87, 'tickbox': 2, 'initials': 13, 'blank': 67, 'signature': 4, 'date': 1}; by owner {'co-investor': 12, 'firm': 2, 'investor': 16, 'investor-entity': 32, 'investor-individual': 25})
- boxed items decided: 3 (kept 2, of which kind changed 0; dropped 1); auto places confirmed 85 (yes 85, no 0); signature blocks answered 20
- doubt: places that both readers missed are not in this sheet (the review adds no place); wrong-kind confirms were re-answered with kind=<k> (adjudicate.py 4b77fb62), so those places are kept with the corrected kind.
- Two-column form: right column (if purchasing jointly) co-investor.
- Certificate date 'this ___ day of ___, 20__': the run kept, the day piece dropped.
- 'Investment Objectives (circle one or more)' choices have no printed box and were not proposed by either reader: absent.
- Section B tick boxes Yes/No kept; the individual-section 'Joint Party Date of Birth' left with the individual purchaser.
