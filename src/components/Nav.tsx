import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useSettings } from '../lib/useSettings';

const sections = [
  {
    label: 'About',
    items: [
      { to: '/about/about-st-marks', label: "About St. Mark's" },
      { to: '/about/statement-of-faith', label: 'Statement of Faith' },
      { to: '/about/faculty-staff', label: 'Faculty & Staff' },
    ],
  },
  {
    label: 'Programs',
    items: [
      { to: '/programs/programs-overview', label: 'Programs Overview' },
      { to: '/programs/early-childhood-education', label: 'Early Childhood Education' },
      { to: '/programs/foundations', label: 'Foundations' },
      { to: '/programs/lower-elementary', label: 'Lower Elementary' },
      { to: '/programs/upper-elementary', label: 'Upper Elementary' },
      { to: '/programs/middle-school', label: 'Middle School (Forthcoming)' },
      { to: '/programs/christian-classical-education', label: 'Christian Classical Education' },
      { to: '/programs/the-montessori-method', label: 'The Montessori Method' },
    ],
  },
  {
    label: 'Admissions',
    items: [
      { to: '/admissions/inquire', label: 'Inquire' },
      { to: '/admissions/visit', label: 'Visit' },
      { to: '/admissions/apply', label: 'Apply' },
      { to: '/admissions/tuition-scholarships', label: 'Tuition & Scholarships' },
      { to: '/admissions/faqs', label: 'FAQs' },
    ],
  },
  {
    label: 'Formation',
    items: [
      { to: '/formation/our-coptic-orthodox-faith', label: 'Our Coptic Orthodox Faith' },
      { to: '/formation/a-holistic-christian-education', label: 'A Holistic Christian Education' },
      { to: '/formation/portrait-of-a-graduate', label: 'Portrait of a Graduate' },
    ],
  },
  {
    label: 'Community',
    items: [
      { to: '/community/events-calendar', label: 'Events & Calendar' },
      { to: '/community/news-stories', label: 'News & Stories' },
      { to: '/community/voices', label: "Voices of St. Mark's" },
    ],
  },
];

export default function Nav() {
  const [openSection, setOpenSection] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const settings = useSettings();

  return (
    <header style={{ position: 'sticky', top: 0, zIndex: 100, background: 'var(--color-parchment-white)', borderBottom: `1px solid var(--color-stone-border)` }}>
      <div style={{ maxWidth: 'var(--content-max)', margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 20px' }}>
        <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none' }}>
          <img
            src={settings.logoUrl || 'https://images.squarespace-cdn.com/content/v1/618c8a95840ff92f53b47dbe/65173472-5d3c-40a5-8028-c4578ba859a7/New+Logo.png'}
            alt="St. Mark Christian School crest"
            style={{ height: 44, width: 'auto' }}
          />
          <span className="nav-wordmark" style={{ fontFamily: 'var(--font-body)', fontSize: 20, color: 'var(--color-ink-slate)' }}>
            St. Mark Christian School
          </span>
        </Link>

        {/* Desktop nav */}
        <nav className="desktop-nav" style={{ display: 'flex', alignItems: 'center', gap: 28 }}>
          {sections.map((s) => (
            <div
              key={s.label}
              onMouseEnter={() => setOpenSection(s.label)}
              onMouseLeave={() => setOpenSection(null)}
              style={{ position: 'relative' }}
            >
              <button
                style={{
                  background: 'none',
                  border: 'none',
                  fontFamily: 'var(--font-body)',
                  fontSize: 15,
                  color: 'var(--color-ink-slate)',
                  cursor: 'pointer',
                  padding: '8px 0',
                }}
              >
                {s.label}
              </button>
              {openSection === s.label && (
                <div
                  style={{
                    position: 'absolute',
                    top: '100%',
                    left: 0,
                    background: 'var(--color-parchment-white)',
                    border: '0.5px solid var(--color-stone-border)',
                    minWidth: 260,
                    padding: '8px 0',
                    boxShadow: '0 8px 20px rgba(11,42,111,0.1)',
                  }}
                >
                  {s.items.map((item) => (
                    <Link
                      key={item.to}
                      to={item.to}
                      style={{ display: 'block', padding: '8px 20px', fontSize: 14, color: 'var(--color-ink-slate)', textDecoration: 'none' }}
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          ))}
          <a href={settings.calendlyUrl} target="_blank" rel="noreferrer" className="cta-label cta-inquire">
            Inquire
          </a>
        </nav>

        {/* Mobile: crest + single Inquire CTA + hamburger */}
        <div className="mobile-nav" style={{ display: 'none', alignItems: 'center', gap: 12 }}>
          <a href={settings.calendlyUrl} target="_blank" rel="noreferrer" className="cta-label cta-inquire" style={{ padding: '8px 16px' }}>
            Inquire
          </a>
          <button onClick={() => setMobileOpen(!mobileOpen)} aria-label="Toggle menu" style={{ background: 'none', border: 'none', fontSize: 22 }}>
            ☰
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="mobile-menu" style={{ borderTop: '1px solid var(--color-stone-border)', padding: '12px 20px' }}>
          {sections.map((s) => (
            <div key={s.label} style={{ marginBottom: 12 }}>
              <p style={{ fontFamily: 'var(--font-cta)', fontWeight: 600, fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--color-coptic-crimson)' }}>{s.label}</p>
              {s.items.map((item) => (
                <Link key={item.to} to={item.to} onClick={() => setMobileOpen(false)} style={{ display: 'block', padding: '6px 0', fontSize: 14, color: 'var(--color-ink-slate)', textDecoration: 'none' }}>
                  {item.label}
                </Link>
              ))}
            </div>
          ))}
        </div>
      )}

      <style>{`
        @media (max-width: 860px) {
          .desktop-nav { display: none !important; }
          .mobile-nav { display: flex !important; }
          .nav-wordmark { display: none; }
        }
      `}</style>
    </header>
  );
}
