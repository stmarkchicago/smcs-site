import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiGet } from '../lib/api';
import Hero from '../components/Hero';
import Breadcrumbs from '../components/Breadcrumbs';

interface Entry { id: string; title: string; excerpt: string; publishedAt: string; author?: string; }

export default function Voices() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { apiGet<Entry[]>('/voices').then(setEntries).finally(() => setLoading(false)); }, []);

  return (
    <main>
      <Hero title="Voices of St. Mark's" interior />
      <Breadcrumbs section="Community" page="Voices of St. Mark's" />
      <div style={{ maxWidth: 720, margin: '0 auto', padding: '0 var(--space-3) var(--space-5)' }}>
        <p style={{ fontStyle: 'italic', fontFamily: 'var(--font-display)', fontSize: 22, textAlign: 'center' }}>
          Reflections from families, faculty, and friends of St. Mark Christian School.
        </p>
        {loading && <p>Loading…</p>}
        {!loading && entries.length === 0 && <p>No entries yet — check back soon.</p>}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
          {entries.map((e) => (
            <article key={e.id} style={{ borderBottom: '0.5px solid var(--color-stone-border)', paddingBottom: 'var(--space-3)' }}>
              <p style={{ fontSize: 13, color: 'var(--color-coptic-crimson)', margin: 0 }}>
                {new Date(e.publishedAt).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}
                {e.author ? ` · ${e.author}` : ''}
              </p>
              <h2 className="h2-garamond" style={{ margin: '4px 0' }}>
                <Link to={`/community/voices/${e.id}`} style={{ color: 'var(--color-ink-slate)', textDecoration: 'none' }}>{e.title}</Link>
              </h2>
              <p>{e.excerpt}</p>
              <Link to={`/community/voices/${e.id}`}>Read more →</Link>
            </article>
          ))}
        </div>
      </div>
    </main>
  );
}
