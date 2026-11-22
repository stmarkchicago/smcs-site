/**
 * Azure Cosmos DB repository (NoSQL API). Containers:
 *   pages (/id) · records (/collection) · settings (/id) · media (/id) · audit (/id) · types (/id)
 * Authentication: an account key (the emulator, local work), or an identity when no key is configured.
 * With a key the database and containers are created on first use. With an identity they must exist
 * already (infra/main.bicep makes them): Cosmos DB's data roles read and write items, and refuse to
 * create a database or a container.
 */
import { CosmosClient, type Container, type Database } from "@azure/cosmos";
import { DefaultAzureCredential } from "@azure/identity";
import type { ContentRepository } from "./repository";
import type { AuditEntry, CollectionName, CollectionRecord, MediaDoc, PageDoc, SettingsDoc } from "./types";
import type { ObjectType } from "./objects";

/**
 * Cosmos DB refuses '/', '\\', '?' and '#' in an item's id, and a media id is a path (images/hero.jpg).
 * Ids are stored with those characters (and the escape character itself) written as ~XX, and restored on the way out.
 */
export const storedId = (id: string) => id.replace(/[~/\\?#]/g, (c) => "~" + c.charCodeAt(0).toString(16).toUpperCase().padStart(2, "0"));
export const plainId = (id: string) => id.replace(/~([0-9A-F]{2})/g, (_, hex: string) => String.fromCharCode(parseInt(hex, 16)));

export interface CosmosOptions {
  endpoint: string;
  key?: string;
  database: string;
}

export class CosmosRepository implements ContentRepository {
  private constructor(
    private pages: Container,
    private records: Container,
    private settings: Container,
    private media: Container,
    private audit: Container,
    private types: Container,
  ) {}

  static async create(opts: CosmosOptions): Promise<CosmosRepository> {
    if (!opts.key) {
      const db = new CosmosClient({ endpoint: opts.endpoint, aadCredentials: new DefaultAzureCredential() }).database(opts.database);
      return new CosmosRepository(db.container("pages"), db.container("records"), db.container("settings"), db.container("media"), db.container("audit"), db.container("types"));
    }
    const client = new CosmosClient({ endpoint: opts.endpoint, key: opts.key });
    const { database } = await client.databases.createIfNotExists({ id: opts.database });
    const container = async (db: Database, id: string, partitionKey: string) =>
      (await db.containers.createIfNotExists({ id, partitionKey: { paths: [partitionKey] } })).container;
    return new CosmosRepository(
      await container(database, "pages", "/id"),
      await container(database, "records", "/collection"),
      await container(database, "settings", "/id"),
      await container(database, "media", "/id"),
      await container(database, "audit", "/id"),
      await container(database, "types", "/id"),
    );
  }

  private static strip<T>(doc: T & Record<string, unknown>): T {
    const { _rid, _self, _etag, _attachments, _ts, ...rest } = doc;
    if (typeof rest.id === "string") (rest as Record<string, unknown>).id = plainId(rest.id);
    return rest as T;
  }

  private async readOne<T>(c: Container, id: string, pk: string): Promise<T | null> {
    try {
      const { resource } = await c.item(storedId(id), pk).read<T & Record<string, unknown>>();
      return resource ? CosmosRepository.strip(resource) : null;
    } catch (e) {
      if ((e as { code?: number }).code === 404) return null;
      throw e;
    }
  }

  private async readAll<T>(c: Container, query = "SELECT * FROM c", params: { name: string; value: string | number }[] = []) {
    const { resources } = await c.items.query<T & Record<string, unknown>>({ query, parameters: params }).fetchAll();
    return resources.map((r) => CosmosRepository.strip<T>(r));
  }

  listPages() {
    return this.readAll<PageDoc>(this.pages);
  }
  getPage(slug: string) {
    return this.readOne<PageDoc>(this.pages, slug, storedId(slug));
  }
  async savePage(doc: PageDoc) {
    await this.pages.items.upsert({ ...doc, id: storedId(doc.id) });
  }
  async deletePage(slug: string) {
    await this.pages.item(storedId(slug), storedId(slug)).delete();
  }

  listRecords(collection: CollectionName) {
    return this.readAll<CollectionRecord>(this.records, "SELECT * FROM c WHERE c.collection = @collection", [
      { name: "@collection", value: collection },
    ]);
  }
  getRecord(collection: CollectionName, id: string) {
    return this.readOne<CollectionRecord>(this.records, id, collection);
  }
  async saveRecord(record: CollectionRecord) {
    await this.records.items.upsert({ ...record, id: storedId(record.id) });
  }
  async deleteRecord(collection: CollectionName, id: string) {
    await this.records.item(storedId(id), collection).delete();
  }

  getSettings() {
    return this.readOne<SettingsDoc>(this.settings, "site", "site");
  }
  async saveSettings(settings: SettingsDoc) {
    await this.settings.items.upsert({ ...settings, id: "site" });
  }

  listMedia() {
    return this.readAll<MediaDoc>(this.media);
  }
  getMedia(id: string) {
    return this.readOne<MediaDoc>(this.media, id, storedId(id));
  }
  async saveMedia(doc: MediaDoc) {
    await this.media.items.upsert({ ...doc, id: storedId(doc.id) });
  }
  async deleteMedia(id: string) {
    await this.media.item(storedId(id), storedId(id)).delete();
  }

  listTypes() {
    return this.readAll<ObjectType>(this.types);
  }
  async saveType(type: ObjectType) {
    await this.types.items.upsert({ ...type, id: storedId(type.name) });
  }
  async deleteType(name: string) {
    await this.types.item(storedId(name), storedId(name)).delete();
  }

  async appendAudit(entry: AuditEntry) {
    await this.audit.items.create(entry);
  }
  listAudit(limit: number) {
    return this.readAll<AuditEntry>(this.audit, `SELECT TOP ${Math.max(1, Math.min(limit, 1000))} * FROM c ORDER BY c.at DESC`);
  }

  async isEmpty() {
    return !(await this.getSettings());
  }
}
