/*
 * Quarterly (quarterly): the investor layout's Home, drawn from mockup k.html (plan 19-35; slot from 19-29).
 * L6 contract (19-26-PLAN.md Layout rules; 19-29 interfaces): NS.layout.register('quarterly', { home(m, P) -> HTML }).
 * home composes only NS.layout.parts (P) output, the model m's fields and §14 strings; it never reads the app state, the
 * firm or the workspace, never touches the page, its markup or the network, never runs code from text or timers, and
 * formats no figure (every figure comes from m).
 *
 * The front page of a private quarterly (layout-quarterly.css draws it):
 *   the lead spread (.qy-lead, 4fr / 5fr / 3fr): the account heading and the total under a rule with the portfolio ladder;
 *     the cover photo (4:5); the column: the Portfolio heading, the four figures down the column, the notices and the
 *     open offerings. Without a cover (.ip-nocover) two columns 7fr / 5fr.
 *   the contents (.qy-toc): "In this account" (§14), each investment a numbered entry with its invested, distributions,
 *     value and time to exit.
 *   the story spread (.qy-story, 7fr / 5fr): the firm's about text (drop cap) and facts beside Recent documents.
 *   Latest updates (.qy-stories): today's list of stories in three columns, each with its investment's photo (3:2)
 *     inside its link when it has one.
 *   A new subscriber: the heading, the notices and P.newSubscriber (which draws the open offerings itself) beside the
 *   cover, then the firm.
 * Every part keeps its own section and data-area; the wrappers here are divs, so the sponsor's blocks land between the
 * sections (19-26 L6, rulings B3/B4).
 */
(function (NS) {
  'use strict';
  if (!NS || !NS.layout || typeof NS.layout.register !== 'function') return;

  const spread = (cls, body) => (String(body || '').trim() ? `<div class="qy-spread ${cls}">${body}</div>` : '');

  function home(m, P) {
    if (m.empty) {
      const main = `<div class="qy-lead-main">${P.heading(m)}${P.notices(m)}${P.newSubscriber(m)}</div>`;
      return `${spread('qy-lead qy-new', `${main}${P.cover(m)}`)}${spread('qy-story qy-story-solo', P.firm(m))}`;
    }
    const portfolioHead = (m._src && m._src.portfolioHead) || '';
    const lead = spread(
      'qy-lead',
      `<div class="qy-lead-main">${P.heading(m)}<div class="qy-lead-total">${P.total(m)}${P.ladder(m)}</div></div>` +
        `${P.cover(m)}` +
        `<div class="qy-column">${portfolioHead ? `<div class="qy-col-head">${portfolioHead}</div>` : ''}${P.figures(m)}${P.notices(m)}${P.offerings(m)}</div>`
    );
    // the contents' numbers 01, 02 ... are drawn by the stylesheet (a counter), not written: no word outside today's (L7)
    const invs = P.investments(m, { figs: ['invested', 'distributions', 'value'] });
    const toc = invs
      ? spread('qy-toc', `<div class="sec-head qy-head"><p class="qy-kicker">Investments</p><h2>In this account</h2><a class="sec-link" href="#investments">All investments</a></div>${invs}`)
      : '';
    const story = spread('qy-story', `${P.firm(m)}${P.docs(m)}`);
    // Latest updates: today's list (P.updates: its heading, All updates and each story's link, so every action stays as
    // today), each story given its investment's photo (m.posts, the same stories in the same order) inside its link. The
    // photos load with the page, not lazily: on a phone they sit far below the fold in one column.
    const eager = (html) => String(html || '').replace(/ loading="lazy"/g, '');
    const used = [];
    let at = 0;
    const picFor = (title) => {
      let k = at < m.posts.length && m.posts[at].title === title && used.indexOf(at) < 0 ? at : -1;
      if (k < 0) k = m.posts.findIndex((x, n) => used.indexOf(n) < 0 && x.title === title);
      if (k < 0) return { cls: 'ip-post', pic: '' };
      used.push(k);
      at = k + 1;
      const x = m.posts[k];
      // as P.posts: a story about an investment without its photo carries ip-nopic; a photo that fails to load is removed
      // by NS.layout.after, which marks its .ip-post the same way
      if (!x.pic) return { cls: `ip-post${x.about ? ' ip-nopic' : ''}`, pic: '' };
      // plan 19-47: a post's own picture keeps its slot 'update' (an investment's photo stays 'investment')
      return { cls: 'ip-post', pic: `<figure class="ip-post-pic" data-slot="${x.own ? 'update' : 'investment'}">${eager(x.pic)}</figure>` };
    };
    // plan 19-47: the list's own picture figures are taken out first; the story frame draws the post's picture instead
    const ups = P.updates(m).replace(/<figure class="up-pic" data-slot="update">[\s\S]*?<\/figure>/g, '').replace(/<a href="#updates"><span class="list-title">([^<]*)<\/span>/g, (all, title) => {
      const s = picFor(title);
      return `<a class="${s.cls}" href="#updates">${s.pic}<span class="list-title">${title}</span>`;
    });
    const stories = spread('qy-stories', ups);
    return `${lead}${toc}${story}${stories}`;
  }

  NS.layout.register('quarterly', { home });
})(window.CVPortal);
