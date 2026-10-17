import { Form, redirect } from "react-router";
import type { Route } from "./+types/admin.collections.$name.$id";
import { requireUser } from "~/cms/auth.server";
import { COLLECTIONS } from "~/cms/collections";
import { getRepository } from "~/cms/repository";
import type { CollectionName } from "~/cms/types";
import { Field, readFields } from "~/cms/forms";
import { CmsError, saveRecord } from "~/cms/service";

function collectionOf(name: string): CollectionName {
  if (!(name in COLLECTIONS)) throw new Response("No such collection", { status: 404 });
  return name as CollectionName;
}

export async function loader({ request, params }: Route.LoaderArgs) {
  await requireUser(request);
  const name = collectionOf(params.name);
  const repo = await getRepository();
  const record = params.id === "new" ? null : await repo.getRecord(name, params.id);
  if (params.id !== "new" && !record) throw new Response("No such record", { status: 404 });
  const media = (await repo.listMedia()).map((m) => m.id).sort();
  return { spec: COLLECTIONS[name], record, media };
}

export async function action({ request, params }: Route.ActionArgs) {
  const user = await requireUser(request);
  const name = collectionOf(params.name);
  const form = await request.formData();
  const fields = readFields(form, "f.", COLLECTIONS[name].fields);
  try {
    const saved = await saveRecord(user, name, params.id === "new" ? null : params.id, fields);
    return redirect(`/admin/collections/${name}?message=${encodeURIComponent(`${COLLECTIONS[name].singular} "${String(saved[COLLECTIONS[name].titleField])}" saved and live.`)}`);
  } catch (e) {
    if (e instanceof CmsError) return { error: e.message, issues: e.issues };
    throw e;
  }
}

export function meta({ loaderData }: Route.MetaArgs) {
  return [{ title: `${loaderData?.spec.singular ?? "record"} - St. Mark CMS` }];
}

export default function RecordEditor({ loaderData, actionData }: Route.ComponentProps) {
  const { spec, record, media } = loaderData;
  return (
    <>
      <p>
        <a href={`/admin/collections/${spec.name}`}>← {spec.label}</a>
      </p>
      <h1>{record ? `Edit ${spec.singular}` : `New ${spec.singular}`}</h1>
      <p className="lede">Saving a {spec.singular} changes the live site at once; the pages that list this collection show it immediately.</p>
      {actionData?.error && (
        <div className="notice error">
          {actionData.error}
          <ul>
            {actionData.issues.map((i: string) => (
              <li key={i}>{i}</li>
            ))}
          </ul>
        </div>
      )}
      <Form method="post">
        {spec.fields.map((f) => (
          <Field spec={f} value={record?.[f.name]} name={`f.${f.name}`} mediaIds={media} key={f.name} />
        ))}
        <button className="primary">Save</button>
      </Form>
    </>
  );
}
