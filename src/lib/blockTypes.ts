// Additive block system for St. Mark Christian School's site. This is
// deliberately separate from the existing {title, body, imageUrl, section,
// watermark} page fields — existing pages and their content are never
// touched by this. A page's optional `blocks` array (if present) renders
// AFTER the existing body content, letting staff add extra sections
// (photo galleries, schedules, contact cards, etc.) without altering the
// original locked page content.

export type BlockType =
  | 'richText'
  | 'gallery'
  | 'contactCard'
  | 'schedule'
  | 'externalLink'
  | 'markdown'
  | 'htmlEmbed'
  | 'pdf';

export type SectionBackground = 'none' | 'ivory' | 'navy' | 'gold';

export const SECTION_BACKGROUND_OPTIONS: { label: string; value: SectionBackground }[] = [
  { label: 'None (page background)', value: 'none' },
  { label: 'Ivory', value: 'ivory' },
  { label: 'Navy', value: 'navy' },
  { label: 'Gold Tint', value: 'gold' },
];

export function sectionBackgroundStyle(bg?: SectionBackground): { background: string; className?: string } {
  switch (bg) {
    case 'ivory':
      return { background: 'var(--color-warm-ivory)' };
    case 'navy':
      return { background: 'var(--color-heritage-blue)', className: 'section-on-dark' };
    case 'gold':
      return { background: 'rgba(200, 166, 78, 0.14)' };
    default:
      return { background: 'transparent' };
  }
}

export interface Block<C = any> {
  id: string;
  type: BlockType;
  visible: boolean;
  config: C;
  background?: SectionBackground;
}

export interface RichTextConfig {
  heading?: string;
  body: string;
  imageUrl?: string;
  imagePosition?: 'left' | 'right' | 'none';
}

export interface GalleryConfig {
  heading?: string;
  images: { url: string; caption?: string }[];
}

export interface ContactCardConfig {
  heading?: string;
  note?: string;
  address?: string;
  phone?: string;
  mapLink?: string;
}

export interface ScheduleConfig {
  heading?: string;
  days: { dayLabel: string; entries: { time: string; description: string }[] }[];
}

export interface ExternalLinkConfig {
  heading?: string;
  description?: string;
  buttonLabel: string; // kept for backward compatibility with sections created before multi-button support
  url: string;         // kept for backward compatibility with sections created before multi-button support
  buttons?: { label: string; url: string }[]; // new: any number of buttons in a row
}

export interface MarkdownConfig {
  heading?: string;
  markdown: string;
}

export interface HtmlEmbedConfig {
  heading?: string;
  html: string;
  height?: number;
}

export interface PdfConfig {
  heading?: string;
  url: string;              // uploaded PDF (or any PDF address)
  title?: string;           // friendly name, used for the downloaded file
  showDownload?: boolean;   // defaults to true
  showOpen?: boolean;       // defaults to true
}

export const BLOCK_DEFINITIONS: Record<BlockType, { label: string; defaultConfig: any }> = {
  richText: { label: 'Text Section', defaultConfig: { body: '' } as RichTextConfig },
  gallery: { label: 'Photo Gallery', defaultConfig: { images: [] } as GalleryConfig },
  contactCard: { label: 'Contact Card', defaultConfig: {} as ContactCardConfig },
  schedule: { label: 'Schedule / Lineup', defaultConfig: { days: [] } as ScheduleConfig },
  externalLink: { label: 'External Link Button', defaultConfig: { buttonLabel: 'Learn More', url: '' } as ExternalLinkConfig },
  markdown: { label: 'Markdown / Free-form Content', defaultConfig: { markdown: '' } as MarkdownConfig },
  htmlEmbed: { label: 'Embedded Form / Widget (e.g. EasyTithe)', defaultConfig: { html: '', height: 700 } as HtmlEmbedConfig },
  pdf: { label: 'PDF Document (shown on the page)', defaultConfig: { url: '' } as PdfConfig },
};
