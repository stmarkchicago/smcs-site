import { Form, redirect } from "react-router";
import type { Route } from "./+types/admin._index";
import { requireUser } from "~/cms/auth.server";
import { getRepository } from "~/cms/repository";
import { findConfirms } from "~/cms/confirms";
import { CmsError, createPage, restorePage } from "~/cms/service";

export async function loader({ request }: Route.LoaderArgs) {
  await requireUser(request);
  const repo = await getRepository();
  const all = (await repo.listPages()).sort((a, b) => a.draft.path.localeCompare(b.draft.path));
  const pages = all.filter((p) => !p.archived);
  const archived = all.filter((p) => p.archived).map((p) => ({ slug: p.id, title: p.draft.title, path: p.draft.path, updatedAt: p.draftUpdatedAt, updatedBy: p.draftUpdatedBy }));
  const rows = pages.map((p) => ({
    slug: p.id,
    title: p.draft.title,
    path: p.draft.path,
    published: !!p.published,
    changed: !!p.published && JSON.stringify(p.published) !== JSON.stringify(p.draft),
    confirms: findConfirms(p.draft).length,
    updatedAt: p.draftUpdatedAt,
    updatedBy: p.draftUpdatedBy,
  }));
  const audit = await repo.listAudit(8);
  const sections = [...new Set(pages.map((p) => p.draft.section).filter(Boolean))].sort();
  return { rows, audit, sections, archived, message: new URL(request.url).searchParams.get("message") };
}

/** Add a page: a draft with the page hero, opened in the page editor. */
export async function action({ request }: Route.ActionArgs) {
  const user = await requireUser(request);
  const form = await request.formData();
  if (form.get("intent") === "restore") {
    const slug = String(form.get("slug"));
    await restorePage(user, slug);
    return redirect(`/admin/pages/${slug}?message=${encodeURIComponent("Restored as a draft. Publish it to put it back on the site.")}`);
  }
  const input = { title: String(form.get("title") ?? ""), path: String(form.get("path") ?? ""), section: String(form.get("section") ?? ""), description: String(form.get("description") ?? "") };
  try {
    const slug = await createPage(user, input);
    return redirect(`/admin/pages/${slug}?message=${encodeURIComponent("Page created as a draft. Add its blocks, then publish it.")}`);
  } catch (e) {
    if (e instanceof CmsError) return { error: e.message, issues: e.issues, input };
    throw e;
  }
}

export function meta() {
  return [{ title: "Dashboard - St. Mark CMS" }];
}

export default function Dashboard({ loaderData, actionData }: Route.ComponentProps) {
  const { rows, audit, sections, archived, message } = loaderData;
  const unpublished = rows.filter((r) => !r.published).length;
  const changed = rows.filter((r) => r.changed).length;
  const confirms = rows.reduce((n, r) => n + r.confirms, 0);
  return (
    <>
      <h1>Dashboard</h1>
      {message && <div className="notice ok">{message}</div>}
      <p className="lede">
        {rows.length} pages · {unpublished} unpublished · {changed} with unpublished changes · {confirms} open CONFIRM marks
      </p>
      <h2>Pages</h2>
      <table>
        <thead>
          <tr>
            <th>Page</th>
            <th>Address</th>
            <th>State</th>
            <th>CONFIRM</th>
            <th>Last change</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.slug}>
              <td>
                <a href={`/admin/pages/${r.slug}`}>{r.title}</a>
              </td>
              <td>
                <code>{r.path}</code>
              </td>
              <td>
                {r.published ? <span className="badge published">published</span> : <span className="badge draft">not published</span>}{" "}
                {r.changed && <span className="badge draft">draft changes</span>}
              </td>
              <td>{r.confirms ? <span className="badge confirm">{r.confirms}</span> : "—"}</td>
              <td>
                {new Date(r.updatedAt).toLocaleString()} · {r.updatedBy}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <h2 id="add-a-page">Add a page</h2>
      <p className="lede">
        The page starts as a draft with its title band; it is not on the site until you publish it. Its own screen then puts it in a menu, changes its address, or
        archives it.
      </p>
      {actionData && "error" in actionData && actionData.error && (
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
      <Form method="post">
        <div className="field">
          <label htmlFor="new-title">
            Title<span className="req"> *</span>
          </label>
          <input type="text" id="new-title" name="title" defaultValue={actionData?.input.title} required />
        </div>
        <div className="field">
          <label htmlFor="new-path">
            Address<span className="req"> *</span>
          </label>
          <input type="text" id="new-path" name="path" defaultValue={actionData?.input.path} placeholder="/community/gala" required />
          <small>Lower-case words joined by hyphens, starting with /</small>
        </div>
        <div className="field">
          <label htmlFor="new-section">Section (shown in the breadcrumb)</label>
          <select id="new-section" name="section" defaultValue={actionData?.input.section ?? ""}>
            <option value="">(none)</option>
            {sections.map((s) => (
              <option value={s} key={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="new-description">Description (the search-engine description)</label>
          <textarea id="new-description" name="description" rows={2} defaultValue={actionData?.input.description} />
        </div>
        <button className="primary">Add the page</button>
      </Form>
      {archived.length > 0 && (
        <>
          <h2 id="archived">Archived pages</h2>
          <p className="lede">Off the site and kept here. Restoring a page brings it back as a draft, to be published again.</p>
          <table className="archived">
            <tbody>
              {archived.map((p) => (
                <tr key={p.slug}>
                  <td>
                    <a href={`/admin/pages/${p.slug}`}>{p.title}</a>
                  </td>
                  <td>
                    <code>{p.path}</code>
                  </td>
                  <td>
                    {new Date(p.updatedAt).toLocaleString()} · {p.updatedBy}
                  </td>
                  <td className="actions">
                    <Form method="post">
                      <input type="hidden" name="slug" value={p.slug} />
                      <button name="intent" value="restore" className="small">
                        Restore
                      </button>
                    </Form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
      <h2>Recent changes</h2>
      <table>
        <tbody>
          {audit.map((a) => (
            <tr key={a.id}>
              <td>{new Date(a.at).toLocaleString()}</td>
              <td>{a.user}</td>
              <td>
                <code>{a.action}</code>
              </td>
              <td>
                {a.target} {a.detail && <span className="sub">· {a.detail}</span>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
