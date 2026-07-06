import { useState } from 'react';
import { apiSend } from '../lib/api';

interface Props {
  value: string | undefined;
  onChange: (url: string) => void;
  label?: string;
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      resolve(result.split(',')[1]);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function ImageUpload({ value, onChange, label = 'Image' }: Props) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFile(file: File) {
    setUploading(true);
    setError(null);
    try {
      const dataBase64 = await fileToBase64(file);
      const res = await apiSend<{ url: string }>('/upload', 'POST', {
        filename: file.name,
        contentType: file.type,
        dataBase64,
      });
      onChange(res.url);
    } catch {
      setError('Upload failed. Try a smaller image or paste a URL instead.');
    } finally {
      setUploading(false);
    }
  }

  return (
    <div>
      <label>{label}<br />
        <input value={value ?? ''} onChange={(e) => onChange(e.target.value)} style={{ width: '100%' }} placeholder="Paste a URL, or upload a file below" />
      </label>
      <div style={{ marginTop: 6, display: 'flex', alignItems: 'center', gap: 10 }}>
        <input
          type="file"
          accept="image/*"
          disabled={uploading}
          onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }}
        />
        {uploading && <span style={{ fontSize: 13, color: '#666' }}>Uploading…</span>}
      </div>
      {error && <p style={{ color: 'crimson', fontSize: 13 }}>{error}</p>}
      {value && (
        <img src={value} alt="" style={{ maxWidth: 160, maxHeight: 160, marginTop: 8, display: 'block', objectFit: 'cover' }} />
      )}
    </div>
  );
}