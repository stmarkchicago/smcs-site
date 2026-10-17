import { Form, redirect } from "react-router";
import type { Route } from "./+types/admin.collections.$name";
import { requireUser } from "~/cms/auth.server";
import { COLLECTIONS } from "~/cms/collections";
import { getRepository } from "~/cms/repository";
import type { CollectionName } from "~/cms/types";
import { deleteRecord, moveRecord, setRecordActive } from "~/cms/service";

function collectionOf(name: string): CollectionName {
  if (!(name in COLLECTIONS)) throw new Response("No such collection", { status: 404 });
  return name as CollectionName;
}

export async function loader({ request, params }: Route.LoaderArgs) {
  await requireUser(request);
  const name = collectionOf(params.name);
  const spec = COLLECTIONS[name];
  const records = (await (await getRepository()).listRecords(name)).sort((a, b) => a.order - b.order);
  return { spec, records, message: new URL(request.url).searchParams.get("message") };
}

export async function action({ request, params }: Route.ActionArgs) {
  const user = await requireUser(request);
  const name = collectionOf(params.name);
  const form = await request.formData();
  const intent = String(form.get("intent"));
  const id = String(form.get("id"));
  if (intent === "move") await moveRecord(user, name, id, form.get("direction") === "up" ? "up" : "down");
  else if (intent === "deactivate") await setRecordActive(user, name, id, false);
  else if (intent === "activate") await setRecordActive(user, name, id, true);
  else if (intent === "delete") await deleteRecord(user, name, id);
  return redirect(`/admin/collections/${name}`);
}

export function meta({ loaderData }: Route.MetaArgs) {
  return [{ title: `${loaderData?.spec.label ?? "Collection"} - St. Mark CMS` }];
}

export default function Collection({ loaderData }: Route.ComponentProps) {
  const { spec, records, message } = loaderData;
  return (
    <>
      <h1>{spec.label}</h1>
      <p className="lede">{spec.description}</p>
      {message && <div className="notice ok">{message}</div>}
      <p>
        <a className="btn primary" href={`/admin/collections/${spec.name}/new`}>
          Add a {spec.singular}
        </a>
      </p>
      <table>
        <thead>
          <tr>
            <th>#</th>
            <th>{spec.titleField === "name" ? "Name" : "Title"}</th>
            {spec.categories && <th>Category</th>}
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
                <a href={`/admin/collections/${spec.name}/${r.id}`}>{String(r[spec.titleField] ?? r.id)}</a>
                {r.sample === true && (
                  <>
                    {" "}
                    <span className="badge draft">sample</span>
                  </>
                )}
              </td>
              {spec.categories && <td>{String(r.category ?? "")}</td>}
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
