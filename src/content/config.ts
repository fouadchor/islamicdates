import { defineCollection, z } from 'astro:content';

// Original Arabic articles about the Hijri calendar (/articles/). Each one
// carries an author, a last-reviewed date and a list of sources, all shown on
// the page.
const articles = defineCollection({
  type: 'content',
  schema: z.object({
    title: z.string(),
    description: z.string(),
    date: z.string(),          // ISO date of first publication
    updated: z.string().optional(),
    author: z.string().default('سلمى محمود'),
    reviewed: z.string().optional(),
    tags: z.array(z.string()).default([]),
    sources: z.array(z.object({ title: z.string(), url: z.string().optional() })).default([]),
    related: z.array(z.object({ title: z.string(), href: z.string() })).default([]),
    order: z.number().default(100),
  }),
});

export const collections = { articles };
