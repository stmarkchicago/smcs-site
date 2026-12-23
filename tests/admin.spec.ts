/**
 * The CMS in a real browser, with the development sign-in: editing a block, previewing the
 * draft, the CONFIRM publish gate, publishing, collections, settings and the image library.
 * The test server runs on a seeded copy of the content (tests/setup/mockups.ts).
 */
import { test, expect, type Page } from "@playwright/test";
import { readFileSync, writeFileSync } from "node:fs";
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
  await page.getByRole("button", { name: "Save", exact: true }).click();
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
  await expect(page).toHaveURL(/\/admin\/objects\/site\/site$/);
  await page.locator('input[name="f.showProvisionalCaptions"]').check();
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.locator(".notice.ok")).toContainText("Saved and live");
  expect(await (await request.get("/")).text()).toContain('class="prov"');
  await page.locator('input[name="f.showProvisionalCaptions"]').uncheck();
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.locator(".notice.ok")).toContainText("Saved and live");
  expect(await (await request.get("/")).text()).not.toContain('class="prov"');
});

test("a save of the settings from a form that went stale is refused", async ({ page, context }) => {
  await signIn(page);
  await page.goto("/admin/settings");
  await page.waitForLoadState("networkidle");
  // meanwhile, in another tab, a page is put in a menu
  const other = await context.newPage();
  await other.goto("/admin/pages/faqs");
  await other.waitForLoadState("networkidle");
  await other.locator("#menu-label").fill("Stale form test");
  await other.getByRole("button", { name: "Add to the menu" }).click();
  await expect(other.locator(".notice.ok")).toContainText("Added to the");
  const menu = /Added to the (.+) menu/.exec((await other.locator(".notice.ok").textContent()) ?? "")![1];
  try {
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page.locator(".notice.error")).toContainText("Nothing was saved");
  } finally {
    // the entry the stale form would have erased is still there, and comes out again
    await other.getByRole("button", { name: `Remove from ${menu}` }).click();
    await expect(other.locator(".notice.ok")).toContainText("Removed from the menu");
  }
  await page.goto("/admin/settings");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.locator(".notice.ok")).toContainText("Saved and live");
});

test("the settings reject a FACTS address that carries a session query", async ({ page }) => {
  await signIn(page);
  await page.goto("/admin/settings");
  const field = page.locator('input[name="f.facts.inquiryForm"]');
  const good = await field.inputValue();
  await field.fill(good + "&sessionId=abc");
  await page.getByRole("button", { name: "Save", exact: true }).click();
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

test("an administrator can add a content type, add a field to a built-in type, and a locked field cannot be removed", async ({ page }) => {
  await signIn(page);
  await page.goto("/admin/types");
  await page.locator("#name").fill("clubs");
  await page.locator("#label").fill("Clubs");
  await page.locator("#singular").fill("club");
  await page.getByRole("button", { name: "Create" }).click();
  await expect(page).toHaveURL(/\/admin\/types\/clubs$/);
  // add a field, save, and the collection appears in the navigation with the new field on its form
  await page.getByRole("button", { name: "Add a field" }).click();
  await page.locator('input[name="field.1.name"]').fill("day");
  await page.locator('select[name="field.1.type"]').selectOption("text");
  await page.getByRole("button", { name: "Save the type" }).click();
  await expect(page.locator(".notice.ok")).toContainText("Saved");
  await page.goto("/admin/objects/clubs/new");
  await expect(page.locator("#f-day")).toBeVisible();
  await page.locator("#f-title").fill("Chess");
  await page.locator("#f-day").fill("Tuesdays");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.locator(".notice.ok")).toContainText('club "Chess" saved');
  // the site type keeps the fields the pages read
  await page.goto("/admin/types/site");
  await expect(page.locator('input[name="field.0.name"]')).toHaveAttribute("readonly", "");
  await expect(page.locator("fieldset").first().getByRole("button", { name: "Remove" })).toBeDisabled();
  // clean up: the record, then the type
  await page.goto("/admin/objects/clubs");
  page.on("dialog", (d) => d.accept());
  await page.locator("tbody tr", { hasText: "Chess" }).getByRole("button", { name: "Delete" }).click();
  await page.goto("/admin/types/clubs");
  await page.getByRole("button", { name: /Delete this type/ }).click();
  await expect(page).toHaveURL(/\/admin\/types\?message=Type\+deleted/);
});

test("a biography on a staff record opens in place on the Faculty & Staff page, and can be taken away again", async ({ page, request }) => {
  await signIn(page);
  const setBio = async (text: string) => {
    await page.goto("/admin/collections/staff");
    await page.getByRole("link", { name: "Mary Guirguis" }).click();
    // the form's script must be running before the field is typed into, or it puts the stored text back
    await page.waitForLoadState("networkidle");
    await page.locator("#f-bio").fill(text);
    await expect(page.locator("#f-bio")).toHaveValue(text);
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page.locator(".notice.ok")).toContainText("Mary Guirguis");
  };
  await setBio("Mary has led the school since it opened.\n\nShe teaches Latin.");
  await page.goto("/about/faculty-staff");
  const card = page.locator(".staff-card", { hasText: "Mary Guirguis" });
  await expect(card.locator(".bio-text")).toBeHidden();
  await card.locator("summary").click();
  await expect(card.locator(".bio-text")).toBeVisible();
  await expect(card.locator(".bio-text p")).toHaveText(["Mary has led the school since it opened.", "She teaches Latin."]);
  // the others keep the link to the placeholder address
  await expect(page.locator("a.staff-bio-link")).toHaveCount(17);
  await setBio("");
  // asked for afresh: the browser keeps the page it was served for a minute
  const live = await (await request.get("/about/faculty-staff")).text();
  expect(live).not.toContain('class="staff-bio"');
  expect(live.match(/class="staff-bio-link"/g)).toHaveLength(18);
});

