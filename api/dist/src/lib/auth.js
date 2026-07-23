"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireStaffRole = requireStaffRole;
exports.getClientPrincipal = getClientPrincipal;
/**
 * Azure Static Web Apps injects this header on every request it proxies to
 * Functions, whether or not the route required auth. We decode it and check
 * for the "staff" role ourselves so write endpoints are safe even if a route
 * pattern in staticwebapp.config.json is ever misconfigured.
 */
function getClientPrincipal(req) {
    const header = req.headers.get('x-ms-client-principal');
    if (!header)
        return null;
    try {
        const decoded = Buffer.from(header, 'base64').toString('utf-8');
        return JSON.parse(decoded);
    }
    catch {
        return null;
    }
}
/** Returns null if the caller is a logged-in staff member, or a 401/403 response otherwise. */
function requireStaffRole(req) {
    const principal = getClientPrincipal(req);
    if (!principal) {
        return { status: 401, jsonBody: { error: 'Sign in required.' } };
    }
    if (!principal.userRoles?.includes('staff')) {
        return { status: 403, jsonBody: { error: 'Your account does not have staff access.' } };
    }
    return null;
}
