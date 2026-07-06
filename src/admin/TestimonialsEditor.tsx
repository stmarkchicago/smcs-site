import { useEffect, useState } from 'react';
import { apiGet, apiSend } from '../lib/api';

interface Testimonial { id: string; quote: string; attribution: string; }
const empty: Omit<Testimonial, 'id'> = { quote: '', attribution: '' };

export default function TestimonialsEditor() {
  const [items, setItems] = useState<Testimonial[]>([]);
  const [editing, setEditing] = useState<Testimonial | null>(null);
  const [saving, setSaving] = useState(false);

  const load = () => apiGet<Testimonial[]>('/testimonials').then(setItems);
  useEffect(() => { load(); }, []);

  async function save() {
    if (!editing) return;
    setSaving(true);
    try {
      if (editing.id) await apiSend(`/testimonials/${editing.id}`, 'PUT', editing);
      else await apiSend('/testimonials', 'POST', editing);
      setEditing(null);
      await load();
    } finally { setSaving(false); }
  }

  async function remove(id: string) {
    if (!confirm('Delete this testimonial?')) return;
    await apiSend(`/testimonials/${id}`, 'DELETE');
    await load();
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1>Homepage Testimonials</h1>
        <button onClick={() => setEditing({ id: '', ...empty })}>+ Add testimonial</button>
      </div>
      <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 16 }}>
        <thead><tr style={{ textAlign: 'left', borderBottom: '1px solid #ccc' }}><th>Quote</th><th>Attribution</th><th></th></tr></thead>
        <tbody>
          {items.map((t) => (
            <tr key={t.id} style={{ borderBottom: '1px solid #eee' }}>
              <td>{t.quote.slice(0, 60)}{t.quote.length > 60 ? '…' : ''}</td>
              <td>{t.attribution}</td>
              <td style={{ textAlign: 'right' }}>
                <button onClick={() => setEditing(t)}>Edit</button>{' '}
                <button onClick={() => remove(t.id)}>Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {editing && (
        <div style={{ marginTop: 24, padding: 16, background: 'white', border: '1px solid #ddd', maxWidth: 480 }}>
          <h3>{editing.id ? 'Edit' : 'Add'} testimonial</h3>
          <label>Quote<br /><textarea value={editing.quote} onChange={(e) => setEditing({ ...editing, quote: e.target.value })} style={{ width: '100%' }} rows={3} /></label><br /><br />
          <label>Attribution (e.g. "A Kindergarten Parent")<br /><input value={editing.attribution} onChange={(e) => setEditing({ ...editing, attribution: e.target.value })} style={{ width: '100%' }} /></label><br /><br />
          <button onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</button>{' '}
          <button onClick={() => setEditing(null)}>Cancel</button>
        </div>
      )}
    </div>
  );
}
