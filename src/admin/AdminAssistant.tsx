import { useState } from 'react';
import { apiGet, apiSend } from '../lib/api';
import { BLOCK_DEFINITIONS } from '../lib/blockTypes';
import type { BlockType } from '../lib/blockTypes';

interface Msg { role: 'user' | 'assistant'; text: string; proposal?: Proposal; applied?: boolean; }

interface Proposal {
  type: 'propose_edit_page' | 'propose_add_section' | 'propose_new_page';
  slug: string;
  title?: string;
  body?: string;
  imageUrl?: string;
  section?: string;
  watermark?: boolean;
  blockType?: BlockType;
  config?: any;
  blocks?: { blockType: BlockType; config: any }[];
  reason: string;
}

function randomId(): string {
  return Math.random().toString(36).slice(2, 10);
}

function ProposalCard({ proposal, onApprove, onReject, applying }: { proposal: Proposal; onApprove: () => void; onReject: () => void; applying: boolean }) {
  return (
    <div style={{ border: '2px solid #B08D3E', borderRadius: 6, padding: 12, background: '#FFFBF2', maxWidth: '90%' }}>
      <p style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em', color: '#8A6B2A', margin: '0 0 6px' }}>
        Proposed change — not yet saved
      </p>
      <p style={{ margin: '0 0 8px' }}>{proposal.reason}</p>

      {proposal.type === 'propose_edit_page' && (
        <div style={{ fontSize: 13, background: 'white', border: '1px solid #eee', padding: 8, marginBottom: 8 }}>
          <strong>Page:</strong> {proposal.slug}<br />
          {proposal.title !== undefined && <><strong>New title:</strong> {proposal.title}<br /></>}
          {proposal.body !== undefined && <><strong>New body:</strong> {proposal.body}<br /></>}
          {proposal.imageUrl !== undefined && <><strong>New image:</strong> {proposal.imageUrl}<br /></>}
          {proposal.section !== undefined && <><strong>New section label:</strong> {proposal.section}<br /></>}
          {proposal.watermark !== undefined && <><strong>Watermark:</strong> {String(proposal.watermark)}<br /></>}
        </div>
      )}

      {proposal.type === 'propose_add_section' && (
        <div style={{ fontSize: 13, background: 'white', border: '1px solid #eee', padding: 8, marginBottom: 8 }}>
          <strong>Page:</strong> {proposal.slug}<br />
          <strong>New section type:</strong> {proposal.blockType && BLOCK_DEFINITIONS[proposal.blockType]?.label}<br />
          <pre style={{ whiteSpace: 'pre-wrap', fontSize: 12, margin: '6px 0 0' }}>{JSON.stringify(proposal.config, null, 2)}</pre>
        </div>
      )}

      {proposal.type === 'propose_new_page' && (
        <div style={{ fontSize: 13, background: 'white', border: '1px solid #eee', padding: 8, marginBottom: 8 }}>
          <strong>New page:</strong> {proposal.title} (/{proposal.slug})<br />
          {proposal.section && <><strong>Section:</strong> {proposal.section}<br /></>}
          {proposal.blocks && proposal.blocks.length > 0 && (
            <><strong>Sections:</strong> {proposal.blocks.map((b) => BLOCK_DEFINITIONS[b.blockType]?.label).join(', ')}</>
          )}
        </div>
      )}

      <div style={{ display: 'flex', gap: 8 }}>
        <button onClick={onApprove} disabled={applying} style={{ background: '#2e7d32', color: 'white', border: 'none', padding: '6px 14px', borderRadius: 4 }}>
          {applying ? 'Applying…' : 'Approve & Apply'}
        </button>
        <button onClick={onReject} disabled={applying} style={{ background: 'none', border: '1px solid #999', padding: '6px 14px', borderRadius: 4 }}>
          Reject
        </button>
      </div>
    </div>
  );
}

