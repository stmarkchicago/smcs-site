/**
 * Fidelity check: the server's HTML for every page against the school's mockup of that page.
 *
 *   npm run check:fidelity            (server at http://localhost:3000)
 *   BASE=http://localhost:5173 npm run check:fidelity
 *
 * The mockups are the layout reference and the content files the text of record, so after the
 * review aids are removed (mockup notes, provisional captions, noindex) and the mockup's relative
 * addresses are mapped to production addresses, the two documents should have the same body.
 * Differences are written to tools/out/fidelity/<slug>.diff.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parse, HTMLElement, Node, TextNode } from "node-html-parser";
import site from "../data/seed/site.json" with { type: "json" };

const ROOT = resolve(import.meta.dirname, "..");
const PKG = resolve(ROOT, "Documentation/261005-SMCS-V6-Design-Package/SMCS-V6-Design-Package/mockups");
const ADD = resolve(ROOT, "Documentation/261009-SMCS-V6-Package-Addendum-1/SMCS-V6-Package-Addendum-1/mockups");
const OUT = resolve(ROOT, "tools/out/fidelity");
const BASE = process.env.BASE ?? "http://localhost:3000";

const slugToPath = new Map(site.pages.map((p) => [p.slug, p.path]));

/** Mockup addresses are "<slug>.html[#anchor]"; production addresses come from the page map. */
function mapHref(href: string): string {
  const m = /^([a-z0-9-]+)\.html(#.*)?$/.exec(href);
  if (!m) return href;
  const path = slugToPath.get(m[1]);
  return path ? path + (m[2] ?? "") : href;
}

const VOID = new Set(["img", "br", "hr", "input", "meta", "link", "path", "rect", "circle"]);

function serialize(node: Node, depth: number, out: string[], mode: "mockup" | "site") {
  if (node instanceof TextNode) {
    const t = node.text.replace(/\s+/g, " ").trim();
    if (t) out.push("  ".repeat(depth) + JSON.stringify(t));
    return;
  }
  if (!(node instanceof HTMLElement)) return;
  const tag = node.rawTagName?.toLowerCase();
  if (!tag) {
    node.childNodes.forEach((c) => serialize(c, depth, out, mode));
    return;
  }
  if (tag === "script" || tag === "style") return;
  const cls = (node.getAttribute("class") ?? "").split(/\s+/).filter(Boolean);
  // Review aids the published page leaves out (punch list §4).
  if (cls.includes("mockup-notes") || cls.includes("prov") || cls.includes("prov-static") || cls.includes("tile-prov")) return;
  // Markup only the vendor theme shows (hidden by the base stylesheet); the mockups are the classical design.
  if (cls.includes("vendor-only")) return;
  const attrs: Record<string, string> = {};
  for (const [key, v] of Object.entries(node.attributes)) {
    const k = key.toLowerCase();
    // The form link opens in a new tab on the site, by request; the mockup's link does not.
    if (mode === "site" && tag === "a" && (k === "target" || k === "rel") && node.closest(".form-frame")) continue;
    let val = v;
    if (mode === "mockup") {
      if (k === "href") val = mapHref(val);
      if (k === "src" && val.startsWith("images/")) val = "/" + val;
    }
    if (k === "class") {
      val = val.split(/\s+/).filter(Boolean).join(" ");
      if (!val) continue;
    }
    if (k === "style") val = val.replace(/\s*:\s*/g, ":").replace(/\s*;\s*/g, ";").replace(/;$/, "").trim();
    attrs[k] = val;
  }
  const attrStr = Object.keys(attrs)
    .sort()
    .map((k) => (attrs[k] === "" ? k : `${k}=${JSON.stringify(attrs[k])}`))
    .join(" ");
  out.push("  ".repeat(depth) + `<${tag}${attrStr ? " " + attrStr : ""}>`);
  if (!VOID.has(tag)) node.childNodes.forEach((c) => serialize(c, depth + 1, out, mode));
}

function canonical(html: string, mode: "mockup" | "site"): { body: string[]; title: string; description: string } {
  const root = parse(html, { comment: false });
  const body = root.querySelector("body");
  const out: string[] = [];
  if (body) {
    const cls = (body.getAttribute("class") ?? "").split(/\s+/).filter(Boolean).sort().join(" ");
    out.push(`<body${cls ? ` class="${cls}"` : ""}>`);
    body.childNodes.forEach((c) => serialize(c, 1, out, mode));
  }
  const title = root.querySelector("title")?.text.trim() ?? "";
  const description = root.querySelector('meta[name="description"]')?.getAttribute("content") ?? "";
  return { body: out, title, description };
}

/** A small line diff (longest common subsequence) good enough for reports. */
function diff(a: string[], b: string[]): string[] {
  const n = a.length, m = b.length;
  const dp: Uint16Array[] = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--) dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const out: string[] = [];
  let i = 0, j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) {
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) out.push(`- ${a[i++]}`);
    else out.push(`+ ${b[j++]}`);
  }
  while (i < n) out.push(`- ${a[i++]}`);
  while (j < m) out.push(`+ ${b[j++]}`);
  return out;
}

async function main() {
  mkdirSync(OUT, { recursive: true });
  const mockups = new Map<string, string>();
  for (const f of readdirSync(PKG)) if (f.endsWith(".html")) mockups.set(f, join(PKG, f));
  if (existsSync(ADD)) for (const f of readdirSync(ADD)) if (f.endsWith(".html")) mockups.set(f, join(ADD, f));

  let identical = 0;
  const report: string[] = [];
  for (const page of site.pages) {
    const file = mockups.get(page.slug + ".html");
    if (!file) {
      report.push(`${page.slug}: no mockup`);
      continue;
    }
    const res = await fetch(BASE + page.path);
    const html = await res.text();
    const a = canonical(readFileSync(file, "utf8"), "mockup");
    const b = canonical(html, "site");
    const d = diff(a.body, b.body);
    const head: string[] = [];
    if (a.title !== b.title) head.push(`title: mockup ${JSON.stringify(a.title)} / site ${JSON.stringify(b.title)}`);
    if (a.description !== b.description) head.push(`description differs`);
    if (d.length === 0 && head.length === 0) {
      identical++;
      report.push(`${page.slug}: identical (${a.body.length} lines)`);
    } else {
      writeFileSync(join(OUT, page.slug + ".diff"), [...head, ...d].join("\n") + "\n");
      report.push(`${page.slug}: ${d.length} differing lines${head.length ? ", " + head.join("; ") : ""}`);
    }
  }
  console.log(report.join("\n"));
  console.log(`\n${identical} of ${site.pages.length} pages identical to their mockups (minus review aids)`);
  process.exitCode = identical === site.pages.length ? 0 : 1;
}

main().catch((e) => {
  console.error(e);
  process.exit(2);
});
