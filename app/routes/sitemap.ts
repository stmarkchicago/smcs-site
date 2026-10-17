import { getSettings, listPages } from "~/lib/site.server";

/** A real sitemap listing the twenty-five page addresses (punch list §1). */
export async function loader() {
  const base = (await getSettings()).siteUrl.replace(/\/$/, "");
  const urls = (await listPages())
    .map((p) => `  <url>\n    <loc>${base}${p.path === "/" ? "/" : p.path}</loc>\n  </url>`)
    .join("\n");
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
  return new Response(xml, {
    headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  });
}
