import { Form, redirect } from "react-router";
import type { Route } from "./+types/admin.types.$name";
import { requireAdmin } from "~/cms/auth.server";
import { getRepository } from "~/cms/repository";
import { getType, type ObjectField, type ObjectType } from "~/cms/objects";
import { CmsError, deleteType, saveType } from "~/cms/service";

const FIELD_TYPES = ["text", "md", "url", "img", "flag", "enum", "int", "list", "plain", "object", "array", "map"] as const;

/** One type's definition: its fields as a table, each editable; nested fields as JSON. */
export async function loader({ request, params }: Route.LoaderArgs) {
  await requireAdmin(request);
  const type = await getType(await getRepository(), params.name);
  if (!type) throw new Response("No such content type", { status: 404 });
  return { type, message: new URL(request.url).searchParams.get("message") };
}

function readFieldRow(form: FormData, i: number): ObjectField | null {
  const name = String(form.get(`field.${i}.name`) ?? "").trim();
  if (!name) return null;
  const f: ObjectField = { name, type: String(form.get(`field.${i}.type`) ?? "text") as ObjectField["type"] };
  const label = String(form.get(`field.${i}.label`) ?? "").trim();
  if (label) f.label = label;
  if (form.get(`field.${i}.required`) === "yes") f.required = true;
  if (form.get(`field.${i}.locked`) === "yes") f.locked = true;
  const values = String(form.get(`field.${i}.values`) ?? "").trim();
  if (values) f.values = values.split("|").map((v) => v.trim());
  const def = String(form.get(`field.${i}.default`) ?? "").trim();
  if (def) f.default = f.type === "flag" ? /^(yes|true)$/i.test(def) : def;
  const pattern = String(form.get(`field.${i}.pattern`) ?? "").trim();
  if (pattern) f.pattern = pattern;
  const message = String(form.get(`field.${i}.message`) ?? "").trim();
  if (message) f.message = message;
  const hint = String(form.get(`field.${i}.hint`) ?? "").trim();
  if (hint) f.hint = hint;
  const nested = String(form.get(`field.${i}.fields`) ?? "").trim();
  if (nested) {
    try {
      f.fields = JSON.parse(nested) as ObjectField[];
    } catch {
      throw new CmsError(`${name}: the nested fields are not valid JSON`);
    }
  }
  return f;
}

export async function action({ request, params }: Route.ActionArgs) {
  const user = await requireAdmin(request);
  const repo = await getRepository();
  const current = await getType(repo, params.name);
  if (!current) throw new Response("No such content type", { status: 404 });
  const form = await request.formData();
  const intent = String(form.get("intent") ?? "save");
  try {
    if (intent === "delete") {
      await deleteType(user, current.name);
      return redirect("/admin/types?message=Type+deleted.");
    }
    const count = Number(form.get("fieldCount") ?? 0);
    const fields: ObjectField[] = [];
    for (let i = 0; i < count; i++) {
      const f = readFieldRow(form, i);
      if (f) fields.push(f);
    }
    const m = /^(remove|up|down):(\d+)$/.exec(intent);
    if (m) {
      const i = Number(m[2]);
      if (m[1] === "remove") fields.splice(i, 1);
      else {
        const j = m[1] === "up" ? i - 1 : i + 1;
        if (j >= 0 && j < fields.length) [fields[i], fields[j]] = [fields[j], fields[i]];
      }
    }
    if (intent === "add") fields.push({ name: "", type: "text" });
    const type: ObjectType = {
      ...current,
      label: String(form.get("label") ?? "").trim(),
      singular: String(form.get("singular") ?? "").trim() || current.singular,
      description: String(form.get("description") ?? "").trim(),
      titleField: String(form.get("titleField") ?? "").trim() || current.titleField,
      fields,
    };
    if (intent === "add" || m) return { type, notice: "Field list changed; save when done." };
    await saveType(user, type);
    return redirect(`/admin/types/${type.name}?message=Saved.`);
  } catch (e) {
    if (e instanceof CmsError) return { type: { ...current, fields: current.fields }, error: e.message, issues: e.issues };
    throw e;
  }
}

export function meta({ loaderData }: Route.MetaArgs) {
  return [{ title: `${loaderData?.type.label ?? "Type"} fields - St. Mark CMS` }];
}

