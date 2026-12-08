# c118: bootstrap sheet (plan 01.4-28, batch AS01)

Source: reader run out-as01-b82f (head b82f84cd) joined with the measure's counted candidates; every auto place confirmed (confirm-all, geometry not trusted), every disagreement adjudicated from crop sheets and page views; decided from the print, never from what the reader did.

- places: 170 (by kind {'blank': 100, 'tickbox': 57, 'signature': 8, 'date': 5}; by owner {'investor': 106, 'investor-entity': 17, 'co-investor': 18, 'third-party': 28, 'investor-individual': 1})
- boxed items decided: 51 (keep 26, drop 25; kind set 12, owner set 12, snap 0)
- auto places confirmed: yes 144, no 0, kind corrected 0
- signature blocks decided: 106 (none: 1)
- estimated tokens (adjudicate.py estimate): 59034
- doubt: places that both readers missed are not in this sheet (the review adds no place); plan 22 measured this kind of sheet at 55 percent recall on 6 blind gold documents.
- doubt: p10 top row (SSN | Date of Birth) read by the reader as 4 pieces between the header rule and the first rule: column starts i006, i008 kept, i007, i009 dropped as second fields (doubt: box width and writing room)
- doubt: convention confirmed on page views: caption printed under the rule, writing room above; reader pieces to the right on a one-caption row dropped as second fields (left piece kept; doubt: box covers part of the rule)
- doubt: p15 'ABA Numbers/Bank Account Number' and 'Account Number' captions have no printed rule (absent); p19 date boxes [275-585] cover the date column with extra width (doubt)
- doubt: p21/p25 second advisor row is a rule from x=219 with no printed caption: left piece kept as third-party signature (doubt: no caption), right piece dropped
- doubt: p21 bottom rule and p22 'Signature of Financial Advisor' rule read as one signature place split by the page break: both kept (doubt: split by page break)
- doubt: running 'Investor Name' line in every page header confirmed as an investor place on each page (doubt: repeated header field)
- doubt: p12 row with three captions (Investor Account Number | BD/RIA Name | Firm CRD) is covered by two auto places split at x=289 (doubt: three fields as two boxes)
