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
    },
    {
      id: 'investor-twostep',
      audience: 'both',
      text: 'Investors can turn on two-step sign-in: a code from an authenticator app after the password.',
      evidence: ['server/test/auth-twostep.test.mjs::investors', '.planning/phases/15-security/checks/investor-signin.js:two-step']
    },
    {
      id: 'roles',
      audience: 'both',
      text: 'Each person has their own sign-in and a role, and the server checks the role on every request.',
      evidence: ['server/test/roles.test.mjs::walk', 'server/test/roles.test.mjs::each role', 'server/test/workspace-investor.test.mjs::nobody else']
    },
    {
      id: 'encryption',
      audience: 'both',
      text: 'Investors’ bank account and taxpayer numbers are encrypted at rest (AES-256-GCM), and the key is kept apart from the data.',
      evidence: ['server/test/workspace.test.mjs::tracer', 'server/test/invitations.test.mjs::encryption at rest', 'server/test/workspace.test.mjs::minimization', 'server/test/backup.test.mjs::keys apart']
    },
    {
      id: 'change-log',
      audience: 'both',
      text: 'Every change is written to a change log that shows any later alteration.',
      evidence: ['server/test/auditlog.test.mjs::chain', 'server/test/auditlog.test.mjs::tamper', 'server/test/workspace.test.mjs::log only grows']
    },
    {
      id: 'retention',
      audience: 'both',
      text: 'How long each kind of record is kept is set out below.',
      evidence: ['server/test/invitations.test.mjs::automatic purge', 'server/test/auth.test.mjs::timeouts', 'server/test/workspace.test.mjs::versions', 'server/test/closing.test.mjs::purge']
    },
    {
      id: 'no-email',
      audience: 'both',
      text: 'We never send taxpayer numbers, bank numbers or passwords by email.',
      evidence: ['server/test/emails-security.test.mjs::guard', 'server/test/emails-guard.test.mjs::no sensitive data in any render']
    },
    {
      id: 'report',
      audience: 'sponsor',
      text: 'Anyone can report a security problem to us. The disclosure page says how, and what we promise in return.',
      evidence: ['server/test/pages.test.mjs::security.txt', '.planning/phases/15-security/checks/pages.js:txt']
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

  /** The disclosure page (15-RESEARCH 6.3): seven parts. Each part has text and/or items. */
  const DISCLOSURE = [
    {
      id: 'scope',
      title: 'What to report',
      text: 'Security problems in the portal’s pages, its server, and anything listed in our security.txt file.'
    },
    {
      id: 'how',
      title: 'How to report',
      text: 'Email our security contact. Please include:',
      items: ['the steps that show the problem;', 'what you were able to reach or change;', 'how we can reach you.']
    },
    {
      id: 'promise',
      title: 'What we promise',
      text: 'This is our own promise to anyone who reports a problem:',
      items: ['an answer within 3 business days;', 'updates until the problem is fixed;', 'credit for the report, if you ask for it.']
    },
    {
      id: 'rules',
      title: 'Rules for researchers',
      items: [
        'Test only with accounts you own.',
        'Stop and report as soon as you reach someone else’s data. Do not keep, share or change it.',
        'No denial of service, social engineering, spam or physical tests.',
        'Give us 90 days before you publish anything about the problem.'
      ]
    },
    {
      id: 'good-faith',
      title: 'Research in good faith',
      text: 'We will not take legal action against research done in good faith within these rules.',
      status: 'To be confirmed with counsel'
    },
    {
      id: 'out-of-scope',
      title: 'Not in scope',
      items: ['missing headers with no shown effect;', 'script injection that affects only yourself;', 'reports from automated scanners with no proof;', 'services run by other companies.']
    },
    {
      id: 'no-reward',
      title: 'No reward money',
      text: 'We do not pay for reports. We will thank you, and credit you if you ask.'
    }
  ];

  /** The security contact and the portal's domain: owner inputs, given at plan 15-11 (C-13). */
  const CONTACT = { email: 'To be confirmed', domain: 'To be confirmed' };

  return { CLAIMS, LATER, RETENTION, DISCLOSURE, CONTACT };
});
