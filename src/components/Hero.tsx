import { CopticCrossMark } from './OrnamentalArt';

interface HeroProps {
  title: string;
  subtitle?: string;
  imageUrl?: string;
  interior?: boolean;   // interior page hero: shorter, framed by crimson bands, watermark cross
  watermark?: boolean;  // low-opacity crimson cross overlay (Formation pages)
  children?: React.ReactNode;
}

export default function Hero({ title, subtitle, imageUrl, interior = false, watermark = false, children }: HeroProps) {
  return (
    <div>
      {interior && <hr className="crimson-rule-band" />}
      <div
        style={{
          position: 'relative',
          minHeight: interior ? 260 : 480,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          backgroundImage: imageUrl ? `url(${imageUrl})` : undefined,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundColor: 'var(--color-heritage-blue)',
        }}
      >
        {/* 55% Deep Heritage Blue overlay, locked on every hero */}
        <div style={{ position: 'absolute', inset: 0, background: 'var(--color-heritage-blue)', opacity: 0.55 }} />

        {watermark && (
          <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: 0.12, pointerEvents: 'none' }}>
            <CopticCrossMark size={280} color="var(--color-coptic-crimson)" />
          </div>
        )}

        <div style={{ position: 'relative', zIndex: 1, maxWidth: 780, padding: '0 var(--space-3)' }}>
          {subtitle && (
            <p style={{ fontFamily: 'var(--font-cta)', fontWeight: 600, fontSize: 13, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--color-warm-ivory)', marginBottom: 8 }}>
              {subtitle}
            </p>
          )}
          <h1
            className={interior ? 'h1-interior' : undefined}
            style={{ color: 'var(--color-parchment-white)', fontSize: interior ? 'clamp(2.5rem, 6vw, 76px)' : 'clamp(2.5rem, 6vw, 4.5rem)' }}
          >
            {title}
          </h1>
          {children}
        </div>
      </div>
      {interior && <hr className="crimson-rule-band" />}
    </div>
  );
}
