import type { HtmlEmbedConfig } from '../../lib/blockTypes';

export default function HtmlEmbedForm({ config, onChange }: { config: HtmlEmbedConfig; onChange: (c: HtmlEmbedConfig) => void }) {
  return (
    <div>
      <p style={{ fontSize: 13, color: '#666', marginTop: 0 }}>
        Paste the full embed code from EasyTithe (or any other form/registration provider)
        below. It renders exactly as pasted, including any scripts the form needs to work.
        Paste the <strong>complete</strong> snippet you were given — if there's an accompanying
        &lt;div&gt; along with a &lt;script&gt; tag, include both.
      </p>
      <label>Heading (optional)<br /><input value={config.heading ?? ''} onChange={(e) => onChange({ ...config, heading: e.target.value })} style={{ width: '100%' }} /></label><br /><br />
      <label>Embed code<br />
        <textarea value={config.html} onChange={(e) => onChange({ ...config, html: e.target.value })} style={{ width: '100%', fontFamily: 'monospace', fontSize: 13 }} rows={10} />
      </label><br /><br />
      <label>Embed height (pixels)<br />
        <input type="number" value={config.height ?? 700} onChange={(e) => onChange({ ...config, height: Number(e.target.value) })} style={{ width: 140 }} />
      </label>
      {config.html && (
        <div style={{ marginTop: 16 }}>
          <p style={{ fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Live preview:</p>
          <iframe
            srcDoc={config.html}
            title="Embed preview"
            style={{ width: '100%', height: config.height ?? 700, border: '1px solid #ddd' }}
            sandbox="allow-scripts allow-forms allow-popups allow-same-origin allow-top-navigation-by-user-activation"
          />
        </div>
      )}
    </div>
  );
}
