/*
 * The security facts (plan 15-10, SE-12, D-01, W-20): the one source of the public security page (security.html), the
 * disclosure page (disclosure.html), both written by server/tools/security-pages.mjs, and the investors' Security page
 * in the portal (portal.js, the firm's name only). Pure data, no platform name.
 *
 * Every claim and every retention row names its evidence: a server test (server/test/<file>.test.mjs::<test name>) or a
 * phase check part (.planning/phases/<phase>/checks/<file>.js:<part>) that exists in the tree; checks/pages.js fails when
 * one is missing. Nothing is claimed that no test proves (15-RESEARCH 6.1). LATER rows are shown only once a deployment
 * proves them (plan 15-11 records the evidence). CONTACT is "To be confirmed" until the owner gives it (C-13).
 */
(function (root, factory) {
  const F = factory();
  if (typeof module === 'object' && module.exports) module.exports = F;
  else {
    root.CVPortal = root.CVPortal || {};
    root.CVPortal.securityFacts = F;
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /** audience: 'both' (the public page and the investors' page) or 'sponsor' (the public page only). */
  const CLAIMS = [
    {
      id: 'console-signin',
      audience: 'sponsor',
      text: 'Everyone who uses the console signs in with a password and a code from an authenticator app.',
      evidence: ['server/test/auth-twostep.test.mjs::side doors', 'server/test/auth-twostep.test.mjs::set up and sign in', 'server/test/auth-reset.test.mjs::two-step not skipped']
    }
  ];

  /** Shown only once a deployment proves them; plan 15-11 records the evidence. Not rendered now. */
  const LATER = [
    { id: 'https', text: 'Connections use HTTPS only.', evidence: ['a deployment check that PUBLIC_URL is https and Strict-Transport-Security is sent (plan 15-11)'] },
    { id: 'backups', text: 'Backups are encrypted and restored in a test before they are relied on.', evidence: ['the first restore drill on the real deployment (plan 15-11)'] }
  ];

  /**
   * How long each kind of record is kept (15-RESEARCH 5.4, server/README.md). setting: the server setting that changes it
   * ('' when it is fixed). investor: shown on the investors' page too (their documents, their links).
   */
  const RETENTION = [
    {
      id: 'submissions',
      record: 'A completed form the firm has not imported',
      kept: '30 days after it was completed',
      then: 'Deleted. The console deletes it as soon as it imports it.',
      setting: 'SUBMISSION_DAYS',
      investor: true,
      evidence: ['server/test/invitations.test.mjs::automatic purge', 'server/test/invitations.test.mjs::complete with a signed PDF']
    },
    {
      id: 'invitations',
      record: 'An invitation, its link and its documents',
      kept: '30 days after it is completed, cancelled or expired',
      then: 'Deleted',
      setting: 'SUBMISSION_DAYS',
      investor: true,
      evidence: ['server/test/invitations.test.mjs::automatic purge']
    },
    {
      id: 'outbox',
      record: 'Messages waiting to be sent (the outbox)',
      kept: '30 days',
      then: 'Deleted',
      setting: 'OUTBOX_DAYS',
      investor: false,
      evidence: ['server/test/mail.test.mjs::outbox', 'server/test/review-invitations.test.mjs::a non-numeric OUTBOX_DAYS does not keep outbox messages (with live links) forever']
    },
    {
      id: 'sessions',
      record: 'Sign-in sessions',
      kept: 'Until sign-out, 60 minutes without use, or 12 hours',
      then: 'Deleted a day later',
      setting: 'SESSION_IDLE_MIN, SESSION_MAX_HOURS',
      investor: true,
      evidence: ['server/test/auth.test.mjs::timeouts']
    },
    {
      id: 'reset-links',
      record: 'Password reset links',
      kept: '30 minutes, for one use',
      then: 'Stop working',
      setting: '',
      investor: true,
      evidence: ['server/test/auth-reset.test.mjs::single use and expiry']
    },
    {
      id: 'team-links',
      record: 'Team invitation links',
      kept: '7 days',
      then: 'Stop working',
      setting: '',
      investor: false,
      evidence: ['server/test/team.test.mjs::tokens']
    },
    {
      id: 'versions',
      record: 'Saved versions of the firm’s records',
      kept: 'The last 10',
      then: 'Older versions deleted',
      setting: '',
      investor: false,
      evidence: ['server/test/workspace.test.mjs::versions']
    },
    {
      id: 'change-log',
      record: 'The change log',
      kept: 'As long as the portal exists',
      then: 'Deleted with the portal. The Owner can export it when closing.',
      setting: '',
      investor: false,
      evidence: ['server/test/auditlog.test.mjs::not capped', 'server/test/closing.test.mjs::export', 'server/test/closing.test.mjs::purge']
    },
    {
      id: 'closed-portal',
      record: 'A closed portal',
      kept: '30 days, to change one’s mind, with an export',
      then: 'Deleted. Backups age out within 12 months.',
      setting: '',
      investor: true,
      evidence: ['server/test/closing.test.mjs::purge', 'server/test/closing.test.mjs::reopen window', 'server/test/backup.test.mjs::prune']
    }
  ];

  /** The security contact and the portal's domain: owner inputs, given at plan 15-11 (C-13). */
  const CONTACT = { email: 'To be confirmed', domain: 'To be confirmed' };

  return { CLAIMS, LATER, RETENTION, CONTACT };
});
