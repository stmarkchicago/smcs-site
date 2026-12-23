/**
 * The CMS's own document types. Pages hold a draft and a published version of the same
 * content; collections hold the records the punch list names (§3 "Content collections");
 * media holds every image with its alt text and sizes; the audit log says who changed what.
 */
import type { Block } from "~/schema/blocks.generated";
import type { Page, SiteSettings } from "~/lib/types";

export type PageContent = Page;

export interface PageDoc {
  /** the slug */
  id: string;
  draft: PageContent;
  published: PageContent | null;
  draftUpdatedAt: string;
  draftUpdatedBy: string;
  publishedAt: string | null;
  publishedBy: string | null;
  /** An archived page is unpublished and kept out of the Dashboard's list until it is restored. */
  archived?: boolean;
  /** The address the page last answered at, kept while it is unpublished or archived; publishing redirects from it if the page has moved. */
  lastPath?: string;
}

/** The name of a collection type (news, events, voices, staff, testimonials, or one an administrator adds). */
export type CollectionName = string;

/** Every record carries the fields its block item takes, so the page renders it as the item. */
export interface CollectionRecord {
  id: string;
  collection: CollectionName;
  /** sort position within the collection (ascending) */
  order: number;
  /** false hides the record from the site without deleting it (staff: active or inactive) */
  active: boolean;
  updatedAt: string;
  updatedBy: string;
  [field: string]: unknown;
}

export interface MediaDoc {
  /** the path the blocks use, e.g. "images/hero-home.jpg" */
  id: string;
  alt: string;
  decorative: boolean;
  width: number;
  height: number;
  contentType: string;
  bytes: number;
  /** generated WebP variants by maximum width, e.g. { "1200": "images/hero-home.1200.webp" } */
  variants: Record<string, string>;
  uploadedAt: string;
  uploadedBy: string;
  /** a provisional photograph, replaced by commissioned photography */
  provisional: boolean;
}

export interface AuditEntry {
  id: string;
  at: string;
  user: string;
  action: string;
  target: string;
  detail?: string;
}

export interface SettingsDoc extends SiteSettings {
  id?: "site";
  updatedAt?: string;
  updatedBy?: string;
}

/** The published site as the public pages read it. */
export interface PublishedSite {
  settings: SiteSettings;
  pages: PageContent[];
  images: Record<string, { width: number; height: number }>;
  collections: Record<CollectionName, CollectionRecord[]>;
}

export interface CmsUser {
  id: string;
  name: string;
  email: string;
  role: "admin" | "editor";
}

export type { Block };
