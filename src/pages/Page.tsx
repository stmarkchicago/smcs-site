import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { apiGet } from '../lib/api';
import Hero from '../components/Hero';
import Breadcrumbs from '../components/Breadcrumbs';
import type { Block } from '../lib/blockTypes';
import { sectionBackgroundStyle } from '../lib/blockTypes';
import { BLOCK_COMPONENTS } from '../blocks';

interface PageContent {
  slug: string;
  title: string;
  body: string;
  imageUrl?: string;
  section?: string;   // breadcrumb section label, e.g. "Programs"
  watermark?: boolean; // crimson cross watermark in hero (Formation pages)
  blocks?: Block[];    // OPTIONAL additive sections — only present if staff
                        // chose to add extra sections. Existing pages
                        // without this field render exactly as before.
}

function renderBody(body: string) {
  return body.split('\n\n').map((block, i) => {
    if (/^\d+\.\s/.test(block)) {
      const items = block.split('\n').filter(Boolean);
      return (
        <ol key={i} style={{ paddingLeft: '1.2em' }}>
          {items.map((item, j) => (
            <li key={j} style={{ marginBottom: 4 }}>{item.replace(/^\d+\.\s/, '')}</li>
          ))}
        </ol>
      );
    }
    const html = block
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\[(.+?)\]\((.+?)\)/g, '<a href="$2">$1</a>');
    return <p key={i} dangerouslySetInnerHTML={{ __html: html }} />;
  });
}

export default function Page({ slug: fixedSlug }: { slug?: string }) {
  const params = useParams();
  const slug = fixedSlug ?? params.slug ?? '';
  const [page, setPage] = useState<PageContent | null>(null);
  const [status, setStatus] = useState<'loading' | 'ok' | 'notfound' | 'error'>('loading');

  useEffect(() => {
    setStatus('loading');
    apiGet<PageContent>(`/pages/${slug}`)
      .then((p) => { setPage(p); setStatus('ok'); })
      .catch((e) => setStatus(e.message.includes('404') ? 'notfound' : 'error'));
  }, [slug]);

  if (status === 'loading') return <main style={{ padding: 'var(--space-5)', textAlign: 'center' }}>Loading…</main>;
  if (status === 'notfound') return <main style={{ padding: 'var(--space-5)', textAlign: 'center' }}><p>This page hasn't been added to the CMS yet.</p></main>;
  if (status === 'error') return <main style={{ padding: 'var(--space-5)', textAlign: 'center' }}><p>Something went wrong loading this page. Try refreshing.</p></main>;

  const visibleBlocks = (page!.blocks ?? []).filter((b) => b.visible);

  return (
    <main>
      <Hero title={page!.title} imageUrl={page!.imageUrl} interior watermark={page!.watermark} />
      <Breadcrumbs section={page!.section} page={page!.title} />
      {page!.body && (
        <div style={{ maxWidth: 720, margin: '0 auto', padding: '0 var(--space-3) var(--space-5)' }}>
          {renderBody(page!.body)}
        </div>
      )}
      {visibleBlocks.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)', paddingBottom: 'var(--space-5)' }}>
          {visibleBlocks.map((block) => {
            const Component = BLOCK_COMPONENTS[block.type];
            if (!Component) return null;
            const { background, className } = sectionBackgroundStyle(block.background);
            const hasColor = block.background && block.background !== 'none';
            return (
              <div key={block.id} className={className} style={{ background, padding: hasColor ? 'var(--space-4) 0' : undefined }}>
                <Component config={block.config} />
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
}
