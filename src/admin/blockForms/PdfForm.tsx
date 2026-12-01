import { useState } from 'react';
import type { PdfConfig } from '../../lib/blockTypes';
import { apiSend } from '../../lib/api';
import { blobToBase64, friendlyError } from '../uploadHelpers';
import { pdfLinks } from '../../blocks/PdfBlock';

const MAX_BYTES = 20 * 1024 * 1024;

// Every real PDF starts with "%PDF-" near the top of the file.
async function isPdf(file: File): Promise<boolean> {
  const head = new Uint8Array(await file.slice(0, 1024).arrayBuffer());
  const text = String.fromCharCode(...head);
  return text.includes('%PDF-');
}

export default function PdfForm({ config, onChange }: { config: PdfConfig; onChange: (c: PdfConfig) => void }) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFile(file: File) {
    setError(null);
    if (file.size > MAX_BYTES) { setError('That PDF is over 20MB. Try a smaller or compressed copy.'); return; }
    if (!(await isPdf(file))) { setError('That file is not a PDF. Choose a .pdf file.'); return; }
    setUploading(true);
    try {
      const dataBase64 = await blobToBase64(file);
      // Always sent as a PDF, even when the phone or computer doesn't say what kind of file it is.
      const filename = /\.pdf$/i.test(file.name) ? file.name : `${file.name || 'document'}.pdf`;
      const res = await apiSend<{ url: string }>('/upload', 'POST', { filename, contentType: 'application/pdf', dataBase64 });
      const title = config.title?.trim() ? config.title : file.name.replace(/\.pdf$/i, '');
      onChange({ ...config, url: res.url, title });
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setUploading(false);
    }
  }

  const links = config.url?.trim() ? pdfLinks(config.url, config.title) : null;

  return (
    <div>
      <label>Heading (optional)<br />
        <input value={config.heading ?? ''} onChange={(e) => onChange({ ...config, heading: e.target.value })} style={{ width: '100%' }} />
      </label><br /><br />

      <div style={{ marginBottom: 10 }}>
        <label style={{ fontSize: 13, fontWeight: 600 }}>PDF file<br />
          <input value={config.url ?? ''} onChange={(e) => onChange({ ...config, url: e.target.value })} style={{ width: '100%' }} placeholder="Upload a PDF below, or paste a PDF address" />
        </label>
        <div style={{ marginTop: 4, display: 'flex', alignItems: 'center', gap: 10 }}>
          <input type="file" accept="application/pdf,.pdf" disabled={uploading} onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); e.target.value = ''; }} />
          {uploading && <span style={{ fontSize: 12, color: '#666' }}>Uploading…</span>}
        </div>
        {error && <p style={{ color: 'crimson', fontSize: 12 }}>{error}</p>}
        {links && <p style={{ fontSize: 12, margin: '6px 0 0' }}><a href={links.open} target="_blank" rel="noopener noreferrer">Check the PDF in a new tab</a></p>}
      </div>

      <label>Name for the downloaded file<br />
        <input value={config.title ?? ''} onChange={(e) => onChange({ ...config, title: e.target.value })} style={{ width: '100%' }} placeholder="e.g. Raffle Rules" />
      </label><br /><br />

      <label style={{ display: 'block' }}>
        <input type="checkbox" checked={config.showDownload !== false} onChange={(e) => onChange({ ...config, showDownload: e.target.checked })} /> Show “Download” button
      </label>
      <label style={{ display: 'block' }}>
        <input type="checkbox" checked={config.showOpen !== false} onChange={(e) => onChange({ ...config, showOpen: e.target.checked })} /> Show “Open full screen” button
      </label>
      <p style={{ fontSize: 12, color: '#666' }}>All pages of the PDF are shown on the page. Pasted addresses from other websites may not display (their site has to allow it); uploaded PDFs always work.</p>
    </div>
  );
}
