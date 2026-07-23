import type { ExternalLinkConfig } from '../../lib/blockTypes';

export default function ExternalLinkForm({ config, onChange }: { config: ExternalLinkConfig; onChange: (c: ExternalLinkConfig) => void }) {
  return (
    <div>
      <label>Heading (optional)<br /><input value={config.heading ?? ''} onChange={(e) => onChange({ ...config, heading: e.target.value })} style={{ width: '100%' }} /></label><br /><br />
      <label>Description (optional)<br /><textarea value={config.description ?? ''} onChange={(e) => onChange({ ...config, description: e.target.value })} style={{ width: '100%' }} rows={2} /></label><br /><br />
      <label>Button label<br /><input value={config.buttonLabel} onChange={(e) => onChange({ ...config, buttonLabel: e.target.value })} style={{ width: '100%' }} /></label><br /><br />
      <label>URL<br /><input value={config.url} onChange={(e) => onChange({ ...config, url: e.target.value })} style={{ width: '100%' }} /></label>
    </div>
  );
}
