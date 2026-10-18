/**
 * The media store holds the image bytes; the repository holds their metadata.
 * Local files for development and tests, Azure Blob Storage in production
 * (AZURE_STORAGE_CONNECTION_STRING or AZURE_STORAGE_ACCOUNT + managed identity).
 *
 * Every image is served from the site's own storage at /images/<name> (punch list §3).
 */
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, extname, join } from "node:path";
import sharp from "sharp";

export interface MediaStore {
  put(path: string, bytes: Buffer, contentType: string): Promise<void>;
  get(path: string): Promise<{ bytes: Buffer; contentType: string } | null>;
  delete(path: string): Promise<void>;
  exists(path: string): Promise<boolean>;
}

export const CONTENT_TYPES: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".gif": "image/gif",
  ".pdf": "application/pdf",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
};

export function isVideo(path: string): boolean {
  return /\.(mp4|webm)$/i.test(path);
}

export function contentTypeFor(path: string): string {
  return CONTENT_TYPES[extname(path).toLowerCase()] ?? "application/octet-stream";
}

export class LocalMediaStore implements MediaStore {
  constructor(private root: string) {
    mkdirSync(root, { recursive: true });
  }
  private file(path: string) {
    if (path.includes("..")) throw new Error("invalid media path");
    return join(this.root, path);
  }
  async put(path: string, bytes: Buffer) {
    const f = this.file(path);
    mkdirSync(dirname(f), { recursive: true });
    writeFileSync(f, bytes);
  }
  async get(path: string) {
    const f = this.file(path);
    if (!existsSync(f)) return null;
    return { bytes: readFileSync(f), contentType: contentTypeFor(path) };
  }
  async delete(path: string) {
    rmSync(this.file(path), { force: true });
  }
  async exists(path: string) {
    return existsSync(this.file(path));
  }
}

export class BlobMediaStore implements MediaStore {
  private constructor(private container: import("@azure/storage-blob").ContainerClient) {}

  static async create(): Promise<BlobMediaStore> {
    const { BlobServiceClient } = await import("@azure/storage-blob");
    const containerName = process.env.AZURE_STORAGE_CONTAINER ?? "media";
    let service: import("@azure/storage-blob").BlobServiceClient;
    if (process.env.AZURE_STORAGE_CONNECTION_STRING) {
      service = BlobServiceClient.fromConnectionString(process.env.AZURE_STORAGE_CONNECTION_STRING);
    } else {
      const { DefaultAzureCredential } = await import("@azure/identity");
      service = new BlobServiceClient(`https://${process.env.AZURE_STORAGE_ACCOUNT}.blob.core.windows.net`, new DefaultAzureCredential());
    }
    const container = service.getContainerClient(containerName);
    await container.createIfNotExists();
    return new BlobMediaStore(container);
  }
  async put(path: string, bytes: Buffer, contentType: string) {
    await this.container.getBlockBlobClient(path).uploadData(bytes, { blobHTTPHeaders: { blobContentType: contentType } });
  }
  async get(path: string) {
    const blob = this.container.getBlockBlobClient(path);
    if (!(await blob.exists())) return null;
    const bytes = await blob.downloadToBuffer();
    const props = await blob.getProperties();
    return { bytes, contentType: props.contentType ?? contentTypeFor(path) };
  }
  async delete(path: string) {
    await this.container.getBlockBlobClient(path).deleteIfExists();
  }
  async exists(path: string) {
    return this.container.getBlockBlobClient(path).exists();
  }
}

let store: MediaStore | null = null;
export async function getMediaStore(): Promise<MediaStore> {
  if (store) return store;
  if (process.env.AZURE_STORAGE_CONNECTION_STRING || process.env.AZURE_STORAGE_ACCOUNT) store = await BlobMediaStore.create();
  else store = new LocalMediaStore(process.env.CMS_MEDIA_DIR ?? "data/cms/media");
  return store;
}
export function setMediaStore(s: MediaStore | null) {
  store = s;
}

/** The sizes the directive sets (§6.9): heroes 2400, panels 1400, tiles 1200; nothing is enlarged. */
export const VARIANT_WIDTHS = [2400, 1400, 1200];

export interface ProcessedImage {
  width: number;
  height: number;
  contentType: string;
  bytes: Buffer;
  variants: { width: number; bytes: Buffer }[];
}

/**
 * Photographs become WebP (the directive's preferred format); the crest, diagrams and crosses
 * keep their format (transparent PNG, SVG). Variants are WebP at the standard widths, never enlarged.
 */
export async function processImage(input: Buffer, fileName: string): Promise<ProcessedImage> {
  const ext = extname(fileName).toLowerCase();
  if (ext === ".svg") {
    const text = input.toString("utf8");
    const w = /\swidth="([\d.]+)/.exec(text);
    const h = /\sheight="([\d.]+)/.exec(text);
    return { width: Number(w?.[1] ?? 0), height: Number(h?.[1] ?? 0), contentType: "image/svg+xml", bytes: input, variants: [] };
  }
  const image = sharp(input, { failOn: "none" });
  const meta = await image.metadata();
  const width = meta.width ?? 0;
  const height = meta.height ?? 0;
  const keepsFormat = ext === ".png"; // transparent PNG for the crest and diagrams
  const main = keepsFormat ? input : await sharp(input).rotate().webp({ quality: 85 }).toBuffer();
  const variants: ProcessedImage["variants"] = [];
  if (!keepsFormat) {
    for (const w of VARIANT_WIDTHS) {
      if (w >= width) continue;
      variants.push({ width: w, bytes: await sharp(input).rotate().resize({ width: w }).webp({ quality: 85 }).toBuffer() });
    }
  }
  return { width, height, contentType: keepsFormat ? "image/png" : "image/webp", bytes: main, variants };
}

/** A safe storage name for an upload: lower-case, hyphens, the right extension. */
export function mediaPathFor(fileName: string, converted: boolean): string {
  const base = fileName
    .replace(/\.[^.]+$/, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  const ext = converted ? ".webp" : extname(fileName).toLowerCase();
  if (isVideo(fileName)) return `videos/${base || "clip"}${ext}`;
  return `images/${base || "image"}${ext}`;
}

/** An image is processed (WebP, variants); a video is kept as uploaded, MP4 or WebM, no variants. */
export async function processMedia(input: Buffer, fileName: string): Promise<ProcessedImage> {
  if (isVideo(fileName)) return { width: 0, height: 0, contentType: contentTypeFor(fileName), bytes: input, variants: [] };
  return processImage(input, fileName);
}

export function variantPath(path: string, width: number): string {
  return path.replace(/\.[^.]+$/, `.${width}.webp`);
}
