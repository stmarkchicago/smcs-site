import { getSettings } from "~/lib/site.server";

/** A plain-text robots file that names the sitemap (punch list §1). */
export async function loader() {
  const base = (await getSettings()).siteUrl.replace(/\/$/, "");
  const body = `User-agent: *\nAllow: /\n\nSitemap: ${base}/sitemap.xml\n`;
  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  });
}
