/**
 * Content importer: builds data/site.json from the school's design package.
 *
 *   npm run content:import
 *
 * Sources (the "effective package"): the V6 design package, with the files of Addendum 1
 * laid over it (the addendum replaces ten content files, ten mockups and one image).
 * The content files are the text of record and are imported exactly; the review aids
 * (captions, mockup notes) are kept in the data so the CMS can hold them, and the renderer
 * leaves them out of the published page.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { BLOCK_SPECS, BlockSchema, type Block } from "../app/schema/blocks.generated";
import { parseContentFile, flag } from "./lib/content-parser";
import { imageSize } from "./lib/image-size";
import settingsSeed from "./seed/settings.json" with { type: "json" };
import squarespace from "./seed/redirects-squarespace.json" with { type: "json" };

/** The settings, with every Squarespace address redirecting to its new page (punch list §5). */
const settings = { ...settingsSeed, redirects: [...settingsSeed.redirects, ...squarespace.redirects] };

const ROOT = resolve(import.meta.dirname, "..");
const PKG = resolve(ROOT, "Documentation/261005-SMCS-V6-Design-Package/SMCS-V6-Design-Package");
const ADD = resolve(ROOT, "Documentation/261009-SMCS-V6-Package-Addendum-1/SMCS-V6-Package-Addendum-1");
const OUT_DATA = resolve(ROOT, "data/seed/site.json");

/** Images the addendum withdrew; they are not copied and no page may use them. */
const WITHDRAWN = new Set(["our-approach-pillars-placeholder.png", "staff-greeson-chelsea.jpg"]);

export interface PageRecord {
  slug: string;
  path: string;
  section: string;
  title: string;
  description: string;
  scriptureNotice: string;
  headerStyle: "bar" | "pill";
  blocks: Block[];
}

function effectiveContentFiles(): Map<string, string> {
  const files = new Map<string, string>();
  for (const f of readdirSync(join(PKG, "content"))) if (f.endsWith(".md")) files.set(f, join(PKG, "content", f));
  for (const f of readdirSync(join(ADD, "content"))) if (f.endsWith(".md")) files.set(f, join(ADD, "content", f));
  return files;
}

function pathFor(slug: string): { path: string; section: string } {
  if (slug === "home") return { path: "/", section: "" };
  if (slug === "privacy-policy") return { path: "/privacy-policy", section: "" };
  for (const menu of settings.menus) {
    for (const item of menu.items) {
      if (item.url.endsWith("/" + slug)) return { path: item.url, section: menu.label };
    }
  }
  throw new Error(`page "${slug}" is not in the site menus (Part 5 page map)`);
}

/** Convert the parsed strings to the field types the inventory names. */
function typeFields(blockType: string, raw: Record<string, string>, scope: "fields" | "items", warnings: string[], where: string) {
  const spec = BLOCK_SPECS[blockType];
  const specs = scope === "fields" ? spec.fields : (spec.items?.fields ?? []);
  const known = new Map(specs.map((f) => [f.name, f]));
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(raw)) {
    const f = known.get(k);
    if (!f) {
      warnings.push(`${where}: field "${k}" is not in the inventory for ${blockType} (${scope}); kept as text`);
      out[k] = v;
      continue;
    }
    switch (f.type) {
      case "flag":
        out[k] = flag(v);
        break;
      case "int":
        out[k] = Number(v);
        break;
      case "list":
        out[k] = v.split(" · ").map((s) => s.trim());
        break;
      default:
        out[k] = v;
    }
  }
  return out;
}

/** The front matter names a version (nkjv); the notice wording is held once in the settings. */
function resolveNotice(key: string | undefined, file: string): string {
  if (!key) return "";
  const notices = settings.scriptureNotices as Record<string, string>;
  const text = notices[key.toLowerCase()];
  if (!text) throw new Error(`${file}: scripture_notice "${key}" has no wording in the settings`);
  return text;
}

/** Which page block seeds which collection (directive §13.2). */
const BINDINGS: { slug: string; type: string; source: string; match?: (fields: Record<string, unknown>) => boolean }[] = [
  { slug: "faculty-staff", type: "staff-grid", source: "staff" },
  { slug: "home", type: "partnering", source: "testimonials" },
  { slug: "news-stories", type: "card-list", source: "news" },
  { slug: "events-calendar", type: "card-list", source: "events" },
  { slug: "voices", type: "card-list", source: "voices" },
];

