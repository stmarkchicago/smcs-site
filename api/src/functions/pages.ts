import { app, HttpRequest, HttpResponseInit } from '@azure/functions';
import { getContainer } from '../lib/cosmos';
import { requireStaffRole } from '../lib/auth';
import { randomUUID } from 'crypto';

// Pages are keyed by a human-readable "slug" (e.g. "about", "tuition") rather
// than a random id, since the public site looks pages up by slug.
async function pagesHandler(req: HttpRequest): Promise<HttpResponseInit> {
  const container = await getContainer('pages');
  const slug = req.params.slug;

  if (req.method !== 'GET') {
    const denied = requireStaffRole(req);
    if (denied) return denied;
  }

  switch (req.method) {
    case 'GET': {
      if (slug) {
        const { resource } = await container.item(slug, slug).read();
        if (!resource) return { status: 404, jsonBody: { error: 'Page not found' } };
        return { jsonBody: resource };
      }
      const { resources } = await container.items.readAll().fetchAll();
      return { jsonBody: resources };
    }
    case 'POST': {
      const body = (await req.json()) as { slug: string; [key: string]: unknown };
      if (!body.slug) return { status: 400, jsonBody: { error: 'slug is required' } };
      const item = { id: body.slug, ...body };
      await container.items.create(item);
      return { status: 201, jsonBody: item };
    }
    case 'PUT': {
      if (!slug) return { status: 400, jsonBody: { error: 'Missing slug' } };
      const body = (await req.json()) as Record<string, unknown>;
      await container.item(slug, slug).replace({ id: slug, slug, ...body });
      return { jsonBody: { id: slug, ...body } };
    }
    case 'DELETE': {
      if (!slug) return { status: 400, jsonBody: { error: 'Missing slug' } };
      await container.item(slug, slug).delete();
      return { status: 204 };
    }
    default:
      return { status: 405 };
  }
}

app.http('pages', {
  route: 'pages/{slug?}',
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  authLevel: 'anonymous',
  handler: pagesHandler,
});
