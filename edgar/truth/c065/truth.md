# c065: bootstrap sheet (plan 01.4-29, batch AS02)

Source: reader run out-29 (the merged reader at b82f84cd, run on the 8 AS02 documents only) joined with the measure's counted candidates; every auto place confirmed (confirm every auto place: True), every disagreement decided from crop sheets and the page geometry; signature-block persons decided once per block.

- places: 31 (by kind {'blank': 25, 'signature': 2, 'tickbox': 4}; by owner {'investor-individual': 7, 'co-investor': 1, 'investor-entity': 3, 'investor': 20})
- boxed items decided: 15 (keep 15, drop 0; kind changed 3, owner 0, snap 0, label 0 (D-24))
- auto places confirmed: yes 15, no 0
- signature blocks decided: 17 (rules 19); est. tokens 3659

## Doubts

- Executed copy: printed places kept (filled values ignored; no personal data copied).
- Signature page separates INDIVIDUAL and ENTITY columns: owners investor-individual / investor-entity by column; joint signature co-investor.
- Confirm k014 ('Yes ____' choice, auto kind blank, should be tickbox) first answered no (wrong kind); re-answered with kind=<k> on adjudicate.py ff29c619, so these places are back with the corrected kind; reason: the confirm step cannot change a kind.
- places that both the reader and the measure missed are not in this sheet (the review adds no place).
