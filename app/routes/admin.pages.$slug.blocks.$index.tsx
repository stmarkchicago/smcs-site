import { useEffect, useRef, useState } from "react";
import { Form, redirect } from "react-router";
import type { Route } from "./+types/admin.pages.$slug.blocks.$index";
import { requireUser } from "~/cms/auth.server";
import { BLOCK_SPECS, type Block, type BlockType } from "~/schema/blocks.generated";
import { getRepository } from "~/cms/repository";
import { getTypes } from "~/cms/objects";
import { Field, readFields, readItems } from "~/cms/forms";
import { CmsError, emptyItem, getPageDoc, updateBlock, validateBlock } from "~/cms/service";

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

const DESKTOP_WIDTH = 1280;
const PHONE_WIDTH = 390;

/**
 * The live preview pane: the draft page in a frame, following the form as it is typed. Every change
 * (debounced) posts the form to /api/preview-block, which renders the block with the public renderer;
 * the frame swaps the block in and outlines the element that renders the field with focus.
 */
function LivePreview({ slug, index, formRef }: { slug: string; index: number; formRef: React.RefObject<HTMLFormElement | null> }) {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const viewRef = useRef<HTMLDivElement>(null);
  const [device, setDevice] = useState<"desktop" | "phone">("desktop");
  const [status, setStatus] = useState("Loading the draft page…");
  const [scale, setScale] = useState(1);
  const [height, setHeight] = useState(800);

  // Fit the page width to the pane: a desktop page is scaled down, a phone page is shown at size.
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const fit = () => {
      const w = view.clientWidth;
      const h = view.clientHeight;
      const s = device === "desktop" ? Math.min(1, w / DESKTOP_WIDTH) : 1;
      setScale(s);
      setHeight(h / s);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(view);
    return () => ro.disconnect();
  }, [device]);

  useEffect(() => {
    const form = formRef.current;
    const frame = frameRef.current;
    if (!form || !frame) return;
    const target = () => frame.contentWindow;
    let timer: number | undefined;
    let seq = 0;
    const send = async () => {
      const fd = new FormData(form);
      fd.set("slug", slug);
      fd.set("index", String(index));
      const my = ++seq;
      // The field with focus right now, so the frame outlines what it renders after the swap.
      const active = document.activeElement as HTMLInputElement | null;
      const focus = active && form.contains(active) && "value" in active && active.name ? active.value : "";
      setStatus("Updating…");
      try {
        const res = await fetch("/api/preview-block", { method: "POST", body: fd });
        const data = (await res.json()) as { html?: string; issues?: string[]; error?: string };
        if (my !== seq) return;
        if (data.html) {
          target()?.postMessage({ type: "smcs-block", html: data.html, focus }, location.origin);
          setStatus(data.issues?.length ? `Shown with ${data.issues.length} issue${data.issues.length === 1 ? "" : "s"}: ${data.issues[0]}` : "Preview matches the form");
        } else setStatus(data.error ?? "The preview could not be updated");
      } catch {
        if (my === seq) setStatus("The preview could not be updated");
      }
    };
    const onInput = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(send, 350);
    };
    const onFocus = (e: Event) => {
      const t = e.target as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
      if (!t || !("value" in t) || !t.name || t.tagName === "BUTTON") return;
      target()?.postMessage({ type: "smcs-focus", value: t.value }, location.origin);
    };
    const onBlur = () => target()?.postMessage({ type: "smcs-blur" }, location.origin);
    const onMessage = (e: MessageEvent) => {
      if (e.origin === location.origin && e.data?.type === "smcs-ready") {
        setStatus("Preview matches the draft");
        const active = document.activeElement;
        if (active && form.contains(active)) onFocus({ target: active } as unknown as Event);
      }
    };
    form.addEventListener("input", onInput);
    form.addEventListener("change", onInput);
    form.addEventListener("focusin", onFocus);
    form.addEventListener("focusout", onBlur);
    window.addEventListener("message", onMessage);
    return () => {
      window.clearTimeout(timer);
      form.removeEventListener("input", onInput);
      form.removeEventListener("change", onInput);
      form.removeEventListener("focusin", onFocus);
      form.removeEventListener("focusout", onBlur);
      window.removeEventListener("message", onMessage);
    };
  }, [slug, index, formRef]);

  const width = device === "desktop" ? DESKTOP_WIDTH : PHONE_WIDTH;
  return (
    <aside className="live-pane" aria-label="Live preview">
      <div className="live-pane-head">
        <strong>Live preview</strong>
        <span className="status" data-live-status="">
          {status}
        </span>
        <span className="actions">
          <button type="button" className={device === "desktop" ? "small primary" : "small"} onClick={() => setDevice("desktop")}>
            Desktop
          </button>
          <button type="button" className={device === "phone" ? "small primary" : "small"} onClick={() => setDevice("phone")}>
            Phone
          </button>
        </span>
      </div>
      <div className={device === "phone" ? "live-view phone" : "live-view"} ref={viewRef}>
        <iframe
          ref={frameRef}
          title="Live preview of the draft page"
          src={`/preview/${slug}?live=${index}`}
          style={{ width, height, transform: `scale(${scale})` }}
        />
      </div>
    </aside>
  );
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
        <LivePreview slug={slug} index={index} formRef={formRef} />
      </div>
    </>
  );
}
