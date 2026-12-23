import { beforeEach, describe, expect, it } from "vitest";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { FileRepository } from "~/cms/repository.file";
import { setRepository } from "~/cms/repository";
import { LocalMediaStore, mediaPathFor, processImage, setMediaStore } from "~/cms/media";
import { findConfirms } from "~/cms/confirms";
import { resolveBlock } from "~/cms/resolve";
import { readFields, readItems } from "~/cms/forms";
import { CmsError, createPage, emptyBlock, insertBlock, mediaUsage, moveBlock, publishPage, saveRecord, validateBlock } from "~/cms/service";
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
    await repo.saveSettings({ redirects: [{ from: "/old", to: "/p" }] } as never);
    const issues = async (path: string, title = "T") => createPage(user, { title, path }).then(() => [], (e: CmsError) => e.issues);
    expect(await issues("/Not Valid!")).toEqual(["address: lower-case letters, digits and hyphens, like /community/gala"]);
    expect(await issues("/admin/pages")).toEqual(["address: /admin/pages belongs to the site itself"]);
    expect(await issues("/p")).toEqual(["address: a page already answers at /p"]);
    expect(await issues("/old")).toEqual(["address: a redirect from /old exists (Site settings → Permanent redirects); remove it first"]);
    expect(await issues("/fine", " ")).toEqual(["title: required"]);
    expect(await repo.listPages()).toHaveLength(1);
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
