/**
 * Computes positions for an architecture graph at build time with ELK, so a
 * frontend only has to draw boxes and lines (or can ignore this and lay out
 * the graph itself from nodes and edges).
 */
import ELK from 'elkjs/lib/elk.bundled.js';
import type { ElkNode, ElkExtendedEdge } from 'elkjs/lib/elk-api';
import type { Architecture } from './schemas';

export interface Box { x: number; y: number; width: number; height: number }
export interface Point { x: number; y: number }
export interface Layout {
  width: number;
  height: number;
  nodes: Record<string, Box>;
  groups: Record<string, Box>;
  edges: Record<string, { points: Point[]; label?: Point }>;
}

const CHAR_W = 7.2; // ~13px sans-serif
const PAD = 16;

/** A box big enough for the label and sublabel. */
export function nodeSize(n: { label: string; sublabel?: string | undefined; kind: string }): { width: number; height: number } {
  const longest = Math.max(n.label.length, (n.sublabel ?? '').length * 0.9);
  const width = Math.round(Math.min(280, Math.max(120, longest * CHAR_W + PAD * 2)));
  const height = n.sublabel ? 60 : 44;
  return n.kind === 'decision' ? { width: width + 40, height: height + 24 } : { width, height };
}

const elk = new ELK();

export async function layoutArchitecture(a: Architecture): Promise<Layout> {
  const toElk = (n: Architecture['nodes'][number]): ElkNode => ({ id: n.id, ...nodeSize(n) });
  // Keep the authors' node order (it drives the layer order below); a group
  // is placed where its first member appears.
  const children: ElkNode[] = [];
  const seen = new Set<string>();
  for (const n of a.nodes) {
    if (!n.group) {
      children.push(toElk(n));
    } else if (!seen.has(n.group)) {
      seen.add(n.group);
      const gid = n.group;
      children.push({
        id: `group:${gid}`,
        layoutOptions: { 'elk.padding': '[top=36,left=16,bottom=16,right=16]' },
        children: a.nodes.filter((m) => m.group === gid).map(toElk),
      });
    }
  }
  const edges: ElkExtendedEdge[] = a.edges.map((e) => ({
    id: e.id,
    sources: [e.from],
    targets: [e.to],
    ...(e.label ? { labels: [{ text: e.label, width: e.label.length * 6.5, height: 14 }] } : {}),
  }));
  const graph: ElkNode = await elk.layout({
    id: 'root',
    layoutOptions: {
      'elk.algorithm': 'layered',
      'elk.direction': a.direction === 'LR' ? 'RIGHT' : 'DOWN',
      'elk.hierarchyHandling': 'INCLUDE_CHILDREN',
      'elk.edgeRouting': 'ORTHOGONAL',
      // Respect the order nodes are written in when breaking cycles, so
      // feedback loops (retry, replan) point back up instead of flipping the graph.
      'elk.layered.cycleBreaking.strategy': 'MODEL_ORDER',
      'elk.layered.considerModelOrder.strategy': 'NODES_AND_EDGES',
      'elk.layered.spacing.nodeNodeBetweenLayers': '48',
      'elk.spacing.nodeNode': '32',
      'elk.padding': '[top=16,left=16,bottom=16,right=16]',
    },
    children,
    edges,
  });

  const out: Layout = { width: Math.ceil(graph.width ?? 0), height: Math.ceil(graph.height ?? 0), nodes: {}, groups: {}, edges: {} };
  const r = (v: number | undefined) => Math.round((v ?? 0) * 10) / 10;
  for (const c of graph.children ?? []) {
    const box = { x: r(c.x), y: r(c.y), width: r(c.width), height: r(c.height) };
    if (c.id.startsWith('group:')) {
      out.groups[c.id.slice(6)] = box;
      for (const n of c.children ?? []) {
        out.nodes[n.id] = { x: r(box.x + (n.x ?? 0)), y: r(box.y + (n.y ?? 0)), width: r(n.width), height: r(n.height) };
      }
    } else {
      out.nodes[c.id] = box;
    }
  }
  // ELK gives edge coordinates relative to the edge's container: the group
  // when both ends sit in the same group, otherwise the root.
  const groupOf = new Map(a.nodes.map((n) => [n.id, n.group]));
  const collect = (node: ElkNode) => {
    for (const e of node.edges ?? []) {
      const s = e.sections?.[0];
      if (!s) continue;
      const gs = groupOf.get(e.sources[0] ?? '');
      const gt = groupOf.get(e.targets[0] ?? '');
      const container = gs && gs === gt ? out.groups[gs] : undefined;
      const ox = container?.x ?? 0;
      const oy = container?.y ?? 0;
      const pts = [s.startPoint, ...(s.bendPoints ?? []), s.endPoint].map((p) => ({ x: r(p.x + ox), y: r(p.y + oy) }));
      const lbl = e.labels?.[0];
      out.edges[e.id] = {
        points: pts,
        ...(lbl && lbl.x !== undefined ? { label: { x: r((lbl.x ?? 0) + ox), y: r((lbl.y ?? 0) + oy) } } : {}),
      };
    }
  };
  collect(graph);
  return out;
}
