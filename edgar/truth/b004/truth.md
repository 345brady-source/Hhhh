# b004: bootstrap sheet (plan 01.4-26, batch BT03)

Source: automatic labels (reader run out-33f, the merged reader at b82f84cd, joined with the measure's counted candidates); every auto place confirmed from its crop (confirm-all, geometry not trusted), disagreements adjudicated with adjudicate.py from crops and pages, each signature block's person decided once.

- places: 85 (by kind {'total': 85, 'tickbox': 20, 'initials': 0, 'blank': 59, 'signature': 3, 'date': 3}; by owner {'co-investor': 5, 'investor': 54, 'investor-entity': 16, 'third-party': 10})
- boxed items decided: 33 (keep 6, drop 27; kind set 2, owner set 0, snap 0)
- auto places confirmed: 78 yes, 0 no; signature blocks decided: 16
- doubt: places that both readers missed are not in this sheet (the review adds no place). Wrong-kind confirms were re-answered with kind=<k> (adjudicate.py from reader-data ffa3304b); a confirm answered no means no place there.
- decisions and doubt: broker-dealer style application with drawn cells. Cell-edge rule fragments, separators and offset reader boxes between cells dropped (24); the accredited-category letter box (proposed tick box, written letters) confirmed no (wrong kind: doubt); state-of-residence two-box comb kept as one blank (doubt). Investment advisor section third-party (y>200 on p3). Joint owner column co-investor.
- decisions and doubt: (fix) accredited-category letter box re-answered kind=blank.
