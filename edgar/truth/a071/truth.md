# a071: bootstrap sheet (plan 01.4-27, batch BT04)

Source: automatic labels (reader run out-33 at b82f84cd, joined with the measure's counted candidates), adjudicated with adjudicate.py. Every auto place was confirmed one by one (confirm-all: trust.json does not trust geometry).

- places: 45 (by kind {'total': 45, 'tickbox': 18, 'initials': 0, 'blank': 22, 'signature': 4, 'date': 1}; by owner {'co-investor': 5, 'investor': 26, 'investor-entity': 3, 'third-party': 9, 'unclear': 2})
- boxed items decided: 5 (kept 2, of which kind changed 2; dropped 3); auto places confirmed 48 (yes 40, no 8); signature blocks answered 6
- doubt: places that both readers missed are not in this sheet (the review adds no place); wrong-kind confirms were re-answered with kind=<k> (adjudicate.py 4b77fb62), so those places are kept with the corrected kind.
- Plain-text filing. Segmented numbers (birth date, SSN, co-owner SSN, tax ID, written as ___/___/___) kept as one place each (one piece); the other pieces answered no.
- Employee or Affiliate Yes/No lines re-answered confirm kind=tickbox.
- 'Registered Owner' under SIGNATURES re-answered confirm kind=signature.
- Custodian/trustee name and Authorized Signature third-party; the last Date/Signature pair owner unclear.
- For-office-use block third-party.
