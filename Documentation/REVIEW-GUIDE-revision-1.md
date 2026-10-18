# Revision 1 review guide: the vendor look, and content types as data

Branch `revision-1/template-1-and-objects`, stacked on `phase-3/launch`. Two changes asked for on 18 October 2026: the site matches the vendor's template 1 (sitebrewers.com/stmark) rather than the school's directive palette, and the CMS models its content as objects an administrator can shape, with as little hard-coding as possible.

## 0. Run it first

```
npm run content:import && npm run cms:seed -- --force
npm run build && bash tools/serve.sh
npm run check:fidelity                 # 25 of 25: the markup is unchanged, only the stylesheet
npm run check:crawl                    # all pass
npm test                               # 25 passed
npx playwright test tests/admin.spec.ts tests/launch.spec.ts tests/pages.spec.ts tests/behaviour.spec.ts   # 54 passed
npx playwright test tests/visual.spec.ts   # photographs every page at 4 widths into tools/out/screenshots, no sideways scroll
```

Open http://localhost:3000 next to https://sitebrewers.com/stmark/. Then http://localhost:3000/admin, sign in as `admin`, open **Site settings** and **Content types**.

## 1. The vendor look (template 1)

What template 1 is: one WordPress homepage built by Sitebrewers (plugin `smc-homepage`), navy and gold (`#1c2f5e`, `#121f42`, `#c29b45`), Spectral for headings, Hanken Grotesk for text, arch-shaped photographs, a numbered journey rail, a mist-grey proof band. Its interior pages do not exist (they answer 404), so the interior pages here are designed in the same language.

- `app/themes/vendor.css` → imports the base stylesheet (the mockups' design system, which already carries template 1's structure) and re-expresses it in template 1's tokens and section styling: the header and hero, the numbered stepper, open columns over hairlines for the cards, the proof band for the testimonials, the closing band and footer, and every interior block. The school's own devices are removed: crimson rules, Coptic crosses, drop caps, small-caps labels.
- `public/fonts/fonts-vendor.css` → Spectral and Hanken Grotesk, self-hosted (OFL).
- `app/root.tsx` → picks the theme's stylesheet and fonts from the settings and emits the theme's colour tokens as CSS variables, so the palette can be tuned in the CMS without a build.
- The markup did not change: `npm run check:fidelity` still finds every page identical to its mockup; the school's text is untouched.
- The classical theme (the directive's palette) remains available: Site settings → theme → name = `classical`; `VISUAL_MODE=mockup npx playwright test tests/visual.spec.ts` then compares it with the mockups pixel by pixel.

To check: `tools/out/screenshots/*-site.png` after the visual run, against the vendor's page.

## 2. Content types as data

- `app/cms/objects.ts` → an object type is a name plus fields; field types are the inventory's plus `object` (a nested group), `array` (a repeated group) and `map` (key/value pairs); each field may carry a validation `pattern` with its `message`. The site settings are the `site` singleton type; the five collections are types; all are seeded from `DEFAULT_TYPES` and then live in the repository, editable in the CMS. Fields the pages read are `locked`: an edit may add or reorder fields but cannot remove or retype those.
- `app/cms/forms.tsx` → one form generator for every field type, nested objects and arrays included; the typed read-back; the add/remove/move intents of repeated groups.
- `app/routes/admin.objects.$type.tsx` and `.$id.tsx` → every collection's list and form, and every singleton's form (the settings), generated from the type. The hand-written settings form is gone (`/admin/settings` and `/admin/collections/…` redirect).
- `app/routes/admin.types.tsx` and `.$name.tsx` → administrators add types, add fields, set enum values, defaults, patterns and hints; nested fields as JSON.
- `app/cms/service.ts` → records and singletons validated against their type's fields; a block's `source` must name a collection type (any, not a fixed list); types saved with `validateType`.
- `app/cms/resolve.ts` → a record becomes a block item generically (every field, less the CMS's own), so a new field on a type reaches the page as soon as a block uses it.
- `tests/admin.spec.ts` → adds a type, adds a field, creates a record with it, confirms a locked field cannot be removed.

What remains hard-coded, and why: the keys the header, footer and document read from the `site` singleton (hence `locked`), and the block inventory itself (the school's contract: `tools/generate-schema.ts`). A new block type still needs a component.

## 3. The two decisions explained

1. **"No React on the public pages, React on the CMS."** Every page is built on the server by React, as HTML. For a visitor, that HTML is complete on arrival: nothing downloads a JavaScript framework, nothing re-renders in the browser, and the page reads fully with scripts off (the directive's §6.1 and the punch list's first item). The only script a visitor gets is the design system's own 8 KB file (menus, drawer, stepper, scroll reveal) plus the 1 KB event beacon. The CMS at `/admin` is different: its forms benefit from the React runtime in the browser (submit without a full reload, keep what was typed when a row is added), so there, and only there, the page loads it. Reversing it is one line (`<Scripts />` in `app/root.tsx`); it would add about 100 KB of JavaScript to every public page for no visible gain.
2. **The title suffix** is now stored as `- St. Mark Christian School` (no leading space) and the renderer puts the space in, because the generic form trims text fields; a form-saved suffix had lost its space during testing.

## 4. Revision 2: the hero takes an image or a video

Branch `revision-2/hero-video`, stacked on revision 1. The homepage hero block has an optional `video` field (MP4 or WebM, chosen from the image library, which now accepts those two formats and keeps them as uploaded under `videos/`). The photograph stays as the poster and the fallback. `public/hero-video.js` (under 1 KB) loads the clip only where motion is allowed, no data saver is on and the screen is 900 px or wider, and fades it in once it plays; with reduced motion the photograph stands alone. `/videos/*` is served from the site's storage with byte ranges. Without a video the markup is unchanged (fidelity 25 of 25).

- `tools/generate-schema.ts` (the `video` field) · `app/blocks/hero-home.tsx` · `app/cms/media.ts` (`isVideo`, `processMedia`) · `app/cms/service.ts` (uploads) · `app/routes/videos.ts` · `app/routes/admin.media*.tsx` · `public/hero-video.js` · `app/site.css`.
- `tests/admin.spec.ts` → uploads a clip, sets it on the hero, publishes, checks the markup and the reduced-motion fallback, and that the clip cannot be deleted while in use.

The "Plan Your Visit" header link remains deferred.

## 5. Not done

- Template 1's hero video, scroll-progress bar and "Plan Your Visit" header link are vendor demo content, not school content, and were not carried over; say if any of them should be.
- The vendor's homepage section set differs from the school's approved page (six stages vs. five programs, a "Results" statement, an application-process band); the school's content files decide the sections, so the page keeps the school's.
