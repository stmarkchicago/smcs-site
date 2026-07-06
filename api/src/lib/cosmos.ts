import { CosmosClient, Container } from '@azure/cosmos';

// Connection string is stored as an Azure Static Web Apps "Application setting"
// named COSMOS_CONNECTION_STRING (never committed to source — see README-DEPLOY.md)
const client = new CosmosClient(process.env.COSMOS_CONNECTION_STRING!);
const database = client.database('smcs');

/**
 * Returns a handle to a Cosmos container, creating it on first use.
 * Containers: "pages", "staff", "blogPosts", "events", "formSubmissions"
 */
export async function getContainer(name: string): Promise<Container> {
  const { container } = await database.containers.createIfNotExists({
    id: name,
    partitionKey: { paths: ['/id'] },
  });
  return container;
}
