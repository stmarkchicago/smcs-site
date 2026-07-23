"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const functions_1 = require("@azure/functions");
const cosmos_1 = require("../lib/cosmos");
const auth_1 = require("../lib/auth");
const crypto_1 = require("crypto");
async function handler(req) {
    const container = await (0, cosmos_1.getContainer)('testimonials');
    const id = req.params.id;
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
            return { status: 201, jsonBody: item };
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
functions_1.app.http('testimonials', {
    route: 'testimonials/{id?}',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    authLevel: 'anonymous',
    handler,
});
