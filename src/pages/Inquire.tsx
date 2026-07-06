import { useEffect } from 'react';
import { useSettings } from '../lib/useSettings';
import Hero from '../components/Hero';
import Breadcrumbs from '../components/Breadcrumbs';

export default function Inquire() {
  const settings = useSettings();

  useEffect(() => {
    // Calendly's inline widget embed script
    const script = document.createElement('script');
    script.src = 'https://assets.calendly.com/assets/external/widget.js';
    script.async = true;
    document.body.appendChild(script);
    return () => { document.body.removeChild(script); };
  }, []);

  return (
    <main>
      <Hero title="Inquire" interior subtitle="Admissions" />
      <Breadcrumbs section="Admissions" page="Inquire" />
      <div style={{ maxWidth: 720, margin: '0 auto', padding: '0 var(--space-3) var(--space-3)', textAlign: 'center' }}>
        <p>
          We'd love to get to know your family. Schedule a conversation or tour directly below —
          no forms to fill out first.
        </p>
      </div>
      <div
        className="calendly-inline-widget"
        data-url={settings.calendlyUrl}
        style={{ minWidth: 320, height: 700, maxWidth: 900, margin: '0 auto var(--space-5)' }}
      />
    </main>
  );
}
