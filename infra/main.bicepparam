using './main.bicep'

// Secrets come from the environment, never from this file: ENTRA_CLIENT_SECRET, SESSION_SECRET and GHCR_TOKEN.
// The identifiers below are the ones the administrator created (16 Nov 2026); they are not secrets.
param prefix = 'stmark'
param identityName = 'smcs-site-identity'
param deployPrincipalId = 'd731e050-3d34-4181-a771-623bf54363a8' // service principal of smcs-site-deploy
param deployApp = bool(readEnvironmentVariable('DEPLOY_APP', 'true'))
param image = 'ghcr.io/stmarkchicago/smcs-site:main'
param registryUsername = readEnvironmentVariable('GHCR_USERNAME', '') // the GitHub account whose token pulls the private image
param registryPassword = readEnvironmentVariable('GHCR_TOKEN', '') // its classic token, read:packages only
param minReplicas = 0
param siteUrl = 'https://www.stmarkchristian.school' // the live address since the cutover (December 2026)
// The three domains the administrator bound to the app, with the managed certificates Azure issued for them
// (az containerapp show -g smcs-website-rg -n stmark-site --query properties.configuration.ingress.customDomains).
param customDomains = [
  { name: 'new.stmarkchristian.school', bindingType: 'SniEnabled', certificateId: '/subscriptions/5193a804-a5d8-4f49-9539-1ced2353a79f/resourceGroups/smcs-website-rg/providers/Microsoft.App/managedEnvironments/stmark-env/managedCertificates/mc-stmark-env-new-stmarkchrist-1771' }
  { name: 'stmarkchristian.school', bindingType: 'SniEnabled', certificateId: '/subscriptions/5193a804-a5d8-4f49-9539-1ced2353a79f/resourceGroups/smcs-website-rg/providers/Microsoft.App/managedEnvironments/stmark-env/managedCertificates/mc-stmark-env-stmarkchristian--7058' }
  { name: 'www.stmarkchristian.school', bindingType: 'SniEnabled', certificateId: '/subscriptions/5193a804-a5d8-4f49-9539-1ced2353a79f/resourceGroups/smcs-website-rg/providers/Microsoft.App/managedEnvironments/stmark-env/managedCertificates/mc-stmark-env-www-stmarkchrist-5313' }
]
param entraTenantId = readEnvironmentVariable('ENTRA_TENANT_ID', '36db2b04-cb18-4456-8596-7a0396ebdbec')
param entraClientId = readEnvironmentVariable('ENTRA_CLIENT_ID', 'dcd63817-e2e2-4ca8-b433-0bf63a043961') // St. Mark CMS
param entraClientSecret = readEnvironmentVariable('ENTRA_CLIENT_SECRET', '') // required when the app is deployed
param sessionSecret = readEnvironmentVariable('SESSION_SECRET', '') // required when the app is deployed
param cmsAdmins = readEnvironmentVariable('CMS_ADMINS', '')
param entraEditorGroup = readEnvironmentVariable('ENTRA_EDITOR_GROUP', '538c0fb4-ab00-467f-b18e-19650488c0f4') // SMCS Website Editors
param entraAdminGroup = readEnvironmentVariable('ENTRA_ADMIN_GROUP', 'dc0f0c0a-c251-4d1c-9692-df779de5f281') // SMCS Website Admins (created 23 Dec 2026)
param retentionInDays = 90
