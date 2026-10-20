/**
 * The published site as the public pages read it: assembled from the repository and cached
 * in memory. `invalidateSite()` runs after every publish in this process; the TTL covers
 * other replicas.
 */
import { getRepository, readPublishedSite } from "./repository";
import type { PublishedSite } from "./types";

const TTL_MS = Number(process.env.SITE_CACHE_TTL_MS ?? 60_000);
let cache: { site: PublishedSite; at: number } | null = null;

export async function getPublishedSite(): Promise<PublishedSite> {
  if (cache && Date.now() - cache.at < TTL_MS) return cache.site;
  const repo = await getRepository();
  const site = await readPublishedSite(repo);
  if (!site) throw new Error("The CMS holds no site yet: run `npm run cms:seed`.");
  cache = { site, at: Date.now() };
  return site;
}

export function invalidateSite() {
  cache = null;
}
