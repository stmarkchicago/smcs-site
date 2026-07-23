import type { RichTextConfig } from '../lib/blockTypes';

function renderBody(body: string) {
  return body.split('\n\n').map((block, i) => {
    const html = block
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\[(.+?)\]\((.+?)\)/g, '<a href="$2">$1</a>');
    return <p key={i} dangerouslySetInnerHTML={{ __html: html }} />;
  });
}

export default function RichTextBlock({ config }: { config: RichTextConfig }) {
  const hasImage = config.imageUrl && config.imagePosition !== 'none';
  return (
    <section style={{ maxWidth: 720, margin: '0 auto', padding: 'var(--space-4) var(--space-3)' }}>
      <div style={{ display: 'flex', gap: 'var(--space-4)', flexWrap: 'wrap', flexDirection: config.imagePosition === 'right' ? 'row-reverse' : 'row' }}>
        {hasImage && (
          <img src={config.imageUrl} alt="" style={{ flex: '1 1 280px', maxWidth: 360, width: '100%', objectFit: 'cover' }} />
        )}
        <div style={{ flex: '2 1 320px' }}>
          {config.heading && <h2 className="h2-cormorant">{config.heading}</h2>}
          {renderBody(config.body || '')}
        </div>
      </div>
    </section>
  );
}
