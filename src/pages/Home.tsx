import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiGet } from '../lib/api';
import { useSettings } from '../lib/useSettings';
import type { HomeButton } from '../lib/useSettings';
import Hero from '../components/Hero';
import CrossDividerBand from '../components/CrossDividerBand';
import { CopticCrossMark } from '../components/OrnamentalArt';
import type { Block } from '../lib/blockTypes';
import { sectionBackgroundStyle } from '../lib/blockTypes';
import { BLOCK_COMPONENTS } from '../blocks';

interface Slide { id: string; imageUrl: string; title: string; subtitle?: string; }
interface Testimonial { id: string; quote: string; attribution: string; }

const programs = [
  { title: 'Early Childhood Education', to: '/programs/early-childhood-education' },
  { title: 'Foundations', to: '/programs/foundations' },
  { title: 'Lower Elementary', to: '/programs/lower-elementary' },
  { title: 'Upper Elementary', to: '/programs/upper-elementary' },
];

const BUTTON_CLASS: Record<HomeButton['style'], string> = {
  primary: 'cta-inquire',
  outline: 'cta-outline',
  gold: 'cta-apply',
};

function HomeButtonLink({ button, calendlyUrl }: { button: HomeButton; calendlyUrl: string }) {
  const className = `cta-label ${BUTTON_CLASS[button.style] ?? 'cta-inquire'}`;
  if (button.url === 'CALENDLY') {
    return <a href={calendlyUrl} target="_blank" rel="noreferrer" className={className}>{button.label}</a>;
  }
  if (button.url.startsWith('/')) {
    return <Link to={button.url} className={className}>{button.label}</Link>;
  }
  return <a href={button.url} target="_blank" rel="noreferrer" className={className}>{button.label}</a>;
}

export default function Home() {
  const settings = useSettings();
  const home = settings.home;
  const [slides, setSlides] = useState<Slide[]>([]);
  const [slideIndex, setSlideIndex] = useState(0);
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [homeBlocks, setHomeBlocks] = useState<Block[]>([]);

  useEffect(() => {
    apiGet<Slide[]>('/heroSlides').then(setSlides).catch(() => {});
    apiGet<Testimonial[]>('/testimonials').then(setTestimonials).catch(() => {});
    // Optional additional sections attached to a "home" page record, added
    // the same way as any other page's Additional Sections — if none
    // exists yet, this fails quietly and nothing extra renders.
    apiGet<{ blocks?: Block[] }>('/pages/home').then((p) => setHomeBlocks(p.blocks ?? [])).catch(() => {});
  }, []);

  useEffect(() => {
    if (slides.length < 2) return;
    const t = setInterval(() => setSlideIndex((i) => (i + 1) % slides.length), 6000);
    return () => clearInterval(t);
  }, [slides]);

  const activeSlide = slides[slideIndex];
  const visibleHomeBlocks = homeBlocks.filter((b) => b.visible);
  const crossIcon = (size: number, color: string) =>
    settings.crossImageUrl
      ? <img src={settings.crossImageUrl} alt="" style={{ width: size, height: size, display: 'inline-block' }} />
      : <CopticCrossMark size={size} color={color} />;

  return (
    <main>
      <Hero
        title={home.heroTagline}
        subtitle={home.heroSubtitle}
        imageUrl={activeSlide?.imageUrl}
      >
        <p style={{ color: 'var(--color-parchment-white)', fontFamily: 'var(--font-body)', fontSize: 19, maxWidth: 620, margin: '16px auto 28px' }}>
          {home.heroIntro}
        </p>
        <div style={{ display: 'flex', gap: 14, justifyContent: 'center', flexWrap: 'wrap' }}>
          {(home.heroButtons ?? []).map((b, i) => <HomeButtonLink key={i} button={b} calendlyUrl={settings.calendlyUrl} />)}
        </div>
      </Hero>

      {/* Program cards */}
      <section style={{ maxWidth: 'var(--content-max)', margin: '0 auto', padding: 'var(--space-5) var(--space-3)' }}>
        <h2 className="h2-cormorant" style={{ textAlign: 'center', marginBottom: 'var(--space-4)' }}>{home.programsHeading}</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 'var(--space-3)' }}>
          {programs.map((p) => (
            <Link key={p.to} to={p.to} className="card" style={{ textDecoration: 'none', color: 'var(--color-ink-slate)', display: 'block' }}>
              <h3 style={{ fontFamily: 'var(--font-body)', fontSize: 20 }}>{p.title}</h3>
            </Link>
          ))}
        </div>
      </section>

      {/* Optional Additional Sections — staff-added buttons, images, colored
          sections, etc., via /admin/pages/home just like any other page */}
      {visibleHomeBlocks.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)', paddingBottom: 'var(--space-4)' }}>
          {visibleHomeBlocks.map((block) => {
            const Component = BLOCK_COMPONENTS[block.type];
            if (!Component) return null;
            const { background, className } = sectionBackgroundStyle(block.background);
            const hasColor = block.background && block.background !== 'none';
            return (
              <div key={block.id} className={className} style={{ background, padding: hasColor ? 'var(--space-4) 0' : undefined }}>
                <Component config={block.config} />
              </div>
            );
          })}
        </div>
      )}

      <CrossDividerBand />

      {/* Faith & Formation band — 5px crimson framing, 42px cross anchor */}
      <section style={{ background: 'var(--color-ink-slate)', color: 'var(--color-warm-ivory)' }}>
        <hr className="crimson-rule-band" />
        <div style={{ maxWidth: 720, margin: '0 auto', padding: 'var(--space-5) var(--space-3)', textAlign: 'center' }}>
          {crossIcon(42, 'var(--color-coptic-crimson)')}
          <h2 className="h2-cormorant" style={{ color: 'var(--color-parchment-white)', margin: 'var(--space-2) 0' }}>{home.faithHeading}</h2>
          <p style={{ opacity: 0.9 }}>{home.faithBody}</p>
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
        <h2 className="h2-cormorant" style={{ color: 'var(--color-parchment-white)' }}>{home.admissionsHeading}</h2>
        <p style={{ maxWidth: 480, margin: 'var(--space-2) auto var(--space-3)' }}>{home.admissionsBody}</p>
        <div style={{ display: 'flex', gap: 14, justifyContent: 'center', flexWrap: 'wrap' }}>
          {(home.admissionsButtons ?? []).map((b, i) => <HomeButtonLink key={i} button={b} calendlyUrl={settings.calendlyUrl} />)}
        </div>
      </section>
    </main>
  );
}
