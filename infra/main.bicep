// St. Mark Christian School website: the production stack on Azure (hosting decision of 16 Oct 2026).
//
//   Container Apps (the site, the CMS and the API in one container) · Cosmos DB (NoSQL, serverless) ·
//   Storage account (the images) · Log Analytics + Application Insights (the measurement and the host's logs)
//
// The container app signs in to Cosmos DB and Storage with a user-assigned managed identity that the
// subscription's administrator creates beforehand (with Storage Blob Data Contributor on the resource
// group); no key is stored, and this deployment assigns no Azure roles, so Contributor on the group is enough.
//
//   az deployment group create -g <resource-group> -f infra/main.bicep -p infra/main.bicepparam
//
// Replica and cost settings (minReplicas 0 = scale to zero, 1 = always on) are the church's call.

targetScope = 'resourceGroup'

@description('Prefix for every resource name (lower-case letters and digits).')
@minLength(3)
@maxLength(12)
param prefix string = 'stmark'

@description('Azure region.')
param location string = resourceGroup().location

@description('Name of the user-assigned managed identity in this resource group that the app runs as (created by the administrator).')
param identityName string = 'smcs-site-identity'

@description('Object id of the deployment identity\'s service principal (smcs-site-deploy). It seeds the content from GitHub Actions, so it is given the Cosmos DB data role too. Empty to skip.')
param deployPrincipalId string = ''

@description('False creates everything except the container app: the database, the storage, the logs and the app environment. Used before the image can be pulled (the package is private until an administrator makes it public); the content can be seeded meanwhile.')
param deployApp bool = true

@description('Container image to run, e.g. ghcr.io/stmarkchicago/smcs-site:main')
param image string

@description('GitHub account whose token pulls the image. The package stays private (owner decision, 21 Nov 2026), so the app signs in to ghcr.io. Empty for a public package.')
param registryUsername string = ''

@secure()
@description('That account\'s personal access token (classic) with the read:packages scope only. When it expires the app can no longer start a new replica: renew it before then (Documentation/LAUNCH-CHECKLIST.md).')
param registryPassword string = ''

@description('0 scales to zero when idle (a few seconds to wake); 1 keeps one replica always on.')
@allowed([0, 1])
param minReplicas int = 0

@description('Public address of the site: the app\'s SITE_URL and the address editors return to after signing in (ENTRA_REDIRECT_URI).')
param siteUrl string = 'https://www.stmarkchristian.school'

@description('The custom domains bound to the app, each with its managed certificate: { name, bindingType, certificateId }. A deployment replaces the list, so a domain left out here is unbound.')
param customDomains array = []

@description('Entra ID tenant of the school (editors sign in here).')
param entraTenantId string

@description('Entra ID app registration (client) id for the CMS sign-in.')
param entraClientId string

@secure()
@description('Entra ID client secret for the CMS sign-in.')
param entraClientSecret string

@secure()
@description('Random secret that signs the CMS session cookie.')
param sessionSecret string

@description('Email addresses that are always CMS administrators, comma-separated.')
param cmsAdmins string = ''

@description('Entra group object id whose members are CMS editors (leave empty to use app roles or CMS_ADMINS only).')
param entraEditorGroup string = ''

@description('Object id of the Entra security group whose members are administrators of the CMS (Site settings, content types). Empty: administrators are the CMS_ADMINS emails only.')
param entraAdminGroup string = ''

@description('Days the host logs and the analytics counts are kept (the Privacy Policy states this).')
@minValue(30)
@maxValue(730)
param retentionInDays int = 90

var privateRegistry = !empty(registryUsername) && !empty(registryPassword)

var names = {
  logs: '${prefix}-logs'
  insights: '${prefix}-insights'
  env: '${prefix}-env'
  app: '${prefix}-site'
  cosmos: '${prefix}-cosmos'
  storage: toLower(replace('${prefix}media${uniqueString(resourceGroup().id)}', '-', ''))
}

// The identity the app runs as. Created by the administrator, who grants it Storage Blob Data Contributor on the group.
resource identity 'Microsoft.ManagedIdentity/userAssignedIdentities@2023-01-31' existing = {
  name: identityName
}

