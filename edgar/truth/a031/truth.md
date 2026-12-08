# a031: bootstrap sheet (plan 01.4-26, batch BT03)

Source: automatic labels (reader run out-33f, the merged reader at b82f84cd, joined with the measure's counted candidates); every auto place confirmed from its crop (confirm-all, geometry not trusted), disagreements adjudicated with adjudicate.py from crops and pages, each signature block's person decided once.

- places: 240 (by kind {'total': 240, 'tickbox': 107, 'initials': 0, 'blank': 122, 'signature': 9, 'date': 2}; by owner {'firm': 5, 'investor': 127, 'investor-entity': 68, 'investor-individual': 31, 'third-party': 9})
- boxed items decided: 24 (keep 14, drop 10; kind set 2, owner set 0, snap 0)
- auto places confirmed: 225 yes, 7 no; signature blocks decided: 97
- doubt: places that both readers missed are not in this sheet (the review adds no place). Wrong-kind confirms were re-answered with kind=<k> (adjudicate.py from reader-data ffa3304b); a confirm answered no means no place there.
- decisions and doubt: footnote separators and issuer wire-instruction brackets (p19) dropped; offering-circular dates no; "consent by signing here" (p36, proposed blank) confirmed no (wrong kind; place lost: doubt). Questionnaire pp23-25 investor-individual, pp26-30 investor-entity (by section heading: doubt on the exact entity boundary). IRA custodian block third-party. Area-code "( )" dropped as a second field on the telephone place.
- decisions and doubt: (fix) consent signature re-answered kind=signature.
