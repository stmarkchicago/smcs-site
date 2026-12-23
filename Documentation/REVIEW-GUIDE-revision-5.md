# Revision 5 review guide: the school's list of December 2026

Branch `revision-5/fathers-list`, from the deployed branch `rebuild/site-and-cms` (commit 2b268b5: `main` with pull requests #8, #9 and #10). It answers the two requests and the nine-item list the administrator sent after the site went live at www.stmarkchristian.school. Read §8 first if you only have a minute: three of the nine items are settings an administrator of the CMS changes, not code.

## 0. Run it first

```
npm ci
npm run cms:seed -- --force
npm run build && CMS_DATA_DIR=data/cms CMS_MEDIA_DIR=data/cms/media bash tools/serve.sh
```

Open http://localhost:3000 and http://localhost:3000/admin (sign in as `admin`). The proofs, one at a time: `npm run typecheck`, `npm test`, `npm run check:crawl`, `npm run check:fidelity`, `npm run check:contrast`, then `npx playwright test tests/admin.spec.ts tests/launch.spec.ts tests/pages.spec.ts tests/behaviour.spec.ts`, then `npx playwright test tests/visual.spec.ts` and `VISUAL_MODE=mockup npx playwright test tests/visual.spec.ts`.

## 1. The fonts (request 1)

The live theme (`vendor`) keeps template 1's layout and navy-and-gold palette and takes the directive's type: EB Garamond at 19px with 1.8 line spacing for body text, Cormorant Garamond for headings at 22px and above, Source Sans 3 for buttons and labels.

- `app/themes/vendor.css`: the theme no longer sets its own typefaces or body size, so it inherits the base stylesheet's tokens (`app/site.css`, the approved design's stylesheet). Twenty-one rules that set a heading below 22px in the display face now use EB Garamond, which is what the base stylesheet does at those sizes. Four rules that shrank body text below 19px are gone.
- `app/root.tsx`: both themes load `/fonts/fonts.css`. The Spectral and Hanken Grotesk files are removed from `public/fonts`.
- To see it: any page. To check it: the audit in the pull request (every text element on the 25 pages, at two widths) finds the three faces only, no Cormorant Garamond below 22px, and body paragraphs at 19px / 34.2px.

## 2. Biographies (request 2)

A person with a biography now gets "View Biography ›" as a disclosure that opens in place, as the block inventory describes; the open card takes the whole row, with the photograph beside the text. It works without scripts.

- `app/blocks/staff-grid.tsx`: renders `<details class="staff-bio">` when the person has a `bio`; a person without one keeps the link to the block's `bio_placeholder_url`.
- `app/cms/resolve.ts`: the `bio` field was being stripped from staff records on their way to the page; that is why the biographies the school entered never showed.
- To try it: Faculty & Staff → a person → Biography → Save, then the public page.
- For the school: on the live page the block's `bio_placeholder_url` is `#staff`, so a person without a biography still shows a link that goes nowhere. Empty that field (Pages → Faculty & Staff → the staff-grid block) and the link disappears for them.

## 3. Adding a page (item 6)

The Dashboard has an "Add a page" form: title, address, section, description. The page is created as a draft that opens with the title band, and is on the site only after Publish; the sitemap lists it from then on.

