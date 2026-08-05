import ImageUpload from '../ImageUpload';
import RichTextEditor from '../RichTextEditor';
import type { RichTextConfig } from '../../lib/blockTypes';

export default function RichTextForm({ config, onChange }: { config: RichTextConfig; onChange: (c: RichTextConfig) => void }) {
  return (
    <div>
      <label>Heading (optional)<br /><input value={config.heading ?? ''} onChange={(e) => onChange({ ...config, heading: e.target.value })} style={{ width: '100%' }} /></label><br /><br />
      <label style={{ display: 'block', marginBottom: 6 }}>Body text</label>
      <RichTextEditor value={config.body} onChange={(html) => onChange({ ...config, body: html })} />
      <br />
      <ImageUpload label="Image (optional)" value={config.imageUrl} onChange={(url) => onChange({ ...config, imageUrl: url })} />
      <label>Image position<br />
        <select value={config.imagePosition ?? 'none'} onChange={(e) => onChange({ ...config, imagePosition: e.target.value as any })}>
          <option value="none">No image</option>
          <option value="left">Left</option>
          <option value="right">Right</option>
        </select>
      </label>
    </div>
  );
}