test("an editor adds a page, puts it in a menu, moves it, archives it and restores it", async ({ page, request }) => {
  await signIn(page, "editor");
  await page.locator("#new-title").fill("Test Gala");
  await page.locator("#new-path").fill("/admissions/faqs");
  await page.getByRole("button", { name: "Add the page" }).click();
  await expect(page.locator(".notice.error")).toContainText("a page already answers at /admissions/faqs");
  await page.locator("#new-path").fill("/community/test-gala");
  await page.locator("#new-section").selectOption("Community");
  await page.getByRole("button", { name: "Add the page" }).click();
  await expect(page).toHaveURL(/\/admin\/pages\/test-gala\?/);
  await expect(page.locator(".notice.ok")).toContainText("Page created as a draft");
  expect((await request.get("/community/test-gala")).status()).toBe(404);
  await page.getByRole("button", { name: "Publish", exact: true }).click();
  await expect(page.locator(".notice.ok")).toContainText("Published");
  const live = await request.get("/community/test-gala");
  expect(live.status()).toBe(200);
  const html = await live.text();
  expect(html).toContain('<h1 id="b1-h">Test Gala</h1>');
  expect(html).toContain("<title>Test Gala - St. Mark Christian School</title>");
  expect(await (await request.get("/sitemap.xml")).text()).toContain("/community/test-gala</loc>");
  const navLinks = async () => [...(await (await request.get("/")).text()).matchAll(/<a href="([^"]+)"><span>([^<]+)<\/span>/g)].map((m) => `${m[2]} → ${m[1]}`);

  // into the Community menu, with its own link text (the form's script must be running before a field is typed into)
  await page.waitForLoadState("networkidle");
  await page.locator("#menu").selectOption({ label: "Community" });
  await page.locator("#menu-label").fill("The Test Gala");
  await page.getByRole("button", { name: "Add to the menu" }).click();
  await expect(page.locator(".notice.ok")).toContainText("Added to the Community menu");
  expect(await navLinks()).toContain("The Test Gala → /community/test-gala");

  // a new address: nothing moves until the page is published again, then the old address redirects
  await page.waitForLoadState("networkidle");
  await page.locator("#path").fill("/community/test-gala-night");
  await page.getByRole("button", { name: "Save page details" }).click();
  await expect(page.locator(".notice.ok")).toContainText("The new address takes effect when you publish");
  expect((await request.get("/community/test-gala")).status()).toBe(200);
  await page.getByRole("button", { name: "Publish", exact: true }).click();
  await expect(page.locator(".notice.ok")).toContainText("Published");
  const old = await request.get("/community/test-gala", { maxRedirects: 0 });
  expect([old.status(), old.headers().location]).toEqual([301, "/community/test-gala-night"]);
  expect((await request.get("/community/test-gala-night")).status()).toBe(200);
  expect(await navLinks()).toContain("The Test Gala → /community/test-gala-night");

  // archived: off the site, out of the menu and the list, kept under Archived pages
  page.on("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Archive" }).click();
  await expect(page).toHaveURL(/\/admin\?message=/);
  await expect(page.locator(".notice.ok")).toContainText("Page archived");
  expect((await request.get("/community/test-gala-night")).status()).toBe(404);
  expect((await navLinks()).join()).not.toContain("test-gala");
  const archived = page.locator("table.archived tbody tr", { hasText: "Test Gala" });
  await expect(archived).toHaveCount(1);

  // restored: a draft again, and back in its menu once it is published
  await archived.getByRole("button", { name: "Restore" }).click();
  await expect(page).toHaveURL(/\/admin\/pages\/test-gala\?/);
  await expect(page.locator(".notice.ok")).toContainText("Restored as a draft");
  expect((await request.get("/community/test-gala-night")).status()).toBe(404);
  await page.getByRole("button", { name: "Publish", exact: true }).click();
  await expect(page.locator(".notice.ok")).toContainText("Published");
  expect(await navLinks()).toContain("The Test Gala → /community/test-gala-night");

  // put the test repository back as it was: the page, its menu entry and its redirect
  const dir = resolve(ROOT, process.env.CMS_DATA_DIR ?? "tools/out/cms-test");
  const read = (name: string) => JSON.parse(readFileSync(resolve(dir, name), "utf8"));
  const write = (name: string, value: unknown) => writeFileSync(resolve(dir, name), JSON.stringify(value, null, 2) + "\n");
  write("pages.json", (read("pages.json") as { id: string }[]).filter((p) => p.id !== "test-gala"));
  const settings = read("settings.json") as { menus: { items: { url: string }[] }[]; redirects: { from: string }[] };
  for (const m of settings.menus) m.items = m.items.filter((i) => !i.url.includes("test-gala"));
  settings.redirects = settings.redirects.filter((r) => !r.from.includes("test-gala"));
  write("settings.json", settings);
});

