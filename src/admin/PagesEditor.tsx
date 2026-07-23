import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiGet, apiSend } from '../lib/api';
import { PAGE_TEMPLATES } from '../lib/pageTemplates';
import type { Block } from '../lib/blockTypes';
import type { SiteSettings } from '../lib/useSettings';
import ImageUpload from './ImageUpload';

interface PageContent { slug: string; title: string; body: string; imageUrl?: string; section?: string; watermark?: boolean; blocks?: Block[]; }
const empty: PageContent = { slug: '', title: '', body: '', imageUrl: '', section: '', watermark: false };

export default function PagesEditor() {
  const [pages, setPages] = useState<PageContent[]>([]);
  const [editing, setEditing] = useState<PageContent | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [saving, setSaving] = useState(false);

  // New-page wizard state
  const [templateKey, setTemplateKey] = useState('blank');
  const [description, setDescription] = useState('');
  const [suggesting, setSuggesting] = useState(false);
  const [suggestionNote, setSuggestionNote] = useState<string | null>(null);

  const load = () => apiGet<PageContent[]>('/pages').then((p) => setPages(p.sort((a, b) => a.title.localeCompare(b.title))));
  useEffect(() => { load(); }, []);

  async function suggestTemplate() {
    if (!description.trim()) return;
    setSuggesting(true);
    setSuggestionNote(null);
    try {
      const templateList = Object.entries(PAGE_TEMPLATES)
        .map(([key, t]) => `${key}: ${t.label} — ${t.description}`)
        .join('\n');
      const prompt = `A staff member wants to create a new page and described it as: "${description}"\n\nHere is the list of available page templates (key: label — description):\n${templateList}\n\nReply with ONLY the single best-matching template key from the list above, exactly as written (e.g. "programPage"), and nothing else — no explanation, no punctuation.`;
      const res = await apiSend<{ reply: string }>('/assistant-admin', 'POST', {
        messages: [{ role: 'user', text: prompt }],
      });
      const reply = res.reply.trim();
      const matchedKey = Object.keys(PAGE_TEMPLATES).find(
        (key) => reply === key || reply.toLowerCase().includes(key.toLowerCase())
      );
      if (matchedKey) {
        setTemplateKey(matchedKey);
        setSuggestionNote(`Suggested: "${PAGE_TEMPLATES[matchedKey].label}"`);
      } else {
        setSuggestionNote("Couldn't match a template automatically — pick one from the dropdown below.");
      }
    } catch {
      setSuggestionNote('Suggestion failed — pick a template from the dropdown below instead.');
    } finally {
      setSuggesting(false);
    }
  }

  async function save() {
    if (!editing) return;
    setSaving(true);
    try {
      if (isNew) {
        let blocks = PAGE_TEMPLATES[templateKey].build();
        // Auto-fill any Contact Card section with the site's real contact
        // info from Settings, so staff don't have to retype it.
        try {
          const settings = await apiGet<SiteSettings>('/settings');
          blocks = blocks.map((b) =>
            b.type === 'contactCard'
              ? { ...b, config: { ...b.config, address: settings.address, phone: settings.phone } }
              : b
          );
        } catch {
          // proceed without auto-fill if settings can't be loaded
        }
        await apiSend('/pages', 'POST', { ...editing, blocks });
      } else {
        await apiSend(`/pages/${editing.slug}`, 'PUT', editing);
      }
      setEditing(null);
      setDescription('');
      setSuggestionNote(null);
      setTemplateKey('blank');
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
                <Link to={`/admin/pages/${p.slug}/sections`}><button>Additional Sections{p.blocks?.length ? ` (${p.blocks.length})` : ''}</button></Link>{' '}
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
            <textarea value={editing.body} onChange={(e) => setEditing({ ...editing, body: e.target.value })} style={{ width: '100%' }} rows={isNew ? 4 : 10} />
          </label><br /><br />
          <ImageUpload label="Hero image (optional)" value={editing.imageUrl} onChange={(url) => setEditing({ ...editing, imageUrl: url })} /><br />
          <label>Breadcrumb section (e.g. "Programs", "Formation")<br />
            <input value={editing.section ?? ''} onChange={(e) => setEditing({ ...editing, section: e.target.value })} style={{ width: '100%' }} />
          </label><br /><br />
          <label>
            <input type="checkbox" checked={!!editing.watermark} onChange={(e) => setEditing({ ...editing, watermark: e.target.checked })} />
            {' '}Crimson cross watermark in hero (Formation pages)
          </label><br /><br />

          {isNew && (
            <div style={{ background: '#f7f7f5', padding: 12, marginBottom: 12 }}>
              <p style={{ fontSize: 13, fontWeight: 600, marginTop: 0 }}>
                Optional: start with a template (adds Additional Sections automatically)
              </p>
              <label style={{ fontSize: 13 }}>Not sure which to use? Describe the page:<br />
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="e.g. A page with a photo gallery from our spring festival"
                  rows={2}
                  style={{ width: '100%', marginTop: 4 }}
                />
              </label>
              <button onClick={suggestTemplate} disabled={suggesting || !description.trim()} style={{ marginTop: 6 }}>
                {suggesting ? 'Thinking…' : 'Suggest a Template'}
              </button>
              {suggestionNote && <p style={{ fontSize: 13, marginTop: 6, marginBottom: 0 }}>{suggestionNote}</p>}

              <label style={{ display: 'block', marginTop: 10 }}>Template<br />
                <select value={templateKey} onChange={(e) => setTemplateKey(e.target.value)} style={{ width: '100%' }}>
                  {Object.entries(PAGE_TEMPLATES).map(([key, t]) => (
                    <option key={key} value={key}>{t.label}</option>
                  ))}
                </select>
              </label>
              <p style={{ fontSize: 13, color: '#666', marginTop: 4, marginBottom: 0 }}>{PAGE_TEMPLATES[templateKey].description}</p>
            </div>
          )}

          <button onClick={save} disabled={saving || !editing.slug || !editing.title}>{saving ? 'Saving…' : 'Save changes'}</button>{' '}
          <button onClick={() => setEditing(null)}>Cancel</button>
        </div>
      )}
    </div>
  );
}
