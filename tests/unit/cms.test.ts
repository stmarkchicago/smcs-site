import { beforeEach, describe, expect, it } from "vitest";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { FileRepository } from "~/cms/repository.file";
import { readPublishedSite, setRepository } from "~/cms/repository";
import seedSettings from "../../tools/seed/settings.json" with { type: "json" };
import { LocalMediaStore, mediaPathFor, processImage, setMediaStore } from "~/cms/media";
import { findConfirms } from "~/cms/confirms";
import { resolveBlock } from "~/cms/resolve";
import { readFields, readItems } from "~/cms/forms";
import { CmsError, addPageToMenu, archivePage, createPage, emptyBlock, insertBlock, mediaUsage, moveBlock, pageMenus, publishPage, removePageFromMenu, restorePage, savePageDetails, saveRecord, saveSettings, saveType, unpublishPage, validateBlock } from "~/cms/service";
import { matchRedirect } from "~/lib/site.server";
import { DEFAULT_TYPES, withBuiltInFields } from "~/cms/objects";
import { roleFor } from "~/cms/auth.server";
import type { CmsUser, PageDoc } from "~/cms/types";
import type { Page } from "~/lib/types";
import { BLOCK_SPECS } from "~/schema/blocks.generated";

const user: CmsUser = { id: "t", name: "Tester", email: "tester@example.org", role: "editor" };
const admin: CmsUser = { ...user, role: "admin" };

function page(blocks: Page["blocks"]): Page {
  return { slug: "p", path: "/p", section: "", title: "P", description: "", scriptureNotice: "", headerStyle: "bar", blocks };
}
const prose = (body: string) => ({ type: "prose", fields: { body }, items: [] }) as Page["blocks"][number];

let dir: string;
let repo: FileRepository;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "smcs-cms-"));
  repo = new FileRepository(dir);
  setRepository(repo);
  setMediaStore(new LocalMediaStore(join(dir, "media")));
  return () => rmSync(dir, { recursive: true, force: true });
});

async function seedPage(blocks: Page["blocks"]) {
  const doc: PageDoc = { id: "p", draft: page(blocks), published: null, draftUpdatedAt: "", draftUpdatedBy: "", publishedAt: null, publishedBy: null };
  await repo.savePage(doc);
  return doc;
}

describe("CONFIRM marks", () => {
  it("finds every mark outside mockup notes", () => {
    const p = page([
      { type: "prose", fields: { body: "a [[CONFIRM: x]] b", mockup_note: "[[CONFIRM: ignored]]" }, items: [] } as never,
      { type: "faq", fields: {}, items: [{ question: "q", answer: "[[CONFIRM: y]]" }] } as never,
    ]);
    expect(findConfirms(p).map((c) => c.text)).toEqual(["[[CONFIRM: x]]", "[[CONFIRM: y]]"]);
  });
});

describe("publishing", () => {
  it("is blocked for an editor while marks are open, and an administrator can override", async () => {
    await seedPage([prose("still [[CONFIRM: a fact]]")]);
    await expect(publishPage(user, "p")).rejects.toBeInstanceOf(CmsError);
    expect((await repo.getPage("p"))!.published).toBeNull();
    await publishPage(admin, "p", true);
    expect((await repo.getPage("p"))!.published?.blocks).toHaveLength(1);
    expect((await repo.listAudit(5))[0].action).toBe("page.publish.force");
  });
  it("copies the draft so later edits do not leak into the published page", async () => {
    await seedPage([prose("one")]);
    await publishPage(user, "p");
    await insertBlock(user, "p", 0, "cta-inline");
    const doc = (await repo.getPage("p"))!;
    expect(doc.draft.blocks).toHaveLength(2);
    expect(doc.published!.blocks).toHaveLength(1);
  });
});

