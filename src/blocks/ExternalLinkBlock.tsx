import type { ExternalLinkConfig } from '../lib/blockTypes';

export default function ExternalLinkBlock({ config }: { config: ExternalLinkConfig }) {
  return (
    <section style={{ textAlign: 'center', padding: 'var(--space-4) var(--space-3)' }}>
      {config.heading && <h2 className="h2-cormorant">{config.heading}</h2>}
      {config.description && <p style={{ maxWidth: 500, margin: '0 auto var(--space-2)' }}>{config.description}</p>}
      <a href={config.url} target="_blank" rel="noreferrer" className="cta-label cta-apply">{config.buttonLabel}</a>
    </section>
  );
}
