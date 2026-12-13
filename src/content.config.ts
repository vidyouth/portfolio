import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { LENSES } from './lib/lens';

const lens = z.enum(LENSES);
const links = z
  .object({
    code: z.url().optional(),
    demo: z.url().optional(),
    paper: z.url().optional(),
    video: z.url().optional(),
  })
  .default({});

/** One MDX file per project: frontmatter for cards, body for the case study. */
const projects = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/projects' }),
  schema: z.object({
    title: z.string(),
    summary: z.string().max(200),
    lenses: z.array(lens).min(1),
    tags: z.array(z.string()).default([]),
    year: z.number().int(),
    order: z.number().int().optional(),
    links,
    // Drafts build in dev but never ship until you set draft: false.
    draft: z.boolean().default(true),
    // Keep work under review private: hides details and links.
    underReview: z.boolean().default(false),
  }),
});

const papers = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/papers' }),
  schema: z.object({
    title: z.string(),
    authors: z.array(z.string()).min(1),
    venue: z.string().optional(),
    year: z.number().int(),
    status: z.enum(['published', 'accepted', 'under-review', 'preprint', 'in-progress']),
    abstract: z.string().optional(),
    lenses: z.array(lens).default(['ml-research']),
    links,
    bibtex: z.string().optional(),
    draft: z.boolean().default(true),
  }),
});

export const collections = { projects, papers };
