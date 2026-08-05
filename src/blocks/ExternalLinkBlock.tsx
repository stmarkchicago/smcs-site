import type { ExternalLinkConfig } from '../lib/blockTypes';

export default function ExternalLinkBlock({ config }: { config: ExternalLinkConfig }) {
  // Prefer the new multi-button array; fall back to the single legacy
  // button so anything created before multi-button support still renders.
  const buttons = config.buttons && config.buttons.length > 0
    ? config.buttons
    : config.buttonLabel
      ? [{ label: config.buttonLabel, url: config.url }]
      : [];

  return (
    <section style={{ textAlign: 'center', padding: '0 var(--space-3)' }}>
      {config.heading && <h2 className="h2-cormorant">{config.heading}</h2>}
      {config.description && <p style={{ maxWidth: 500, margin: '0 auto var(--space-2)' }}>{config.description}</p>}
      <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
        {buttons.map((b, i) => (
          <a key={i} href={b.url} target="_blank" rel="noreferrer" className="cta-label cta-apply">{b.label}</a>
        ))}
      </div>
    </section>
  );
}
