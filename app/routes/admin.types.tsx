import { Form, redirect } from "react-router";
import type { Route } from "./+types/admin.types";
import { requireAdmin } from "~/cms/auth.server";
import { getRepository } from "~/cms/repository";
import { getTypes, type ObjectType } from "~/cms/objects";
import { CmsError, saveType } from "~/cms/service";

/** The content model: every object type, and a form to add one. Administrators only. */
export async function loader({ request }: Route.LoaderArgs) {
  await requireAdmin(request);
  const repo = await getRepository();
  const types = await getTypes(repo);
  const counts: Record<string, number> = {};
  for (const t of types) counts[t.name] = t.kind === "collection" ? (await repo.listRecords(t.name)).length : 1;
  return { types, counts, message: new URL(request.url).searchParams.get("message") };
}

export async function action({ request }: Route.ActionArgs) {
  const user = await requireAdmin(request);
  const form = await request.formData();
  const name = String(form.get("name") ?? "").trim();
  const type: ObjectType = {
    id: name,
    name,
    label: String(form.get("label") ?? "").trim(),
    singular: String(form.get("singular") ?? "").trim() || "record",
    kind: form.get("kind") === "singleton" ? "singleton" : "collection",
    description: String(form.get("description") ?? "").trim(),
    titleField: "title",
    fields: [{ name: "title", type: "text", required: true }],
  };
  try {
    if ((await getTypes(await getRepository())).some((t) => t.name === name)) throw new CmsError(`A type named ${name} already exists`);
    await saveType(user, type);
    return redirect(`/admin/types/${name}`);
  } catch (e) {
    if (e instanceof CmsError) return { error: e.message, issues: e.issues };
    throw e;
  }
}

export function meta() {
  return [{ title: "Content types - St. Mark CMS" }];
}

export default function Types({ loaderData, actionData }: Route.ComponentProps) {
  const { types, counts, message } = loaderData;
  return (
    <>
      <h1>Content types</h1>
      <p className="lede">The content model as data: each type's fields decide the form editors fill in and what the site may read. Built-in types keep the fields the pages read (marked locked).</p>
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
      <table>
        <thead>
          <tr>
            <th>Type</th>
            <th>Kind</th>
            <th>Fields</th>
            <th>Records</th>
            <th>Updated</th>
          </tr>
        </thead>
        <tbody>
          {types.map((t) => (
            <tr key={t.name}>
              <td>
                <a href={`/admin/types/${t.name}`}>{t.label}</a> <code>{t.name}</code> {t.builtIn && <span className="badge">built-in</span>}
              </td>
              <td>{t.kind}</td>
              <td>{t.fields.length}</td>
              <td>{counts[t.name]}</td>
              <td>{t.updatedAt ? `${new Date(t.updatedAt).toLocaleDateString()} · ${t.updatedBy}` : "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <h2>Add a type</h2>
      <Form method="post" className="inline-form">
        <div className="field">
          <label htmlFor="name">Name (letters, digits, underscores)</label>
          <input type="text" id="name" name="name" required pattern="[A-Za-z][A-Za-z0-9_]*" />
        </div>
        <div className="field">
          <label htmlFor="label">Label</label>
          <input type="text" id="label" name="label" required />
        </div>
        <div className="field">
          <label htmlFor="singular">One of them is a…</label>
          <input type="text" id="singular" name="singular" placeholder="record" />
        </div>
        <div className="field">
          <label htmlFor="kind">Kind</label>
          <select id="kind" name="kind">
            <option value="collection">collection (many records)</option>
            <option value="singleton">singleton (one record)</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="description">Description</label>
          <input type="text" id="description" name="description" />
        </div>
        <button className="primary">Create</button>
      </Form>
    </>
  );
}
