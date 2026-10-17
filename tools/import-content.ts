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
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { BLOCK_SPECS, BlockSchema, type Block } from "../app/schema/blocks.generated";
import { parseContentFile, flag } from "./lib/content-parser";
import { imageSize } from "./lib/image-size";
import settings from "./seed/settings.json" with { type: "json" };

const ROOT = resolve(import.meta.dirname, "..");
const PKG = resolve(ROOT, "Documentation/261005-SMCS-V6-Design-Package/SMCS-V6-Design-Package");
const ADD = resolve(ROOT, "Documentation/261009-SMCS-V6-Package-Addendum-1/SMCS-V6-Package-Addendum-1");
const OUT_DATA = resolve(ROOT, "data/site.json");
const OUT_IMAGES = resolve(ROOT, "public/images");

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

  // Images: the package's, less the withdrawn ones, plus the addendum's.
  mkdirSync(OUT_IMAGES, { recursive: true });
  const images: Record<string, { width: number; height: number }> = {};
  const copy = (dir: string) => {
    if (!existsSync(dir)) return;
    for (const f of readdirSync(dir)) {
      if (WITHDRAWN.has(f)) continue;
      const src = join(dir, f);
      copyFileSync(src, join(OUT_IMAGES, f));
      const size = imageSize(src);
      if (size) images["images/" + f] = size;
    }
  };
  copy(join(PKG, "mockups/images"));
  copy(join(ADD, "images"));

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

  const site = { settings, pages, images };
  mkdirSync(resolve(ROOT, "data"), { recursive: true });
  writeFileSync(OUT_DATA, JSON.stringify(site, null, 2) + "\n");

  console.log(`pages: ${pages.length} · blocks: ${pages.reduce((n, p) => n + p.blocks.length, 0)} · images: ${Object.keys(images).length}`);
  if (warnings.length) {
    console.log(`warnings: ${warnings.length}`);
    for (const w of [...new Set(warnings.map((w) => w.replace(/^.*?: /, "")))]) console.log("  - " + w);
  }
}

run();
