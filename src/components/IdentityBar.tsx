const proofPoints = [
  'Coptic Orthodox',
  'Early Childhood through Middle School',
  'Christian Classical Education',
  'Ancient Faith, Living Tradition',
];

export default function IdentityBar() {
  return (
    <div style={{ background: 'var(--color-ink-slate)', color: 'var(--color-warm-ivory)' }}>
      <div
        style={{
          maxWidth: 'var(--content-max)',
          margin: '0 auto',
          display: 'flex',
          justifyContent: 'center',
          flexWrap: 'wrap',
          gap: '0 2rem',
          padding: '8px 20px',
          fontFamily: 'var(--font-body)',
          fontVariant: 'small-caps',
          fontSize: 13,
          letterSpacing: '0.07em',
        }}
      >
        {proofPoints.map((p, i) => (
          <span key={p} style={{ display: 'flex', alignItems: 'center', gap: '2rem' }}>
            {p}
            {i < proofPoints.length - 1 && <span style={{ opacity: 0.5 }}>·</span>}
          </span>
        ))}
      </div>
    </div>
  );
}
