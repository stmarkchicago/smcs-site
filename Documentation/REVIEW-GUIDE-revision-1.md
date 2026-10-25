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

## 5. Revision 3: the directive's palette and type are the default

Branch `revision-3/directive-compliance`, stacked on revision 2. An audit of the build against the directive on 18 October 2026 found that the vendor theme breaks Parts 2 and 3 (the eight colours; Cormorant Garamond, EB Garamond and Source Sans 3; the crimson rules, crosses, drop caps and small caps; the crest with nothing painted behind it) and two AA pairs (§2.1), while the classical theme passes. The directive is explicit (§2.2: "The palette sets the school apart from the vendor's navy and gold"; §6: template 1 "in the school's palette and type"), so until the school approves the vendor look in writing the site ships the directive's.

- `tools/seed/settings.json`, `app/root.tsx`, `app/cms/objects.ts` → `theme.name` defaults to `classical`; the vendor theme remains one setting away (Site settings → theme → name).
- `tools/check-contrast.ts` (`npm run check:contrast`, in CI) → the directive's checking script: every text colour on every page against its background, AA, under both themes; the eight-colour palette enforced under classical. Text over a photograph is listed, not measured; the visual tests cover it.
- `app/site.css` → the active stepper tile's fill is .07 rather than the mockup's .09, the one pair that measured 4.48:1; now 4.7:1. Fidelity (the DOM) is unchanged; the visual comparison stays under its threshold.
- `app/themes/vendor.css` → kept valid for the day the school chooses it: the crest's white backing and shadow removed (§6.2); the explore-tile tags are navy with white text and the arrows sky blue, so the theme passes AA too.
- `tests/visual.spec.ts` → the pixel comparison with the mockups is the default; `VISUAL_MODE=vendor` photographs the vendor theme.

Open with the school (`Documentation/LAUNCH-CHECKLIST.md`): the FACTS addresses keep the `districtCode` and `memberId` parameters the content files carry (the punch list's "no query string" is read as the session query); the two analytics events are "inquiry form opened" and "visit requested", since the FACTS form on another origin cannot report a submission; the hero video is beyond §6.3 and stays off until the school asks for it.

## 6. Revision 4: the template-1 polish, and a live preview in the editor

Branch `revision-4/template-polish-and-live-preview`, from `main` after the three phases merged. Two asks of 25 October 2026: the site is to look as close to the vendor's template 1 as possible (sitebrewers.com/stmark), and an editor should see what each field changes while typing it.

**The vendor look is the default again.** The owner's call, over the directive's Parts 2 and 3 (noted in `LAUNCH-CHECKLIST.md`). `tools/seed/settings.json`, `app/root.tsx`, `app/cms/objects.ts` → `theme.name` defaults to `vendor`; `tests/visual.spec.ts` follows the seed's theme (`VISUAL_MODE=mockup` still compares the classical theme with the mockups).

**The journey (programs stepper), as template 1 does it.** A side-by-side of every homepage section against the vendor's (`tools/out/sections.mjs`) showed the vendor theme already close; what differed was the journey section's behaviour on machines with animations switched off, and its head.
- `public/site.js` → the stepper pins and follows the scroll on every screen wider than a phone; reduced motion now stops only the animations, as the vendor's script does (before, it fell back to the tap-to-switch strip, which is what you saw).
- `app/blocks/programs-stepper.tsx` → the "Scroll to move through each stage" hint with its own fill (`vendor-only` markup, hidden by the base stylesheet and ignored by the fidelity check); the heading sits left with the optional intro on the right; the panel enters with template 1's animation.
- `public/vendor.js` + `app/themes/vendor.css` → template 1's polish layer: the 3 px gold scroll-progress bar and photographs that settle in from a slight zoom as their section reveals. Nothing under reduced motion.
- `tools/generate-schema.ts` → the stepper takes an optional `hint` text.

**The live preview.** `app/cms/preview-frame.tsx` → one frame component for two editors. The block editor (`admin.pages.$slug.blocks.$index.tsx`) shows the block alone, without the header and footer, so the editor sees only what the form changes; the page editor (`admin.pages.$slug.tsx`) shows the whole draft page. Desktop scaled to fit, or Phone. The preview page loads `app/preview.css` (the banner and the outline) instead of the CMS stylesheet, whose generic button rule had been restyling the site's own buttons in every preview. Every change in the form (350 ms after the last keystroke) posts the form to `app/routes/api.preview-block.tsx`, which renders that block with the public renderer into the draft page and returns its HTML; the frame swaps the block in. Nothing is saved until Save. The field with focus is outlined in the frame (`.live-hit`): the element is found by the field's text, image or link. The stepper block re-runs the design system's script after a swap so it keeps pinning. `app/routes/preview.$slug.tsx` carries the frame-side script (plain JavaScript; the public pages still ship no React runtime).
- `tests/admin.spec.ts` → types into a field, sees the frame follow without a save, sees the outline, switches to the phone width.

Known limits: the outline finds text by its first line, so a field whose text appears twice in a block may outline the first; settings and collection records have no live frame yet (their forms are not tied to one page).

## 7. Not done

- Template 1's hero video, scroll-progress bar and "Plan Your Visit" header link are vendor demo content, not school content, and were not carried over; say if any of them should be.
- The vendor's homepage section set differs from the school's approved page (six stages vs. five programs, a "Results" statement, an application-process band); the school's content files decide the sections, so the page keeps the school's.
