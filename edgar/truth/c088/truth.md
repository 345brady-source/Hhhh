# c088: bootstrap sheet (plan 01.4-29, batch AS02)

Source: reader run out-29 (the merged reader at b82f84cd, run on the 8 AS02 documents only) joined with the measure's counted candidates; every auto place confirmed (confirm every auto place: True), every disagreement decided from crop sheets and the page geometry; signature-block persons decided once per block.

- places: 148 (by kind {'blank': 63, 'tickbox': 41, 'signature': 4, 'initials': 38, 'date': 2}; by owner {'investor': 93, 'third-party': 18, 'co-investor': 37})
- boxed items decided: 37 (keep 37, drop 0; kind changed 1, owner 0, snap 0, label 0 (D-24))
- auto places confirmed: yes 97, no 0
- signature blocks decided: 35 (rules 44); est. tokens 7012

## Doubts

- Rows split by the measure at caption boundaries (captionsplit) confirmed as places although the split points are a few points off the printed captions (count right, boxes approximate).
- Confirms first answered no (wrong kind); re-answered with kind=<k> on adjudicate.py ff29c619, so these places are back with the corrected kind; reason the auto kind was wrong and the confirm step cannot change a kind (14): owner/co-owner initials lines of items 13-19 on p6-7 (blank, should be initials). These places are missing; the initials of items 1-12 (p5) are present.
- Initials: left column investor, right column co-investor (printed 'Owner Co-owner'). Secondary investor rows co-investor; custodian information third-party; registered representative block third-party.
- places that both the reader and the measure missed are not in this sheet (the review adds no place).
