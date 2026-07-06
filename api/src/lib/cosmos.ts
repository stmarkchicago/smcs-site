import { CosmosClient, Container } from '@azure/cosmos';

// Connection string is stored as an Azure Static Web Apps "Application setting"
// named COSMOS_CONNECTION_STRING (never committed to source — see README-DEPLOY.md)
const client = new CosmosClient(process.env.COSMOS_CONNECTION_STRING!);

let databaseReady: Promise<void> | undefined;

/** Ensures the "smcs" database exists — a fresh Cosmos account has no
 * databases at all until this runs once. Cached so we only check once
 * per cold start rather than on every request. */
function ensureDatabase(): Promise<void> {
  if (!databaseReady) {
    databaseReady = client.databases.createIfNotExists({ id: 'smcs' }).then(() => undefined);
  }
  return databaseReady;
}

/**
 * Returns a handle to a Cosmos container, creating the database and the
 * container on first use.
 * Containers: "pages", "staff", "blogPosts", "events", "voices",
 * "testimonials", "heroSlides", "settings", "formSubmissions"
 */
export async function getContainer(name: string): Promise<Container> {
  await ensureDatabase();
  const database = client.database('smcs');
  const { container } = await database.containers.createIfNotExists({
    id: name,
    partitionKey: { paths: ['/id'] },
  });
  return container;
}