"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const functions_1 = require("@azure/functions");
const cosmos_1 = require("../lib/cosmos");
const auth_1 = require("../lib/auth");
const crypto_1 = require("crypto");
async function staffHandler(req, ctx) {
    const container = await (0, cosmos_1.getContainer)('staff');
    const id = req.params.id;
    // Reads are public (the staff directory page shows on the public site).
    // Writes require a logged-in staff member, checked here regardless of
    // which URL route was used to reach this function.
    if (req.method !== 'GET') {
        const denied = (0, auth_1.requireStaffRole)(req);
        if (denied)
            return denied;
    }
    switch (req.method) {
        case 'GET': {
            const { resources } = await container.items.readAll().fetchAll();
            return { jsonBody: resources };
        }
        case 'POST': {
            const body = (await req.json());
            const item = { id: (0, crypto_1.randomUUID)(), ...body };
            await container.items.create(item);
            return { jsonBody: item, status: 201 };
        }
        case 'PUT': {
            if (!id)
                return { status: 400, jsonBody: { error: 'Missing id' } };
            const body = (await req.json());
            await container.item(id, id).replace({ id, ...body });
            return { jsonBody: { id, ...body } };
        }
        case 'DELETE': {
            if (!id)
                return { status: 400, jsonBody: { error: 'Missing id' } };
            await container.item(id, id).delete();
            return { status: 204 };
        }
        default:
            return { status: 405 };
    }
}
functions_1.app.http('staff', {
    route: 'staff/{id?}',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    authLevel: 'anonymous',
    handler: staffHandler,
});
