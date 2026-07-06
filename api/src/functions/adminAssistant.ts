import { app, HttpRequest, HttpResponseInit } from '@azure/functions';
import { callClaude } from '../lib/anthropic';
import { requireStaffRole } from '../lib/auth';

const SYSTEM_PROMPT = `You are a content-writing assistant for the staff of St. Mark Christian
School's website CMS. Staff will ask you to draft or revise copy for pages,
blog posts, staff bios, or event descriptions. Write in a warm, clear,
professional tone appropriate for a Coptic Orthodox Christian school
serving families in Burr Ridge, IL. Keep drafts concise unless asked for
more length. You are drafting text for a human to review and paste in —
you do not have the ability to publish changes yourself, so never claim
that you've saved or published anything.`;

async function adminAssistant(req: HttpRequest): Promise<HttpResponseInit> {
  const denied = requireStaffRole(req);
  if (denied) return denied;

  const { messages } = (await req.json()) as {
    messages: { role: 'user' | 'assistant'; text: string }[];
  };

  const reply = await callClaude(
    SYSTEM_PROMPT,
    messages.map((m) => ({ role: m.role, content: m.text })),
  );

  return { jsonBody: { reply } };
}

app.http('adminAssistant', {
  route: 'admin/assistant',
  methods: ['POST'],
  authLevel: 'anonymous', // auth enforced in-function via requireStaffRole
  handler: adminAssistant,
});
