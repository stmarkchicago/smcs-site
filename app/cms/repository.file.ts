/**
 * JSON-file repository for development and tests. One file per document kind under the data
 * directory; writes are atomic (write to a temporary file, then rename).
 */
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { ContentRepository } from "./repository";
import type { AuditEntry, CollectionName, CollectionRecord, MediaDoc, PageDoc, SettingsDoc } from "./types";
import type { ObjectType } from "./objects";

export class FileRepository implements ContentRepository {
  constructor(private dir: string) {
    mkdirSync(dir, { recursive: true });
  }

  private read<T>(name: string, fallback: T): T {
    const file = join(this.dir, name + ".json");
    if (!existsSync(file)) return fallback;
    return JSON.parse(readFileSync(file, "utf8")) as T;
  }

  private write(name: string, value: unknown) {
    const file = join(this.dir, name + ".json");
    const tmp = file + ".tmp";
    writeFileSync(tmp, JSON.stringify(value, null, 2) + "\n");
    renameSync(tmp, file);
  }

  async listPages() {
    return this.read<PageDoc[]>("pages", []);
  }
  async getPage(slug: string) {
    return (await this.listPages()).find((p) => p.id === slug) ?? null;
  }
  async savePage(doc: PageDoc) {
    const pages = await this.listPages();
    const i = pages.findIndex((p) => p.id === doc.id);
    if (i >= 0) pages[i] = doc;
    else pages.push(doc);
    this.write("pages", pages);
  }
  async deletePage(slug: string) {
    this.write(
      "pages",
      (await this.listPages()).filter((p) => p.id !== slug),
    );
  }

  async listRecords(collection: CollectionName) {
    return this.read<CollectionRecord[]>("records", []).filter((r) => r.collection === collection);
  }
  async getRecord(collection: CollectionName, id: string) {
    return (await this.listRecords(collection)).find((r) => r.id === id) ?? null;
  }
  async saveRecord(record: CollectionRecord) {
    const all = this.read<CollectionRecord[]>("records", []);
    const i = all.findIndex((r) => r.collection === record.collection && r.id === record.id);
    if (i >= 0) all[i] = record;
    else all.push(record);
    this.write("records", all);
  }
  async deleteRecord(collection: CollectionName, id: string) {
    this.write(
      "records",
      this.read<CollectionRecord[]>("records", []).filter((r) => !(r.collection === collection && r.id === id)),
    );
  }

  async getSettings() {
    return this.read<SettingsDoc | null>("settings", null);
  }
  async saveSettings(settings: SettingsDoc) {
    this.write("settings", settings);
  }

  async listMedia() {
    return this.read<MediaDoc[]>("media", []);
  }
  async getMedia(id: string) {
    return (await this.listMedia()).find((m) => m.id === id) ?? null;
  }
  async saveMedia(doc: MediaDoc) {
    const all = await this.listMedia();
    const i = all.findIndex((m) => m.id === doc.id);
    if (i >= 0) all[i] = doc;
    else all.push(doc);
    this.write("media", all);
  }
  async deleteMedia(id: string) {
    this.write(
      "media",
      (await this.listMedia()).filter((m) => m.id !== id),
    );
  }

  async listTypes() {
    return this.read<ObjectType[]>("types", []);
  }
  async saveType(type: ObjectType) {
    const all = await this.listTypes();
    const i = all.findIndex((t) => t.name === type.name);
    if (i >= 0) all[i] = type;
    else all.push(type);
    this.write("types", all);
  }
  async deleteType(name: string) {
    this.write(
      "types",
      (await this.listTypes()).filter((t) => t.name !== name),
    );
  }

  async appendAudit(entry: AuditEntry) {
    const all = this.read<AuditEntry[]>("audit", []);
    all.push(entry);
    this.write("audit", all.slice(-5000));
  }
  async listAudit(limit: number) {
    return this.read<AuditEntry[]>("audit", []).slice(-limit).reverse();
  }

  async isEmpty() {
    return !(await this.getSettings());
  }
}
