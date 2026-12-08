/*
 * Night Desk (nightdesk): the investor layout's Home, drawn from mockup p.html (plan 19-29 slot; built by its own layout plan).
 * L6 contract (19-26-PLAN.md Layout rules; 19-29 interfaces): NS.layout.register('nightdesk', { home(m, P) -> HTML }).
 * home composes only NS.layout.parts (P) output, the model m's fields and §14 strings; it never reads the app state, the
 * firm or the workspace, never touches the page, its markup or the network, never runs code from text or timers, and
 * formats no figure (every figure comes from m).
 * Empty until the layout plan builds it: NS.layout.impl('nightdesk') is null, so Home draws the default composition.
 */
