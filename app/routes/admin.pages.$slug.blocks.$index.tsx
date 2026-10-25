import { useRef } from "react";
import { Form, redirect } from "react-router";
import type { Route } from "./+types/admin.pages.$slug.blocks.$index";
import { requireUser } from "~/cms/auth.server";
import { BLOCK_SPECS, type Block, type BlockType } from "~/schema/blocks.generated";
import { getRepository } from "~/cms/repository";
import { getTypes } from "~/cms/objects";
import { Field, readFields, readItems } from "~/cms/forms";
import { CmsError, emptyItem, getPageDoc, updateBlock, validateBlock } from "~/cms/service";
import { PreviewFrame } from "~/cms/preview-frame";

/** The CMS shell widens for this route: the form sits beside the live preview. */
export const handle = { wide: true };

export async function loader({ request, params }: Route.LoaderArgs) {
  await requireUser(request);
  const doc = await getPageDoc(params.slug);
  const index = Number(params.index);
  const block = doc.draft.blocks[index];
  if (!block) throw new Response("No such block", { status: 404 });
  const repo = await getRepository();
  const media = (await repo.listMedia()).map((m) => m.id).sort();
  const collections = (await getTypes(repo)).filter((t) => t.kind === "collection").map((t) => t.name);
  const url = new URL(request.url);
  return { slug: params.slug, index, block, spec: BLOCK_SPECS[block.type], media, collections, title: doc.draft.title, message: url.searchParams.get("message") };
}

function readBlock(form: FormData, type: BlockType) {
  const spec = BLOCK_SPECS[type];
  const fields = readFields(form, "f.", spec.fields);
  const count = Number(form.get("itemCount") ?? 0);
  const items = spec.items ? readItems(form, count, spec.items.fields) : [];
  return { type, fields, items };
}

export async function action({ request, params }: Route.ActionArgs) {
  const user = await requireUser(request);
  const form = await request.formData();
  const intent = String(form.get("intent") ?? "save");
  const index = Number(params.index);
  const doc = await getPageDoc(params.slug);
  const current = doc.draft.blocks[index];
  if (!current) throw new Response("No such block", { status: 404 });
  const candidate = readBlock(form, current.type);
  const here = `/admin/pages/${params.slug}/blocks/${index}`;
  try {
    if (intent === "add-item") {
      candidate.items.push(emptyItem(current.type));
      await updateBlock(user, params.slug, index, candidate as Block);
      return redirect(here + "#item-" + (candidate.items.length - 1));
    }
    if (intent.startsWith("remove-item:")) {
      candidate.items.splice(Number(intent.split(":")[1]), 1);
      await updateBlock(user, params.slug, index, candidate as Block);
      return redirect(here);
    }
    if (intent.startsWith("move-item:")) {
      const [, i, dir] = intent.split(":");
      const a = Number(i);
      const b = dir === "up" ? a - 1 : a + 1;
      if (b >= 0 && b < candidate.items.length) [candidate.items[a], candidate.items[b]] = [candidate.items[b], candidate.items[a]];
      await updateBlock(user, params.slug, index, candidate as Block);
      return redirect(here);
    }
    const result = validateBlock(candidate);
    if (!result.ok) return { error: "The block has errors and was not saved", issues: result.issues };
    await updateBlock(user, params.slug, index, result.block);
    return redirect(intent === "save-back" ? `/admin/pages/${params.slug}?message=${encodeURIComponent(`Block ${index + 1} saved to the draft.`)}` : here + "?message=Saved+to+the+draft.");
  } catch (e) {
    if (e instanceof CmsError) return { error: e.message, issues: e.issues };
    throw e;
  }
}

export function meta({ loaderData }: Route.MetaArgs) {
  return [{ title: `${loaderData?.block.type ?? "Block"} - St. Mark CMS` }];
}

export default function BlockEditor({ loaderData, actionData }: Route.ComponentProps) {
  const { slug, index, block, spec, media, collections, title, message } = loaderData;
  const fields = block.fields as Record<string, unknown>;
  const items = (block.items ?? []) as Record<string, unknown>[];
  const hasSource = !!fields.source;
  const formRef = useRef<HTMLFormElement>(null);
  return (
    <>
      <p>
        <a href={`/admin/pages/${slug}`}>← {title}</a>
      </p>
      <h1>
        Block {index + 1}: {block.type}
      </h1>
      <p className="lede">{spec.description}</p>
      {message && <div className="notice ok">{message}</div>}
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
      <div className="editor-split">
        <Form method="post" ref={formRef} className="editor-form">
          <input type="hidden" name="itemCount" value={items.length} />
          {spec.fields
            .filter((f) => f.name !== "mockup_note")
            .map((f) =>
              f.name === "source" ? (
                <Field spec={{ ...f, type: "enum", values: ["", ...collections] }} value={fields.source} name="f.source" key={f.name} />
              ) : (
                <Field spec={f} value={fields[f.name]} name={`f.${f.name}`} mediaIds={media} key={f.name} />
              ),
            )}
          {typeof fields.mockup_note === "string" && fields.mockup_note && (
            <div className="notice">
              <strong>Mockup note (review aid, not published):</strong> {fields.mockup_note}
              <input type="hidden" name="f.mockup_note" value={fields.mockup_note} />
            </div>
          )}
          {spec.items && (
            <>
              <h2>
                Items ({items.length}; {spec.items.min} to {spec.items.max})
              </h2>
              {hasSource && (
                <div className="notice">
                  This block takes its items from the <strong>{String(fields.source)}</strong> collection; edit them under Collections. Items listed here are ignored while a source is set.
                </div>
              )}
              {items.map((it, i) => (
                <fieldset key={i} id={`item-${i}`}>
                  <legend>
                    Item {i + 1}
                    <span className="actions" style={{ display: "inline-flex", marginLeft: ".75rem" }}>
                      <button name="intent" value={`move-item:${i}:up`} className="small" disabled={i === 0}>
                        ↑
                      </button>
                      <button name="intent" value={`move-item:${i}:down`} className="small" disabled={i === items.length - 1}>
                        ↓
                      </button>
                      <button name="intent" value={`remove-item:${i}`} className="small danger">
                        Remove
                      </button>
                    </span>
                  </legend>
                  {spec.items!.fields.map((f) => (
                    <Field spec={f} value={it[f.name]} name={`i.${i}.${f.name}`} mediaIds={media} mdRows={4} key={f.name} />
                  ))}
                </fieldset>
              ))}
              <button name="intent" value="add-item" disabled={items.length >= spec.items.max}>
                Add an item
              </button>
            </>
          )}
          <div className="actions" style={{ marginTop: "1.5rem" }}>
            <button name="intent" value="save" className="primary">
              Save to the draft
            </button>
            <button name="intent" value="save-back">
              Save and return to the page
            </button>
            <a className="btn" href={`/preview/${slug}`} target="_blank" rel="noreferrer">
              Preview the whole draft
            </a>
          </div>
        </Form>
        <PreviewFrame src={`/preview/${slug}?live=${index}`} slug={slug} index={index} formRef={formRef} label="the block" />
      </div>
    </>
  );
}
