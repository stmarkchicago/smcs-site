// St. Mark Christian School website: the production stack on Azure (hosting decision of 16 Oct 2026).
//
//   Container Apps (the site, the CMS and the API in one container) · Cosmos DB (NoSQL, serverless) ·
//   Storage account (the images) · Log Analytics + Application Insights (the measurement and the host's logs)
//
// The container app signs in to Cosmos DB and Storage with its managed identity; no key is stored.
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

@description('Container image to run, e.g. ghcr.io/kyrillosantoon/stmark-school-website:main')
param image string

@description('0 scales to zero when idle (a few seconds to wake); 1 keeps one replica always on.')
@allowed([0, 1])
param minReplicas int = 0

@description('Public address of the site, used in sitemap.xml, robots.txt and structured data.')
param siteUrl string = 'https://new.stmarkchristian.school'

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

@description('Days the host logs and the analytics counts are kept (the Privacy Policy states this).')
@minValue(30)
@maxValue(730)
param retentionInDays int = 90

var names = {
  logs: '${prefix}-logs'
  insights: '${prefix}-insights'
  env: '${prefix}-env'
  app: '${prefix}-site'
  cosmos: '${prefix}-cosmos'
  storage: toLower(replace('${prefix}media${uniqueString(resourceGroup().id)}', '-', ''))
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

resource site 'Microsoft.App/containerApps@2024-03-01' = {
  name: names.app
  location: location
  identity: { type: 'SystemAssigned' }
  properties: {
    managedEnvironmentId: env.id
    configuration: {
      ingress: {
        external: true
        targetPort: 3000
        transport: 'http'
        allowInsecure: false
      }
      secrets: [
        { name: 'session-secret', value: sessionSecret }
        { name: 'entra-client-secret', value: entraClientSecret }
        { name: 'insights-connection-string', value: insights.properties.ConnectionString }
      ]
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

// Cosmos DB built-in Data Contributor
resource cosmosDataContributor 'Microsoft.DocumentDB/databaseAccounts/sqlRoleAssignments@2024-05-15' = {
  parent: cosmos
  name: guid(cosmos.id, site.id, 'data-contributor')
  properties: {
    roleDefinitionId: '${cosmos.id}/sqlRoleDefinitions/00000000-0000-0000-0000-000000000002'
    principalId: site.identity.principalId
    scope: cosmos.id
  }
}

// Storage Blob Data Contributor
resource blobContributor 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  name: guid(storage.id, site.id, 'blob-contributor')
  scope: storage
  properties: {
    roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', 'ba92f5b4-2d11-453d-a403-e96b0029c9fe')
    principalId: site.identity.principalId
    principalType: 'ServicePrincipal'
  }
}

output siteFqdn string = site.properties.configuration.ingress.fqdn
output cosmosEndpoint string = cosmos.properties.documentEndpoint
output storageAccount string = storage.name
output insightsName string = insights.name
output appPrincipalId string = site.identity.principalId