export default function TypeEditor({ loaderData, actionData }: Route.ComponentProps) {
  const type = (actionData?.type ?? loaderData.type) as ObjectType;
  const { message } = loaderData;
  return (
    <>
      <p>
        <a href="/admin/types">← Content types</a>
      </p>
      <h1>
        {type.label} <code>{type.name}</code> <span className="badge">{type.kind}</span>
      </h1>
      <p className="lede">A locked field is one the site's pages read; it stays, with its type. Nested fields (object, array) are edited as JSON: [{"{"}"name": "label", "type": "text", "required": true{"}"}].</p>
      {message && <div className="notice ok">{message}</div>}
      {actionData && "notice" in actionData && actionData.notice && <div className="notice">{actionData.notice}</div>}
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
      <Form method="post" key={type.fields.length + (actionData ? "a" : "l")}>
        <div className="inline-form">
          <div className="field">
            <label htmlFor="label">Label</label>
            <input type="text" id="label" name="label" defaultValue={type.label} required />
          </div>
          <div className="field">
            <label htmlFor="singular">Singular</label>
            <input type="text" id="singular" name="singular" defaultValue={type.singular} />
          </div>
          <div className="field">
            <label htmlFor="titleField">Title field</label>
            <input type="text" id="titleField" name="titleField" defaultValue={type.titleField ?? ""} />
          </div>
        </div>
        <div className="field">
          <label htmlFor="description">Description</label>
          <input type="text" id="description" name="description" defaultValue={type.description} />
        </div>
        <h2>Fields</h2>
        <input type="hidden" name="fieldCount" value={type.fields.length} />
        {type.fields.map((f, i) => (
          <fieldset key={i}>
            <legend>
              {i + 1}. {f.name || "(new field)"} {f.locked && <span className="badge">locked</span>}
              <span className="actions" style={{ display: "inline-flex", marginLeft: ".75rem" }}>
                <button name="intent" value={`up:${i}`} className="small" disabled={i === 0} formNoValidate>
                  ↑
                </button>
                <button name="intent" value={`down:${i}`} className="small" disabled={i === type.fields.length - 1} formNoValidate>
                  ↓
                </button>
                <button name="intent" value={`remove:${i}`} className="small danger" disabled={!!f.locked} formNoValidate>
                  Remove
                </button>
              </span>
            </legend>
            <div className="inline-form">
              <div className="field">
                <label htmlFor={`field-${i}-name`}>Name</label>
                <input type="text" id={`field-${i}-name`} name={`field.${i}.name`} defaultValue={f.name} readOnly={!!f.locked} />
              </div>
              <div className="field">
                <label htmlFor={`field-${i}-type`}>Type</label>
                <select id={`field-${i}-type`} name={`field.${i}.type`} defaultValue={f.type} disabled={!!f.locked}>
                  {FIELD_TYPES.map((t) => (
                    <option value={t} key={t}>
                      {t}
                    </option>
                  ))}
                </select>
                {f.locked && <input type="hidden" name={`field.${i}.type`} value={f.type} />}
              </div>
              <div className="field">
                <label htmlFor={`field-${i}-label`}>Label</label>
                <input type="text" id={`field-${i}-label`} name={`field.${i}.label`} defaultValue={f.label ?? ""} />
              </div>
              <div className="field field-flag">
                <label>
                  <input type="checkbox" name={`field.${i}.required`} value="yes" defaultChecked={!!f.required} /> required
                </label>
              </div>
              <div className="field field-flag">
                <label>
                  <input type="checkbox" name={`field.${i}.locked`} value="yes" defaultChecked={!!f.locked} disabled={!!f.locked} /> locked
                </label>
                {f.locked && <input type="hidden" name={`field.${i}.locked`} value="yes" />}
              </div>
            </div>
            <div className="inline-form">
              <div className="field">
                <label htmlFor={`field-${i}-values`}>Enum values (a | b | c)</label>
                <input type="text" id={`field-${i}-values`} name={`field.${i}.values`} defaultValue={(f.values ?? []).join(" | ")} />
              </div>
              <div className="field">
                <label htmlFor={`field-${i}-default`}>Default</label>
                <input type="text" id={`field-${i}-default`} name={`field.${i}.default`} defaultValue={f.default === undefined ? "" : String(f.default)} />
              </div>
              <div className="field">
                <label htmlFor={`field-${i}-pattern`}>Pattern (regular expression)</label>
                <input type="text" id={`field-${i}-pattern`} name={`field.${i}.pattern`} defaultValue={f.pattern ?? ""} />
              </div>
              <div className="field">
                <label htmlFor={`field-${i}-message`}>Message when the pattern fails</label>
                <input type="text" id={`field-${i}-message`} name={`field.${i}.message`} defaultValue={f.message ?? ""} />
              </div>
              <div className="field">
                <label htmlFor={`field-${i}-hint`}>Hint</label>
                <input type="text" id={`field-${i}-hint`} name={`field.${i}.hint`} defaultValue={f.hint ?? ""} />
              </div>
            </div>
            {(f.type === "object" || f.type === "array" || f.fields) && (
              <div className="field field-md">
                <label htmlFor={`field-${i}-fields`}>Nested fields (JSON)</label>
                <textarea id={`field-${i}-fields`} name={`field.${i}.fields`} rows={6} defaultValue={f.fields ? JSON.stringify(f.fields, null, 2) : ""} />
              </div>
            )}
          </fieldset>
        ))}
        <div className="actions">
          <button name="intent" value="add" formNoValidate>
            Add a field
          </button>
          <button name="intent" value="save" className="primary">
            Save the type
          </button>
        </div>
      </Form>
      {!type.builtIn && (
        <>
          <h2>Delete</h2>
          <Form method="post" onSubmit={(e) => !confirm(`Delete the type ${type.name}?`) && e.preventDefault()}>
            <button name="intent" value="delete" className="danger">
              Delete this type (its records must be deleted first)
            </button>
          </Form>
        </>
      )}
    </>
  );
}
