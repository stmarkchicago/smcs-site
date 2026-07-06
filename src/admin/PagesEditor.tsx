import { useEffect, useState } from 'react';
import { apiGet, apiSend } from '../lib/api';

interface PageContent { slug: string; title: string; body: string; imageUrl?: string; section?: string; watermark?: boolean; }
const empty: PageContent = { slug: '', title: '', body: '', imageUrl: '', section: '', watermark: false };

export default function PagesEditor() {
  const [pages, setPages] = useState<PageContent[]>([]);
  const [editing, setEditing] = useState<PageContent | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = () => apiGet<PageContent[]>('/pages').then((p) => setPages(p.sort((a, b) => a.title.localeCompare(b.title))));
  useEffect(() => { load(); }, []);

  async function save() {
    if (!editing) return;
    setSaving(true);
    try {
      if (isNew) {
        await apiSend('/pages', 'POST', editing);
      } else {
        await apiSend(`/pages/${editing.slug}`, 'PUT', editing);
      }
      setEditing(null);
      await load();
    } finally {
      setSaving(false);
    }
  }

  async function remove(slug: string) {
    if (!confirm(`Delete the "${slug}" page? This can't be undone.`)) return;
    await apiSend(`/pages/${slug}`, 'DELETE');
    await load();
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1>Pages</h1>
        <button onClick={() => { setEditing({ ...empty }); setIsNew(true); }}>+ Add page</button>
      </div>
      <p style={{ color: '#666', fontSize: '0.85rem' }}>
        The slug becomes the page's URL — e.g. slug "tuition" is reachable at /p/tuition.
        Body supports blank-line paragraphs, **bold**, and numbered lists (1. 2. 3.).
      </p>

      <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 16 }}>
        <thead><tr style={{ textAlign: 'left', borderBottom: '1px solid #ccc' }}><th>Title</th><th>Slug</th><th></th></tr></thead>
        <tbody>
          {pages.map((p) => (
            <tr key={p.slug} style={{ borderBottom: '1px solid #eee' }}>
              <td>{p.title}</td>
              <td><code>/p/{p.slug}</code></td>
              <td style={{ textAlign: 'right' }}>
                <button onClick={() => { setEditing(p); setIsNew(false); }}>Edit</button>{' '}
                <button onClick={() => remove(p.slug)}>Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {editing && (
        <div style={{ marginTop: 24, padding: 16, background: 'white', border: '1px solid #ddd', maxWidth: 640 }}>
          <h3>{isNew ? 'Add' : 'Edit'} page</h3>
          {isNew && (
            <>
              <label>Slug (URL-safe, no spaces)<br />
                <input value={editing.slug} onChange={(e) => setEditing({ ...editing, slug: e.target.value.toLowerCase().replace(/\s+/g, '-') })} style={{ width: '100%' }} />
              </label><br /><br />
            </>
          )}
          <label>Title<br />
            <input value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} style={{ width: '100%' }} />
          </label><br /><br />
          <label>Body<br />
            <textarea value={editing.body} onChange={(e) => setEditing({ ...editing, body: e.target.value })} style={{ width: '100%' }} rows={10} />
          </label><br /><br />
          <label>Hero image URL (optional)<br />
            <input value={editing.imageUrl ?? ''} onChange={(e) => setEditing({ ...editing, imageUrl: e.target.value })} style={{ width: '100%' }} />
          </label><br /><br />
          <label>Breadcrumb section (e.g. "Programs", "Formation")<br />
            <input value={editing.section ?? ''} onChange={(e) => setEditing({ ...editing, section: e.target.value })} style={{ width: '100%' }} />
          </label><br /><br />
          <label>
            <input type="checkbox" checked={!!editing.watermark} onChange={(e) => setEditing({ ...editing, watermark: e.target.checked })} />
            {' '}Crimson cross watermark in hero (Formation pages)
          </label><br /><br />
          <button onClick={save} disabled={saving || !editing.slug || !editing.title}>{saving ? 'Saving…' : 'Save changes'}</button>{' '}
          <button onClick={() => setEditing(null)}>Cancel</button>
        </div>
      )}
    </div>
  );
}
