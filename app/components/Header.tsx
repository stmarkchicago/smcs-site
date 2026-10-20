import type { SiteSettings } from "~/lib/types";

const Chevron = () => (
  <svg className="chev" viewBox="0 0 10 10" aria-hidden="true">
    <path d="M1.5 3.5 5 7l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
  </svg>
);

/**
 * The site header (directive §6.2): the crest with the school name, the five menus as native
 * disclosure lists, Inquire · Visit · Apply. Bar by default; the floating pill is the alternate.
 */
export function Header({ settings, path }: { settings: SiteSettings; path: string }) {
  const style = settings.headerStyle === "pill" ? "pill" : "bar";
  const { inquire, visit, apply } = settings.cta;
  return (
    <header className={`site-header site-header--${style}`} data-header="">
      <div className="wrap header-inner">
        <a className="brand" href="/">
          <img src={settings.crest} alt={`${settings.siteName} crest`} width={320} height={320} />
          <span className="brand-name">{settings.siteName}</span>
        </a>
        <nav className="nav" id="site-nav" aria-label="Main">
          <ul className="nav-menus">
            {settings.menus.map((menu) => (
              <li key={menu.label}>
                <details className="nav-group">
                  <summary>
                    {menu.label}
                    <Chevron />
                  </summary>
                  <ul className="nav-menu">
                    {menu.items.map((item) => (
                      <li key={item.url}>
                        <a href={item.url} aria-current={item.url === path ? "page" : undefined}>
                          <span>{item.label}</span>
                          {"tag" in item && item.tag && <span className="menu-tag">{item.tag}</span>}
                        </a>
                      </li>
                    ))}
                  </ul>
                </details>
              </li>
            ))}
          </ul>
          <div className="nav-actions">
            <a className="btn btn-inquire" href={inquire.url}>
              {inquire.label}
            </a>
            <a className="btn btn-visit" href={visit.url}>
              {visit.label}
            </a>
            <a className="btn btn-apply" href={apply.url}>
              {apply.label}
            </a>
          </div>
          <a className="drawer-close" href="#top">
            Close the menu
          </a>
        </nav>
        <a className="btn btn-inquire header-inquire" href={inquire.url}>
          {inquire.label}
        </a>
        <a className="menu-toggle" href="#site-nav" role="button" aria-controls="site-nav" aria-expanded="false">
          <span className="visually-hidden">Menu</span>
          <svg className="i-open" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M3 6h18M3 12h18M3 18h18" stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinecap="round" />
          </svg>
          <svg className="i-close" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinecap="round" />
          </svg>
        </a>
      </div>
    </header>
  );
}
