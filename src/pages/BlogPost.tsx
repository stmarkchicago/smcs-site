import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { apiGet } from '../lib/api';
import Hero from '../components/Hero';
import Breadcrumbs from '../components/Breadcrumbs';

interface Post { id: string; title: string; body: string; publishedAt: string; author?: string; }

export default function BlogPost() {
  const { id } = useParams();
  const [post, setPost] = useState<Post | null>(null);

  useEffect(() => { if (id) apiGet<Post>(`/blog/${id}`).then(setPost); }, [id]);

  if (!post) return <main style={{ padding: 'var(--space-5)', textAlign: 'center' }}>Loading…</main>;

  return (
    <main>
      <Hero title={post.title} interior />
      <Breadcrumbs section="Community" page={post.title} />
      <div style={{ maxWidth: 720, margin: '0 auto', padding: '0 var(--space-3) var(--space-5)' }}>
        <Link to="/community/news-stories">← Back to News & Stories</Link>
        <p style={{ color: 'var(--color-coptic-crimson)', fontSize: 13 }}>
          {new Date(post.publishedAt).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}
          {post.author ? ` · ${post.author}` : ''}
        </p>
        {post.body.split('\n\n').map((p, i) => <p key={i}>{p}</p>)}
      </div>
    </main>
  );
}
