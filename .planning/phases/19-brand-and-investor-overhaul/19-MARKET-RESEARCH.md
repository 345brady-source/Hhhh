# Phase 19 market research: sponsor branding options and premium investor-portal design

Date: 2026-12-07
Question: What branding and customisation options do the best white-label investor portals and private-wealth client portals give a sponsor, and what makes an investor-facing portal look premium rather than cheap?

## How this was researched, and its limits (read first)

- Sources are public web pages only: vendor product pages, vendor help centres, release notes, review sites, design-system sites, standards bodies and design agencies. No API key was used and no paid call was made.
- **Limit 1: many vendor help centres could not be opened directly.** This session's network blocked direct page fetches from support.investnext.com, help.sponsorcloud.io, support.angellist.com, support.verivest.com, help.tamaracinc.com, tour.orion.com, nngroup.com, theuxda.com, futurebrand.com, design.gs.com and codeandtheory.com. For those pages the facts below come from the search engine's reading of the page, with the page URL cited. They are quoted as the search engine returned them, but I did not read those pages myself. Pages I opened directly are marked **(read directly)**.
- **Limit 2: most leading products keep their branding settings behind a login.** Juniper Square, AppFolio, Agora, Allvue, Altvia, Dynamo, Carta and iCapital publish marketing claims, not field-level settings. Where only a marketing claim exists, the report says so.
- **Not found** means I searched and found no public evidence. It does not mean the product lacks the feature.
- Yieldstreet was not researched in depth. It is a marketplace that sells its own products, not a white-label portal for sponsors, and I found no sponsor-branding material for it.

---

## Executive summary

1. **Table stakes:** every product with public detail lets the sponsor upload a logo and set at least one brand colour. Most also show the sponsor's logo in system emails, and many send those emails from the sponsor's own domain.
2. **Common but often a paid add-on:** a custom portal domain. Agora, Covercy and Anduin advertise it. AppFolio and InvestNext appear to sell it only on higher tiers or as an add-on.
3. **Pictures are the weakest area across the market.** Products with public detail give one cover or "showcase" image per offering, sometimes a gallery, and sometimes a login background. The richest documented image model is Covercy's offering page: a grid or slideshow gallery, team photos, images inside rich text, and sections you can reorder or hide.
4. **Not found in any investor-portal product:** focal-point or crop tools, alt-text fields, a built-in stock-photo library, image-quality warnings, or automatic contrast checks. These are tools a product could compete on.
5. **Rare, higher-end options:** a separate dark-mode logo (Tamarac), a favicon (SponsorCloud), a login background image (SponsorCloud, AngelList institutional tier), secondary colours (AngelList), headline "hero" metrics (Juniper Square), previewing the portal as a chosen investor (Juniper Square), reusable email design presets (Anduin), and multi-language portals (Covercy).
6. **The top end does not offer more knobs.** AngelList's institutional tier has its own design staff build the login and dashboard for the client. Tamarac starts every firm from a pre-designed "Starter" colour template and keeps some colours outside sponsor control. Premium products control the result. They do not hand the sponsor an empty canvas.
7. **What reads as premium:** restraint (few, muted colours; generous space), disciplined type (usually a serif paired with a sans, and tabular figures for numbers), real high-quality photography instead of stock, and no clutter. Evidence comes from the Stanford credibility research, NN/g, a CXL study of luxury sites, and the identities of private banks such as Goldman Sachs (Goldman Sans with Sabon), Coutts and Scotiabank.
8. **Main pitfalls:** unreadable brand colours, low-resolution or badly cropped photos, logos that vanish in dark-mode email, too many colours, and stock photos. Okta shows one fix in a shipping product: it automatically darkens a brand colour that fails the 4.5:1 contrast ratio.

---

## 1. Catalogue of sponsor-controllable brand options

### 1.1 Product-by-product evidence

**InvestNext**
- Help centre (search-engine reading): prepare "high-quality logo files, a single highlight image, and any branding guidelines regarding specific colours". In Global Settings you can set a "Dashboard Background Colour" and a "Dashboard Font Colour", upload a "Dashboard Logo", and add an optional custom message that investors see on the dashboard after login. https://support.investnext.com/en/articles/4900703-branding-your-investor-portal-and-login-pages
- Each deal room has a "Showcase photo" that appears in the deal room and on the offerings page: landscape, 16:7, 1280 x 560. https://support.investnext.com/en/articles/4776611-deal-room-summary-information
- Deal rooms have a Photos tab where you "upload each Photo or create a Gallery". https://support.investnext.com/en/articles/4776731-add-photos-to-your-deal-room
- Marketing copy: "Showcase images, videos and offering details"; "fully customizable deal rooms"; deal-room visibility can be limited to segments of investors; "a white-label investor portal" **(read directly)**. https://investnext.com/platform/investor-portal/
- Custom portal domain is listed as an add-on on the Core and Institution tiers, according to a third-party listing only. Unconfirmed. https://www.getapp.com/finance-accounting-software/a/investnext/

