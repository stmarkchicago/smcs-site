"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const functions_1 = require("@azure/functions");
const storage_blob_1 = require("@azure/storage-blob");
const auth_1 = require("../lib/auth");
const crypto_1 = require("crypto");
const CONTAINER_NAME = 'media';
let containerReady;
function getBlobServiceClient() {
    return storage_blob_1.BlobServiceClient.fromConnectionString(process.env.STORAGE_CONNECTION_STRING);
}
async function ensureContainer() {
    if (!containerReady) {
        containerReady = getBlobServiceClient()
            .getContainerClient(CONTAINER_NAME)
            .createIfNotExists({ access: 'blob' })
            .then(() => undefined);
    }
    return containerReady;
}
async function upload(req) {
    const denied = (0, auth_1.requireStaffRole)(req);
    if (denied)
        return denied;
    const body = (await req.json());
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
    const blobName = `${(0, crypto_1.randomUUID)()}.${ext}`;
    const containerClient = getBlobServiceClient().getContainerClient(CONTAINER_NAME);
    const blockBlobClient = containerClient.getBlockBlobClient(blobName);
    const buffer = Buffer.from(body.dataBase64, 'base64');
    await blockBlobClient.upload(buffer, buffer.length, {
        blobHTTPHeaders: { blobContentType: body.contentType },
    });
    return { jsonBody: { url: blockBlobClient.url } };
}
functions_1.app.http('upload', {
    route: 'upload',
    methods: ['POST'],
    authLevel: 'anonymous',
    handler: upload,
});
