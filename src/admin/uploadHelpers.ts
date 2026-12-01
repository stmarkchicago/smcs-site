// Shared helpers for every admin upload (image fields, gallery, text editor).

const MAX_SIDE = 2400;          // longest edge in pixels after resizing
const JPEG_QUALITY = 0.86;
const SKIP_RESIZE_UNDER = 600 * 1024; // small files are sent as-is

export function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve((reader.result as string).split(',')[1]);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

// Shrinks large photos in the browser before upload, so full-size camera and
// phone photos go through quickly and pages load fast. GIFs and SVGs are left alone.
export async function prepareImage(file: File): Promise<{ blob: Blob; type: string; name: string }> {
  const untouched = { blob: file as Blob, type: file.type, name: file.name };
  if (!file.type.startsWith('image/') || file.type === 'image/gif' || file.type === 'image/svg+xml') return untouched;

  let bitmap: ImageBitmap;
  try { bitmap = await createImageBitmap(file); } catch { return untouched; }
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  if (scale === 1 && file.size < SKIP_RESIZE_UNDER) { bitmap.close(); return untouched; }

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) { bitmap.close(); return untouched; }
  // White behind any transparent areas, since the result is saved as JPEG.
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const blob: Blob | null = await new Promise((r) => canvas.toBlob(r, 'image/jpeg', JPEG_QUALITY));
  if (!blob || blob.size >= file.size) return untouched;
  const base = file.name.replace(/\.[^.]+$/, '') || 'image';
  return { blob, type: 'image/jpeg', name: `${base}.jpg` };
}

export function friendlyError(e: unknown): string {
  const status = (e as { status?: number })?.status;
  const msg = (e as Error)?.message ?? '';
  if (status === 401) return 'Your sign-in has expired. Refresh the page, sign in again, and retry.';
  if (status === 403) return 'Your account is not on the staff list for this site, so it cannot upload.';
  if (status === 413) return 'That file is still too large. Try a smaller image.';
  if (status === 400 && msg) return msg;
  if (status && status >= 500) return 'The server could not save the file (storage problem). Please tell the site administrator.';
  return `Upload failed${msg ? `: ${msg}` : ''}. You can also paste an image address instead.`;
}