describe("blocks", () => {
  it("moves blocks and inserts a block with the inventory's defaults", async () => {
    await seedPage([prose("a"), prose("b")]);
    await moveBlock(user, "p", 1, "up");
    expect((await repo.getPage("p"))!.draft.blocks.map((b) => (b.fields as { body: string }).body)).toEqual(["b", "a"]);
    const b = emptyBlock("cards-3");
    expect(b.items).toHaveLength(3);
    expect((b.fields as { background: string }).background).toBe("parchment");
  });
  it("validates against the inventory", () => {
    expect(validateBlock({ type: "hero-page", fields: {}, items: [] }).ok).toBe(false);
    expect(validateBlock({ type: "hero-page", fields: { title: "T" }, items: [] }).ok).toBe(true);
    expect(validateBlock({ type: "no-such-block", fields: {}, items: [] }).ok).toBe(false);
  });
});

describe("collections", () => {
  it("binds records into a block's items in order, skipping inactive ones", async () => {
    const a = await saveRecord(user, "staff", null, { name: "A", role: "r", group: "Elementary" });
    await saveRecord(user, "staff", null, { name: "B", role: "r", group: "Elementary" });
    expect(a.order).toBe(0);
    const records = (await repo.listRecords("staff")).filter((r) => r.active);
    const block = resolveBlock({ type: "staff-grid", fields: { source: "staff" }, items: [] } as never, { staff: records, news: [], events: [], voices: [], testimonials: [] });
    expect(block.items!.map((i) => (i as { name: string }).name)).toEqual(["A", "B"]);
    // the CMS's own fields stay out of the item; the staff-grid block supplies the default alt text
    expect(Object.keys(block.items![0])).toEqual(["name", "role", "group"]);
  });
  it("rejects a record missing a required field", async () => {
    await expect(saveRecord(user, "staff", null, { role: "r" })).rejects.toBeInstanceOf(CmsError);
  });
  it("carries a biography into the staff card, and drops a field that is emptied on a later save", async () => {
    const a = await saveRecord(user, "staff", null, { name: "A", role: "r", bio: "Her story.", photo: "images/a.jpg" });
    const none = { news: [], events: [], voices: [], testimonials: [] };
    const bound = (records: typeof a[]) => resolveBlock({ type: "staff-grid", fields: { source: "staff" }, items: [] } as never, { staff: records, ...none }).items![0];
    expect(bound([a])).toEqual({ name: "A", role: "r", photo: "images/a.jpg", bio: "Her story." });
    const b = await saveRecord(user, "staff", a.id, { name: "A", role: "r" });
    expect(b.id).toBe(a.id);
    expect(b.order).toBe(a.order);
    expect(bound([b])).toEqual({ name: "A", role: "r" });
  });
});

describe("content types", () => {
  it("gives a stored built-in type the fields a newer build defines, in place, and changes nothing else", () => {
    const news = DEFAULT_TYPES.find((t) => t.name === "news")!;
    const stored = { ...news, label: "Our News", fields: [...news.fields.filter((f) => f.name !== "photo_whole"), { name: "extra", type: "text" as const }] };
    const custom = { ...news, id: "clubs", name: "clubs", builtIn: false, fields: [{ name: "title", type: "text" as const }] };
    const [merged, untouched] = withBuiltInFields([stored, custom]);
    const names = merged.fields.map((f) => f.name);
    expect(names.indexOf("photo_whole")).toBe(names.indexOf("photo") + 1);
    expect(names).toHaveLength(news.fields.length + 1);
    expect(names.at(-1)).toBe("extra");
    expect(merged.label).toBe("Our News");
    expect(untouched).toBe(custom);
    expect(withBuiltInFields([news])[0]).toBe(news);
  });
  it("does not bring back a field an administrator removed", async () => {
    const news = DEFAULT_TYPES.find((t) => t.name === "news")!;
    // a field the type has had since the first seed: gone from the stored type, it stays gone
    const trimmed = { ...news, fields: news.fields.filter((f) => f.name !== "caption") };
    expect(withBuiltInFields([trimmed])[0]).toBe(trimmed);
    // a later-added field: saving the type without it records that it was offered
    await saveType(admin, { ...news, fields: news.fields.filter((f) => f.name !== "photo_whole") });
    const stored = (await repo.listTypes()).find((t) => t.name === "news")!;
    expect(stored.offered).toEqual(["photo_whole"]);
    expect(withBuiltInFields([stored])[0].fields.map((f) => f.name)).not.toContain("photo_whole");
  });
});

