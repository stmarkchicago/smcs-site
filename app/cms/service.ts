/**
 * The CMS's write operations. Every change goes through here, is validated, written to the
 * repository, recorded in the audit log, and, when it touches the published site, clears the cache.
 */
import { randomUUID } from "node:crypto";
import { BlockSchema, BLOCK_SPECS, type Block, type BlockType } from "~/schema/blocks.generated";
import type { Page, SiteSettings } from "~/lib/types";
import { getRepository } from "./repository";
import { invalidateSite } from "./site.server";
import { findConfirms } from "./confirms";
import { recordSchema } from "./collections";
import { getMediaStore, mediaPathFor, processImage, variantPath } from "./media";
import type { CmsUser, CollectionName, CollectionRecord, MediaDoc, PageDoc } from "./types";

async function audit(user: CmsUser, action: string, target: string, detail?: string) {
  const repo = await getRepository();
  await repo.appendAudit({ id: randomUUID(), at: new Date().toISOString(), user: user.email, action, target, detail });
}

export class CmsError extends Error {
  constructor(
    message: string,
    public issues: string[] = [],
  ) {
    super(message);
  }
}

/* ---------- pages ---------- */

export async function getPageDoc(slug: string): Promise<PageDoc> {
  const doc = await (await getRepository()).getPage(slug);
  if (!doc) throw new Response("Page not found", { status: 404 });
  return doc;
}

export async function savePageDraft(user: CmsUser, slug: string, draft: Page, action = "page.save", detail?: string) {
  const repo = await getRepository();
  const doc = await getPageDoc(slug);
  doc.draft = draft;
  doc.draftUpdatedAt = new Date().toISOString();
  doc.draftUpdatedBy = user.email;
  await repo.savePage(doc);
  await audit(user, action, slug, detail);
}

export function validateBlock(candidate: unknown): { ok: true; block: Block } | { ok: false; issues: string[] } {
  const r = BlockSchema.safeParse(candidate);
  if (r.success) return { ok: true, block: r.data };
  return { ok: false, issues: r.error.issues.map((i) => `${i.path.join(".") || "block"}: ${i.message}`) };
}

export async function updateBlock(user: CmsUser, slug: string, index: number, block: Block) {
  const doc = await getPageDoc(slug);
  if (index < 0 || index >= doc.draft.blocks.length) throw new CmsError("No such block");
  doc.draft.blocks[index] = block;
  await savePageDraft(user, slug, doc.draft, "block.save", `${block.type} #${index + 1}`);
}

export async function moveBlock(user: CmsUser, slug: string, index: number, direction: "up" | "down") {
  const doc = await getPageDoc(slug);
  const blocks = doc.draft.blocks;
  const to = direction === "up" ? index - 1 : index + 1;
  if (index < 0 || index >= blocks.length || to < 0 || to >= blocks.length) return;
  [blocks[index], blocks[to]] = [blocks[to], blocks[index]];
  await savePageDraft(user, slug, doc.draft, "block.move", `${blocks[to].type} #${index + 1} → #${to + 1}`);
}

export async function deleteBlock(user: CmsUser, slug: string, index: number) {
  const doc = await getPageDoc(slug);
  const [removed] = doc.draft.blocks.splice(index, 1);
  if (!removed) return;
  await savePageDraft(user, slug, doc.draft, "block.delete", `${removed.type} #${index + 1}`);
}

/** A new block of a type, with the inventory's defaults, inserted after the given index. */
export function emptyBlock(type: BlockType): Block {
  const spec = BLOCK_SPECS[type];
  const fields: Record<string, unknown> = {};
  for (const f of spec.fields) {
    if (f.type === "flag") fields[f.name] = /^(true|yes)$/i.test(f.default);
    else if (f.type === "enum") fields[f.name] = f.default || f.values?.[0] || "";
    else if (f.type === "int") fields[f.name] = f.default ? Number(f.default) : undefined;
    else if (f.type === "list") fields[f.name] = [];
    else fields[f.name] = f.default;
  }
  const items: Record<string, unknown>[] = [];
  if (spec.items) for (let i = 0; i < spec.items.min; i++) items.push(emptyItem(type));
  return { type, fields, items } as Block;
}

