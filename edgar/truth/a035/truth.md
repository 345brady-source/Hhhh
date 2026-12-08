# a035: bootstrap sheet (plan 01.4-26, batch BT03)

Source: automatic labels (reader run out-33f, the merged reader at b82f84cd, joined with the measure's counted candidates); every auto place confirmed from its crop (confirm-all, geometry not trusted), disagreements adjudicated with adjudicate.py from crops and pages, each signature block's person decided once.

- places: 12 (by kind {'total': 12, 'tickbox': 0, 'initials': 0, 'blank': 9, 'signature': 3, 'date': 0}; by owner {'firm': 2, 'investor': 7, 'third-party': 2, 'unclear': 1})
- boxed items decided: 2 (keep 2, drop 0; kind set 1, owner set 0, snap 0)
- auto places confirmed: 9 yes, 0 no; signature blocks decided: 11
- doubt: places that both readers missed are not in this sheet (the review adds no place). Wrong-kind confirms were re-answered with kind=<k> (adjudicate.py from reader-data ffa3304b); a confirm answered no means no place there.
- decisions and doubt: plain-text filing; agreement "made as of this __ day" kept (owner unclear); NASD member "By" line (proposed blank) confirmed no (wrong kind; place lost: doubt). Acceptance amount right column x>310 = firm; NASD acknowledgement third-party.
- decisions and doubt: (fix) NASD By line re-answered kind=signature.