describe("new pages", () => {
  it("creates a draft that opens with the page hero and is not published", async () => {
    await seedPage([prose("one")]);
    const slug = await createPage(user, { title: " Spring Gala ", path: "Community/Gala/", section: "Community", description: "An evening." });
    expect(slug).toBe("gala");
    const doc = (await repo.getPage("gala"))!;
    expect(doc.published).toBeNull();
    expect(doc.draft).toMatchObject({ slug: "gala", path: "/community/gala", section: "Community", title: "Spring Gala", description: "An evening.", headerStyle: "bar" });
    expect(doc.draft.blocks).toHaveLength(1);
    expect(doc.draft.blocks[0]).toMatchObject({ type: "hero-page", fields: { title: "Spring Gala" } });
    expect((await repo.listAudit(1))[0]).toMatchObject({ action: "page.create", target: "gala", detail: "/community/gala" });
    // a second page whose last word is taken is named by its whole address
    expect(await createPage(user, { title: "Parish Gala", path: "/parish/gala" })).toBe("parish-gala");
  });
  it("refuses an address that is malformed, reserved, taken or redirected", async () => {
    await seedPage([prose("one")]);
    await repo.saveSettings({ redirects: [{ from: "/old", to: "/p" }, { from: "/monthly/*", to: "/p" }] } as never);
    const issues = async (path: string, title = "T") => createPage(user, { title, path }).then(() => [], (e: CmsError) => e.issues);
    expect(await issues("/Not Valid!")).toEqual(["address: lower-case letters, digits and hyphens, like /community/gala"]);
    expect(await issues("/admin/pages")).toEqual(["address: /admin/pages belongs to the site itself"]);
    expect(await issues("/p")).toEqual(["address: a page already answers at /p"]);
    expect(await issues("/old")).toEqual(["address: a redirect from /old exists (Site settings → Permanent redirects); remove it first"]);
    // a redirect that ends in /* covers the address itself and everything beneath it
    expect(await issues("/monthly/december")).toEqual(["address: a redirect from /monthly/* exists (Site settings → Permanent redirects); remove it first"]);
    expect(await issues("/monthly")).toEqual(["address: a redirect from /monthly/* exists (Site settings → Permanent redirects); remove it first"]);
    expect(await issues("/monthly-news", " ")).toEqual(["title: required"]);
    expect(await issues("/fine", " ")).toEqual(["title: required"]);
    expect(await repo.listPages()).toHaveLength(1);
  });
});

