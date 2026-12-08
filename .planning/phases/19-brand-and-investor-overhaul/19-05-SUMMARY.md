# 19-05 SUMMARY: routes, permissions, page lists and contract headers

Owner check pending. Nothing here changes what anyone sees yet: the new files hold contracts only.

## Failures and blockers first
- **MANAGED SAME 19: NOT RUN.** It is built by 19-01, which has pushed only its RED commit (origin/wip/19-01 = 4e25a9b9:
  no managed-same19.js; sloplint19.sh is the RED stub that always fails). 19-01 has not merged, so the scratch copy would
  take origin/wip/19-01's checks folder, and that folder has no such check. What can be proven now: index.html is
  byte-identical to the base (`git diff --quiet a47c2ba3 HEAD -- index.html` exit 0) and does not name any new file.
- **SLOPLINT19 on the nine CSS files: NOT RUN**, for the same reason. A second blocker for whoever runs it: the Hallmark
  sloplint (/root/.claude/skills/hallmark/scripts/sloplint.mjs) is not installed in this cloud container; no sloplint.mjs
  exists anywhere on the machine. The nine files contain no rule, only the stamp and the scope comment.
- So Task 2's automated verify cannot finish (its second half needs those two lines). Every other part of it passes (below).
  To finish: once 19-01 lands, run the second half of Task 2's verify on wip/19-05 (or the merged tree) on a machine
  with Hallmark.

## Verify lines (verbatim)
Task 1 (RED, $O/red-1.txt, on the start tree a47c2ba3 plus the check):
```
FAIL table 41 configure keys of the interfaces block are 'configure' in ACTION_PERMISSION :: ["studio-set=undefined","studio-publish=undefined","studio-discard=undefined","studio-discard-yes=undefined
FAIL table 10 navigation keys are in READ_ONLY_SAFE :: ["studio-tab","pc-width","pc-select","pc-page","preview-as","preview-open","preview-close","gallery-prev","gallery-next","gallery-thumb"]
FAIL table app.js's OWNER_ONLY holds 'console-page' :: 'console-brand', 'console-intake', 'console-integrations', 'console-team'
FAIL table app.js's PREFIXED holds ['p-', 'custom-page'] and ['console-page-', 'console-page']
FAIL table roles.js gives console-page act/act/hidden/hidden/hidden (act/act/act/read/hidden) :: ["act","act","act","read","hidden"]
FAIL table '#p-about' opens view custom-page with param 'about' (overview, null) :: {"route":"overview","param":null,"text":"Jordan Davis\nDavis Family Trust\nSign out\nKestrel Bay\nCapital\nHome\nInv
FAIL table '#console-page-home' opens view console-page with param 'home' (overview, null) :: {"route":"overview","param":null,"text":"Jordan Davis\nDavis Family Trust\nSign out\nKestrel Bay\nCapital\
FAIL roles owner: '#console-page-home' opens the page :: {"route":"overview","param":null,"text":"Jordan Davis\nDavis Family Trust\nSign out\nKestrel Bay\nCapital\nHome\nInvestments\nDistributions\nDo
FAIL roles admin: '#console-page-home' opens the page :: {"route":"overview","param":null,"text":"Jordan Davis\nDavis Family Trust\nSign out\nKestrel Bay\nCapital\nHome\nInvestments\nDistributions\nDo
FAIL roles team: every configure button is disabled with "Only an Admin or the Owner can change this." :: ["studio-set off=false title=","studio-publish off=false title=","studio-discard off=false tit
FAIL roles team: studio-publish reached anyway shows the same sentence and does not run :: {"toast":"","ran":["studio-publish"]}
FAIL roles team: '#console-page-home' shows "Your role does not open this page." :: Jordan Davis
FAIL roles readonly: every navigation button is enabled :: ["studio-tab","pc-width","pc-select","pc-page","preview-as","preview-open","preview-close","gallery-prev","gallery-next","gallery-thumb"]
FAIL roles readonly: '#console-page-home' shows "Your role does not open this page." :: Jordan Davis
FAIL roles accountant: every navigation button is enabled :: ["studio-tab","pc-width","pc-select","pc-page","preview-as","preview-open","preview-close","gallery-prev","gallery-next","gallery-thumb"]
FAIL roles accountant: '#console-page-home' shows "Your role does not open this page." :: Kestrel Bay
ROLES19: FAIL (parts run: 2) - table, roles
```
Task 1 after the code:
```
ROLES19: PASS (parts run: 2)
ROLES TABLE: PASS (cases run: 3)
```
Task 1 verify command: exit 0.

