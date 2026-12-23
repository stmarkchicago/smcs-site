import { isRouteErrorResponse, Links, Meta, Outlet, Scripts, ScrollRestoration, useLocation, useMatches, useRouteLoaderData } from "react-router";
import type { Route } from "./+types/root";
import { getSettings } from "~/lib/site.server";
import type { Page, SiteSettings } from "~/lib/types";
import { Header } from "~/components/Header";
import { Footer } from "~/components/Footer";
import siteCss from "./site.css?url";
import vendorCss from "./themes/vendor.css?url";
import adminCss from "./admin.css?url";
import previewCss from "./preview.css?url";

export async function loader() {
  return { settings: await getSettings() };
}

export const links: Route.LinksFunction = () => [];

function schoolJsonLd(s: SiteSettings) {
  return JSON.stringify({
    "@context": "https://schema.org",
    "@type": "School",
    name: s.siteName,
    slogan: s.tagline,
    url: s.siteUrl,
    telephone: s.contact.phone,
    email: s.contact.email,
    address: {
      "@type": "PostalAddress",
      streetAddress: s.contact.street,
      addressLocality: s.contact.locality,
      addressRegion: s.contact.region,
      postalCode: s.contact.postalCode,
      addressCountry: "US",
    },
    description: s.gradesServed,
    sameAs: Object.values(s.social),
  });
}

/**
 * The document. The public pages ship no React runtime: every page reads fully as delivered
 * (directive §6.1, §13.7), and the design system's own small script adds the behaviour on top.
 */
export function Layout({ children }: { children: React.ReactNode }) {
  const root = useRouteLoaderData<typeof loader>("root");
  const settings = root?.settings;
  const location = useLocation();
  const matches = useMatches();
  const isAdmin = matches.some((m) => m.id === "routes/admin");
  const splat = useRouteLoaderData<{ page: Page }>("routes/page");
  const home = useRouteLoaderData<{ page: Page }>("routes/home");
  const preview = useRouteLoaderData<{ page: Page; bare?: boolean }>("routes/preview.$slug");
  // The live frame behind the block editor: the block alone, no header, footer or rules.
  const bare = !!preview?.bare;
  const pageData = splat ?? home ?? preview;
  // Every page opens with a dark hero, so the header starts transparent over it (directive §6.2).
  const bodyClass = pageData ? `page-${pageData.page.slug} has-dark-hero` : undefined;
  // The theme: template 1's look (vendor, the default: the owner's decision of 25 October 2026) or the directive's
  // palette and type (classical); its tokens
  // come from the settings so an administrator can tune them without a build.
  const theme = (settings as { theme?: { name?: string; tokens?: Record<string, string> } } | undefined)?.theme;
  const themeName = theme?.name === "classical" ? "classical" : "vendor";
  const themeCss = themeName === "vendor" ? vendorCss : siteCss;
  // One set of faces for both themes: the directive's three (the school's request of December 2026).
  const fontsCss = "/fonts/fonts.css";
  const tokenCss = theme?.tokens
    ? `:root{${Object.entries(theme.tokens)
        .filter(([k, v]) => /^[a-z0-9-]+$/.test(k) && /^[#a-zA-Z0-9(),.% -]+$/.test(v))
        .map(([k, v]) => `--${k}:${v}`)
        .join(";")}}`
    : "";
  if (isAdmin) {
    // The CMS: its own stylesheet, and the React runtime for its forms.
    return (
      <html lang="en">
        <head>
          <meta charSet="utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1" />
          <meta name="robots" content="noindex, nofollow" />
          <Meta />
          <Links />
          <link rel="stylesheet" href={adminCss} />
          <link rel="icon" href="/images/crest.png" type="image/png" />
        </head>
        <body>
          {children}
          <ScrollRestoration />
          <Scripts />
        </body>
      </html>
    );
  }
  return (
    <html lang="en" data-theme={themeName}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <Meta />
        <Links />
        <link rel="stylesheet" href={themeCss} />
        <link rel="stylesheet" href={fontsCss} />
        {tokenCss && <style data-theme={themeName} dangerouslySetInnerHTML={{ __html: tokenCss }} />}
        {preview && <link rel="stylesheet" href={previewCss} />}
        <link rel="icon" href="/images/crest.png" type="image/png" />
        <script dangerouslySetInnerHTML={{ __html: 'document.documentElement.className = "js";' }} />
        <script src="/site.js" defer></script>
        <script src="/track.js" defer></script>
        <script src="/hero-video.js" defer></script>
        {themeName === "vendor" && <script src="/vendor.js" defer></script>}
        {settings && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: schoolJsonLd(settings) }} />}
      </head>
      <body className={bare ? `${bodyClass ?? ""} live-frame`.trim() : bodyClass}>
        {!bare && (
          <a className="skip-link" href="#main">
            Skip to content
          </a>
        )}
        {!bare && <div className="rule-page" id="top"></div>}
        {!bare && settings && <Header settings={settings} path={location.pathname} />}
        {children}
        {!bare && settings && <Footer settings={settings} notice={pageData?.page.scriptureNotice} />}
        {!bare && <div className="rule-page"></div>}
      </body>
    </html>
  );
}

export default function App() {
  return <Outlet />;
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  const notFound = isRouteErrorResponse(error) && error.status === 404;
  const title = notFound ? "Page not found" : "Something went wrong";
  return (
    <main id="main">
      <section className="b-hero-page on-dark" aria-labelledby="b1-h">
        <div className="wrap hero-content">
          <h1 id="b1-h">{title}</h1>
          <p className="page-sub">
            {notFound
              ? "The address you asked for is not a page on this site."
              : "The page could not be shown. Please try again."}
          </p>
          <nav className="breadcrumb" aria-label="Breadcrumb">
            <ol>
              <li>
                <a href="/">Home</a>
              </li>
              <li>
                <span>{title}</span>
              </li>
            </ol>
          </nav>
        </div>
      </section>
      <section className="b-prose section bg-parchment center">
        <div className="wrap">
          <div className="prose-body">
            <p>
              Return to the <a href="/">homepage</a>, or reach the school at{" "}
              <a href="tel:+16309861100">
                <span className="nowrap">(630) 986-1100</span>
              </a>
              .
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
