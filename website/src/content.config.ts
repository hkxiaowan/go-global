import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { glob } from 'astro/loaders';
import { previewablePage, isPublic, isRepositoryFile, patterns } from './lib/publishing.mjs';

const loader = glob({
  base: '..',
  pattern: patterns,
  generateId: ({ entry }) => entry,
});

export const collections = {
  articles: defineCollection({
    schema: ({ image }) => z.object({
      column: z.object({
        topic: z.enum(['banking', 'brokers', 'transfers', 'compliance', 'tools']),
        published: z.string(), featured: z.boolean(), takeaway: z.string(),
        tags: z.array(z.string()), guides: z.array(z.string()),
      }).optional(),
      columnCover: image().optional(),
      summary: z.string().optional(),
      template: z.string().optional(),
      seoTitle: z.string().optional(),
      title: z.string().optional(),
      slug: z.string().optional(),
      description: z.string().optional(),
      ogImage: z.string().optional(),
      verifiedMethod: z.string().optional(),
      officialUrl: z.string().optional(),
      officialName: z.string().optional(),
      updatedAt: z.union([z.string(), z.date()]).optional(),
      order: z.number().optional(),
      draft: z.boolean().optional(),
      aliases: z.array(z.string().min(1)).optional(),
      accountOpening: z.object({
        highlights: z.array(z.string().min(1)).min(1).optional(),
        requirements: z.array(z.string().min(1)).min(1).optional(),
        entity: z.string().optional(),
        region: z.string().optional(),
        audience: z.string().optional(),
        method: z.string().optional(),
        minDeposit: z.string().optional(),
        fee: z.string().optional(),
        status: z.string().optional(),
      }).optional(),
    }).passthrough(),
    loader: {
      ...loader,
      async load(context) {
        await loader.load({
          ...context,
          store: {
            ...context.store,
            set(entry) {
              if ((isPublic(entry.id, entry.data) || (import.meta.env.DEV && previewablePage(entry.id, entry.data))) && isRepositoryFile(entry.id)) context.store.set(entry);
              else context.store.delete(entry.id);
            },
          },
        });
      },
    },
  }),
};
