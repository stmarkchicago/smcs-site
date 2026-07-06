import { app, HttpRequest, HttpResponseInit } from '@azure/functions';
import { getContainer } from '../lib/cosmos';
import { requireStaffRole } from '../lib/auth';
import { randomUUID } from 'crypto';

async function handler(req: HttpRequest): Promise<HttpResponseInit> {
  const container = await getContainer('testimonials');
  const id = req.params.id;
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
      return { status: 201, jsonBody: item };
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

app.http('testimonials', {
  route: 'testimonials/{id?}',
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  authLevel: 'anonymous',
  handler,
});
