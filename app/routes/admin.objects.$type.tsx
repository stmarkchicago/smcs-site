import { Form, redirect } from "react-router";
import type { Route } from "./+types/admin.objects.$type";
import { requireUser } from "~/cms/auth.server";
import { getRepository } from "~/cms/repository";
import { getType } from "~/cms/objects";
import { deleteRecord, moveRecord, setRecordActive } from "~/cms/service";

/** A collection's records; a singleton goes straight to its form. */
export async function loader({ request, params }: Route.LoaderArgs) {
  await requireUser(request);
  const repo = await getRepository();
  const type = await getType(repo, params.type);
  if (!type) throw new Response("No such content type", { status: 404 });
  if (type.kind === "singleton") throw redirect(`/admin/objects/${type.name}/${type.name}`);
  const records = (await repo.listRecords(type.name)).sort((a, b) => a.order - b.order);
  return { type, records, message: new URL(request.url).searchParams.get("message") };
}

export async function action({ request, params }: Route.ActionArgs) {
  const user = await requireUser(request);
  const form = await request.formData();
  const intent = String(form.get("intent"));
  const id = String(form.get("id"));
  if (intent === "move") await moveRecord(user, params.type, id, form.get("direction") === "up" ? "up" : "down");
  else if (intent === "deactivate") await setRecordActive(user, params.type, id, false);
  else if (intent === "activate") await setRecordActive(user, params.type, id, true);
  else if (intent === "delete") await deleteRecord(user, params.type, id);
  return redirect(`/admin/objects/${params.type}`);
}

export function meta({ loaderData }: Route.MetaArgs) {
  return [{ title: `${loaderData?.type.label ?? "Collection"} - St. Mark CMS` }];
}

export default function Collection({ loaderData }: Route.ComponentProps) {
  const { type, records, message } = loaderData;
  const titleField = type.titleField ?? type.fields[0]?.name ?? "id";
  const category = type.fields.find((f) => f.name === "category");
  return (
    <>
      <h1>{type.label}</h1>
      <p className="lede">{type.description}</p>
      {message && <div className="notice ok">{message}</div>}
      <p className="actions">
        <a className="btn primary" href={`/admin/objects/${type.name}/new`}>
          Add a {type.singular}
        </a>
        <a className="btn" href={`/admin/types/${type.name}`}>
          Edit the fields
        </a>
      </p>
      <table>
        <thead>
          <tr>
            <th>#</th>
            <th>{type.fields.find((f) => f.name === titleField)?.label ?? titleField}</th>
            {category && <th>Category</th>}
            <th>Shown</th>
            <th>Updated</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {records.map((r, i) => (
            <tr key={r.id}>
              <td>{i + 1}</td>
              <td>
                <a href={`/admin/objects/${type.name}/${r.id}`}>{String(r[titleField] ?? r.id)}</a>
                {r.sample === true && (
                  <>
                    {" "}
                    <span className="badge draft">sample</span>
                  </>
                )}
              </td>
              {category && <td>{String(r.category ?? "")}</td>}
              <td>{r.active ? <span className="badge published">yes</span> : <span className="badge">hidden</span>}</td>
              <td>
                {new Date(r.updatedAt).toLocaleDateString()} · {r.updatedBy}
              </td>
              <td className="actions">
                <Form method="post">
                  <input type="hidden" name="id" value={r.id} />
                  <input type="hidden" name="direction" value="up" />
                  <button name="intent" value="move" className="small" disabled={i === 0}>
                    ↑
                  </button>
                </Form>
                <Form method="post">
                  <input type="hidden" name="id" value={r.id} />
                  <input type="hidden" name="direction" value="down" />
                  <button name="intent" value="move" className="small" disabled={i === records.length - 1}>
                    ↓
                  </button>
                </Form>
                <Form method="post">
                  <input type="hidden" name="id" value={r.id} />
                  <button name="intent" value={r.active ? "deactivate" : "activate"} className="small">
                    {r.active ? "Hide" : "Show"}
                  </button>
                </Form>
                <Form method="post" onSubmit={(e) => !confirm("Delete this record?") && e.preventDefault()}>
                  <input type="hidden" name="id" value={r.id} />
                  <button name="intent" value="delete" className="small danger">
                    Delete
                  </button>
                </Form>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
