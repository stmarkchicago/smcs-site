import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { Block, SectionBackground } from '../lib/blockTypes';
import { BLOCK_DEFINITIONS, SECTION_BACKGROUND_OPTIONS } from '../lib/blockTypes';
import { BLOCK_FORMS } from './blockForms';

interface Props {
  block: Block;
  index: number;
  total: number;
  isExpanded: boolean;
  onMove: (dir: -1 | 1) => void;
  onToggleVisible: () => void;
  onToggleExpand: () => void;
  onRemove: () => void;
  onConfigChange: (config: any) => void;
  onBackgroundChange: (background: SectionBackground) => void;
}

export default function SortableBlockItem({ block, index, total, isExpanded, onMove, onToggleVisible, onToggleExpand, onRemove, onConfigChange, onBackgroundChange }: Props) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: block.id });
  const Form = BLOCK_FORMS[block.type];

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : block.visible ? 1 : 0.5,
  };

  return (
    <div ref={setNodeRef} style={{ ...style, background: 'white', border: '1px solid #ddd' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: 10, borderBottom: isExpanded ? '1px solid #eee' : 'none', flexWrap: 'wrap' }}>
        <span {...attributes} {...listeners} title="Drag to reorder" style={{ cursor: 'grab', padding: '2px 6px', fontSize: 16, color: '#888', touchAction: 'none' }}>⠿</span>
        <button onClick={() => onMove(-1)} disabled={index === 0} title="Move up">↑</button>
        <button onClick={() => onMove(1)} disabled={index === total - 1} title="Move down">↓</button>
        <strong style={{ flex: 1 }}>{BLOCK_DEFINITIONS[block.type].label}</strong>
        <label style={{ fontSize: 13 }}>
          Background{' '}
          <select value={block.background ?? 'none'} onChange={(e) => onBackgroundChange(e.target.value as SectionBackground)}>
            {SECTION_BACKGROUND_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </label>
        <label style={{ fontSize: 13 }}>
          <input type="checkbox" checked={block.visible} onChange={onToggleVisible} /> Visible
        </label>
        <button onClick={onToggleExpand}>{isExpanded ? 'Collapse' : 'Edit'}</button>
        <button onClick={onRemove}>Remove</button>
      </div>
      {isExpanded && (
        <div style={{ padding: 14 }}>
          <Form config={block.config} onChange={onConfigChange} />
        </div>
      )}
    </div>
  );
}
