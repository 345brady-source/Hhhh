---
phase: 11-fund-accounting-and-cpa-year-end-package
plan: 17
status: waiting-on-owner   # Task 1 done; Task 2 (owner checkpoint) and Task 3 (apply the inputs) not started
requirements: [FA-06, FA-08, FA-09, FA-10]
plan_head_before: c1bcb59e552dc5eb3b78cd818d63df9be7873423
tasks_done: 1 of 3
---

# Phase 11 Plan 17, Task 1 only: two sample packages and six questions for a CPA

**Nothing in this plan is ready.** Task 1 only gathers the files for the owner's checkpoint. Tasks 2 and 3 are
waiting on the owner. No CPA has read anything. Nobody has opened the workbook in Excel or Numbers. No real bank
export has been read.

## Open items and failures first

1. **Task 2 is waiting on the owner.** He needs to supply three inputs, in any combination (see "What to hand the owner and the CPA" below).
2. **Task 3 has not run.** It needs at least one of those inputs. The phase gate (gate11.sh) has not been run for this plan.
3. **Question 3 cannot be answered from these two zips alone.** It asks about the expense ratio's average capital.
   Neither year-end package has the financial highlights: the PDFs show no "Financial highlights" heading and no
   ratio, and the workbooks have no such tab. That schedule is in the separate audit package on the Audit page
   (assets/js/audit.js, `24_Financial_highlights.csv`). This plan does not build or send that package, and I did not
   add one. The owner's choices:
   (a) also download Kestrel Bay Fund II's audit package from the Audit page in the preview and send it with these files;
   (b) leave question 3 for later.
4. **Both packages report one check as an exception: "Books closed through the year end".** The text reads "The books
   are not closed; close them through <year>-12-31 before the return is prepared". This is the package working as
   built: neither sample fund's books are closed. The other four checks pass in both packages (trial balance sums to
   zero, NAV, Schedule L, capital). The CPA will see this line.
5. **Process:** the setup used only what Task 1 needs. That was the scratchpad link, so the plan's hard-coded SCRATCH
   path resolves to this session's scratchpad. I did not fetch the vendor npm packs, origin/reader-data or server
   npm install: Task 1 loads the shipped writer from assets/vendor in the repository.

## Plan verify (Task 1), run verbatim

```
O=/tmp/claude-0/-home-user-Hhhh/718a3a12-5721-5a9e-a5ca-f390e1aa2396/scratchpad/exec-11-17; test -s $O/base-commit.txt && test "$(wc -l < $O/for-cpa/questions.txt | tr -d ' ')" -eq 6 && N=$(ls $O/for-cpa/*.zip | wc -l | tr -d ' ') && test "$N" -eq 2 && for z in $O/for-cpa/*.zip; do python3 -I -c '...MANIFEST.sha256, .xlsx, .pdf...' "$z" || exit 1; done
VERIFY EXIT=0
```

## What was built (scratchpad only, nothing in the repository but this summary)

The script `build-for-cpa.js` (in the scratchpad, not committed) loads the portal with load11.js. It uses the same
shipped PDF writer, font embedder and font as checks/package-files.js, then calls `NS.books.packageFiles`:

| Package | Source | Size | SHA-256 | Contents |
|---|---|---|---|---|
| Kestrel_Bay_Fund_II_2025_year_end_package.zip | sample firm Kestrel Bay, fund kb-fund-ii, tax year 2025 (clock 2026-11-19) | 253,134 bytes | 33d0c31dfb720964225bc4fa632e65cb6088d02131a43858b307d9fc3386b0f4 | README, workbook, 10-page PDF, 14 CSVs, MANIFEST.sha256 |
| Fund_A_Sponsor_Fund_A_2026_year_end_package.zip | hand-worked fund A (checks/fixtures/fund-a.js), tax year 2026, with package-files.js's made-up tax facts (FA-1001 W-9, FA-1002 W-8BEN-E) | 129,856 bytes | f351b50ed3987bc04f0cd11c60988af793a054202e142c574f716d921b79af9e | README, workbook, 9-page PDF, 13 CSVs, MANIFEST.sha256 |

Each PDF has the cover with its checks, the statement of assets and liabilities, the statement of operations, the
statement of changes in partners' capital, the statement of cash flows, the schedule of investments, the trial
balance with suggested Schedule L lines, and the capital roll-forward. Signed tax forms were not included, which is
the default. Every name and figure in both packages comes from the sample firm or the made-up fund (T-11-54). There
is no real investor data.

## What to hand the owner and the CPA (Task 2)

Files. The scratchpad path is this session's. The plan's path
`/tmp/claude-0/-home-user-Hhhh/718a3a12-5721-5a9e-a5ca-f390e1aa2396/scratchpad` is a link to it:
- `/tmp/claude-0/s/538879332468/scratchpad/exec-11-17/for-cpa/Kestrel_Bay_Fund_II_2025_year_end_package.zip`
- `/tmp/claude-0/s/538879332468/scratchpad/exec-11-17/for-cpa/Fund_A_Sponsor_Fund_A_2026_year_end_package.zip`
- `/tmp/claude-0/s/538879332468/scratchpad/exec-11-17/for-cpa/questions.txt`
- `/tmp/claude-0/s/538879332468/scratchpad/exec-11-17/base-commit.txt` (c1bcb59e552dc5eb3b78cd818d63df9be7873423)
- `/tmp/claude-0/s/538879332468/scratchpad/exec-11-17/build-for-cpa.js` (rebuilds both zips: `node build-for-cpa.js <out-dir>`)

The scratchpad does not survive the container. The three for-cpa files were also sent to the owner in the chat.
If they are lost, the script rebuilds both zips from base c1bcb59e. The zip bytes depend only on the code and the
fixed clocks; I have not tested whether a rebuild is byte-identical.

The six questions for the CPA (questions.txt, one line each):
1. Are the statement captions and their order right for a private fund under ASC 946 (statement of assets and liabilities, operations, changes in partners' capital, cash flows, schedule of investments, financial highlights)?
2. Is the cash flow statement's classification right (tax withheld and redemptions payable in financing; proceeds of sales shown gross with the realized gain removed from operations)?
3. Is the expense ratio's average capital (the average of month-end limited partners' capital) acceptable? *(see open item 3: not in these zips)*
4. Are the suggested Schedule L lines per account right?
5. For a single-property syndication, is the investment-company format with property at cost acceptable, or do you need a cost basis with book depreciation (C-01, 11-RESEARCH.md A4)?
6. What is missing for you to prepare the return, the K-1s and the 1099s from this package alone?

Needed from the owner, any subset, placed in `SCRATCH/owner-inputs/11/`:
- `cpa-notes.*`: the CPA's written answers and corrections, in any format.
- `excel-numbers.txt` or screenshots: whether Microsoft Excel and Apple Numbers each opened the `.xlsx` inside a
  zip without a repair notice, and any notice either one showed.
- `bank/`: one month's statement from a fund bank account as CSV, OFX/QFX/QBO or BAI2. Before it is placed there,
  replace the account digits with 9s and the names with NAME. Never place an unmasked file there.

## Tasks 2 and 3

Waiting on the owner. Task 3 applies only the inputs that arrive. Each correction gets a check that fails first.
Any correction to figures or captions the sample funds already show goes on a list for the owner instead (AUDIT
SAME guards those). The plan's phase gate then runs.

## Deviations

- The full setup in build-session.md was not run. Task 1 needs only the scratchpad link; the vendor packs,
  reader-data and the server install are for the gates.
- No file in the repository was changed except this summary.
