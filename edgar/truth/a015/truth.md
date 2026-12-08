# a015: bootstrap sheet (plan 01.4-26, batch BT03)

Source: automatic labels (reader run out-33f, the merged reader at b82f84cd, joined with the measure's counted candidates); every auto place confirmed from its crop (confirm-all, geometry not trusted), disagreements adjudicated with adjudicate.py from crops and pages, each signature block's person decided once.

- places: 50 (by kind {'total': 50, 'tickbox': 14, 'initials': 8, 'blank': 21, 'signature': 4, 'date': 3}; by owner {'co-investor': 6, 'firm': 2, 'investor': 38, 'third-party': 2, 'unclear': 2})
- boxed items decided: 9 (keep 9, drop 0; kind set 0, owner set 0, snap 0)
- auto places confirmed: 40 yes, 0 no; signature blocks decided: 20
- doubt: places that both readers missed are not in this sheet (the review adds no place). Wrong-kind confirms were re-answered with kind=<k> (adjudicate.py from reader-data ffa3304b); a confirm answered no means no place there.
- decisions and doubt: 9 initials/signature measure-only kept; payment date (p7, kind date not beside a signature) confirmed no; agreement "made as of" date kept, owner unclear (recital, filler not printed). Co-subscriber column x>320 = co-investor.
- decisions and doubt: (fix) payment date confirm re-answered kind=blank (place kept).
