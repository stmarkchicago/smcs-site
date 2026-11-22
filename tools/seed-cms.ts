/**
 * Seeds the CMS repository and media store from the imported package (data/seed/site.json)
 * and the package's images. Runs only when the repository is empty, or with --force.
 * "Empty" means "holds no settings", so the settings are stored last: a seed that fails part-way
 * leaves the repository empty in that sense, and the next run starts again.
 *
 *   npm run cms:seed            (file repository under data/cms, or Cosmos DB / Blob when configured)
 *   npm run cms:seed -- --force
 */
import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { getRepository } from "../app/cms/repository";
import { contentTypeFor, getMediaStore } from "../app/cms/media";
import { DEFAULT_TYPES } from "../app/cms/objects";
import { imageSize } from "./lib/image-size";
import type { CollectionName, CollectionRecord, MediaDoc, PageDoc } from "../app/cms/types";
import type { Page } from "../app/lib/types";

const ROOT = resolve(import.meta.dirname, "..");
const SEED = resolve(ROOT, "data/seed/site.json");
const PKG_IMAGES = resolve(ROOT, "Documentation/261005-SMCS-V6-Design-Package/SMCS-V6-Design-Package/mockups/images");
const ADD_IMAGES = resolve(ROOT, "Documentation/261009-SMCS-V6-Package-Addendum-1/SMCS-V6-Package-Addendum-1/images");
const WITHDRAWN = new Set(["our-approach-pillars-placeholder.png", "staff-greeson-chelsea.jpg"]);

interface Seed {
  settings: Record<string, unknown>;
  pages: Page[];
  images: Record<string, { width: number; height: number }>;
  collections: Record<CollectionName, Record<string, unknown>[]>;
}

async function main() {
  const force = process.argv.includes("--force");
  const repo = await getRepository();
  if (!(await repo.isEmpty()) && !force) {
    console.log("repository already holds a site; use --force to reseed");
    return;
  }
  const seed = JSON.parse(readFileSync(SEED, "utf8")) as Seed;
  const now = new Date().toISOString();
  const by = "seed";

  for (const t of DEFAULT_TYPES) await repo.saveType({ ...t, updatedAt: now, updatedBy: by });
  for (const page of seed.pages) {
    const doc: PageDoc = { id: page.slug, draft: page, published: page, draftUpdatedAt: now, draftUpdatedBy: by, publishedAt: now, publishedBy: by };
    await repo.savePage(doc);
  }
  for (const [name, records] of Object.entries(seed.collections)) {
    for (const [i, r] of records.entries()) {
      const record: CollectionRecord = { ...r, id: (r.id as string) ?? `${name}-${i + 1}`, collection: name as CollectionName, order: i, active: true, updatedAt: now, updatedBy: by };
      await repo.saveRecord(record);
    }
  }

  const store = await getMediaStore();
  let count = 0;
  for (const dir of [PKG_IMAGES, ADD_IMAGES]) {
    if (!existsSync(dir)) continue;
    for (const f of (await import("node:fs")).readdirSync(dir)) {
      if (WITHDRAWN.has(f)) continue;
      const path = "images/" + f;
      const bytes = readFileSync(join(dir, f));
      await store.put(path, bytes, contentTypeFor(f));
      const size = imageSize(join(dir, f)) ?? { width: 0, height: 0 };
      const doc: MediaDoc = {
        id: path,
        alt: "",
        decorative: /^cross-/.test(f),
        width: size.width,
        height: size.height,
        contentType: contentTypeFor(f),
        bytes: bytes.length,
        variants: {},
        uploadedAt: now,
        uploadedBy: by,
        provisional: /^(hero-|stage-|tile-|photo-|band-)/.test(f),
      };
      await repo.saveMedia(doc);
      count++;
    }
  }
  await repo.saveSettings({ ...(seed.settings as object), id: "site", updatedAt: now, updatedBy: by } as never);
  console.log(`seeded ${DEFAULT_TYPES.length} types, ${seed.pages.length} pages, ${Object.values(seed.collections).reduce((n, r) => n + r.length, 0)} records, ${count} images`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
