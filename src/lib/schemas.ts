/**
 * Data contracts for projects and their interactive architecture diagrams.
 * Shared by the content collections, the /data JSON API and the tests, and
 * exported as JSON Schema at /data/schema/*.json for any frontend.
 */
import { z } from 'astro/zod';
import { LENSES } from './lens';

const lens = z.enum(LENSES);

export const NODE_KINDS = ['input', 'process', 'model', 'store', 'output', 'decision'] as const;
/** Matches the colour key of the original diagrams. */
export const NODE_KIND_META: Record<(typeof NODE_KINDS)[number], { label: string; color: string }> = {
  input: { label: 'Input', color: '#f1f3f5' },
  process: { label: 'Processing step', color: '#dce8f5' },
  model: { label: 'Calls a language or foundation model', color: '#fdebd7' },
  store: { label: 'Data store', color: '#e3f1e3' },
  output: { label: 'Output', color: '#ece6f5' },
  decision: { label: 'Decision', color: '#ffffff' },
};

const id = z.string().regex(/^[a-z0-9][a-z0-9-]*$/, 'lowercase letters, digits and hyphens');

export const archNodeSchema = z.object({
  id,
  label: z.string().min(1),
  sublabel: z.string().optional(),
  kind: z.enum(NODE_KINDS),
  group: id.optional(),
  status: z.enum(['planned']).optional(),
  description: z.string().min(1),
  details: z.array(z.string()).default([]),
  tech: z.array(z.string()).default([]),
  metrics: z.array(z.object({ label: z.string(), value: z.string() })).default([]),
});

export const archEdgeSchema = z.object({
  id,
  from: id,
  to: id,
  label: z.string().optional(),
  style: z.enum(['solid', 'dashed']).default('solid'),
  description: z.string().optional(),
});

export const architectureSchema = z
  .object({
    project: id,
    summary: z.string(),
    direction: z.enum(['TB', 'LR']).default('TB'),
    diagram: z.string().optional(),
    groups: z.array(z.object({ id, label: z.string(), description: z.string().optional() })).default([]),
    nodes: z.array(archNodeSchema).min(1),
    edges: z.array(archEdgeSchema),
    flows: z
      .array(z.object({ id, label: z.string(), description: z.string().optional(), path: z.array(id).min(2) }))
      .default([]),
  })
  .superRefine((a, ctx) => {
    const issue = (message: string, path: (string | number)[]) => ctx.addIssue({ code: 'custom', message, path });
    const nodeIds = new Set<string>();
    a.nodes.forEach((n, i) => {
      if (nodeIds.has(n.id)) issue(`duplicate node id "${n.id}"`, ['nodes', i, 'id']);
      nodeIds.add(n.id);
    });
    const groupIds = new Set(a.groups.map((g) => g.id));
    a.nodes.forEach((n, i) => {
      if (n.group && !groupIds.has(n.group)) issue(`unknown group "${n.group}"`, ['nodes', i, 'group']);
    });
    const edgeIds = new Set<string>();
    const pairs = new Set<string>();
    a.edges.forEach((e, i) => {
      if (edgeIds.has(e.id)) issue(`duplicate edge id "${e.id}"`, ['edges', i, 'id']);
      edgeIds.add(e.id);
      if (!nodeIds.has(e.from)) issue(`edge from unknown node "${e.from}"`, ['edges', i, 'from']);
      if (!nodeIds.has(e.to)) issue(`edge to unknown node "${e.to}"`, ['edges', i, 'to']);
      pairs.add(`${e.from}>${e.to}`);
    });
    a.flows.forEach((f, i) => {
      f.path.forEach((nid, j) => {
        if (!nodeIds.has(nid)) issue(`flow step "${nid}" is not a node`, ['flows', i, 'path', j]);
        const prev = f.path[j - 1];
        if (prev && !pairs.has(`${prev}>${nid}`)) issue(`no edge ${prev} -> ${nid}`, ['flows', i, 'path', j]);
      });
    });
  });

export const projectSchema = z.object({
  slug: id,
  order: z.number().int(),
  title: z.string(),
  /** The title used in the source write-up, when the site shows a different one. */
  documentTitle: z.string().optional(),
  tagline: z.string(),
  category: z.string(),
  when: z.string(),
  headline: z.string(),
  lenses: z.array(lens).min(1),
  featured: z.boolean().default(false),
  draft: z.boolean().default(false),
  meta: z.object({ type: z.string(), timeline: z.string(), team: z.string(), role: z.string(), status: z.string() }),
  links: z.object({
    repositories: z.array(z.url()).default([]),
    demo: z.url().optional(),
    paper: z.url().optional(),
    video: z.url().optional(),
  }),
  tech: z.array(z.string()),
  overview: z.array(z.string()),
  problem: z.array(z.string()),
  contributions: z.object({ intro: z.array(z.string()), items: z.array(z.string()) }),
  stack: z.array(z.object({ area: z.string(), technology: z.string(), why: z.string() })),
  architectureText: z.object({ intro: z.array(z.string()), steps: z.array(z.string()) }),
  features: z.array(z.string()),
  challenges: z.array(z.object({ title: z.string(), problem: z.string(), fix: z.string(), lesson: z.string() })),
  decisions: z.array(z.object({ decision: z.string(), reasoning: z.string() })),
  results: z.object({
    tables: z.array(z.object({ columns: z.array(z.string()), rows: z.array(z.array(z.string())) })),
    notes: z.array(z.string()),
  }),
  limitations: z.array(z.string()),
  resumeBullets: z.array(z.string()),
  keywords: z.array(z.string()),
});

export type Architecture = z.infer<typeof architectureSchema>;
export type ArchNode = z.infer<typeof archNodeSchema>;
export type Project = z.infer<typeof projectSchema>;
