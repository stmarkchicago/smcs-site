# Phase 1 review guide

How to read the `phase-1/foundation` branch in order. Each step says what to open, what to look for, and what proves it.

## 0. Run it first (10 minutes)

```
npm install
npm run content:import
npm run build && bash tools/serve.sh
npm run check:crawl        # expect: all checks passed
npm run check:fidelity     # expect: 25 of 25 pages identical
npm test                   # expect: 11 passed
npx playwright test tests/pages.spec.ts tests/behaviour.spec.ts   # expect: 38 passed
```

Then open http://localhost:3000 and, beside it, `Documentation/.../mockups/home.html` in the browser. Click through a few pages on each. Resize to a phone width. Turn JavaScript off in devtools and reload.

## 1. The contract: block inventory → schema

- `tools/generate-schema.ts` → reads the school's `block-inventory.md` tables.
- `app/schema/blocks.generated.ts` → the output: a Zod schema and a field spec per block (34). The CMS forms will be generated from `BLOCK_SPECS`.
- Look for: the enum parsing (the inventory writes `enum:parchment|ivory` with unescaped pipes), the implicit fields added at the top of the generator (`EXTRA_FIELDS`), and that every content file validates with zero warnings (`npm run content:import` prints none).

## 2. The text of record: content files → data

- `tools/lib/content-parser.ts` → the `:::` block format (front matter, `key: value`, `key: |` multi-line, `[item]`).
- `tools/import-content.ts` → the "effective package" (addendum files laid over the package), validation against the schema, the page map from the menus, image copy with the two withdrawn files excluded, `data/site.json`.
- `tools/seed/settings.json` → the site settings the inventory says come from `site.json` (which the school did not ship): recovered from the mockups' header, footer and structured data, plus directive Part 4. Check every address and label against the directive.

## 3. The markup rules

- `app/lib/render.tsx` → read the header comment, then `inline()` and `md()`. These reproduce how the mockups render the content files: bold, italic, links, `[[CONFIRM]]` numbering, `nowrap` on year ranges and phone numbers, lists, headings, verse figures, the cross ornament.
- `tests/unit/render.test.tsx` → the rules as examples.

## 4. The document and routes

- `app/root.tsx` → the `<head>` (title, description, self-hosted fonts, the design system's script, JSON-LD `School`), the body frame (skip link, crimson rules, header, footer), the 404 page. Note what is absent: no `<Scripts />`, so the public pages ship no React runtime; `public/site.js` (the mockups' own 8 KB script) adds the behaviour.
- `app/routes.ts`, `app/routes/page.tsx`, `app/routes/home.tsx` → address lookup, 404 status, the two 301 redirects, titles with a hyphen.
- `app/routes/sitemap.ts`, `app/routes/robots.ts`.
- `app/components/Header.tsx`, `Footer.tsx` → everything comes from the settings; `aria-current` marks the open page; the NKJV notice sits in the footer on the six pages that quote it.

## 5. The blocks

`app/blocks/index.tsx` is the registry; then one file per block. Read them in page order against the mockup of the page that uses them:

| Page to compare | Blocks |
|---|---|
| home | hero-home, identity-bar, mission, programs-stepper, pillars, cards-3, faith-band, partnering, closing-band |
| about-st-marks | hero-page, prose, two-column, quote-band, fact-strip |
| programs-overview | cross-divider, figure, cards, table-band, explore-grid, feature-grid |
| apply, inquire | steps-diagram, cta-inline, form-embed |
| faqs | faq |
| faculty-staff | staff-grid |
| events-calendar | filter-bar, seasonal, card-list, calendar |
| school-families | resource-list |
| privacy-policy | document |

`notice` has no page yet (the inventory says so).

## 6. The proof

- `tools/check-fidelity.ts` → how the comparison works: both documents parsed, review aids removed (`.mockup-notes`, `.prov`, captions), mockup links mapped to production addresses, attributes sorted, text whitespace collapsed, then a line diff. "Identical" means the body DOM is the same.
- `tools/check-crawl.ts` → the punch list's own checks, one `PASS/FAIL` line each.
- `tests/pages.spec.ts`, `tests/behaviour.spec.ts`, `tests/visual.spec.ts` → the browser.
- `tools/out/screenshots/` after the visual run → `<slug>-<width>-site.png`, `-mockup.png`, `-diff.png`.

## 7. Decisions to confirm or overturn

1. No client-side React on the public pages (SSR only + the design system's script). Reversible: add `<Scripts />` to `app/root.tsx`.
2. `[[CONFIRM: …]]` marks render visibly, as the mockups do, until the school answers them. The CMS will gate publishing on them.
3. Provisional captions are held in the data and hidden by the `showProvisionalCaptions` setting (the "one switch" the punch list asks for).
4. The Our Sacred Commission cards render gold-topped as the mockups and inventory do; the directive text says Brand Blue. Flagged for the school; one-line change in `tools/seed` or the content when they rule.
5. JSON-LD uses type `School` (punch list) rather than `EducationalOrganization` (mockups); grades served go in `description` because schema.org has no grades property.
6. Fonts: the Google Fonts latin-subset woff2 files, deduplicated to one variable file per family and style, licensed under the SIL OFL.

## 8. What Phase 1 does not do

- No CMS, no Cosmos DB, no Blob storage, no Entra ID (Phase 2).
- No Azure deployment; the `Dockerfile` builds the container for Container Apps but nothing is provisioned (Phase 3).
- No analytics (App Insights, Phase 3).
- No WebP conversion of photographs; the package's JPEGs are served as they are (the media pipeline is part of the CMS).
- The 27 open `[[CONFIRM]]` marks remain the school's.
