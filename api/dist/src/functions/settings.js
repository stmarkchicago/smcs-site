"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const functions_1 = require("@azure/functions");
const cosmos_1 = require("../lib/cosmos");
const auth_1 = require("../lib/auth");
// Single-document settings object — global, editable site-wide config.
// id is fixed ("site") since there's only ever one settings record.
const SETTINGS_ID = 'site';
const DEFAULTS = {
    id: SETTINGS_ID,
    phone: '(630) 986-1100',
    email: 'admissions@stmarkchristian.school',
    address: '15W455 79th St., Burr Ridge, IL 60527',
    social: {
        instagram: 'https://www.instagram.com/stmarkchristianschool/',
        facebook: 'https://www.facebook.com/StMarkChristianSchool',
        youtube: 'https://www.youtube.com/channel/UCTynSu0Omz-BRiJSPR4l95Q',
        linkedin: 'https://www.linkedin.com/company/st-mark-christian-montessori',
    },
    calendlyUrl: 'https://calendly.com/REPLACE_ME/tour',
    ctaDestinations: {
        inquire: '/admissions/inquire',
        visit: '/admissions/visit',
        apply: '/admissions/apply',
        tuition: '/admissions/tuition-scholarships',
    },
};
async function settingsHandler(req) {
    const container = await (0, cosmos_1.getContainer)('settings');
    if (req.method === 'GET') {
        const { resource } = await container.item(SETTINGS_ID, SETTINGS_ID).read();
        return { jsonBody: resource ?? DEFAULTS };
    }
    if (req.method === 'PUT') {
        const denied = (0, auth_1.requireStaffRole)(req);
        if (denied)
            return denied;
        const body = (await req.json());
        const updated = { ...DEFAULTS, ...body, id: SETTINGS_ID };
        await container.items.upsert(updated);
        return { jsonBody: updated };
    }
    return { status: 405 };
}
functions_1.app.http('settings', {
    route: 'settings',
    methods: ['GET', 'PUT'],
    authLevel: 'anonymous',
    handler: settingsHandler,
});
