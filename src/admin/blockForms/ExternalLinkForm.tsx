import type { ExternalLinkConfig } from '../../lib/blockTypes';

export default function ExternalLinkForm({ config, onChange }: { config: ExternalLinkConfig; onChange: (c: ExternalLinkConfig) => void }) {
  // Seed the new buttons array from the old single-button fields the first
  // time this section is opened, so existing content migrates smoothly.
  const buttons = config.buttons && config.buttons.length > 0
    ? config.buttons
    : config.buttonLabel
      ? [{ label: config.buttonLabel, url: config.url }]
      : [{ label: 'Learn More', url: '' }];

  function update(i: number, patch: Partial<{ label: string; url: string }>) {
    const next = [...buttons];
    next[i] = { ...next[i], ...patch };
    onChange({ ...config, buttons: next });
  }
  function remove(i: number) {
    onChange({ ...config, buttons: buttons.filter((_, idx) => idx !== i) });
  }
  function add() {
    onChange({ ...config, buttons: [...buttons, { label: 'Learn More', url: '' }] });
  }

  return (
    <div>
      <label>Heading (optional)<br /><input value={config.heading ?? ''} onChange={(e) => onChange({ ...config, heading: e.target.value })} style={{ width: '100%' }} /></label><br /><br />
      <label>Description (optional)<br /><textarea value={config.description ?? ''} onChange={(e) => onChange({ ...config, description: e.target.value })} style={{ width: '100%' }} rows={2} /></label><br /><br />

      <p style={{ fontWeight: 600, marginBottom: 6 }}>Buttons</p>
      {buttons.map((b, i) => (
        <div key={i} style={{ display: 'flex', gap: 8, marginBottom: 8, alignItems: 'center' }}>
          <input placeholder="Button label" value={b.label} onChange={(e) => update(i, { label: e.target.value })} style={{ flex: 1 }} />
          <input placeholder="URL" value={b.url} onChange={(e) => update(i, { url: e.target.value })} style={{ flex: 2 }} />
          <button onClick={() => remove(i)} disabled={buttons.length <= 1}>Remove</button>
        </div>
      ))}
      <button onClick={add}>+ Add another button</button>
    </div>
  );
}
