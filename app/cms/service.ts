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
import { getType, getTypes, schemaFor, validateType, type ObjectType } from "./objects";
import { getMediaStore, isVideo, mediaPathFor, processMedia, variantPath } from "./media";
import type { CmsUser, CollectionName, CollectionRecord, MediaDoc, PageDoc, SettingsDoc } from "./types";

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

/** Addresses the application itself answers; a page cannot take one. */
const RESERVED = /^\/(admin|preview|api|images|videos|fonts|assets|healthz|sitemap\.xml|robots\.txt)(\/|$)/;

/** An address as typed, in the form the site stores: a leading slash, lower case, no trailing slash. */
export function normalizeAddress(input: string): string {
  return ("/" + input.trim().toLowerCase()).replace(/\/{2,}/g, "/").replace(/\/$/, "");
}

/** What stops a page from answering at an address. `slug` is the page that is moving there, if it exists already. */
async function addressIssues(path: string, slug?: string): Promise<string[]> {
  const repo = await getRepository();
  if (!/^(\/[a-z0-9]+(-[a-z0-9]+)*)+$/.test(path)) return ["address: lower-case letters, digits and hyphens, like /community/gala"];
  if (RESERVED.test(path)) return [`address: ${path} belongs to the site itself`];
  const pages = await repo.listPages();
  if (pages.some((p) => p.id !== slug && (p.draft.path === path || p.published?.path === path))) return [`address: a page already answers at ${path}`];
  // A redirect from the address would be followed before the page is looked up. The page's own trail (a redirect
  // from an address it had before, to where it is now) is cleared when it is published there again.
  const self = pages.find((p) => p.id === slug);
  const own = new Set([self?.draft.path, self?.published?.path]);
  const settings = await repo.getSettings();
  if (settings?.redirects.some((r) => r.from === path && !own.has(r.to))) return [`address: a redirect from ${path} exists (Site settings → Permanent redirects); remove it first`];
  return [];
}

/** A change to the site settings made on a page's behalf (its redirect, its menu entry), recorded in the audit log. */
async function changeSettings(user: CmsUser, action: string, detail: string, mutate: (s: SettingsDoc) => boolean): Promise<boolean> {
  const repo = await getRepository();
  const settings = await repo.getSettings();
  if (!settings || !mutate(settings)) return false;
  await repo.saveSettings({ ...settings, id: "site", updatedAt: new Date().toISOString(), updatedBy: user.email });
  await audit(user, action, "site", detail);
  invalidateSite();
  return true;
}

/** Every link in the settings that points at `from` (with or without an anchor) now points at `to`. */
function moveLinks(node: unknown, from: string, to: string): boolean {
  if (!node || typeof node !== "object") return false;
  let changed = false;
  for (const [key, value] of Object.entries(node)) {
    if (key === "url" && typeof value === "string" && (value === from || value.startsWith(from + "#") || value.startsWith(from + "?"))) {
      (node as Record<string, unknown>)[key] = to + value.slice(from.length);
      changed = true;
    } else if (key !== "redirects" && moveLinks(value, from, to)) changed = true;
  }
  return changed;
}

/**
 * A new page: a draft that opens with the page hero, not published. Its address is lower-case words
 * joined by hyphens (/community/gala); the last word is the page's name in the CMS.
 */
export async function createPage(user: CmsUser, input: { title: string; path: string; section?: string; description?: string }): Promise<string> {
  const repo = await getRepository();
  const title = input.title.trim();
  const path = normalizeAddress(input.path);
  const issues = [...(title ? [] : ["title: required"]), ...(await addressIssues(path))];
  if (issues.length) throw new CmsError("The page was not created", issues);
  const pages = await repo.listPages();
  const words = path.slice(1).split("/");
  const taken = new Set(pages.map((p) => p.id));
  const slug = [words[words.length - 1], words.join("-")].find((s) => !taken.has(s));
  if (!slug) throw new CmsError("The page was not created", [`address: another page is already named ${words[words.length - 1]}`]);
  const hero = emptyBlock("hero-page");
  (hero.fields as Record<string, unknown>).title = title;
  const draft: Page = { slug, path, section: (input.section ?? "").trim(), title, description: (input.description ?? "").trim(), scriptureNotice: "", headerStyle: "bar", blocks: [hero] };
  await repo.savePage({ id: slug, draft, published: null, draftUpdatedAt: new Date().toISOString(), draftUpdatedBy: user.email, publishedAt: null, publishedBy: null });
  await audit(user, "page.create", slug, path);
  return slug;
}

