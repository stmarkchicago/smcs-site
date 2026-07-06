# Deploying SMCS Site to Azure

This build follows the locked design directive (StMarkChristian.docx):
Alexandrian Classical palette, Cormorant Garamond / EB Garamond / Source
Sans 3 typography, the 5-section/23-page navigation, and the required
design system signatures (crimson rules, hero overlays, Identity Bar,
breadcrumbs, cross-divider bands).

## 0. Prerequisites
- Azure CLI installed and logged in: `az login`
- A GitHub account (Static Web Apps deploys via GitHub Actions)
- Node.js 20+ installed locally
- A Calendly account (or equivalent) with a booking link for tours/inquiries

## 1. Push this code to a GitHub repo
```bash
cd smcs-site
git init
git add .
git commit -m "Initial SMCS site — Alexandrian Classical rebuild"
gh repo create smcs-site --private --source=. --push
```

## 2. Create the Azure resources

```bash
RESOURCE_GROUP="smcs-website-rg"
LOCATION="eastus2"
SWA_NAME="smcs-website"
COSMOS_NAME="smcs-cosmos"

az group create --name $RESOURCE_GROUP --location $LOCATION

az cosmosdb create \
  --name $COSMOS_NAME \
  --resource-group $RESOURCE_GROUP \
  --capabilities EnableServerless \
  --locations regionName=$LOCATION

az cosmosdb keys list \
  --name $COSMOS_NAME \
  --resource-group $RESOURCE_GROUP \
  --type connection-strings

az staticwebapp create \
  --name $SWA_NAME \
  --resource-group $RESOURCE_GROUP \
  --source https://github.com/YOUR_GITHUB_USERNAME/smcs-site \
  --location $LOCATION \
  --branch main \
  --app-location "/" \
  --api-location "api" \
  --output-location "dist" \
  --login-with-github
```

## 3. Register an app in Azure AD (staff login)

```bash
az ad app create \
  --display-name "SMCS Website Admin Login" \
  --sign-in-audience AzureADMyOrg \
  --web-redirect-uris "https://<your-swa-default-hostname>/.auth/login/aad/callback"

az ad app credential reset --id <appId> --append
az account show --query tenantId -o tsv
```

Update `staticwebapp.config.json`'s `openIdIssuer` with your real tenant ID, commit, push.

## 4. Set application settings (secrets)

```bash
az staticwebapp appsettings set \
  --name $SWA_NAME \
  --setting-names \
    AAD_CLIENT_ID="<appId from step 3>" \
    AAD_CLIENT_SECRET="<password from step 3>" \
    COSMOS_CONNECTION_STRING="<connection string from step 2>" \
    ANTHROPIC_API_KEY="<your Claude API key from console.anthropic.com>" \
    STAFF_EMAIL_ALLOWLIST="abouna@stmarkchicago.org,otherstaff@stmarkchristian.school"
```

## 5. Point your domain at it

```bash
az staticwebapp hostname set \
  --name $SWA_NAME \
  --resource-group $RESOURCE_GROUP \
  --hostname new.stmarkchristians.school
```

Static Web Apps issues and auto-renews a free TLS certificate once your
domain's DNS is verified — no manual certificate work needed.

## 6. Seed the CMS with starter content

```bash
cd api
npm install
COSMOS_CONNECTION_STRING="<your connection string>" npx ts-node seed/seed.ts
```

This loads all 18 written pages, your real 17-person staff roster with
photos, a starter News post, two sample events, one Voices entry
placeholder, one testimonial placeholder, one hero slide, and default
site settings. Safe to re-run any time.

## 7. Set your real Calendly link

The Inquire button site-wide points to a placeholder Calendly URL. Before
launch:
1. Create your Calendly event type (e.g. "Schedule a Tour")
2. Log in to `/admin/settings` on the deployed site and paste the real
   Calendly URL into the "Calendly URL" field, or edit it directly via
   the seed script before running it.

## 8. Local development

```bash
# Terminal 1 — frontend
npm install
npm run dev

# Terminal 2 — API (requires Azure Functions Core Tools: npm i -g azure-functions-core-tools@4)
cd api
npm install
npm run build
func start
```

Set the same env vars from step 4 in `api/local.settings.json` (gitignored).

---

## What's fully built

**Design system:** the locked 8-color Alexandrian Classical palette, the
three-font type system (Cormorant Garamond / EB Garamond / Source Sans 3),
55% Deep Heritage Blue hero overlays, Coptic Crimson section rules (2px
standard, 4px page-edge, 5px Faith & Formation band), the Identity Bar,
breadcrumbs, cross-divider bands with the Golden Coptic Cross, and the
crimson cross watermark on all three Formation pages.

**Navigation:** the full locked 5-section, 23-page structure (About,
Programs, Admissions, Formation, Community), sticky desktop header
collapsing to crest + Inquire on mobile.

**CMS admin (`/admin`, AAD-gated):** Pages, News & Stories, Voices of St.
Mark's, Faculty & Staff, Events & Calendar, Homepage Testimonials, Hero
Slideshow, and global Site Settings (contact info, social links, Calendly
URL, CTA destinations) — all globally editable per the spec.

**Admissions:** Inquire embeds a live Calendly widget; Visit has a direct
request form; Apply and Tuition & Scholarships are CMS pages with the
real application steps and scholarship policy from your current site.

**Two AI bots:** visitor-facing FAQ chatbot and a staff content assistant,
both calling the Claude API server-side.

## Before you consider this "done"

1. **Real Calendly URL** — see step 7 above. Site-wide Inquire CTAs are
   non-functional until this is set.
2. **Placeholder content still marked `[bracketed]`** — a handful of pages
   (Foundations, Lower/Upper Elementary, Middle School, FAQs, Tuition)
   have placeholders where the current live site doesn't publish specifics
   (exact grade ranges, tuition figures, daily schedules). Fill these in
   via `/admin/pages`.
3. **Real testimonial and Voices entry** — both collections seed with one
   placeholder each since I don't have real quotes to use; add real ones
   via `/admin/testimonials` and `/admin/voices` before launch, since
   Testimonials is a locked homepage design element.
4. **Re-host hotlinked photos** — staff and page photos are currently
   pulled live from Squarespace's CDN so the site launches with real
   images. Once you're off Squarespace, download and re-host these
   (Azure Blob Storage is a natural fit) and update the URLs.
5. **Hero slideshow** currently has one slide — add more via
   `/admin/hero-slides` for a true rotating slideshow.

## Security note on the CMS content-assistant bot

The staff AI assistant only *drafts* text for a human to paste into the
editor — it doesn't have write access to Cosmos itself, so a bad or
hallucinated draft can never go live without review. Ask if you'd like it
upgraded to publish directly via tool-use once you're comfortable with the
review-first version.
