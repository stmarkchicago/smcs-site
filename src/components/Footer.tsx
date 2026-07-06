import { Link } from 'react-router-dom';
import { CopticCrossMark } from './OrnamentalArt';
import { useSettings } from '../lib/useSettings';

export default function Footer() {
  const s = useSettings();

  return (
    <footer style={{ background: 'var(--color-heritage-blue)', color: 'var(--color-warm-ivory)' }}>
      <hr className="crimson-rule-thick" />
      <div style={{ maxWidth: 'var(--content-max)', margin: '0 auto', padding: 'var(--space-4) var(--space-3)', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 'var(--space-4)' }}>
        <div>
          <CopticCrossMark size={32} color="var(--color-muted-gold)" />
          <h3 style={{ color: 'var(--color-parchment-white)', marginTop: 'var(--space-1)' }}>St. Mark Christian School</h3>
          <p style={{ opacity: 0.85, fontSize: 15, fontStyle: 'italic', fontFamily: 'var(--font-display)' }}>
            Ancient Christianity Forming the Whole Child.
          </p>
        </div>
        <div>
          <h4 style={{ color: 'var(--color-parchment-white)' }}>Visit</h4>
          <p style={{ opacity: 0.85, fontSize: 15 }}>
            {s.address}<br />
            {s.phone}<br />
            {s.email}
          </p>
        </div>
        <div>
          <h4 style={{ color: 'var(--color-parchment-white)' }}>Admissions</h4>
          <nav style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 15 }}>
            <a href={s.calendlyUrl} target="_blank" rel="noreferrer" style={{ color: 'var(--color-muted-gold)' }}>Inquire</a>
            <Link to={s.ctaDestinations.visit} style={{ color: 'var(--color-parchment-white)', opacity: 0.9 }}>Visit</Link>
            <Link to={s.ctaDestinations.apply} style={{ color: 'var(--color-parchment-white)', opacity: 0.9 }}>Apply</Link>
            <Link to={s.ctaDestinations.tuition} style={{ color: 'var(--color-parchment-white)', opacity: 0.9 }}>Tuition & Scholarships</Link>
          </nav>
        </div>
        <div>
          <h4 style={{ color: 'var(--color-parchment-white)' }}>Follow</h4>
          <nav style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 15 }}>
            <a href={s.social.instagram} target="_blank" rel="noreferrer" style={{ color: 'var(--color-parchment-white)', opacity: 0.9 }}>Instagram</a>
            <a href={s.social.facebook} target="_blank" rel="noreferrer" style={{ color: 'var(--color-parchment-white)', opacity: 0.9 }}>Facebook</a>
            <a href={s.social.youtube} target="_blank" rel="noreferrer" style={{ color: 'var(--color-parchment-white)', opacity: 0.9 }}>YouTube</a>
            <a href={s.social.linkedin} target="_blank" rel="noreferrer" style={{ color: 'var(--color-parchment-white)', opacity: 0.9 }}>LinkedIn</a>
          </nav>
        </div>
      </div>
      <div style={{ borderTop: '1px solid rgba(255,255,255,0.2)', textAlign: 'center', padding: 'var(--space-2)', fontSize: 13, opacity: 0.7 }}>
        © {new Date().getFullYear()} St. Mark Christian School
      </div>
    </footer>
  );
}
