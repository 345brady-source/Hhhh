# a094: bootstrap sheet (plan 01.4-27, batch BT04)

Source: automatic labels (reader run out-33 at b82f84cd, joined with the measure's counted candidates), adjudicated with adjudicate.py. Every auto place was confirmed one by one (confirm-all: trust.json does not trust geometry).

- places: 18 (by kind {'total': 18, 'tickbox': 1, 'initials': 0, 'blank': 15, 'signature': 2, 'date': 0}; by owner {'firm': 1, 'investor': 17})
- boxed items decided: 1 (kept 0, of which kind changed 0; dropped 1); auto places confirmed 21 (yes 18, no 3); signature blocks answered 7
- doubt: places that both readers missed are not in this sheet (the review adds no place); wrong-kind confirms were re-answered with kind=<k> (adjudicate.py 4b77fb62), so those places are kept with the corrected kind.
- Purchase price per share and per warrant are offering terms (answered no); the subscription date bracket on page 1 dropped (issuer fills).
- Number of shares and warrants, aggregate prices and delivery instructions kept for the investor; the company By line firm.
