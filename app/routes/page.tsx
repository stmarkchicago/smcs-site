import { data, redirect } from "react-router";
import type { Route } from "./+types/page";
import { getImages, getPage, getRedirect, getSettings, pageTitle } from "~/lib/site.server";
import { createCtx } from "~/lib/render";
import { renderBlock } from "~/blocks";

export async function loader({ request }: Route.LoaderArgs) {
  const url = new URL(request.url);
  const to = await getRedirect(url.pathname);
  // A page can be moved back in the CMS, so a browser must not keep a redirect for good: the same minute as a page.
  if (to) throw redirect(to, { status: 301, headers: { "Cache-Control": "public, max-age=60" } });
  const page = await getPage(url.pathname);
  if (!page) throw data({ message: "Page not found" }, { status: 404 });
  const settings = await getSettings();
  return { page, title: pageTitle(page, settings), settings, images: await getImages(), showConfirms: process.env.SHOW_CONFIRM_MARKS === "true" };
}

export function meta({ loaderData }: Route.MetaArgs) {
  if (!loaderData) return [{ title: "Page not found - St. Mark Christian School" }];
  return [
    { title: loaderData.title },
    { name: "description", content: loaderData.page.description },
  ];
}

export function headers() {
  return { "Cache-Control": "public, max-age=60, must-revalidate" };
}

export default function Page({ loaderData }: Route.ComponentProps) {
  const { page, settings, images, showConfirms } = loaderData;
  const ctx = createCtx({
    settings,
    images,
    showCaptions: settings.showProvisionalCaptions,
    showConfirms,
    path: page.path,
    page: { title: page.title, section: page.section },
  });
  return (
    <main id="main">
      {page.blocks.map((block, i) => renderBlock(block, i + 1, ctx, page.blocks))}
    </main>
  );
}