function extractCollections(pages: PageRecord[]) {
  const collections: Record<string, Record<string, unknown>[]> = { news: [], events: [], voices: [], staff: [], testimonials: [] };
  for (const b of BINDINGS) {
    const page = pages.find((p) => p.slug === b.slug);
    if (!page) continue;
    for (const block of page.blocks) {
      if (block.type !== b.type) continue;
      const items = (block.items ?? []) as Record<string, unknown>[];
      items.forEach((it, i) => {
        const record: Record<string, unknown> = { id: `${b.source}-${i + 1}`, ...it };
        const metaSample = typeof it.meta === "string" && /^SAMPLE ENTRY/.test(it.meta);
        if (metaSample) record.sample = true;
        if (b.source === "events" || b.source === "news" || b.source === "voices") {
          const line = /^\*([^*]+)\*/.exec(String(it.body ?? ""));
          if (line) record.category = line[1].split(" · ")[0].trim();
        }
        collections[b.source].push(record);
      });
      (block.fields as Record<string, unknown>).source = b.source;
      (block as { items: unknown[] }).items = [];
    }
  }
  return collections;
}

function run() {
  const warnings: string[] = [];
  const pages: PageRecord[] = [];

  for (const [file, full] of [...effectiveContentFiles()].sort()) {
    const parsed = parseContentFile(readFileSync(full, "utf8"), file);
    const slug = parsed.frontmatter.slug ?? basename(file, ".md");
    const { path, section } = pathFor(slug);
    const blocks: Block[] = [];
    parsed.blocks.forEach((b, idx) => {
      const where = `${file} block ${idx + 1} (${b.type}, line ${b.line})`;
      if (!BLOCK_SPECS[b.type]) throw new Error(`${where}: block type is not in the inventory`);
      const candidate = {
        type: b.type,
        fields: typeFields(b.type, b.fields, "fields", warnings, where),
        items: b.items.map((it) => typeFields(b.type, it, "items", warnings, where)),
      };
      const result = BlockSchema.safeParse(candidate);
      if (!result.success) {
        throw new Error(`${where}: ${result.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ")}`);
      }
      blocks.push(result.data);
    });
    pages.push({
      slug,
      path,
      section,
      title: parsed.frontmatter.title,
      description: parsed.frontmatter.description ?? "",
      scriptureNotice: resolveNotice(parsed.frontmatter.scripture_notice, file),
      headerStyle: parsed.frontmatter.header_style === "pill" ? "pill" : "bar",
      blocks,
    });
  }

  // Images: the package's, less the withdrawn ones, plus the addendum's (sizes only; the
  // seeder copies the files into the media store).
  const images: Record<string, { width: number; height: number }> = {};
  const measure = (dir: string) => {
    if (!existsSync(dir)) return;
    for (const f of readdirSync(dir)) {
      if (WITHDRAWN.has(f)) continue;
      const size = imageSize(join(dir, f));
      if (size) images["images/" + f] = size;
    }
  };
  measure(join(PKG, "mockups/images"));
  measure(join(ADD, "images"));

  // Collections: the roster, the testimonials and the sample entries move out of their blocks
  // into collection records; the block keeps `source` and renders the records as its items.
  const collections = extractCollections(pages);

  // Every image a page refers to must exist.
  const refs = new Set<string>();
  const collect = (v: unknown) => {
    if (typeof v === "string" && /^images\//.test(v)) refs.add(v);
    else if (v && typeof v === "object") Object.values(v).forEach(collect);
  };
  pages.forEach((p) => collect(p.blocks));
  for (const r of refs) {
    if (WITHDRAWN.has(basename(r))) throw new Error(`a page still uses the withdrawn image ${r}`);
    if (!images[r]) throw new Error(`missing image ${r}`);
  }

  const site = { settings, pages, images, collections };
  mkdirSync(resolve(ROOT, "data"), { recursive: true });
  writeFileSync(OUT_DATA, JSON.stringify(site, null, 2) + "\n");

  console.log(
    `pages: ${pages.length} · blocks: ${pages.reduce((n, p) => n + p.blocks.length, 0)} · images: ${Object.keys(images).length} · records: ${Object.values(collections).reduce((n, r) => n + r.length, 0)}`,
  );
  if (warnings.length) {
    console.log(`warnings: ${warnings.length}`);
    for (const w of [...new Set(warnings.map((w) => w.replace(/^.*?: /, "")))]) console.log("  - " + w);
  }
}

run();
