import type { BlockType } from '../lib/blockTypes';
import RichTextBlock from './RichTextBlock';
import GalleryBlock from './GalleryBlock';
import ContactCardBlock from './ContactCardBlock';
import ScheduleBlock from './ScheduleBlock';
import ExternalLinkBlock from './ExternalLinkBlock';
import MarkdownBlock from './MarkdownBlock';
import HtmlEmbedBlock from './HtmlEmbedBlock';

export const BLOCK_COMPONENTS: Record<BlockType, React.ComponentType<{ config: any }>> = {
  richText: RichTextBlock,
  gallery: GalleryBlock,
  contactCard: ContactCardBlock,
  schedule: ScheduleBlock,
  externalLink: ExternalLinkBlock,
  markdown: MarkdownBlock,
  htmlEmbed: HtmlEmbedBlock,
};
