import { useEffect, useState } from 'react';
import { apiGet, apiSend } from '../lib/api';

interface StaffMember {
  id: string;
  name: string;
  role: string;
  bio: string;
  photoUrl?: string;
}

const empty: Omit<StaffMember, 'id'> = { name: '', role: '', bio: '', photoUrl: '' };

export default function StaffEditor() {
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [editing, setEditing] = useState<StaffMember | null>(null);
  const [saving, setSaving] = useState(false);

  const load = () => apiGet<StaffMember[]>('/staff').then(setStaff);
  useEffect(() => { load(); }, []);

  async function save() {
    if (!editing) return;
    setSaving(true);
    try {
      if (editing.id) {
        await apiSend(`/staff/${editing.id}`, 'PUT', editing);
      } else {
        await apiSend('/staff', 'POST', editing);
      }
      setEditing(null);
      await load();
    } finally {
      setSaving(false);
    }
  }

  async function remove(id: string) {
    if (!confirm('Remove this staff member?')) return;
    await apiSend(`/staff/${id}`, 'DELETE');
    await load();
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1>Staff Directory</h1>
        <button onClick={() => setEditing({ id: '', ...empty })}>+ Add staff member</button>
      </div>

      <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 16 }}>
        <thead>
          <tr style={{ textAlign: 'left', borderBottom: '1px solid #ccc' }}>
            <th>Name</th><th>Role</th><th></th>
          </tr>
        </thead>
        <tbody>
          {staff.map((s) => (
            <tr key={s.id} style={{ borderBottom: '1px solid #eee' }}>
              <td>{s.name}</td>
              <td>{s.role}</td>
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
          <h3>{editing.id ? 'Edit' : 'Add'} staff member</h3>
          <label>Name<br />
            <input value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} style={{ width: '100%' }} />
          </label><br /><br />
          <label>Role / Title<br />
            <input value={editing.role} onChange={(e) => setEditing({ ...editing, role: e.target.value })} style={{ width: '100%' }} />
          </label><br /><br />
          <label>Bio<br />
            <textarea value={editing.bio} onChange={(e) => setEditing({ ...editing, bio: e.target.value })} style={{ width: '100%' }} rows={4} />
          </label><br /><br />
          <label>Photo URL<br />
            <input value={editing.photoUrl} onChange={(e) => setEditing({ ...editing, photoUrl: e.target.value })} style={{ width: '100%' }} />
          </label><br /><br />
          <button onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</button>{' '}
          <button onClick={() => setEditing(null)}>Cancel</button>
        </div>
      )}
    </div>
  );
}
