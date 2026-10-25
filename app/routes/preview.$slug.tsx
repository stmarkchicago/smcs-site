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
  const url = new URL(request.url);
  const live = url.searchParams.get("live");
  return {
    page,
    title: pageTitle(page, site.settings),
    settings: site.settings,
    images: site.images,
    publishedAt: doc.publishedAt,
    /** The block the editor is working on: the frame follows its changes (see the block editor). */
    live: live !== null && /^\d+$/.test(live) ? Number(live) : null,
  };
}

export function meta({ loaderData }: Route.MetaArgs) {
  return [{ title: `Preview: ${loaderData?.title ?? ""}` }, { name: "robots", content: "noindex" }];
}

export function headers() {
  return { "Cache-Control": "no-store" };
}

/**
 * The live-preview script (plain JavaScript; the public pages carry no React runtime). The editor posts
 * the block's fresh HTML and the field being edited; the script swaps the block in, keeps the reveal
 * state, re-runs the design system's script when the block needs it (the stepper), and outlines the
 * element that renders the focused field, found by its text, image or link.
 */
const LIVE_SCRIPT = String.raw`(function () {
  var idx = __LIVE__, main = document.getElementById("main"), hit = null;
  var block = function () { return main.children[idx]; };
  var clear = function () { if (hit) { hit.classList.remove("live-hit"); hit = null; } };
  var plain = function (v) {
    var line = String(v).split("\n").map(function (l) { return l.trim(); }).filter(function (l) { return l && l.charAt(0) !== "#"; })[0] || "";
    return line.replace(/^[-*>]+\s*/, "").replace(/\[\[CONFIRM:[^\]]*\]\]/g, "").replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/\*+/g, "").replace(/\s+/g, " ").trim().toLowerCase();
  };
  var highlight = function (v) {
    clear();
    var b = block(); if (!b || v === undefined || v === null) return;
    v = String(v).trim(); if (!v) return;
    var el = null;
    if (/^(images|videos)\//.test(v)) b.querySelectorAll("img, video").forEach(function (m) { if (!el && (m.getAttribute("src") === "/" + v || m.getAttribute("poster") === "/" + v || m.getAttribute("data-src") === "/" + v)) el = m; });
    if (!el && /^(\/|https?:|mailto:|tel:)/.test(v)) b.querySelectorAll("a[href]").forEach(function (a) { if (!el && a.getAttribute("href") === v) el = a; });
    if (!el) {
      var needle = plain(v).slice(0, 48); if (!needle) return;
      var walker = document.createTreeWalker(b, NodeFilter.SHOW_TEXT), n;
      while ((n = walker.nextNode())) {
        var t = n.textContent.replace(/\s+/g, " ").toLowerCase();
        if (t.indexOf(needle) !== -1 || (needle.length > 12 && needle.indexOf(t.trim()) === 0 && t.trim().length > 3)) { el = n.parentElement; break; }
      }
    }
    if (el) { hit = el; el.classList.add("live-hit"); el.scrollIntoView({ block: "center", behavior: "smooth" }); }
  };
  var swap = function (html, focus) {
    var old = block(); if (!old) return;
    var tpl = document.createElement("template"); tpl.innerHTML = html;
    // React hoists a block's <link rel="preload"> into the head of a document; rendered alone it comes first.
    var fresh = Array.prototype.find.call(tpl.content.children, function (el) { return !/^(LINK|SCRIPT|STYLE|META)$/.test(el.tagName); });
    if (!fresh) return;
    old.replaceWith(fresh);
    if (fresh.hasAttribute("data-reveal")) fresh.classList.add("is-in");
    fresh.querySelectorAll("[data-reveal]").forEach(function (el) { el.classList.add("is-in"); });
    if (fresh.hasAttribute("data-stepper") || fresh.querySelector("[data-stepper]")) {
      var s = document.createElement("script"); s.src = "/site.js?live=" + Date.now(); document.body.appendChild(s);
    }
    if (focus) setTimeout(function () { highlight(focus); }, 30);
  };
  window.addEventListener("message", function (e) {
    if (e.origin !== location.origin || !e.data || typeof e.data !== "object") return;
    var m = e.data;
    if (m.type === "smcs-block") swap(m.html, m.focus);
    else if (m.type === "smcs-focus") highlight(m.value);
    else if (m.type === "smcs-blur") clear();
  });
  document.body.classList.add("live-frame");
  window.addEventListener("load", function () {
    var b = block(); if (b) setTimeout(function () { b.scrollIntoView({ block: "start" }); }, 60);
    if (window.parent !== window) window.parent.postMessage({ type: "smcs-ready" }, location.origin);
  });
})();`;

export default function Preview({ loaderData }: Route.ComponentProps) {
  const { page, settings, images, live } = loaderData;
  const ctx = createCtx({ settings, images, showCaptions: settings.showProvisionalCaptions, path: page.path, page: { title: page.title, section: page.section } });
  return (
    <>
      <div className={live === null ? "preview-banner" : "preview-banner live"}>
        <span>{live === null ? `Draft preview of ${page.title}. Nothing here is live.` : `Live preview of block ${live + 1} on ${page.title}. Nothing here is saved or live.`}</span>
        <a href={`/admin/pages/${page.slug}`}>Back to the editor</a>
      </div>
      <main id="main">{page.blocks.map((block, i) => renderBlock(block, i + 1, ctx, page.blocks))}</main>
      {live !== null && <script dangerouslySetInnerHTML={{ __html: LIVE_SCRIPT.replace("__LIVE__", String(live)) }} />}
    </>
  );
}
