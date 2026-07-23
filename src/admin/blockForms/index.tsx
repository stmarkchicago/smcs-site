import type { BlockType } from '../../lib/blockTypes';
import RichTextForm from './RichTextForm';
import GalleryForm from './GalleryForm';
import ContactCardForm from './ContactCardForm';
import ScheduleForm from './ScheduleForm';
import ExternalLinkForm from './ExternalLinkForm';
import MarkdownForm from './MarkdownForm';

export const BLOCK_FORMS: Record<BlockType, React.ComponentType<{ config: any; onChange: (c: any) => void }>> = {
  richText: RichTextForm,
  gallery: GalleryForm,
  contactCard: ContactCardForm,
  schedule: ScheduleForm,
  externalLink: ExternalLinkForm,
  markdown: MarkdownForm,
};
