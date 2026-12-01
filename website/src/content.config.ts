import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { glob } from 'astro/loaders';
import { isPublic, isRepositoryFile, patterns } from './lib/publishing.mjs';

const loader = glob({
  base: '..',
  pattern: patterns,
  generateId: ({ entry }) => entry,
});

export const collections = {
  articles: defineCollection({
    schema: z.object({
      title: z.string().optional(),
      slug: z.string().optional(),
      accountOpening: z.object({
        highlights: z.array(z.string().min(1)).min(1).optional(),
        requirements: z.array(z.string().min(1)).min(1),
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
              if (isPublic(entry.id, entry.data) && isRepositoryFile(entry.id)) context.store.set(entry);
              else context.store.delete(entry.id);
            },
          },
        });
      },
    },
  }),
};
