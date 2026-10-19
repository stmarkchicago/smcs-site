/**
 * The directive's checking script (§2.1, §2.2): on every page of the sitemap, every element with its
 * own text is measured against the first opaque background behind it, and any pair under WCAG 2.2 AA
 * (4.5:1, or 3:1 for large text) fails the check. Under the classical theme every colour painted as
 * text or ground must also be one of the directive's eight.
 *
 * Text over a photograph (the heroes, the header before scrolling, the closing band's veil) cannot be
 * measured against a flat colour; it is listed, not measured, and the visual tests cover it.
 *
 * The check runs against the running server (BASE) and audits both themes: it switches the theme in
 * the file repository at CMS_DATA_DIR (the test CMS, SITE_CACHE_TTL_MS=0) and restores it afterwards.
 * Pass THEMES=classical to audit one.
 */
import { chromium } from "playwright";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const BASE = process.env.BASE ?? "http://localhost:3000";
const DATA_DIR = process.env.CMS_DATA_DIR ?? "tools/out/cms-test";
const THEMES = (process.env.THEMES ?? "classical,vendor").split(",").map((s) => s.trim()).filter(Boolean);

// Part 2: the eight colours.
const PALETTE = new Set(["#0b2a6f", "#123eab", "#c8a64e", "#efeeea", "#fcfbf7", "#26303d", "#d8d2c4", "#7a1f2b"]);

type Row = {
  kind: "fail" | "pass" | "image";
  sel: string;
  text: string;
  fg: string;
  bg?: string;
  ratio?: number;
  size?: number;
  need?: number;
  composite?: boolean;
  page?: string;
};

// The page-side audit, as plain JavaScript (a function would be rewritten by the TypeScript loader).
const AUDIT = String.raw`(() => {
  const parse = (c) => {
    const m = c.match(/rgba?\(([^)]+)\)/);
    if (!m) return null;
    const [r, g, b, a = 1] = m[1].split(",").map((s) => parseFloat(s));
    return { r, g, b, a };
  };
  const lum = ({ r, g, b }) => {
    const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const hex = ({ r, g, b }) => "#" + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
  const blend = (fg, bg) => ({ r: fg.r * fg.a + bg.r * (1 - fg.a), g: fg.g * fg.a + bg.g * (1 - fg.a), b: fg.b * fg.a + bg.b * (1 - fg.a), a: 1 });
  const WHITE = { r: 255, g: 255, b: 255, a: 1 };
  const out = [];
  for (const el of document.querySelectorAll("body *")) {
    if (["SCRIPT", "STYLE", "NOSCRIPT", "SVG", "PATH", "TEMPLATE"].includes(el.tagName)) continue;
    const text = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join("").trim();
    if (!text) continue;
    if (!el.getClientRects().length) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === "hidden" || cs.display === "none") continue;
    let fg = parse(cs.color);
    if (!fg || fg.a === 0) continue;
    const cls = typeof el.className === "string" ? el.className.trim().split(/\s+/).filter(Boolean).slice(0, 2) : [];
    const sel = el.tagName.toLowerCase() + (cls.length ? "." + cls.join(".") : "");
    // Text over a photograph: inside a hero, the header over a hero, or under any background image.
    let node = el;
    let image = !!el.closest(".b-hero-home, .b-hero-page, .closing-band.has-photo, .site-header");
    const layers = [];
    while (!image && node && node !== document.documentElement) {
      const s = getComputedStyle(node);
      if (s.backgroundImage && s.backgroundImage !== "none") { image = true; break; }
      const c = parse(s.backgroundColor);
      if (c && c.a > 0) { layers.push(c); if (c.a >= 1) break; }
      node = node.parentElement;
    }
    if (image) { out.push({ kind: "image", sel, text: text.slice(0, 50), fg: hex(fg) }); continue; }
    if (!layers.length || layers[layers.length - 1].a < 1) {
      const b = parse(getComputedStyle(document.body).backgroundColor);
      layers.push(b && b.a >= 1 ? b : WHITE);
    }
    const composite = layers.some((l) => l.a < 1) || fg.a < 1;
    let bg = layers[layers.length - 1];
    for (let i = layers.length - 2; i >= 0; i--) bg = blend(layers[i], bg);
    if (fg.a < 1) fg = blend(fg, bg);
    const l1 = lum(fg), l2 = lum(bg);
    const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    const size = parseFloat(cs.fontSize);
    const weight = parseInt(cs.fontWeight, 10) || 400;
    const large = size >= 24 || (size >= 18.66 && weight >= 700);
    const need = large ? 3 : 4.5;
    out.push({ kind: ratio < need ? "fail" : "pass", sel, text: text.slice(0, 50), fg: hex(fg), bg: hex(bg), ratio: Math.round(ratio * 100) / 100, size, need, composite });
  }
  return out;
})()`;

const settingsPath = join(DATA_DIR, "settings.json");
const original = readFileSync(settingsPath, "utf8");
const setTheme = (name: string) => {
  const s = JSON.parse(original);
  s.theme = { ...(s.theme ?? {}), name };
  writeFileSync(settingsPath, JSON.stringify(s, null, 2));
};

const sitemap = await (await fetch(BASE + "/sitemap.xml")).text();
const paths = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);

const browser = await chromium.launch();
let failed = false;
try {
  for (const theme of THEMES) {
    setTheme(theme);
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
    const failures = new Map<string, Row>();
    const overImage = new Map<string, Row>();
    const colours = new Map<string, number>();
    let served = "";
    for (const p of paths) {
      await page.goto(BASE + p, { waitUntil: "networkidle" });
      served = (await page.getAttribute("html", "data-theme")) ?? "";
      const rows = (await page.evaluate(AUDIT)) as Row[];
      for (const r of rows) {
        if (r.kind === "image") {
          const k = `${r.sel} ${r.fg}`;
          if (!overImage.has(k)) overImage.set(k, { ...r, page: p });
          continue;
        }
        if (!r.composite) for (const c of [r.fg, r.bg!]) colours.set(c, (colours.get(c) ?? 0) + 1);
        if (r.kind === "fail") {
          const k = `${r.sel}|${r.fg}|${r.bg}|${r.need}`;
          if (!failures.has(k)) failures.set(k, { ...r, page: p });
        }
      }
    }
    await page.close();
    if (served !== theme) {
      console.log(`✗ ${theme}: the server served theme "${served}" (is CMS_DATA_DIR=${DATA_DIR} the server's, with SITE_CACHE_TTL_MS=0?)`);
      failed = true;
      continue;
    }
    const outside = [...colours.keys()].filter((c) => !PALETTE.has(c)).sort();
    const paletteFails = theme === "classical" ? outside : [];
    const ok = failures.size === 0 && paletteFails.length === 0;
    console.log(
      `${ok ? "✓" : "✗"} ${theme}: ${paths.length} pages, ${failures.size} AA failures, ${colours.size} flat colours${theme === "classical" ? `, ${paletteFails.length} outside the palette` : ""}, ${overImage.size} text styles over a photograph (not measured)`,
    );
    for (const f of [...failures.values()].sort((a, b) => a.ratio! - b.ratio!)) console.log(`    ${f.ratio}:1 (needs ${f.need}) ${f.fg} on ${f.bg} ${Math.round(f.size!)}px ${f.sel} "${f.text}" [${f.page}]`);
    for (const c of paletteFails) console.log(`    outside the palette: ${c}`);
    if (!ok) failed = true;
  }
} finally {
  writeFileSync(settingsPath, original);
  await browser.close();
}
process.exit(failed ? 1 : 0);