export function validateBlock(candidate: unknown): { ok: true; block: Block } | { ok: false; issues: string[] } {
  const r = BlockSchema.safeParse(candidate);
  if (r.success) return { ok: true, block: r.data };
  return { ok: false, issues: r.error.issues.map((i) => `${i.path.join(".") || "block"}: ${i.message}`) };
}

export async function updateBlock(user: CmsUser, slug: string, index: number, block: Block) {
  const doc = await getPageDoc(slug);
  if (index < 0 || index >= doc.draft.blocks.length) throw new CmsError("No such block");
  const source = (block.fields as { source?: string }).source;
  if (source) {
    const repo = await getRepository();
    const type = await getType(repo, source);
    if (!type || type.kind !== "collection") {
      const names = (await getTypes(repo)).filter((t) => t.kind === "collection").map((t) => t.name).join(", ");
      throw new CmsError(`"${source}" is not a collection; the block's items can come from: ${names}`);
    }
  }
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
  const was = doc.published?.path;
  const now = doc.draft.path;
  doc.published = structuredClone(doc.draft);
  doc.publishedAt = new Date().toISOString();
  doc.publishedBy = user.email;
  doc.archived = false;
  await repo.savePage(doc);
  await audit(user, force ? "page.publish.force" : "page.publish", slug);
  // The page moved: the old address redirects to the new one, and the menus and the footer follow it.
  if (was && was !== now) {
    await changeSettings(user, "page.move", `${was} → ${now}`, (s) => {
      s.redirects = s.redirects.filter((r) => r.from !== now);
      for (const r of s.redirects) if (r.to === was) r.to = now;
      s.redirects.push({ from: was, to: now });
      moveLinks(s, was, now);
      return true;
    });
  }
  invalidateSite();
}

/** The page's title, description, header and notice, and its address and section. A new address is checked here
 *  and takes effect when the page is published (publishPage adds the redirect from the old one). */
export async function savePageDetails(user: CmsUser, slug: string, input: { title: string; description: string; headerStyle: "bar" | "pill"; scriptureNotice: string; path?: string; section?: string }) {
  const doc = await getPageDoc(slug);
  const title = input.title.trim();
  if (!title) throw new CmsError("The page needs a title");
  const from = doc.draft.path;
  const path = input.path === undefined || from === "/" ? from : normalizeAddress(input.path);
  if (path !== from) {
    const issues = await addressIssues(path, slug);
    if (issues.length) throw new CmsError("The address was not changed", issues);
  }
  doc.draft = { ...doc.draft, title, description: input.description.trim(), headerStyle: input.headerStyle, scriptureNotice: input.scriptureNotice.trim(), path, section: input.section === undefined ? doc.draft.section : input.section.trim() };
  await savePageDraft(user, slug, doc.draft, "page.meta", path !== from ? `${from} → ${path}` : undefined);
  // A page that was never published has no old address to redirect from; a menu entry made for it follows at once.
  if (path !== from && !doc.published) await changeSettings(user, "page.move", `${from} → ${path}`, (s) => moveLinks(s, from, path));
  return { moved: path !== from, published: !!doc.published };
}

/* ---------- a page's place in the menus ---------- */

/** The address a link to the page uses: where it is published, or where its draft will be. */
function linkAddress(doc: PageDoc): string {
  return doc.published?.path ?? doc.draft.path;
}

