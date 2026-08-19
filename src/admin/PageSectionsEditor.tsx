import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { DndContext, closestCenter, PointerSensor, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy, arrayMove } from '@dnd-kit/sortable';
import { apiGet, apiSend } from '../lib/api';
import type { Block, BlockType } from '../lib/blockTypes';
import { BLOCK_DEFINITIONS } from '../lib/blockTypes';
import SortableBlockItem from './SortableBlockItem';

interface PageContent {
  slug: string;
  title: string;
  body: string;
  imageUrl?: string;
  section?: string;
  watermark?: boolean;
  blocks?: Block[];
  [key: string]: any;
}

function randomId(): string {
  return Math.random().toString(36).slice(2, 10);
}

export default function PageSectionsEditor() {
  const { slug } = useParams();
  const [page, setPage] = useState<PageContent | null>(null);
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [saving, setSaving] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [addingType, setAddingType] = useState<BlockType>('richText');

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  useEffect(() => {
    if (slug) {
      apiGet<PageContent>(`/pages/${slug}`).then((p) => {
        setPage(p);
        setBlocks(p.blocks ?? []);
      });
    }
  }, [slug]);

  function move(index: number, dir: -1 | 1) {
    const next = [...blocks];
    const target = index + dir;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    setBlocks(next);
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = blocks.findIndex((b) => b.id === active.id);
    const newIndex = blocks.findIndex((b) => b.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;
    setBlocks(arrayMove(blocks, oldIndex, newIndex));
  }

  function toggleVisible(id: string) {
    setBlocks(blocks.map((b) => (b.id === id ? { ...b, visible: !b.visible } : b)));
  }

  function removeBlock(id: string) {
    if (!confirm('Remove this section?')) return;
    setBlocks(blocks.filter((b) => b.id !== id));
    if (expandedId === id) setExpandedId(null);
  }

  function updateBlockConfig(id: string, config: any) {
    setBlocks(blocks.map((b) => (b.id === id ? { ...b, config } : b)));
  }

  function updateBlockBackground(id: string, background: any) {
    setBlocks(blocks.map((b) => (b.id === id ? { ...b, background } : b)));
  }

  function addBlock() {
    const def = BLOCK_DEFINITIONS[addingType];
    const newBlock: Block = { id: randomId(), type: addingType, visible: true, config: { ...def.defaultConfig } };
    setBlocks([...blocks, newBlock]);
    setExpandedId(newBlock.id);
  }

  async function save() {
    if (!page) return;
    setSaving(true);
    try {
      // Only ever sends back the existing page's fields plus the updated
      // blocks array — title/body/imageUrl/section/watermark are carried
      // through completely untouched, exactly as loaded.
      await apiSend(`/pages/${page.slug}`, 'PUT', { ...page, blocks });
    } finally {
      setSaving(false);
    }
  }

  if (!page) return <p>Loading…</p>;

  return (
    <div>
      <Link to="/admin/pages">← Back to Pages</Link>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 }}>
        <h1>Additional Sections: {page.title}</h1>
        <button onClick={save} disabled={saving} style={{ fontWeight: 700 }}>{saving ? 'Saving…' : 'Save Sections'}</button>
      </div>
      <p style={{ fontSize: 13, color: '#666', marginTop: -8 }}>
        This only affects extra sections added below — the page's existing title, body text,
        and image are never changed here. Drag the ⠿ handle to reorder, or use ↑ / ↓.
      </p>

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={blocks.map((b) => b.id)} strategy={verticalListSortingStrategy}>
          <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
            {blocks.map((block, i) => (
              <SortableBlockItem
                key={block.id}
                block={block}
                index={i}
                total={blocks.length}
                isExpanded={expandedId === block.id}
                onMove={(dir) => move(i, dir)}
                onToggleVisible={() => toggleVisible(block.id)}
                onToggleExpand={() => setExpandedId(expandedId === block.id ? null : block.id)}
                onRemove={() => removeBlock(block.id)}
                onConfigChange={(c) => updateBlockConfig(block.id, c)}
                onBackgroundChange={(bg) => updateBlockBackground(block.id, bg)}
              />
            ))}
          </div>
        </SortableContext>
      </DndContext>

      {blocks.length === 0 && <p style={{ color: '#666', fontStyle: 'italic' }}>No additional sections yet — add one below.</p>}

      <div style={{ marginTop: 20, padding: 14, background: 'white', border: '1px solid #ddd', maxWidth: 420 }}>
        <h3>Add a section</h3>
        <select value={addingType} onChange={(e) => setAddingType(e.target.value as BlockType)} style={{ width: '100%', marginBottom: 8 }}>
          {(Object.keys(BLOCK_DEFINITIONS) as BlockType[]).map((t) => (
            <option key={t} value={t}>{BLOCK_DEFINITIONS[t].label}</option>
          ))}
        </select>
        <button onClick={addBlock}>+ Add section</button>
      </div>

      <div style={{ marginTop: 20 }}>
        <button onClick={save} disabled={saving} style={{ fontWeight: 700 }}>{saving ? 'Saving…' : 'Save Sections'}</button>
      </div>
    </div>
  );
}
