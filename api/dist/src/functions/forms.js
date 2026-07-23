"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const functions_1 = require("@azure/functions");
const cosmos_1 = require("../lib/cosmos");
const auth_1 = require("../lib/auth");
const crypto_1 = require("crypto");
async function forms(req) {
    const container = await (0, cosmos_1.getContainer)('formSubmissions');
    if (req.method === 'POST') {
        const body = (await req.json());
        const item = { id: (0, crypto_1.randomUUID)(), ...body, submittedAt: new Date().toISOString() };
        await container.items.create(item);
        return { status: 201, jsonBody: { ok: true } };
    }
    // GET (listing submissions) is staff-only
    const denied = (0, auth_1.requireStaffRole)(req);
    if (denied)
        return denied;
    const { resources } = await container.items.readAll().fetchAll();
    return { jsonBody: resources.sort((a, b) => (a.submittedAt < b.submittedAt ? 1 : -1)) };
}
functions_1.app.http('forms', {
    route: 'forms',
    methods: ['GET', 'POST'],
    authLevel: 'anonymous',
    handler: forms,
});
// Staff-facing alias so the admin UI's /api/forms-admin call resolves too
functions_1.app.http('adminForms', {
    route: 'forms-admin',
    methods: ['GET'],
    authLevel: 'anonymous',
    handler: forms,
});