describe("a page's address, menus and archive", () => {
  const details = (path: string) => ({ title: "P", description: "", headerStyle: "bar" as const, scriptureNotice: "", path });
  const menuLinks = async () => (await readPublishedSite(repo))!.settings.menus.map((m) => m.items.map((i) => i.url));
  beforeEach(async () => {
    await repo.saveSettings(structuredClone(seedSettings) as never);
    await seedPage([prose("one")]);
  });

  it("moves a published page when it is published again: the old address redirects and its links follow", async () => {
    await publishPage(user, "p");
    await addPageToMenu(user, "p", 0, "The page");
    const s = (await repo.getSettings())!;
    s.footer.families.push({ label: "Anchor", url: "/p#part" });
    await repo.saveSettings(s);
    expect(await savePageDetails(user, "p", details("/About/Moved/"))).toEqual({ moved: true, published: true });
    // nothing has moved yet: the live page, its menu link and the redirects are as they were
    expect((await repo.getPage("p"))!.published!.path).toBe("/p");
    expect((await repo.getSettings())!.redirects.some((r) => r.from === "/p")).toBe(false);
    await publishPage(user, "p");
    const after = (await repo.getSettings())!;
    expect((await repo.getPage("p"))!.published!.path).toBe("/about/moved");
    expect(after.redirects.at(-1)).toEqual({ from: "/p", to: "/about/moved" });
    expect(after.menus[0].items.at(-1)).toEqual({ label: "The page", url: "/about/moved" });
    expect(after.footer.families.at(-1)).toEqual({ label: "Anchor", url: "/about/moved#part" });
    // and back again: its own trail does not stand in the way, and is cleared
    await savePageDetails(user, "p", details("/p"));
    await publishPage(user, "p");
    const back = (await repo.getSettings())!.redirects.filter((r) => r.from === "/p" || r.from === "/about/moved");
    expect(back).toEqual([{ from: "/about/moved", to: "/p" }]);
  });
  it("refuses an address another page or someone else's redirect holds, and leaves the homepage where it is", async () => {
    await createPage(user, { title: "Other", path: "/other" });
    const s = (await repo.getSettings())!;
    s.redirects.push({ from: "/taken", to: "/elsewhere" });
    await repo.saveSettings(s);
    await expect(savePageDetails(user, "p", details("/other"))).rejects.toMatchObject({ issues: ["address: a page already answers at /other"] });
    await expect(savePageDetails(user, "p", details("/taken"))).rejects.toBeInstanceOf(CmsError);
    await expect(savePageDetails(user, "p", details("/admin/x"))).rejects.toBeInstanceOf(CmsError);
    await repo.savePage({ id: "home", draft: { ...page([prose("h")]), slug: "home", path: "/" }, published: null, draftUpdatedAt: "", draftUpdatedBy: "", publishedAt: null, publishedBy: null });
    await savePageDetails(user, "home", details("/not-home"));
    expect((await repo.getPage("home"))!.draft.path).toBe("/");
  });
  it("puts a page in a menu; the link shows on the site only while the page is published", async () => {
    expect((await pageMenus("p")).map((m) => m.has)).toEqual([false, false, false, false, false]);
    expect(await addPageToMenu(user, "p", 4, "")).toBe("Community");
    expect((await pageMenus("p"))[4]).toEqual({ index: 4, label: "Community", has: true });
    await expect(addPageToMenu(user, "p", 4, "again")).rejects.toBeInstanceOf(CmsError);
    expect((await repo.getSettings())!.menus[4].items.at(-1)).toEqual({ label: "P", url: "/p" });
    expect((await menuLinks())[4]).not.toContain("/p"); // a draft: the public menu leaves it out
    await publishPage(user, "p");
    expect((await menuLinks())[4].at(-1)).toBe("/p");
    // a page never published takes its menu entry along when its address changes
    await createPage(user, { title: "New", path: "/new" });
    await addPageToMenu(user, "new", 0, "New page");
    await savePageDetails(user, "new", { ...details("/newer"), title: "New" });
    expect((await repo.getSettings())!.menus[0].items.at(-1)).toEqual({ label: "New page", url: "/newer" });
    await removePageFromMenu(user, "p", 4);
    expect((await pageMenus("p"))[4].has).toBe(false);
  });
  it("archives a page off the site and restores it as a draft", async () => {
    await publishPage(user, "p");
    await addPageToMenu(user, "p", 4, "The page");
    await archivePage(user, "p");
    let doc = (await repo.getPage("p"))!;
    expect([doc.archived, doc.published]).toEqual([true, null]);
    expect((await readPublishedSite(repo))!.pages).toHaveLength(0);
    expect((await menuLinks())[4]).not.toContain("/p");
    await restorePage(user, "p");
    doc = (await repo.getPage("p"))!;
    expect([doc.archived, doc.published]).toEqual([false, null]);
    await publishPage(user, "p");
    expect((await menuLinks())[4].at(-1)).toBe("/p"); // its place in the menu was kept
    expect((await repo.listAudit(10)).map((a) => a.action)).toEqual(expect.arrayContaining(["page.archive", "page.restore"]));
  });
  it("takes its menu link along when it is taken down with a change of address pending, and redirects when it returns", async () => {
    await publishPage(user, "p");
    await addPageToMenu(user, "p", 4, "The page");
    await savePageDetails(user, "p", details("/q"));
    await unpublishPage(user, "p");
    expect((await repo.getPage("p"))!.lastPath).toBe("/p");
    expect((await repo.getSettings())!.menus[4].items.at(-1)).toEqual({ label: "The page", url: "/q" });
    expect((await menuLinks()).flat()).not.toEqual(expect.arrayContaining(["/p"]));
    expect((await menuLinks()).flat()).not.toEqual(expect.arrayContaining(["/q"]));
    expect((await pageMenus("p"))[4].has).toBe(true); // an editor still sees the entry, and can remove it
    await publishPage(user, "p");
    expect((await menuLinks())[4].at(-1)).toBe("/q");
    expect(matchRedirect((await repo.getSettings())!.redirects, "/p")).toBe("/q");
    expect((await repo.getPage("p"))!.lastPath).toBeUndefined();
  });
  it("returns to an address it had before after an archive: the old trail goes and the address answers", async () => {
    await publishPage(user, "p");
    await savePageDetails(user, "p", details("/b"));
    await publishPage(user, "p");
    await archivePage(user, "p");
    await restorePage(user, "p");
    await savePageDetails(user, "p", details("/p"));
    await publishPage(user, "p");
    const redirects = (await repo.getSettings())!.redirects;
    expect(matchRedirect(redirects, "/p")).toBeUndefined();
    expect(matchRedirect(redirects, "/b")).toBe("/p");
    expect((await readPublishedSite(repo))!.pages.map((x) => x.path)).toEqual(["/p"]);
  });
  it("does not redirect from an old address another page has taken since", async () => {
    await savePageDetails(user, "p", details("/first"));
    await publishPage(user, "p");
    await unpublishPage(user, "p");
    await savePageDetails(user, "p", details("/q"));
    await createPage(user, { title: "Other", path: "/first" });
    await publishPage(user, "p");
    expect(matchRedirect((await repo.getSettings())!.redirects, "/first")).toBeUndefined();
  });
  it("refuses to publish a page a redirect would hide", async () => {
    const s = (await repo.getSettings())!;
    s.redirects.push({ from: "/p", to: "/elsewhere" });
    await repo.saveSettings(s);
    await expect(publishPage(admin, "p", true)).rejects.toThrow(/the redirect from \/p /);
    expect((await repo.getPage("p"))!.published).toBeNull();
    s.redirects.pop();
    s.redirects.push({ from: "/p/*", to: "/elsewhere" });
    await repo.saveSettings(s);
    await expect(publishPage(user, "p")).rejects.toThrow(/the redirect from \/p\/\* /);
  });
  it("refuses a save of the site settings from a form that has gone stale", async () => {
    const { id: _i, updatedAt: opened = "", updatedBy: _b, ...form } = (await repo.getSettings())!;
    await addPageToMenu(user, "p", 4, "The page"); // an editor changes a menu while the form is open
    await expect(saveSettings(admin, form as never, opened)).rejects.toThrow(/Nothing was saved/);
    const now = (await repo.getSettings())!;
    expect(now.menus[4].items.at(-1)).toEqual({ label: "The page", url: "/p" });
    const { id: _i2, updatedAt: fresh, updatedBy: _b2, ...again } = now;
    await saveSettings(admin, again as never, fresh);
    expect((await repo.getSettings())!.updatedBy).toBe(admin.email);
  });
});

