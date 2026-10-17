import type { Route } from "./+types/preview.$slug";
import { requireUser } from "~/cms/auth.server";
import { getRepository, readPublishedSite } from "~/cms/repository";
import { getPageDoc } from "~/cms/service";
import { resolvePage } from "~/cms/resolve";
import { createCtx } from "~/lib/render";
import { renderBlock } from "~/blocks";
import { pageTitle } from "~/lib/site.server";

/** The draft of a page, rendered exactly as the public page would be, for signed-in editors. */
export async function loader({ request, params }: Route.LoaderArgs) {
  await requireUser(request);
  const doc = await getPageDoc(params.slug);
  const repo = await getRepository();
  const site = await readPublishedSite(repo);
  if (!site) throw new Response("No site", { status: 500 });
  const page = resolvePage(doc.draft, site.collections);
  return { page, title: pageTitle(page, site.settings), settings: site.settings, images: site.images, publishedAt: doc.publishedAt };
}

export function meta({ loaderData }: Route.MetaArgs) {
  return [{ title: `Preview: ${loaderData?.title ?? ""}` }, { name: "robots", content: "noindex" }];
}

export function headers() {
  return { "Cache-Control": "no-store" };
}

export default function Preview({ loaderData }: Route.ComponentProps) {
  const { page, settings, images } = loaderData;
  const ctx = createCtx({ settings, images, showCaptions: settings.showProvisionalCaptions, path: page.path, page: { title: page.title, section: page.section } });
  return (
    <>
      <div className="preview-banner">
        <span>Draft preview of {page.title}. Nothing here is live.</span>
        <a href={`/admin/pages/${page.slug}`}>Back to the editor</a>
      </div>
      <main id="main">{page.blocks.map((block, i) => renderBlock(block, i + 1, ctx, page.blocks))}</main>
    </>
  );
}
