import { useEffect, useState } from 'react';
import { apiGet } from '../lib/api';

interface Submission { id: string; formType: string; name: string; email: string; message: string; submittedAt: string; }

export default function FormsInbox() {
  const [items, setItems] = useState<Submission[]>([]);
  useEffect(() => { apiGet<Submission[]>('/forms-admin').then(setItems).catch(() => {}); }, []);
  return (
    <div>
      <h1>Form Submissions</h1>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead><tr><th align="left">From</th><th align="left">Type</th><th align="left">Message</th><th align="left">Date</th></tr></thead>
        <tbody>
          {items.map((s) => (
            <tr key={s.id} style={{ borderTop: '1px solid #eee' }}>
              <td>{s.name} ({s.email})</td>
              <td>{s.formType}</td>
              <td>{s.message}</td>
              <td>{new Date(s.submittedAt).toLocaleDateString()}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