Task 2 (after the page lists):
```
NO NETWORK: PASS (parts run: 3)
PAGES: PASS (parts run: 5)
ROLES19: PASS (parts run: 2)
ROLES TABLE: PASS (cases run: 3)
```
Task 2 verify, first half (files, tags, stamps, NO NETWORK, index.html unchanged): exit 0. Second half: NOT RUN (above).
Server tests: base 676, after 676 pass, 0 fail (+0, as declared).

## What was built
- app.js: PREFIXED `['p-', 'custom-page']`, `['console-page-', 'console-page']`; OWNER_ONLY adds 'console-page';
  ACTION_PERMISSION: the 41 configure keys of the interfaces block; READ_ONLY_SAFE: the 10 navigation keys. Each list has a
  comment naming 19-05 and 19-UI-SPEC §17. None of the 51 keys existed anywhere before.
- checks/roles19.js (browser, diy.html in lib18.framedAt, Kestrel Bay, 1280): part table (keys read from the loaded
  app's NS.app.roleRule, OWNER_ONLY and PREFIXED from app.js, roles.js page access, the two routes opening stand-in views)
  and part roles (a stand-in page with one button per key, as all five roles; stand-in handlers so a refused key is
  proven not to run and an allowed one to run; '#console-page-home' per role).
- diy.html and portal.html: the nine stylesheets after reports.css and the ten scripts after books-pkg.js, in the
  interfaces block's order; the two pages' lists stay identical.
- 10 scripts: each header holds its module contract line(s) word for word (pageschema.js also PageDoc, pageKey, fixed
  areas and Block; pictures.js the tenant.pictures line, the 'hero' line and the markup line; blocks.js the markup
  contract; frame.js the frame-root lines) and "Body built by plan 19-NN"; body: the namespace object only
  (pageschema.js in investor-view.js's UMD form, `require` gives {}).
- 9 stylesheets: Hallmark stamp (modern-minimal; investor19, blocks19, flows19 name editorial for A and modern-minimal
  for B) and the scope comment; no rule.

## Deviations
1. **assets/js/roles.js (outside the file list): one row added**, `'console-page': row('act', 'hidden', 'hidden', 'hidden')`.
   Why: in the self-serve edition app.js's allowed() decides console pages from roles.js's page table, never from
   OWNER_ONLY (which only applies to the managed edition). Without the row, the page creator would open for Staff ('act')
   and Read-only ('read') by default, and ROLES19's "console-page refused for Staff" fails. It also keeps phase 15's
   ROLES TABLE passing once 19-17 registers `NS.views['console-page']` (that check fails any registered console page
   with no row). Same row as console-brand. Server roles-table test 5/5, server 676/676.
2. Refusal sentence per role: Staff gets REFUSALS.configure; Read-only and the Accountant get REFUSALS.operate ("Your
   role can look at this but not change it."), because app.js's existing rule checks 'operate' first. ROLES19 asserts
   exactly that. Unchanged behaviour of 15-08, recorded so nobody expects the configure sentence for those two.
3. Plan-check correction (orchestrator, Dec 8; owner: emails gain only the header picture and accent): the email PNG
   logo (O31, tenant.logo.png) is removed from phase 19. The interfaces block's tenant.logo line still names \`png\`;
   no contract header written here carries that line or plans any logo.png write (the only "png" in the headers is the
   picture type 'image/png' in pictures.js). 19-14's check asserts no logo.png is written.
4. Commit trailers carry this session's link (the system's attribution), not the one written in build-session.md.

## Commits (wip/19-05)
- 6b479aa6 test(19-05): ROLES19 check (RED)
- 4bac8aad feat(19-05): routes and permissions in app.js; console-page row in roles.js
- e6ae6304 feat(19-05): contract headers and the page lists
- (this SUMMARY)

## Screens
None: no screen changes (the new stylesheets have no rule, the new scripts no behaviour).
