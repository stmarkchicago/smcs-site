import { isRouteErrorResponse, Links, Meta, Outlet, useLocation, useRouteLoaderData } from "react-router";
import type { Route } from "./+types/root";
import { getSettings } from "~/lib/site.server";
import type { Page, SiteSettings } from "~/lib/types";
import { Header } from "~/components/Header";
import { Footer } from "~/components/Footer";
import "./site.css";

export function loader() {
  return { settings: getSettings() };
}

export const links: Route.LinksFunction = () => [{ rel: "stylesheet", href: "/fonts/fonts.css" }];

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
  const splat = useRouteLoaderData<{ page: Page }>("routes/page");
  const home = useRouteLoaderData<{ page: Page }>("routes/home");
  const pageData = splat ?? home;
  // Every page opens with a dark hero, so the header starts transparent over it (directive §6.2).
  const bodyClass = pageData ? `page-${pageData.page.slug} has-dark-hero` : undefined;
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <Meta />
        <Links />
        <link rel="icon" href="/images/crest.png" type="image/png" />
        <script dangerouslySetInnerHTML={{ __html: 'document.documentElement.className = "js";' }} />
        <script src="/site.js" defer></script>
        {settings && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: schoolJsonLd(settings) }} />}
      </head>
      <body className={bodyClass}>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <div className="rule-page" id="top"></div>
        {settings && <Header settings={settings} path={location.pathname} />}
        {children}
        {settings && <Footer settings={settings} notice={pageData?.page.scriptureNotice} />}
        <div className="rule-page"></div>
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
