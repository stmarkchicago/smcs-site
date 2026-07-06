import { useEffect, useState } from 'react';
import { apiGet } from '../lib/api';
import { PhotoPlaceholder } from '../components/OrnamentalArt';
import Hero from '../components/Hero';
import Breadcrumbs from '../components/Breadcrumbs';

interface StaffMember { id: string; name: string; role: string; bio: string; photoUrl?: string; }

export default function StaffDirectory() {
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiGet<StaffMember[]>('/staff')
      .then(setStaff)
      .catch(() => setError('Could not load the staff directory. Try refreshing the page.'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <main>
      <Hero title="Faculty & Staff" interior />
      <Breadcrumbs section="About" page="Faculty & Staff" />
      <div style={{ maxWidth: 'var(--content-max)', margin: '0 auto', padding: '0 var(--space-3) var(--space-5)' }}>
        {loading && <p>Loading staff directory…</p>}
        {error && <p style={{ color: 'var(--color-coptic-crimson)' }}>{error}</p>}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 'var(--space-4)' }}>
          {staff.map((member) => (
            <article key={member.id}>
              {member.photoUrl ? (
                <img src={member.photoUrl} alt={member.name} style={{ width: '100%', aspectRatio: '4/5', objectFit: 'cover', marginBottom: 'var(--space-1)' }} />
              ) : (
                <div style={{ marginBottom: 'var(--space-1)' }}><PhotoPlaceholder label={member.name} /></div>
              )}
              <h3 style={{ fontSize: 20, fontFamily: 'var(--font-body)', marginBottom: 0 }}>{member.name}</h3>
              <p style={{ color: 'var(--color-coptic-crimson)', margin: '0 0 var(--space-1)', fontStyle: 'italic', fontFamily: 'var(--font-display)' }}>{member.role}</p>
              {member.bio && <p style={{ fontSize: 15 }}>{member.bio}</p>}
            </article>
          ))}
        </div>
      </div>
    </main>
  );
}
