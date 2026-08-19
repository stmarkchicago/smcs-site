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
    // The bar of short phrases between the nav and the homepage hero.
    identityBarItems: [
        'Coptic Orthodox',
        'Early Childhood through Middle School',
        'Christian Classical Education',
        'Ancient Faith, Living Tradition',
    ],
    logoUrl: '',
    crossImageUrl: '',
    // Every editable text string on the Home page — matches the current
    // live copy exactly, so adding these fields changes nothing visually
    // until staff actually edit them in /admin/settings.
    home: {
        heroTagline: 'Ancient Christianity Forming the Whole Child',
        heroSubtitle: 'Coptic Orthodox · Christian Classical Education',
        heroIntro: 'A Coptic Orthodox, Christian Classical school in Burr Ridge, Illinois, combining the Montessori method in the earliest years with Christian Classical education as children grow into reason and expression.',
        heroButtons: [
            { label: 'Inquire', url: 'CALENDLY', style: 'primary' },
            { label: 'Visit', url: '/admissions/visit', style: 'outline' },
            { label: 'Apply', url: '/admissions/apply', style: 'gold' },
        ],
        programsHeading: 'A Path from Infancy to Adolescence',
        faithHeading: 'Faith & Formation',
        faithBody: "Rooted in the Catechetical School of Alexandria and the Coptic Orthodox tradition, our formation is not a subject apart from learning but its foundation — nurturing children toward virtue as the Garden nurtures growth, and sheltering them as the Ark shelters a community of faith.",
        admissionsHeading: 'Come and See',
        admissionsBody: "We'd love to welcome your family for a visit and answer your questions about life at St. Mark's.",
        admissionsButtons: [
            { label: 'Inquire', url: 'CALENDLY', style: 'primary' },
            { label: 'Tuition & Scholarships', url: '/admissions/tuition-scholarships', style: 'gold' },
        ],
    },
};
async function settingsHandler(req) {
    const container = await (0, cosmos_1.getContainer)('settings');
    if (req.method === 'GET') {
        const { resource } = await container.item(SETTINGS_ID, SETTINGS_ID).read();
        // Merge with defaults so a document saved before a field existed (e.g.
        // "home", "logoUrl", or the button arrays) still returns a complete,
        // usable object.
        return {
            jsonBody: resource
                ? {
                    ...DEFAULTS,
                    ...resource,
                    social: { ...DEFAULTS.social, ...(resource.social || {}) },
                    ctaDestinations: { ...DEFAULTS.ctaDestinations, ...(resource.ctaDestinations || {}) },
                    home: {
                        ...DEFAULTS.home,
                        ...(resource.home || {}),
                        heroButtons: resource.home?.heroButtons ?? DEFAULTS.home.heroButtons,
                        admissionsButtons: resource.home?.admissionsButtons ?? DEFAULTS.home.admissionsButtons,
                    },
                    identityBarItems: resource.identityBarItems ?? DEFAULTS.identityBarItems,
                    logoUrl: resource.logoUrl ?? DEFAULTS.logoUrl,
                    crossImageUrl: resource.crossImageUrl ?? DEFAULTS.crossImageUrl,
                }
                : DEFAULTS,
        };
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
