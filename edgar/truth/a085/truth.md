# a085: bootstrap sheet (plan 01.4-27, batch BT04)

Source: automatic labels (reader run out-33 at b82f84cd, joined with the measure's counted candidates), adjudicated with adjudicate.py. Every auto place was confirmed one by one (confirm-all: trust.json does not trust geometry).

- places: 109 (by kind {'total': 109, 'tickbox': 15, 'initials': 34, 'blank': 45, 'signature': 10, 'date': 5}; by owner {'co-investor': 25, 'firm': 7, 'investor': 65, 'investor-entity': 7, 'investor-individual': 5})
- boxed items decided: 25 (kept 19, of which kind changed 9; dropped 6); auto places confirmed 95 (yes 64, no 31); signature blocks answered 39
- doubt: places that both readers missed are not in this sheet (the review adds no place); wrong-kind confirms were re-answered with kind=<k> (adjudicate.py 4b77fb62), so those places are kept with the corrected kind.
- The 'Initial here / Joint initials' columns on pages 7-9 were auto-labelled blanks; 26 re-answered confirm kind=initials, their blocks re-answered investor / co-investor (joint column).
- Promissory note and the operating-agreement member signature page are signed at the same closing: kept.
- Acceptance blanks and signature firm; joint columns co-investor.
- Directors' name/phone table and the state-of-residence heading cells dropped (not places).
