import { marked } from 'marked';
import type { MarkdownConfig } from '../../lib/blockTypes';

export default function MarkdownForm({ config, onChange }: { config: MarkdownConfig; onChange: (c: MarkdownConfig) => void }) {
  const previewHtml = marked.parse(config.markdown || '', { async: false }) as string;
  return (
    <div>
      <p style={{ fontSize: 13, color: '#666', marginTop: 0 }}>
        Standard Markdown — headings with #, **bold**, *italic*, [links](url), lists.
        You can also paste raw HTML (like an &lt;iframe&gt;) and it will render as-is.
      </p>
      <label>Heading (optional)<br /><input value={config.heading ?? ''} onChange={(e) => onChange({ ...config, heading: e.target.value })} style={{ width: '100%' }} /></label><br /><br />
      <label>Markdown content<br />
        <textarea value={config.markdown} onChange={(e) => onChange({ ...config, markdown: e.target.value })} style={{ width: '100%', fontFamily: 'monospace', fontSize: 13 }} rows={10} />
      </label>
      {config.markdown && (
        <div style={{ marginTop: 16 }}>
          <p style={{ fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Live preview:</p>
          <div style={{ border: '1px solid #ddd', padding: 16, background: 'white' }} dangerouslySetInnerHTML={{ __html: previewHtml }} />
        </div>
      )}
    </div>
  );
}
