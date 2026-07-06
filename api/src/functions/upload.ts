import { app, HttpRequest, HttpResponseInit } from '@azure/functions';
import { BlobServiceClient } from '@azure/storage-blob';
import { requireStaffRole } from '../lib/auth';
import { randomUUID } from 'crypto';

const CONTAINER_NAME = 'media';
let containerReady: Promise<void> | undefined;

function getBlobServiceClient(): BlobServiceClient {
  return BlobServiceClient.fromConnectionString(process.env.STORAGE_CONNECTION_STRING!);
}

async function ensureContainer(): Promise<void> {
  if (!containerReady) {
    containerReady = getBlobServiceClient()
      .getContainerClient(CONTAINER_NAME)
      .createIfNotExists({ access: 'blob' })
      .then(() => undefined);
  }
  return containerReady;
}

async function upload(req: HttpRequest): Promise<HttpResponseInit> {
  const denied = requireStaffRole(req);
  if (denied) return denied;

  const body = (await req.json()) as { filename?: string; contentType?: string; dataBase64?: string };
  if (!body.filename || !body.contentType || !body.dataBase64) {
    return { status: 400, jsonBody: { error: 'filename, contentType, and dataBase64 are required' } };
  }

  if (!body.contentType.startsWith('image/')) {
    return { status: 400, jsonBody: { error: 'Only image uploads are allowed' } };
  }
  const approxBytes = (body.dataBase64.length * 3) / 4;
  if (approxBytes > 10 * 1024 * 1024) {
    return { status: 400, jsonBody: { error: 'Image must be under 10MB' } };
  }

  await ensureContainer();

  const ext = body.filename.includes('.') ? body.filename.split('.').pop() : 'jpg';
  const blobName = `${randomUUID()}.${ext}`;
  const containerClient = getBlobServiceClient().getContainerClient(CONTAINER_NAME);
  const blockBlobClient = containerClient.getBlockBlobClient(blobName);

  const buffer = Buffer.from(body.dataBase64, 'base64');
  await blockBlobClient.upload(buffer, buffer.length, {
    blobHTTPHeaders: { blobContentType: body.contentType },
  });

  return { jsonBody: { url: blockBlobClient.url } };
}

app.http('upload', {
  route: 'upload',
  methods: ['POST'],
  authLevel: 'anonymous',
  handler: upload,
});