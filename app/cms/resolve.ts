/**
 * Collection binding: a block with `source: <collection>` takes its items from the
 * collection's records (staff, testimonials, news, events, voices) instead of the page,
 * so the roster, the quotations and the entries are held once (directive §13.2).
 */
import type { Block } from "~/schema/blocks.generated";
import type { Page } from "~/lib/types";
import type { CollectionName, CollectionRecord, PublishedSite } from "./types";

const SYSTEM = new Set(["id", "collection", "order", "active", "updatedAt", "updatedBy", "sample", "permission_on_file", "featured", "category", "date", "bio", "author", "author_title", "author_photo", "calendar_label"]);

/** A record as the block item: every field the record carries, less the CMS's own. */
function toItem(record: CollectionRecord): Record<string, unknown> {
  const item: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(record)) if (!SYSTEM.has(k) && v !== undefined && v !== "") item[k] = v;
  return item;
}

export function resolveBlock(block: Block, collections: PublishedSite["collections"]): Block {
  const fields = block.fields as { source?: string; category?: string; limit?: number };
  const source = fields.source as CollectionName | "" | undefined;
  if (!source) return block;
  let records = collections[source] ?? [];
  if (fields.category) records = records.filter((r) => r.category === fields.category);
  if (fields.limit) records = records.slice(0, fields.limit);
  return { ...block, items: records.map((r) => toItem(r)) } as Block;
}

export function resolvePage(page: Page, collections: PublishedSite["collections"]): Page {
  return { ...page, blocks: page.blocks.map((b) => resolveBlock(b, collections)) };
}
