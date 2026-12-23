import { Form, redirect } from "react-router";
import type { Route } from "./+types/admin.pages.$slug";
import { requireUser } from "~/cms/auth.server";
import { BLOCK_SPECS, BLOCK_TYPES, type BlockType } from "~/schema/blocks.generated";
import { findConfirms } from "~/cms/confirms";
import { getRepository } from "~/cms/repository";
import { CmsError, addPageToMenu, archivePage, deleteBlock, discardDraft, getPageDoc, insertBlock, moveBlock, pageMenus, publishPage, removePageFromMenu, restorePage, savePageDetails, unpublishPage } from "~/cms/service";
import { PreviewFrame } from "~/cms/preview-frame";

/** The CMS shell widens for this route: the controls sit beside a preview of the whole draft page. */
export const handle = { wide: true };

export async function loader({ request, params }: Route.LoaderArgs) {
  const user = await requireUser(request);
  const doc = await getPageDoc(params.slug);
  const url = new URL(request.url);
  return {
    user,
    doc,
    confirms: findConfirms(doc.draft),
    changed: !!doc.published && JSON.stringify(doc.published) !== JSON.stringify(doc.draft),
    message: url.searchParams.get("message"),
    blockTypes: BLOCK_TYPES.filter((t) => !["header", "footer"].includes(t)),
    menus: await pageMenus(params.slug),
    sections: [...new Set((await (await getRepository()).listPages()).map((p) => p.draft.section).filter(Boolean))].sort(),
  };
}

export async function action({ request, params }: Route.ActionArgs) {
  const user = await requireUser(request);
  const form = await request.formData();
  const intent = String(form.get("intent") ?? "");
  const slug = params.slug;
  const back = (message?: string) => redirect(`/admin/pages/${slug}${message ? `?message=${encodeURIComponent(message)}` : ""}`);
  try {
    if (intent === "move") {
      await moveBlock(user, slug, Number(form.get("index")), form.get("direction") === "up" ? "up" : "down");
      return back();
    }
    if (intent === "delete") {
      await deleteBlock(user, slug, Number(form.get("index")));
      return back("Block removed from the draft.");
    }
    if (intent === "insert") {
      const type = String(form.get("type")) as BlockType;
      if (!BLOCK_SPECS[type]) throw new CmsError(`Unknown block ${type}`);
      const at = await insertBlock(user, slug, Number(form.get("after")), type);
      return redirect(`/admin/pages/${slug}/blocks/${at}`);
    }
    if (intent === "meta") {
      const r = await savePageDetails(user, slug, {
        title: String(form.get("title") ?? ""),
        description: String(form.get("description") ?? ""),
        headerStyle: form.get("headerStyle") === "pill" ? "pill" : "bar",
        scriptureNotice: String(form.get("scriptureNotice") ?? ""),
        path: form.has("path") ? String(form.get("path")) : undefined,
        section: form.has("section") ? String(form.get("section")) : undefined,
      });
      return back(r.moved && r.published ? "Page details saved to the draft. The new address takes effect when you publish; the old one will then redirect to it." : "Page details saved to the draft.");
    }
    if (intent === "menu-add") {
      const menu = await addPageToMenu(user, slug, Number(form.get("menu")), String(form.get("label") ?? ""));
      return back(`Added to the ${menu} menu. The link shows on the site while the page is published.`);
    }
    if (intent === "menu-remove") {
      await removePageFromMenu(user, slug, Number(form.get("menu")));
      return back("Removed from the menu.");
    }
    if (intent === "archive") {
      await archivePage(user, slug);
      return redirect(`/admin?message=${encodeURIComponent("Page archived. It is off the site and listed under Archived pages, where it can be restored.")}`);
    }
    if (intent === "restore") {
      await restorePage(user, slug);
      return back("Restored as a draft. Publish it to put it back on the site.");
    }
    if (intent === "publish" || intent === "publish-force") {
      if (intent === "publish-force" && user.role !== "admin") throw new CmsError("Only an administrator can publish over open CONFIRM marks");
      await publishPage(user, slug, intent === "publish-force");
      return back("Published. The page is live.");
    }
    if (intent === "unpublish") {
      await unpublishPage(user, slug);
      return back("Unpublished. The address now returns 404.");
    }
    if (intent === "discard") {
      await discardDraft(user, slug);
      return back("Draft changes discarded; the draft now matches the published page.");
    }
    throw new CmsError("Unknown action");
  } catch (e) {
    if (e instanceof CmsError) return { error: e.message, issues: e.issues };
    throw e;
  }
}

