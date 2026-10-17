/**
 * The content the routes read. Everything comes from the published site in the CMS
 * repository (app/cms); these functions keep the shape the routes and blocks use.
 */
import { getPublishedSite } from "~/cms/site.server";
import { resolvePage } from "~/cms/resolve";
import type { ImageSizes, Page, SiteSettings } from "./types";

export type { Page, SiteSettings } from "./types";

export async function getSettings(): Promise<SiteSettings> {
  return (await getPublishedSite()).settings;
}

export async function getImages(): Promise<ImageSizes> {
  return (await getPublishedSite()).images;
}

export function normalizePath(pathname: string): string {
  if (pathname.length > 1 && pathname.endsWith("/")) pathname = pathname.slice(0, -1);
  return pathname || "/";
}

/** A published page with its collection-bound blocks filled in. */
export async function getPage(pathname: string): Promise<Page | undefined> {
  const site = await getPublishedSite();
  const page = site.pages.find((p) => p.path === normalizePath(pathname));
  return page ? resolvePage(page, site.collections) : undefined;
}

export async function listPages(): Promise<Page[]> {
  return (await getPublishedSite()).pages;
}

export function matchRedirect(redirects: { from: string; to: string }[], pathname: string): string | undefined {
  const p = normalizePath(pathname);
  for (const r of redirects) {
    if (r.from === p) return r.to;
    if (r.from.endsWith("/*") && (p === r.from.slice(0, -2) || p.startsWith(r.from.slice(0, -1)))) return r.to;
  }
  return undefined;
}

export async function getRedirect(pathname: string): Promise<string | undefined> {
  return matchRedirect((await getSettings()).redirects, pathname);
}

/** "Page - St. Mark Christian School"; the homepage carries its own full title. */
export function pageTitle(page: Page, settings: SiteSettings): string {
  return page.path === "/" ? settings.homeTitle : `${page.title} ${settings.titleSuffix.trim()}`;
}
