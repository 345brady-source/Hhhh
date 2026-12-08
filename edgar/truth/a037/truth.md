# a037: bootstrap sheet (plan 01.4-27, batch BT04)

Source: automatic labels (reader run out-33 at b82f84cd, joined with the measure's counted candidates), adjudicated with adjudicate.py. Every auto place was confirmed one by one (confirm-all: trust.json does not trust geometry).

- places: 9 (by kind {'total': 9, 'tickbox': 0, 'initials': 0, 'blank': 7, 'signature': 2, 'date': 0}; by owner {'firm': 1, 'investor': 8})
- boxed items decided: 0 (kept 0, of which kind changed 0; dropped 0); auto places confirmed 9 (yes 9, no 0); signature blocks answered 3
- doubt: places that both readers missed are not in this sheet (the review adds no place); wrong-kind confirms were re-answered with kind=<k> (adjudicate.py 4b77fb62), so those places are kept with the corrected kind.
- 'Name:' and 'Title:' under the By lines have no printed line: not proposed by either reader, so absent.