- `app/cms/service.ts` `createPage`: checks the address (lower-case words and hyphens, not one of the site's own addresses, not taken, not the source of a redirect) and records `page.create` in the audit log.
- `app/routes/admin._index.tsx`: the form and its action, and the list of archived pages with Restore.

On a page's own screen (`app/routes/admin.pages.$slug.tsx`), added on 23 December 2026:

- **In the menus**: add the page to one of the header menus with its link text, or remove it. This is the one part of Site settings an editor can change, and only for the page they are on (`addPageToMenu`, `removePageFromMenu`). A menu or footer link to a page that is not published is left out of the public site and returns, in its place, when the page is published (`readPublishedSite` in `app/cms/repository.ts`), so unpublishing a page never leaves a dead link.
- **Address** and **Section** under Page details. A new address is checked like a new page's. For a published page it takes effect at the next Publish: the old address then redirects to the new one, and every menu and footer link follows (`savePageDetails`, `publishPage`). The homepage's address cannot change.
- **Archive**: takes the page off the site and out of the Dashboard's list. Nothing is deleted; Restore brings it back as a draft, and publishing puts it back in its menus. There is still no permanent delete.

## 4. Photographs (item 9 and the optional item)

- An entry's photograph (news, voices, and any card-list item) fills a 3:2 frame, cropped. The new "Show the whole photograph" switch on the record, or on the item in the block editor, shows the whole image instead. `tools/generate-schema.ts` adds the `photo_whole` item field, `app/blocks/card-list.tsx` and `app/site.css` apply it.
- An image can be written into any text field: `![what the picture shows](images/name.jpg)`, using the path from the Images library. `app/lib/render.tsx` renders it; before, it showed "!" and a link. The Images library now also refuses to delete an image that a text shows.
- `app/cms/objects.ts` `withBuiltInFields`: the content types are stored in the database once seeded, so a field added in code would never reach the live site. This gives a stored built-in type the fields a newer build defines, without changing anything stored.

## 5. The inquiry form (item 7)

FACTS sends `X-Frame-Options: SAMEORIGIN` with its inquiry form, which tells every browser to refuse to show it inside another site's page. No change on our side can embed it. The frame on the Inquire page is now a panel with a proper "Open the form" button (`app/themes/vendor.css`). If the school wants the form inside the page, FACTS would have to offer an embeddable version for its account.

## 6. A fix found on the way

Emptying a field on a record (a biography, a photograph) and saving left the old value in place: `saveRecord` kept every field the form no longer sent. It now replaces the type's fields with what the form holds.

## 6a. CONFIRM marks never show on the deployed site

A `[[CONFIRM: …]]` mark reads as an error to a parent. The public pages now leave the marks out: a mark inside a line is dropped, a paragraph, heading or list item that is only a mark is dropped whole, and a link or button whose address is still a mark is not drawn. The marks stay in the content, on the CMS's CONFIRM list and in the draft preview, where editors need them. The build's own checks compare the pages with the mockups, which show the marks, so the test server sets `SHOW_CONFIRM_MARKS=true` (`tools/serve.sh`, `playwright.config.ts`); the deployed app does not set it. `app/lib/render.tsx` (`showConfirms`, `linkHref`).

## 7. The deployment configuration

`infra/main.bicepparam` and `infra/main.bicep`: `siteUrl` is `https://www.stmarkchristian.school`, and the three bound domains with their managed certificates are listed in `customDomains`. Without the second part, the next run of the Bicep template would have unbound the domains. A dry run on 22 December 2026 (`az deployment group what-if`) shows no change to the app's domains, `SITE_URL` or `ENTRA_REDIRECT_URI`. The routine deployment (the workflow on a push) only replaces the image and never touched these.

## 8. What is a setting, not code (items 3, 4 and 5)

The Site settings page holds the menus, the footer, the contact details, the redirects and the site's address. It is open to CMS administrators only (`CMS_ADMINS` on the app, one account today); an editor who opens it is told "Administrators only", which is the error the school reported. Nothing is broken: the form saves for an administrator. So either the project lead makes these changes, or an account is added to `CMS_ADMINS`:

- Item 3: Menus → the fifth menu → label "Community" → "Families".
- Item 4: `/donate`. With the school's EasyTithe address: Permanent redirects → add `/donate` and `/donate2` → that address; Footer → Families → "Support St. Mark's" → that address; Donation page → that address.
- Item 5: the footer's links, the contact details and the quotation are on the same page.
- Also due: Site address → `https://www.stmarkchristian.school` (the sitemap and `robots.txt` still name `new.`).

Item 8 (the privacy facts) is `Documentation/PRIVACY-ANSWERS-draft.md`, checked against the deployed site on 22 December 2026.

## 9. Deploying

Pushing this branch's commits to `rebuild/site-and-cms` in the church's repository deploys to the live site. The first request after the deployment starts a new replica (about a minute at `minReplicas` 0).
