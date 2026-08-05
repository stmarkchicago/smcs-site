import type { RichTextConfig } from '../lib/blockTypes';

// Content created before the rich text editor was added is plain text with
// **bold**/[link](url) markup; content from the editor is real HTML. This
// detects which one we've got so both keep rendering correctly — no
// migration needed for anything saved earlier.
function looksLikeHtml(body: string): boolean {
  return /<\/?[a-z][\s\S]*>/i.test(body);
}

function renderLegacyBody(body: string) {
  return body.split('\n\n').map((block, i) => {
    const html = block
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\[(.+?)\]\((.+?)\)/g, '<a href="$2">$1</a>');
    return <p key={i} dangerouslySetInnerHTML={{ __html: html }} />;
  });
}

export default function RichTextBlock({ config }: { config: RichTextConfig }) {
  const hasImage = config.imageUrl && config.imagePosition !== 'none';
  const body = config.body || '';
  return (
    <section style={{ maxWidth: 720, margin: '0 auto', padding: '0 var(--space-3)' }}>
      <div style={{ display: 'flex', gap: 'var(--space-4)', flexWrap: 'wrap', flexDirection: config.imagePosition === 'right' ? 'row-reverse' : 'row' }}>
        {hasImage && (
          <img src={config.imageUrl} alt="" style={{ flex: '1 1 280px', maxWidth: 360, width: '100%', objectFit: 'cover' }} />
        )}
        <div style={{ flex: '2 1 320px' }}>
          {config.heading && <h2 className="h2-cormorant">{config.heading}</h2>}
          {looksLikeHtml(body) ? (
            <div className="richtext-content" dangerouslySetInnerHTML={{ __html: body }} />
          ) : (
            renderLegacyBody(body)
          )}
        </div>
      </div>
    </section>
  );
}
