import type { APIRoute } from 'astro';
import { LENSES, LENS_META, DEFAULT_LENS } from '../../lib/lens';
import { NODE_KIND_META } from '../../lib/schemas';
import { person } from '../../data/profile';

/** Entry point of the public, read-only data API. Everything is generated at build time. */
export const GET: APIRoute = () =>
  Response.json({
    name: person.name,
    title: person.title,
    lenses: LENSES.map((id) => ({ id, ...LENS_META[id], default: id === DEFAULT_LENS, query: `?lens=${id}` })),
    legend: NODE_KIND_META,
    endpoints: {
      projects: '/data/projects.json',
      project: '/data/projects/{slug}.json',
      architectureSvg: '/data/projects/{slug}/architecture.svg',
      architectureMermaid: '/data/projects/{slug}/architecture.mmd',
      papers: '/data/papers.json',
      contact: { method: 'POST', url: '/api/contact', schema: '/data/schema/contact.json' },
      schemas: ['/data/schema/project.json', '/data/schema/architecture.json', '/data/schema/contact.json'],
    },
  });
