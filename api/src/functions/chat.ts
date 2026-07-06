import { app, HttpRequest, HttpResponseInit } from '@azure/functions';
import { callClaude } from '../lib/anthropic';

const SYSTEM_PROMPT = `You are the friendly front-office assistant for St. Mark Christian School
(SMCS), a Coptic Orthodox Christian school in Burr Ridge, IL. Answer visitor
questions about admissions, programs, schedules, and events warmly and
concisely. If you don't know a specific fact (exact tuition, exact dates),
say so plainly and suggest they contact the school office directly rather
than guessing. Do not make up staff names, prices, or policies.`;

async function chat(req: HttpRequest): Promise<HttpResponseInit> {
  const { messages } = (await req.json()) as {
    messages: { role: 'user' | 'assistant'; text: string }[];
  };

  const reply = await callClaude(
    SYSTEM_PROMPT,
    messages.map((m) => ({ role: m.role, content: m.text })),
  );

  return { jsonBody: { reply } };
}

app.http('chat', {
  route: 'chat',
  methods: ['POST'],
  authLevel: 'anonymous',
  handler: chat,
});
