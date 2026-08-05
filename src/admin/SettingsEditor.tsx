import { useEffect, useState } from 'react';
import { apiGet, apiSend } from '../lib/api';
import type { SiteSettings } from '../lib/useSettings';

export default function SettingsEditor() {
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => { apiGet<SiteSettings>('/settings').then(setSettings); }, []);

  async function save() {
    if (!settings) return;
    setSaving(true);
    setSaved(false);
    try {
      await apiSend('/settings', 'PUT', settings);
      setSaved(true);
    } finally {
      setSaving(false);
    }
  }

  if (!settings) return <p>Loading…</p>;

  return (
    <div style={{ maxWidth: 560 }}>
      <h1>Site Settings</h1>
      <p style={{ color: '#666', fontSize: '0.85rem' }}>
        These values are used site-wide — the footer, the Inquire button destination, and social links.
      </p>

      <h3>Contact</h3>
      <label>Phone<br /><input value={settings.phone} onChange={(e) => setSettings({ ...settings, phone: e.target.value })} style={{ width: '100%' }} /></label><br /><br />
      <label>Email<br /><input value={settings.email} onChange={(e) => setSettings({ ...settings, email: e.target.value })} style={{ width: '100%' }} /></label><br /><br />
      <label>Address<br /><input value={settings.address} onChange={(e) => setSettings({ ...settings, address: e.target.value })} style={{ width: '100%' }} /></label><br /><br />

      <h3>Admissions</h3>
      <label>Calendly URL (Inquire button destination)<br />
        <input value={settings.calendlyUrl} onChange={(e) => setSettings({ ...settings, calendlyUrl: e.target.value })} style={{ width: '100%' }} />
      </label><br /><br />

      <h3>Social Links</h3>
      {(['instagram', 'facebook', 'youtube', 'linkedin'] as const).map((key) => (
        <label key={key} style={{ display: 'block', marginBottom: 8, textTransform: 'capitalize' }}>
          {key}<br />
          <input
            value={settings.social[key]}
            onChange={(e) => setSettings({ ...settings, social: { ...settings.social, [key]: e.target.value } })}
            style={{ width: '100%' }}
          />
        </label>
      ))}

      <h3>Identity Bar</h3>
      <p style={{ color: '#666', fontSize: '0.85rem' }}>
        The strip of short phrases shown between the navigation and the homepage hero. One per line.
      </p>
      <textarea
        value={settings.identityBarItems.join('\n')}
        onChange={(e) => setSettings({ ...settings, identityBarItems: e.target.value.split('\n') })}
        style={{ width: '100%' }}
        rows={5}
      />

      <h3>Home Page</h3>
      <p style={{ color: '#666', fontSize: '0.85rem' }}>Every editable text block on the Home page.</p>
      <label>Hero tagline (large heading)<br />
        <input value={settings.home.heroTagline} onChange={(e) => setSettings({ ...settings, home: { ...settings.home, heroTagline: e.target.value } })} style={{ width: '100%' }} />
      </label><br /><br />
      <label>Hero subtitle (small caps line above the tagline)<br />
        <input value={settings.home.heroSubtitle} onChange={(e) => setSettings({ ...settings, home: { ...settings.home, heroSubtitle: e.target.value } })} style={{ width: '100%' }} />
      </label><br /><br />
      <label>Hero intro paragraph<br />
        <textarea value={settings.home.heroIntro} onChange={(e) => setSettings({ ...settings, home: { ...settings.home, heroIntro: e.target.value } })} style={{ width: '100%' }} rows={3} />
      </label><br /><br />
      <label>Program cards section heading<br />
        <input value={settings.home.programsHeading} onChange={(e) => setSettings({ ...settings, home: { ...settings.home, programsHeading: e.target.value } })} style={{ width: '100%' }} />
      </label><br /><br />
      <label>"Faith & Formation" band heading<br />
        <input value={settings.home.faithHeading} onChange={(e) => setSettings({ ...settings, home: { ...settings.home, faithHeading: e.target.value } })} style={{ width: '100%' }} />
      </label><br /><br />
      <label>"Faith & Formation" band body text<br />
        <textarea value={settings.home.faithBody} onChange={(e) => setSettings({ ...settings, home: { ...settings.home, faithBody: e.target.value } })} style={{ width: '100%' }} rows={3} />
      </label><br /><br />
      <label>Admissions strip heading<br />
        <input value={settings.home.admissionsHeading} onChange={(e) => setSettings({ ...settings, home: { ...settings.home, admissionsHeading: e.target.value } })} style={{ width: '100%' }} />
      </label><br /><br />
      <label>Admissions strip body text<br />
        <textarea value={settings.home.admissionsBody} onChange={(e) => setSettings({ ...settings, home: { ...settings.home, admissionsBody: e.target.value } })} style={{ width: '100%' }} rows={2} />
      </label>

      <br /><br />
      <button onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save Settings'}</button>
      {saved && <span style={{ marginLeft: 12, color: 'green' }}>Saved.</span>}
    </div>
  );
}
