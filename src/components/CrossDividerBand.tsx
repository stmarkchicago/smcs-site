import { CopticCrossMark } from './OrnamentalArt';

/** 24px Golden Coptic Cross flanked by short Muted Gold rules — used between homepage sections. */
export default function CrossDividerBand() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 16, padding: 'var(--space-3) 0' }}>
      <span style={{ width: 60, height: 1, background: 'var(--color-muted-gold)' }} />
      <CopticCrossMark size={24} color="var(--color-muted-gold)" />
      <span style={{ width: 60, height: 1, background: 'var(--color-muted-gold)' }} />
    </div>
  );
}
