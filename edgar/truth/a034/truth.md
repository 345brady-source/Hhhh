# a034: bootstrap sheet (plan 01.4-25, batch BT02)

Source: automatic labels (reader at b82f84cd, the plan-33 merge, run into measure/out-33 for the BT02 ids; joined with the measure's counted candidates), every disagreement and every auto place (confirm-all) decided from crop sheets, page views or full-page overlays with adjudicate.py.

- places: 131 (by kind {'total': 131, 'tickbox': 8, 'initials': 0, 'blank': 104, 'signature': 14, 'date': 5}; by owner {'co-investor': 12, 'investor-entity': 100, 'investor-individual': 19})
- boxed items decided: 89 (keep 72, drop 17; kind changed 7; owner 0; snap 0); confirms yes 55, no 7; signature blocks 82 (82 answers)
- estimated tokens (adjudicate.py cost log): 43768
- doubt: places that both readers missed are not in this sheet (the review adds no place); a confirm answered no for a true place with the wrong kind removes that place (confirm cannot change kind).
- decisions and doubts: a034 (plain-text filing, hyphen-run lines): dropped 16 (decorative hyphen rules, footnote separators, frame lines around "IMPORTANT / Investor Name", area-code pieces of phone lines kept as one place on the number piece); kept 73 (city/state/zip pieces under one hyphen line as separate places, signature lines kind=signature, date line). Confirm no 13: frame lines, area-code pieces, and 4 signature lines (By:, partner signature) that the auto label calls blank. Owners: individual questionnaire investor-individual, co-owner section and spouse signature co-investor, trust/partnership/corporation/retirement plan questionnaires investor-entity. Doubt: area code + number treated as one place on the number piece; city/state/zip as three places.