// ---------- Logs and measurement ----------

resource logs 'Microsoft.OperationalInsights/workspaces@2023-09-01' = {
  name: names.logs
  location: location
  properties: {
    sku: { name: 'PerGB2018' }
    retentionInDays: retentionInDays
  }
}

resource insights 'Microsoft.Insights/components@2020-02-02' = {
  name: names.insights
  location: location
  kind: 'web'
  properties: {
    Application_Type: 'web'
    WorkspaceResourceId: logs.id
    RetentionInDays: retentionInDays
    IngestionMode: 'LogAnalytics'
    DisableIpMasking: false // client IP addresses are masked to 0.0.0.0 at ingestion
    SamplingPercentage: 100
  }
}

// ---------- Content: Cosmos DB (NoSQL, serverless) ----------

resource cosmos 'Microsoft.DocumentDB/databaseAccounts@2024-05-15' = {
  name: names.cosmos
  location: location
  kind: 'GlobalDocumentDB'
  properties: {
    databaseAccountOfferType: 'Standard'
    capabilities: [{ name: 'EnableServerless' }]
    locations: [{ locationName: location, failoverPriority: 0 }]
    consistencyPolicy: { defaultConsistencyLevel: 'Session' }
    backupPolicy: { type: 'Continuous', continuousModeProperties: { tier: 'Continuous7Days' } }
    minimalTlsVersion: 'Tls12'
    disableLocalAuth: true // the app uses its managed identity
  }
}

resource cosmosDb 'Microsoft.DocumentDB/databaseAccounts/sqlDatabases@2024-05-15' = {
  parent: cosmos
  name: 'stmark'
  properties: { resource: { id: 'stmark' } }
}

var containers = [
  { name: 'pages', pk: '/id' }
  { name: 'records', pk: '/collection' }
  { name: 'settings', pk: '/id' }
  { name: 'media', pk: '/id' }
  { name: 'audit', pk: '/id' }
  { name: 'types', pk: '/id' }
]

resource cosmosContainers 'Microsoft.DocumentDB/databaseAccounts/sqlDatabases/containers@2024-05-15' = [
  for c in containers: {
    parent: cosmosDb
    name: c.name
    properties: { resource: { id: c.name, partitionKey: { paths: [c.pk], kind: 'Hash' } } }
  }
]

// ---------- Images: Storage account ----------

resource storage 'Microsoft.Storage/storageAccounts@2023-05-01' = {
  name: take(names.storage, 24)
  location: location
  sku: { name: 'Standard_LRS' }
  kind: 'StorageV2'
  properties: {
    minimumTlsVersion: 'TLS1_2'
    allowBlobPublicAccess: false // images are served by the site, not straight from the account
    allowSharedKeyAccess: false
    supportsHttpsTrafficOnly: true
  }
}

resource blobService 'Microsoft.Storage/storageAccounts/blobServices@2023-05-01' = {
  parent: storage
  name: 'default'
}

resource mediaContainer 'Microsoft.Storage/storageAccounts/blobServices/containers@2023-05-01' = {
  parent: blobService
  name: 'media'
  properties: { publicAccess: 'None' }
}

// ---------- The container app ----------

resource env 'Microsoft.App/managedEnvironments@2024-03-01' = {
  name: names.env
  location: location
  properties: {
    appLogsConfiguration: {
      destination: 'log-analytics'
      logAnalyticsConfiguration: {
        customerId: logs.properties.customerId
        sharedKey: logs.listKeys().primarySharedKey
      }
    }
  }
}