describe("image use", () => {
  it("finds an image in a field and an image written into a text", async () => {
    await seedPage([prose("See ![a class](/images/in-text.jpg)."), { type: "hero-page", fields: { title: "T", photo: "images/hero.jpg" }, items: [] } as never]);
    expect(await mediaUsage("images/in-text.jpg")).toEqual(["page p (draft)"]);
    expect(await mediaUsage("images/hero.jpg")).toEqual(["page p (draft)"]);
    expect(await mediaUsage("images/unused.jpg")).toEqual([]);
  });
});

describe("forms", () => {
  it("reads typed fields and items back from a form", () => {
    const form = new FormData();
    form.set("f.heading", " H ");
    form.set("f.background", "ivory");
    form.set("f.dropcap", "yes");
    form.set("i.0.question", "Q?");
    form.set("i.0.answer", "A\r\nB");
    const spec = BLOCK_SPECS["faq"];
    expect(readFields(form, "f.", spec.fields)).toEqual({ heading: "H", background: "ivory" });
    expect(readItems(form, 1, spec.items!.fields)).toEqual([{ question: "Q?", answer: "A\nB" }]);
  });
});

describe("roles", () => {
  it("maps Entra claims and the CMS_ADMINS list to roles", () => {
    process.env.CMS_ADMINS = "boss@school.org";
    expect(roleFor("boss@school.org", {})).toBe("admin");
    expect(roleFor("x@school.org", { roles: ["Editor"] })).toBe("editor");
    expect(roleFor("x@school.org", {})).toBeNull();
    process.env.ENTRA_ALLOW_ALL_USERS = "true";
    expect(roleFor("x@school.org", {})).toBe("editor");
    delete process.env.ENTRA_ALLOW_ALL_USERS;
    delete process.env.CMS_ADMINS;
  });
});

