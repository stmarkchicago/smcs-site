import { useEffect, useState } from 'react';
import { apiGet, apiSend } from '../lib/api';

interface Slide { id: string; imageUrl: string; title: string; subtitle?: string; }
const empty: Omit<Slide, 'id'> = { imageUrl: '', title: '', subtitle: '' };

export default function HeroSlidesEditor() {
  const [slides, setSlides] = useState<Slide[]>([]);
  const [editing, setEditing] = useState<Slide | null>(null);
  const [saving, setSaving] = useState(false);

  const load = () => apiGet<Slide[]>('/heroSlides').then(setSlides);
  useEffect(() => { load(); }, []);

  async function save() {
    if (!editing) return;
    setSaving(true);
    try {
      if (editing.id) await apiSend(`/heroSlides/${editing.id}`, 'PUT', editing);
      else await apiSend('/heroSlides', 'POST', editing);
      setEditing(null);
      await load();
    } finally { setSaving(false); }
  }

  async function remove(id: string) {
    if (!confirm('Delete this slide?')) return;
    await apiSend(`/heroSlides/${id}`, 'DELETE');
    await load();
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1>Homepage Hero Slideshow</h1>
        <button onClick={() => setEditing({ id: '', ...empty })}>+ Add slide</button>
      </div>
      <p style={{ color: '#666', fontSize: '0.85rem' }}>Slides rotate automatically on the homepage hero every 6 seconds.</p>
      <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 16 }}>
        <thead><tr style={{ textAlign: 'left', borderBottom: '1px solid #ccc' }}><th>Title</th><th></th></tr></thead>
        <tbody>
          {slides.map((s) => (
            <tr key={s.id} style={{ borderBottom: '1px solid #eee' }}>
              <td>{s.title}</td>
              <td style={{ textAlign: 'right' }}>
                <button onClick={() => setEditing(s)}>Edit</button>{' '}
                <button onClick={() => remove(s.id)}>Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {editing && (
        <div style={{ marginTop: 24, padding: 16, background: 'white', border: '1px solid #ddd', maxWidth: 480 }}>
          <h3>{editing.id ? 'Edit' : 'Add'} slide</h3>
          <label>Image URL<br /><input value={editing.imageUrl} onChange={(e) => setEditing({ ...editing, imageUrl: e.target.value })} style={{ width: '100%' }} /></label><br /><br />
          <label>Title (shown large on the hero)<br /><input value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} style={{ width: '100%' }} /></label><br /><br />
          <label>Subtitle (optional, small caps above title)<br /><input value={editing.subtitle} onChange={(e) => setEditing({ ...editing, subtitle: e.target.value })} style={{ width: '100%' }} /></label><br /><br />
          <button onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</button>{' '}
          <button onClick={() => setEditing(null)}>Cancel</button>
        </div>
      )}
    </div>
  );
}
