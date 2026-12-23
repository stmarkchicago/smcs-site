/**
 * The content repository behind the CMS and the public site. Two implementations share the
 * interface: a JSON-file repository for development and tests, and Azure Cosmos DB for
 * production. `getRepository()` picks one from the environment:
 *
 *   COSMOS_ENDPOINT + COSMOS_KEY (or a managed identity) → Cosmos DB, database COSMOS_DATABASE
 *   otherwise → files under CMS_DATA_DIR (default data/cms)
 */
import type {
  AuditEntry,
  CollectionName,
  CollectionRecord,
  MediaDoc,
  PageContent,
  PageDoc,
  PublishedSite,
  SettingsDoc,
} from "./types";
import type { ObjectType } from "./objects";

export interface ContentRepository {
  // pages
  listPages(): Promise<PageDoc[]>;
  getPage(slug: string): Promise<PageDoc | null>;
  savePage(doc: PageDoc): Promise<void>;
  deletePage(slug: string): Promise<void>;
  // collections
  listRecords(collection: CollectionName): Promise<CollectionRecord[]>;
  getRecord(collection: CollectionName, id: string): Promise<CollectionRecord | null>;
  saveRecord(record: CollectionRecord): Promise<void>;
  deleteRecord(collection: CollectionName, id: string): Promise<void>;
  // settings
  getSettings(): Promise<SettingsDoc | null>;
  saveSettings(settings: SettingsDoc): Promise<void>;
  // media metadata (the bytes live in the media store)
  listMedia(): Promise<MediaDoc[]>;
  getMedia(id: string): Promise<MediaDoc | null>;
  saveMedia(doc: MediaDoc): Promise<void>;
  deleteMedia(id: string): Promise<void>;
  // object types (the content model as data)
  listTypes(): Promise<ObjectType[]>;
  saveType(type: ObjectType): Promise<void>;
  deleteType(name: string): Promise<void>;
  // audit
  appendAudit(entry: AuditEntry): Promise<void>;
  listAudit(limit: number): Promise<AuditEntry[]>;
  /** True when nothing has been stored yet (the seeder fills an empty repository). */
  isEmpty(): Promise<boolean>;
}

let instance: ContentRepository | null = null;

export async function getRepository(): Promise<ContentRepository> {
  if (instance) return instance;
  if (process.env.COSMOS_ENDPOINT) {
    const { CosmosRepository } = await import("./repository.cosmos");
    instance = await CosmosRepository.create({
      endpoint: process.env.COSMOS_ENDPOINT,
      key: process.env.COSMOS_KEY,
      database: process.env.COSMOS_DATABASE ?? "stmark",
    });
  } else {
    const { FileRepository } = await import("./repository.file");
    instance = new FileRepository(process.env.CMS_DATA_DIR ?? "data/cms");
  }
  return instance;
}

/** For tests: swap the repository. */
export function setRepository(repo: ContentRepository | null) {
  instance = repo;
}

/** The published site, assembled from the repository (cached by site.server.ts). */
export async function readPublishedSite(repo: ContentRepository): Promise<PublishedSite | null> {
  const settings = await repo.getSettings();
  if (!settings) return null;
  const docs = await repo.listPages();
  const pages = docs.map((p) => p.published).filter((p): p is PageContent => !!p);
  const media = await repo.listMedia();
  const images: PublishedSite["images"] = {};
  for (const m of media) images[m.id] = { width: m.width, height: m.height };
  const collections = {} as PublishedSite["collections"];
  const { getTypes } = await import("./objects");
  for (const t of (await getTypes(repo)).filter((t) => t.kind === "collection")) {
    collections[t.name as CollectionName] = (await repo.listRecords(t.name as CollectionName)).filter((r) => r.active).sort((a, b) => a.order - b.order);
  }
  const { id: _id, updatedAt: _u, updatedBy: _b, ...site } = settings;
  // A menu or footer link to a page that is not published (a new draft, an unpublished or archived page) is left
  // out of the public site and comes back, in its place, when the page is published.
  const live = new Set(pages.map((p) => p.path));
  const hidden = new Set(docs.filter((p) => !p.published && !live.has(p.draft.path)).map((p) => p.draft.path));
  return { settings: hidden.size ? withoutLinksTo(site, hidden) : site, pages, images, collections };
}

/** The settings without the menu and footer links whose address is one of these; a menu left empty goes too. */
export function withoutLinksTo<T extends PublishedSite["settings"]>(settings: T, addresses: Set<string>): T {
  const keep = <L extends { url: string }>(links: L[]): L[] => links.filter((l) => !addresses.has(l.url.split(/[#?]/)[0]));
  return {
    ...settings,
    menus: settings.menus.map((m) => ({ ...m, items: keep(m.items) })).filter((m) => m.items.length > 0),
    footer: { ...settings.footer, admissions: keep(settings.footer.admissions), families: keep(settings.footer.families) },
  };
}
