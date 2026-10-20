/**
 * Collection binding: a block with `source: <collection>` takes its items from the
 * collection's records (staff, testimonials, news, events, voices) instead of the page,
 * so the roster, the quotations and the entries are held once (directive §13.2).
 */
import type { Block } from "~/schema/blocks.generated";
import type { Page } from "~/lib/types";
import type { CollectionName, CollectionRecord, PublishedSite } from "./types";

const ITEM_FIELDS: Record<CollectionName, string[]> = {
  staff: ["group", "name", "role", "photo", "alt", "bio_url"],
  testimonials: ["quote", "attribution"],
  news: ["meta", "title", "body", "photo", "alt", "caption", "link_label", "url"],
  events: ["meta", "title", "body", "link_label", "url"],
  voices: ["meta", "title", "body", "photo", "alt", "caption", "link_label", "url"],
};

function toItem(record: CollectionRecord, collection: CollectionName): Record<string, unknown> {
  const item: Record<string, unknown> = {};
  for (const f of ITEM_FIELDS[collection]) if (record[f] !== undefined && record[f] !== "") item[f] = record[f];
  if (collection === "staff" && !item.alt && record.name) item.alt = `Portrait of ${record.name}.`;
  return item;
}

export function resolveBlock(block: Block, collections: PublishedSite["collections"]): Block {
  const fields = block.fields as { source?: string; category?: string; limit?: number };
  const source = fields.source as CollectionName | "" | undefined;
  if (!source) return block;
  let records = collections[source] ?? [];
  if (fields.category) records = records.filter((r) => r.category === fields.category);
  if (fields.limit) records = records.slice(0, fields.limit);
  return { ...block, items: records.map((r) => toItem(r, source)) } as Block;
}

export function resolvePage(page: Page, collections: PublishedSite["collections"]): Page {
  return { ...page, blocks: page.blocks.map((b) => resolveBlock(b, collections)) };
}
