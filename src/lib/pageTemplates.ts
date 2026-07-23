import type { Block, BlockType } from './blockTypes';

function id(): string {
  return Math.random().toString(36).slice(2, 10);
}

export interface PageTemplate {
  label: string;
  description: string;
  build: () => Block[];
}

function block(type: BlockType, config: any): Block {
  return { id: id(), type, visible: true, config };
}

export const PAGE_TEMPLATES: Record<string, PageTemplate> = {
  blank: {
    label: 'Blank Page',
    description: 'No additional sections — use the regular Title/Body fields only.',
    build: () => [],
  },
  programPage: {
    label: 'Program / Info Page',
    description: 'A text section plus a contact card. Good for a new program or general info page.',
    build: () => [
      block('richText', { heading: 'Overview', body: 'Add your content here.' }),
      block('contactCard', { heading: 'Questions?' }),
    ],
  },
  galleryPage: {
    label: 'Photo Gallery Page',
    description: 'An intro text section plus a photo gallery.',
    build: () => [
      block('richText', { body: 'Add an introduction here.' }),
      block('gallery', { images: [] }),
    ],
  },
  faqPage: {
    label: 'FAQ Page',
    description: 'A free-form Markdown section pre-formatted for questions and answers.',
    build: () => [
      block('markdown', { markdown: '## Question one?\n\nAnswer goes here.\n\n## Question two?\n\nAnswer goes here.' }),
    ],
  },
  eventSchedulePage: {
    label: 'Event / Schedule Page',
    description: 'A text section plus a schedule and contact card. Good for a specific event.',
    build: () => [
      block('richText', { heading: 'Details', body: 'Describe the event here.' }),
      block('schedule', { heading: 'Schedule', days: [] }),
      block('contactCard', { heading: 'Questions?' }),
    ],
  },
  contactPage: {
    label: 'Contact Page',
    description: 'A simple contact card by itself.',
    build: () => [
      block('contactCard', { heading: 'Contact Us' }),
    ],
  },
  externalLinkPage: {
    label: 'External Link / Registration Page',
    description: 'A text section plus a button linking out to a form or another site.',
    build: () => [
      block('richText', { body: 'Add details here.' }),
      block('externalLink', { buttonLabel: 'Learn More', url: '' }),
    ],
  },
};
