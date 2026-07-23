"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const functions_1 = require("@azure/functions");
// Static Web Apps calls this endpoint automatically after every login
// (configured via the "rolesSource" setting — see README-DEPLOY.md) and
// merges whatever roles it returns onto the user's session.
//
// Simplest approach: allow-list by email domain or a specific list of
// staff emails, stored as an app setting so you can update it without a
// redeploy. For a small school this is easier to manage than syncing an
// actual AAD security group, though that's the more scalable option later.
async function getRoles(req) {
    const body = (await req.json());
    const email = body.userDetails?.toLowerCase() ?? '';
    const allowList = (process.env.STAFF_EMAIL_ALLOWLIST ?? '')
        .split(',')
        .map((e) => e.trim().toLowerCase())
        .filter(Boolean);
    const roles = allowList.includes(email) ? ['staff'] : [];
    return { jsonBody: { roles } };
}
functions_1.app.http('getRoles', {
    route: 'GetRoles',
    methods: ['POST'],
    authLevel: 'anonymous',
    handler: getRoles,
});
