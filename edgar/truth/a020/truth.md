# a020: bootstrap sheet (plan 01.4-26, batch BT03)

Source: automatic labels (reader run out-33f, the merged reader at b82f84cd, joined with the measure's counted candidates); every auto place confirmed from its crop (confirm-all, geometry not trusted), disagreements adjudicated with adjudicate.py from crops and pages, each signature block's person decided once.

- places: 21 (by kind {'total': 21, 'tickbox': 0, 'initials': 0, 'blank': 17, 'signature': 4, 'date': 0}; by owner {'firm': 1, 'investor': 2, 'investor-entity': 9, 'investor-individual': 8, 'unclear': 1})
- boxed items decided: 4 (keep 2, drop 2; kind set 1, owner set 0, snap 0)
- auto places confirmed: 18 yes, 0 no; signature blocks decided: 12
- doubt: places that both readers missed are not in this sheet (the review adds no place). Wrong-kind confirms were re-answered with kind=<k> (adjudicate.py from reader-data ffa3304b); a confirm answered no means no place there.
- decisions and doubt: issuer bracket and table-header rule dropped; joint-tenant signature line (proposed blank) confirmed no (wrong kind; the place is lost: doubt). Individual left / entity right split at x>305.
- decisions and doubt: (fix) joint-tenant signature re-answered kind=signature.