/** The header menus, each with whether it holds a link to the page. */
export async function pageMenus(slug: string): Promise<{ index: number; label: string; has: boolean }[]> {
  const repo = await getRepository();
  const doc = await getPageDoc(slug);
  const settings = await repo.getSettings();
  const path = linkAddress(doc);
  return (settings?.menus ?? []).map((m, index) => ({ index, label: m.label, has: m.items.some((i) => i.url.split(/[#?]/)[0] === path) }));
}

export async function addPageToMenu(user: CmsUser, slug: string, menuIndex: number, label: string) {
  const doc = await getPageDoc(slug);
  const path = linkAddress(doc);
  const text = label.trim() || doc.draft.title;
  let menu = "";
  const done = await changeSettings(user, "menu.add", `${path}`, (s) => {
    const m = s.menus[menuIndex];
    if (!m || m.items.some((i) => i.url.split(/[#?]/)[0] === path)) return false;
    menu = m.label;
    (m.items as { label: string; url: string }[]).push({ label: text, url: path });
    return true;
  });
  if (!done) throw new CmsError("The page is already in that menu, or the menu no longer exists");
  return menu;
}

export async function removePageFromMenu(user: CmsUser, slug: string, menuIndex: number) {
  const doc = await getPageDoc(slug);
  const path = linkAddress(doc);
  await changeSettings(user, "menu.remove", `${path}`, (s) => {
    const m = s.menus[menuIndex];
    if (!m) return false;
    const before = m.items.length;
    (m as { items: { url: string }[] }).items = m.items.filter((i) => i.url.split(/[#?]/)[0] !== path);
    return m.items.length !== before;
  });
}

/* ---------- the archive ---------- */

/** Takes a page off the site and out of the Dashboard's list. Nothing is deleted; restorePage brings it back as a draft. */
export async function archivePage(user: CmsUser, slug: string) {
  const repo = await getRepository();
  const doc = await getPageDoc(slug);
  if (doc.draft.path === "/") throw new CmsError("The homepage cannot be archived");
  doc.published = null;
  doc.publishedAt = null;
  doc.publishedBy = null;
  doc.archived = true;
  await repo.savePage(doc);
  await audit(user, "page.archive", slug);
  invalidateSite();
}

export async function restorePage(user: CmsUser, slug: string) {
  const repo = await getRepository();
  const doc = await getPageDoc(slug);
  doc.archived = false;
  await repo.savePage(doc);
  await audit(user, "page.restore", slug);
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
  const type = await getType(repo, collection);
  if (!type || type.kind !== "collection") throw new CmsError(`No collection named ${collection}`);
  const r = schemaFor(type.fields).safeParse(fields);
  if (!r.success) throw new CmsError("The record has errors", r.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`));
  const existing = id ? await repo.getRecord(collection, id) : null;
  const all = await repo.listRecords(collection);
  // The record keeps what the CMS itself holds on it; every field of the type comes from the form, so a field
  // emptied there leaves the record (a biography or a photograph can be taken away again).
  const kept: Record<string, unknown> = { ...(existing ?? {}) };
  for (const f of type.fields) delete kept[f.name];
  const record: CollectionRecord = {
    ...kept,
    ...(r.data as Record<string, unknown>),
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

/* ---------- settings (the `site` singleton) ---------- */

export async function saveSettings(user: CmsUser, settings: SiteSettings) {
  const repo = await getRepository();
  const type = await getType(repo, "site");
  if (type) {
    const r = schemaFor(type.fields).safeParse(settings);
    if (!r.success) throw new CmsError("The settings have errors", r.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`));
  }
  await repo.saveSettings({ ...settings, id: "site", updatedAt: new Date().toISOString(), updatedBy: user.email });
  await audit(user, "settings.save", "site");
  invalidateSite();
}

/** A singleton's value: the site settings today; any singleton type an administrator adds is kept as a record. */
export async function getSingleton(name: string): Promise<Record<string, unknown>> {
  const repo = await getRepository();
  if (name === "site") {
    const s = await repo.getSettings();
    if (!s) return {};
    const { id: _id, updatedAt: _u, updatedBy: _b, ...rest } = s;
    return rest;
  }
  const r = await repo.getRecord(name, name);
  if (!r) return {};
  const { id: _id, collection: _c, order: _o, active: _a, updatedAt: _u, updatedBy: _b, ...rest } = r;
  return rest;
}

export async function saveSingleton(user: CmsUser, name: string, value: Record<string, unknown>) {
  const repo = await getRepository();
  const type = await getType(repo, name);
  if (!type || type.kind !== "singleton") throw new CmsError(`No singleton named ${name}`);
  if (name === "site") return saveSettings(user, value as unknown as SiteSettings);
  const r = schemaFor(type.fields).safeParse(value);
  if (!r.success) throw new CmsError("The record has errors", r.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`));
  await repo.saveRecord({ ...(r.data as Record<string, unknown>), id: name, collection: name, order: 0, active: true, updatedAt: new Date().toISOString(), updatedBy: user.email });
  await audit(user, "record.save", `${name}/${name}`);
  invalidateSite();
}

/* ---------- object types ---------- */

export async function saveType(user: CmsUser, type: ObjectType) {
  const repo = await getRepository();
  const previous = (await getTypes(repo)).find((t) => t.name === type.name);
  if (previous?.kind && previous.kind !== type.kind) throw new CmsError("A type's kind (collection or singleton) cannot change");
  const issues = validateType(type, previous);
  if (issues.length) throw new CmsError("The type has errors", issues);
  await repo.saveType({ ...type, id: type.name, builtIn: previous?.builtIn ?? type.builtIn, updatedAt: new Date().toISOString(), updatedBy: user.email });
  await audit(user, previous ? "type.save" : "type.create", type.name);
  invalidateSite();
}

export async function deleteType(user: CmsUser, name: string) {
  const repo = await getRepository();
  const type = (await getTypes(repo)).find((t) => t.name === name);
  if (!type) return;
  if (type.builtIn) throw new CmsError("Built-in types cannot be deleted; remove their records instead");
  const records = await repo.listRecords(name);
  if (records.length) throw new CmsError(`${name} still holds ${records.length} record${records.length === 1 ? "" : "s"}`);
  await repo.deleteType(name);
  await audit(user, "type.delete", name);
  invalidateSite();
}

/* ---------- media ---------- */

export async function uploadMedia(user: CmsUser, file: File, alt: string, opts: { replace?: string; decorative?: boolean; provisional?: boolean } = {}) {
  if (!file.size) throw new CmsError("Choose an image or video file");
  const video = isVideo(file.name);
  if (!video && !alt.trim() && !opts.decorative) throw new CmsError("Alt text is required on every image (empty only when it is decorative)");
  const repo = await getRepository();
  const store = await getMediaStore();
  const input = Buffer.from(await file.arrayBuffer());
  const processed = await processMedia(input, file.name);
  const converted = processed.contentType === "image/webp";
  const path = opts.replace ?? mediaPathFor(file.name, converted);
  if (!opts.replace && (await repo.getMedia(path))) throw new CmsError(`A file named ${path} already exists; choose another file name or replace it`);
  if (opts.replace && isVideo(opts.replace) !== video) throw new CmsError("A video can only be replaced by a video, and an image by an image");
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
    decorative: video || !!opts.decorative,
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
  // a field that holds the path, or a text that shows the image: ![alt](images/name.jpg)
  const mentions = (v: unknown): boolean =>
    typeof v === "string" ? v === id || v.includes(`](${id})`) || v.includes(`](/${id})`) : !!v && typeof v === "object" && Object.values(v).some(mentions);
  for (const p of await repo.listPages()) {
    if (mentions(p.draft.blocks)) uses.push(`page ${p.id} (draft)`);
    if (p.published && mentions(p.published.blocks)) uses.push(`page ${p.id} (published)`);
  }
  for (const t of await getTypes(repo)) {
    if (t.kind !== "collection") continue;
    for (const r of await repo.listRecords(t.name)) if (mentions(r)) uses.push(`${t.name}/${r.id}`);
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
