# a021: bootstrap sheet (plan 01.4-27, batch BT04)

Source: automatic labels (reader run out-33 at b82f84cd, joined with the measure's counted candidates), adjudicated with adjudicate.py. Every auto place was confirmed one by one (confirm-all: trust.json does not trust geometry).

- places: 23 (by kind {'total': 23, 'tickbox': 15, 'initials': 0, 'blank': 7, 'signature': 1, 'date': 0}; by owner {'firm': 1, 'investor': 22})
- boxed items decided: 5 (kept 4, of which kind changed 3; dropped 1); auto places confirmed 24 (yes 18, no 6); signature blocks answered 21
- doubt: places that both readers missed are not in this sheet (the review adds no place); wrong-kind confirms were re-answered with kind=<k> (adjudicate.py 4b77fb62), so those places are kept with the corrected kind.
- E-sign template with merge tags ([ENTITY NAME], [SIGNATORY TITLE], ...): merge-tag lines kept as blanks with the doubt that the platform fills them.
- The /s/ [SIGNATORY NAME] line was proposed as a blank; re-answered confirm kind=signature (adjudicate.py from reader-data 4b77fb62).
- Five short stray rules under 'AGREED AND ACCEPTED BY THE COMPANY' dropped (they sit under no caption).
- 'terms of use for the ___ website' answered no (issuer fills).
