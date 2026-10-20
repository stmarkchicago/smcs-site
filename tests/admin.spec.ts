/**
 * The CMS in a real browser, with the development sign-in: editing a block, previewing the
 * draft, the CONFIRM publish gate, publishing, collections, settings and the image library.
 * The test server runs on a seeded copy of the content (tests/setup/mockups.ts).
 */
import { test, expect, type Page } from "@playwright/test";
import { resolve } from "node:path";

const ROOT = resolve(import.meta.dirname, "..");

async function signIn(page: Page, role: "admin" | "editor" = "admin", name = "Test Editor") {
  await page.goto("/admin/login");
  await page.fill("#name", name);
  await page.selectOption("#role", role);
  await page.click("button.primary");
  await expect(page).toHaveURL(/\/admin$/);
}

test("the CMS requires sign-in and the dashboard lists every page", async ({ page }) => {
  const res = await page.goto("/admin");
  expect(res?.url()).toMatch(/\/admin\/login\?next=%2Fadmin$/);
  await signIn(page);
  await expect(page.locator("h1")).toHaveText("Dashboard");
  await expect(page.locator("tbody tr")).toHaveCount(25 + (await page.locator("h2:has-text('Recent changes') + table tbody tr").count()));
  await expect(page.getByRole("link", { name: "Frequently Asked Questions" })).toBeVisible();
});

test("editing a block changes the preview, publishing changes the live page", async ({ page, request }) => {
  await signIn(page);
  await page.goto("/admin/pages/statement-of-faith");
  await page.getByRole("link", { name: "hero-page" }).first().click();
  await expect(page.locator("h1")).toHaveText("Block 1: hero-page");
  const sub = page.locator("#f-subheadline");
  const original = await sub.inputValue();
  await sub.fill("A test sub-headline from the CMS");
  await page.getByRole("button", { name: "Save to the draft" }).click();
  await expect(page.locator(".notice.ok")).toContainText("Saved");

  // the draft preview shows it; the live page does not yet
  const preview = await request.get("/preview/statement-of-faith", { headers: { cookie: await cookieHeader(page) } });
  expect(await preview.text()).toContain("A test sub-headline from the CMS");
  const live1 = await (await request.get("/about/statement-of-faith")).text();
  expect(live1).not.toContain("A test sub-headline from the CMS");
  expect(live1).toContain(original.slice(0, 30));

  await page.goto("/admin/pages/statement-of-faith");
  await expect(page.locator(".badge", { hasText: "draft changes" })).toBeVisible();
  await page.getByRole("button", { name: "Publish", exact: true }).click();
  await expect(page.locator(".notice.ok")).toContainText("Published");
  const live2 = await (await request.get("/about/statement-of-faith")).text();
  expect(live2).toContain("A test sub-headline from the CMS");

  // put it back
  await page.goto("/admin/pages/statement-of-faith/blocks/0");
  await page.locator("#f-subheadline").fill(original);
  await page.getByRole("button", { name: "Save and return to the page" }).click();
  await page.getByRole("button", { name: "Publish", exact: true }).click();
  await expect(page.locator(".notice.ok")).toContainText("Published");
});

