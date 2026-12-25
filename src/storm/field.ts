/**
 * A wall of type that always fills its frame. Letters are tiles: when one grows,
 * its neighbours give way. The seams between rows are jagged, like a strike.
 * Outlines interpolate between the narrowest and widest cut of the typeface, so
 * strokes stay drawn, never stretched.
 */
import glyphs from './glyphs.json';
import { C } from './stage';
import { seeded, type Pt } from './bolt';

interface Glyph {
  /** Contours as flat [narrowX, wideX, y, ...] in a unit box. */
  c: Float32Array[];
  r: [number, number];
}
const cache = new Map<string, Glyph>();
function glyph(ch: string): Glyph {
  if (ch === ' ') return { c: [], r: [0.12, 0.2] };
  const hit = cache.get(ch);
  if (hit) return hit;
  const g = (glyphs as unknown as Record<string, { o: string; a: number[]; b: number[]; r: [number, number] }>)[ch];
  if (!g) throw new Error(`No outline for "${ch}"`);
  const contours: number[][] = [];
  let cur: number[] = [];
  let p = 0;
  let last: number[] = [0, 0, 0];
  let first = last;
  const next = () => {
    const v = [g.a[p]! / 1000, g.b[p]! / 1000, g.a[p + 1]! / 1000];
    p += 2;
    return v;
  };
  // Straight edges are cut into short pieces so they can follow a jagged seam.
  const line = (to: number[]) => {
    const k = Math.max(1, Math.ceil(Math.max(Math.abs(to[1]! - last[1]!), Math.abs(to[2]! - last[2]!)) / 0.09));
    for (let i = 1; i <= k; i++) cur.push(...last.map((v, q) => v + ((to[q]! - v) * i) / k));
    last = to;
  };
  for (const op of g.o) {
    if (op === 'M') { first = last = next(); cur = [...last]; contours.push(cur); }
    else if (op === 'L') line(next());
    else if (op === 'Q') {
      const [a, c, e] = [last, next(), next()];
      for (let i = 1; i <= 7; i++) { const t = i / 7; cur.push(...a.map((v, q) => (1 - t) ** 2 * v + 2 * t * (1 - t) * c[q]! + t * t * e[q]!)); }
      last = e;
    } else if (op === 'Z') line(first);
  }
  const out = { c: contours.map((c) => new Float32Array(c)), r: g.r };
  cache.set(ch, out);
  return out;
}

export interface Row {
  text: string;
  /** Tile and letter colour for each character, repeated if shorter. */
  paint: [string, string][];
  /** Relative height at rest. */
  h?: number;
}
export interface FieldOptions {
  gap?: number;
  pad?: number;
  /** How far a seam wanders, as a share of the row height. */
  zig?: number;
  seed?: number;
  /** Growth of the tile under the pull point. */
  gain?: number;
  /** Slant of the upright seams, as a share of the row height. */
  lean?: number;
  /** Picture shown through tiles whose colour is "cloud:<colour>". */
  cloud?: () => CanvasImageSource | null;
  warp?: Warp;
}
export interface Tile { ch: string; x: number; w: number; row: number; bg: string; fg: string; flip: number; lean0: number; lean1: number }
/** Moves a finished point, for example through a tilted camera. */
export type Warp = (x: number, y: number) => Pt;