export function meta({ loaderData }: Route.MetaArgs) {
  return [{ title: `${loaderData?.doc.draft.title ?? "Page"} - St. Mark CMS` }];
}

function blockSummary(block: { type: string; fields: Record<string, unknown>; items?: unknown[] }): string {
  const f = block.fields;
  const text = (f.heading ?? f.title ?? f.statement ?? f.tagline ?? f.quote ?? f.label ?? f.body ?? "") as string;
  const short = String(text).replace(/\s+/g, " ").slice(0, 90);
  const items = block.items?.length ? ` · ${block.items.length} items` : f.source ? ` · from ${f.source}` : "";
  return short + items;
}

export default function PageEditor({ loaderData, actionData }: Route.ComponentProps) {
  const { user, doc, confirms, changed, message, blockTypes, menus, sections } = loaderData;
  const d = doc.draft;
  const isHome = d.path === "/";
  const moving = !!doc.published && doc.published.path !== d.path;
  return (
    <>
      <h1>{d.title}</h1>
      <p className="lede">
        <code>{d.path}</code> ·{" "}
        {doc.published ? (
          <>
            <span className="badge published">published</span> {new Date(doc.publishedAt!).toLocaleString()} by {doc.publishedBy}
          </>
        ) : (
          <span className="badge draft">not published</span>
        )}
        {changed && (
          <>
            {" "}
            <span className="badge draft">draft changes</span>
          </>
        )}{" "}
        · <a href={`/preview/${doc.id}`} target="_blank" rel="noreferrer">
          Preview the draft
        </a>
        {doc.published && (
          <>
            {" "}
            · <a href={doc.published.path} target="_blank" rel="noreferrer">
              Open the live page
            </a>
          </>
        )}
      </p>

      {doc.archived && (
        <div className="notice">
          <strong>This page is archived.</strong> It is off the site and out of the Dashboard's list. Nothing was deleted.
          <Form method="post" style={{ marginTop: ".5rem" }}>
            <button name="intent" value="restore">
              Restore it as a draft
            </button>
          </Form>
        </div>
      )}
      {moving && (
        <div className="notice">
          The live page is at <code>{doc.published!.path}</code>. It moves to <code>{d.path}</code> when you publish, and the old address will redirect to the new one.
        </div>
      )}
      {message && <div className="notice ok">{message}</div>}
      {actionData?.error && (
        <div className="notice error">
          {actionData.error}
          {actionData.issues?.length ? (
            <ul>
              {actionData.issues.map((i: string) => (
                <li key={i}>{i}</li>
              ))}
            </ul>
          ) : null}
        </div>
      )}

      <div className="editor-split">
        <div className="editor-form">
      <div className="actions">
        <Form method="post">
          <button name="intent" value="publish" className="primary" disabled={confirms.length > 0 && user.role !== "admin"}>
            Publish
          </button>
        </Form>
        {confirms.length > 0 && user.role === "admin" && (
          <Form method="post">
            <button name="intent" value="publish-force" className="danger">
              Publish over {confirms.length} open CONFIRM mark{confirms.length === 1 ? "" : "s"}
            </button>
          </Form>
        )}
        {doc.published && changed && (
          <Form method="post">
            <button name="intent" value="discard">
              Discard draft changes
            </button>
          </Form>
        )}
        {doc.published && (
          <Form method="post" onSubmit={(e) => !confirm("Unpublish this page? Its address will return 404.") && e.preventDefault()}>
            <button name="intent" value="unpublish" className="danger">
              Unpublish
            </button>
          </Form>
        )}
        {!isHome && !doc.archived && (
          <Form method="post" onSubmit={(e) => !confirm("Archive this page? It comes off the site and out of the Dashboard's list. Nothing is deleted, and it can be restored.") && e.preventDefault()}>
            <button name="intent" value="archive" className="danger">
              Archive
            </button>
          </Form>
        )}
      </div>

      {confirms.length > 0 && (
        <div className="notice">
          <strong>{confirms.length} open CONFIRM mark{confirms.length === 1 ? "" : "s"}</strong> — the school supplies the final wording before this page is published.
          <ul>
            {confirms.map((c, i) => (
              <li key={i}>
                <a href={`/admin/pages/${doc.id}/blocks/${c.blockIndex}`}>
                  {c.blockType} #{c.blockIndex + 1} · {c.field}
                </a>
                : {c.text}
              </li>
            ))}
          </ul>
        </div>
      )}

      <h2>Blocks</h2>
      <ol className="block-list">
        {d.blocks.map((b, i) => (
          <li key={i}>
            <span className="n">{i + 1}</span>
            <span>
              <a className="title" href={`/admin/pages/${doc.id}/blocks/${i}`}>
                {b.type}
              </a>
              <br />
              <span className="sub">{blockSummary(b as never)}</span>
            </span>
            <span className="actions">
              <Form method="post">
                <input type="hidden" name="index" value={i} />
                <input type="hidden" name="direction" value="up" />
                <button name="intent" value="move" className="small" disabled={i === 0} aria-label="Move up">
                  ↑
                </button>
              </Form>
              <Form method="post">
                <input type="hidden" name="index" value={i} />
                <input type="hidden" name="direction" value="down" />
                <button name="intent" value="move" className="small" disabled={i === d.blocks.length - 1} aria-label="Move down">
                  ↓
                </button>
              </Form>
              <Form method="post" onSubmit={(e) => !confirm(`Remove block ${i + 1} (${b.type}) from the draft?`) && e.preventDefault()}>
                <input type="hidden" name="index" value={i} />
                <button name="intent" value="delete" className="small danger">
                  Remove
                </button>
              </Form>
            </span>
          </li>
        ))}
      </ol>

      <h2>Add a block</h2>
      <Form method="post" className="inline-form">
        <div className="field">
          <label htmlFor="type">Block</label>
          <select id="type" name="type">
            {blockTypes.map((t) => (
              <option value={t} key={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="after">After block</label>
          <select id="after" name="after" defaultValue={Math.max(0, d.blocks.length - 2)}>
            {d.blocks.map((b, i) => (
              <option value={i} key={i}>
                {i + 1} · {b.type}
              </option>
            ))}
          </select>
        </div>
        <button name="intent" value="insert">
          Add
        </button>
      </Form>

      <h2 id="menus">In the menus</h2>
      <p className="sub">
        {menus.some((m) => m.has) ? `This page is in: ${menus.filter((m) => m.has).map((m) => m.label).join(", ")}.` : "This page is in no menu."} A link shows on the site only while the page is published.
      </p>
      <div className="actions">
        {menus
          .filter((m) => m.has)
          .map((m) => (
            <Form method="post" key={m.index}>
              <input type="hidden" name="menu" value={m.index} />
              <button name="intent" value="menu-remove" className="small">
                Remove from {m.label}
              </button>
            </Form>
          ))}
      </div>
      {menus.some((m) => !m.has) && (
        <Form method="post" className="inline-form">
          <div className="field">
            <label htmlFor="menu">Menu</label>
            <select id="menu" name="menu">
              {menus
                .filter((m) => !m.has)
                .map((m) => (
                  <option value={m.index} key={m.index}>
                    {m.label}
                  </option>
                ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="menu-label">Link text</label>
            <input type="text" id="menu-label" name="label" defaultValue={d.title} />
          </div>
          <button name="intent" value="menu-add">
            Add to the menu
          </button>
        </Form>
      )}

      <h2>Page details</h2>
      <Form method="post">
        <div className="field">
          <label htmlFor="title">Title</label>
          <input type="text" id="title" name="title" defaultValue={d.title} />
        </div>
        {!isHome && (
          <div className="field">
            <label htmlFor="path">Address</label>
            <input type="text" id="path" name="path" defaultValue={d.path} />
            <small>Lower-case words joined by hyphens, starting with /. When a published page moves, its old address redirects to the new one.</small>
          </div>
        )}
        {!isHome && (
          <div className="field">
            <label htmlFor="section">Section (shown in the breadcrumb)</label>
            <select id="section" name="section" defaultValue={d.section}>
              <option value="">(none)</option>
              {sections.map((s) => (
                <option value={s} key={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        )}
        <div className="field">
          <label htmlFor="description">Description (the search-engine description)</label>
          <textarea id="description" name="description" rows={3} defaultValue={d.description} />
        </div>
        <div className="field">
          <label htmlFor="headerStyle">Header style</label>
          <select id="headerStyle" name="headerStyle" defaultValue={d.headerStyle}>
            <option value="bar">bar (the full-width bar, the default)</option>
            <option value="pill">pill (the floating pill)</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="scriptureNotice">Scripture notice in the footer (empty when the page quotes no Scripture)</label>
          <textarea id="scriptureNotice" name="scriptureNotice" rows={2} defaultValue={d.scriptureNotice} />
        </div>
        <button name="intent" value="meta">
          Save page details
        </button>
      </Form>
        </div>
        <PreviewFrame src={`/preview/${doc.id}?frame=1`} slug={doc.id} label="the page" />
      </div>
    </>
  );
}
