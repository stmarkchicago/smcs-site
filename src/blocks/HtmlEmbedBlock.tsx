import type { HtmlEmbedConfig } from '../lib/blockTypes';

// Rendered in a sandboxed iframe rather than injected directly into the
// page — this is what lets embed codes that rely on <script> tags (like
// EasyTithe or a registration form) actually execute. Content here is
// staff-authored through the AAD-gated admin, not public input.
export default function HtmlEmbedBlock({ config }: { config: HtmlEmbedConfig }) {
  if (!config.html) return null;
  return (
    <section style={{ maxWidth: 'var(--content-max)', margin: '0 auto', padding: 'var(--space-4) var(--space-3)' }}>
      {config.heading && <h2 className="h2-cormorant" style={{ textAlign: 'center' }}>{config.heading}</h2>}
      <iframe
        srcDoc={config.html}
        title={config.heading ?? 'Embedded form'}
        style={{ width: '100%', height: config.height ?? 700, border: 'none' }}
        sandbox="allow-scripts allow-forms allow-popups allow-same-origin allow-top-navigation-by-user-activation"
      />
    </section>
  );
}
