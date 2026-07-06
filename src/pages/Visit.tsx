import { useState } from 'react';
import { apiSend } from '../lib/api';
import Hero from '../components/Hero';
import Breadcrumbs from '../components/Breadcrumbs';

export default function Visit() {
  const [sent, setSent] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', phone: '', message: '' });
  const [sending, setSending] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSending(true);
    try {
      await apiSend('/forms', 'POST', { ...form, formType: 'visit-request' });
      setSent(true);
    } finally {
      setSending(false);
    }
  }

  return (
    <main>
      <Hero title="Visit" interior subtitle="Admissions" />
      <Breadcrumbs section="Admissions" page="Visit" />
      <div style={{ maxWidth: 560, margin: '0 auto', padding: '0 var(--space-3) var(--space-5)' }}>
        <p style={{ textAlign: 'center' }}>
          Prefer to arrange a visit directly rather than book online? Send us a note and our
          admissions team will follow up — or use <a href="/admissions/inquire">Inquire</a> to
          book a time instantly.
        </p>
        {sent ? (
          <p style={{ textAlign: 'center', fontStyle: 'italic', fontFamily: 'var(--font-display)', fontSize: 22 }}>
            Thank you — we'll be in touch soon.
          </p>
        ) : (
          <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <input placeholder="Name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} style={{ padding: 10, border: '0.5px solid var(--color-stone-border)' }} />
            <input placeholder="Email" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} style={{ padding: 10, border: '0.5px solid var(--color-stone-border)' }} />
            <input placeholder="Phone (optional)" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} style={{ padding: 10, border: '0.5px solid var(--color-stone-border)' }} />
            <textarea placeholder="Tell us about your family" required rows={4} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} style={{ padding: 10, border: '0.5px solid var(--color-stone-border)' }} />
            <button type="submit" disabled={sending} className="cta-label cta-inquire">{sending ? 'Sending…' : 'Request a Visit'}</button>
          </form>
        )}
      </div>
    </main>
  );
}
