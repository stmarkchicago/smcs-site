import { useEffect, useState } from 'react';
import { apiGet } from '../lib/api';
import Hero from '../components/Hero';
import Breadcrumbs from '../components/Breadcrumbs';

interface EventItem { id: string; title: string; date: string; location?: string; description: string; }

export default function Events() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { apiGet<EventItem[]>('/events').then(setEvents).finally(() => setLoading(false)); }, []);

  const now = new Date().toISOString();

  return (
    <main>
      <Hero title="Events & Calendar" interior />
      <Breadcrumbs section="Community" page="Events & Calendar" />
      <div style={{ maxWidth: 720, margin: '0 auto', padding: '0 var(--space-3) var(--space-5)' }}>
        {loading && <p>Loading…</p>}
        {!loading && events.length === 0 && <p>No events posted yet — check back soon.</p>}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
          {events.map((e) => (
            <article key={e.id} style={{ display: 'flex', gap: 'var(--space-3)', padding: 'var(--space-2)', opacity: e.date < now ? 0.55 : 1, borderLeft: '3px solid var(--color-muted-gold)' }}>
              <div style={{ minWidth: 90, fontFamily: 'var(--font-display)', fontStyle: 'italic' }}>
                {new Date(e.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
              </div>
              <div>
                <h3 style={{ margin: 0, fontFamily: 'var(--font-body)' }}>{e.title}</h3>
                {e.location && <p style={{ margin: '2px 0', fontSize: 14, color: 'var(--color-coptic-crimson)' }}>{e.location}</p>}
                <p style={{ margin: 0 }}>{e.description}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </main>
  );
}
