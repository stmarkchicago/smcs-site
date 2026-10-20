/**
 * The school's acceptance checks (punch list §1 "How the school will check it", and §3):
 * plain fetches with no script run.
 *
 *   npm run check:crawl            (server at http://localhost:3000)
 */
import { parse } from "node-html-parser";
import site from "../data/seed/site.json" with { type: "json" };

const BASE = process.env.BASE ?? "http://localhost:3000";
let failures = 0;

function check(name: string, ok: boolean, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? " · " + detail : ""}`);
  if (!ok) failures++;
}

async function get(path: string) {
  const res = await fetch(BASE + path, { redirect: "manual" });
  return { res, text: await res.text() };
}

async function main() {
  const home = await get("/");
  const homeDoc = parse(home.text);
  check("homepage returns its H1", homeDoc.querySelector("h1")?.text.trim() === "Ancient Christianity Forming the Whole Child");
  check("homepage carries the Welcome text", home.text.includes("Choosing a school is choosing the people"));
  check("homepage title", homeDoc.querySelector("title")?.text === "St. Mark Christian School - Ancient Christianity Forming the Whole Child");

  const faqs = await get("/admissions/faqs");
  const faqDoc = parse(faqs.text);
  check("/admissions/faqs returns its H1", faqDoc.querySelector("h1")?.text.trim() === "Frequently Asked Questions");
  check("/admissions/faqs carries the questions and answers", faqs.text.includes("Who is welcome to apply?") && faqs.text.includes("parish membership is not required"));

  const robots = await get("/robots.txt");
  check("robots.txt is plain text and names the sitemap", (robots.res.headers.get("content-type") ?? "").startsWith("text/plain") && /Sitemap: .*\/sitemap\.xml/.test(robots.text));

  const sitemap = await get("/sitemap.xml");
  const locs = sitemap.text.match(/<loc>/g)?.length ?? 0;
  check("sitemap.xml is XML with the twenty-five addresses", (sitemap.res.headers.get("content-type") ?? "").includes("xml") && locs === 25, `${locs} addresses`);

  const missing = await get("/this-page-does-not-exist");
  check("an address that does not exist returns 404", missing.res.status === 404, `status ${missing.res.status}`);

  for (const r of site.settings.redirects) {
    const { res } = await get(r.from);
    check(`301 ${r.from} → ${r.to}`, res.status === 301 && res.headers.get("location") === r.to, `status ${res.status}, location ${res.headers.get("location")}`);
  }

  let noindex = 0, squarespace = 0, googleFonts = 0, badTitle = 0, noDescription = 0, noAlt = 0, jsonLd = 0, emDash = 0;
  for (const page of site.pages) {
    const { text } = await get(page.path);
    const doc = parse(text);
    if (/<meta[^>]+name="robots"[^>]+noindex/.test(text)) noindex++;
    if (text.includes("squarespace")) squarespace++;
    if (text.includes("fonts.googleapis.com") || text.includes("fonts.gstatic.com")) googleFonts++;
    const title = doc.querySelector("title")?.text ?? "";
    if (page.path !== "/" && !title.endsWith(" - St. Mark Christian School")) badTitle++;
    if (title.includes("—")) emDash++;
    if (!doc.querySelector('meta[name="description"]')?.getAttribute("content")) noDescription++;
    for (const img of doc.querySelectorAll("img")) if (!img.hasAttribute("alt")) noAlt++;
    if (text.includes('"@type":"School"')) jsonLd++;
  }
  check("no page carries noindex", noindex === 0, `${noindex} pages`);
  check("no page loads anything from Squarespace", squarespace === 0, `${squarespace} pages`);
  check("fonts are self-hosted, none from Google", googleFonts === 0, `${googleFonts} pages`);
  check('every page title reads "Page - St. Mark Christian School" with a hyphen', badTitle === 0 && emDash === 0, `${badTitle} wrong, ${emDash} with a long dash`);
  check("every page has a description", noDescription === 0, `${noDescription} without`);
  check("every image has an alt attribute", noAlt === 0, `${noAlt} without`);
  check("every page carries the School structured data", jsonLd === site.pages.length, `${jsonLd} of ${site.pages.length}`);

  console.log(failures ? `\n${failures} check(s) failed` : "\nall checks passed");
  process.exitCode = failures ? 1 : 0;
}

main().catch((e) => {
  console.error(e);
  process.exit(2);
});
