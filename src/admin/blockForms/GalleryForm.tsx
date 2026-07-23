import ImageUpload from '../ImageUpload';
import type { GalleryConfig } from '../../lib/blockTypes';

export default function GalleryForm({ config, onChange }: { config: GalleryConfig; onChange: (c: GalleryConfig) => void }) {
  const images = config.images ?? [];
  function update(i: number, patch: Partial<{ url: string; caption?: string }>) {
    const next = [...images]; next[i] = { ...next[i], ...patch }; onChange({ ...config, images: next });
  }
  function remove(i: number) { onChange({ ...config, images: images.filter((_, idx) => idx !== i) }); }
  function add() { onChange({ ...config, images: [...images, { url: '' }] }); }

  return (
    <div>
      <label>Heading (optional)<br /><input value={config.heading ?? ''} onChange={(e) => onChange({ ...config, heading: e.target.value })} style={{ width: '100%' }} /></label><br /><br />
      {images.map((img, i) => (
        <div key={i} style={{ border: '1px solid #eee', padding: 8, marginBottom: 8 }}>
          <ImageUpload label={`Photo ${i + 1}`} value={img.url} onChange={(url) => update(i, { url })} />
          <input placeholder="Caption (optional)" value={img.caption ?? ''} onChange={(e) => update(i, { caption: e.target.value })} style={{ width: '100%' }} />
          <button onClick={() => remove(i)} style={{ marginTop: 4 }}>Remove photo</button>
        </div>
      ))}
      <button onClick={add}>+ Add photo</button>
    </div>
  );
}
