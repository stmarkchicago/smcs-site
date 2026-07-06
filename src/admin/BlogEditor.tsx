import { useEffect, useState } from 'react';
import { apiGet, apiSend } from '../lib/api';

interface Post { id: string; title: string; excerpt: string; body: string; author?: string; publishedAt?: string; }
const empty: Omit<Post, 'id'> = { title: '', excerpt: '', body: '', author: '' };

export default function BlogEditor() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [editing, setEditing] = useState<Post | null>(null);
  const [saving, setSaving] = useState(false);

  const load = () => apiGet<Post[]>('/blog').then(setPosts);
  useEffect(() => { load(); }, []);

  async function save() {
    if (!editing) return;
    setSaving(true);
    try {
      if (editing.id) {
        await apiSend(`/blog/${editing.id}`, 'PUT', editing);
      } else {
        await apiSend('/blog', 'POST', editing);
      }
      setEditing(null);
      await load();
    } finally {
      setSaving(false);
    }
  }

  async function remove(id: string) {
    if (!confirm('Delete this post?')) return;
    await apiSend(`/blog/${id}`, 'DELETE');
    await load();
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1>Blog / News</h1>
        <button onClick={() => setEditing({ id: '', ...empty })}>+ Add post</button>
      </div>

      <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 16 }}>
        <thead><tr style={{ textAlign: 'left', borderBottom: '1px solid #ccc' }}><th>Title</th><th>Published</th><th></th></tr></thead>
        <tbody>
          {posts.map((p) => (
            <tr key={p.id} style={{ borderBottom: '1px solid #eee' }}>
              <td>{p.title}</td>
              <td>{p.publishedAt ? new Date(p.publishedAt).toLocaleDateString() : '—'}</td>
              <td style={{ textAlign: 'right' }}>
                <button onClick={() => setEditing(p)}>Edit</button>{' '}
                <button onClick={() => remove(p.id)}>Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {editing && (
        <div style={{ marginTop: 24, padding: 16, background: 'white', border: '1px solid #ddd', maxWidth: 640 }}>
          <h3>{editing.id ? 'Edit' : 'Add'} post</h3>
          <label>Title<br /><input value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} style={{ width: '100%' }} /></label><br /><br />
          <label>Author<br /><input value={editing.author} onChange={(e) => setEditing({ ...editing, author: e.target.value })} style={{ width: '100%' }} /></label><br /><br />
          <label>Excerpt (shown on the News list)<br /><textarea value={editing.excerpt} onChange={(e) => setEditing({ ...editing, excerpt: e.target.value })} style={{ width: '100%' }} rows={2} /></label><br /><br />
          <label>Full post body<br /><textarea value={editing.body} onChange={(e) => setEditing({ ...editing, body: e.target.value })} style={{ width: '100%' }} rows={8} /></label><br /><br />
          <button onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</button>{' '}
          <button onClick={() => setEditing(null)}>Cancel</button>
        </div>
      )}
    </div>
  );
}
