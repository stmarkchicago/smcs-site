# St. Mark Christian School — Website

Rebuild of the St. Mark Christian School website and its block CMS. Every page is rendered on the server from the school's content files (Website Design Directive V6, 30 September 2026), assembled only from the blocks of the school's block inventory, in the look of the vendor's template 1 (the `vendor` theme, the default since the owner's decision of 25 October 2026). The directive's own palette and type remain as the `classical` theme, one setting away; the directive's Parts 2 and 3 are set aside while the vendor look is the default.

## Run it

```
npm install
npm run content:import    # Documentation/ → data/seed/site.json (idempotent)
npm run cms:seed          # seed → the CMS repository (data/cms) and media store (data/cms/media)
npm run build
npm run start             # http://localhost:3000 · the CMS at /admin (server.js: Express, compression, /healthz, Application Insights)
```

`npm run dev` serves the app with hot reload on port 5173. Copy `.env.example` to `.env` for sign-in and storage settings; without any, the site runs on JSON files with the development sign-in.

## Check it

| Command | What it proves |
|---|---|
| `npm run check:crawl` | The school's acceptance checks (punch list §1): H1 and text in a plain fetch, titles with a hyphen, sitemap of 25 addresses, robots file, 404 status, the two 301 redirects, no noindex, no Squarespace or Google-hosted assets, alt text, structured data |
| `npm run check:fidelity` | The rendered body of every page is identical to the school's mockup of it, after the review aids are removed; differences land in `tools/out/fidelity/` |
| `npm run check:contrast` | The directive's checking script (§2.1): every text colour on every page against its background, WCAG 2.2 AA, under both themes; under the classical theme every colour must be one of the directive's eight. Needs the test CMS (`CMS_DATA_DIR=tools/out/cms-test`) |
| `npm test` | Unit tests for the content parser and the inline/paragraph markup rules |
| `npx playwright test tests/launch.spec.ts` | The production server: health, compression, caching, every Squarespace address redirecting, no cookie on public pages, the two analytics events and nothing else |
| `npx playwright test tests/admin.spec.ts` | The CMS: sign-in, editing a block, draft preview, the CONFIRM publish gate, publishing, collections, settings, the image library |
| `npx playwright test tests/pages.spec.ts tests/behaviour.spec.ts` | Every page loads with no console errors or missing assets; fonts come from the site; the header, menus, phone drawer, stepper and reduced-motion behaviour; pages read fully without JavaScript |
| `npx playwright test tests/visual.spec.ts` | Every page at 1440, 1280, 980 and 640 px: with the vendor theme (the default) photographed into `tools/out/screenshots/` and checked for sideways scroll; `VISUAL_MODE=mockup` switches the test CMS to the classical theme and compares every page pixel by pixel with its mockup |

The check and Playwright commands expect the production server on port 3000 (`npm run build && bash tools/serve.sh`).

## How it is put together

```
Documentation/            the school's packages: directive, mockups, content files, block inventory (source of truth)
tools/generate-schema.ts  block-inventory.md → app/schema/blocks.generated.ts (Zod schemas + field specs)
tools/import-content.ts   content files (package + addendum) → data/seed/site.json (pages, settings, collections, image sizes)
tools/seed/settings.json  the site settings (contact, menus, footer, CTAs, FACTS addresses, redirects)
app/root.tsx              the document: head, header, footer; no React runtime is shipped to the public pages
app/routes/page.tsx       looks a page up by its address; 404 and the 301 redirects
app/routes/sitemap.ts     sitemap.xml · app/routes/robots.ts  robots.txt
app/blocks/*.tsx          one component per block of the inventory (34)
app/lib/render.tsx        the content files' markup rules (inline marks, paragraphs, CONFIRM marks, nowrap)
app/lib/site.server.ts    what the routes read: the published site from the CMS
app/cms/                  the CMS: repository (JSON files or Cosmos DB), media store (local or Blob), sign-in (Entra ID),
                          collections, the write path with its audit log and CONFIRM gate, form generation
app/routes/admin*.tsx     the CMS screens · app/routes/preview.$slug.tsx  draft preview · app/routes/images.ts  /images/*
tools/seed-cms.ts         fills an empty repository from the seed and the package's images
tools/seed/redirects-squarespace.json   every old Squarespace address → its new page (joined into the settings)
server.js                 the production server (Express) · app/analytics.server.ts  page views + two events, server-side
infra/                    Bicep for Container Apps, Cosmos DB, Storage, Application Insights, with the deployment steps
.github/workflows/        ci.yml (every check on every push) · deploy.yml (image → GHCR → Container Apps) · seed.yml
app/site.css              the design system, as the mockups ship it (the classical theme) · public/site.js  its script
app/themes/vendor.css     the vendor theme (template 1's layout in navy and gold, with the directive's three typefaces), the default · public/vendor.js  its polish (scroll progress, photograph reveal)
app/cms/objects.ts        the content model as data: object types (the site settings, the collections) with editable fields
public/hero-video.js      plays the homepage hero's optional clip (MP4/WebM from the library) where motion is allowed; the photo is its poster
public/fonts/             Cormorant Garamond, EB Garamond, Source Sans 3, self-hosted (SIL OFL)
tests/                    Playwright suites and unit tests
```

When sources disagree: Directive V6 → Addendum 1 → Punch List → content files → mockups.

Project findings and decisions: `Documentation/PROJECT-FUNDAMENTALS.md`. Review guides: `Documentation/REVIEW-GUIDE-phase-1.md`, `-phase-2.md`, `-phase-3.md`, `-revision-1.md` (the vendor look, the object-driven CMS, the hero video, revision 3: the contrast checker, and revision 4: the template-1 polish and the CMS's live preview). Launch: `Documentation/LAUNCH-CHECKLIST.md`, `Documentation/PRIVACY-ANSWERS-draft.md`, `infra/README.md`.

## Status

Phase 1 (foundation): the twenty-five pages rendered on the server, passing the school's checks. Phase 2 (CMS): editors sign in, edit pages block by block, preview drafts, publish past the CONFIRM gate, keep the collections, settings and images. Phase 3 (launch): the production server with server-side measurement, the Azure infrastructure as code, CI/CD, the Squarespace redirect map, the launch checklist and the privacy answers. Deployment waits on access to the church's Azure subscription.
