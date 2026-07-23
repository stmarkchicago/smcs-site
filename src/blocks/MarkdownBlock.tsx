import { marked } from 'marked';
import type { MarkdownConfig } from '../lib/blockTypes';

export default function MarkdownBlock({ config }: { config: MarkdownConfig }) {
  const html = marked.parse(config.markdown || '', { async: false }) as string;
  return (
    <section style={{ maxWidth: 720, margin: '0 auto', padding: 'var(--space-4) var(--space-3)' }}>
      {config.heading && <h2 className="h2-cormorant">{config.heading}</h2>}
      <div className="markdown-content" dangerouslySetInnerHTML={{ __html: html }} />
    </section>
  );
}
