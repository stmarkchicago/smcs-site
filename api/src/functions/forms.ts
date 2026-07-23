import { app, HttpRequest, HttpResponseInit } from '@azure/functions';
import { getContainer } from '../lib/cosmos';
import { requireStaffRole } from '../lib/auth';
import { randomUUID } from 'crypto';

async function forms(req: HttpRequest): Promise<HttpResponseInit> {
  const container = await getContainer('formSubmissions');

  if (req.method === 'POST') {
    const body = (await req.json()) as Record<string, unknown>;
    const item = { id: randomUUID(), ...body, submittedAt: new Date().toISOString() };
    await container.items.create(item);
    return { status: 201, jsonBody: { ok: true } };
  }

  // GET (listing submissions) is staff-only
  const denied = requireStaffRole(req);
  if (denied) return denied;

  const { resources } = await container.items.readAll().fetchAll();
  return { jsonBody: resources.sort((a, b) => (a.submittedAt < b.submittedAt ? 1 : -1)) };
}

app.http('forms', {
  route: 'forms',
  methods: ['GET', 'POST'],
  authLevel: 'anonymous',
  handler: forms,
});

// Staff-facing alias so the admin UI's /api/forms-admin call resolves too
app.http('adminForms', {
  route: 'forms-admin',
  methods: ['GET'],
  authLevel: 'anonymous',
  handler: forms,
});
