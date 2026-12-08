# a010: bootstrap sheet (plan 01.4-27, batch BT04)

Source: automatic labels (reader run out-33 at b82f84cd, joined with the measure's counted candidates), adjudicated with adjudicate.py. Every auto place was confirmed one by one (confirm-all: trust.json does not trust geometry).

- places: 30 (by kind {'total': 30, 'tickbox': 8, 'initials': 0, 'blank': 21, 'signature': 1, 'date': 0}; by owner {'firm': 1, 'investor': 23, 'third-party': 6})
- boxed items decided: 14 (kept 14, of which kind changed 8; dropped 0); auto places confirmed 17 (yes 16, no 1); signature blocks answered 5
- doubt: places that both readers missed are not in this sheet (the review adds no place); wrong-kind confirms were re-answered with kind=<k> (adjudicate.py 4b77fb62), so those places are kept with the corrected kind.
- Phone printed as (___) ___: the area-code piece was answered no so the datum is one place (the number piece).
- Underscore choices before 'individual / joint tenants / ...' kept as tick boxes (no printed box).
- Company-use blanks third-party; its Authorized Signature firm.
