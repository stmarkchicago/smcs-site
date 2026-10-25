import { type RouteConfig, index, prefix, route } from "@react-router/dev/routes";

export default [
  route("sitemap.xml", "routes/sitemap.ts"),
  route("robots.txt", "routes/robots.ts"),
  route("images/*", "routes/images.ts"),
  route("videos/*", "routes/videos.ts"),
  route("api/event", "routes/api.event.ts"),
  route("api/preview-block", "routes/api.preview-block.tsx"),
  // The CMS (editors sign in with Entra ID) and the draft preview.
  route("admin", "routes/admin.tsx", [
    index("routes/admin._index.tsx"),
    route("login", "routes/admin.login.tsx"),
    route("logout", "routes/admin.logout.tsx"),
    route("auth/callback", "routes/admin.auth.callback.tsx"),
    route("pages", "routes/admin.pages.tsx"),
    route("pages/:slug", "routes/admin.pages.$slug.tsx"),
    route("pages/:slug/blocks/:index", "routes/admin.pages.$slug.blocks.$index.tsx"),
    route("objects/:type", "routes/admin.objects.$type.tsx"),
    route("objects/:type/:id", "routes/admin.objects.$type.$id.tsx"),
    route("types", "routes/admin.types.tsx"),
    route("types/:name", "routes/admin.types.$name.tsx"),
    route("collections/:name", "routes/admin.collections.$name.tsx"),
    route("collections/:name/:id", "routes/admin.collections.$name.$id.tsx"),
    route("settings", "routes/admin.settings.tsx"),
    route("media", "routes/admin.media.tsx"),
    route("media/*", "routes/admin.media.$.tsx"),
    route("confirms", "routes/admin.confirms.tsx"),
    route("audit", "routes/admin.audit.tsx"),
  ]),
  route("preview/:slug", "routes/preview.$slug.tsx"),
  // Every page of the site is looked up by its address; the homepage is the index.
  index("routes/home.tsx"),
  route("*", "routes/page.tsx"),
] satisfies RouteConfig;
