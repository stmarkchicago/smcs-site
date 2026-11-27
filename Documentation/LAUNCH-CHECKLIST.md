# Launch checklist

Everything between a working build and the new site answering at www.stmarkchristian.school. Owners as the punch list names them. Items marked **school** need the school; items marked **IT** are ours.

## A. Before the first deployment (IT)

1. Access to the church's Azure subscription: Contributor on `smcs-website-rg` only (granted 20 Oct 2026). The administrator's one-time setup, sent as `infra/ADMIN-REQUEST.md` (provider registration, the app's identity and its storage role, the deployment identity, the CMS sign-in registration and editors' group, the GitHub secrets). The deployment assigns no Azure roles itself (verified by a dry run, 25 Oct 2026).
2. Entra app registration for the CMS: item 4 of the request, or `infra/README.md` §1 if IT does it. Decide who edits: the `SMCS Website Editors` group, app roles, or every tenant user; and `CMS_ADMINS`.
3. The image: push to `rebuild/site-and-cms` in the church's repository; the first run publishes it. The package stays private: the app pulls it with a GitHub token (`read:packages`), `infra/README.md` §2. **The token in use (account KyrillosAntoon, issued 27 Nov 2026) expires on 27 November 2027. Renew it before then, or the site stops starting.**
4. Deploy the resources: `infra/README.md` §3. Decide `minReplicas` (0 scale-to-zero, 1 always on) with the church.
5. Seed the content: run the deploy workflow again, `infra/README.md` §4. Check `https://<app>/healthz`, `/`, `/admin` (sign in with a school account).
6. Custom domain `new.stmarkchristian.school`: `infra/README.md` §5. Then `BASE=https://new.stmarkchristian.school npm run check:crawl`.

## B. Before launch: the content (school, through the CMS)

7. Answer the 27 open `[[CONFIRM]]` marks (Dashboard → Open CONFIRM marks): the Gala, the parent-teacher conferences and winter break dates, the sample News and Voices entries' dates, the staff biographies, the headshots of Samantha Florey and Katharine Kotecki, the five privacy facts (item 12 below).
8. Replace the placeholder News & Stories, Voices and Events entries with real ones (two or three posts, three or four Voices entries, the year's events and feast days). Delete the records marked "sample".
9. Set the Gala block's state (hidden until the spring; the seed carries the mockup's announced state).
9a. Theme: the site ships the look of the vendor's template 1 (`vendor`), the owner's decision of 25 October 2026 over the directive's Parts 2 and 3 (fonts, palette, crimson devices). Fr. Theo should know before launch; the directive's own look is one setting away (Site settings → theme → `classical`).
9b. Tell Fr. Theo: the FACTS addresses keep their `districtCode` and `memberId` parameters (the content files carry them; without them FACTS cannot tell which school); the site counts "inquiry form opened" and "visit requested", not "form sent", because the FACTS form runs on another origin; the hero video option is off.
10. Upload the commissioned photographs as they arrive (Images → Replace keeps the address); leave the provisional captions switched off (Settings).
11. Confirm the NKJV notice wording against the publisher's permissions page; edit it in Settings if it changes.
12. The Privacy Policy: paste the five answers from `Documentation/PRIVACY-ANSWERS-draft.md` once Fr. Theo accepts them; set "Last updated" to the launch date; the school's counsel confirms the page.
13. Testimonials: written permission on file before any full name replaces initials.

## C. The donation page (school + IT, blocking for cutover)

14. `/donate` lives on Squarespace today (gifts processed by EasyTithe). When Squarespace is retired, `/donate` must still work: the school supplies the EasyTithe page address, and IT adds two redirects in Settings (`/donate` and `/donate2` → that address) and changes the footer's "Support St. Mark's" link (Settings → Families links) from `https://www.stmarkchristian.school/donate` to it. Until then the footer link keeps working because Squarespace is still up.

## D. Cutover to www.stmarkchristian.school (IT, with the school)

15. Squarespace: unpublish the unlinked draft and template pages (`/home-1`, `/home-2`, `/store`, `/portfolio-1` and its four pages) now; they are also covered by the redirect map.
16. Bind `www.stmarkchristian.school` and the apex to the container app (`infra/README.md` §5); lower the DNS TTL a day ahead.
17. Change Settings → Site address to `https://www.stmarkchristian.school` (sitemap, robots, structured data follow); set `ENTRA_REDIRECT_URI` to the new address and add it to the app registration.
18. Switch DNS. Check: `BASE=https://www.stmarkchristian.school npm run check:crawl`; every address in `tools/seed/redirects-squarespace.json` answers 301; `/donate` answers.
19. Redirect `new.stmarkchristian.school` to `www` (or keep both bound; the sitemap names `www`).
20. Retire Squarespace after a week of checking the logs for 404s (Application Insights → `requests | where resultCode == 404`).

## E. After launch

21. Google Business Profile: find its owner with the school; align name, address, telephone, hours and grades with the site (punch list §6).
22. Submit the sitemap in Google Search Console; confirm the pages are indexed and the old addresses redirect.
23. The landing-page template (directive §13.9) is built only when paid advertising is planned.
24. A booking tool behind Inquire comes later, when the school is ready.
