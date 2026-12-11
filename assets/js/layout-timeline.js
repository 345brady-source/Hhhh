/*
 * Timeline (timeline): the investor layout's Home, drawn from mockup q.html (plan 19-41; 19-26 Layout rules L6, L7).
 * L6 contract (19-29 interfaces): NS.layout.register('timeline', { home(m, P) -> HTML }).
 * home composes only NS.layout.parts (P) output, the model m's fields and §14 strings; it never reads the app state, the
 * firm or the workspace, never touches the page, its markup or the network, never runs code from text or timers, and
 * formats no figure (every figure comes from m).
 *
 * Desktop: two columns. The summary (.tl-sum, 21rem, sticky on tall windows): the cover 3:2, the account title and line,
 * the portfolio (its heading, the total with its multiple, the four figures 2x2 between rules, the ladder), "Investments"
 * with each name, value, invested, distributions and time to exit, and the investor-relations contact. The feed (.tl-feed):
 * today's notices, "Activity" (m.activity, newest first, holding what today's Home holds: every notice and update and the
 * four recent documents; each entry its date and its body behind the accent rule; an update
 * entry about an investment carries that investment's photo 2:1 and "Read the update"), then today's latest updates, recent
 * documents, open offerings and the firm. Phones: the same in one column, the summary first.
 * Every part keeps its section[data-part][data-area], so the sponsor's published blocks land between this layout's sections.
 */
(function (NS) {
  'use strict';
  if (!NS || !NS.layout || typeof NS.layout.register !== 'function') return;

  /** The post an update entry of m.activity was made from (its title and date), for its photo and its link. */
  function postOf(m, a) {
    return m.posts.find((y) => y.title === a.text && y.iso === a.iso && y.about) || null;
  }

  /** One entry of the account's activity: its date, then its body behind the rule. */
  function entry(m, a) {
    const post = a.kind === 'update' ? postOf(m, a) : null;
    const when = a.date ? `<time class="tl-date" datetime="${a.iso}">${a.date}</time>` : '<span class="tl-date"></span>';
    let body;
    let cls = `ip-act ip-act-${a.kind}`;
    if (a.kind !== 'notice' && a.kind !== 'update') {
      // a document's entry is its own open control, set as the entry's text
      const id = (/data-id="([^"]*)"/.exec(a.action) || ['', ''])[1];
      const d = id ? m.docList.find((x) => x.id === id) : null;
      const meta = d ? [d.cat, d.offering].filter(Boolean).join(' · ') : '';
      body = `<p class="tl-text tl-do">${a.action}</p>${meta ? `<p class="tl-meta">${meta}</p>` : ''}`;
    } else if (post) {
      cls += ` ip-post${post.pic ? '' : ' ip-nopic'}`;
      // the feed's photographs are its content: drawn with the page, not when scrolled to (a long feed puts them far down)
      const pic = post.pic ? `<figure class="tl-pic" data-slot="investment">${post.pic.replace(' loading="lazy"', '')}</figure>` : '';
      body = `<p class="tl-text">${a.text}</p>${pic}<p class="tl-do"><a href="${post.href}">Read the update</a></p>`;
    } else {
      body = `<p class="tl-text">${a.text}</p><p class="tl-do">${a.action}</p>`;
    }
    return `<li class="${cls}">${when}<div class="tl-item">${body}</div></li>`;
  }

  /** The feed holds what today's Home holds: every update, every notice the banner does not already show, and the recent documents (m.docList's first four, as P.docs). */
  function feedOf(m) {
    const recent = m.docList.slice(0, 4).map((d) => d.id);
    return m.activity.filter((a) => {
      // a notice today's banner (P.notices) already shows word for word is not repeated as an entry
      if (a.kind === 'notice') return m.notices.indexOf(a.text) < 0;
      if (a.kind === 'update') return true;
      const id = (/data-id="([^"]*)"/.exec(a.action) || ['', ''])[1];
      return recent.indexOf(id) >= 0;
    });
  }

  function activity(m) {
    const feed = feedOf(m);
    if (!feed.length) return '';
    return `<section class="tl-act" data-part="activity" data-area="latest-updates"><h2 class="tl-h">Activity</h2><ol class="ip-activity tl-list">${feed.map((a) => entry(m, a)).join('')}</ol></section>`;
  }

  function home(m, P) {
    const contact = m.firm.contact ? `<section class="tl-ir" data-part="contact" data-area="company-overview">${m.firm.contact}</section>` : '';
    if (m.empty) {
      return `<div class="tl-wrap"><div class="tl-sum">${P.heading(m)}${contact}</div><div class="tl-feed">${P.notices(m)}${P.newSubscriber(m)}${P.firm(m)}</div></div>`;
    }
    const portfolio = `<section class="tl-pf" data-area="portfolio">${m._src.portfolioHead}${P.total(m)}${P.figures(m)}${P.ladder(m)}</section>`;
    const invs = m.investments.length
      ? `<section class="tl-invs" data-area="investments"><div class="sec-head"><h2>Investments</h2><a class="sec-link" href="#investments">All investments</a></div>${P.investments(m, { figs: ['invested', 'distributions', 'value'] })}</section>`
      : '';
    const sum = `<div class="tl-sum">${P.cover(m)}${P.heading(m)}${portfolio}${invs}${contact}</div>`;
    const feed = `<div class="tl-feed">${P.notices(m)}${activity(m)}${P.updates(m)}${P.docs(m)}${P.offerings(m)}${P.firm(m)}</div>`;
    return `<div class="tl-wrap">${sum}${feed}</div>`;
  }

  NS.layout.register('timeline', { home });
})(window.CVPortal);
