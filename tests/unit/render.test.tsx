import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { createCtx, inline, md } from "~/lib/render";
import { renderBlock } from "~/blocks";
import { parseContentFile, flag } from "../../tools/lib/content-parser";
import settings from "../../tools/seed/settings.json" with { type: "json" };

const ctx = (showConfirms = true) =>
  createCtx({ settings, images: {}, showCaptions: false, showConfirms, path: "/", page: { title: "Test", section: "" } });
const html = (nodes: React.ReactNode) => renderToStaticMarkup(<>{nodes}</>);

describe("inline marks", () => {
  it("renders bold, italic and links", () => {
    expect(html(inline("a **b** *c* [d](/e)", ctx()))).toBe('a <strong>b</strong> <em>c</em> <a href="/e">d</a>');
  });
  it("keeps bold inside an italic verse", () => {
    expect(html(inline('*"with all your heart, **and with all your mind**."*', ctx()))).toBe(
      '<em>&quot;with all your heart, <strong>and with all your mind</strong>.&quot;</em>',
    );
  });
  it("keeps year ranges and telephone numbers on one line", () => {
    expect(html(inline("opens in 2027-2028; call (630) 986-1100", ctx()))).toBe(
      'opens in <span class="nowrap">2027-2028</span>; call <span class="nowrap">(630) 986-1100</span>',
    );
  });
  it("numbers CONFIRM marks per page and shares a number between equal texts", () => {
    const c = ctx();
    expect(html(inline("[[CONFIRM: a]] and [[CONFIRM: b]] and [[CONFIRM: a]]", c))).toBe(
      '<span class="confirm" data-confirm="confirm-1">[[CONFIRM: a]]</span> and <span class="confirm" data-confirm="confirm-2">[[CONFIRM: b]]</span> and <span class="confirm" data-confirm="confirm-1">[[CONFIRM: a]]</span>',
    );
  });
});

describe("CONFIRM marks on the public site", () => {
  it("leaves a mark out of a line, and a paragraph, heading or list item that is only a mark out altogether", () => {
    const c = ctx(false);
    expect(html(inline("Academics [[CONFIRM: the date]]", c))).toBe("Academics ");
    expect(html(md("Kept.\n\n[[CONFIRM: a whole paragraph]]\n\n## [[CONFIRM: a heading]]\n\n- one\n- [[CONFIRM: an item]]", c))).toBe("<p>Kept.</p><ul><li>one</li></ul>");
    expect(html(md("[[CONFIRM: a whole paragraph]]", ctx()))).toContain('<span class="confirm"');
  });
  it("leaves out a link whose address is still a mark, and keeps it for the reviewers", () => {
    const block = { type: "staff-grid", fields: { bio_placeholder_url: "[[CONFIRM: a biography]]" }, items: [{ name: "A", role: "r" }] };
    expect(html(renderBlock(block as never, 1, ctx(false), []))).not.toContain("staff-bio-link");
    expect(html(renderBlock(block as never, 1, ctx(), []))).toContain('<a class="staff-bio-link" href="#confirm-1">View Biography ›</a>');
  });
  it("draws no empty introduction and no empty biography where the text is only a mark", () => {
    const block = { type: "staff-grid", fields: { intro: "[[CONFIRM: an introduction]]" }, items: [{ name: "A", role: "r", bio: "[[CONFIRM: a biography]]" }] };
    const hidden = html(renderBlock(block as never, 1, ctx(false), []));
    expect(hidden).not.toContain("section-head");
    expect(hidden).not.toContain("<details");
    const shown = html(renderBlock(block as never, 1, ctx(), []));
    expect(shown).toContain('<div class="intro">');
    expect(shown).toContain('<details class="staff-bio">');
  });
});

