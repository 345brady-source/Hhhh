# a067: bootstrap sheet (plan 01.4-27, batch BT04)

Source: automatic labels (reader run out-33 at b82f84cd, joined with the measure's counted candidates), adjudicated with adjudicate.py. Every auto place was confirmed one by one (confirm-all: trust.json does not trust geometry).

- places: 74 (by kind {'total': 74, 'tickbox': 10, 'initials': 35, 'blank': 26, 'signature': 1, 'date': 2}; by owner {'investor': 62, 'investor-entity': 10, 'investor-individual': 2})
- boxed items decided: 54 (kept 52, of which kind changed 41; dropped 2); auto places confirmed 40 (yes 17, no 23); signature blocks answered 42
- doubt: places that both readers missed are not in this sheet (the review adds no place); wrong-kind confirms were re-answered with kind=<k> (adjudicate.py 4b77fb62), so those places are kept with the corrected kind.
- Accredited-investor paragraph lines on pages 25-27 are initials ('must initial' printed); suitability net-worth and income lines are tick boxes ('check one').
- Warrant certificate, debenture redemption, conversion, assignment and warrant exercise forms are later-event forms: their places answered no or blocks none.
- Questionnaire '(Initials)' lines were auto-labelled blanks; re-answered confirm kind=initials; the Yes line on page 21 kind=tickbox.
- The 'Signature Date' line: the left piece kept as signature, the right piece as date.
