# Deploying to Azure

What the church's subscription needs, in order. The church's subscription ("Microsoft Azure Sponsorship") already holds the resource group `smcs-website-rg` with the current site; the developer has Contributor there and nothing above it, so every access grant is done once by an administrator (`infra/ADMIN-REQUEST.md`) and the deployment itself assigns no Azure roles.

## 0. The administrator's one-time setup

`infra/ADMIN-REQUEST.md` (done by the administrator, 16 Nov 2026): the `Microsoft.App` provider registered; a user-assigned identity `smcs-site-identity` with Storage Blob Data Contributor on the group (the app runs as it); an app registration `smcs-site-deploy` with federated credentials for GitHub Actions and Contributor + Storage Blob Data Contributor on the group; the CMS sign-in registration and the editors' group; the GitHub repository secrets.

## 1. Entra ID app registration (the CMS sign-in)

Item 4 of the request. If the administrator prefers the developer to do it, in the school's tenant, Entra ID → App registrations → New registration:

- Name: St. Mark CMS. Supported account types: this organisation only.
- Redirect URI (Web): `https://www.stmarkchristian.school/admin/auth/callback`, the address `ENTRA_REDIRECT_URI` holds since the site went live at `www` (add `http://localhost:3000/admin/auth/callback` for local use with Entra).
- Certificates & secrets → new client secret (note the value: `ENTRA_CLIENT_SECRET`).
- Token configuration → add the optional claims `email`, `preferred_username`; add the groups claim (security groups) if editors are chosen by group.
- Who may edit, one of: App roles `Admin` and `Editor` assigned to users under Enterprise applications; or a security group's object id in `ENTRA_EDITOR_GROUP`; or `ENTRA_ALLOW_ALL_USERS=true`. `CMS_ADMINS` (emails) are always administrators.

Record: tenant id (`ENTRA_TENANT_ID`), application (client) id (`ENTRA_CLIENT_ID`).

### Who is an administrator, who is an editor

Since 23 December 2026 both are Entra security groups in the church's directory, and nobody is added by changing the app:

