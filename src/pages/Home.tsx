import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiGet } from '../lib/api';
import { useSettings } from '../lib/useSettings';
import Hero from '../components/Hero';
import CrossDividerBand from '../components/CrossDividerBand';
import { CopticCrossMark } from '../components/OrnamentalArt';

interface Slide { id: string; imageUrl: string; title: string; subtitle?: string; }
interface Testimonial { id: string; quote: string; attribution: string; }

const programs = [
  { title: 'Early Childhood Education', to: '/programs/early-childhood-education' },
  { title: 'Foundations', to: '/programs/foundations' },
  { title: 'Lower Elementary', to: '/programs/lower-elementary' },
  { title: 'Upper Elementary', to: '/programs/upper-elementary' },
];

export default function Home() {
  const settings = useSettings();
  const [slides, setSlides] = useState<Slide[]>([]);
  const [slideIndex, setSlideIndex] = useState(0);
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);

  useEffect(() => {
    apiGet<Slide[]>('/heroSlides').then(setSlides).catch(() => {});
    apiGet<Testimonial[]>('/testimonials').then(setTestimonials).catch(() => {});
  }, []);

  useEffect(() => {
    if (slides.length < 2) return;
    const t = setInterval(() => setSlideIndex((i) => (i + 1) % slides.length), 6000);
    return () => clearInterval(t);
  }, [slides]);

  const activeSlide = slides[slideIndex];

  return (
    <main>
      <Hero
        title="Ancient Christianity Forming the Whole Child"
        subtitle="Coptic Orthodox · Christian Classical Education"
        imageUrl={activeSlide?.imageUrl}
      >
        <p style={{ color: 'var(--color-parchment-white)', fontFamily: 'var(--font-body)', fontSize: 19, maxWidth: 620, margin: '16px auto 28px' }}>
          A Coptic Orthodox, Christian Classical school in Burr Ridge, Illinois, combining the
          Montessori method in the earliest years with Christian Classical education as children
          grow into reason and expression.
        </p>
        <div style={{ display: 'flex', gap: 14, justifyContent: 'center', flexWrap: 'wrap' }}>
          <a href={settings.calendlyUrl} target="_blank" rel="noreferrer" className="cta-label cta-inquire">Inquire</a>
          <Link to={settings.ctaDestinations.visit} className="cta-label cta-outline" style={{ color: 'var(--color-parchment-white)', borderColor: 'var(--color-parchment-white)' }}>Visit</Link>
          <Link to={settings.ctaDestinations.apply} className="cta-label cta-apply">Apply</Link>
        </div>
      </Hero>

      {/* Program cards */}
      <section style={{ maxWidth: 'var(--content-max)', margin: '0 auto', padding: 'var(--space-5) var(--space-3)' }}>
        <h2 className="h2-cormorant" style={{ textAlign: 'center', marginBottom: 'var(--space-4)' }}>A Path from Infancy to Adolescence</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 'var(--space-3)' }}>
          {programs.map((p) => (
            <Link key={p.to} to={p.to} className="card" style={{ textDecoration: 'none', color: 'var(--color-ink-slate)', display: 'block' }}>
              <h3 style={{ fontFamily: 'var(--font-body)', fontSize: 20 }}>{p.title}</h3>
            </Link>
          ))}
        </div>
      </section>

      <CrossDividerBand />

      {/* Faith & Formation band — 5px crimson framing, 42px cross anchor */}
      <section style={{ background: 'var(--color-ink-slate)', color: 'var(--color-warm-ivory)' }}>
        <hr className="crimson-rule-band" />
        <div style={{ maxWidth: 720, margin: '0 auto', padding: 'var(--space-5) var(--space-3)', textAlign: 'center' }}>
          <CopticCrossMark size={42} color="var(--color-coptic-crimson)" />
          <h2 className="h2-cormorant" style={{ color: 'var(--color-parchment-white)', margin: 'var(--space-2) 0' }}>Faith & Formation</h2>
          <p style={{ opacity: 0.9 }}>
            Rooted in the Catechetical School of Alexandria and the Coptic Orthodox tradition,
            our formation is not a subject apart from learning but its foundation — nurturing
            children toward virtue as the Garden nurtures growth, and sheltering them as the Ark
            shelters a community of faith.
          </p>
          <Link to="/formation/our-coptic-orthodox-faith" style={{ color: 'var(--color-muted-gold)' }}>Learn about our Formation →</Link>
        </div>
        <hr className="crimson-rule-band" />
      </section>

      {/* Testimonials */}
      {testimonials.length > 0 && (
        <section style={{ maxWidth: 'var(--content-max)', margin: '0 auto', padding: 'var(--space-5) var(--space-3)' }}>
          <h2 className="h2-cormorant" style={{ textAlign: 'center', marginBottom: 'var(--space-4)' }}>Voices of Our Community</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 'var(--space-3)' }}>
            {testimonials.map((t) => (
              <div key={t.id} className="card card-gold" style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
                <p style={{ fontStyle: 'italic', fontFamily: 'var(--font-display)', fontSize: 22, flex: 1 }}>&ldquo;{t.quote}&rdquo;</p>
                <p style={{ fontFamily: 'var(--font-cta)', fontSize: 13, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em', marginTop: 'var(--space-2)' }}>
                  {t.attribution}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Admissions strip — Brand Blue background */}
      <section style={{ background: 'var(--color-brand-blue)', color: 'var(--color-parchment-white)', textAlign: 'center', padding: 'var(--space-5) var(--space-3)' }}>
        <h2 className="h2-cormorant" style={{ color: 'var(--color-parchment-white)' }}>Come and See</h2>
        <p style={{ maxWidth: 480, margin: 'var(--space-2) auto var(--space-3)' }}>
          We'd love to welcome your family for a visit and answer your questions about life at St. Mark's.
        </p>
        <div style={{ display: 'flex', gap: 14, justifyContent: 'center', flexWrap: 'wrap' }}>
          <a href={settings.calendlyUrl} target="_blank" rel="noreferrer" className="cta-label cta-inquire">Inquire</a>
          <Link to={settings.ctaDestinations.tuition} className="cta-label cta-apply">Tuition & Scholarships</Link>
        </div>
      </section>
    </main>
  );
}
