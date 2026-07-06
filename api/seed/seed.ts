// One-time seed script. Run after your first deploy (once COSMOS_CONNECTION_STRING
// is set) to populate the CMS with starter content instead of launching empty.
//
// Usage:
//   cd api
//   npm install
//   COSMOS_CONNECTION_STRING="<your connection string>" npx ts-node seed/seed.ts
//
// Safe to re-run — it upserts, so editing content.json and re-running updates
// existing entries rather than duplicating them.

import { CosmosClient } from '@azure/cosmos';
import { randomUUID } from 'crypto';
import content from './content.json';

async function main() {
  const connectionString = process.env.COSMOS_CONNECTION_STRING;
  if (!connectionString) {
    console.error('Set COSMOS_CONNECTION_STRING before running the seed script.');
    process.exit(1);
  }

  const client = new CosmosClient(connectionString);
  await client.databases.createIfNotExists({ id: 'smcs' });
  const database = client.database('smcs');

  async function seedContainer(name: string, items: Record<string, unknown>[], idField?: string) {
    const { container } = await database.containers.createIfNotExists({
      id: name,
      partitionKey: { paths: ['/id'] },
    });
    for (const item of items) {
      const id = idField ? (item[idField] as string) : randomUUID();
      await container.items.upsert({ id, ...item });
      console.log(`  seeded ${name}/${id}`);
    }
  }

  console.log('Seeding pages...');
  await seedContainer('pages', content.pages, 'slug');

  console.log('Seeding blog posts...');
  await seedContainer(
    'blogPosts',
    content.blogPosts.map((p) => ({ ...p, publishedAt: new Date().toISOString() })),
  );

  console.log('Seeding events...');
  await seedContainer('events', content.events);

  console.log('Seeding staff...');
  await seedContainer('staff', content.staff);

  console.log('Seeding Voices of St. Mark\'s...');
  await seedContainer(
    'voices',
    content.voices.map((v) => ({ ...v, publishedAt: new Date().toISOString() })),
  );

  console.log('Seeding homepage testimonials...');
  await seedContainer('testimonials', content.testimonials);

  console.log('Seeding hero slideshow...');
  await seedContainer('heroSlides', content.heroSlides);

  console.log('Seeding default site settings...');
  const { container: settingsContainer } = await database.containers.createIfNotExists({
    id: 'settings',
    partitionKey: { paths: ['/id'] },
  });
  await settingsContainer.items.upsert({
    id: 'site',
    phone: '(630) 986-1100',
    email: 'admissions@stmarkchristian.school',
    address: '15W455 79th St., Burr Ridge, IL 60527',
    social: {
      instagram: 'https://www.instagram.com/stmarkchristianschool/',
      facebook: 'https://www.facebook.com/StMarkChristianSchool',
      youtube: 'https://www.youtube.com/channel/UCTynSu0Omz-BRiJSPR4l95Q',
      linkedin: 'https://www.linkedin.com/company/st-mark-christian-montessori',
    },
    calendlyUrl: 'https://calendly.com/REPLACE_ME/tour',
    ctaDestinations: {
      inquire: '/admissions/inquire',
      visit: '/admissions/visit',
      apply: '/admissions/apply',
      tuition: '/admissions/tuition-scholarships',
    },
  });
  console.log('  seeded settings/site (update calendlyUrl via /admin/settings before launch!)');

  console.log('Done. Your CMS now has starter content to edit from Admin.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
