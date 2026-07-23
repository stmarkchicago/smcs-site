import type { ContactCardConfig } from '../../lib/blockTypes';

export default function ContactCardForm({ config, onChange }: { config: ContactCardConfig; onChange: (c: ContactCardConfig) => void }) {
  return (
    <div>
      <label>Heading (optional)<br /><input value={config.heading ?? ''} onChange={(e) => onChange({ ...config, heading: e.target.value })} style={{ width: '100%' }} /></label><br /><br />
      <label>Note (optional)<br /><textarea value={config.note ?? ''} onChange={(e) => onChange({ ...config, note: e.target.value })} style={{ width: '100%' }} rows={2} /></label><br /><br />
      <label>Address<br /><input value={config.address ?? ''} onChange={(e) => onChange({ ...config, address: e.target.value })} style={{ width: '100%' }} /></label><br /><br />
      <label>Phone<br /><input value={config.phone ?? ''} onChange={(e) => onChange({ ...config, phone: e.target.value })} style={{ width: '100%' }} /></label><br /><br />
      <label>Map link (optional)<br /><input value={config.mapLink ?? ''} onChange={(e) => onChange({ ...config, mapLink: e.target.value })} style={{ width: '100%' }} /></label>
    </div>
  );
}
