---
phase: 19-brand-and-investor-overhaul
plan: 50
status: built; owner check pending
start: origin/wip/19-integ-w11 025ae47b (+ 1f15363 the shared brief)
branch: wip/19-50
---

# 19-50 SUMMARY: Documents by year, Distributions chart above/beside, compose 'content', SCREEN EDGES extension

## Failures and gaps (first)
- shots19.js --layouts was not used for the owner screenshots: it opens each screen with no page document, so it can not
  show a variant. The feature's screenshots are CONTENT19's own (all ten layouts, 1280 and 390, light), copied to the
  owner folder named in the report.
- The update picture of 19-22 is not in this plan (another builder owns team/updates pictures).
- Overlap to merge with care: the fixed-variants builder lifts the same guard in pagecreator.js update/setHTML. Here the
  release is one table, pagesettings.js RELEASED (documents and distributions 'content' only).
- WebKit not run (Chromium with the iPhone profile stands in).
- Compose 'content' needed no new code: 19-44's renderPage already drew it. CONTENT19 compose proves blocks before AND
  after the content on Distributions, Documents, Updates, Messages and Account in all ten layouts; it passed on the base.

## What was built
- portal.js: contentVariant(pageKey) reads the content block's variant through NS.blocks.doc (draft in preview and the
  page creator, else published), self-serve only. Documents 'by-year': docsByYear groups the filtered list by the year of
  each document's date, newest first, each year the page's own section heading over docsTable's unchanged rows; undated
  rows last under 'Undated'. Distributions 'chart-above': the chart's section drawn before the figures.
- layouts.js renderPage: a section's variant drawn as data-variant.
- portal.css: the year groups; 'chart-beside' from 900px (figures left, chart right; stacked below); all year tables on
  the same column widths. layout-timeline.css: 'chart-above' across both of Timeline's columns.
- pagesettings.js RELEASED + pagecreator.js: the content area of Documents shows Layout: Table / Grouped by year;
  Distributions: Chart below the figures (today, no variant stored) / Chart above the figures / Chart beside the figures.
- screen-edges.js: visit() scans every img alt and aria-label, and template names on investor screens; bar-phone proves the
  scan with a planted vendor name, and visits a published custom page and an investment page with described pictures.

## Decisions (one line each to change)
D1 no variant = today's page; D2 the third Distributions choice so a sponsor can return to today's page (words not in
§11.1); D3 'Undated' heading for rows with no date; D5 only these two areas released.