- **SMCS Website Editors** (`ENTRA_EDITOR_GROUP`): edits and publishes pages and records; adds a page, moves it, archives it, and puts the page they are editing in a header menu or takes it out (the one part of the menus an editor changes).
- **SMCS Website Admins** (`ENTRA_ADMIN_GROUP`): also Site settings (the menus, the footer, the contact details, the redirects, the site's address), the content types, and publishing over open CONFIRM marks.

To add an administrator, an owner of SMCS Website Admins adds the person as a member (Entra ID → Groups → SMCS Website Admins → Members); the person then signs out of the CMS and in again, because the role is decided at sign-in. An owner of a group is not a member of it. `CMS_ADMINS` stays as a fallback list of sign-in names that are administrators whatever the groups say.

## 2. The image (first, so the app has something to run)

`.github/workflows/deploy.yml` runs in the church's repository only (`stmarkchicago/smcs-site`), on every push to `rebuild/site-and-cms` (until the cutover) and to `main` (after it). It builds the image, publishes it to GitHub Container Registry as `ghcr.io/stmarkchicago/smcs-site:main` and `:<commit>`, updates the container app, fills an empty content repository and checks that the site answers. In any other repository the job is skipped.

- Repository secrets: `AZURE_CLIENT_ID`, `AZURE_TENANT_ID`, `AZURE_SUBSCRIPTION_ID` — the `smcs-site-deploy` app registration of the request (a federated credential for each of the two branches, Contributor and Storage Blob Data Contributor on `smcs-website-rg`).
- The first run comes before the resources exist: it publishes the image and stops there with a notice. The package is private and stays private (owner decision, 21 Nov 2026), so the app pulls it with a GitHub token: `GHCR_USERNAME` and `GHCR_TOKEN` in §3, a personal access token (classic) with `read:packages` only. The token has an expiry date; past it the app cannot start a new replica (which, scaled to zero, means the site does not wake). To renew: a new token, then `az containerapp secret set -g smcs-website-rg -n stmark-site --secrets registry-password=<token>`.
- A workflow can be started by hand only once its file is on the repository's default branch, so before the cutover a run is started by pushing to `rebuild/site-and-cms` (or by re-running the last run in the Actions tab).

## 3. The resources

```
az login
export ENTRA_CLIENT_SECRET=… SESSION_SECRET=$(openssl rand -hex 32) CMS_ADMINS=head@stmarkchristian.school GHCR_USERNAME=… GHCR_TOKEN=…
az deployment group what-if -g smcs-website-rg -f infra/main.bicep -p infra/main.bicepparam   # a dry run: nothing is created
az deployment group create  -g smcs-website-rg -f infra/main.bicep -p infra/main.bicepparam
```

The identifiers the administrator created (tenant, the CMS registration, the editors' group, the deployment identity) are the defaults in `infra/main.bicepparam`; only the secrets (the CMS client secret, the session secret, the registry token with its user name) and the administrators' emails come from the environment.

Creates, beside the current site's resources (which it leaves alone): Log Analytics + Application Insights (retention 90 days, IP masking on), Cosmos DB `stmark-cosmos` (serverless, local auth disabled) with its database and six containers, a Storage account with a private `media` container, a Container Apps environment and the `stmark-site` app running as the administrator's `smcs-site-identity`. The deployment gives that identity, and the deployment identity that seeds, Cosmos DB Data Contributor (a Cosmos role, within Contributor's rights). Outputs the app's address (`siteFqdn`).

An environment that holds no app for some days is paused by Azure (`ManagedClusterSuspended`); creating the app wakes it, and that first creation then takes about fifteen minutes instead of two.

`minReplicas` is 0 (scale to zero; the first request after idle takes a few seconds) or 1 (always on). The church decides; change the parameter and redeploy.

## 4. Seeding the content (once)

The repository starts empty, and the public pages answer with an error until it is filled. The deploy workflow fills it: once the app exists, run the workflow again (§2) and its seed step stores the 25 pages (published), the collections, the settings, the object types and the 64 images. On later runs the step finds a site and does nothing.

Neither the database nor the storage account accepts keys, so seeding needs an identity with both data roles: the deployment identity has them, the developer's own account does not (the Storage role is an Azure role assignment). To reseed over an existing site, `npx tsx tools/seed-cms.ts --force` under such an identity, or `.github/workflows/seed.yml` with `force` once the workflows are on the default branch.

## 5. The custom domain

```
az containerapp hostname add -g smcs-website-rg -n stmark-site --hostname new.stmarkchristian.school
az containerapp hostname bind -g smcs-website-rg -n stmark-site --hostname new.stmarkchristian.school --environment stmark-env --validation-method CNAME
```

Done by the administrator in December 2026 for `new`, `www` and the bare domain; the three bindings and their managed certificates are listed in `infra/main.bicepparam` (`customDomains`), because a deployment of `main.bicep` replaces the app's list of domains: a domain bound later must be added there too, or the next deployment unbinds it. `siteUrl` there is the live address, `https://www.stmarkchristian.school`.

DNS (at the registrar, GoDaddy): the CNAME `new` moves from the Static Web App to the app's FQDN, plus the `asuid.new` TXT record the first command prints. The Static Web App keeps running until then. The managed certificate is issued once DNS resolves. At cutover, repeat for `www.stmarkchristian.school` and the apex, then point the Squarespace domain at the app (see `Documentation/LAUNCH-CHECKLIST.md`).

## 6. Checking it

- `curl -s https://new.stmarkchristian.school/healthz` → `ok`
- `BASE=https://new.stmarkchristian.school npm run check:crawl` → all pass
- Application Insights → Logs: `pageViews | summarize count() by name` and `customEvents | summarize count() by name` (the two events).
- Sign in at `/admin` with a school account.
