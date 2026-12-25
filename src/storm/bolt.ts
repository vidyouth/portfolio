/** Lightning geometry. Shared by every poster, so each strike looks like the same weather. */
import { C } from './stage';
export type Pt = [number, number];
export type Rand = () => number;

export function seeded(seed: number): Rand {
  let s = seed % 2147483647 || 1;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

/** Jagged line from a to b by midpoint displacement. `rough` is the sideways wander as a share of the length. */
export function jag(a: Pt, b: Pt, rough = 0.16, rand: Rand = Math.random, min = 9): Pt[] {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (len < min) return [a, b];
  const k = (rand() - 0.5) * 2 * rough;
  const at = 0.38 + rand() * 0.24;
  const m: Pt = [a[0] + (b[0] - a[0]) * at - (b[1] - a[1]) * k, a[1] + (b[1] - a[1]) * at + (b[0] - a[0]) * k];
  return [...jag(a, m, rough, rand, min), ...jag(m, b, rough, rand, min).slice(1)];
}

export interface Bolt {
  main: Pt[];
  branches: { pts: Pt[]; w: number }[];
}
export function strike(a: Pt, b: Pt, { rough = 0.17, forks = 9, rand = Math.random as Rand, min = 9 } = {}): Bolt {
  const main = jag(a, b, rough, rand, min);
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const dir = Math.atan2(b[1] - a[1], b[0] - a[0]);
  const branches: Bolt['branches'] = [];
  const fork = (from: Pt, angle: number, l: number, w: number, depth: number) => {
    const end: Pt = [from[0] + Math.cos(angle) * l, from[1] + Math.sin(angle) * l];
    const pts = jag(from, end, rough * 1.15, rand, min);
    branches.push({ pts, w });
    if (depth > 0) for (let i = 0; i < 2; i++) fork(pts[Math.floor((0.25 + rand() * 0.55) * (pts.length - 1))]!, angle + (rand() - 0.5) * 1.5, l * (0.35 + rand() * 0.25), w * 0.55, depth - 1);
  };
  for (let i = 0; i < forks; i++) {
    const t = 0.06 + (0.8 * (i + rand())) / forks;
    fork(main[Math.floor(t * (main.length - 1))]!, dir + (rand() < 0.5 ? -1 : 1) * (0.35 + rand() * 0.6), len * (0.12 + rand() * 0.2) * (1.15 - t * 0.6), 0.42, 1);
  }
  return { main, branches };
}

/** Adds a tapered ribbon along a line to the current path. */
export function ribbon(ctx: CanvasRenderingContext2D | Path2D, pts: Pt[], w0: number, w1: number, upTo = 1) {
  const end = Math.max(2, Math.ceil(pts.length * upTo));
  const L: Pt[] = [];
  const R: Pt[] = [];
  for (let i = 0; i < end; i++) {
    const p = pts[i]!;
    const a = pts[Math.max(0, i - 1)]!;
    const b = pts[Math.min(pts.length - 1, i + 1)]!;
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const w = (w0 + (w1 - w0) * (i / (pts.length - 1))) / 2;
    const nx = (-(b[1] - a[1]) / l) * w;
    const ny = ((b[0] - a[0]) / l) * w;
    L.push([p[0] + nx, p[1] + ny]);
    R.push([p[0] - nx, p[1] - ny]);
  }
  L.concat(R.reverse()).forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
  ctx.closePath();
}

export function drawBolt(ctx: CanvasRenderingContext2D, b: Bolt, { width = 14, fill = '#fff', edge = C.ink, edgeWidth = 5, grow = 1 } = {}) {
  ctx.beginPath();
  ribbon(ctx, b.main, width, width * 0.35, grow);
  for (const f of b.branches) {
    if (grow < 1 && f.pts[0]![1] > b.main[Math.floor((b.main.length - 1) * grow)]![1]) continue;
    ribbon(ctx, f.pts, width * f.w, 0.8);
  }
  ctx.lineJoin = 'miter';
  ctx.miterLimit = 3;
  if (edgeWidth) {
    ctx.strokeStyle = edge;
    ctx.lineWidth = edgeWidth * 2;
    ctx.stroke();
  }
  ctx.fillStyle = fill;
  ctx.fill();
}
