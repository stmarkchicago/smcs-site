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

export async function getRedirect(pathname: string): Promise<string | undefined> {
  const p = normalizePath(pathname);
  return (await getSettings()).redirects.find((r) => r.from === p)?.to;
}

/** "Page - St. Mark Christian School"; the homepage carries its own full title. */
export function pageTitle(page: Page, settings: SiteSettings): string {
  return page.path === "/" ? settings.homeTitle : page.title + settings.titleSuffix;
}