async function cookieHeader(page: Page): Promise<string> {
  const cookies = await page.context().cookies();
  return cookies.map((c) => `${c.name}=${c.value}`).join("; ");
}

test("the homepage hero takes a video from the library, over its photograph", async ({ page, request }) => {
  await signIn(page);
  // a clip in the library (any bytes: nothing decodes it on upload)
  await page.goto("/admin/media");
  await page.locator("#file").setInputFiles({ name: "test-clip.mp4", mimeType: "video/mp4", buffer: Buffer.from("00000020667479706973", "hex") });
  await page.getByRole("button", { name: "Upload" }).click();
  await expect(page.locator(".notice.ok")).toContainText("Uploaded videos/test-clip.mp4");
  const served = await request.get("/videos/test-clip.mp4", { headers: { range: "bytes=0-3" } });
  expect(served.status()).toBe(206);
  expect(served.headers()["content-range"]).toBe("bytes 0-3/10");
  // the hero block's video field
  await page.goto("/admin/pages/home/blocks/0");
  await page.locator("#f-video").fill("videos/test-clip.mp4");
  await page.getByRole("button", { name: "Save and return to the page" }).click();
  await page.getByRole("button", { name: "Publish", exact: true }).click();
  await expect(page.locator(".notice.ok")).toContainText("Published");
  const html = await (await request.get("/")).text();
  expect(html).toContain('<video class="bg-video"');
  expect(html).toContain('data-src="/videos/test-clip.mp4"');
  expect(html).toContain('poster="/images/hero-home.jpg"');
  // without motion the photograph stands alone
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator("video.bg-video")).toBeHidden();
  expect(await page.locator("video.bg-video").getAttribute("src")).toBeNull();
  // put it back and remove the clip (refused while in use, then allowed)
  await page.goto("/admin/media/test-clip.mp4");
  await expect(page.getByRole("button", { name: /Delete/ })).toBeDisabled();
  await page.goto("/admin/pages/home/blocks/0");
  await page.locator("#f-video").fill("");
  await page.getByRole("button", { name: "Save and return to the page" }).click();
  await page.getByRole("button", { name: "Publish", exact: true }).click();
  await expect(page.locator(".notice.ok")).toContainText("Published");
  await page.goto("/admin/media/test-clip.mp4");
  page.on("dialog", (d) => d.accept());
  await page.getByRole("button", { name: /Delete/ }).click();
  await expect(page).toHaveURL(/\/admin\/media\?message=Deleted/);
});

test("the block editor shows a live preview that follows the form and outlines the field being edited", async ({ page }) => {
  await signIn(page);
  await page.goto("/admin/pages/statement-of-faith/blocks/0");
  await expect(page.locator("h1")).toHaveText("Block 1: hero-page");
  const frame = page.frameLocator('iframe[title="Live preview of the draft page"]');
  await expect(frame.locator("main > *").first()).toBeVisible();
  await expect(page.locator("[data-live-status]")).toHaveText(/Preview matches the draft/);
  // the block alone: no header, no footer, and the site's own button styling (not the CMS's)
  await expect(frame.locator(".site-header")).toHaveCount(0);
  await expect(frame.locator(".site-footer")).toHaveCount(0);
  await expect(frame.locator("main > *")).toHaveCount(1);
  // typing changes the frame without saving
  const sub = page.locator("#f-subheadline");
  await sub.fill("A live sub-headline, unsaved");
  await expect(frame.locator("main > *").first()).toContainText("A live sub-headline, unsaved");
  await expect(page.locator("[data-live-status]")).toHaveText(/Preview matches the form/);
  // the element that renders the focused field is outlined
  await expect(frame.locator(".live-hit")).toContainText("A live sub-headline, unsaved");
  // nothing was saved: the editor reloaded shows the stored value
  await page.reload();
  await expect(page.locator("#f-subheadline")).not.toHaveValue("A live sub-headline, unsaved");
  // the phone view narrows the frame
  await page.getByRole("button", { name: "Phone" }).click();
  await expect(page.locator('iframe[title="Live preview of the draft page"]')).toHaveAttribute("style", /width: 390px/);
  // the page editor shows the whole draft page, header and footer included, with the site's buttons
  await page.goto("/admin/pages/statement-of-faith");
  const whole = page.frameLocator('iframe[title="Live preview of the draft page"]');
  await expect(whole.locator(".site-header")).toHaveCount(1);
  await expect(whole.locator("main > *").nth(1)).toBeVisible();
  const inquire = whole.locator(".site-header .btn-inquire").first();
  await expect(inquire).toHaveCSS("border-radius", /999px|9999px|50%/);
});
