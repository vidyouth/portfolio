/**
 * A ready-made SVG of an architecture graph. Every node is a <g> with
 * data-node-id, every edge a <path> with data-edge-id, so a frontend can make
 * it clickable with a few lines of JS, or just use it as a static fallback.
 */
import { NODE_KIND_META, type Architecture } from './schemas';
import type { Layout, Point } from './layout';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function pathD(points: Point[]): string {
  const [first, ...rest] = points;
  if (!first) return '';
  return `M${first.x},${first.y} ` + rest.map((p) => `L${p.x},${p.y}`).join(' ');
}

export function renderArchitectureSvg(a: Architecture, l: Layout): string {
  const parts: string[] = [];
  parts.push(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${l.width} ${l.height}" width="${l.width}" height="${l.height}" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="13" role="img" aria-label="${esc(a.summary)}">`,
    `<defs><marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#5b6b7f"/></marker></defs>`,
  );
  for (const g of a.groups) {
    const b = l.groups[g.id];
    if (!b) continue;
    parts.push(
      `<g class="group" data-group-id="${g.id}"><rect x="${b.x}" y="${b.y}" width="${b.width}" height="${b.height}" rx="14" fill="#f8fafc" stroke="#b8c4d0"/>` +
        `<text x="${b.x + b.width / 2}" y="${b.y + 22}" text-anchor="middle" fill="#4a5563" font-size="12">${esc(g.label)}</text></g>`,
    );
  }
  for (const e of a.edges) {
    const r = l.edges[e.id];
    if (!r) continue;
    parts.push(
      `<g class="edge" data-edge-id="${e.id}" data-from="${e.from}" data-to="${e.to}"><path d="${pathD(r.points)}" fill="none" stroke="#5b6b7f" stroke-width="1.5"${e.style === 'dashed' ? ' stroke-dasharray="6 5"' : ''} marker-end="url(#arrow)"/>` +
        (e.label && r.label ? `<text x="${r.label.x}" y="${r.label.y + 11}" fill="#4a5563" font-size="11">${esc(e.label)}</text>` : '') +
        `</g>`,
    );
  }
  for (const n of a.nodes) {
    const b = l.nodes[n.id];
    if (!b) continue;
    const meta = NODE_KIND_META[n.kind];
    const stroke = { input: '#7b8794', process: '#2f5d8a', model: '#c0691b', store: '#3b7a3b', output: '#5b4a8a', decision: '#2f5d8a' }[n.kind];
    const cx = b.x + b.width / 2;
    const cy = b.y + b.height / 2;
    const shape =
      n.kind === 'decision'
        ? `<polygon points="${cx},${b.y} ${b.x + b.width},${cy} ${cx},${b.y + b.height} ${b.x},${cy}" fill="${meta.color}" stroke="${stroke}" stroke-width="1.5"/>`
        : `<rect x="${b.x}" y="${b.y}" width="${b.width}" height="${b.height}" rx="${n.kind === 'store' ? 4 : 14}" fill="${meta.color}" stroke="${stroke}" stroke-width="1.5"${n.status === 'planned' ? ' stroke-dasharray="6 4"' : ''}/>`;
    const label = n.sublabel
      ? `<text x="${cx}" y="${cy - 3}" text-anchor="middle" fill="#111">${esc(n.label)}</text><text x="${cx}" y="${cy + 14}" text-anchor="middle" fill="#4a5563" font-size="11.5">${esc(n.sublabel)}</text>`
      : `<text x="${cx}" y="${cy + 4.5}" text-anchor="middle" fill="#111">${esc(n.label)}</text>`;
    parts.push(
      `<g class="node node--${n.kind}" data-node-id="${n.id}" tabindex="0" role="button" aria-label="${esc(n.label)}: ${esc(n.description)}" style="cursor:pointer"><title>${esc(n.description)}</title>${shape}${label}</g>`,
    );
  }
  parts.push('</svg>');
  return parts.join('\n');
}
