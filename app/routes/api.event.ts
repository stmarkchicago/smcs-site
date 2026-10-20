import type { Route } from "./+types/api.event";
import { isEventName, trackEvent } from "~/analytics.server";

/**
 * The beacon from public/track.js: one of the two allowed events, with the page it came from.
 * Anything else is dropped. Nothing about the visitor is read or stored.
 */
export async function action({ request }: Route.ActionArgs) {
  if (request.method !== "POST") return new Response(null, { status: 405 });
  let body: unknown = null;
  try {
    body = await request.json();
  } catch {
    return new Response("Bad request", { status: 400 });
  }
  const { name, page } = (body ?? {}) as { name?: unknown; page?: unknown };
  if (!isEventName(name)) return new Response("Unknown event", { status: 400 });
  const path = typeof page === "string" && page.startsWith("/") ? page.slice(0, 200) : undefined;
  trackEvent(name, path);
  return new Response(null, { status: 204 });
}

export function loader() {
  return new Response(null, { status: 405 });
}
