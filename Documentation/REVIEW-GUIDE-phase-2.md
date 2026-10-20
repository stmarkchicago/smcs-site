# Phase 2 review guide: the CMS

How to read the `phase-2/cms` branch (stacked on `phase-1/foundation`) in order.

## 0. Run it first (10 minutes)

```
npm install
npm run content:import          # Documentation/ → data/seed/site.json (pages, settings, collections, image sizes)
npm run cms:seed                # seed → data/cms (JSON files) and data/cms/media (the package's images)
npm run build && bash tools/serve.sh
npm run check:fidelity          # expect: 25 of 25 pages identical (the public site now reads the CMS)
npm run check:crawl             # expect: all checks passed
npm test                        # expect: 21 passed
npx playwright test tests/admin.spec.ts tests/pages.spec.ts tests/behaviour.spec.ts   # expect: 46 passed
```

`tools/serve.sh` runs the server with the development sign-in and a seeded copy of the content under `tools/out/cms-test`, the same way the Playwright suite does. Open http://localhost:3000/admin, sign in with any name as `admin`, and:

1. Open a page, open a block, change a line, save, click "Preview the draft". The live page is unchanged until you publish.
2. Open Events & Calendar: publishing is blocked by its open CONFIRM marks; an administrator may override, an editor may not.
3. Open Collections → Faculty & Staff: add a person; the live Faculty & Staff page shows them at once (collections are not drafted).
4. Open Images: upload a JPEG; it is stored as WebP with 2400/1400/1200 variants and served from `/images/...`. Alt text is required.
5. Open Settings: turn "Show the provisional photograph captions" on and reload the homepage.

## 1. The model

- `app/cms/types.ts` → a page holds a draft and a published version; collections, media, audit entries, settings.
- `app/cms/collections.ts` → the five collections of punch list §3 (news, events, voices, staff, testimonials) with their fields. Every record carries the fields of the block item that shows it.
- `app/cms/resolve.ts` → a block with `source: <collection>` renders the collection's active records as its items. The importer gives `staff-grid`, `partnering` (testimonials) and the three `card-list` blocks their sources, so the roster and the entries are held once.
- `tools/generate-schema.ts` → `source`, `category` and `limit` added to those blocks; required text fields must be non-empty.

## 2. Storage

- `app/cms/repository.ts` → the interface and `getRepository()` (Cosmos DB when `COSMOS_ENDPOINT` is set, else JSON files).
- `app/cms/repository.file.ts` → development and tests; atomic writes.
- `app/cms/repository.cosmos.ts` → containers `pages`, `records` (partitioned by collection), `settings`, `media`, `audit`; key or managed identity. Not yet exercised against a live account (no Azure access in this session); the interface is covered by the file implementation's tests.
- `app/cms/media.ts` → the media store (local or Blob), image processing with sharp (WebP + variants; PNG and SVG kept), safe file names.
- `app/routes/images.ts` → `/images/*` streams from the store, so a replaced image changes everywhere at once. `public/images` is gone.
- `app/cms/site.server.ts` → the published site, cached 60 s (0 in tests), invalidated on every publish.
- `tools/seed-cms.ts` → fills an empty repository from the seed and the package's images.

## 3. Sign-in

- `app/cms/auth.server.ts` → cookie sessions; Entra ID with OpenID Connect and PKCE (`openid-client`); roles from app roles, groups, `ENTRA_ALLOW_ALL_USERS` or `CMS_ADMINS`; the development form (`AUTH_MODE=dev`, refused in production unless `ALLOW_DEV_AUTH=true`).
- `.env.example` → every setting, with the Entra app registration's needs.
- `app/routes/admin.login.tsx`, `admin.auth.callback.tsx`, `admin.logout.tsx`.

## 4. The write path

- `app/cms/service.ts` → every change: validation against the inventory schema, the repository write, the audit entry, the cache invalidation. Read `publishPage` (the CONFIRM gate), `uploadMedia`, `deleteMedia` (refused while in use), `mediaUsage`.
- `app/cms/confirms.ts` → finds the marks (mockup notes excluded).
- `app/cms/forms.tsx` → form fields generated from the field specs, and the typed read-back.

## 5. The screens

- `app/routes/admin.tsx` → the shell and navigation. `app/root.tsx` gives `/admin` its own document (`app/admin.css`, the React runtime for its forms); the public pages still ship none.
- `admin._index.tsx` dashboard · `admin.pages.$slug.tsx` page editor (blocks, order, insert, publish, unpublish, discard, page details) · `admin.pages.$slug.blocks.$index.tsx` block form (fields, items, add/move/remove) · `admin.collections.$name.tsx` and `.$id.tsx` · `admin.settings.tsx` (administrators) · `admin.media.tsx` and `admin.media.$.tsx` · `admin.confirms.tsx` · `admin.audit.tsx`.
- `app/routes/preview.$slug.tsx` → the draft rendered with the public layout, behind sign-in, `noindex`.

## 6. The proof

- `tests/unit/cms.test.ts` → the CONFIRM gate, draft/published separation, block moves and defaults, validation, collection binding, form read-back, roles, image processing.
- `tests/admin.spec.ts` → the browser flows listed in step 0.
- The Phase 1 checks still pass against the CMS-backed site (fidelity 25/25, crawl, pages, behaviour).

## 7. Decisions to confirm or overturn

1. Collections are live on save (no draft); pages are drafted and published. Simple for editors; say if events or news should be drafted too.
2. Only staff, testimonials and the three entry lists are bound to collections. Program stages, the School Day facts, the school forms and Finding Us stay inside their page blocks (the punch list calls them collections; they are edited in the block editor, held once on the page that uses them).
3. The block editor is a plain form per block, not a drag-and-drop canvas. It works without JavaScript and keeps every block to the inventory.
4. Uploaded photographs are stored as WebP; the seeded package images stay as shipped (JPEG/PNG) so the pages remain identical to the mockups.
5. Publishing over open CONFIRM marks is allowed for administrators only, and recorded as `page.publish.force`.

## 8. Not in this phase

- Cosmos DB and Blob Storage are implemented but not provisioned or exercised against Azure (Phase 3 provisions them; the seed job runs then).
- No `srcset` on the public pages yet (the markup stays identical to the mockups); the variants are generated and ready.
- No per-user permissions beyond admin/editor.
