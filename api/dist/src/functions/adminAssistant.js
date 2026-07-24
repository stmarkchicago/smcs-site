"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const functions_1 = require("@azure/functions");
const anthropic_1 = require("../lib/anthropic");
const auth_1 = require("../lib/auth");
const cosmos_1 = require("../lib/cosmos");
const SYSTEM_PROMPT = `You are a content assistant for the staff of St. Mark Christian School's
website CMS. You can look up real, current page content using the get_page and list_pages tools
before answering or proposing anything — always check current content before proposing an edit,
rather than guessing what's there.

You have NO ability to save or publish changes directly. When a staff member asks you to make a
change (edit a page, add a section, or create a new page), use the matching propose_* tool to
describe EXACTLY the change you'd make. This does not apply the change — it only shows the staff
member a proposal they must explicitly approve before anything is saved. Always explain what
you're proposing and why in your regular response text, in addition to calling the tool.

Never claim you've saved, published, updated, or created anything — only that you're proposing it
for review. If a request is ambiguous (e.g. which page, which section), ask a clarifying question
instead of guessing and proposing the wrong thing.

Available section types for propose_add_section: richText, gallery, contactCard, schedule,
externalLink, markdown.`;
const TOOLS = [
    {
        name: 'list_pages',
        description: 'Lists every page on the site with its slug and title, so you can find the right page from a description.',
        input_schema: { type: 'object', properties: {}, required: [] },
    },
    {
        name: 'get_page',
        description: 'Fetches the full current content of one page by its slug, including its title, body text, image, and any additional sections.',
        input_schema: {
            type: 'object',
            properties: { slug: { type: 'string', description: 'The page slug to look up' } },
            required: ['slug'],
        },
    },
    {
        name: 'propose_edit_page',
        description: "Proposes changing an existing page's title, body text, image, breadcrumb section, or watermark flag. Does NOT save anything — only returns a proposal for staff to review and approve.",
        input_schema: {
            type: 'object',
            properties: {
                slug: { type: 'string', description: 'Slug of the page to edit' },
                title: { type: 'string', description: 'New title, if changing it' },
                body: { type: 'string', description: 'New body text, if changing it' },
                imageUrl: { type: 'string', description: 'New hero image URL, if changing it' },
                section: { type: 'string', description: 'New breadcrumb section label, if changing it' },
                watermark: { type: 'boolean', description: 'New watermark flag, if changing it' },
                reason: { type: 'string', description: 'One or two sentences explaining this proposed change in plain language, for the approval screen' },
            },
            required: ['slug', 'reason'],
        },
    },
    {
        name: 'propose_add_section',
        description: "Proposes adding one new section (block) to the end of a page's Additional Sections. Does NOT save anything — only returns a proposal for staff to review and approve.",
        input_schema: {
            type: 'object',
            properties: {
                slug: { type: 'string', description: 'Slug of the page to add a section to' },
                blockType: { type: 'string', enum: ['richText', 'gallery', 'contactCard', 'schedule', 'externalLink', 'markdown'] },
                config: { type: 'object', description: 'The section content, matching the shape expected for that block type (e.g. { heading, body } for richText)' },
                reason: { type: 'string', description: 'One or two sentences explaining this proposed section in plain language, for the approval screen' },
            },
            required: ['slug', 'blockType', 'config', 'reason'],
        },
    },
    {
        name: 'propose_new_page',
        description: 'Proposes creating a brand new page with a slug, title, and initial sections. Does NOT save anything — only returns a proposal for staff to review and approve.',
        input_schema: {
            type: 'object',
            properties: {
                slug: { type: 'string', description: 'URL-safe slug for the new page, lowercase with hyphens' },
                title: { type: 'string' },
                section: { type: 'string', description: 'Breadcrumb section label, e.g. "Programs"' },
                blocks: {
                    type: 'array',
                    description: 'Initial sections for the page',
                    items: {
                        type: 'object',
                        properties: {
                            blockType: { type: 'string', enum: ['richText', 'gallery', 'contactCard', 'schedule', 'externalLink', 'markdown'] },
                            config: { type: 'object' },
                        },
                        required: ['blockType', 'config'],
                    },
                },
                reason: { type: 'string', description: 'One or two sentences explaining this proposed page in plain language, for the approval screen' },
            },
            required: ['slug', 'title', 'reason'],
        },
    },
];
const PROPOSE_TOOL_NAMES = new Set(['propose_edit_page', 'propose_add_section', 'propose_new_page']);
async function executeReadTool(name, input) {
    const container = await (0, cosmos_1.getContainer)('pages');
    if (name === 'list_pages') {
        const { resources } = await container.items.readAll().fetchAll();
        return resources.map((p) => ({ slug: p.slug, title: p.title, section: p.section }));
    }
    if (name === 'get_page') {
        const { resource } = await container.item(input.slug, input.slug).read();
        return resource ?? { error: 'Page not found' };
    }
    return { error: 'Unknown tool' };
}
async function adminAssistant(req) {
    const denied = (0, auth_1.requireStaffRole)(req);
    if (denied)
        return denied;
    const { messages } = (await req.json());
    let claudeMessages = messages.map((m) => ({ role: m.role, content: m.text }));
    // Agentic loop: Claude can call read tools (executed for real) any number
    // of times to gather context, but as soon as it calls a propose_* tool,
    // we stop immediately and hand the exact proposal back to the frontend
    // without executing it — nothing is ever saved from inside this loop.
    for (let i = 0; i < 6; i++) {
        const response = await (0, anthropic_1.callClaudeRaw)(SYSTEM_PROMPT, claudeMessages, TOOLS);
        const textBlocks = response.content.filter((b) => b.type === 'text');
        const toolUseBlocks = response.content.filter((b) => b.type === 'tool_use');
        const reply = textBlocks.map((b) => b.text).join('\n\n');
        if (toolUseBlocks.length === 0) {
            return { jsonBody: { reply: reply || "I don't have a response — try rephrasing." } };
        }
        const proposeBlock = toolUseBlocks.find((b) => PROPOSE_TOOL_NAMES.has(b.name));
        if (proposeBlock) {
            return {
                jsonBody: {
                    reply: reply || 'Here is what I propose:',
                    proposal: { type: proposeBlock.name, ...proposeBlock.input },
                },
            };
        }
        // Only read tools were called — execute them for real and continue the loop.
        claudeMessages.push({ role: 'assistant', content: response.content });
        const toolResults = await Promise.all(toolUseBlocks.map(async (block) => ({
            type: 'tool_result',
            tool_use_id: block.id,
            content: JSON.stringify(await executeReadTool(block.name, block.input)),
        })));
        claudeMessages.push({ role: 'user', content: toolResults });
    }
    return { jsonBody: { reply: "I wasn't able to finish looking into that — try asking again, maybe more specifically." } };
}
functions_1.app.http('adminAssistant', {
    route: 'assistant-admin',
    methods: ['POST'],
    authLevel: 'anonymous', // auth enforced in-function via requireStaffRole
    handler: adminAssistant,
});
