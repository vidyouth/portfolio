/** ReferrAI: a network with exactly 149 tips, one per test. Point at a tip to trace it back. By day it opens like a fan; in the storm it is a discharge. */
import { jag, seeded, type Pt } from '../bolt';
import { Field } from '../field';
import { ease, type Scene } from '../stage';
import type { Setup } from './types';

export const TIPS = 149;
interface Node { p: Pt; parent: number; far: number; load: number; tip: boolean }

export function grow(w: number, h: number, root: Pt, count = TIPS, seed = 12): Node[] {
  const rand = seeded(seed);
  // Evenly scattered tips: best of several tries for each.
  const tips: Pt[] = [];
  while (tips.length < count) {
    let best: Pt = [0, 0];
    let far = -1;
    for (let i = 0; i < 14; i++) {
      const c: Pt = [rand() * w, rand() * h];
      const d = Math.min(Math.hypot(c[0] - root[0], c[1] - root[1]) * 0.8, ...tips.map((t) => Math.hypot(t[0] - c[0], t[1] - c[1])));
      if (d > far) { far = d; best = c; }
    }
    tips.push(best);
  }
  tips.sort((a, b) => Math.hypot(a[0] - root[0], a[1] - root[1]) - Math.hypot(b[0] - root[0], b[1] - root[1]));
  const nodes: Node[] = [{ p: root, parent: -1, far: 0, load: 0, tip: false }];
  for (const t of tips) {
    let from = 0;
    let cost = Infinity;
    nodes.forEach((n, i) => {
      if (n.tip) return;
      const c = Math.hypot(n.p[0] - t[0], n.p[1] - t[1]) + n.far * 0.3;
      if (c < cost) { cost = c; from = i; }
    });
    const line = jag(nodes[from]!.p, t, 0.2, rand, 11);
    let prev = from;
    line.slice(1).forEach((p, i) => {
      const n = nodes[prev]!;
      nodes.push({ p, parent: prev, far: n.far + Math.hypot(p[0] - n.p[0], p[1] - n.p[1]), load: 0, tip: i === line.length - 2 });
      prev = nodes.length - 1;
    });
  }
  for (const n of nodes) if (n.tip) for (let i = nodes.indexOf(n); i >= 0; i = nodes[i]!.parent) nodes[i]!.load++;
  return nodes;
}

/** The same network drawn by hand: even branches that open like a fan, in three rows of tips. */
export function fan(w: number, h: number, count = TIPS): Node[] {
  const root: Pt = [w / 2, 0];
  const at = (turn: number, r: number): Pt => [root[0] + Math.cos(turn) * r * w * 0.49, Math.sin(turn) * r * h];
  const nodes: Node[] = [{ p: root, parent: -1, far: 0, load: 0, tip: false }];
  const turn = (i: number) => 0.06 + ((Math.PI - 0.12) * (i + 0.5)) / count;
  const link = (from: number, a: number, r: number, tip: boolean) => {
    const start = nodes[from]!.p;
    const end = at(a, r);
    const mid = at(a, r * 0.62); // leaves along the parent, arrives along its own spoke
    let prev = from;
    for (let k = 1; k <= 12; k++) {
      const t = k / 12;
      const p = [0, 1].map((q) => (1 - t) ** 2 * start[q]! + 2 * t * (1 - t) * mid[q]! + t * t * end[q]!) as Pt;
      const n = nodes[prev]!;
      nodes.push({ p, parent: prev, far: n.far + Math.hypot(p[0] - n.p[0], p[1] - n.p[1]), load: 0, tip: tip && k === 12 });
      prev = nodes.length - 1;
    }
    return prev;
  };
  const split = (from: number, lo: number, hi: number, parts: number[], r: number[]) => {
    const n = Math.min(parts[0] ?? 0, hi - lo);
    if (!n) { for (let i = lo; i < hi; i++) link(from, turn(i), [0.76, 0.88, 1][i % 3]!, true); return; }
    for (let i = 0; i < n; i++) {
      const [a, b] = [lo + Math.round(((hi - lo) * i) / n), lo + Math.round(((hi - lo) * (i + 1)) / n)];
      split(link(from, turn((a + b - 1) / 2), r[0]!, false), a, b, parts.slice(1), r.slice(1));
    }
  };
  split(0, 0, count, [7, 4], [0.3, 0.56]);
  for (let k = 1; k < nodes.length; k++) if (nodes[k]!.tip) for (let i = k; i >= 0; i = nodes[i]!.parent) nodes[i]!.load++;
  return nodes;
}

