import { Form, redirect } from "react-router";
import type { Route } from "./+types/admin.objects.$type.$id";
import { requireAdmin, requireUser } from "~/cms/auth.server";
import { getRepository } from "~/cms/repository";
import { emptyValue, getType } from "~/cms/objects";
import { Field, applyArrayIntent, parseArrayIntent, readFields } from "~/cms/forms";
import { CmsError, getSingleton, saveRecord, saveSingleton } from "~/cms/service";

/** One record of a collection, or a singleton (the site settings): a form generated from the type. */
export async function loader({ request, params }: Route.LoaderArgs) {
  const user = await requireUser(request);
  const repo = await getRepository();
  const type = await getType(repo, params.type);
  if (!type) throw new Response("No such content type", { status: 404 });
  if (type.kind === "singleton" && user.role !== "admin") throw new Response("Administrators only", { status: 403 });
  let value: Record<string, unknown>;
  if (type.kind === "singleton") value = { ...emptyValue(type.fields), ...(await getSingleton(type.name)) };
  else if (params.id === "new") value = emptyValue(type.fields);
  else {
    const record = await repo.getRecord(type.name, params.id);
    if (!record) throw new Response("No such record", { status: 404 });
    value = record;
  }
  const media = (await repo.listMedia()).map((m) => m.id).sort();
  // When the site settings were last changed: the form sends it back, and a save from a stale form is refused.
  const opened = type.name === "site" ? ((await repo.getSettings())?.updatedAt ?? "") : undefined;
  return { type, value, media, opened, isNew: params.id === "new", message: new URL(request.url).searchParams.get("message") };
}

export async function action({ request, params }: Route.ActionArgs) {
  const user = await requireUser(request);
  const repo = await getRepository();
  const type = await getType(repo, params.type);
  if (!type) throw new Response("No such content type", { status: 404 });
  if (type.kind === "singleton") await requireAdmin(request);
  const form = await request.formData();
  const value = readFields(form, "f.", type.fields);
  const intent = String(form.get("intent") ?? "save");
  const opened = form.has("opened") ? String(form.get("opened")) : undefined;
  const here = `/admin/objects/${type.name}/${params.id}`;
  try {
    const arrayIntent = parseArrayIntent(intent);
    if (arrayIntent) {
      // A repeated group changed shape: keep what was typed, save nothing, redraw the form.
      applyArrayIntent(value, arrayIntent, type.fields, "f.");
      return { value, opened, notice: "Row added or moved; save when done." };
    }
    if (type.kind === "singleton") {
      await saveSingleton(user, type.name, value, opened);
      return redirect(here + "?message=Saved+and+live.");
    }
    const saved = await saveRecord(user, type.name, params.id === "new" ? null : params.id, value);
    const title = String(saved[type.titleField ?? "id"] ?? saved.id);
    return redirect(`/admin/objects/${type.name}?message=${encodeURIComponent(`${type.singular} "${title}" saved and live.`)}`);
  } catch (e) {
    if (e instanceof CmsError) return { value, opened, error: e.message, issues: e.issues };
    throw e;
  }
}

export function meta({ loaderData }: Route.MetaArgs) {
  return [{ title: `${loaderData?.type.label ?? "Record"} - St. Mark CMS` }];
}

export default function ObjectEditor({ loaderData, actionData }: Route.ComponentProps) {
  const { type, media, isNew, message } = loaderData;
  const value = (actionData?.value ?? loaderData.value) as Record<string, unknown>;
  const singleton = type.kind === "singleton";
  // The form keeps the moment it was first drawn, through a row added or an error, not the moment of the last redraw.
  const opened = actionData?.opened ?? loaderData.opened;
  return (
    <>
      {!singleton && (
        <p>
          <a href={`/admin/objects/${type.name}`}>← {type.label}</a>
        </p>
      )}
      <h1>{singleton ? type.label : isNew ? `New ${type.singular}` : `Edit ${type.singular}`}</h1>
      <p className="lede">
        {type.description} {singleton ? "Saving changes the live site at once." : `Saving a ${type.singular} changes the live site at once.`}{" "}
        <a href={`/admin/types/${type.name}`}>Edit the fields</a>
      </p>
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
      <Form method="post" key={JSON.stringify(value).length + (actionData ? "a" : "l")}>
        {type.fields.map((f) => (
          <Field spec={f} value={value[f.name]} name={`f.${f.name}`} mediaIds={media} key={f.name} />
        ))}
        {opened !== undefined && <input type="hidden" name="opened" value={opened} />}
        <button className="primary" name="intent" value="save" style={{ marginTop: "1.5rem" }}>
          Save
        </button>
      </Form>
    </>
  );
}
