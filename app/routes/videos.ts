import { getMediaStore } from "~/cms/media";
import type { Route } from "./+types/videos";

/**
 * Videos are served from the site's own storage like the images, with byte ranges, which
 * players ask for to start playing before the whole file has arrived.
 */
export async function loader({ request, params }: Route.LoaderArgs) {
  const name = params["*"] ?? "";
  if (!name || name.includes("..")) throw new Response("Not found", { status: 404 });
  const file = await (await getMediaStore()).get("videos/" + name);
  if (!file) throw new Response("Not found", { status: 404 });
  const total = file.bytes.length;
  const headers: Record<string, string> = {
    "Content-Type": file.contentType,
    "Accept-Ranges": "bytes",
    "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
  };
  const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get("range") ?? "");
  if (range && (range[1] || range[2])) {
    const start = range[1] ? Number(range[1]) : Math.max(0, total - Number(range[2]));
    const end = range[1] && range[2] ? Math.min(Number(range[2]), total - 1) : total - 1;
    if (start > end || start >= total) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${total}` } });
    return new Response(new Uint8Array(file.bytes.subarray(start, end + 1)), {
      status: 206,
      headers: { ...headers, "Content-Range": `bytes ${start}-${end}/${total}`, "Content-Length": String(end - start + 1) },
    });
  }
  return new Response(new Uint8Array(file.bytes), { headers: { ...headers, "Content-Length": String(total) } });
}
