import { app, HttpRequest, HttpResponseInit } from '@azure/functions';
import { BlobServiceClient } from '@azure/storage-blob';
import { requireStaffRole } from '../lib/auth';
import { randomUUID } from 'crypto';

const CONTAINER_NAME = 'media';
let containerReady: Promise<void> | undefined;

// Images (for photos/galleries) plus common document types (fillable PDF
// forms, Word/Excel documents) — anything else is rejected.
const ALLOWED_CONTENT_TYPES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
];

function isAllowedContentType(contentType: string): boolean {
  return contentType.startsWith('image/') || ALLOWED_CONTENT_TYPES.includes(contentType);
}

function getBlobServiceClient(): BlobServiceClient {
  return BlobServiceClient.fromConnectionString(process.env.STORAGE_CONNECTION_STRING!);
}

async function ensureContainer(): Promise<void> {
  if (!containerReady) {
    containerReady = getBlobServiceClient().getContainerClient(CONTAINER_NAME).createIfNotExists({ access: 'blob' }).then(() => undefined);
  }
  return containerReady;
}

// Every real PDF file starts with these bytes.
function looksLikePdf(buffer: Buffer): boolean {
  return buffer.subarray(0, 1024).includes('%PDF-');
}

async function upload(req: HttpRequest): Promise<HttpResponseInit> {
  const denied = requireStaffRole(req);
  if (denied) return denied;

  const body = (await req.json()) as { filename?: string; contentType?: string; dataBase64?: string };
  if (!body.filename || !body.dataBase64) {
    return { status: 400, jsonBody: { error: 'filename and dataBase64 are required' } };
  }
  const approxBytes = (body.dataBase64.length * 3) / 4;
  if (approxBytes > 20 * 1024 * 1024) return { status: 400, jsonBody: { error: 'File must be under 20MB' } };
  const buffer = Buffer.from(body.dataBase64, 'base64');

  // PDFs are always saved as application/pdf, so browsers and the PDF viewer
  // open them instead of downloading a mystery file. Phones sometimes send a
  // blank or generic type, so the file's own contents decide.
  let contentType = (body.contentType ?? '').toLowerCase();
  let ext = body.filename.includes('.') ? body.filename.split('.').pop()!.toLowerCase() : 'jpg';
  const claimsPdf = contentType === 'application/pdf' || ext === 'pdf';
  if (looksLikePdf(buffer)) {
    contentType = 'application/pdf';
    ext = 'pdf';
  } else if (claimsPdf) {
    return { status: 400, jsonBody: { error: 'That file is not a valid PDF. Try saving it as a PDF again and re-upload.' } };
  }

  if (!contentType || !isAllowedContentType(contentType)) {
    return { status: 400, jsonBody: { error: 'Only images, PDFs, and Word/Excel documents are allowed' } };
  }

  await ensureContainer();
  const blobName = `${randomUUID()}.${ext}`;
  const containerClient = getBlobServiceClient().getContainerClient(CONTAINER_NAME);
  const blockBlobClient = containerClient.getBlockBlobClient(blobName);
  await blockBlobClient.upload(buffer, buffer.length, { blobHTTPHeaders: { blobContentType: contentType } });
  return { jsonBody: { url: blockBlobClient.url } };
}

// Serves an uploaded PDF from this site's own address. The PDF viewer reads
// files with a script request, which storage would block from another address
// unless CORS were set up. Only plain uploaded names are accepted, and only
// from the media folder, so this can't be used to fetch anything else.
const PDF_NAME = /^[A-Za-z0-9-]{1,80}\.pdf$/;

async function servePdf(req: HttpRequest): Promise<HttpResponseInit> {
  const name = req.params.name ?? '';
  if (!PDF_NAME.test(name)) return { status: 404 };
  const blob = getBlobServiceClient().getContainerClient(CONTAINER_NAME).getBlockBlobClient(name);
  try {
    const buffer = await blob.downloadToBuffer();
    const download = req.query.get('download') === '1';
    // Optional friendly name for the saved file, limited to safe characters.
    const label = (req.query.get('as') ?? '').replace(/[^A-Za-z0-9 _.-]/g, '').trim().slice(0, 80);
    const filename = label ? (label.toLowerCase().endsWith('.pdf') ? label : `${label}.pdf`) : name;
    return {
      body: buffer,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `${download ? 'attachment' : 'inline'}; filename="${filename}"`,
        // Uploaded names are unique and never reused, so the file can be cached.
        'Cache-Control': 'public, max-age=86400',
        'X-Content-Type-Options': 'nosniff',
      },
    };
  } catch (e) {
    if ((e as { statusCode?: number }).statusCode === 404) return { status: 404 };
    throw e;
  }
}

app.http('upload', { route: 'upload', methods: ['POST'], authLevel: 'anonymous', handler: upload });
app.http('pdf', { route: 'pdf/{name}', methods: ['GET'], authLevel: 'anonymous', handler: servePdf });
