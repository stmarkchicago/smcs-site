import { type RouteConfig, index, route } from "@react-router/dev/routes";

export default [
  route("sitemap.xml", "routes/sitemap.ts"),
  route("robots.txt", "routes/robots.ts"),
  // Every page of the site is looked up by its address; the homepage is the index.
  index("routes/home.tsx"),
  route("*", "routes/page.tsx"),
] satisfies RouteConfig;
