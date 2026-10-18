import { Form, redirect } from "react-router";
import type { Route } from "./+types/admin.media.$";
import { requireUser } from "~/cms/auth.server";
import { getRepository } from "~/cms/repository";
import { CmsError, deleteMedia, mediaUsage, updateMedia, uploadMedia } from "~/cms/service";

/** The item's id: images/<name>, or videos/<name> for MP4 and WebM. */
function mediaId(rest: string): string {
  return (/\.(mp4|webm)$/i.test(rest) ? "videos/" : "images/") + rest;
}

export async function loader({ request, params }: Route.LoaderArgs) {
  await requireUser(request);
  const id = mediaId(params["*"] ?? "");
  const doc = await (await getRepository()).getMedia(id);
  if (!doc) throw new Response("No such image", { status: 404 });
  return { doc, usage: await mediaUsage(id), message: new URL(request.url).searchParams.get("message") };
}

export async function action({ request, params }: Route.ActionArgs) {
  const user = await requireUser(request);
  const id = mediaId(params["*"] ?? "");
  const form = await request.formData();
  const intent = String(form.get("intent"));
  const here = `/admin/media/${params["*"]}`;
  try {
    if (intent === "update") {
      await updateMedia(user, id, { alt: String(form.get("alt") ?? "").trim(), decorative: form.get("decorative") === "yes", provisional: form.get("provisional") === "yes" });
      return redirect(here + "?message=Saved.");
    }
    if (intent === "replace") {
      const file = form.get("file");
      if (!(file instanceof File) || !file.size) throw new CmsError("Choose the replacement file");
      const current = (await (await getRepository()).getMedia(id))!;
      await uploadMedia(user, file, String(form.get("alt") ?? current.alt), { replace: id, decorative: current.decorative, provisional: form.get("provisional") === "yes" });
      return redirect(here + "?message=Replaced.+Every+page+that+uses+this+image+now+shows+the+new+file.");
    }
    if (intent === "delete") {
      await deleteMedia(user, id);
      return redirect("/admin/media?message=Deleted.");
    }
    throw new CmsError("Unknown action");
  } catch (e) {
    if (e instanceof CmsError) return { error: e.message };
    throw e;
  }
}

export function meta({ loaderData }: Route.MetaArgs) {
  return [{ title: `${loaderData?.doc.id ?? "Image"} - St. Mark CMS` }];
}

export default function MediaItem({ loaderData, actionData }: Route.ComponentProps) {
  const { doc, usage, message } = loaderData;
  return (
    <>
      <p>
        <a href="/admin/media">← Images</a>
      </p>
      <h1>
        <code>{doc.id}</code>
      </h1>
      <p className="lede">
        {doc.contentType.startsWith("video/") ? "video" : `${doc.width}×${doc.height}`} · {doc.contentType} · {Math.round(doc.bytes / 1024)} KB · uploaded {new Date(doc.uploadedAt).toLocaleString()} by {doc.uploadedBy}
      </p>
      {message && <div className="notice ok">{message}</div>}
      {actionData?.error && <div className="notice error">{actionData.error}</div>}
      {doc.contentType.startsWith("video/") ? (
        <video src={`/${doc.id}`} controls muted style={{ maxWidth: "100%", maxHeight: 360, border: "1px solid var(--line)" }} />
      ) : (
        <img src={`/${doc.id}`} alt={doc.alt} style={{ maxWidth: "100%", maxHeight: 360, border: "1px solid var(--line)" }} />
      )}
      <h2>Used by</h2>
      {usage.length ? (
        <ul>
          {usage.map((u) => (
            <li key={u}>{u}</li>
          ))}
        </ul>
      ) : (
        <p>Nothing uses this image.</p>
      )}
      {Object.keys(doc.variants).length > 0 && (
        <>
          <h2>Variants</h2>
          <ul>
            {Object.entries(doc.variants).map(([w, p]) => (
              <li key={w}>
                {w} px → <code>{p}</code>
              </li>
            ))}
          </ul>
        </>
      )}
      <h2>Details</h2>
      <Form method="post">
        <div className="field">
          <label htmlFor="alt">Alt text</label>
          <input type="text" id="alt" name="alt" defaultValue={doc.alt} />
        </div>
        <div className="field field-flag">
          <label>
            <input type="checkbox" name="decorative" value="yes" defaultChecked={doc.decorative} /> Decorative
          </label>
        </div>
        <div className="field field-flag">
          <label>
            <input type="checkbox" name="provisional" value="yes" defaultChecked={doc.provisional} /> Provisional photograph
          </label>
        </div>
        <button name="intent" value="update" className="primary">
          Save
        </button>
      </Form>
      <h2>Replace the file</h2>
      <Form method="post" encType="multipart/form-data">
        <p className="lede">The new file takes this image's place everywhere it is used. The address stays the same.</p>
        <div className="field">
          <label htmlFor="file">New file</label>
          <input type="file" id="file" name="file" accept={doc.contentType.startsWith("video/") ? "video/mp4,video/webm" : "image/*"} required />
        </div>
        <div className="field field-flag">
          <label>
            <input type="checkbox" name="provisional" value="yes" defaultChecked={false} /> The replacement is still provisional
          </label>
        </div>
        <button name="intent" value="replace">
          Replace
        </button>
      </Form>
      <h2>Delete</h2>
      <Form method="post" onSubmit={(e) => !confirm("Delete this image from the site's storage?") && e.preventDefault()}>
        <button name="intent" value="delete" className="danger" disabled={usage.length > 0}>
          Delete {usage.length > 0 && "(remove its uses first)"}
        </button>
      </Form>
    </>
  );
}