**SyndicationPro / SponsorCloud** (same company)
- Help centre (search-engine reading): upload a logo and a favicon. The logo appears on the login and sign-up pages and on the investor dashboard. Recommended logo sizes are 240x80 or 480x160 px (PNG, JPEG or JPG). The favicon is 16x16. On the login and sign-up page you can change the background image and the brand colour. Recommended cover image: 1440x1005 px. You can preview the login page before saving. There is also a signature for automated notifications. https://help.sponsorcloud.io/synpro/personalize-investor-portal-branding and https://help.sponsorcloud.io/investor-platform/personalize-investor-portal-branding
- Email: configuring your business domain lets notifications go out from your own business address. https://help.sponsorcloud.io/synpro/email
- Custom portal domain: not found.

**Agora** **(read directly)**
- "Apply your logo, colors, and domain across the whole portal." "The portal carries your logo, colors, and domain on every screen." "White-label branding on your domain." New offerings are promoted to existing investors inside the portal. No public statement about images or branded emails. https://agorareal.com/real-estate-investor-portal/

**Covercy** **(read directly)**
- "Your logo, colors, and domain carry through the portal, reports, and notification emails." It also offers "Branded, downloadable PDF reports" and says it is "Available in English, Spanish & Hebrew". https://www.covercy.com/product/investor-portal/
- Its offering-page builder is the most detailed public image and layout model found (help centre, read directly). https://www.covercy.com/help/gp/fundraising/configure-investor-landing-page/
  - Sections can be renamed, shown or hidden, reordered by dragging, added (duplicates allowed) and deleted. Structural sections can be hidden but not deleted.
  - The rich-text description takes images aligned left, centre or right, sized "small, medium, large, or full width", plus embedded YouTube videos and tables.
  - The property image gallery displays as "Grid" (mosaic with a full-screen lightbox) or "Slideshow" (hero image, arrows, thumbnail strip). This can be set per section and overridden per share class.
  - Team sections: name required. Title, bio link, email, phone and photo are optional. Members can be reordered, and a page can have several team sections.
  - File sections accept JPG, PNG, WebP and GIF. "Viewer" pictures are "fitted to the width of the viewer with its aspect ratio kept."
  - A deal-progress bar, NDA-shielded sections, and a preview toggle for the NDA view.
  - The page does not describe cover-image specs, cropping, alt text, colours or logos.

**Juniper Square** **(read directly)**
- "Match your company's website with configurable branding and hero metrics." You can "preview the Portal as any investor at any time, including how draft changes will look to them." https://www.junipersquare.com/platform/portal
- December 2025 release: new portal configuration controls help firms "present a more intentional brand presence". "Custom imagery and firm-level metrics reinforce identity." Firms can control whether the default homepage is shown. https://www.junipersquare.com/videos/dec25-release-highlights
- Logo upload, colour fields, custom domain and email branding: no public documentation found. Reviews ask for more customisation of reports and dashboards. I found no review complaining specifically about branding. https://www.capterra.com/p/171269/Juniper-Square/reviews/ and https://g2.com/products/juniper-square/reviews

**AppFolio Investment Manager**
- "Set your logo, colors, and styling to keep reports on-brand." Updates "can be shared to a white-labeled Investor Portal" **(read directly)**. https://www.appfolio.com/blog/investment-reporting-crm-new-capabilities
- A Premier-tier custom investor-portal URL is reported by search results that attribute it to AppFolio's own content. When I opened the Premier blog and article pages directly, they did not contain that statement. **Unconfirmed.** https://appfolio.com/resources/capital-insights/?p=1485

**AngelList (Investor Portal)**, from the help centre via search-engine reading
- A Branding section sets primary and secondary brand colours as hex values, plus a cover image for the banner at the top of the portal.
- The base plan can add a firm logo. The institutional plan gets "dedicated AngelList design and engineering resources to design and implement a fully customized investor login and dashboard experience (colors, styles, custom formatting, background images, logos, etc)."
- The home page has a custom banner, welcome-banner text, contact information and a website link, but changes go through portal@angellist.com.
- Source: https://support.angellist.com/customize-the-investor-portal
- Its Data Room lets you upload a logo and edit the hex colours. https://support.angellist.com/data-room

**Carta (fund admin LP portal)**
- Customisable document-share emails with dynamic fields and a preview. https://releasenotes.carta.com/email-customization-for-document-sharing-2nKunS
- Custom capital-call notice templates that "match your firm's unique branding" (Carta roundup via search). https://carta.com/blog/updated-lp-portal-experience/
- Logo or colour branding of the LP portal itself: not found.

**Allvue** **(read directly)**
- "Users can white label their portal with specific branding, logos, colors, and images." It also offers "highly configurable dashboards". https://www.allvuesystems.com/news/ufaq/is-allvues-investor-portal-customizable

**Altvia**
- The portal (ShareSecure) is described by a review aggregator as a branded space with watermarks and permissions. "Landing Pages and Workspaces" were added for "digital branding". Third-party only. https://www.capterra.com/p/128748/AIM/

