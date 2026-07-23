import type { GalleryConfig } from '../lib/blockTypes';

export default function GalleryBlock({ config }: { config: GalleryConfig }) {
  return (
    <section style={{ maxWidth: 'var(--content-max)', margin: '0 auto', padding: 'var(--space-4) var(--space-3)' }}>
      {config.heading && <h2 className="h2-cormorant" style={{ textAlign: 'center' }}>{config.heading}</h2>}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 'var(--space-2)', marginTop: 'var(--space-3)' }}>
        {config.images?.map((img, i) => (
          <figure key={i} style={{ margin: 0 }}>
            <img src={img.url} alt={img.caption ?? ''} style={{ width: '100%', aspectRatio: '4/3', objectFit: 'cover' }} />
            {img.caption && <figcaption style={{ textAlign: 'center', fontSize: 14, marginTop: 4, fontFamily: 'var(--font-cta)' }}>{img.caption}</figcaption>}
          </figure>
        ))}
      </div>
    </section>
  );
}
