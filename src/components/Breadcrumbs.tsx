import { Link } from 'react-router-dom';

interface Crumb { label: string; to?: string; }

export default function Breadcrumbs({ section, page }: { section?: string; page: string }) {
  const crumbs: Crumb[] = [{ label: 'Home', to: '/' }];
  if (section) crumbs.push({ label: section });
  crumbs.push({ label: page });

  return (
    <nav
      aria-label="Breadcrumb"
      style={{
        maxWidth: 'var(--content-max)',
        margin: '0 auto',
        padding: '10px 20px',
        fontFamily: 'var(--font-cta)',
        fontSize: 12,
        color: 'var(--color-ink-slate)',
      }}
    >
      {crumbs.map((c, i) => (
        <span key={i}>
          {c.to ? <Link to={c.to} style={{ color: 'var(--color-ink-slate)' }}>{c.label}</Link> : <span>{c.label}</span>}
          {i < crumbs.length - 1 && <span style={{ margin: '0 8px', opacity: 0.5 }}>/</span>}
        </span>
      ))}
    </nav>
  );
}
