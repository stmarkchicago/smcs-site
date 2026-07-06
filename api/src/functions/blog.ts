import { app, HttpRequest, HttpResponseInit } from '@azure/functions';
import { getContainer } from '../lib/cosmos';
import { requireStaffRole } from '../lib/auth';
import { randomUUID } from 'crypto';

async function blogHandler(req: HttpRequest): Promise<HttpResponseInit> {
  const container = await getContainer('blogPosts');
  const id = req.params.id;

  if (req.method !== 'GET') {
    const denied = requireStaffRole(req);
    if (denied) return denied;
  }

  switch (req.method) {
    case 'GET': {
      if (id) {
        const { resource } = await container.item(id, id).read();
        if (!resource) return { status: 404, jsonBody: { error: 'Post not found' } };
        return { jsonBody: resource };
      }
      const { resources } = await container.items.readAll().fetchAll();
      return { jsonBody: resources.sort((a, b) => (a.publishedAt < b.publishedAt ? 1 : -1)) };
    }
    case 'POST': {
      const body = (await req.json()) as Record<string, unknown>;
      const item = {
        id: randomUUID(),
        publishedAt: new Date().toISOString(),
        ...body,
      };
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

app.http('blog', {
  route: 'blog/{id?}',
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  authLevel: 'anonymous',
  handler: blogHandler,
});
