# St. Mark Christian School website — Project Fundamentals

Prepared 16 October 2026 · Phase 0 (no build started)

## 1. What this project is

- Deliverable → production site at new.stmarkchristian.school (later www.stmarkchristian.school) + a block CMS for school editors
- Governing spec → Website Design Directive V6, 30 Sep 2026 (`261005-SMCS-V6-Design-Package/.../260930-SMCS-V6-Design-Directive.docx`)
- IT requirements → Punch List, 5 Oct 2026 (`261005-SMCS-Website-Punch-List-IT.docx`)
- Changes since → Addendum 1, 9 Oct 2026: replaces 10 content files + 10 mockups, adds `images/our-approach.png`, withdraws `our-approach-pillars-placeholder.png` and `staff-greeson-chelsea.jpg`, roster → 18
- Authority order when sources disagree → Commitments Document → Directive V6 → Addendum 1 → Punch List → content files → mockups → vendor templates
- Vendor (Sitebrewers) WordPress sandbox → reference only; our build works from the mockups and `site.css`, never from the templates

## 2. What already exists (verified 16 Oct 2026)

| Fact | Evidence |
|---|---|
| Live SPA on Azure Static Web Apps | `new.stmarkchristian.school` → `white-rock-046f2070f.7.azurestaticapps.net` |
| Every address returns the same 1,002-byte shell, status 200 | `/`, `/admissions/faqs`, `/robots.txt`, `/does-not-exist-xyz` |
| API on Azure Functions + Cosmos DB | `/api/settings`, `/api/pages` (18), `/api/staff` (17), `/api/events` (2), `/api/voices` (1), `/api/testimonials` (3); docs carry Cosmos `_rid/_etag` |
| Blob storage exists | `smcswebsitestorage.blob.core.windows.net/media/…` |
| Editor sign-in exists | `/admin` → 302 `/.auth/login/aad` (SWA built-in Entra ID) |
| Data model is rich text, not blocks | page docs: `blocks: ['richText']` or `[]`; `body` HTML |
| Punch-list defects confirmed in the bundle | `calendlyUrl` ×12, `"Coptic Orthodox"` ×5 in `/assets/index-7EKX5XAx.js` |
| Public API leaks a session-tokened FACTS URL | `/api/settings.calendlyUrl` carries `sessionId=…` |

Conclusion → the Azure tenant, Cosmos, Blob and Entra already exist. The front end and CMS are rebuilt; the infrastructure is reused if we get access.

## 3. The design package, measured

- Pages → 25 (home + 23 + privacy) · content files → 25 · mockups → 25 + `home-pill-header.html` (alternate header)
- Blocks → 34 in `block-inventory.md` · 31 used by content · `header`/`footer` fed by site settings · `notice` unused · 0 unknown blocks
- Content format → front matter (`slug`, `title`, `description`, `scripture_notice`, `header_style`) + `::: block` … `:::` sections with `key: value`, `body: |`, repeated `[item]`
- Design system → `mockups/assets/site.css` (79,789 bytes, tokens + one section per block) · `site.js` (8,777 bytes, dependency-free, progressive) · both are production-grade and portable as-is
- Fonts → Cormorant Garamond · EB Garamond · Source Sans 3 (all SIL OFL) → self-host in production
- Palette → 8 colours, WCAG 2.2 AA enforced; the build needs a palette/contrast checker like the directive's `qa.py`
- Images → 66 files, 17.0 MB; heroes 1920-2400 px; crest 320 px; diagram 900 px
- Not shipped → `site.json` (site settings). Recoverable from `mockups/home.html` header, footer and `ld+json`
- Open `[[CONFIRM]]` marks after the addendum → 27 (events 10 · privacy 6 · faculty 4 · voices 4 · news 3); 5 of the privacy marks are IT's to answer
- Owed by the school → full-size headshots for Samantha Florey (157×196 now) and Katharine Kotecki (142×178 now); commissioned program-symbol set (Lower/Upper Elementary symbols are 14-16 KB placeholders); biographies; seed News/Voices/Events; Gala details
- Spec conflict found → Our Sacred Commission card top border: directive says Brand Blue (Part 2, §6.5); inventory default and mockup render gold (`class="card accent-gold"`). Directive governs → build Brand Blue, flag to the school.

## 4. Non-negotiable launch requirements (from punch list §1 + directive §13)

1. Every page server-rendered or prerendered → `curl` returns the H1 and full text with no script
2. Per-page `<title>` "Page - St. Mark Christian School" (hyphen) + description from each content file
3. Real `sitemap.xml` (25 addresses) and `robots.txt`; real 404 status
4. JSON-LD `School` (schema.org) with name, address, telephone, grades, social links
5. 301s: `/formation/our-coptic-orthodox-faith` → `/formation/our-orthodox-faith`; `/programs/the-montessori-method` → `/programs/the-montessori-environment`; at cutover every Squarespace address (from its sitemap, `/donate` included)
6. No `noindex` in production; no Squarespace-hosted images; fonts self-hosted; no Google-served fonts
7. Analytics → page views + 2 events only; no retargeting, no session recording, no cross-site tracking
8. FACTS URLs without query strings; Inquire → Inquire page or FACTS form; Apply → FACTS application
9. Review aids stripped: "Mockup notes" panels, "Final shot…" captions, the Middle School invisible character

