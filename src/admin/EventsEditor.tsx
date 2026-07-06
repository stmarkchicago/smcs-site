import { useEffect, useState } from 'react';
import { apiGet, apiSend } from '../lib/api';

interface EventItem { id: string; title: string; date: string; location?: string; description: string; }
const empty: Omit<EventItem, 'id'> = { title: '', date: '', location: '', description: '' };

export default function EventsEditor() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [editing, setEditing] = useState<EventItem | null>(null);
  const [saving, setSaving] = useState(false);

  const load = () => apiGet<EventItem[]>('/events').then(setEvents);
  useEffect(() => { load(); }, []);

  async function save() {
    if (!editing) return;
    setSaving(true);
    try {
      if (editing.id) {
        await apiSend(`/events/${editing.id}`, 'PUT', editing);
      } else {
        await apiSend('/events', 'POST', editing);
      }
      setEditing(null);
      await load();
    } finally {
      setSaving(false);
    }
  }

  async function remove(id: string) {
    if (!confirm('Delete this event?')) return;
    await apiSend(`/events/${id}`, 'DELETE');
    await load();
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1>Events</h1>
        <button onClick={() => setEditing({ id: '', ...empty })}>+ Add event</button>
      </div>

      <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 16 }}>
        <thead><tr style={{ textAlign: 'left', borderBottom: '1px solid #ccc' }}><th>Title</th><th>Date</th><th></th></tr></thead>
        <tbody>
          {events.map((e) => (
            <tr key={e.id} style={{ borderBottom: '1px solid #eee' }}>
              <td>{e.title}</td>
              <td>{new Date(e.date).toLocaleString()}</td>
              <td style={{ textAlign: 'right' }}>
                <button onClick={() => setEditing(e)}>Edit</button>{' '}
                <button onClick={() => remove(e.id)}>Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {editing && (
        <div style={{ marginTop: 24, padding: 16, background: 'white', border: '1px solid #ddd', maxWidth: 480 }}>
          <h3>{editing.id ? 'Edit' : 'Add'} event</h3>
          <label>Title<br /><input value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} style={{ width: '100%' }} /></label><br /><br />
          <label>Date & time<br /><input type="datetime-local" value={editing.date?.slice(0, 16)} onChange={(e) => setEditing({ ...editing, date: new Date(e.target.value).toISOString() })} style={{ width: '100%' }} /></label><br /><br />
          <label>Location<br /><input value={editing.location} onChange={(e) => setEditing({ ...editing, location: e.target.value })} style={{ width: '100%' }} /></label><br /><br />
          <label>Description<br /><textarea value={editing.description} onChange={(e) => setEditing({ ...editing, description: e.target.value })} style={{ width: '100%' }} rows={4} /></label><br /><br />
          <button onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</button>{' '}
          <button onClick={() => setEditing(null)}>Cancel</button>
        </div>
      )}
    </div>
  );
}
