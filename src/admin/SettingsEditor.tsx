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

      <br />
      <button onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save Settings'}</button>
      {saved && <span style={{ marginLeft: 12, color: 'green' }}>Saved.</span>}
    </div>
  );
}
