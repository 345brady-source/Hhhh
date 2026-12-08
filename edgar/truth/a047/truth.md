# a047: bootstrap sheet (plan 01.4-27, batch BT04)

Source: automatic labels (reader run out-33 at b82f84cd, joined with the measure's counted candidates), adjudicated with adjudicate.py. Every auto place was confirmed one by one (confirm-all: trust.json does not trust geometry).

- places: 43 (by kind {'total': 43, 'tickbox': 2, 'initials': 8, 'blank': 26, 'signature': 7, 'date': 0}; by owner {'firm': 3, 'investor': 31, 'investor-entity': 3, 'investor-individual': 2, 'third-party': 4})
- boxed items decided: 37 (kept 36, of which kind changed 11; dropped 1); auto places confirmed 8 (yes 7, no 1); signature blocks answered 18
- doubt: places that both readers missed are not in this sheet (the review adds no place); wrong-kind confirms were re-answered with kind=<k> (adjudicate.py 4b77fb62), so those places are kept with the corrected kind.
- Execution table: witness column third-party, purchaser column investor, issuer acceptance (Accepted this / Per) firm.
- 'EXECUTED ... this ___ day of ___': the box over the whole date run kept, the day piece dropped.
- Agreement reference date on the Terms page answered no (issuer fills).
- Category lines are initials ('Please initial' printed).
