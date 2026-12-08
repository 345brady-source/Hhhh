# c108: bootstrap sheet (plan 01.4-29, batch AS02)

Source: reader run out-29 (the merged reader at b82f84cd, run on the 8 AS02 documents only) joined with the measure's counted candidates; every auto place confirmed (confirm every auto place: True), every disagreement decided from crop sheets and the page geometry; signature-block persons decided once per block.

- places: 154 (by kind {'date': 3, 'blank': 70, 'signature': 10, 'tickbox': 71}; by owner {'investor': 80, 'investor-individual': 6, 'investor-entity': 45, 'co-investor': 4, 'third-party': 14, 'firm': 5})
- boxed items decided: 125 (keep 112, drop 13; kind changed 68, owner 0, snap 0, label 0 (D-24))
- auto places confirmed: yes 41, no 0
- signature blocks decided: 62 (rules 62); est. tokens 8522

## Doubts

- Signature page: individual vs entity columns -> investor-individual / investor-entity; joint-owner lines co-investor; trustee/fiduciary table rows investor-entity, custodian row third-party; Company acceptance (amount, date, By/Name/Title) firm; IRA custodian acknowledgement third-party.
- Beneficial-owner tables (Appendix B): reader boxes in the table's header cells or above the table dropped; data-row cells kept. Name and date-of-birth cells of the first table had no reader or measure box and are missing.
- '_____ Choice' rows of the investor questionnaire kept as tickboxes. Confirm p29-003 ('Yes' choice, auto kind blank) first answered no (wrong kind); re-answered with kind=<k> on adjudicate.py ff29c619, so these places are back with the corrected kind; reason (the confirm step cannot change a kind).
- Page-top/bottom separator rules and the browser header rule dropped.
- places that both the reader and the measure missed are not in this sheet (the review adds no place).
