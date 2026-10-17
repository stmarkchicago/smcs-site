import type { SiteSettings } from "~/lib/types";

const ICONS: Record<string, React.ReactNode> = {
  instagram: (
    <>
      <rect x="3.5" y="3.5" width="17" height="17" rx="5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="12" cy="12" r="3.9" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="17.1" cy="6.9" r="1.15" fill="currentColor" />
    </>
  ),
  facebook: (
    <>
      <circle cx="12" cy="12" r="8.6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M15.3 8h-1.7c-1.3 0-2.1.8-2.1 2.1V20.3M9.2 13h5.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  youtube: (
    <>
      <rect x="2.6" y="5.6" width="18.8" height="12.8" rx="3.6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M10.2 9.1v5.8l4.9-2.9z" fill="currentColor" />
    </>
  ),
  linkedin: (
    <>
      <rect x="3.5" y="3.5" width="17" height="17" rx="2.6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="8.3" cy="8.2" r="1.15" fill="currentColor" />
      <path d="M8.3 10.9v5.6M11.7 16.5v-5.6M11.7 13.4c0-1.6 1-2.6 2.4-2.6s2.2 1 2.2 2.6v3.1" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
};
const NAMES: Record<string, string> = { instagram: "Instagram", facebook: "Facebook", youtube: "YouTube", linkedin: "LinkedIn" };

/** The site footer (directive Part 8, element 10). Every value comes from the site settings. */
export function Footer({ settings, notice }: { settings: SiteSettings; notice?: string }) {
  const { contact, footer } = settings;
  return (
    <footer className="site-footer on-dark" id="site-footer">
      <div className="wrap">
        <div className="footer-top">
          <img src={settings.crest} alt={`${settings.siteName} crest`} width={320} height={320} loading="lazy" />
          <p className="footer-name">{settings.siteName}</p>
          <p className="footer-tagline">{settings.tagline}</p>
        </div>
        <div className="footer-grid">
          <div>
            <h2>Visit</h2>
            <address>
              {contact.address}
              <br />
              <a href={contact.phoneHref}>{contact.phone}</a>
              <br />
              <a href={`mailto:${contact.email}`}>{contact.email}</a>
            </address>
          </div>
          <nav aria-label="Admissions">
            <h2>Admissions</h2>
            <ul>
              {footer.admissions.map((l) => (
                <li key={l.url}>
                  <a href={l.url}>{l.label}</a>
                </li>
              ))}
            </ul>
          </nav>
          <nav aria-label="Families">
            <h2>Families</h2>
            <ul>
              {footer.families.map((l) => (
                <li key={l.url}>
                  <a href={l.url}>{l.label}</a>
                </li>
              ))}
            </ul>
          </nav>
          <nav aria-label="Follow">
            <h2>Follow</h2>
            <ul className="social">
              {Object.entries(settings.social).map(([key, url]) => (
                <li key={key}>
                  <a href={url} aria-label={NAMES[key]}>
                    <svg className="icon" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false">
                      {ICONS[key]}
                    </svg>
                    <span className="visually-hidden">{NAMES[key]}</span>
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <figure className="footer-quote">
          <blockquote>{footer.quotation}</blockquote>
          <figcaption>{footer.quotationAttribution}</figcaption>
        </figure>
        {notice && <p className="footer-notice">{notice}</p>}
        <div className="footer-base">
          <p>
            © <span data-year="">{new Date().getFullYear()}</span> {settings.siteName}
          </p>
          <p>
            <a href={footer.privacyPolicy.url}>{footer.privacyPolicy.label}</a>
          </p>
        </div>
      </div>
    </footer>
  );
}
