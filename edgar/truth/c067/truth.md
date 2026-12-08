# c067: bootstrap sheet (plan 01.4-29, batch AS02)

Source: reader run out-29 (the merged reader at b82f84cd, run on the 8 AS02 documents only) joined with the measure's counted candidates; every auto place confirmed (confirm every auto place: True), every disagreement decided from crop sheets and the page geometry; signature-block persons decided once per block.

- places: 74 (by kind {'blank': 26, 'tickbox': 32, 'signature': 8, 'date': 8}; by owner {'investor': 50, 'co-investor': 4, 'third-party': 20})
- boxed items decided: 23 (keep 20, drop 3; kind changed 14, owner 0, snap 0, label 0 (D-24))
- auto places confirmed: yes 50, no 0
- signature blocks decided: 31 (rules 31); est. tokens 4319

## Doubts

- Two copies of the signature page (p3-4 and p7-8), decided the same way.
- Investor signature lines split by the measure at x=230 into a signature part and a date part; kept as signature + date (boxes approximate: the printed 'Date' caption is near x=330).
- 'X ___' rows captioned Registered Representative's Name / Broker-Dealer Firm / City kept as blanks (third-party).
- Confirms first answered no (wrong kind); re-answered with kind=<k> on adjudicate.py ff29c619, so these places are back with the corrected kind; reason the auto kind was wrong and the confirm step cannot change a kind (4): Registered Representative and General Securities Principal certification lines (blank, should be signature), on both copies. 
- Cover-page rules on p9 dropped.
- places that both the reader and the measure missed are not in this sheet (the review adds no place).