export class Field {
  tiles: Tile[] = [];
  private seams: number[][] = [];
  private kinks = 72;
  private tops: number[] = [];
  pull = { x: 0.5, y: 0.5, k: 0 };
  jolt = 0;
  constructor(public rows: Row[], public o: FieldOptions = {}) {
    const rand = seeded(o.seed ?? 7);
    this.rows.forEach((r, i) => [...r.text].forEach((ch, j) => {
      const [bg, fg] = r.paint[j % r.paint.length]!;
      const lean1 = j === r.text.length - 1 ? 0 : (rand() - 0.5) * 2 * (o.lean ?? 0.3) * ('I1!'.includes(ch) || 'I1!'.includes(r.text[j + 1] ?? ' ') ? 0.3 : 1);
      const prev = j ? this.tiles.at(-1)!.lean1 : 0;
      this.tiles.push({ ch, x: 0, w: 0, row: i, bg, fg, flip: 0, lean0: prev, lean1 });
    }));
    // A seam is the height profile of a jagged line, sampled at even steps.
    for (let s = 0; s <= rows.length; s++) {
      const pts: Pt[] = [[0, 0]];
      // Long run, short kickback: the shape of a bolt seen from the side.
      for (let x = 0, up = rand() < 0.5 ? 1 : -1; x < 1000; up = -up) pts.push([(x += up > 0 ? 120 + rand() * 130 : 45 + rand() * 60), up * (45 + rand() * 55)]);
      this.seams.push(Array.from({ length: this.kinks + 1 }, (_, i) => {
        if (s === 0 || s === rows.length) return 0;
        const x = (1000 * i) / this.kinks;
        const j = Math.max(1, pts.findIndex((p) => p[0] >= x));
        const [a, b] = [pts[j - 1]!, pts[j]!];
        return (a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0] || 1)) / 100;
      }));
    }
  }
  seamY(s: number, u: number, H: number) {
    const k = Math.max(0, Math.min(this.kinks - 1e-6, u * this.kinks));
    const i = Math.floor(k);
    const a = this.seams[s]!;
    const z = a[i]! + (a[i + 1]! - a[i]!) * (k - i);
    const amp = (H / this.rows.length) * (this.o.zig ?? 0.28) * (1 + this.jolt * 1.6);
    return this.tops[s]! * H + z * amp;
  }
  /** Works out every tile for this moment. */
  layout() {
    const { pull, rows } = this;
    const gain = (this.o.gain ?? 2.2) * pull.k;
    const base = rows.map((r) => r.h ?? 1);
    const total = base.reduce((a, b) => a + b, 0);
    let acc = 0;
    const heights = base.map((h) => {
      const mid = (acc + h / 2) / total;
      acc += h;
      return h * (1 + gain * 0.55 * Math.exp(-(((mid - pull.y) / 0.2) ** 2)));
    });
    const sum = heights.reduce((a, b) => a + b, 0);
    this.tops = [0];
    heights.forEach((h) => this.tops.push(this.tops.at(-1)! + h / sum));
    rows.forEach((_, r) => {
      const tiles = this.tiles.filter((t) => t.row === r);
      const near = Math.exp(-((((this.tops[r]! + this.tops[r + 1]!) / 2 - pull.y) / 0.3) ** 2));
      const nat = tiles.map((t) => { const g = glyph(t.ch); return 0.22 + (g.r[0] + g.r[1]) / 2.6; });
      const n0 = nat.reduce((a, b) => a + b, 0);
      let c = 0;
      const t0 = (t: Tile) => 'I1!.'.includes(t.ch);
      const ws = nat.map((w, i) => {
        const mid = (c + w / 2) / n0;
        c += w;
        return w * (1 + gain * (t0(tiles[i]!) ? 0.35 : 1) * near * Math.exp(-(((mid - pull.x) / 0.11) ** 2)));
      });
      const n1 = ws.reduce((a, b) => a + b, 0);
      let x = 0;
      tiles.forEach((t, i) => { t.x = x; t.w = ws[i]! / n1; x += t.w; });
    });
  }
  draw(ctx: CanvasRenderingContext2D, W: number, H: number, light = C.wht) {
    if (H < 2) return; // the page sets the name itself
    this.layout();
    const gap = this.o.gap ?? 0;
    const pad = this.o.pad ?? 0.045;
    const warp = this.o.warp;
    const to = (x: number, y: number, first: boolean) => {
      if (warp) [x, y] = warp(x, y);
      if (first) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    };
    for (const t of this.tiles) {
      const h = (this.tops[t.row + 1]! - this.tops[t.row]!) * H;
      const [x0, x1] = [t.x * W, (t.x + t.w) * W];
      const swingL = Math.min(h, W * 0.09);
      const left = (v: number) => x0 + t.lean0 * swingL * (0.5 - v);
      const right = (v: number) => x1 + t.lean1 * swingL * (0.5 - v);
      const steps = 22;
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) { const x = left(0) + ((right(0) - left(0)) * i) / steps; to(x, this.seamY(t.row, x / W, H), !i); }
      for (let i = steps; i >= 0; i--) { const x = left(1) + ((right(1) - left(1)) * i) / steps; to(x, this.seamY(t.row + 1, x / W, H), false); }
      ctx.closePath();
      const lit = t.flip > 0;
      const cloud = !lit && t.bg.startsWith('cloud:') ? this.o.cloud?.() : null;
      ctx.fillStyle = lit ? light : t.bg.replace('cloud:', '');
      ctx.fill();
      if (cloud) { ctx.save(); ctx.clip(); ctx.drawImage(cloud, 0, 0, W, H); ctx.restore(); }
      if (gap) { ctx.strokeStyle = C.ink; ctx.lineWidth = gap; ctx.stroke(); }
      else { ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 0.8; if (!cloud) ctx.stroke(); }
      const g = glyph(t.ch);
      const p = Math.min(x1 - x0, h) * pad + 1.5;
      // A plain bar would fill its tile edge to edge and stop looking like a letter.
      const px = t.ch === 'I' || t.ch === '1' ? Math.max(p, (x1 - x0) * 0.17) : p;
      const ratio = (x1 - x0 - 2 * px) / (h - 2 * p);
      const k = Math.max(0, Math.min(1, (ratio - g.r[0]) / (g.r[1] - g.r[0])));
      ctx.beginPath();
      for (const c of g.c) {
        for (let i = 0; i < c.length; i += 3) {
          const v = c[i + 2]!;
          const [l, r] = [left(v) + px, right(v) - px];
          const x = l + (c[i]! + (c[i + 1]! - c[i]!) * k) * (r - l);
          const [top, bot] = [this.seamY(t.row, x / W, H) + p, this.seamY(t.row + 1, x / W, H) - p];
          to(x, top + v * (bot - top), !i);
        }
        ctx.closePath();
      }
      ctx.fillStyle = lit ? C.ink : t.fg;
      ctx.fill();
    }
  }
  /** Tiles that a line passes through. */
  hit(pts: Pt[], W: number, H: number) {
    const out = new Set<Tile>();
    for (const [x, y] of pts) for (const t of this.tiles) if (x >= t.x * W && x < (t.x + t.w) * W && y >= this.seamY(t.row, x / W, H) && y < this.seamY(t.row + 1, x / W, H)) out.add(t);
    return out;
  }
}
