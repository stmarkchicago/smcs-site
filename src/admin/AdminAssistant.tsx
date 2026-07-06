import { useState } from 'react';
import { apiSend } from '../lib/api';

interface Msg { role: 'user' | 'assistant'; text: string; }

export default function AdminAssistant() {
  const [messages, setMessages] = useState<Msg[]>([
    { role: 'assistant', text: "Hi! I can help you draft or revise copy for any page, blog post, staff bio, or event. What do you need written?" },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);

  async function send() {
    if (!input.trim()) return;
    const next = [...messages, { role: 'user', text: input } as Msg];
    setMessages(next);
    setInput('');
    setSending(true);
    try {
      const res = await apiSend<{ reply: string }>('/admin/assistant', 'POST', { messages: next });
      setMessages([...next, { role: 'assistant', text: res.reply }]);
    } catch {
      setMessages([...next, { role: 'assistant', text: 'Something went wrong reaching the assistant. Try again.' }]);
    } finally {
      setSending(false);
    }
  }

  return (
    <div>
      <h1>AI Assistant</h1>
      <p style={{ color: '#666', fontSize: '0.9rem' }}>
        Draft copy here, then copy it into the Pages, Blog, Staff, or Events editor to publish it.
      </p>
      <div style={{ background: 'white', border: '1px solid #ddd', height: 420, display: 'flex', flexDirection: 'column', maxWidth: 640 }}>
        <div style={{ flex: 1, overflowY: 'auto', padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
          {messages.map((m, i) => (
            <div key={i} style={{ alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start', maxWidth: '85%' }}>
              <div style={{ background: m.role === 'user' ? '#B08D3E22' : '#f2f2f2', padding: '8px 12px', borderRadius: 6, whiteSpace: 'pre-wrap' }}>
                {m.text}
              </div>
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', borderTop: '1px solid #ddd' }}>
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }}
            placeholder="e.g. Write a paragraph for the Admissions page about our open house..."
            rows={2}
            style={{ flex: 1, border: 'none', padding: 10, resize: 'none', fontFamily: 'inherit' }}
          />
          <button onClick={send} disabled={sending} style={{ padding: '0 20px' }}>{sending ? '…' : 'Send'}</button>
        </div>
      </div>
    </div>
  );
}
