import { useEffect, useState } from 'react';
import { apiGet, apiSend } from '../lib/api';

interface Entry { id: string; title: string; excerpt: string; body: string; author?: string; publishedAt?: string; }
const empty: Omit<Entry, 'id'> = { title: '', excerpt: '', body: '', author: '' };

export default function VoicesEditor() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [editing, setEditing] = useState<Entry | null>(null);
  const [saving, setSaving] = useState(false);

  const load = () => apiGet<Entry[]>('/voices').then(setEntries);
  useEffect(() => { load(); }, []);

  async function save() {
    if (!editing) return;
    setSaving(true);
    try {
      if (editing.id) await apiSend(`/voices/${editing.id}`, 'PUT', editing);
      else await apiSend('/voices', 'POST', editing);
      setEditing(null);
      await load();
    } finally { setSaving(false); }
  }

  async function remove(id: string) {
    if (!confirm('Delete this entry?')) return;
    await apiSend(`/voices/${id}`, 'DELETE');
    await load();
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1>Voices of St. Mark's</h1>
        <button onClick={() => setEditing({ id: '', ...empty })}>+ Add entry</button>
      </div>
      <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 16 }}>
        <thead><tr style={{ textAlign: 'left', borderBottom: '1px solid #ccc' }}><th>Title</th><th></th></tr></thead>
        <tbody>
          {entries.map((e) => (
            <tr key={e.id} style={{ borderBottom: '1px solid #eee' }}>
              <td>{e.title}</td>
              <td style={{ textAlign: 'right' }}>
                <button onClick={() => setEditing(e)}>Edit</button>{' '}
                <button onClick={() => remove(e.id)}>Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {editing && (
        <div style={{ marginTop: 24, padding: 16, background: 'white', border: '1px solid #ddd', maxWidth: 640 }}>
          <h3>{editing.id ? 'Edit' : 'Add'} entry</h3>
          <label>Title<br /><input value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} style={{ width: '100%' }} /></label><br /><br />
          <label>Author<br /><input value={editing.author} onChange={(e) => setEditing({ ...editing, author: e.target.value })} style={{ width: '100%' }} /></label><br /><br />
          <label>Excerpt<br /><textarea value={editing.excerpt} onChange={(e) => setEditing({ ...editing, excerpt: e.target.value })} style={{ width: '100%' }} rows={2} /></label><br /><br />
          <label>Full body<br /><textarea value={editing.body} onChange={(e) => setEditing({ ...editing, body: e.target.value })} style={{ width: '100%' }} rows={8} /></label><br /><br />
          <button onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</button>{' '}
          <button onClick={() => setEditing(null)}>Cancel</button>
        </div>
      )}
    </div>
  );
}
