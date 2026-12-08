# a042: bootstrap sheet (plan 01.4-27, batch BT04)

Source: automatic labels (reader run out-33 at b82f84cd, joined with the measure's counted candidates), adjudicated with adjudicate.py. Every auto place was confirmed one by one (confirm-all: trust.json does not trust geometry).

- places: 22 (by kind {'total': 22, 'tickbox': 0, 'initials': 0, 'blank': 17, 'signature': 3, 'date': 2}; by owner {'firm': 5, 'investor': 17})
- boxed items decided: 7 (kept 4, of which kind changed 3; dropped 3); auto places confirmed 25 (yes 18, no 7); signature blocks answered 12
- doubt: places that both readers missed are not in this sheet (the review adds no place); wrong-kind confirms were re-answered with kind=<k> (adjudicate.py 4b77fb62), so those places are kept with the corrected kind.
- Phone and fax printed as (___) ___-____: only the last piece kept per number (one datum, one place).
- Short rules in the margin of the term-sheet pages dropped (not places).
- Acceptance 'this ___ day of ___': day piece kept, the spanning box answered no.
- Notice of Intent to Invest form kept (subscriber completes it).
