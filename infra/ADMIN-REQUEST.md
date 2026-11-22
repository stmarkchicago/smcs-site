# One-time setup to request from the subscription administrator

Everything below is done once, by an Owner of the `smcs-website-rg` resource group (or a subscription
administrator) and by an administrator of the GitHub repository. After it, the website's own deployment
runs with the Contributor role already granted and needs no further access from anyone. Nothing here
touches the current site at new.stmarkchristian.school or the Squarespace site.

Subscription: Microsoft Azure Sponsorship, `5193a804-a5d8-4f49-9539-1ced2353a79f`.
Tenant: stmarkchicago.org, `36db2b04-cb18-4456-8596-7a0396ebdbec`.
Resource group: `smcs-website-rg` (East US 2).

## A. Azure

1. **Register the `Microsoft.App` resource provider on the subscription.**
   Portal: Subscriptions → Microsoft Azure Sponsorship → Resource providers → search `Microsoft.App` → Register.
   CLI: `az provider register --namespace Microsoft.App`

2. **Create a user-assigned managed identity named `smcs-site-identity`** in `smcs-website-rg` (East US 2), and
   assign it the role **Storage Blob Data Contributor** on the resource group `smcs-website-rg`.
   Portal: Managed Identities → Create; then Resource groups → smcs-website-rg → Access control (IAM) → Add role assignment.
   CLI:
   ```
   az identity create -g smcs-website-rg -n smcs-site-identity -l eastus2
   az role assignment create --assignee-object-id $(az identity show -g smcs-website-rg -n smcs-site-identity --query principalId -o tsv) \
     --assignee-principal-type ServicePrincipal --role "Storage Blob Data Contributor" \
     --scope /subscriptions/5193a804-a5d8-4f49-9539-1ced2353a79f/resourceGroups/smcs-website-rg
   ```

3. **Create an app registration named `smcs-site-deploy`** for GitHub Actions (no redirect URI, no secret), with
   two federated credentials (Certificates & secrets → Federated credentials → Add → "GitHub Actions deploying Azure resources"):
   - Organization `stmarkchicago`, repository `smcs-site`, entity **Branch**, branch `main`
   - Organization `stmarkchicago`, repository `smcs-site`, entity **Branch**, branch `rebuild/site-and-cms`

   Then assign its service principal two roles on the resource group `smcs-website-rg`: **Contributor** and
   **Storage Blob Data Contributor**.
   Send back its **Application (client) ID**.

4. **Create an app registration named `St. Mark CMS`** for the editors' sign-in:
   - Supported account types: this organization only.
   - Redirect URIs (Web): `https://new.stmarkchristian.school/admin/auth/callback` and `http://localhost:3000/admin/auth/callback`.
   - Certificates & secrets → New client secret (24 months). Send the value back securely (not by email).
   - Token configuration → Add optional claim (ID): `email`, `preferred_username`; Add groups claim: Security groups.
   - Create a security group named **SMCS Website Editors** and add the staff who will edit the site. Send back the group's **Object ID**.
   Send back the registration's **Application (client) ID**.

## B. GitHub (an administrator of github.com/stmarkchicago/smcs-site)

5. Add three **repository secrets** (Settings → Secrets and variables → Actions):
   `AZURE_CLIENT_ID` = the ID from item 3 · `AZURE_TENANT_ID` = `36db2b04-cb18-4456-8596-7a0396ebdbec` ·
   `AZURE_SUBSCRIPTION_ID` = `5193a804-a5d8-4f49-9539-1ced2353a79f`.
   (Or make the developer an administrator of the repository, and they will add them.)

6. The deployment publishes the site's container image to `ghcr.io/stmarkchicago/smcs-site`. The package stays
   **private** (decided 21 Nov 2026; a public package cannot be made private again), so the app needs a token to
   pull it: a personal access token (classic) with the `read:packages` scope only, from an account that can read
   the package, and that account's user name. GitHub → Settings → Developer settings → Personal access tokens →
   Tokens (classic) → Generate new token (classic). When the token expires the app can no longer start a new
   replica, so its renewal date goes in the launch checklist.

## C. Later, at the first deployment (not now)

7. A DNS change for `new.stmarkchristian.school` at the registrar (GoDaddy): the CNAME moves from the Static
   Web App to the new app's address, and one TXT record (`asuid.new`) is added for verification. The exact values
   come out of the deployment; the Static Web App stays as it is until this is done.