**Dynamo**
- G2 lists "White-Labeling: Allows users to fully brand the portal." A listing describes "property galleries, data visualizations, and custom branding". Third-party only. https://www.g2.com/products/dynamo-software-dynamo-software/features and https://thecfoclub.com/tools/best-investor-portal-software/

**Passthrough (now part of iCapital)**
- Advertises "custom branding". It can be embedded in your existing portals "so that investors live fully in your experience and not ours". No detail on fields. https://passthrough.com/ and https://www.passthrough.com/faqs

**iCapital**
- Custom Platform Solution: "Your Brand, Powered By iCapital". https://icapital.com/custom-platform-solution/
- A secondary analysis says its bank deals needed "bank specific branding, document templates, delivery rules". Secondary source. https://sacra.com/chat/h/8867dd2d-5c08-4b71-8c3a-bcd7321f6e73/

**Anduin (fund subscription and investor portal)**
- Custom domain, a branded login and sign-up page, and a branded dashboard (April 2023 update). https://anduintransact.com/product-updates/april-2023
- "Advanced white-label email customization": headers, footers, clickable icons and images, with reusable "design presets" for invitations, document notifications and custom emails. Enabled through Customer Success. https://releasenotes.anduintransact.com/advanced-white-label-email-customization-for-investor-portal-36A10s
- Investor emails can be sent from the firm's own email server and domain. https://releasenotes.anduintransact.com/customize-email-sender-details-and-email-server-for-investor-communications-4eWBVe

**Cash Flow Portal** **(read directly)**
- "All system emails display your logos." Emails can be sent from your own domain after you add "a couple of DNS records". Generated LP reports carry your branding. You can showcase your track record. https://www.cashflowportal.com/products/custom-branding

**Verivest** (help centre via search)
- Offering banner images: one image at a minimum of 1200 x 370; two images at 600 x 370 each; three images at a minimum of 400 x 370 each.
- Gallery images: 832x400 or larger, 6MB maximum. They are shown to investors during the pledge process.
- Sources: https://support.verivest.com/en/articles/8054954-opportunity-images and https://support.verivest.com/knowledge/adding-profile-images-verivest-help-center

**Mortgage Automator** (a lender investor portal, included for its published specs, via search)
- Header logo 200x50 px (PNG or JPG, 2MB). Background image 2550x208 px (50MB).
- Custom subdomain, with a separate subdomain for each portal type.
- Email from-address and editable system email templates.
- Sources: https://help.mortgageautomator.com/en/articles/11062010-upload-investor-portal-branding, https://help.mortgageautomator.com/en/articles/11067510-investor-portal-settings-overview and https://help.mortgageautomator.com/en/articles/11062091-configure-investor-email-settings

### 1.2 Private-wealth client portals (advisor and bank side)

- **Tamarac (Envestnet)**, help centre via search:
  - A logo for light mode and a separate logo for dark mode.
  - Colour groups for utility colours (positive and negative change), text (body, subtle, disabled, link) and backgrounds and dividers, set by hex code or colour picker.
  - Every firm starts from a "Starter Branding template" with default colours "designed to provide a positive client experience".
  - "Some colors are not controlled through the client portal branding color schemes."
  - Admins choose which colour modes are available.
  - The logo is uploaded by Tamarac's service team. Changes take up to 5 minutes to appear.
  - Sources: https://help.tamaracinc.com/help/content/tamarac_reporting/clients_and_client_portals/client_portals/new_client_portal/branding_template_onboarding_guide.htm and https://help.tamaracinc.com/help/content/tamarac_reporting/clients_and_client_portals/client_portals/new_client_portal/customize_branding_template_colors.htm
- **Orion:** "fully branded to the advisor firm", with a logo and a colour scheme that can align with the advisor's website. https://orion.com/client-portal-flexible-portal-fits-your-firm and https://dwealth.news/2023/03/wealthtech-insider-redefine-the-client-experience-with-the-client-portal/
- **Addepar:** advisors can "customize every view", and the portal adapts to any device. Visual branding fields were not found. https://advisorservices.schwab.com/node/94431
- **Private banks** (J.P. Morgan, Goldman Sachs and others) run their own proprietary apps. They are not white-label products, so they offer no sponsor options. Their design lessons are in section 3.

### 1.3 Option-by-option summary (table stakes versus rare)

The full table is at the end of this report. In short:

