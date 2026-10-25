/**
 * Visual check at four widths, under reduced motion. Two modes, chosen by VISUAL_MODE or, without it,
 * by the seed's default theme:
 *   mockup (the classical theme): every page is compared pixel by pixel with the school's mockup of it;
 *     tools/out/screenshots/<slug>-<width>-{site,mockup,diff}.png; fails above 1.5%.
 *   vendor: every page is photographed for review (tools/out/screenshots/<slug>-<width>-site.png) and
 *     must not scroll sideways.
 * The test CMS (re-seeded by globalSetup on every run) is switched to the theme the mode needs.
 */
import { test, expect } from "@playwright/test";
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { PNG } from "pngjs";
import pixelmatch from "pixelmatch";
import site from "../data/seed/site.json" with { type: "json" };
import { MOCKUPS } from "./setup/mockups";

const ROOT = resolve(import.meta.dirname, "..");
const OUT = resolve(ROOT, "tools/out/screenshots");
const WIDTHS = [1440, 1280, 980, 640];
const THRESHOLD = 0.015;
const seedTheme = (site.settings as { theme?: { name?: string } }).theme?.name ?? "vendor";
const COMPARE = process.env.VISUAL_MODE ? process.env.VISUAL_MODE === "mockup" : seedTheme === "classical";
{
  const want = COMPARE ? "classical" : "vendor";
  const settingsPath = resolve(ROOT, process.env.CMS_DATA_DIR ?? "tools/out/cms-test", "settings.json");
  const s = JSON.parse(readFileSync(settingsPath, "utf8"));
  if (s.theme?.name !== want) writeFileSync(settingsPath, JSON.stringify({ ...s, theme: { ...(s.theme ?? {}), name: want } }, null, 2));
}

// The effective mockups folder is built once by tests/setup/mockups.ts (globalSetup).
const mockups = new Map<string, string>();
for (const f of readdirSync(MOCKUPS)) if (f.endsWith(".html")) mockups.set(f, join(MOCKUPS, f));

// The mockups load the fonts from Google; the site self-hosts the same files. The mockup is given
// the site's font files instead, so the comparison needs no network and both sides use one source.
const LOCAL_FONTS = readFileSync(resolve(ROOT, "public/fonts/fonts.css"), "utf8").replace(/url\(\/fonts\//g, "url(http://127.0.0.1:3000/fonts/");

// Review aids the published page leaves out; hidden on the mockup so the two compare.
const HIDE_REVIEW_AIDS = `.mockup-notes, .prov, .prov-static, .tile-prov { display: none !important; }`;
// The sticky header is pinned at its top-of-page state on both sides, so the capture is deterministic.
const FREEZE_HEADER = `.site-header { position: absolute !important; }`;
const settle = async (p: import("@playwright/test").Page) => {
  await p.addStyleTag({ content: FREEZE_HEADER });
  await p.evaluate(() => {
    // The full-page capture scrolls; the design system's script would turn the header solid on
    // one side or the other. Pin the scroll position the script reads, and reset the header.
    Object.defineProperty(window, "scrollY", { get: () => 0, configurable: true });
    window.scrollTo(0, 0);
    document.querySelector("[data-header]")?.classList.remove("is-solid");
  });
  await p.evaluate(() => document.fonts.ready);
};

const pages = site.pages as { slug: string; path: string }[];
mkdirSync(OUT, { recursive: true });

for (const width of WIDTHS) {
  test.describe(`at ${width}px`, () => {
    test.use({ viewport: { width, height: 900 } });
    for (const p of pages) {
      test(`${p.slug} matches its mockup`, async ({ page, browser }) => {
        await page.emulateMedia({ reducedMotion: "reduce" });
        await page.goto(p.path);
        await page.waitForLoadState("networkidle");
        await settle(page);
        const siteShot = PNG.sync.read(await page.screenshot({ fullPage: true, animations: "disabled" }));
        if (!COMPARE) {
          writeFileSync(join(OUT, `${p.slug}-${width}-site.png`), PNG.sync.write(siteShot));
          const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
          expect(overflow, `${p.slug} at ${width}px scrolls sideways`).toBeLessThanOrEqual(0);
          await expect(page.locator("h1").first()).toBeVisible();
          return;
        }

        const mock = await browser.newPage({ viewport: { width, height: 900 } });
        await mock.emulateMedia({ reducedMotion: "reduce" });
        await mock.route(/fonts\.(googleapis|gstatic)\.com/, (route) => route.abort());
        await mock.goto(pathToFileURL(mockups.get(p.slug + ".html")!).href);
        await mock.addStyleTag({ content: LOCAL_FONTS });
        await mock.addStyleTag({ content: HIDE_REVIEW_AIDS });
        await mock.waitForLoadState("networkidle");
        await settle(mock);
        const mockShot = PNG.sync.read(await mock.screenshot({ fullPage: true, animations: "disabled" }));
        await mock.close();

        const w = Math.max(siteShot.width, mockShot.width);
        const h = Math.max(siteShot.height, mockShot.height);
        const pad = (img: PNG) => {
          if (img.width === w && img.height === h) return img;
          const out = new PNG({ width: w, height: h, fill: true });
          PNG.bitblt(img, out, 0, 0, img.width, img.height, 0, 0);
          return out;
        };
        const a = pad(siteShot), b = pad(mockShot);
        const diff = new PNG({ width: w, height: h });
        const differing = pixelmatch(a.data, b.data, diff.data, w, h, { threshold: 0.1 });
        const share = differing / (w * h);
        writeFileSync(join(OUT, `${p.slug}-${width}-site.png`), PNG.sync.write(a));
        writeFileSync(join(OUT, `${p.slug}-${width}-mockup.png`), PNG.sync.write(b));
        writeFileSync(join(OUT, `${p.slug}-${width}-diff.png`), PNG.sync.write(diff));
        test.info().annotations.push({ type: "differing pixels", description: `${(share * 100).toFixed(2)}% (site ${siteShot.width}x${siteShot.height}, mockup ${mockShot.width}x${mockShot.height})` });
        expect(share, `${p.slug} at ${width}px: ${(share * 100).toFixed(2)}% of pixels differ`).toBeLessThan(THRESHOLD);
      });
    }
  });
}
