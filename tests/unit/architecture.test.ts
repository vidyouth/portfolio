import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { architectureSchema, projectSchema } from '../../src/lib/schemas';
import { layoutArchitecture, nodeSize } from '../../src/lib/layout';
import { renderArchitectureSvg } from '../../src/lib/svg';
import { toMermaid } from '../../src/lib/mermaid';

const read = (dir: string) =>
  readdirSync(`src/content/${dir}`)
    .filter((f) => f.endsWith('.json'))
    .map((f) => ({ slug: f.replace(/\.json$/, ''), data: JSON.parse(readFileSync(`src/content/${dir}/${f}`, 'utf8')) }));

const projects = read('projects');
const architectures = read('architecture');

describe('content', () => {
  it('has a project and an architecture for each of the 13 write-ups', () => {
    expect(projects).toHaveLength(13);
    expect(architectures.map((a) => a.slug).sort()).toEqual(projects.map((p) => p.slug).sort());
  });

  for (const { slug, data } of projects) {
    it(`project ${slug} matches the schema`, () => {
      const r = projectSchema.safeParse(data);
      expect(r.success, JSON.stringify(r.error?.issues)).toBe(true);
      expect(data.slug).toBe(slug);
      expect(data.tagline.length).toBeGreaterThan(20);
      expect(data.links.repositories.length).toBeGreaterThan(0);
    });
  }

  for (const { slug, data } of architectures) {
    it(`architecture ${slug} is a valid, connected graph`, () => {
      const r = architectureSchema.safeParse(data);
      expect(r.success, JSON.stringify(r.error?.issues)).toBe(true);
      expect(data.project).toBe(slug);
      // Every component is clickable to something useful and connected to the graph.
      const linked = new Set(data.edges.flatMap((e: { from: string; to: string }) => [e.from, e.to]));
      for (const n of data.nodes) {
        expect(n.description.length, `${slug}/${n.id}`).toBeGreaterThan(10);
        expect(linked.has(n.id), `${slug}/${n.id} has no edges`).toBe(true);
      }
    });
  }
});

describe('schema guards', () => {
  const base = architectures[0]!.data;
  it('rejects edges to unknown nodes', () => {
    const bad = { ...base, edges: [...base.edges, { id: 'zz', from: 'nope', to: base.nodes[0].id }] };
    expect(architectureSchema.safeParse(bad).success).toBe(false);
  });
  it('rejects duplicate node ids', () => {
    expect(architectureSchema.safeParse({ ...base, nodes: [...base.nodes, base.nodes[0]] }).success).toBe(false);
  });
  it('rejects flows that skip an edge', () => {
    const [a, , c] = base.nodes;
    const bad = { ...base, flows: [{ id: 'f', label: 'f', path: [a.id, c.id, a.id] }] };
    expect(architectureSchema.safeParse(bad).success).toBe(false);
  });
});

describe('layout and exports', async () => {
  const arch = architectureSchema.parse(architectures.find((a) => a.slug === 'referrai')!.data);
  const layout = await layoutArchitecture(arch);

  it('places every node and routes every edge', () => {
    expect(Object.keys(layout.nodes).sort()).toEqual(arch.nodes.map((n) => n.id).sort());
    expect(Object.keys(layout.edges).sort()).toEqual(arch.edges.map((e) => e.id).sort());
    for (const b of Object.values(layout.nodes)) {
      expect(b.x).toBeGreaterThanOrEqual(0);
      expect(b.x + b.width).toBeLessThanOrEqual(layout.width);
      expect(b.y + b.height).toBeLessThanOrEqual(layout.height);
    }
  });

  it('keeps grouped nodes inside their group box', () => {
    for (const n of arch.nodes.filter((n) => n.group)) {
      const g = layout.groups[n.group!]!;
      const b = layout.nodes[n.id]!;
      expect(b.x).toBeGreaterThanOrEqual(g.x);
      expect(b.y).toBeGreaterThanOrEqual(g.y);
      expect(b.x + b.width).toBeLessThanOrEqual(g.x + g.width + 0.5);
    }
  });

  it('routes edges between their endpoints', () => {
    for (const e of arch.edges) {
      const pts = layout.edges[e.id]!.points;
      const from = layout.nodes[e.from]!;
      const near = (p: { x: number; y: number }, b: typeof from) =>
        p.x >= b.x - 2 && p.x <= b.x + b.width + 2 && p.y >= b.y - 2 && p.y <= b.y + b.height + 2;
      expect(near(pts[0]!, from), `${e.id} starts at ${e.from}`).toBe(true);
      expect(near(pts.at(-1)!, layout.nodes[e.to]!), `${e.id} ends at ${e.to}`).toBe(true);
    }
  });

  it('sizes boxes to fit labels', () => {
    expect(nodeSize({ label: 'A very long component label here', kind: 'process' }).width).toBeGreaterThan(
      nodeSize({ label: 'Short', kind: 'process' }).width,
    );
  });

  it('renders a clickable SVG and Mermaid source', () => {
    const svg = renderArchitectureSvg(arch, layout);
    expect(svg.match(/data-node-id=/g)).toHaveLength(arch.nodes.length);
    expect(svg.match(/data-edge-id=/g)).toHaveLength(arch.edges.length);
    expect(svg).not.toContain('<script');
    const mmd = toMermaid(arch);
    expect(mmd.startsWith('flowchart TD')).toBe(true);
    expect(mmd).toContain('subgraph txn');
  });
});
