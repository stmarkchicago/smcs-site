import { useState } from 'react';
import { apiSend } from '../lib/api';

interface Msg { role: 'user' | 'assistant'; text: string; }

export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([
    { role: 'assistant', text: 'Hi! Ask me anything about admissions, programs, or events at St. Mark Christian School.' },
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
      const res = await apiSend<{ reply: string }>('/chat', 'POST', { messages: next });
      setMessages([...next, { role: 'assistant', text: res.reply }]);
    } catch {
      setMessages([...next, { role: 'assistant', text: "Sorry, I couldn't reach the school office bot just now. Please try again." }]);
    } finally {
      setSending(false);
    }
  }

  return (
    <div style={{ position: 'fixed', bottom: 20, right: 20, zIndex: 50 }}>
      {open && (
        <div style={{ width: 320, height: 420, background: 'var(--color-parchment-white)', border: '1px solid var(--color-stone-border)', display: 'flex', flexDirection: 'column', marginBottom: 8, boxShadow: '0 8px 24px rgba(0,0,0,0.15)' }}>
          <div style={{ padding: 12, borderBottom: '1px solid var(--color-stone-border)', fontFamily: 'var(--font-display)' }}>
            School Office Assistant
          </div>
          <div style={{ flex: 1, overflowY: 'auto', padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
            {messages.map((m, i) => (
              <div key={i} style={{ alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start', maxWidth: '85%', fontSize: '0.85rem' }}>
<div style={{ background: m.role === 'user' ? 'var(--color-heritage-blue)' : 'var(--color-warm-ivory)', color: m.role === 'user' ? 'var(--color-parchment-white)' : 'var(--color-ink-slate)', padding: '6px 10px', borderRadius: 8 }}>                  {m.text}
                </div>
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', borderTop: '1px solid var(--color-stone-border)' }}>
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && send()}
              placeholder="Type a question…"
              style={{ flex: 1, border: 'none', padding: 10 }}
            />
            <button onClick={send} disabled={sending} style={{ border: 'none', background: 'var(--color-heritage-blue)', color: 'var(--color-parchment-white)', fontWeight: 600, padding: '0 14px' }}>Send</button>
          </div>
        </div>
      )}
      <button
        onClick={() => setOpen(!open)}
        style={{ borderRadius: '50%', width: 56, height: 56, background: 'var(--color-coptic-crimson)', color: 'white', border: 'none', fontSize: '1.2rem' }}
        aria-label="Open chat"
      >
        💬
      </button>
    </div>
  );
}
