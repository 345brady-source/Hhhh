# Set E: about 2,000 more typed and filed subscription agreements (phase 01.4, plan 01.4-60, D-21, D-28)

Training only. 1822 real subscription agreements from SEC EDGAR (target about 2,000, at least 1,800), 1822 distinct
issuers (one document per issuer). None shares an EDGAR accession, an issuer (CIK) or a sha256 (source or doc.pdf) with
set-a, set-b, set-c, set-d, d1 or held-out A/B (checked against `../known-all.json`, built only from the sets' index
files and the collectors' own records). Near-identical texts inside set-e (word 6-shingle Jaccard over 0.5, MinHash
estimate) kept once. Typed and filed only (D-28): every doc.pdf has a text layer on at least 95 % of its pages; candidates
whose pages are pictures or scans were skipped (864 skipped).
All requests used the generic identity `SubDocResearch research-bot@example.org` through `../sete-work/scripts/sec.py`
(set-d's fixed client: in-process gap of 0.34 s plus the cross-process lock `setd-work/rate.lock` shared by every collector).

Each folder `e0001` ... holds `doc.pdf` (what the reader gets), `meta.json` and, for HTML and text exhibits,
`source.<ext>.gz` (the exhibit as filed). Filed PDFs keep their sha256 and URL in meta.json instead of a second copy.
`index.json` lists them (`docs`: id, pdf, how made, collected as, offering kind, form, year, band, pages, text pages,
cik, accession, sha256 of source and doc).

## How doc.pdf was made

- `filed-pdf`: the PDF as filed (born digital, text layer checked page by page).
- `browser-portrait`: the HTML or text exhibit printed by headless Chromium (Playwright), Letter portrait, 0.4 in margins,
  background graphics on, a seeded quarter with the browser's header and footer (date, title, URL, page numbers).
- `browser-landscape`: the owner's landscape method as text, for a seeded one in five HTML/text exhibits: Letter
  landscape, background graphics on, header and footer on, the EDGAR page as served.

### How made

| | Documents |
|---|---|
| browser-landscape | 409 |
| browser-portrait | 1412 |
| filed-pdf | 1 |

### Offering kind

| | Documents |
|---|---|
| Regulation A | 172 |
| Regulation D / private placement exhibit | 675 |
| fund or LP/LLC program | 88 |
| non-traded REIT / BDC / interval or registered fund (broker-dealer form) | 221 |
| small-company registered offering (S-1/SB-2) | 666 |

### Filing year (5-year bands; 1998-2000 is three years)

| | Documents |
|---|---|
| 1998-2000 | 28 |
| 2001-2005 | 360 |
| 2006-2010 | 378 |
| 2011-2015 | 309 |
| 2016-2020 | 282 |
| 2021-2026 | 465 |

### Form filed with

| | Documents |
|---|---|
| 1-A | 125 |
| 1-A POS | 13 |
| 1-A/A | 49 |
| 10-12G | 55 |
| 10-12G/A | 54 |
| 10-K | 38 |
| 10-K/A | 2 |
| 10-Q | 68 |
| 10-Q/A | 1 |
| 424B1 | 1 |
| 424B3 | 38 |
| 8-K | 551 |
| 8-K/A | 23 |
| N-2 | 24 |
| N-2/A | 49 |
| POS 8C | 1 |
| POS AM | 9 |
| S-1 | 276 |
| S-1/A | 164 |
| S-11 | 10 |
| S-11/A | 10 |
| S-4 | 4 |
| SB-2 | 165 |
| SB-2/A | 92 |


## Shortfalls

- 1998-2000: 28 (even share 333)
- 2011-2015: 309 (even share 333)
- 2016-2020: 282 (even share 333)
- No band or offering kind above a third of the target (cap 666): NOT met.
- Total: 1822 of about 2,000 (met).

## Measured

- Requests: 35001 (34432 answered 200, 201 404, 368 other or errors).
- Collection minutes (sum of runs): 392.2 over 9 runs.
- Candidates opened and why refused: {'screen-no-sub-head': 8280, 'screen-executed': 7321, 'no-appendix': 3034, 'near-dup': 2489, 'ok': 2452, 'no-sub-exhibit': 2186, 'pictures-or-scan': 855, 'screen-title': 630, 'screen-no-blanks': 600, 'nofetch': 231, 'screen-purchase-agreement': 31, 'screen-short': 15, 'pictures-html': 9, 'known-sha': 1}.
- MB per document: mean 0.154, p95 0.392; set-e 289 MB; sete-work 31 MB.
- Text-layer re-check with pypdfium2 on a seeded 50: 50 of 50 at 95 % or more pages with text.