describe("media", () => {
  it("names uploads safely and converts photographs to WebP with variants", async () => {
    expect(mediaPathFor("My Photo (1).JPG", true)).toBe("images/my-photo-1.webp");
    expect(mediaPathFor("crest.png", false)).toBe("images/crest.png");
    const { default: sharp } = await import("sharp");
    const jpeg = await sharp({ create: { width: 3000, height: 1500, channels: 3, background: "#123eab" } }).jpeg().toBuffer();
    const out = await processImage(jpeg, "wide.jpg");
    expect(out.contentType).toBe("image/webp");
    expect(out.variants.map((v) => v.width)).toEqual([2400, 1400, 1200]);
    const png = await sharp({ create: { width: 300, height: 300, channels: 4, background: "#00000000" } }).png().toBuffer();
    const kept = await processImage(png, "seal.png");
    expect(kept.contentType).toBe("image/png");
    expect(kept.variants).toEqual([]);
  });
});

describe("videos", () => {
  it("stores a clip as uploaded under videos/ and keeps images under images/", async () => {
    const { isVideo, processMedia } = await import("~/cms/media");
    expect(isVideo("clip.MP4")).toBe(true);
    expect(isVideo("photo.jpg")).toBe(false);
    expect(mediaPathFor("Morning Clip.mp4", false)).toBe("videos/morning-clip.mp4");
    const bytes = Buffer.from("not really a video");
    const out = await processMedia(bytes, "clip.webm");
    expect(out.contentType).toBe("video/webm");
    expect(out.bytes).toBe(bytes);
    expect(out.variants).toEqual([]);
  });
});

describe("Cosmos DB item ids", () => {
  it("escapes the characters Cosmos DB refuses in an id and restores them", async () => {
    const { plainId, storedId } = await import("~/cms/repository.cosmos");
    for (const id of ["images/hero-home.jpg", "videos/a b/c.mp4", "what?#now", "back\slash", "tilde~2F", "our-approach", "site"]) {
      expect(storedId(id)).not.toMatch(/[/\?#]/);
      expect(plainId(storedId(id))).toBe(id);
    }
    expect(storedId("images/hero-home.jpg")).toBe("images~2Fhero-home.jpg");
    expect(storedId("our-approach")).toBe("our-approach");
  });
});
