# c063: bootstrap sheet (plan 01.4-29, batch AS02)

Source: reader run out-29 (the merged reader at b82f84cd, run on the 8 AS02 documents only) joined with the measure's counted candidates; every auto place confirmed (confirm every auto place: True), every disagreement decided from crop sheets and the page geometry; signature-block persons decided once per block.

- places: 99 (by kind {'blank': 52, 'tickbox': 28, 'signature': 6, 'initials': 11, 'date': 2}; by owner {'investor': 66, 'co-investor': 6, 'third-party': 25, 'firm': 2})
- boxed items decided: 17 (keep 15, drop 2; kind changed 6, owner 0, snap 0, label 0 (D-24))
- auto places confirmed: yes 72, no 0
- signature blocks decided: 33 (rules 44); est. tokens 6454

## Doubts

- Plain-text EDGAR form (monospace) with a two-column layout whose right-column blanks wrapped onto the left: wrapped underscore rows kept as places (doubt: split by line wrap); custodian rows owned third-party.
- Auto places with the wrong kind first answered no (wrong kind); re-answered with kind=<k> on adjudicate.py ff29c619, so these places are back with the corrected kind; reason the confirm step cannot change a kind (12): Texas initials 2)-5) (blank, should be initials), subscriber and co-subscriber signature lines (blank, should be signature), representation initials a)-e) (blank, should be initials), financial consultant and branch manager signature lines (blank/date, should be signature). 
- Dashed separator rows dropped. CCSC receipt / escrow / closing number rows are office use (third-party); General Partner acceptance signature and date are firm.
- Co-subscriber signature line (second X line, p3) owned co-investor (block rule y>151 added with the kind fix).
- places that both the reader and the measure missed are not in this sheet (the review adds no place).
