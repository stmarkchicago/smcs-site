/**
 * Every page, in a real browser: it loads without errors, every asset it asks for exists,
 * the three fonts come from the site's own storage, and the page reads fully with scripts off.
 */
import { test, expect, type Page } from "@playwright/test";
import site from "../data/seed/site.json" with { type: "json" };

const pages = site.pages as { slug: string; path: string; title: string }[];

async function collectProblems(page: Page) {
  const errors: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(`console: ${m.text()}`);
  });
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  page.on("response", (r) => {
    if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`);
  });
  return errors;
}

for (const p of pages) {
  test(`${p.slug} loads cleanly`, async ({ page }) => {
    const problems = await collectProblems(page);
    const res = await page.goto(p.path);
    expect(res?.status()).toBe(200);
    await expect(page.locator("h1").first()).toBeVisible();
    await expect(page).toHaveTitle(p.path === "/" ? /^St\. Mark Christian School - / : / - St\. Mark Christian School$/);
    await page.waitForLoadState("networkidle");
    expect(problems).toEqual([]);
  });
}

test("the three fonts load from the site's own storage", async ({ page }) => {
  const fontRequests: string[] = [];
  page.on("request", (r) => {
    if (r.resourceType() === "font") fontRequests.push(r.url());
  });
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  const loaded = await page.evaluate(async () => {
    await document.fonts.ready;
    return {
      cormorant: document.fonts.check("italic 42px 'Cormorant Garamond'"),
      eb: document.fonts.check("19px 'EB Garamond'"),
      source: document.fonts.check("600 14px 'Source Sans 3'"),
    };
  });
  expect(loaded).toEqual({ cormorant: true, eb: true, source: true });
  expect(fontRequests.length).toBeGreaterThan(0);
  for (const url of fontRequests) expect(url).toMatch(/^http:\/\/127\.0\.0\.1:3000\/fonts\//);
});

test.describe("without scripts", () => {
  test.use({ javaScriptEnabled: false });

  test("the homepage reads fully and the menus open natively", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("h1")).toHaveText("Ancient Christianity Forming the Whole Child");
    await expect(page.getByText("Choosing a school is choosing the people")).toBeVisible();
    // the header is solid (not transparent over the hero) and the menus are native disclosure lists
    const about = page.locator(".nav-group").first();
    await about.locator("summary").click();
    await expect(about).toHaveAttribute("open", "");
    await expect(about.getByRole("link", { name: "Statement of Faith" })).toBeVisible();
    // every stage of the programs stepper is in the document
    await expect(page.locator(".stage-panel")).toHaveCount(5);
    await expect(page.locator("#stage-5 h3")).toHaveText("Middle School");
  });

  test("the FAQ answers open natively", async ({ page }) => {
    await page.goto("/admissions/faqs");
    const item = page.locator(".faq-item").first();
    await item.locator("summary").click();
    await expect(item).toHaveAttribute("open", "");
    await expect(item.locator(".faq-answer")).toBeVisible();
  });
});
