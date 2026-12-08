# a032: bootstrap sheet (plan 01.4-27, batch BT04)

Source: automatic labels (reader run out-33 at b82f84cd, joined with the measure's counted candidates), adjudicated with adjudicate.py. Every auto place was confirmed one by one (confirm-all: trust.json does not trust geometry).

- places: 157 (by kind {'total': 157, 'tickbox': 7, 'initials': 69, 'blank': 65, 'signature': 10, 'date': 6}; by owner {'co-investor': 2, 'firm': 4, 'investor': 150, 'investor-entity': 1})
- boxed items decided: 71 (kept 71, of which kind changed 70; dropped 0); auto places confirmed 86 (yes 86, no 0); signature blocks answered 55
- doubt: places that both readers missed are not in this sheet (the review adds no place); wrong-kind confirms were re-answered with kind=<k> (adjudicate.py 4b77fb62), so those places are kept with the corrected kind.
- Accredited-investor category lines on pages 15-21 and 29-30 are initials ('initial all that apply' printed).
- Joinder exhibit signed at the same closing: places kept.
- Several writing lines of one description each kept as a place.
