// Original, hand-authored SVG motifs — no stock imagery, no licensing concerns.
// Inspired by Coptic cross forms and Alexandrian classical column/geometric
// motifs referenced in the V4 design directive.

export function CopticCrossMark({ size = 48, color = 'var(--color-muted-gold)' }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path
        d="M50 8 L50 92 M50 8 C44 8 40 12 40 18 L40 26 M50 8 C56 8 60 12 60 18 L60 26 M18 50 L82 50 M18 50 C18 44 22 40 28 40 L36 40 M18 50 C18 56 22 60 28 60 L36 60 M82 50 C82 44 78 40 72 40 L64 40 M82 50 C82 56 78 60 72 60 L64 60"
        stroke={color}
        strokeWidth="4"
        strokeLinecap="round"
      />
      <circle cx="50" cy="50" r="6" fill={color} />
    </svg>
  );
}

export function ColumnDivider({ width = '100%' }: { width?: string | number }) {
  return (
    <svg width={width} height="28" viewBox="0 0 400 28" preserveAspectRatio="none" aria-hidden="true">
      <line x1="0" y1="14" x2="160" y2="14" stroke="var(--color-stone-border)" strokeWidth="1" />
      <line x1="240" y1="14" x2="400" y2="14" stroke="var(--color-stone-border)" strokeWidth="1" />
      <g transform="translate(200,14)">
        <circle r="4" fill="var(--color-muted-gold)" />
        <circle r="9" stroke="var(--color-muted-gold)" strokeWidth="1" fill="none" />
      </g>
    </svg>
  );
}

/** Full-bleed decorative band using a repeating geometric key pattern (classical, not literal Greek key — a restrained echo of it). */
export function GeometricBand({ height = 10 }: { height?: number }) {
  return (
    <svg width="100%" height={height} viewBox="0 0 120 10" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <pattern id="key-pattern" width="20" height="10" patternUnits="userSpaceOnUse">
          <path d="M0 10 L0 2 L8 2 L8 6 L14 6 L14 0 L20 0" stroke="var(--color-muted-gold)" strokeWidth="1.4" fill="none" />
        </pattern>
      </defs>
      <rect width="120" height="10" fill="url(#key-pattern)" />
    </svg>
  );
}

/** Placeholder for a real photo — used anywhere a staff/school photo will
 * eventually go, so the layout is correct today and swapping in a real
 * image later is a one-line change (just set photoUrl in the CMS). */
export function PhotoPlaceholder({ label }: { label: string }) {
  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        aspectRatio: '4/5',
        background: 'linear-gradient(135deg, var(--color-warm-ivory), var(--color-stone-border))',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: 'var(--color-coptic-crimson)',
      }}
    >
      <CopticCrossMark size={32} />
      <span style={{ position: 'absolute', bottom: 6, fontSize: '0.65rem', opacity: 0.6 }}>{label}</span>
    </div>
  );
}
