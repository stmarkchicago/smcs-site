import { getMediaStore } from "~/cms/media";
import type { Route } from "./+types/images";

/** Every image is served from the site's own storage (punch list §3), whatever store holds it. */
export async function loader({ params }: Route.LoaderArgs) {
  const name = params["*"] ?? "";
  if (!name || name.includes("..")) throw new Response("Not found", { status: 404 });
  const store = await getMediaStore();
  const file = await store.get("images/" + name);
  if (!file) throw new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(file.bytes), {
    headers: {
      "Content-Type": file.contentType,
      "Content-Length": String(file.bytes.length),
      "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
    },
  });
}
