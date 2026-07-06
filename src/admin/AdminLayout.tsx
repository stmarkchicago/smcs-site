import { useEffect, useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { getCurrentUser, ClientPrincipal } from '../lib/api';

const sections = [
  { to: '/admin', label: 'Dashboard', end: true },
  { to: '/admin/pages', label: 'Pages' },
  { to: '/admin/blog', label: 'News & Stories' },
  { to: '/admin/voices', label: "Voices of St. Mark's" },
  { to: '/admin/staff', label: 'Faculty & Staff' },
  { to: '/admin/events', label: 'Events & Calendar' },
  { to: '/admin/testimonials', label: 'Testimonials' },
  { to: '/admin/hero-slides', label: 'Hero Slideshow' },
  { to: '/admin/settings', label: 'Site Settings' },
  { to: '/admin/forms', label: 'Form Submissions' },
  { to: '/admin/assistant', label: 'AI Assistant' },
];

export default function AdminLayout() {
  const [user, setUser] = useState<ClientPrincipal | null>(null);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    getCurrentUser().then((u) => {
      setUser(u);
      setChecked(true);
    });
  }, []);

  // Static Web Apps already blocks unauthenticated access to /admin* via
  // staticwebapp.config.json (allowedRoles: ["staff"]) and redirects to
  // AAD login. This check is a client-side UX layer on top of that.
  if (checked && !user) {
    return (
      <main style={{ padding: 'var(--space-5)', textAlign: 'center' }}>
        <p>You need to sign in with your school Microsoft account to view this page.</p>
        <a href="/.auth/login/aad?post_login_redirect_uri=/admin">Sign in</a>
      </main>
    );
  }

  return (
    <div style={{ display: 'flex', minHeight: '100vh', fontFamily: 'var(--font-ui)' }}>
      <aside style={{ width: 220, background: 'var(--color-heritage-blue)', color: 'var(--color-parchment-white)', padding: 'var(--space-3)' }}>
        <p style={{ fontSize: '0.8rem', opacity: 0.7, marginBottom: 'var(--space-3)' }}>
          {user?.userDetails}
        </p>
        <nav style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)' }}>
          {sections.map((s) => (
            <NavLink
              key={s.to}
              to={s.to}
              end={s.end}
              style={({ isActive }) => ({
                color: isActive ? 'var(--color-muted-gold)' : 'var(--color-parchment-white)',
                textDecoration: 'none',
                fontSize: '0.9rem',
                padding: '6px 0',
              })}
            >
              {s.label}
            </NavLink>
          ))}
        </nav>
        <a href="/.auth/logout" style={{ color: 'var(--color-parchment-white)', opacity: 0.6, fontSize: '0.8rem', display: 'block', marginTop: 'var(--space-4)' }}>
          Sign out
        </a>
      </aside>
      <div style={{ flex: 1, padding: 'var(--space-4)', background: '#F5F5F2' }}>
        <Outlet />
      </div>
    </div>
  );
}