## 5. Recommended architecture (for approval)

### Front end
- React Router v7 framework mode (Vite + React 19) with **SSR** → one codebase can also `prerender` if we ever want static output
- Why SSR over prerender → editors publish and the page is live immediately; 404/redirects/sitemap/robots are ordinary server routes; no CI rebuild per edit
- Alternative kept open → stay on Static Web Apps and prerender all 25 pages + collections, rebuilding on publish (cheaper, 2-5 min publish latency)

### Hosting
- Azure App Service (Linux, Node 22) running one Node process: public site + `/admin` CMS + `/api`
- Cosmos DB (serverless) · Blob storage (existing account) · Entra ID via Easy Auth or MSAL · Application Insights for host logs only
- Indicative cost → App Service B1 ≈ $13/mo; Cosmos serverless + Blob ≈ a few dollars/mo

### Data model (Cosmos containers)
- `pages` → slug, title, description, scripture_notice, header_style, `blocks[]` (typed by inventory), draft/published versions, confirm flags
- `collections` → news, events (+ gala state), voices, staff, testimonials, program stages, school-day facts, forms/resources, finding-us
- `settings` → single doc: contact, social, menus + Forthcoming tag, CTA labels/destinations, header style, identity-bar items, footer links, St. Clement quotation, FACTS addresses, caption switch
- `media` → blob metadata, alt text (required), generated variants (WebP; 2400/1400/1200 max widths)
- `redirects` → source → target, 301
- `audit` → who changed what, when

### Schema as the contract
- `block-inventory.md` → Zod schemas → TypeScript types → used by (a) the SSR renderer, (b) the CMS form generator, (c) the content importer, (d) a validator that fails the build on an unknown block or missing required field

### Design system
- Port `site.css` + `site.js` verbatim; each block component reproduces the mockup's DOM exactly
- QA → Playwright screenshots of our render vs the mockups at 1440/1280/980/640 widths; palette + contrast checker; the three `curl` checks from punch list §1

### CMS
- Entra ID sign-in; roles: editor, admin
- Page editor = ordered list of blocks with forms generated from the schema; collections CRUD; settings; media library with alt-text required
- Draft → preview → publish; `[[CONFIRM]]` fields block publish until resolved; Gala three-state switch; provisional-caption switch
- Importer seeds everything from the effective package (package + addendum overlay) and migrates the live staff/testimonials/events/voices

## 6. Phasing

- Phase 0 (done) → fundamentals, source audit, worklog
- Phase 1 (done, 17 Oct 2026, branch `phase-1/foundation`) → schema from inventory, importer, design-system port, all 25 pages rendered by SSR; passes the punch-list checks, DOM-identical and pixel-identical to the mockups. See `REVIEW-GUIDE-phase-1.md`.
- Phase 2 (done, 17 Oct 2026, branch `phase-2/cms`) → Entra ID sign-in, block editor, draft/preview/publish with the CONFIRM gate, collections, settings, image library, audit log. See `REVIEW-GUIDE-phase-2.md`.
- Phase 3 (built, not deployed, 18 Oct 2026, branch `phase-3/launch`) → Express server with App Insights, Bicep + GitHub Actions, Squarespace 301 map, `LAUNCH-CHECKLIST.md`, `PRIVACY-ANSWERS-draft.md`. Deployment waits on Azure access. See `REVIEW-GUIDE-phase-3.md`.

## 7. Owner decisions (16 Oct 2026)

1. Access → the church holds an Azure subscription; project lead's access is pending. Resolve when infrastructure work starts.
2. Hosting → Azure Container Apps running the SSR app (one container: site + /admin + /api). Replica and cost settings (scale-to-zero vs. always-on) are the church's call, since the church pays for hosting; present both at Phase 3.
3. Editors → multiple, authenticating via Entra ID; count unknown. Design for multi-user roles from the start.
4. Launch target → none imposed.
5. Analytics → Azure Application Insights.
6. Role → project lead is the punch list's "IT" and owes Fr. Theo the five privacy answers (§7).

### Analytics implications to settle before Phase 3
- App Insights JS SDK sets `ai_user` and `ai_session` cookies by default. Options: `disableCookiesUsage: true`, or log page views server-side from the SSR app with no client script. Server-side is recommended → the policy can say "This site does not set cookies."
- App Insights masks client IPs to 0.0.0.0 by default; retention defaults to 90 days (configurable 30-730). These become answers to privacy items 2, 4 and 5.
- The inquiry form is a FACTS iframe on another origin → its submission cannot be observed from our page. The site can count clicks into the form and "Request a Visit"; the "form sent with visit choice" figure must come from FACTS. Tell Fr. Theo before the policy wording is fixed.