- **Table stakes:** primary logo; one primary or brand colour; sponsor logo in system emails; offering cover or "showcase" image.
- **Common, often on a higher tier:** custom portal domain or subdomain; sending emails from the sponsor's own domain; branded PDF reports; photo gallery per offering; login-page logo.
- **Rare:**
  - dark-mode logo variant (Tamarac)
  - favicon (SponsorCloud)
  - login-page background image and colour (SponsorCloud; AngelList institutional; Mortgage Automator)
  - secondary colour (AngelList)
  - separate dashboard background and font colours (InvestNext)
  - custom login or welcome message (InvestNext, AngelList)
  - hero or firm-level metrics (Juniper Square)
  - homepage visibility control (Juniper Square)
  - preview as a specific investor (Juniper Square)
  - section rename, reorder and hide on offering pages (Covercy)
  - gallery display mode (Covercy)
  - team-member photos (Covercy)
  - multi-language portal (Covercy)
  - email design presets with header, footer and images (Anduin)
  - track-record showcase (Cash Flow Portal)
  - custom fonts (only as bespoke work in AngelList's institutional tier; no self-serve font picker found in any investor portal)
- **Not found anywhere:** focal-point or crop tool, alt-text field, stock-photo library, image-quality warning, automatic contrast guard, social-link fields, custom disclaimer or footer fields. Disclaimers and footers surely exist in some products, but I found no public documentation of them as sponsor brand settings.

---

## 2. How sponsors supply pictures

### 2.1 Where pictures appear (documented)

| Placement | Products with public evidence |
|---|---|
| Offering or deal cover ("showcase" or banner) | InvestNext (deal room and offerings list), Verivest (banner), AngelList (portal banner cover image), Republic (deal header) |
| Offering photo gallery | InvestNext (Photos tab, galleries), Covercy (grid or slideshow), Verivest (gallery shown during pledge), Dynamo ("property galleries", third-party) |
| Images inside offering text | Covercy (left, centre or right; small to full width) |
| Team photos | Covercy |
| Login or sign-up page background | SponsorCloud, AngelList (institutional), Mortgage Automator |
| Investor home or dashboard imagery | Juniper Square ("custom imagery", December 2025), AngelList (cover image banner), Allvue ("images") |
| Emails | Anduin (images in advanced email templates). Others confirm only the logo in emails (Cash Flow Portal, Covercy). |

Sources are as cited in section 1. Republic: https://republic.co/help/what-are-the-recommended-specs-for-images-on-the-deal-page-1

### 2.2 Published image specifications

| Product | Slot | Spec |
|---|---|---|
| InvestNext | Deal showcase photo | Landscape, 16:7, 1280 x 560 |
| SponsorCloud | Logo | 240x80 or 480x160 px; PNG, JPEG or JPG |
| SponsorCloud | Favicon | 16x16 |
| SponsorCloud | Login cover image | 1440x1005 px |
| Verivest | Banner | One image at least 1200x370; two at 600x370 each; three at least 400x370 each |
| Verivest | Gallery | 832x400 or larger; 6MB maximum |
| Republic (crowdfunding) | Deal header | 1632x920 |
| Republic | Card tile | 696x510, under 500KB |
| Republic | Pitch-section images | 1390 px wide |
| Republic | Logo | Square PNG, 400x400, under 200KB |
| Mortgage Automator | Header logo | 200x50, PNG or JPG, 2MB |
| Mortgage Automator | Background | 2550x208, 50MB |
| Covercy | Files and gallery images | JPG, PNG, WebP or GIF; aspect ratio kept in the viewer |
| Stripe (non-portal reference for brand assets) | Icon or logo | JPG or PNG, under 512KB, at least 128x128; icon must be square |

Stripe source: https://docs.stripe.com/get-started/account/branding

Observation: the specs are inconsistent across the market. Cover images range from 16:7 down to about 3.2:1 banners. No product with public detail publishes a full image guide covering every slot.

### 2.3 Cropping and focal points

- **No investor-portal product was found offering a crop or focal-point tool.** Covercy's viewer keeps each picture's own aspect ratio.
- Content-management systems do solve this. Sanity stores a "hotspot" and crop for each image and crops around the focal point (`fp-x`, `fp-y` from 0.0 to 1.0) when a size is requested. https://www.sanity.io/docs/apis-and-sdks/image-urls
- Contentful's Image Focal Point app lets editors "visually set a focal point of an image to enable cropping for various types of devices". https://www.contentful.com/developers/docs/extensibility/apps/image-focal-point/
- This matters because one photo is shown at 16:7 on desktop, a different ratio on mobile, and as a card thumbnail. Without a focal point, a building's facade can be cut off.

### 2.4 Alt text

- **No investor-portal product was found with an alt-text field for sponsor images.**
- WCAG 2 Success Criterion 1.1.1 (Level A) requires "a text alternative that serves the equivalent purpose" for meaningful images. Decorative images need an empty `alt=""`. https://www.w3.org/WAI/WCAG21/Understanding/non-text-content
- Property photos in an offering carry meaning, so they need real alt text. Background textures are decorative.

### 2.5 Stock-image libraries

- **No investor-portal product was found providing a stock-photo library.**
- If one were added, the Unsplash API is the obvious free source, but its terms are strict:
  - apps must hotlink the image URLs the API returns rather than copy the files
  - apps must credit the photographer and Unsplash with links
  - apps may not sell unaltered photos
  - access can be suspended for non-compliance
  - Sources: https://help.unsplash.com/api-guidelines/unsplash-api-guidelines and https://help.unsplash.com/api-guidelines/more-on-each-guideline/guideline-attribution
- Separately, design sources count stock photos as a cheapness signal (section 3). Generic stock imagery on an investment offering also risks misleading investors about the actual asset. A stock library therefore suits textures and backgrounds, not offering photos. That last point is my judgement, not a sourced fact.

---

## 3. What makes investor-facing design premium rather than cheap

### 3.1 Evidence that looks drive trust

- **Stanford Web Credibility research (2002, 2,684 participants):** 46.1% judged credibility partly by "overall design or look". Fogg: "To look good is to be good." Guideline: "design your site so it looks professional (or is appropriate for your purpose)". Caveat: 2002-era research. https://credibility.stanford.edu/guidelines and https://en.wikipedia.org/wiki/Stanford_Web_Credibility_Project
- **NN/g:** design quality is a primary trust signal. Typos, broken links and other mistakes "quickly degrade credibility". Visual prominence, through contrast and size, shapes credibility. https://nngroup.com/articles/trustworthy-design/ and https://www.nngroup.com/articles/prominence-interpretation-theory/
- **First impressions** form within about 50 ms and stay stable. https://www.ncbi.nlm.nih.gov/pmc/articles/PMC4863498/
- **CXL luxury study (78 watch sites and 81 car sites):** "Using colors that weren't too bright correlated with a higher perceived price." Dominant colour and white space were also factors. "Most of what constitutes 'cheap' design is pretty similar to what constitutes untrustworthiness." Cheap signals include popups, stock photos and clutter. Caveat: only two product categories. https://cxl.com/blog/optimize-luxury-brand/
- Related CXL guidance: "use fewer colors, use fewer bright colors, use more white space". https://cxl.com/blog/optimizing-luxury-ecommerce/

### 3.2 Examples from private banks and asset managers

- **Goldman Sachs:**
  - Goldman Sans is a custom sans "designed for dense data-rich environments", made by Dalton Maag to be "Clear, Contemporary & Credible".
  - The design system supports Goldman Sans, **Sabon** (serif), Basis and Roboto Mono.
  - Sources: https://design.gs.com/foundation/typography/goldman-sans, https://design.gs.com/foundation/typography and https://www.printmag.com/branding-identity-design/the-curious-case-of-goldman-sans/
  - The colour system uses "an edited set of colors" to convey hierarchy. It reserves one blue (Blue 060) for buttons, links and critical actions. https://design.gs.com/foundation/color-system
  - Lesson: a serif for voice, a sans for data, and one reserved action colour.
- **Coutts (FutureBrand, 2020):**
  - "handwritten" typography drawn from the founders' letters
  - photography in the style of family portraits
  - framing devices that recall old photo albums
  - a distinctive colour palette, applied across the website, magazine, stationery and cards
  - Lesson: heritage expressed through photography and framing, not ornament.
  - Sources: https://www.futurebrand.com/news/a-new-era-for-private-banking-futurebrand-refresh-coutts-brand-positioning-and-visual-identity and https://www.dexigner.com/news/33072
- **Scotiabank (Rethink, with Dalton Maag):** "an elegant bespoke serif typeface", "a sophisticated new approach to imagery", and a refined palette that references heritage. Retail bank, cited as an analogue. https://www.adsoftheworld.com/campaigns/scotiabank-rebrand
- **Northbrook & Co (small wealth practice):** "a tailored serif wordmark, a restrained palette", borrowing from architecture and law rather than retail finance. Shows the look is achievable at small scale. https://inkbotdesign.com/portfolio/northbrook/
- **J.P. Morgan Private Bank:**
  - Euromoney's 2026 award cites "a mobile-first experience tailored to the behaviours and expectations of modern private banking clients". https://www.euromoney.com/?p=125918
  - JPMorganChase design leadership calls client-experience quality "a competitive differentiator" and stresses reuse of design elements for consistency. https://jpmorgan.com/technology/technology-blog/good-design-is-good-business
- **UXDA (Private Wealth Systems, for clients with very high net worth):** the agency took cues from "dozens of luxury products". The client then adopted the look across "all communication touchpoints, ensuring a consistent premium experience". The detailed palette and type choices could not be read. https://www.theuxda.com/blog/ux-case-study-bugatti-caliber-experience-uhnwi-200-billion-assets

### 3.3 Principles, with sources

**Typography**
- Limit the type to one or two families. https://www.hostgator.com/blog/common-website-design-mistakes-how-to-fix/
- Precise kerning, leading and tracking separate standard from luxury. This is practitioner opinion. https://www.iiad.edu.in/the-circle/why-some-websites-just-feel-expensive/
- Financial firms commonly pair a serif with a sans (Goldman: Sabon with Goldman Sans; Scotiabank's bespoke serif).
- Numbers: use **tabular lining figures** in tables so columns align. Turn off automatic kerning on them. Keep proportional figures for running text.
  - https://myfonts.com/pages/fontscom-learning-fontology-level-3-numbers-proportional-vs-tabular-figures
  - https://creativepro.com/the-path-to-beautiful-tables-part-iii-working-with-numbers/2/
  - https://data.europa.eu/apps/data-visualisation-guide/fonts-for-numbers

**Colour and restraint**
- Muted, less-bright palettes correlate with higher perceived price (CXL, above).
- For finance, avoid "overly playful and vibrant colors". https://tinyfrog.com/finance-web-design-mistakes/
- Three to five brand colours and a few button styles. https://www.hostgator.com/blog/common-website-design-mistakes-how-to-fix/
- Expensive-looking sites "rarely use ten different colors". The difference is "the absence of accidents". These phrases come from practitioner blogs returned together by search, and I could not confirm which one says which: https://dev.to/xandertaylor/what-makes-a-website-feel-expensive-20n2 and https://wisdmlabs.com/blog/premium-website-design-7-decisions-that-set-brands-apart/
- Reserve one colour for actions (Goldman, above).

**Photography**
- Luxury brands "rarely rely on stock images or generic visuals". https://canvascodestudio.blogspot.com/2026/05/what-makes-a-website-look-expensive-even-on-a-small-budget.html
- Low-end stock photos "don't build credibility". https://www.hostgator.com/blog/common-website-design-mistakes-how-to-fix/
- Cliché stock photos are a fintech trust red flag. https://www.flowninja.com/blog/fintech-websites-trust-issues
- Use big, high-resolution imagery with plenty of space around it. https://videinfra.com/blog/luxury-ecommerce-ux-best-practices-and-a-case-study
- Coutts shows a consistent photographic style and framing treatment (above).

**Spacing**
- Cheap sites "feel cramped". Generous space reads as calm and confident. This is practitioner opinion; the exact source among the blogs search returned is not confirmed: https://dev.to/xandertaylor/what-makes-a-website-feel-expensive-20n2
- The "quiet luxury" style is described as "generous whitespace, muted neutrals, refined serif type, subtle hairlines, restrained motion, premium photography", with finance among the best-suited sectors. Practitioner reference, not research. https://chrislemke.github.io/website_designs/examples/Quiet_Luxury.html
- The claim that NN/g found white space improves comprehension "by up to 20%" is repeated by blogs but **could not be verified** against NN/g. Do not cite it.

**Data presentation**
- Goldman's sans was built for "dense data-rich environments". Juniper Square leads with "hero metrics". The pattern: a few headline figures first, detail below.
- Tabular figures for any column of money.
- I found no Goldman-specific chart rules in public material.

**Polish**
- Typos and broken links "quickly degrade credibility" (NN/g, above).
- Popups and clutter signal cheapness (CXL, above).

**Mobile**
- Minimum touch target: 24x24 CSS px under WCAG 2.2 AA. 44x44 is the enhanced level and Apple's 44-point guideline. Material Design uses 48dp. https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum and https://smashingmagazine.com/2024/07/getting-bottom-minimum-wcag-conformant-interactive-element-size/
- J.P. Morgan's award-winning private-bank experience is described as "mobile-first" (above).
- Addepar's portal "automatically adjusts to any device" (above).
- Wide cover images (16:7) need a focal point to survive on narrow screens (section 2.3).

**Email**
- Transparent PNG logos adapt to dark mode, but dark logos disappear on dark backgrounds. Fixes are a light outline, a shadow, or a separate dark-mode logo.
- Classic Outlook for Windows fully inverts colours. The Gmail mobile apps invert. Gmail on Android can invert small images under about 50px.
- `prefers-color-scheme` is not supported in Gmail and some Outlook versions.
- Sources: https://emailonacid.com/blog/article/email-development/dark-mode-logo-problems, https://help.opensense.com/docs/optimizing-logos-for-dark-mode-email-signatures-1, https://loops.so/docs/guides/email-dark-mode and https://www.mailjet.com/blog/email-best-practices/dark-mode-for-email-survey/

---

## 4. Pitfalls: options that let a sponsor make the portal look bad, and how good products guard against them

| Pitfall | Evidence | Guard seen in a real product or standard |
|---|---|---|
| Brand colour too light or too saturated for white text on buttons | Contrast targets: 4.5:1 for body and button text, 3:1 for large text and non-text UI (https://help.shopify.com/en/manual/online-store/themes/customizing-themes/accessibility/index) | **Okta Sign-In Widget, third generation:** if the chosen primary colour fails 4.5:1 against white text, Okta darkens it automatically. Its example changes #96C21F (2.09:1) to #638015 (4.53:1). The older generation switches the text to black instead. The behaviour cannot be disabled, and the admin preview can differ from the live page. (https://help.okta.com/en-us/content/topics/settings/branding-siw-color-contrast.htm, https://support.okta.com/help/s/article/sign-in-widget-gen-3-button-text-color-cannot-be-overridden, https://support.okta.com/help/s/article/hex-code-is-not-accurately-represented-on-the-sign-in-widget) |
| Text colour chosen badly against a brand background | Auto-text modes surprise users (Articulate Rise reports) | CSS `contrast-color()` picks black or white automatically. It is new in browsers, and its WCAG 2 maths can pick black where white looks better on mid-blues. Ghost's `{{contrast_text_color}}` helper does the same for themes. (https://developer.mozilla.org/docs/Web/CSS/color_value/contrast-color, https://webkit.org/blog/16929/contrast-color/, https://docs.ghost.org/themes/helpers/utility/contrast_text_color.md) |
| Sponsor picks many clashing colours | Too many colours read as chaotic (HostGator, above) | **Curated derivation:** Material Design 3 builds a whole tonal palette from one seed or brand colour, with contrast controlled by tone. A third-party guide warns that equal tone steps are not equal contrast steps (https://www.github.com/material-foundation/material-color-utilities/blob/main/make_schemes.md, https://developer.android.com/design/ui/wear/guides/styles/color/system). Stripe built its palettes in a perceptually uniform colour space so every hue has the same contrast at each level (https://stripe.com/en-ch/blog/accessible-color-systems). Squarespace turns 5 palette colours into 10 themes; its contrast claims are unverified (https://floatinglotusdesign.squarespace.com/blog/web-design-guide-squarespace-color-palette). **Tamarac** starts every firm from a designed Starter template and keeps some colours outside sponsor control (section 1.2). |
| Low-resolution or blurry logos and photos | A logo can meet the pixel count and still look soft when stretched (https://support.publicinput.com/en/articles/9397609-image-guidelines). Upscaling does not add quality (https://fathead.gorgias.help/en-US/what-happens-if-my-image-says-%E2%80%9Clow-quality%E2%80%9D-when-uploading-96736) | Publish a minimum size for each slot (PublicInput; Verivest; InvestNext). Show the size requirement next to each upload field (Fortinet: https://docs.fortinet.com/document/fortiportal/6.0.4/administration-guide/720392). Warn below a threshold (Pic-Time warns under 2000px on the long edge: https://help.pic-time.com/en/articles/10301222-how-do-i-resolve-the-low-resolution-warning). **No investor portal was found doing any image-quality check.** |
| Photos cropped badly across screen sizes | Wide 16:7 covers reused on mobile and cards | Focal point or hotspot (Sanity, Contentful; section 2.3). Not found in any investor portal. |
| Logo disappears in dark-mode email or dark UI | Section 3.3, email | Separate light-mode and dark-mode logo uploads (Tamarac). Outline or shadow on dark logos (Email on Acid, Klaviyo). |
| Stock or generic imagery makes the sponsor look small or cheap | CXL, HostGator, Flow Ninja (section 3) | No product guard found. Practitioner advice: real asset photography. |
| Sponsor publishes a change that looks wrong to investors | n/a | Preview before publishing: Juniper Square previews the portal as any investor, including drafts; SponsorCloud previews the login page; Covercy toggles the NDA view. Review and approval before going live (Juniper Square). |
| Unlimited free-form design breaks the layout | n/a | **AngelList institutional:** AngelList's own designers build the custom login and dashboard instead of exposing every control. **Tamarac:** the logo is uploaded by the service team. These are curated, staff-assisted paths at the top tier. |

---

## 5. What the evidence implies for phase 19 (findings only, not decisions)

These are direct readings of the evidence above, for the owner and planner to decide on. None of them is a recommendation to build.

- The market's ceiling for self-serve branding is roughly:
  - logo with variants
  - one or two colours
  - favicon
  - login background
  - custom domain
  - branded emails and PDFs
  - offering cover plus gallery
  - team photos
  - reorderable offering sections
- No single product found offers all of these.
- Five gaps are open in every investor portal found: focal-point cropping, alt text, image-quality warnings, automatic contrast guards, and curated palettes derived from one brand colour. Each has a proven pattern elsewhere: Sanity and Contentful, WCAG, Pic-Time, Okta, Material and Stripe.
- "Regal" in the evidence means restraint: serif plus sans type, a muted palette with one action colour, real high-quality photography, generous space and tabular figures. It does not mean more decoration. The top-tier products limit sponsor freedom (Tamarac's Starter template, AngelList's staff-built design) to protect the result.

---

## 6. Could not verify

- Juniper Square: logo, colour fields, custom domain, email branding, image specs.
- AppFolio: custom portal URL. Search results attribute it to AppFolio content, but the pages I opened directly did not show it.
- InvestNext: custom domain. Third-party listing only.
- SponsorCloud / SyndicationPro: custom portal domain. Not found.
- Carta: LP-portal logo or colour branding. Not found.
- Altvia, Dynamo, Passthrough and iCapital: field-level branding options. Only marketing or third-party claims found.
- Addepar, Black Diamond and Orion: field-level visual branding. Orion "logo and colors" confirmed only at marketing level; Black Diamond not found.
- Yieldstreet: not a white-label sponsor portal; nothing found.
- Any investor-portal product with alt text, focal points, a stock library, image-quality checks, contrast guards, custom fonts (self-serve), social-link fields, or a custom disclaimer or footer as a brand setting: none found.
- Private-bank client portal internals (J.P. Morgan, Goldman, UBS): proprietary, with no public design specs beyond the typography and colour systems cited.
- UXDA's exact palette and typography, and the Coutts typeface names and hex values: not in readable sources.
- The NN/g "white space improves comprehension up to 20%" figure: unverified.
- Squarespace automatic contrast checking: unverified.

---

## Option catalogue

Product names in the third column are those with public evidence found in this research. An empty or "none found" entry means no public evidence, not proof of absence.

| Option | What it controls | Products with it (public evidence) | Table stakes or rare |
|---|---|---|---|
| Primary logo | Logo in portal header and dashboard | InvestNext, SponsorCloud, Agora, Covercy, AngelList, Allvue, Orion, Tamarac, Anduin, AppFolio (reports) | Table stakes |
| Logo on login and sign-up page | Branded first screen | SponsorCloud, Anduin, AngelList (institutional) | Common |
| Dark-mode logo variant | Logo legible on dark backgrounds | Tamarac | Rare |
| Favicon | Browser-tab icon | SponsorCloud | Rare |
| Primary brand colour | Accent, buttons, highlights | Agora, Covercy, AngelList, SponsorCloud, Allvue, Orion, Tamarac | Table stakes |
| Secondary colour | Second accent | AngelList | Rare |
| Full colour roles (text, background, dividers, utility gains and losses) | Whole-UI palette | Tamarac (from a Starter template; some colours locked) | Rare |
| Dashboard background and font colour | Dashboard surface and text | InvestNext | Rare |
| Light and dark colour modes | Theme modes offered to investors | Tamarac | Rare |
| Custom fonts | Typeface | AngelList institutional (bespoke, staff-built); no self-serve picker found | Rare |
| Custom portal domain or subdomain | Portal URL on sponsor's domain | Agora, Covercy, Anduin, Mortgage Automator; AppFolio Premier (unconfirmed); InvestNext add-on (third-party) | Common, often paid tier |
| Emails from sponsor's domain | From-address on sponsor domain (DNS) | Cash Flow Portal, SponsorCloud, Anduin, Mortgage Automator, Covercy (domain in emails) | Common |
| Logo in system emails | Branded notifications | Cash Flow Portal, Covercy | Table stakes |
| Advanced email design (header, footer, images, presets) | Email look | Anduin; Carta (customisable document-share email text) | Rare |
| Notification signature | Sign-off on automated emails | SponsorCloud | Rare |
| Branded PDF reports and notices | Logo and colours on reports and capital calls | Covercy, AppFolio, Cash Flow Portal, Carta (capital-call templates) | Common |
| Login-page background image | Hero picture on login | SponsorCloud (1440x1005), AngelList institutional, Mortgage Automator | Rare |
| Custom login or welcome message | Text on login or dashboard | InvestNext, AngelList (welcome banner via support) | Rare |
| Portal home cover or banner image | Hero image on investor home | AngelList, Juniper Square ("custom imagery"), Allvue ("images") | Rare |
| Hero or firm-level metrics | Headline figures on home | Juniper Square | Rare |
| Homepage visibility control | Show or hide default home | Juniper Square | Rare |
| Offering cover or showcase image | Main offering picture | InvestNext (16:7, 1280x560), Verivest (banner), Republic | Table stakes for offering pages |
| Offering photo gallery | Multiple asset photos | InvestNext, Covercy (grid or slideshow), Verivest, Dynamo (third-party) | Common |
| Gallery display mode | Grid versus slideshow | Covercy | Rare |
| Images inside offering text | Inline pictures with size and alignment | Covercy | Rare |
| Video on offering | Embedded video | Covercy (YouTube), InvestNext | Common |
| Team section with photos | Sponsor team bios and headshots | Covercy | Rare |
| Section rename, reorder, hide | Offering page layout | Covercy | Rare |
| Offering visibility by investor segment | Who sees which offering | InvestNext, Covercy | Common |
| Track-record showcase | Sponsor credentials page | Cash Flow Portal | Rare |
| Multi-language portal | Investor UI language | Covercy (English, Spanish, Hebrew) | Rare |
| Preview as investor before publishing | Safe change review | Juniper Square (any investor, drafts), SponsorCloud (login page), Covercy (NDA view) | Rare |
| Configurable dashboards | Which data LPs see | Allvue, Juniper Square, Addepar, Orion | Common |
| Embedding in sponsor's own site | Investor never leaves sponsor's site | Passthrough | Rare |
| Image focal point or crop | Safe cropping across screens | None found in investor portals (Sanity, Contentful have it) | Absent; opportunity |
| Image alt text | Accessibility of photos | None found (required by WCAG 1.1.1) | Absent; opportunity |
| Stock-image library | Ready-made imagery | None found (Unsplash API possible under strict terms) | Absent |
| Image-quality warning | Blocks blurry uploads | None found in investor portals (Pic-Time, PublicInput patterns) | Absent; opportunity |
| Automatic contrast guard | Keeps brand colours readable | None found in investor portals (Okta does it) | Absent; opportunity |
| Curated palette from one brand colour | Prevents clashing colours | Tamarac Starter template (partial); pattern in Material 3, Stripe | Rare |
| Social links and custom disclaimer or footer as brand settings | Footer content | Not found as documented settings | Unverified |
