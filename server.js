/**
 * The production server: Express in front of the React Router app, for Azure Container Apps.
 *
 *   npm run start            (NODE_ENV=production, after npm run build)
 *   npm run dev              (Vite in middleware mode, hot reload)
 *
 * It adds what react-router-serve does not: compression, long-lived caching of the hashed
 * assets, a health endpoint for the container platform, trust of the platform's proxy, and
 * the measurement the punch list allows (page views and two events) through Application
 * Insights, server-side, with no cookie set.
 */
import express from "express";
import compression from "compression";
import { createRequestHandler } from "@react-router/express";
import { initAnalytics, trackPageView } from "./app/analytics.server.ts";

const PORT = Number(process.env.PORT ?? 3000);
const DEV = process.env.NODE_ENV !== "production";

initAnalytics();

const app = express();
app.disable("x-powered-by");
app.set("trust proxy", true);
app.use(compression());

app.get("/healthz", (_req, res) => res.type("text/plain").send("ok"));

// The fonts are OFL-licensed and may be read from any origin (the visual tests load them into the mockups).
app.use("/fonts", (_req, res, next) => {
  res.set("Access-Control-Allow-Origin", "*");
  next();
});

if (DEV) {
  const vite = await import("vite").then((v) => v.createServer({ server: { middlewareMode: true } }));
  app.use(vite.middlewares);
  app.use(
    createRequestHandler({
      build: () => vite.ssrLoadModule("virtual:react-router/server-build"),
    }),
  );
} else {
  app.use("/assets", express.static("build/client/assets", { immutable: true, maxAge: "1y" }));
  app.use(express.static("build/client", { maxAge: "1h" }));
  const build = await import("./build/server/index.js");
  app.use(pageViews, createRequestHandler({ build }));
}

/** Count a page view for every public HTML page served (not the CMS, not assets). */
function pageViews(req, res, next) {
  if (req.method === "GET" && !req.path.startsWith("/admin") && !req.path.startsWith("/preview") && !req.path.includes(".")) {
    res.on("finish", () => {
      if (res.statusCode === 200 && String(res.getHeader("content-type") ?? "").includes("text/html")) trackPageView(req.path);
    });
  }
  next();
}

app.listen(PORT, () => console.log(`St. Mark Christian School site on http://localhost:${PORT} (${DEV ? "development" : "production"})`));