resource site 'Microsoft.App/containerApps@2024-03-01' = if (deployApp) {
  name: names.app
  location: location
  identity: {
    type: 'UserAssigned'
    userAssignedIdentities: { '${identity.id}': {} }
  }
  properties: {
    managedEnvironmentId: env.id
    configuration: {
      ingress: {
        external: true
        targetPort: 3000
        transport: 'http'
        allowInsecure: false
        customDomains: customDomains
      }
      registries: privateRegistry ? [{ server: 'ghcr.io', username: registryUsername, passwordSecretRef: 'registry-password' }] : []
      secrets: concat(
        [
          { name: 'session-secret', value: sessionSecret }
          { name: 'entra-client-secret', value: entraClientSecret }
          { name: 'insights-connection-string', value: insights.properties.ConnectionString }
        ],
        privateRegistry ? [{ name: 'registry-password', value: registryPassword }] : []
      )
    }
    template: {
      containers: [
        {
          name: 'site'
          image: image
          resources: { cpu: json('0.5'), memory: '1Gi' }
          env: [
            { name: 'NODE_ENV', value: 'production' }
            { name: 'PORT', value: '3000' }
            { name: 'AZURE_CLIENT_ID', value: identity.properties.clientId }
            { name: 'SITE_URL', value: siteUrl }
            { name: 'SESSION_SECRET', secretRef: 'session-secret' }
            { name: 'ENTRA_TENANT_ID', value: entraTenantId }
            { name: 'ENTRA_CLIENT_ID', value: entraClientId }
            { name: 'ENTRA_CLIENT_SECRET', secretRef: 'entra-client-secret' }
            { name: 'ENTRA_REDIRECT_URI', value: '${siteUrl}/admin/auth/callback' }
            { name: 'ENTRA_EDITOR_GROUP', value: entraEditorGroup }
            { name: 'CMS_ADMINS', value: cmsAdmins }
            { name: 'COSMOS_ENDPOINT', value: cosmos.properties.documentEndpoint }
            { name: 'COSMOS_DATABASE', value: 'stmark' }
            { name: 'AZURE_STORAGE_ACCOUNT', value: storage.name }
            { name: 'AZURE_STORAGE_CONTAINER', value: 'media' }
            { name: 'APPLICATIONINSIGHTS_CONNECTION_STRING', secretRef: 'insights-connection-string' }
            { name: 'ENTRA_ADMIN_GROUP', value: entraAdminGroup }
          ]
          probes: [
            { type: 'Liveness', httpGet: { path: '/healthz', port: 3000 }, periodSeconds: 30 }
            { type: 'Readiness', httpGet: { path: '/healthz', port: 3000 }, periodSeconds: 10 }
          ]
        }
      ]
      scale: {
        minReplicas: minReplicas
        maxReplicas: 3
        rules: [{ name: 'http', http: { metadata: { concurrentRequests: '50' } } }]
      }
    }
  }
}

// ---------- Data-plane access for the app's identity ----------
// Cosmos DB's own data role (under Microsoft.DocumentDB, so Contributor may assign it). The Storage role is
// an Azure role assignment, which Contributor may not make: the administrator grants it on the group once.

// Cosmos DB built-in Data Contributor
resource cosmosDataContributor 'Microsoft.DocumentDB/databaseAccounts/sqlRoleAssignments@2024-05-15' = {
  parent: cosmos
  name: guid(cosmos.id, identity.id, 'data-contributor')
  properties: {
    roleDefinitionId: '${cosmos.id}/sqlRoleDefinitions/00000000-0000-0000-0000-000000000002'
    principalId: identity.properties.principalId
    scope: cosmos.id
  }
}

// The same data role for the deployment identity, which seeds the empty repository from the workflow.
resource cosmosDataContributorDeploy 'Microsoft.DocumentDB/databaseAccounts/sqlRoleAssignments@2024-05-15' = if (!empty(deployPrincipalId)) {
  parent: cosmos
  name: guid(cosmos.id, deployPrincipalId, 'data-contributor')
  properties: {
    roleDefinitionId: '${cosmos.id}/sqlRoleDefinitions/00000000-0000-0000-0000-000000000002'
    principalId: deployPrincipalId
    scope: cosmos.id
  }
}

output siteFqdn string = deployApp ? site!.properties.configuration.ingress.fqdn : ''
output environmentDomain string = env.properties.defaultDomain
output domainVerificationId string = env.properties.customDomainConfiguration.customDomainVerificationId
output cosmosEndpoint string = cosmos.properties.documentEndpoint
output storageAccount string = storage.name
output insightsName string = insights.name
output appPrincipalId string = identity.properties.principalId
