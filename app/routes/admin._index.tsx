import type { Route } from "./+types/admin._index";
import { requireUser } from "~/cms/auth.server";
import { getRepository } from "~/cms/repository";
import { findConfirms } from "~/cms/confirms";

export async function loader({ request }: Route.LoaderArgs) {
  await requireUser(request);
  const repo = await getRepository();
  const pages = (await repo.listPages()).sort((a, b) => a.draft.path.localeCompare(b.draft.path));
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
  return { rows, audit };
}

export function meta() {
  return [{ title: "Dashboard - St. Mark CMS" }];
}

export default function Dashboard({ loaderData }: Route.ComponentProps) {
  const { rows, audit } = loaderData;
  const unpublished = rows.filter((r) => !r.published).length;
  const changed = rows.filter((r) => r.changed).length;
  const confirms = rows.reduce((n, r) => n + r.confirms, 0);
  return (
    <>
      <h1>Dashboard</h1>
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
