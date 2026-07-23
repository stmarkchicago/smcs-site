import type { ContactCardConfig } from '../lib/blockTypes';

export default function ContactCardBlock({ config }: { config: ContactCardConfig }) {
  return (
    <section style={{ maxWidth: 560, margin: '0 auto', padding: 'var(--space-4) var(--space-3)', textAlign: 'center' }}>
      {config.heading && <h2 className="h2-cormorant">{config.heading}</h2>}
      {config.note && <p>{config.note}</p>}
      {config.address && <p style={{ fontWeight: 600 }}>{config.address}</p>}
      {config.phone && <p><a href={`tel:${config.phone.replace(/\D/g, '')}`}>{config.phone}</a></p>}
      {config.mapLink && <a href={config.mapLink} target="_blank" rel="noreferrer" className="cta-label cta-inquire">Get Directions</a>}
    </section>
  );
}
