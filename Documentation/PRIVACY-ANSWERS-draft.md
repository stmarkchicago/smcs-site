# The five privacy facts: IT's answers for Fr. Theo (draft)

Punch list §7 asks IT for five facts; each completes a passage of the Privacy Policy. The answers below follow from how the production site is built (`server.js`, `app/analytics.server.ts`, `infra/main.bicep`).

Checked against the deployed site on 22 December 2026: Application Insights `stmark-insights` holds its records for 90 days with the device address masked, the Log Analytics workspace `stmark-logs` for 90 days; the 2,492 page views stored in the previous three weeks all carry the device address 0.0.0.0 and no visitor or session identifier; a public page sets no cookie. Answer 4 was rewritten that day to say what is in fact recorded, which is less than the first draft said.

## 1. The analytics tool (Ref. 60)

**Azure Application Insights**, counting on the server. The site records a page view when it serves a page, and two events when a visitor clicks the FACTS inquiry form or "Request a Visit". No analytics script from Google or anyone else runs in the browser; the site's own 1 KB script sends only those two events, with the page they came from.

Passage: "The counting is done by **Microsoft Azure Application Insights**, on the school's own servers."

A note for the school: the inquiry form itself belongs to FACTS and is shown on FACTS's site. The site counts a visitor opening it; whether the form was sent, and the visit choice on it, are counted by FACTS, not by the site.

## 2. Full IP addresses (Ref. 64)

**No.** Application Insights masks the address of the device to 0.0.0.0 before storing a record (the `DisableIpMasking: false` setting in `infra/main.bicep`); the site's own counting sends no address at all.

Passage: "These counts tell us how the site is used as a whole; we do not use them to identify you, and the address of your device is not kept with them."

## 3. Cookies (Ref. 61)

**The public site sets no cookies.** Nothing in the pages, the fonts, the images or the counting sets one (`tests/launch.spec.ts` checks it on every build). The one cookie the site uses is the sign-in session for school staff who edit the site at `/admin`; it is set only when a staff member signs in.

Passage: "This site does not set cookies."

## 4. What the host records (Ref. 63)

For each page it serves, the site records the address of the page and the time (the page view of answer 1), and nothing about who asked for it: no device address, no browser name, no identifier. The two click events are recorded the same way, with the page they came from. An error in the site's own code is recorded with its message and the address that was asked for. The server's own health figures (memory, processor) are recorded. No form contents pass through the site (the forms are on FACTS). Microsoft, as the operator of the platform, keeps its own infrastructure records under its own terms; the school does not hold them.

Passage: "Like most websites, the site's host keeps brief technical records, such as the address of the page asked for and the time, to keep the site working and secure. The address of your device is not kept with them."

## 5. Retention (Ref. 62)

**90 days**, then deleted: both the page counts and the host's technical records (`retentionInDays: 90` in `infra/main.bicep`, applied to Log Analytics and Application Insights). The school may choose any period from 30 to 730 days; the policy states whichever is deployed.

Passage: "These records and the page counts are kept for ninety days and then deleted."

## Two more things the school asked (punch list §6)

- **Whether the FACTS frames can take the site's background colour (item 6):** the FACTS inquiry form is shown on FACTS's own page rather than framed inside the site, so there is no frame to colour. If the school prefers it framed, the frame's background is the site's, and the form's own colours are FACTS's to set.
- **Session-recording or heatmap tools:** none. **Google signals or advertising features:** none, since Google Analytics is not used.
