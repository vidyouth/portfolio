/** Floor plans: the shortest way out from wherever you click. By day it is drawn like a route on a plan; in the storm a strike takes it. */
import { FACE, PLAIN } from '../stage';
import { jag, ribbon, type Pt } from '../bolt';
import { Clouds } from '../clouds';
import { Field } from '../field';
import { rgb, type Scene } from '../stage';
import type { Setup } from './types';

// A sample plan in metres. Rooms: x, y, width, depth, colour.
export const SIZE: Pt = [16, 9];
const ROOMS: [string, number, number, number, number, string][] = [
  ['Bedroom', 0, 0, 5, 4, 'wht'], ['Bath', 5, 0, 2.5, 3, 'wht'], ['Study', 7.5, 0, 3.5, 3, 'wht'], ['Kitchen', 11, 0, 5, 4, 'wht'],
  ['Hall', 5, 3, 6, 1.6, 'wht'], ['Bedroom', 0, 4, 5, 5, 'cloud:wht'], ['Living room', 5, 4.6, 11, 4.4, 'yel'],
];
// Openings: centre x, centre y, width, and whether the wall runs across.
const DOORS: [number, number, number, boolean][] = [[5, 3.8, 0.8, false], [6.4, 3, 0.7, true], [9, 3, 0.8, true], [11, 3.5, 0.9, false], [8, 4.6, 1.3, true], [5, 4.3, 0.6, false], [13.2, 4.2, 1, true], [5, 7.4, 0.9, false]];
export const EXIT: Pt = [16, 7.2];
const Q = 5; // cells per metre

export function solve(from: Pt): { path: Pt[]; metres: number } {
  const [w, h] = [SIZE[0] * Q, SIZE[1] * Q];
  const room = (x: number, y: number) => ROOMS.findIndex((r) => x >= r[1] && x < r[1] + r[3] && y >= r[2] && y < r[2] + r[4]);
  const door = (a: Pt, b: Pt) => { const m: Pt = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; return DOORS.some(([x, y, s, across]) => (across ? Math.abs(m[1] - y) < 0.45 && Math.abs(m[0] - x) < s / 2 : Math.abs(m[0] - x) < 0.45 && Math.abs(m[1] - y) < s / 2)); };
  const at = (i: number): Pt => [((i % w) + 0.5) / Q, (Math.floor(i / w) + 0.5) / Q];
  const id = (p: Pt) => Math.min(w - 1, Math.max(0, Math.floor(p[0] * Q))) + w * Math.min(h - 1, Math.max(0, Math.floor(p[1] * Q)));
  const open = (a: number, b: number) => { const [p, q] = [at(a), at(b)]; return room(...p) === room(...q) || door(p, q); };
  const start = id(from);
  const goal = id([SIZE[0] - 0.05, EXIT[1]]);
  const cost = new Float32Array(w * h).fill(Infinity);
  const prev = new Int32Array(w * h).fill(-1);
  cost[start] = 0;
  const queue = [start];
  while (queue.length) {
    let k = 0;
    for (let i = 1; i < queue.length; i++) if (cost[queue[i]!]! < cost[queue[k]!]!) k = i;
    const c = queue.splice(k, 1)[0]!;
    if (c === goal) break;
    const [cx, cy] = [c % w, Math.floor(c / w)];
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const [x, y] = [cx + dx, cy + dy];
      if ((!dx && !dy) || x < 0 || y < 0 || x >= w || y >= h) continue;
      const nx = x + y * w;
      if (!open(c, nx) || (dx && dy && (!open(c, cx + dx + cy * w) || !open(c, cx + y * w)))) continue;
      const d = cost[c]! + Math.hypot(dx, dy) / Q;
      if (d < cost[nx]! - 1e-6) { cost[nx] = d; prev[nx] = c; if (!queue.includes(nx)) queue.push(nx); }
    }
  }
  const path: Pt[] = [];
  for (let i = goal; i >= 0; i = prev[i]!) path.unshift(at(i));
  path.push(EXIT);
  return { path, metres: cost[goal]! + 0.1 };
}

