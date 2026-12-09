# Fix: Staff could not save a new invited investor

## Gaps first
- No browser check drives a **Staff** member adding a **new** investor through `invitations.js create()` on the served console.
  ROLES FLOW's `invite-investor` part sends a portal sign-in invitation for an investor already on file, not this path.
  The fix is proven by a server test that sends the exact object `create()` builds. The owner has not checked it yet.

## Cause and when it started
- `server/lib/workspace.mjs` maps `investors.each.payment` to `'pay'` (Admin/Owner only). For a new investor, stored payment is
  `undefined`, so the console's default `{ method: 'check', bank: null }` counted as a bank change -> 403 for Staff.
- Introduced by plan 15-06, commit df7a5ff3 (2026-11-27). The console default dates from 2907027f (2026-11-10).
- Also on main `claude/trusting-lovelace-14uut5` (df7a5ff3 is an ancestor; the same line is in its workspace.mjs).

## Choice: (a) server accepts the exact empty default for a NEW investor only
- (b) would mean proving ~58 readers of `investor.payment` across 15+ console files tolerate a missing field, and a later
  console save that fills the default in would then be a change to a *stored* investor and hit the same 403. (a) is one line.
- Rule kept: a new investor with any other payment (bank data, `bank: {}`, wire, ach, extra keys, missing bank) still needs
  `'pay'`; any change to a stored investor's payment, even to the empty default or deleting it, still needs `'pay'`.
  The comparison is exact JSON (`{"method":"check","bank":null}`). The new investor still needs `'operate'` as before.

## Results
- Base server tests: 718 pass. After: 719 pass, 0 fail (one new test in `server/test/workspace.test.mjs`).
- RED (before fix): `403 !== 200` with "Only an Admin or the Owner can change bank accounts or release payments."
  (all refusal cases in the same test already passed).
- ROLES FLOW: PASS (parts run: 7), with P15_BASE = tree of 2e4c68f4 (no browser file changed).
- INVITE MAIL: PASS (parts run: 9).