test("a page with open CONFIRM marks cannot be published by an editor; an administrator can override", async ({ page }) => {
  await signIn(page, "editor", "Plain Editor");
  await page.goto("/admin/pages/events-calendar");
  await expect(page.locator(".notice", { hasText: "open CONFIRM mark" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Publish", exact: true })).toBeDisabled();
  await expect(page.getByRole("button", { name: /Publish over/ })).toHaveCount(0);
  await page.request.post("/admin/logout");
  await signIn(page, "admin", "Site Admin");
  await page.goto("/admin/pages/events-calendar");
  await expect(page.getByRole("button", { name: /Publish over \d+ open CONFIRM/ })).toBeVisible();
});

test("the block editor rejects a block that fails the inventory's rules", async ({ page }) => {
  await signIn(page);
  await page.goto("/admin/pages/apply/blocks/0");
  await page.locator("#f-title").fill("");
  await page.getByRole("button", { name: "Save to the draft" }).click();
  await expect(page.locator(".notice.error")).toContainText("not saved");
  await expect(page.locator(".notice.error li").first()).toContainText("fields.title");
});

test("a staff record added in the collection appears on the Faculty & Staff page at once", async ({ page, request }) => {
  await signIn(page);
  await page.goto("/admin/collections/staff");
  await expect(page.locator("tbody tr")).toHaveCount(18);
  await page.getByRole("link", { name: "Add a person" }).click();
  await page.locator("#f-name").fill("Test Teacher");
  await page.locator("#f-role").fill("Test Role");
  await page.locator("#f-group").selectOption("Support Staff");
  await page.locator("#f-photo").fill("images/staff-walley-robert.jpg");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.locator(".notice.ok")).toContainText("Test Teacher");
  const live = await (await request.get("/about/faculty-staff")).text();
  expect(live).toContain("Test Teacher");
  expect(live).toContain("Portrait of Test Teacher.");
  // hide it again
  const row = page.locator("tbody tr", { hasText: "Test Teacher" });
  await row.getByRole("button", { name: "Hide" }).click();
  await expect(page.locator("tbody tr", { hasText: "Test Teacher" }).locator(".badge", { hasText: "hidden" })).toBeVisible();
  const live2 = await (await request.get("/about/faculty-staff")).text();
  expect(live2).not.toContain("Test Teacher");
  page.on("dialog", (d) => d.accept());
  await page.locator("tbody tr", { hasText: "Test Teacher" }).getByRole("button", { name: "Delete" }).click();
  await expect(page.locator("tbody tr")).toHaveCount(18);
});

test("the caption switch in the settings shows and hides the provisional captions", async ({ page, request }) => {
  await signIn(page);
  await page.goto("/admin/settings");
  await page.locator('input[name="showProvisionalCaptions"]').check();
  await page.getByRole("button", { name: "Save settings" }).click();
  await expect(page.locator(".notice.ok")).toContainText("Settings saved");
  expect(await (await request.get("/")).text()).toContain('class="prov"');
  await page.locator('input[name="showProvisionalCaptions"]').uncheck();
  await page.getByRole("button", { name: "Save settings" }).click();
  await expect(page.locator(".notice.ok")).toContainText("Settings saved");
  expect(await (await request.get("/")).text()).not.toContain('class="prov"');
});

test("the settings reject a FACTS address that carries a session query", async ({ page }) => {
  await signIn(page);
  await page.goto("/admin/settings");
  const field = page.locator('input[name="facts.inquiryForm"]');
  const good = await field.inputValue();
  await field.fill(good + "&sessionId=abc");
  await page.getByRole("button", { name: "Save settings" }).click();
  await expect(page.locator(".notice.error")).toContainText("without the session query");
});

test("an upload needs alt text, lands in the library, is served from the site, and cannot be deleted while in use", async ({ page, request }) => {
  await signIn(page);
  await page.goto("/admin/media");
  const file = resolve(ROOT, "Documentation/261005-SMCS-V6-Design-Package/SMCS-V6-Design-Package/mockups/images/photo-reading-chair.jpg");
  await page.locator("#file").setInputFiles(file);
  await page.getByRole("button", { name: "Upload" }).click();
  await expect(page.locator(".notice.error")).toContainText("Alt text is required");
  await page.locator("#file").setInputFiles(file);
  await page.locator("#alt").fill("A reading chair, uploaded in a test");
  await page.getByRole("button", { name: "Upload" }).click();
  await expect(page.locator(".notice.ok")).toContainText("Uploaded images/photo-reading-chair.webp");
  const served = await request.get("/images/photo-reading-chair.webp");
  expect(served.status()).toBe(200);
  expect(served.headers()["content-type"]).toBe("image/webp");
  // the seeded original, in use on a page, cannot be deleted
  await page.goto("/admin/media/photo-reading-chair.jpg");
  await expect(page.getByRole("button", { name: /Delete/ })).toBeDisabled();
  // the test upload, unused, can
  await page.goto("/admin/media/photo-reading-chair.webp");
  page.on("dialog", (d) => d.accept());
  await page.getByRole("button", { name: /Delete/ }).click();
  await expect(page).toHaveURL(/\/admin\/media\?message=Deleted/);
  expect((await request.get("/images/photo-reading-chair.webp")).status()).toBe(404);
});

async function cookieHeader(page: Page): Promise<string> {
  const cookies = await page.context().cookies();
  return cookies.map((c) => `${c.name}=${c.value}`).join("; ");
}
