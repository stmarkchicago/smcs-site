import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiGet } from '../lib/api';
import Hero from '../components/Hero';
import Breadcrumbs from '../components/Breadcrumbs';

interface Post { id: string; title: string; excerpt: string; publishedAt: string; author?: string; }

export default function Blog() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { apiGet<Post[]>('/blog').then(setPosts).finally(() => setLoading(false)); }, []);

  return (
    <main>
      <Hero title="News & Stories" interior />
      <Breadcrumbs section="Community" page="News & Stories" />
      <div style={{ maxWidth: 720, margin: '0 auto', padding: '0 var(--space-3) var(--space-5)' }}>
        {loading && <p>Loading…</p>}
        {!loading && posts.length === 0 && <p>No news posted yet — check back soon.</p>}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
          {posts.map((p) => (
            <article key={p.id} style={{ borderBottom: '0.5px solid var(--color-stone-border)', paddingBottom: 'var(--space-3)' }}>
              <p style={{ fontSize: 13, color: 'var(--color-coptic-crimson)', margin: 0 }}>
                {new Date(p.publishedAt).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}
                {p.author ? ` · ${p.author}` : ''}
              </p>
              <h2 className="h2-garamond" style={{ margin: '4px 0' }}>
                <Link to={`/community/news-stories/${p.id}`} style={{ textDecoration: 'none', color: 'var(--color-ink-slate)' }}>{p.title}</Link>
              </h2>
              <p>{p.excerpt}</p>
              <Link to={`/community/news-stories/${p.id}`}>Read more →</Link>
            </article>
          ))}
        </div>
      </div>
    </main>
  );
}
