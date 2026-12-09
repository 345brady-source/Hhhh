# Parked phase 19 features: shared brief for builders 19-45 to 19-50

Context: the owner asked for the investor side to be overhauled with more pictures from the sponsor. Plans 19-16 and 19-22 were superseded by the ten layouts (19-26), and their remaining features were parked as owner questions instead of built. The owner wants them built. Build your feature on ALL TEN layouts (office, cinematic, bento, quarterly, split, monolith, atrium, gallery, nightdesk, timeline), on the lay-* contract they use (read 19-26-PLAN.md "Supersedes and amends" and the layout files assets/css/layout-*.css and assets/js/layout-*.js).

Process (the owner's lighter GSD): read the project CLAUDE.md. Then write a short plan, .planning/phases/19-brand-and-investor-overhaul/19-<your id>-PLAN.md. Have one gsd-plan-checker agent check it, fix what it finds, and then build it yourself. Take the feature's requirements from the superseded plan's text quoted below, adapted onto the ten layouts. Each layout draws the feature in its own look; follow that layout's mockup (.planning/phases/19-brand-and-investor-overhaul/mockups/layouts) where it shows the feature. Do not add anything beyond the feature.

Branch: start from origin/wip/19-integ-w11 (025ae47b, every phase 19 plan merged). Push to wip/19-<your id> only. Other builders are adding other parked features in parallel (gallery, team/updates pictures, fixed variants, documents/distributions). Keep your edits to what your feature needs; the orchestrator merges.

Checks (RED first: a check that fails on 025ae47b, then GREEN). Env: GATE_FRESH=1 P6_OUT=<own dir> P6_SHOTS=<own dir> P18_BASE_COMMIT=bd6a7ed0 P19_BASE_COMMIT=bd6a7ed0 NODE_PATH=$(npm root -g) bash .planning/tools/heavy.sh node <check>. Run npm install in server/ first (716/0 on w11). Before you report, re-run on your final tree:
- SAME SCREENS for all ten layouts: P19_LAYOUT=<k>, one P6_OUT per layout, --only investor-desktop,investor-phone, against PRE19 bd6a7ed0. Never against an integration tree.
- LAYOUTS19 (own, photos, facts, honours, contrast, screens);
- FRAME19, MANAGED SAME 19 and the server tests;
- EDITOR19 and STUDIO19 if you touched the Studio or page creator;
- SLOPLINT19: bash .planning/phases/19-brand-and-investor-overhaul/checks/sloplint19.sh $(git diff --name-only --diff-filter=d bd6a7ed0 -- 'assets/*.css' 'assets/**/*.css'). The only allowed findings are bento WARN 4, nightdesk WARN 5 and office WARN 13.
Rules for the CSS and colours:
- Every colour and spacing value goes through tokens.
- The default dark selectors in investor19.css stay at specificity (0,5,1).
- Dark-mode text uses --lay-accent-on-dark.
- Contrast is at least 4.5:1 for text and 3:1 for focus rings.
- Tap targets are at least 44px on phones.
Long runs go in a background shell with a timeout of 7200000. Never use a time limit shorter than the run.

Pictures come only from the sponsor's own uploads (NS.pictures); never add a photo under assets/. Never open SCRATCH/blind/. Never commit confidential documents or personal data. No paid API calls. Commit trailers: `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` and `Claude-Session: <your session URL>`.

Make owner screenshots of your feature in all ten layouts, desktop 1280 and phone 390, light, with shots19.js --layouts. Report to @parent: failures first, then commits, every check's last line and the screenshot folder. Nothing is called done before the owner checks it.
