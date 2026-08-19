import { useEditor, EditorContent, Extension, Mark } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import { TextStyle } from '@tiptap/extension-text-style';
import { Color } from '@tiptap/extension-color';
import FontFamily from '@tiptap/extension-font-family';
import TextAlign from '@tiptap/extension-text-align';
import Link from '@tiptap/extension-link';
import ImageExtension from '@tiptap/extension-image';
import { Table } from '@tiptap/extension-table';
import { TableRow } from '@tiptap/extension-table-row';
import { TableHeader } from '@tiptap/extension-table-header';
import { TableCell } from '@tiptap/extension-table-cell';
import { useState } from 'react';
import { apiSend } from '../lib/api';

// Not in Tiptap's free core packages — a simple toggleable mark that
// applies the CSS small-caps font variant to selected text.
const SmallCaps = Mark.create({
  name: 'smallCaps',
  parseHTML() {
    return [{ style: 'font-variant: small-caps' }];
  },
  renderHTML() {
    return ['span', { style: 'font-variant: small-caps' }, 0];
  },
  addCommands() {
    return {
      toggleSmallCaps:
        () =>
        ({ commands }: any) =>
          commands.toggleMark(this.name),
    } as any;
  },
});

// Tiptap's core packages don't ship a font-size mark, but extending
// TextStyle with one is the standard, documented way to add it.
const FontSize = TextStyle.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      fontSize: {
        default: null,
        parseHTML: (element: HTMLElement) => element.style.fontSize || null,
        renderHTML: (attributes: { fontSize?: string }) => {
          if (!attributes.fontSize) return {};
          return { style: `font-size: ${attributes.fontSize}` };
        },
      },
    };
  },
});

// Line height and indentation aren't in Tiptap's free core packages either —
// both follow the same documented pattern: a global attribute on paragraph/
// heading nodes, rendered as an inline style.
const LineHeight = Extension.create({
  name: 'lineHeight',
  addOptions() {
    return { types: ['heading', 'paragraph'] };
  },
  addGlobalAttributes() {
    return [
      {
        types: this.options.types,
        attributes: {
          lineHeight: {
            default: null,
            parseHTML: (element: HTMLElement) => element.style.lineHeight || null,
            renderHTML: (attributes: { lineHeight?: string }) => {
              if (!attributes.lineHeight) return {};
              return { style: `line-height: ${attributes.lineHeight}` };
            },
          },
        },
      },
    ];
  },
  addCommands() {
    return {
      setLineHeight:
        (lineHeight: string) =>
        ({ commands }: any) =>
          this.options.types.every((type: string) => commands.updateAttributes(type, { lineHeight })),
    } as any;
  },
});

const Indent = Extension.create({
  name: 'indent',
  addOptions() {
    return { types: ['heading', 'paragraph'], step: 2, max: 8 };
  },
  addGlobalAttributes() {
    return [
      {
        types: this.options.types,
        attributes: {
          indent: {
            default: 0,
            parseHTML: (element: HTMLElement) => Number(element.style.paddingLeft?.replace('em', '')) || 0,
            renderHTML: (attributes: { indent?: number }) => {
              if (!attributes.indent) return {};
              return { style: `padding-left: ${attributes.indent}em` };
            },
          },
        },
      },
    ];
  },
  addCommands() {
    return {
      indent:
        () =>
        ({ editor, commands }: any) => {
          const current = editor.getAttributes(this.options.types.find((t: string) => editor.isActive(t)) ?? 'paragraph').indent ?? 0;
          const next = Math.min(current + this.options.step, this.options.max);
          return this.options.types.every((type: string) => commands.updateAttributes(type, { indent: next }));
        },
      outdent:
        () =>
        ({ editor, commands }: any) => {
          const current = editor.getAttributes(this.options.types.find((t: string) => editor.isActive(t)) ?? 'paragraph').indent ?? 0;
          const next = Math.max(current - this.options.step, 0);
          return this.options.types.every((type: string) => commands.updateAttributes(type, { indent: next }));
        },
    } as any;
  },
});

// Adds "width" and "align" attributes so inserted/resized images keep
// their size and position. Alignment needs its own handling here because
// text-align doesn't affect a block-level image itself — centering an
// image requires setting its own display/margin, not the container's.
// Both attributes are combined into one inline style here (rather than
// each returning their own "style" key from addAttributes), since Tiptap
// merges attribute results by overwriting duplicate keys, not combining
// them — doing it that way would silently drop one of the two styles.
const Image = ImageExtension.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      width: {
        default: null,
        parseHTML: (element: HTMLElement) => element.style.width || element.getAttribute('width'),
        renderHTML: () => ({}),
      },
      align: {
        default: null,
        parseHTML: (element: HTMLElement) => element.getAttribute('data-align'),
        renderHTML: () => ({}),
      },
    };
  },
  renderHTML({ node, HTMLAttributes }) {
    const styleByAlign: Record<string, string> = {
      left: 'display: block; margin: 0 auto 0 0;',
      center: 'display: block; margin: 0 auto;',
      right: 'display: block; margin: 0 0 0 auto;',
    };
    const widthStyle = node.attrs.width ? `width: ${node.attrs.width};` : '';
    const alignStyle = node.attrs.align ? styleByAlign[node.attrs.align] : '';
    const style = [widthStyle, alignStyle].filter(Boolean).join(' ');
    return [
      'img',
      { ...HTMLAttributes, ...(style ? { style } : {}), ...(node.attrs.align ? { 'data-align': node.attrs.align } : {}) },
    ];
  },
});

