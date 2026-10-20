/**
 * The content repository. Phase 1 reads the imported package from data/site.json;
 * the CMS phase replaces this module with the Cosmos-backed repository behind the
 * same functions, so no route or block changes.
 */
import site from "../../data/site.json" with { type: "json" };
import type { ImageSizes, Page, SiteSettings } from "./types";

export type { Page, SiteSettings } from "./types";

const pages = site.pages as unknown as Page[];
const byPath = new Map(pages.map((p) => [p.path, p]));

export function getSettings(): SiteSettings {
  return site.settings as SiteSettings;
}

export function getImages(): ImageSizes {
  return site.images;
}

export function normalizePath(pathname: string): string {
  if (pathname.length > 1 && pathname.endsWith("/")) pathname = pathname.slice(0, -1);
  return pathname || "/";
}

export function getPage(pathname: string): Page | undefined {
  return byPath.get(normalizePath(pathname));
}

export function listPages(): Page[] {
  return pages;
}

export function getRedirect(pathname: string): string | undefined {
  const p = normalizePath(pathname);
  return site.settings.redirects.find((r) => r.from === p)?.to;
}

/** "Page - St. Mark Christian School"; the homepage carries its own full title. */
export function pageTitle(page: Page): string {
  return page.path === "/" ? site.settings.homeTitle : page.title + site.settings.titleSuffix;
}
