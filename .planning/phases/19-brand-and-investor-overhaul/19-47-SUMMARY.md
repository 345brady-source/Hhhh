# 19-47 SUMMARY: update pictures (O29, parked from the superseded 19-22)

Branch wip/19-47, from 1f15363 (025ae47b + the parked brief). Not called done: the owner checks it.

## What was built
- Console, Notices (self-serve, configure roles only): an optional Picture field in New notice. "Choose from your
  pictures" opens the Studio's picture chooser in the update slot (upload, or pick from the library); the thumbnail shows;
  "Picture description" (max 150) is stored on the notice (pictureAlt), because a notice goes at once while library
  descriptions wait for the Studio's publish; "Remove". The sent notice carries picture and pictureAlt only when a picture
  is set. The team role (no configure) sees no field. Managed edition: no change.
- Server: a notice's picture/pictureAlt needs configure (SECTIONS.notices each), as the post-picture key does (19-05);
  a notice without one still needs operate. Test notice-picture.test.mjs (2).
- Investor: Updates page: the picture 16:9 above the post's heading, alt = the description (else the library's). Home's
  Latest updates: a 16:9 thumbnail in the post's link. The frame takes the layout's corner (--lay-panel-radius, so Bento
  rounded, the others square) and ground. Quarterly draws the post's own picture in its 3:2 story frame (slot update),
  ahead of the investment photo. Timeline shows it in its Latest updates list (its Activity feed only carries
  investment updates). A missing or failed picture is removed and the post draws as one without a picture.
- Not built (outside the owner's dispatch): the investment page's Latest update, the notice email, the Sent notices table.
  The 19-22 fallback (file input via NS.pictures.accept without the Studio chooser) is in the code but cannot run on
  diy.html (studio-assets.js always loads), so no check covers it.

## Checks (last lines)
- UPDATEPICS19 RED on 1f15363 (office, quarterly, timeline): console, updates, home FAIL; broken passes on the base by its
  nature (it guards the failure path) and its last run was cut by a stopped process. GREEN on the final tree, all ten
  layouts: UPDATEPICS19: PASS (parts run: 4)
- SAME SCREENS investor-desktop,investor-phone vs bd6a7ed0, each layout: SAME SCREENS: PASS (parts run: 2) x10
- MANAGED SAME 19: PASS (parts run: 4); FRAME19: PASS (parts run: 7)
- LAYOUTS19, run as three groups of layouts (office,cinematic,bento,quarterly / split,monolith,atrium / gallery,nightdesk,timeline): LAYOUTS19: PASS (parts run: 6) x3. A first single run was cut at 2 h by the runner (261 "browser closed" lines after 9327 passes, 0 real failures) and was rerun.
- server: 718 tests, 718 pass, 0 fail (716 + 2)
- SLOPLINT19 (Hallmark 04977e1): only bento WARN 4, nightdesk WARN 5, office WARN 13; investor19.css 0/0/0
- SHOTS19 --screens updates,home --layouts (ten) --photos mock --update-picture: SHOTS19: PASS (screens: 2), 40 files