const FONT_OPTIONS = [
  { label: 'Default', value: '' },
  { label: 'Cormorant Garamond', value: 'Cormorant Garamond' },
  { label: 'EB Garamond', value: 'EB Garamond' },
  { label: 'Source Sans 3', value: 'Source Sans 3' },
  { label: 'Georgia', value: 'Georgia' },
  { label: 'Arial', value: 'Arial' },
];

const SIZE_OPTIONS = [
  { label: 'Default', value: '' },
  { label: 'Small', value: '14px' },
  { label: 'Normal', value: '18px' },
  { label: 'Large', value: '22px' },
  { label: 'X-Large', value: '28px' },
];

const LINE_HEIGHT_OPTIONS = [
  { label: 'Default', value: '' },
  { label: 'Single', value: '1.2' },
  { label: '1.5×', value: '1.5' },
  { label: 'Double', value: '2' },
];

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve((reader.result as string).split(',')[1]);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

interface Props {
  value: string;
  onChange: (html: string) => void;
}

export default function RichTextEditor({ value, onChange }: Props) {
  const [uploading, setUploading] = useState(false);

  const editor = useEditor({
    extensions: [
      StarterKit,
      Underline,
      FontSize,
      FontFamily,
      Color,
      SmallCaps,
      LineHeight,
      Indent,
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      Link.configure({ openOnClick: false }),
      Image,
      Table.configure({ resizable: true }),
      TableRow,
      TableHeader,
      TableCell,
    ],
    content: value,
    onUpdate: ({ editor }) => onChange(editor.getHTML()),
  });

  if (!editor) return null;

  async function insertImage(file: File) {
    setUploading(true);
    try {
      const dataBase64 = await fileToBase64(file);
      const res = await apiSend<{ url: string }>('/upload', 'POST', { filename: file.name, contentType: file.type, dataBase64 });
      editor!.chain().focus().setImage({ src: res.url }).run();
    } catch {
      alert('Image upload failed. Try a smaller image.');
    } finally {
      setUploading(false);
    }
  }

  function resizeImage() {
    if (!editor!.isActive('image')) {
      alert('Click an image first to select it, then click Resize Image.');
      return;
    }
    const width = window.prompt('Image width (e.g. 300px, 50%, or leave blank for full width):', '');
    editor!.chain().focus().updateAttributes('image', { width: width || null }).run();
  }

  function setAlign(align: 'left' | 'center' | 'right') {
    if (editor!.isActive('image')) {
      editor!.chain().focus().updateAttributes('image', { align }).run();
    } else {
      editor!.chain().focus().setTextAlign(align).run();
    }
  }

  function addLink() {
    const url = window.prompt('Link URL:', 'https://');
    if (url) editor!.chain().focus().setLink({ href: url }).run();
  }

  function insertButton() {
    const { state } = editor!;
    const { from, to, empty } = state.selection;
    const selectedText = empty ? '' : state.doc.textBetween(from, to, ' ');
    const label = window.prompt('Button text:', selectedText || 'Learn More');
    if (!label) return;
    const url = window.prompt('Button link URL:', 'https://');
    if (!url) return;
    editor!.chain().focus().insertContentAt({ from, to: empty ? from : to }, `<a href="${url}" class="cta-label cta-apply">${label}</a>`).run();
  }

  const btn = (active: boolean): React.CSSProperties => ({
    border: '1px solid #ccc',
    background: active ? '#333' : 'white',
    color: active ? 'white' : '#333',
    padding: '4px 8px',
    fontSize: 13,
    cursor: 'pointer',
  });

  const inTable = editor.isActive('table');

  return (
    <div style={{ border: '1px solid #ccc' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, padding: 6, borderBottom: '1px solid #ccc', background: '#fafafa' }}>
        <button type="button" style={btn(editor.isActive('bold'))} onClick={() => editor.chain().focus().toggleBold().run()}><strong>B</strong></button>
        <button type="button" style={btn(editor.isActive('italic'))} onClick={() => editor.chain().focus().toggleItalic().run()}><em>I</em></button>
        <button type="button" style={btn(editor.isActive('underline'))} onClick={() => editor.chain().focus().toggleUnderline().run()}><u>U</u></button>
        <button type="button" style={btn((editor.isActive('smallCaps' as any)))} onClick={() => (editor.chain().focus() as any).toggleSmallCaps().run()} title="Small caps">Aa</button>
        <button type="button" style={btn(editor.isActive('blockquote'))} onClick={() => editor.chain().focus().toggleBlockquote().run()} title="Quote">" Quote</button>

        <label title="Text color" style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 13 }}>
          Color
          <input
            type="color"
            onChange={(e) => editor.chain().focus().setColor(e.target.value).run()}
            style={{ width: 28, height: 24, padding: 0, border: '1px solid #ccc' }}
          />
          <button type="button" style={{ ...btn(false), padding: '2px 6px' }} onClick={() => editor.chain().focus().unsetColor().run()}>✕</button>
        </label>

        <select
          value=""
          onChange={(e) => { if (e.target.value === 'p') editor.chain().focus().setParagraph().run(); else editor.chain().focus().toggleHeading({ level: Number(e.target.value) as 2 | 3 }).run(); }}
          style={{ fontSize: 13 }}
        >
          <option value="" disabled>Heading</option>
          <option value="p">Normal text</option>
          <option value="2">Heading 2</option>
          <option value="3">Heading 3</option>
        </select>

        <select onChange={(e) => { if (e.target.value) editor.chain().focus().setFontFamily(e.target.value).run(); else editor.chain().focus().unsetFontFamily().run(); }} style={{ fontSize: 13 }} defaultValue="">
          {FONT_OPTIONS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
        </select>

        <select onChange={(e) => { if (e.target.value) editor.chain().focus().setMark('textStyle', { fontSize: e.target.value }).run(); else editor.chain().focus().setMark('textStyle', { fontSize: null }).run(); }} style={{ fontSize: 13 }} defaultValue="">
          {SIZE_OPTIONS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>

        <select onChange={(e) => (editor.chain().focus() as any).setLineHeight(e.target.value).run()} style={{ fontSize: 13 }} defaultValue="" title="Line spacing">
          {LINE_HEIGHT_OPTIONS.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
        </select>

        <button type="button" style={btn(editor.isActive('image') ? editor.getAttributes('image').align === 'left' : editor.isActive({ textAlign: 'left' }))} onClick={() => setAlign('left')}>⯇</button>
        <button type="button" style={btn(editor.isActive('image') ? editor.getAttributes('image').align === 'center' : editor.isActive({ textAlign: 'center' }))} onClick={() => setAlign('center')}>≡</button>
        <button type="button" style={btn(editor.isActive('image') ? editor.getAttributes('image').align === 'right' : editor.isActive({ textAlign: 'right' }))} onClick={() => setAlign('right')}>⯈</button>

        <button type="button" style={btn(false)} onClick={() => (editor.chain().focus() as any).outdent().run()} title="Decrease indent">⇤ Indent</button>
        <button type="button" style={btn(false)} onClick={() => (editor.chain().focus() as any).indent().run()} title="Increase indent">⇥ Indent</button>

        <button type="button" style={btn(editor.isActive('bulletList'))} onClick={() => editor.chain().focus().toggleBulletList().run()}>• List</button>
        <button type="button" style={btn(editor.isActive('orderedList'))} onClick={() => editor.chain().focus().toggleOrderedList().run()}>1. List</button>

        <button type="button" style={btn(editor.isActive('link'))} onClick={addLink}>🔗 Link</button>
        <button type="button" style={btn(false)} onClick={insertButton}>🔲 Button</button>

        <label style={{ ...btn(false), display: 'inline-block' }}>
          {uploading ? 'Uploading…' : '🖼 Image'}
          <input type="file" accept="image/*" style={{ display: 'none' }} disabled={uploading} onChange={(e) => { const f = e.target.files?.[0]; if (f) insertImage(f); }} />
        </label>
        <button type="button" style={btn(false)} onClick={resizeImage} title="Click an image first, then use this to set its size">↔ Resize Image</button>

        <button
          type="button"
          style={btn(inTable)}
          onClick={() => (inTable ? editor.chain().focus().deleteTable().run() : editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run())}
        >
          {inTable ? '⊟ Delete Table' : '⊞ Table'}
        </button>
        {inTable && (
          <>
            <button type="button" style={btn(false)} onClick={() => editor.chain().focus().addRowAfter().run()}>+Row</button>
            <button type="button" style={btn(false)} onClick={() => editor.chain().focus().addColumnAfter().run()}>+Col</button>
            <button type="button" style={btn(false)} onClick={() => editor.chain().focus().deleteRow().run()}>−Row</button>
            <button type="button" style={btn(false)} onClick={() => editor.chain().focus().deleteColumn().run()}>−Col</button>
          </>
        )}

        <button type="button" style={btn(false)} onClick={() => editor.chain().focus().unsetAllMarks().clearNodes().run()}>Clear formatting</button>
      </div>
      <div style={{ padding: 10, minHeight: 160 }}>
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}
