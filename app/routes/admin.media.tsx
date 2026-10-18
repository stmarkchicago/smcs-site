import { Form } from "react-router";
import type { Route } from "./+types/admin.media";
import { requireUser } from "~/cms/auth.server";
import { getRepository } from "~/cms/repository";
import { CmsError, uploadMedia } from "~/cms/service";

/** The image library: upload with alt text, see every image the site holds (punch list §3 Images). */
export async function loader({ request }: Route.LoaderArgs) {
  await requireUser(request);
  const media = (await (await getRepository()).listMedia()).sort((a, b) => a.id.localeCompare(b.id));
  return { media, message: new URL(request.url).searchParams.get("message") };
}

export async function action({ request }: Route.ActionArgs) {
  const user = await requireUser(request);
  const form = await request.formData();
  const file = form.get("file");
  try {
    if (!(file instanceof File)) throw new CmsError("Choose an image file");
    const doc = await uploadMedia(user, file, String(form.get("alt") ?? ""), {
      decorative: form.get("decorative") === "yes",
      provisional: form.get("provisional") === "yes",
    });
    return { message: `Uploaded ${doc.id} (${doc.width}×${doc.height}${Object.keys(doc.variants).length ? `, ${Object.keys(doc.variants).length} WebP variants` : ""}).` };
  } catch (e) {
    if (e instanceof CmsError) return { error: e.message };
    throw e;
  }
}

export function meta() {
  return [{ title: "Images - St. Mark CMS" }];
}

export default function Media({ loaderData, actionData }: Route.ComponentProps) {
  const { media, message } = loaderData;
  return (
    <>
      <h1>Images</h1>
      <p className="lede">
        {media.length} files, all served from the site's own storage. Photographs are converted to WebP with variants at 2400, 1400 and 1200 px; the crest and
        diagrams stay transparent PNG; the crosses stay SVG; videos (MP4 or WebM, for the homepage hero) are kept as uploaded. Alt text is required unless the
        image is decorative.
      </p>
      {(message || actionData?.message) && <div className="notice ok">{message ?? actionData?.message}</div>}
      {actionData?.error && <div className="notice error">{actionData.error}</div>}
      <Form method="post" encType="multipart/form-data">
        <fieldset>
          <legend>Upload an image</legend>
          <div className="field">
            <label htmlFor="file">File</label>
            <input type="file" id="file" name="file" accept="image/*,video/mp4,video/webm" required />
          </div>
          <div className="field">
            <label htmlFor="alt">Alt text</label>
            <input type="text" id="alt" name="alt" />
          </div>
          <div className="field field-flag">
            <label>
              <input type="checkbox" name="decorative" value="yes" /> Decorative (no alt text)
            </label>
          </div>
          <div className="field field-flag">
            <label>
              <input type="checkbox" name="provisional" value="yes" /> Provisional photograph (to be replaced by commissioned photography)
            </label>
          </div>
          <button className="primary">Upload</button>
        </fieldset>
      </Form>
      <div className="grid">
        {media.map((m) => (
          <div className="media-card" key={m.id}>
            <a href={`/admin/media/${m.id.replace(/^(images|videos)\//, "")}`}>
              {m.contentType.startsWith("video/") ? <video src={`/${m.id}`} muted preload="metadata" /> : <img src={`/${m.id}`} alt={m.alt} loading="lazy" />}
            </a>
            <div>
              <a href={`/admin/media/${m.id.replace(/^(images|videos)\//, "")}`}>
                <code>{m.id}</code>
              </a>
            </div>
            <div>
              {m.contentType.startsWith("video/") ? "video" : `${m.width}×${m.height}`} · {Math.round(m.bytes / 1024)} KB
              {m.provisional && (
                <>
                  {" "}
                  <span className="badge draft">provisional</span>
                </>
              )}
              {!m.alt && !m.decorative && (
                <>
                  {" "}
                  <span className="badge confirm">no alt</span>
                </>
              )}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