describe("paragraph markup", () => {
  it("renders paragraphs, a drop cap, lists and headings", () => {
    const out = html(md("First.\n\nSecond.\n\n- one\n- two\n\n### Sub\n\n## Head", ctx(), { dropcap: true }));
    expect(out).toBe(
      '<p class="dropcap">First.</p><p>Second.</p><ul><li>one</li><li>two</li></ul><h3 class="md-h3">Sub</h3><h2 class="md-h2">Head</h2>',
    );
  });
  it("renders a quotation with its reference as a verse figure", () => {
    expect(html(md('> *"Verse."*\n\n> Book 1:1', ctx()))).toBe(
      '<figure class="verse"><blockquote><p><em>&quot;Verse.&quot;</em></p></blockquote><figcaption class="ref">Book 1:1</figcaption></figure>',
    );
  });
  it("renders a lone quotation as a plain blockquote", () => {
    expect(html(md("> *Quote* - Someone", ctx()))).toBe("<blockquote><p><em>Quote</em> - Someone</p></blockquote>");
  });
  it("renders an image written into the text, with its size from the library", () => {
    const c = createCtx({ settings, images: { "images/a.jpg": { width: 800, height: 600 } }, showCaptions: false, showConfirms: true, path: "/", page: { title: "Test", section: "" } });
    expect(html(md("Before.\n\n![A classroom](/images/a.jpg)\n\nSee [this](/x).", c))).toBe(
      '<p>Before.</p><p><img class="md-img" src="/images/a.jpg" alt="A classroom" width="800" height="600" loading="lazy"/></p><p>See <a href="/x">this</a>.</p>',
    );
    expect(html(inline("![](images/a.jpg)", c))).toBe('<img class="md-img" src="/images/a.jpg" alt="" width="800" height="600" loading="lazy"/>');
  });
  it("renders the cross ornament", () => {
    expect(html(md("[cross: gold]", ctx()))).toContain('<div class="cross-ornament cross-gold">');
  });
});

describe("blocks", () => {
  it("opens a biography in place and links a person without one to the placeholder address", () => {
    const block = { type: "staff-grid", fields: { bio_placeholder_url: "/about" }, items: [{ name: "A", role: "r", bio: "One.\n\nTwo." }, { name: "B", role: "r" }] };
    const out = html(renderBlock(block as never, 1, ctx(), []));
    expect(out).toContain('<details class="staff-bio"><summary>View Biography ›</summary><div class="bio-text"><p>One.</p><p>Two.</p></div></details>');
    expect(out).toContain('<a class="staff-bio-link" href="/about">View Biography ›</a>');
    expect(out.match(/staff-bio-link/g)).toHaveLength(1);
  });
  it("shows an entry's whole photograph when asked, and crops it to the frame otherwise", () => {
    const item = { title: "T", body: "b", photo: "images/a.jpg", alt: "a" };
    const block = { type: "card-list", fields: { heading: "H" }, items: [item, { ...item, photo_whole: true }] };
    const out = html(renderBlock(block as never, 1, ctx(), []));
    expect(out.match(/<img [^>]*>/g)).toEqual(['<img src="/images/a.jpg" alt="a" loading="lazy"/>', '<img class="whole" src="/images/a.jpg" alt="a" loading="lazy"/>']);
  });
});

describe("content parser", () => {
  it("reads front matter, blocks, items and multi-line fields", () => {
    const page = parseContentFile(
      "---\nslug: x\ntitle: X\n---\n# comment\n::: prose\nheading: H\nbody: |\n  one\n\n  two\n:::\n::: faq\n[item]\nquestion: Q?\nanswer: A\n:::\n",
    );
    expect(page.frontmatter).toEqual({ slug: "x", title: "X" });
    expect(page.blocks).toHaveLength(2);
    expect(page.blocks[0]).toMatchObject({ type: "prose", fields: { heading: "H", body: "one\n\ntwo" } });
    expect(page.blocks[1].items).toEqual([{ question: "Q?", answer: "A" }]);
  });
  it("reads yes/no flags", () => {
    expect(flag("yes")).toBe(true);
    expect(flag("no")).toBe(false);
    expect(flag(undefined, true)).toBe(true);
  });
  it("rejects text outside a block", () => {
    expect(() => parseContentFile("stray text")).toThrow(/outside a block/);
  });
});
