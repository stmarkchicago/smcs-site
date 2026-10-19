# Phase 3 review guide: hosting, measurement and the cutover

How to read the `phase-3/launch` branch (stacked on `phase-2/cms`) in order. Nothing in this phase has been deployed: the session had no Azure access, so the infrastructure is written and the server is proven locally.

The branch also carries the three later revisions, folded in on 19 October 2026 so that the stack stays one PR per phase: the vendor look as an optional theme and the object-driven CMS (revision 1), the hero video (revision 2), and the directive's palette and type restored as the default with its contrast checker (revision 3). They are read after section 6, in `REVIEW-GUIDE-revision-1.md` (sections 1 to 5).

## 0. Run it first (10 minutes)

```
npm install
npm run content:import && npm run cms:seed
npm run build && bash tools/serve.sh      # now the Express server (server.js)
npm run check:crawl && npm run check:fidelity
npm test                                    # expect: 25 passed
npx playwright test tests/launch.spec.ts tests/admin.spec.ts tests/pages.spec.ts tests/behaviour.spec.ts   # expect: 53 passed
curl -i http://localhost:3000/healthz
curl -I http://localhost:3000/why-montessori            # 301 → /programs/the-montessori-environment
```

## 1. The production server

- `server.js` → Express in front of the React Router app: compression, immutable caching of the hashed assets, `/healthz`, trust of the platform's proxy, and the page-view count on every public HTML page served. In development it runs Vite in middleware mode (`npm run dev`).
- `Dockerfile` → runs `server.js`; a health check for the platform.

## 2. Measurement (punch list §3, directive §13.6)

- `app/analytics.server.ts` → Application Insights, server-side, only when `APPLICATIONINSIGHTS_CONNECTION_STRING` is set; the two allowed events; the shared client.
- `public/track.js` → 1 KB, no cookie: a click on the FACTS inquiry form or on Request a Visit sends the event name and the page.
- `app/routes/api.event.ts` → accepts only the two events.
- `tests/launch.spec.ts` → no cookie on public pages; the beacon fires on the two clicks and nothing else; the endpoint rejects anything else.
- `Documentation/PRIVACY-ANSWERS-draft.md` → the five answers punch list §7 asks of IT, each with the passage it completes. For Fr. Theo once accepted.

## 3. The cutover

- `tools/seed/redirects-squarespace.json` → every address in the Squarespace sitemap (read 17 Oct 2026) mapped to its new page; `/monthly-highlights/*` as a prefix. The importer joins it to the settings; `app/lib/site.server.ts` `matchRedirect` handles prefixes. Editable afterwards in Settings → Permanent redirects.
- `/donate` is deliberately not in the map: the donation page's new address is the school's to supply (`LAUNCH-CHECKLIST.md` §C).
- `Documentation/LAUNCH-CHECKLIST.md` → the ordered list from first deployment to Squarespace's retirement, with owners.

## 4. The infrastructure

- `infra/main.bicep` → Log Analytics + Application Insights (90-day retention, IP masking), Cosmos DB serverless with local auth disabled, a private Storage container, the Container Apps environment and app with a system-assigned identity holding the two data roles, liveness and readiness probes, `minReplicas` 0 or 1.
- `infra/main.bicepparam` → parameters; secrets from the environment.
- `infra/README.md` → the Entra app registration, the deployment, the image, the seed job, the custom domain, the checks.
- `.github/workflows/ci.yml` → typecheck, generated files up to date, unit tests, build, seed, crawl, fidelity, Playwright on every push.
- `.github/workflows/deploy.yml` → image to GHCR and `az containerapp update` on `main` (needs the three Azure secrets).
- `.github/workflows/seed.yml` → the one-time content seed against Azure.

## 5. Decisions to confirm or overturn

1. Measurement is server-side Application Insights with no cookie; the "inquiry form sent" figure comes from FACTS, not the site.
2. The app authenticates to Cosmos DB and Storage with its managed identity; no keys anywhere (`disableLocalAuth`, `allowSharedKeyAccess: false`).
3. Images are served through the site (`/images/*`), not straight from a public Storage container, so the container stays private and a replaced image changes everywhere.
4. Retention is 90 days; the church may choose 30 to 730.
5. `minReplicas` defaults to 0 (scale to zero). The church decides.
6. The image lives in GitHub Container Registry rather than an Azure Container Registry (one fewer resource; make the package public or add a registry secret).

## 6. What remains for someone with Azure access

The steps of `infra/README.md` in order, then `LAUNCH-CHECKLIST.md`. The Cosmos DB and Blob paths of the CMS run for the first time at the seed step; `tests/unit/cms.test.ts` covers the interface through the file implementation, and `infra/README.md` §6 lists the checks to run against the deployed site.
