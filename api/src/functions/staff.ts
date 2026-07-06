import { app, HttpRequest, HttpResponseInit, InvocationContext } from '@azure/functions';
import { getContainer } from '../lib/cosmos';
import { requireStaffRole } from '../lib/auth';
import { randomUUID } from 'crypto';

async function staffHandler(req: HttpRequest, ctx: InvocationContext): Promise<HttpResponseInit> {
  const container = await getContainer('staff');
  const id = req.params.id;

  // Reads are public (the staff directory page shows on the public site).
  // Writes require a logged-in staff member, checked here regardless of
  // which URL route was used to reach this function.
  if (req.method !== 'GET') {
    const denied = requireStaffRole(req);
    if (denied) return denied;
  }

  switch (req.method) {
    case 'GET': {
      const { resources } = await container.items.readAll().fetchAll();
      return { jsonBody: resources };
    }
    case 'POST': {
      const body = (await req.json()) as Record<string, unknown>;
      const item = { id: randomUUID(), ...body };
      await container.items.create(item);
      return { jsonBody: item, status: 201 };
    }
    case 'PUT': {
      if (!id) return { status: 400, jsonBody: { error: 'Missing id' } };
      const body = (await req.json()) as Record<string, unknown>;
      await container.item(id, id).replace({ id, ...body });
      return { jsonBody: { id, ...body } };
    }
    case 'DELETE': {
      if (!id) return { status: 400, jsonBody: { error: 'Missing id' } };
      await container.item(id, id).delete();
      return { status: 204 };
    }
    default:
      return { status: 405 };
  }
}

app.http('staff', {
  route: 'staff/{id?}',
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  authLevel: 'anonymous',
  handler: staffHandler,
});
