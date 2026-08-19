import { useEffect, useState } from 'react';
import { apiGet, apiSend } from '../lib/api';
import type { SiteSettings, HomeButton } from '../lib/useSettings';
import ImageUpload from './ImageUpload';

function ButtonListEditor({ buttons, onChange }: { buttons: HomeButton[]; onChange: (b: HomeButton[]) => void }) {
  function update(i: number, patch: Partial<HomeButton>) {
    const next = [...buttons];
    next[i] = { ...next[i], ...patch };
    onChange(next);
  }
  function remove(i: number) { onChange(buttons.filter((_, idx) => idx !== i)); }
  function add() { onChange([...buttons, { label: 'Learn More', url: '', style: 'primary' }]); }
  function move(i: number, dir: -1 | 1) {
    const target = i + dir;
    if (target < 0 || target >= buttons.length) return;
    const next = [...buttons];
    [next[i], next[target]] = [next[target], next[i]];
    onChange(next);
  }

  return (
    <div>
      {buttons.map((b, i) => (
        <div key={i} style={{ display: 'flex', gap: 6, marginBottom: 6, alignItems: 'center' }}>
          <button onClick={() => move(i, -1)} disabled={i === 0} title="Move earlier">↑</button>
          <button onClick={() => move(i, 1)} disabled={i === buttons.length - 1} title="Move later">↓</button>
          <input placeholder="Label" value={b.label} onChange={(e) => update(i, { label: e.target.value })} style={{ flex: 1 }} />
          <input
            placeholder='URL, or "CALENDLY" to use the Calendly link above'
            value={b.url}
            onChange={(e) => update(i, { url: e.target.value })}
            style={{ flex: 2 }}
          />
          <select value={b.style} onChange={(e) => update(i, { style: e.target.value as HomeButton['style'] })}>
            <option value="primary">Primary (blue)</option>
            <option value="gold">Gold</option>
            <option value="outline">Outline</option>
          </select>
          <button onClick={() => remove(i)}>Remove</button>
        </div>
      ))}
      <button onClick={add}>+ Add button</button>
    </div>
  );
}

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

      <h3>Branding</h3>
      <ImageUpload label="Logo (upload a transparent-background PNG or SVG)" value={settings.logoUrl} onChange={(url) => setSettings({ ...settings, logoUrl: url })} />
      <ImageUpload label="Custom Coptic cross graphic (optional — replaces the built-in cross mark everywhere it appears)" value={settings.crossImageUrl} onChange={(url) => setSettings({ ...settings, crossImageUrl: url })} />

      <h3>Contact</h3>
      <label>Phone<br /><input value={settings.phone} onChange={(e) => setSettings({ ...settings, phone: e.target.value })} style={{ width: '100%' }} /></label><br /><br />
      <label>Email<br /><input value={settings.email} onChange={(e) => setSettings({ ...settings, email: e.target.value })} style={{ width: '100%' }} /></label><br /><br />
      <label>Address<br /><input value={settings.address} onChange={(e) => setSettings({ ...settings, address: e.target.value })} style={{ width: '100%' }} /></label><br /><br />

      <h3>Admissions</h3>
      <label>Calendly URL (used by any button set to "CALENDLY")<br />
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
      <p style={{ color: '#666', fontSize: '0.85rem' }}>
        Every editable text block on the Home page. For section-level additions (extra buttons, images,
        photo galleries, colored sections), go to Pages → find "Home" → Additional Sections.
      </p>
      <label>Hero tagline (large heading)<br />
        <input value={settings.home.heroTagline} onChange={(e) => setSettings({ ...settings, home: { ...settings.home, heroTagline: e.target.value } })} style={{ width: '100%' }} />
      </label><br /><br />
      <label>Hero subtitle (small caps line above the tagline)<br />
        <input value={settings.home.heroSubtitle} onChange={(e) => setSettings({ ...settings, home: { ...settings.home, heroSubtitle: e.target.value } })} style={{ width: '100%' }} />
      </label><br /><br />
      <label>Hero intro paragraph<br />
        <textarea value={settings.home.heroIntro} onChange={(e) => setSettings({ ...settings, home: { ...settings.home, heroIntro: e.target.value } })} style={{ width: '100%' }} rows={3} />
      </label><br /><br />

      <label style={{ display: 'block', marginBottom: 6, fontWeight: 600 }}>Hero buttons</label>
      <ButtonListEditor buttons={settings.home.heroButtons ?? []} onChange={(b) => setSettings({ ...settings, home: { ...settings.home, heroButtons: b } })} />
      <br />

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
      </label><br /><br />

      <label style={{ display: 'block', marginBottom: 6, fontWeight: 600 }}>Admissions strip buttons</label>
      <ButtonListEditor buttons={settings.home.admissionsButtons ?? []} onChange={(b) => setSettings({ ...settings, home: { ...settings.home, admissionsButtons: b } })} />

      <br /><br />
      <button onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save Settings'}</button>
      {saved && <span style={{ marginLeft: 12, color: 'green' }}>Saved.</span>}
    </div>
  );
}