export default function AdminAssistant() {
  const [messages, setMessages] = useState<Msg[]>([
    { role: 'assistant', text: "Hi! I can look up real page content and propose changes — editing a page, adding a section, or creating a new page. Every proposal shows you exactly what will change before anything is saved. What would you like to do?" },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [applyingIndex, setApplyingIndex] = useState<number | null>(null);

  async function send() {
    if (!input.trim()) return;
    const next = [...messages, { role: 'user', text: input } as Msg];
    setMessages(next);
    setInput('');
    setSending(true);
    try {
      const res = await apiSend<{ reply: string; proposal?: Proposal }>('/assistant-admin', 'POST', {
        messages: next.map((m) => ({ role: m.role, text: m.text })),
      });
      setMessages([...next, { role: 'assistant', text: res.reply, proposal: res.proposal }]);
    } catch {
      setMessages([...next, { role: 'assistant', text: 'Something went wrong reaching the assistant. Try again.' }]);
    } finally {
      setSending(false);
    }
  }

  async function approve(index: number) {
    const proposal = messages[index].proposal;
    if (!proposal) return;
    setApplyingIndex(index);
    try {
      if (proposal.type === 'propose_edit_page') {
        const page = await apiGet<any>(`/pages/${proposal.slug}`);
        const updated = {
          ...page,
          ...(proposal.title !== undefined ? { title: proposal.title } : {}),
          ...(proposal.body !== undefined ? { body: proposal.body } : {}),
          ...(proposal.imageUrl !== undefined ? { imageUrl: proposal.imageUrl } : {}),
          ...(proposal.section !== undefined ? { section: proposal.section } : {}),
          ...(proposal.watermark !== undefined ? { watermark: proposal.watermark } : {}),
        };
        await apiSend(`/pages/${proposal.slug}`, 'PUT', updated);
      } else if (proposal.type === 'propose_add_section') {
        const page = await apiGet<any>(`/pages/${proposal.slug}`);
        const newBlock = { id: randomId(), type: proposal.blockType, visible: true, config: proposal.config };
        const updated = { ...page, blocks: [...(page.blocks ?? []), newBlock] };
        await apiSend(`/pages/${proposal.slug}`, 'PUT', updated);
      } else if (proposal.type === 'propose_new_page') {
        const blocks = (proposal.blocks ?? []).map((b) => ({ id: randomId(), type: b.blockType, visible: true, config: b.config }));
        await apiSend('/pages', 'POST', {
          slug: proposal.slug,
          title: proposal.title,
          body: '',
          section: proposal.section ?? '',
          blocks,
        });
      }
      setMessages((prev) => prev.map((m, i) => (i === index ? { ...m, applied: true } : m)));
    } catch {
      setMessages((prev) => [...prev, { role: 'assistant', text: 'Applying that change failed — please try again or make the edit manually in Pages.' }]);
    } finally {
      setApplyingIndex(null);
    }
  }

  function reject(index: number) {
    setMessages((prev) => prev.map((m, i) => (i === index ? { ...m, proposal: undefined, text: m.text + '\n\n(Rejected — no changes made.)' } : m)));
  }

  return (
    <div>
      <h1>AI Assistant</h1>
      <p style={{ color: '#666', fontSize: '0.9rem' }}>
        Ask it to look something up, draft copy, or make a change. Any change is shown as a proposal
        you must explicitly approve — nothing saves automatically.
      </p>
      <div style={{ background: 'white', border: '1px solid #ddd', height: 520, display: 'flex', flexDirection: 'column', maxWidth: 680 }}>
        <div style={{ flex: 1, overflowY: 'auto', padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
          {messages.map((m, i) => (
            <div key={i} style={{ alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start', maxWidth: '85%', display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ background: m.role === 'user' ? '#B08D3E22' : '#f2f2f2', padding: '8px 12px', borderRadius: 6, whiteSpace: 'pre-wrap' }}>
                {m.text}
              </div>
              {m.proposal && !m.applied && (
                <ProposalCard
                  proposal={m.proposal}
                  applying={applyingIndex === i}
                  onApprove={() => approve(i)}
                  onReject={() => reject(i)}
                />
              )}
              {m.applied && (
                <div style={{ fontSize: 13, color: '#2e7d32', fontWeight: 700 }}>✓ Applied — visible on the site now.</div>
              )}
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', borderTop: '1px solid #ddd' }}>
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }}
            placeholder="e.g. Add a contact card to the Admissions page..."
            rows={2}
            style={{ flex: 1, border: 'none', padding: 10, resize: 'none', fontFamily: 'inherit' }}
          />
          <button onClick={send} disabled={sending} style={{ padding: '0 20px' }}>{sending ? '…' : 'Send'}</button>
        </div>
      </div>
    </div>
  );
}
