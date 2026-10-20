# Deploying to Azure

What the church's subscription needs, in order. Nothing here has been run yet: this session had no Azure access. Each step says what it creates and how to check it.

## 1. Entra ID app registration (the CMS sign-in)

In the school's tenant, Entra ID → App registrations → New registration:

- Name: St. Mark CMS. Supported account types: this organisation only.
- Redirect URI (Web): `https://new.stmarkchristian.school/admin/auth/callback` (add `http://localhost:3000/admin/auth/callback` for local use with Entra).
- Certificates & secrets → new client secret (note the value: `ENTRA_CLIENT_SECRET`).
- Token configuration → add the optional claims `email`, `preferred_username`; add the groups claim (security groups) if editors are chosen by group.
- Who may edit, one of: App roles `Admin` and `Editor` assigned to users under Enterprise applications; or a security group's object id in `ENTRA_EDITOR_GROUP`; or `ENTRA_ALLOW_ALL_USERS=true`. `CMS_ADMINS` (emails) are always administrators.

Record: tenant id (`ENTRA_TENANT_ID`), application (client) id (`ENTRA_CLIENT_ID`).

## 2. The resources

```
az login
az group create -n stmark-rg -l eastus2
export ENTRA_TENANT_ID=… ENTRA_CLIENT_ID=… ENTRA_CLIENT_SECRET=… SESSION_SECRET=$(openssl rand -hex 32) CMS_ADMINS=head@stmarkchristian.school
az deployment group create -g stmark-rg -f infra/main.bicep -p infra/main.bicepparam
```

Creates: Log Analytics + Application Insights (retention 90 days, IP masking on), Cosmos DB (serverless, local auth disabled), a Storage account with a private `media` container, a Container Apps environment and the `stmark-site` app with a system-assigned identity holding Cosmos DB Data Contributor and Storage Blob Data Contributor. Outputs the app's address (`siteFqdn`).

`minReplicas` is 0 (scale to zero; the first request after idle takes a few seconds) or 1 (always on). The church decides; change the parameter and redeploy.

## 3. The image

`.github/workflows/deploy.yml` builds the image on every push to `main` and publishes it to GitHub Container Registry as `ghcr.io/kyrillosantoon/stmark-school-website:main`, then updates the container app. It needs these repository secrets:

- `AZURE_CLIENT_ID`, `AZURE_TENANT_ID`, `AZURE_SUBSCRIPTION_ID` — a federated credential (OpenID Connect) for GitHub Actions on an app registration with Contributor on `stmark-rg`.
- The package must be readable by the container app: make the GHCR package public, or give the app a registry secret (`az containerapp registry set`).

## 4. Seeding the content (once)

The repository starts empty. From a checkout with the Azure identity signed in (`az login` as a user with the same two data roles, or the CI job in `.github/workflows/seed.yml`):

```
export COSMOS_ENDPOINT=https://stmark-cosmos.documents.azure.com:443/ COSMOS_DATABASE=stmark AZURE_STORAGE_ACCOUNT=<storageAccount output>
npm run content:import && npm run cms:seed
```

Seeds the 25 pages (published), the collections, the settings and the 64 images. Running it again does nothing unless `--force`.

## 5. The custom domain

```
az containerapp hostname add -g stmark-rg -n stmark-site --hostname new.stmarkchristian.school
az containerapp hostname bind -g stmark-rg -n stmark-site --hostname new.stmarkchristian.school --environment stmark-env --validation-method CNAME
```

DNS: a CNAME `new` → the app's FQDN, plus the `asuid` TXT record the first command prints. The managed certificate is issued once DNS resolves. At cutover, repeat for `www.stmarkchristian.school` and the apex, then point the Squarespace domain at the app (see `Documentation/LAUNCH-CHECKLIST.md`).

## 6. Checking it

- `curl -s https://new.stmarkchristian.school/healthz` → `ok`
- `BASE=https://new.stmarkchristian.school npm run check:crawl` → all pass
- Application Insights → Logs: `pageViews | summarize count() by name` and `customEvents | summarize count() by name` (the two events).
- Sign in at `/admin` with a school account.
