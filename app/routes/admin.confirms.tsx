import type { Route } from "./+types/admin.confirms";
import { requireUser } from "~/cms/auth.server";
import { getRepository } from "~/cms/repository";
import { findConfirms } from "~/cms/confirms";

/** Every open [[CONFIRM: …]] mark across the drafts: the school's list of facts still to supply. */
export async function loader({ request }: Route.LoaderArgs) {
  await requireUser(request);
  const pages = await (await getRepository()).listPages();
  const rows = pages
    .flatMap((p) => findConfirms(p.draft).map((c) => ({ slug: p.id, title: p.draft.title, ...c })))
    .sort((a, b) => a.title.localeCompare(b.title) || a.blockIndex - b.blockIndex);
  return { rows };
}

export function meta() {
  return [{ title: "Open CONFIRM marks - St. Mark CMS" }];
}

export default function Confirms({ loaderData }: Route.ComponentProps) {
  const { rows } = loaderData;
  return (
    <>
      <h1>Open CONFIRM marks</h1>
      <p className="lede">
        {rows.length} marks. Each is a fact the school is still confirming; a page is published only once its marks are answered (an administrator can override).
      </p>
      <table>
        <thead>
          <tr>
            <th>Page</th>
            <th>Block</th>
            <th>Field</th>
            <th>Mark</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              <td>
                <a href={`/admin/pages/${r.slug}`}>{r.title}</a>
              </td>
              <td>
                <a href={`/admin/pages/${r.slug}/blocks/${r.blockIndex}`}>
                  {r.blockType} #{r.blockIndex + 1}
                </a>
              </td>
              <td>
                <code>{r.field}</code>
              </td>
              <td>{r.text}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