export default function maze({ stage, area, calm, say, C, bare }: Setup): Scene {
  const title = new Field([{ text: 'FLOOR PLANS', paint: [[C.wht, C.ink]] }], { seed: 44, zig: 0.36, gap: 12, pad: 0.09 });
  const clouds = new Clouds(6, rgb(C.ink));
  let band = 0;
  let box = { x: 0, y: 0, s: 1, turn: false };
  let start: Pt = [1.6, 1.4];
  let way: { path: Pt[]; metres: number } = solve(start);
  let line: Pt[] = [];
  let grow = calm ? 1 : 0;
  const to = (p: Pt): Pt => (box.turn ? [box.x + (SIZE[1] - p[1]) * box.s, box.y + p[0] * box.s] : [box.x + p[0] * box.s, box.y + p[1] * box.s]);
  const back = (x: number, y: number): Pt => (box.turn ? [(y - box.y) / box.s, SIZE[1] - (x - box.x) / box.s] : [(x - box.x) / box.s, (y - box.y) / box.s]);
  const shape = () => {
    if (bare) {
      // Keep only the corners of the route.
      const p = way.path;
      line = p.filter((q, i) => !i || i === p.length - 1 || Math.abs((q[0] - p[i - 1]![0]) * (p[i + 1]![1] - q[1]) - (q[1] - p[i - 1]![1]) * (p[i + 1]![0] - q[0])) > 1e-6).map(to);
      return;
    }
    // Keep only the corners, then make each run jagged.
    const pts = way.path.filter((_, i, a) => !i || i === a.length - 1 || i % 7 === 0).map(to);
    line = pts.flatMap((p, i) => (i ? jag(pts[i - 1]!, p, 0.13, Math.random, 6).slice(1) : [p]));
  };
  const go = (p: Pt) => {
    start = [Math.min(15.8, Math.max(0.2, p[0])), Math.min(8.8, Math.max(0.2, p[1]))];
    way = solve(start);
    shape();
    grow = calm ? 1 : 0;
    say(`${way.metres.toFixed(1)} m to the front door from here.`);
    stage.wake();
  };
  stage.canvas.addEventListener('pointermove', (e) => { const [x, y] = stage.at(e); title.pull.x = x; if (y * stage.h < band) stage.wake(); });
  stage.canvas.addEventListener('click', (e) => { const [x, y] = stage.at(e); const p = back(x * stage.w, y * stage.h); if (p[0] > -0.4 && p[1] > -0.4 && p[0] < SIZE[0] + 0.4 && p[1] < SIZE[1] + 0.4) { go(p); } });
  say(bare ? 'Click a room to see the shortest way out.' : 'Click a room. The strike takes the shortest way out.');
  return {
    resize(w, h) {
      band = bare ? 0 : Math.min(h * 0.26, w * 0.32);
      title.o.gap = Math.min(12, w * 0.0085);
      const a = area();
      const room = { w: a.w - 48, h: h - band - 72 };
      const turn = room.h > room.w * 1.05;
      const [pw, ph] = turn ? [SIZE[1], SIZE[0]] : SIZE;
      const s = Math.min(room.w / pw, room.h / ph);
      box = { s, turn, x: a.x + (a.w - pw * s) / 2, y: band + (h - band - ph * s) / 2 };
      clouds.size(w * stage.dpr, h * stage.dpr);
      clouds.cell = 6 * stage.dpr;
      shape();
    },
    draw(ctx, w, h, t, dt) {
      ctx.fillStyle = C.wht;
      ctx.fillRect(0, 0, w, h);
      title.pull.k = 0.8;
      title.draw(ctx, w, band);
      const rect = (x: number, y: number, rw: number, rh: number): [number, number, number, number] => { const [a, b] = [to([x, y]), to([x + rw, y + rh])]; return [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1])]; };
      const img = bare ? null : clouds.render(calm ? 4 : t * 0.4);
      for (const [, x, y, rw, rh, c] of ROOMS) {
        const r = rect(x, y, rw, rh);
        ctx.fillStyle = C[c.replace('cloud:', '') as 'wht' | 'yel'];
        ctx.fillRect(...r);
        if (c.startsWith('cloud:') && img) { ctx.save(); ctx.beginPath(); ctx.rect(...r); ctx.clip(); ctx.drawImage(img, 0, 0, w, h); ctx.restore(); }
      }
      ctx.strokeStyle = C.ink;
      ctx.lineJoin = 'miter';
      ctx.lineWidth = Math.max(7, box.s * 0.24);
      for (const [, x, y, rw, rh] of ROOMS) ctx.strokeRect(...rect(x, y, rw, rh));
      const cut = (x: number, y: number, s: number, across: boolean, c: string) => { const k = 0.17; ctx.fillStyle = c; ctx.fillRect(...(across ? rect(x - s / 2, y - k, s, 2 * k) : rect(x - k, y - s / 2, 2 * k, s))); };
      DOORS.forEach(([x, y, s, across]) => cut(x, y, s, across, C.wht));
      cut(EXIT[0], EXIT[1], 1.2, false, C.mag);
      ctx.fillStyle = C.ink;
      const fs = Math.max(11, box.s * 0.36);
      ctx.font = `${bare ? 700 : 800} ${fs}px ${bare ? PLAIN : FACE}`;
      ctx.textBaseline = 'top';
      for (const [name, x, y, rw, rh] of ROOMS) { const r = rect(x, y, rw, rh); if (ctx.measureText(name).width < r[2] - box.s * 0.5) { const p = box.s * 0.32; if (rh === 5 && !bare) { ctx.fillStyle = C.wht; ctx.fillRect(r[0] + p - 4, r[1] + p - 4, ctx.measureText(name).width + 8, fs + 6); ctx.fillStyle = C.ink; } ctx.fillText(name, r[0] + p, r[1] + p); } }
      grow = Math.min(1, grow + (stage.visible ? dt / 0.5 : 0));
      if (line.length && bare) {
        const long = line.reduce((n, p, i) => n + (i ? Math.hypot(p[0] - line[i - 1]![0], p[1] - line[i - 1]![1]) : 0), 0);
        const soft = 1 - (1 - grow) ** 3;
        ctx.save();
        ctx.beginPath();
        line.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p)));
        ctx.setLineDash([long * soft, long]);
        ctx.lineJoin = 'round';
        ctx.lineCap = 'butt';
        ctx.lineWidth = box.s * 0.2;
        ctx.strokeStyle = C.mag;
        ctx.stroke();
        ctx.restore();
        const p = to(start);
        ctx.fillStyle = C.mag;
        ctx.beginPath();
        ctx.arc(p[0], p[1], box.s * 0.32, 0, 7);
        ctx.fill();
        ctx.fillStyle = C.wht;
        ctx.beginPath();
        ctx.arc(p[0], p[1], box.s * 0.12, 0, 7);
        ctx.fill();
      } else if (line.length) {
        ctx.beginPath();
        ribbon(ctx, line, box.s * 0.3, box.s * 0.2, grow);
        ctx.lineWidth = 9;
        ctx.stroke();
        ctx.fillStyle = C.mag;
        ctx.fill();
        const p = to(start);
        ctx.beginPath();
        ctx.arc(p[0], p[1], box.s * 0.3, 0, 7);
        ctx.fillStyle = C.mag;
        ctx.lineWidth = 5;
        ctx.fill();
        ctx.stroke();
      }
      return !calm;
    },
  };
}
