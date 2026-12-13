import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { LENSES } from './lib/lens';
import { architectureSchema, projectSchema } from './lib/schemas';

/** One JSON file per project, imported from the write-ups by scripts/import-project-docs.py. */
const projects = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/content/projects' }),
  schema: projectSchema,
});

/** One hand-authored architecture graph per project (same slug as the project). */
const architecture = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/content/architecture' }),
  schema: architectureSchema,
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
    project: z.string().optional(),
    lenses: z.array(z.enum(LENSES)).default(['ml-research']),
    links: z.object({ paper: z.url().optional(), code: z.url().optional() }).default({}),
    bibtex: z.string().optional(),
    draft: z.boolean().default(true),
  }),
});

export const collections = { projects, architecture, papers };
