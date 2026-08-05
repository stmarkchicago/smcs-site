import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import { TextStyle } from '@tiptap/extension-text-style';
import FontFamily from '@tiptap/extension-font-family';
import TextAlign from '@tiptap/extension-text-align';
import Link from '@tiptap/extension-link';
import Image from '@tiptap/extension-image';
import { useState } from 'react';
import { apiSend } from '../lib/api';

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
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      Link.configure({ openOnClick: false }),
      Image,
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

  return (
    <div style={{ border: '1px solid #ccc' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, padding: 6, borderBottom: '1px solid #ccc', background: '#fafafa' }}>
        <button type="button" style={btn(editor.isActive('bold'))} onClick={() => editor.chain().focus().toggleBold().run()}><strong>B</strong></button>
        <button type="button" style={btn(editor.isActive('italic'))} onClick={() => editor.chain().focus().toggleItalic().run()}><em>I</em></button>
        <button type="button" style={btn(editor.isActive('underline'))} onClick={() => editor.chain().focus().toggleUnderline().run()}><u>U</u></button>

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

        <button type="button" style={btn(editor.isActive({ textAlign: 'left' }))} onClick={() => editor.chain().focus().setTextAlign('left').run()}>⯇</button>
        <button type="button" style={btn(editor.isActive({ textAlign: 'center' }))} onClick={() => editor.chain().focus().setTextAlign('center').run()}>≡</button>
        <button type="button" style={btn(editor.isActive({ textAlign: 'right' }))} onClick={() => editor.chain().focus().setTextAlign('right').run()}>⯈</button>

        <button type="button" style={btn(editor.isActive('bulletList'))} onClick={() => editor.chain().focus().toggleBulletList().run()}>• List</button>
        <button type="button" style={btn(editor.isActive('orderedList'))} onClick={() => editor.chain().focus().toggleOrderedList().run()}>1. List</button>

        <button type="button" style={btn(editor.isActive('link'))} onClick={addLink}>🔗 Link</button>
        <button type="button" style={btn(false)} onClick={insertButton}>🔲 Button</button>

        <label style={{ ...btn(false), display: 'inline-block' }}>
          {uploading ? 'Uploading…' : '🖼 Image'}
          <input type="file" accept="image/*" style={{ display: 'none' }} disabled={uploading} onChange={(e) => { const f = e.target.files?.[0]; if (f) insertImage(f); }} />
        </label>

        <button type="button" style={btn(false)} onClick={() => editor.chain().focus().unsetAllMarks().clearNodes().run()}>Clear formatting</button>
      </div>
      <div style={{ padding: 10, minHeight: 160 }}>
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}