export function emptyItem(type: BlockType): Record<string, unknown> {
  const spec = BLOCK_SPECS[type];
  const item: Record<string, unknown> = {};
  for (const f of spec.items?.fields ?? []) {
    if (f.type === "flag") item[f.name] = /^(true|yes)$/i.test(f.default);
    else if (f.type === "int") item[f.name] = f.default ? Number(f.default) : undefined;
    else item[f.name] = f.default;
  }
  return item;
}

export async function insertBlock(user: CmsUser, slug: string, afterIndex: number, type: BlockType) {
  const doc = await getPageDoc(slug);
  const block = emptyBlock(type);
  doc.draft.blocks.splice(afterIndex + 1, 0, block);
  await savePageDraft(user, slug, doc.draft, "block.insert", `${type} after #${afterIndex + 1}`);
  return afterIndex + 1;
}

export async function publishPage(user: CmsUser, slug: string, force = false) {
  const repo = await getRepository();
  const doc = await getPageDoc(slug);
  const confirms = findConfirms(doc.draft);
  if (confirms.length && !force) {
    throw new CmsError(
      `${confirms.length} CONFIRM mark${confirms.length === 1 ? "" : "s"} still open; the school supplies the final wording before this page is published.`,
      confirms.map((c) => `${c.blockType} #${c.blockIndex + 1} ${c.field}: ${c.text}`),
    );
  }
  doc.published = structuredClone(doc.draft);
  doc.publishedAt = new Date().toISOString();
  doc.publishedBy = user.email;
  await repo.savePage(doc);
  await audit(user, force ? "page.publish.force" : "page.publish", slug);
  invalidateSite();
}

export async function unpublishPage(user: CmsUser, slug: string) {
  const repo = await getRepository();
  const doc = await getPageDoc(slug);
  doc.published = null;
  doc.publishedAt = null;
  doc.publishedBy = null;
  await repo.savePage(doc);
  await audit(user, "page.unpublish", slug);
  invalidateSite();
}

export async function discardDraft(user: CmsUser, slug: string) {
  const doc = await getPageDoc(slug);
  if (!doc.published) throw new CmsError("Nothing published to return to");
  await savePageDraft(user, slug, structuredClone(doc.published), "page.discard");
}

/* ---------- collections ---------- */