export default function tree({ stage, area, calm, say, C, bare }: Setup): Scene {
  const title = new Field([{ text: 'REFERRAI', paint: [[C.ink, C.yel], [C.yel, C.ink]] }], { seed: 5 });
  let nodes: Node[] = [];
  let reach = 0;
  let grown = calm ? 1 : 0;
  let hot = -1;
  let ox = 0;
  let band = 0;
  const thick = (n: Node) => 1.1 + Math.sqrt(n.load) * Math.min(2.1, stage.w / 520);
  const seg = (ctx: CanvasRenderingContext2D, n: Node) => {
    const a = nodes[n.parent]!;
    ctx.lineWidth = thick(n);
    ctx.beginPath();
    ctx.moveTo(...a.p);
    ctx.lineTo(...n.p);
    ctx.stroke();
  };
  stage.canvas.addEventListener('pointermove', (e) => {
    const [x, y] = stage.at(e);
    title.pull.x = x;
    const px: Pt = [x * stage.w - ox, y * stage.h];
    let best = -1;
    let d = 70;
    nodes.forEach((n, i) => { const q = n.tip ? Math.hypot(n.p[0] - px[0], n.p[1] - px[1]) : 1e9; if (q < d) { d = q; best = i; } });
    if (best !== hot) {
      hot = best;
      if (hot >= 0) { let hops = 0; let last = -1; for (let i = hot; i > 0; i = nodes[i]!.parent) { if (nodes[i]!.load !== last) hops++; last = nodes[i]!.load; } say(`This branch joins ${hops - 1} others on the way back.`); } else say('');
    }
    stage.wake();
  });
  return {
    resize(w, h) {
      const a = area();
      band = bare ? 0 : Math.min(h * 0.3, w * 0.34);
      ox = a.x;
      const top = 14;
      if (bare) nodes = fan(a.w - 32, h - 44).map((n) => ({ ...n, p: [n.p[0] + 16, n.p[1]] as Pt }));
      else nodes = grow(a.w - 24, h - band - 46 - top, [(a.w - 24) * 0.46, 0]).map((n) => ({ ...n, p: [n.p[0] + 12, n.p[1] + (n.parent < 0 ? -20 : top)] as Pt }));
      reach = Math.max(...nodes.map((n) => n.far));
    },
    draw(ctx, w, h, t, dt) {
      ctx.fillStyle = C.yel;
      ctx.fillRect(0, 0, w, h);
      if (stage.visible) grown = Math.min(1, grown + dt / 1.5);
      const now = grown * reach;
      ctx.save();
      ctx.translate(ox, 0);
      ctx.lineCap = 'round';
      ctx.strokeStyle = C.ink;
      for (const n of nodes) if (n.parent >= 0 && n.far <= now) seg(ctx, n);
      for (const n of nodes) if (n.tip && n.far <= now) { ctx.fillStyle = n.load && nodes.indexOf(n) % 5 === 0 ? C.mag : C.ink; ctx.beginPath(); ctx.arc(n.p[0], n.p[1], 4.6, 0, 7); ctx.fill(); }
      if (hot >= 0) {
        ctx.strokeStyle = C.mag;
        for (let i = hot; i > 0; i = nodes[i]!.parent) { const n = nodes[i]!; const a = nodes[n.parent]!; ctx.lineWidth = Math.max(6, thick(n) + 2); ctx.beginPath(); ctx.moveTo(...a.p); ctx.lineTo(...n.p); ctx.stroke(); }
        const n = nodes[hot]!;
        const run = calm ? n.far : n.far * (1 - ((t * 0.9) % 1));
        for (let i = hot; i > 0; i = nodes[i]!.parent) if (nodes[i]!.far >= run && nodes[nodes[i]!.parent]!.far < run) { ctx.fillStyle = C.wht; ctx.strokeStyle = C.ink; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(...nodes[i]!.p, 11, 0, 7); ctx.fill(); ctx.stroke(); }
        ctx.fillStyle = C.mag; ctx.strokeStyle = C.ink; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(...n.p, 11, 0, 7); ctx.fill(); ctx.stroke();
      }
      ctx.restore();
      ctx.save();
      ctx.translate(0, h - band);
      title.pull.k = ease(title.pull.k, 0.7, 3, dt);
      title.draw(ctx, w, band);
      ctx.restore();
      return grown < 1 || (hot >= 0 && !calm) || title.pull.k < 0.69;
    },
  };
}
