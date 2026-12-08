# a076: bootstrap sheet (plan 01.4-27, batch BT04)

Source: automatic labels (reader run out-33 at b82f84cd, joined with the measure's counted candidates), adjudicated with adjudicate.py. Every auto place was confirmed one by one (confirm-all: trust.json does not trust geometry).

- places: 20 (by kind {'total': 20, 'tickbox': 0, 'initials': 0, 'blank': 14, 'signature': 6, 'date': 0}; by owner {'co-investor': 2, 'firm': 3, 'investor': 3, 'investor-entity': 5, 'investor-individual': 6, 'third-party': 1})
- boxed items decided: 6 (kept 4, of which kind changed 3; dropped 2); auto places confirmed 16 (yes 16, no 0); signature blocks answered 14
- doubt: places that both readers missed are not in this sheet (the review adds no place); wrong-kind confirms were re-answered with kind=<k> (adjudicate.py 4b77fb62), so those places are kept with the corrected kind.
- Plain-text filing with dashed lines. Two columns: individuals (left) and entities (right); the entity 'Attest' signature third-party; the second individual signature co-investor.
- Company acceptance ('ACCEPTED this ___ day of ___') firm; the day piece item dropped because the auto place covers the run.
