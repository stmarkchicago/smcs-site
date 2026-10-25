using './main.bicep'

// Fill in before deploying; secrets come from the environment, never from this file.
param prefix = 'stmark'
param identityName = 'smcs-site-identity'
param image = 'ghcr.io/stmarkchicago/smcs-site:main'
param minReplicas = 0
param siteUrl = 'https://new.stmarkchristian.school'
param entraTenantId = readEnvironmentVariable('ENTRA_TENANT_ID')
param entraClientId = readEnvironmentVariable('ENTRA_CLIENT_ID')
param entraClientSecret = readEnvironmentVariable('ENTRA_CLIENT_SECRET')
param sessionSecret = readEnvironmentVariable('SESSION_SECRET')
param cmsAdmins = readEnvironmentVariable('CMS_ADMINS', '')
param entraEditorGroup = readEnvironmentVariable('ENTRA_EDITOR_GROUP', '')
param retentionInDays = 90