export async function saveRecord(user: CmsUser, collection: CollectionName, id: string | null, fields: Record<string, unknown>) {
  const repo = await getRepository();
  const r = recordSchema(collection).safeParse(fields);
  if (!r.success) throw new CmsError("The record has errors", r.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`));
  const existing = id ? await repo.getRecord(collection, id) : null;
  const all = await repo.listRecords(collection);
  const record: CollectionRecord = {
    ...(existing ?? {}),
    ...r.data,
    id: existing?.id ?? id ?? randomUUID(),
    collection,
    order: existing?.order ?? (all.length ? Math.max(...all.map((x) => x.order)) + 1 : 0),
    active: existing?.active ?? true,
    updatedAt: new Date().toISOString(),
    updatedBy: user.email,
  };
  await repo.saveRecord(record);
  await audit(user, existing ? "record.save" : "record.create", `${collection}/${record.id}`);
  invalidateSite();
  return record;
}

export async function setRecordActive(user: CmsUser, collection: CollectionName, id: string, active: boolean) {
  const repo = await getRepository();
  const record = await repo.getRecord(collection, id);
  if (!record) return;
  record.active = active;
  record.updatedAt = new Date().toISOString();
  record.updatedBy = user.email;
  await repo.saveRecord(record);
  await audit(user, active ? "record.activate" : "record.deactivate", `${collection}/${id}`);
  invalidateSite();
}

export async function moveRecord(user: CmsUser, collection: CollectionName, id: string, direction: "up" | "down") {
  const repo = await getRepository();
  const all = (await repo.listRecords(collection)).sort((a, b) => a.order - b.order);
  const i = all.findIndex((r) => r.id === id);
  const j = direction === "up" ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= all.length) return;
  all.forEach((r, k) => (r.order = k));
  [all[i].order, all[j].order] = [all[j].order, all[i].order];
  await repo.saveRecord(all[i]);
  await repo.saveRecord(all[j]);
  await audit(user, "record.move", `${collection}/${id}`);
  invalidateSite();
}

export async function deleteRecord(user: CmsUser, collection: CollectionName, id: string) {
  await (await getRepository()).deleteRecord(collection, id);
  await audit(user, "record.delete", `${collection}/${id}`);
  invalidateSite();
}

/* ---------- settings ---------- */

export async function saveSettings(user: CmsUser, settings: SiteSettings) {
  const repo = await getRepository();
  await repo.saveSettings({ ...settings, id: "site", updatedAt: new Date().toISOString(), updatedBy: user.email });
  await audit(user, "settings.save", "site");
  invalidateSite();
}

/* ---------- media ---------- */

export async function uploadMedia(user: CmsUser, file: File, alt: string, opts: { replace?: string; decorative?: boolean; provisional?: boolean } = {}) {
  if (!file.size) throw new CmsError("Choose an image file");
  if (!alt.trim() && !opts.decorative) throw new CmsError("Alt text is required on every image (empty only when it is decorative)");
  const repo = await getRepository();
  const store = await getMediaStore();
  const input = Buffer.from(await file.arrayBuffer());
  const processed = await processImage(input, file.name);
  const converted = processed.contentType === "image/webp";
  const path = opts.replace ?? mediaPathFor(file.name, converted);
  if (!opts.replace && (await repo.getMedia(path))) throw new CmsError(`An image named ${path} already exists; choose another file name or replace it`);
  await store.put(path, processed.bytes, processed.contentType);
  const variants: Record<string, string> = {};
  for (const v of processed.variants) {
    const vp = variantPath(path, v.width);
    await store.put(vp, v.bytes, "image/webp");
    variants[String(v.width)] = vp;
  }
  const doc: MediaDoc = {
    id: path,
    alt: alt.trim(),
    decorative: !!opts.decorative,
    width: processed.width,
    height: processed.height,
    contentType: processed.contentType,
    bytes: processed.bytes.length,
    variants,
    uploadedAt: new Date().toISOString(),
    uploadedBy: user.email,
    provisional: !!opts.provisional,
  };
  await repo.saveMedia(doc);
  await audit(user, opts.replace ? "media.replace" : "media.upload", path, `${processed.width}x${processed.height}`);
  invalidateSite();
  return doc;
}

export async function updateMedia(user: CmsUser, id: string, patch: Partial<Pick<MediaDoc, "alt" | "decorative" | "provisional">>) {
  const repo = await getRepository();
  const doc = await repo.getMedia(id);
  if (!doc) throw new Response("Not found", { status: 404 });
  Object.assign(doc, patch);
  await repo.saveMedia(doc);
  await audit(user, "media.update", id);
  invalidateSite();
}

/** Pages (draft or published) and records that refer to an image path. */
export async function mediaUsage(id: string): Promise<string[]> {
  const repo = await getRepository();
  const uses: string[] = [];
  const mentions = (v: unknown): boolean => (typeof v === "string" ? v === id : !!v && typeof v === "object" && Object.values(v).some(mentions));
  for (const p of await repo.listPages()) {
    if (mentions(p.draft.blocks)) uses.push(`page ${p.id} (draft)`);
    if (p.published && mentions(p.published.blocks)) uses.push(`page ${p.id} (published)`);
  }
  for (const c of ["news", "events", "voices", "staff", "testimonials"] as CollectionName[]) {
    for (const r of await repo.listRecords(c)) if (mentions(r)) uses.push(`${c}/${r.id}`);
  }
  const settings = await repo.getSettings();
  if (settings && mentions(settings)) uses.push("settings");
  return uses;
}

export async function deleteMedia(user: CmsUser, id: string) {
  const uses = await mediaUsage(id);
  if (uses.length) throw new CmsError(`${id} is still used by: ${uses.join(", ")}`);
  const repo = await getRepository();
  const store = await getMediaStore();
  const doc = await repo.getMedia(id);
  if (doc) for (const v of Object.values(doc.variants)) await store.delete(v);
  await store.delete(id);
  await repo.deleteMedia(id);
  await audit(user, "media.delete", id);
  invalidateSite();
}
