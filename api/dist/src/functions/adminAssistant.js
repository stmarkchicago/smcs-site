"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const functions_1 = require("@azure/functions");
const anthropic_1 = require("../lib/anthropic");
const auth_1 = require("../lib/auth");
const SYSTEM_PROMPT = `You are a content-writing assistant for the staff of St. Mark Christian
School's website CMS. Staff will ask you to draft or revise copy for pages,
blog posts, staff bios, or event descriptions. Write in a warm, clear,
professional tone appropriate for a Coptic Orthodox Christian school
serving families in Burr Ridge, IL. Keep drafts concise unless asked for
more length. You are drafting text for a human to review and paste in —
you do not have the ability to publish changes yourself, so never claim
that you've saved or published anything.`;
async function adminAssistant(req) {
    const denied = (0, auth_1.requireStaffRole)(req);
    if (denied)
        return denied;
    const { messages } = (await req.json());
    const reply = await (0, anthropic_1.callClaude)(SYSTEM_PROMPT, messages.map((m) => ({ role: m.role, content: m.text })));
    return { jsonBody: { reply } };
}
functions_1.app.http('adminAssistant', {
    route: 'assistant-admin',
    methods: ['POST'],
    authLevel: 'anonymous', // auth enforced in-function via requireStaffRole
    handler: adminAssistant,
});
