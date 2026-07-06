import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { apiGet } from '../lib/api';
import Hero from '../components/Hero';
import Breadcrumbs from '../components/Breadcrumbs';

interface Entry { id: string; title: string; body: string; publishedAt: string; author?: string; }

export default function VoiceEntry() {
  const { id } = useParams();
  const [entry, setEntry] = useState<Entry | null>(null);

  useEffect(() => { if (id) apiGet<Entry>(`/voices/${id}`).then(setEntry); }, [id]);

  if (!entry) return <main style={{ padding: 'var(--space-5)', textAlign: 'center' }}>Loading…</main>;

  return (
    <main>
      <Hero title={entry.title} interior />
      <Breadcrumbs section="Community" page={entry.title} />
      <div style={{ maxWidth: 720, margin: '0 auto', padding: '0 var(--space-3) var(--space-5)' }}>
        <Link to="/community/voices">← Back to Voices</Link>
        <p style={{ color: 'var(--color-coptic-crimson)', fontSize: 13 }}>
          {new Date(entry.publishedAt).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}
          {entry.author ? ` · ${entry.author}` : ''}
        </p>
        {entry.body.split('\n\n').map((p, i) => <p key={i}>{p}</p>)}
      </div>
    </main>
  );
}
