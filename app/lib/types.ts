/** Shared content types (safe to import from client and server code). */
import settings from "../../tools/seed/settings.json" with { type: "json" };
import type { Block } from "../schema/blocks.generated";

export type SiteSettings = typeof settings;

export interface Page {
  slug: string;
  path: string;
  section: string;
  title: string;
  description: string;
  scriptureNotice: string;
  headerStyle: "bar" | "pill";
  blocks: Block[];
}

export type ImageSizes = Record<string, { width: number; height: number }>;
