import { renderToStaticMarkup } from "react-dom/server";
import type { Route } from "./+types/api.preview-block";
import { requireUser } from "~/cms/auth.server";
import { BLOCK_SPECS, BlockSchema, type Block } from "~/schema/blocks.generated";
import { readFields, readItems } from "~/cms/forms";
import { getRepository, readPublishedSite } from "~/cms/repository";
import { getPageDoc } from "~/cms/service";
import { resolvePage } from "~/cms/resolve";
import { createCtx } from "~/lib/render";
import { renderBlock } from "~/blocks";

/**
 * The live preview behind the block editor: the block exactly as the editor's form has it now, rendered
 * by the public renderer into the draft page, returned as HTML for the preview frame to swap in. Nothing
 * is saved. Values the schema rejects are still rendered where they can be, with the issues listed.
 */
export async function action({ request }: Route.ActionArgs) {
  await requireUser(request);
  const form = await request.formData();
  const slug = String(form.get("slug") ?? "");
  const index = Number(form.get("index"));
  const doc = await getPageDoc(slug);
  const current = doc.draft.blocks[index];
  if (!current) return Response.json({ error: "No such block" }, { status: 404 });
  const spec = BLOCK_SPECS[current.type];
  const candidate = {
    type: current.type,
    fields: readFields(form, "f.", spec.fields),
    items: spec.items ? readItems(form, Number(form.get("itemCount") ?? 0), spec.items.fields) : [],
  };
  const parsed = BlockSchema.safeParse(candidate);
  const issues = parsed.success ? [] : parsed.error.issues.map((i) => `${i.path.join(".") || "block"}: ${i.message}`);
  const site = await readPublishedSite(await getRepository());
  if (!site) return Response.json({ error: "The CMS holds no site yet" }, { status: 500 });
  const draft = structuredClone(doc.draft);
  draft.blocks[index] = (parsed.success ? parsed.data : candidate) as Block;
  const page = resolvePage(draft, site.collections);
  const ctx = createCtx({ settings: site.settings, images: site.images, showCaptions: site.settings.showProvisionalCaptions, showConfirms: true, path: page.path, page: { title: page.title, section: page.section } });
  try {
    // The blocks before this one are rendered first so that the CONFIRM numbering matches the page.
    for (let i = 0; i < index; i++) renderToStaticMarkup(<>{renderBlock(page.blocks[i], i + 1, ctx, page.blocks)}</>);
    const html = renderToStaticMarkup(<>{renderBlock(page.blocks[index], index + 1, ctx, page.blocks)}</>);
    return Response.json({ html, issues });
  } catch (e) {
    return Response.json({ error: `The block cannot be shown with these values: ${(e as Error).message}`, issues }, { status: 422 });
  }
}

export function loader() {
  return new Response(null, { status: 405 });
}
