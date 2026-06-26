import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const manual = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/manual' }),
  schema: z.object({
    title: z.string(),
    chapter: z.string(),
    section: z.enum(['foundations', 'story', 'practice', 'reference']),
    order: z.number(),
    era: z.enum(['poster', 'land-use', 'mural', 'church']).optional(),
    type: z.enum(['lesson', 'story', 'how-to', 'principle']),
    tags: z.array(z.string()).default([]),
    summary: z.string(),
    status: z.enum(['published', 'draft']).default('published'),
    printable: z.boolean().default(true),
  }),
});

export const collections = { manual };
