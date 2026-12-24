/** The opening wall. The middle line is itself shaped like a bolt; clicking calls down another. */
import { drawBolt, strike, type Bolt, type Pt } from './bolt';
import { Clouds } from './clouds';
import { Field, type Row } from './field';
import { C, Stage, calm, ease } from './stage';

const cy = `cloud:${C.yel}`;
const cl = `cloud:${C.lil}`;
const P = (s: string): [string, string][] => s.split(' ').map((q) => ({ y: [C.yel, C.ink], k: [C.ink, C.yel], l: [C.lil, C.ink], n: [C.ink, C.lil], w: [C.ink, C.wht], h: [C.wht, C.ink], m: [C.mag, C.ink], r: [C.ink, C.mag], c: [cy, C.ink], d: [cl, C.ink] })[q] as [string, string]);

// The name takes most of the height and stays flat, so it reads at a glance. The rest is quieter.
const WIDE: Row[] = [
  { text: 'VIDYUTH', paint: P('y k y l y w y'), h: 2.3 },
  { text: 'MEANS LIGHTNING', paint: P('k'), h: 0.8 },
];
const TALL: Row[] = [
  { text: 'VID', paint: P('y k y'), h: 1.5 },
  { text: 'YUTH', paint: P('l y w y'), h: 1.5 },
  { text: 'MEANS', paint: P('k'), h: 0.6 },
  { text: 'LIGHTNING', paint: P('n'), h: 0.7 },
];

export function wall(canvas: HTMLCanvasElement, rows?: { wide: Row[]; tall: Row[] }) {
  const stage = new Stage(canvas);
  const still = calm();
  const clouds = new Clouds(7);
  let field: Field;
  let bolt: Bolt | null = null;
  let age = 9;
  let idle = 2.2;
  let aim = { x: 0.62, y: 0.3, k: 0.75 };
  const hit = (x: number, y: number) => {
    const { w, h } = stage;
    bolt = strike([Math.min(w * 0.98, Math.max(w * 0.02, x + (Math.random() - 0.5) * w * 0.12)), -12], [x, y], { rough: 0.14, forks: 6 });
    field.tiles.forEach((t) => (t.flip = 0));
    field.hit(bolt.main, w, h).forEach((t) => (t.flip = 1));
    clouds.flash = { x: x / w, y: y / h, power: 1 };
    field.jolt = still ? 0 : 1;
    age = 0;
    stage.wake();
  };
  // Left alone, lightning comes down between two letters, so the words stay readable.
  const between = (): Pt => {
    const row = field.tiles.filter((t) => t.row === 0);
    const near = row.slice(1).reduce((a, b) => (Math.abs(b.x - aim.x) < Math.abs(a.x - aim.x) ? b : a));
    return [near.x * stage.w, field.seamY(1, near.x, stage.h) + stage.h * 0.03];
  };
  canvas.addEventListener('pointermove', (e) => { const [x, y] = stage.at(e); aim = { x, y, k: 1 }; idle = 6; stage.wake(); });
  canvas.addEventListener('click', (e) => { const [x, y] = stage.at(e); idle = 6; hit(x * stage.w, y * stage.h); });
  stage.run({
    resize(w, h) {
      const tall = w < h * 0.95;
      field = new Field((tall ? rows?.tall ?? TALL : rows?.wide ?? WIDE).map((r) => ({ ...r })), { seed: 7, zig: tall ? 0.24 : 0.2, cloud: () => clouds.canvas, gain: tall ? 1.3 : 1.9 });
      field.pull = { ...aim };
      clouds.cell = 7 * stage.dpr;
      clouds.size(w * stage.dpr, h * stage.dpr);
      if (still) bolt = null;
    },
    draw(ctx, w, h, t, dt) {
      idle -= dt;
      // Left alone, the wall keeps drifting and is struck once every few seconds.
      if (!still && idle < 0) { aim = { x: 0.5 + Math.sin(t * 0.5) * 0.36, y: 0.42 + Math.sin(t * 0.37 + 1) * 0.3, k: 0.8 }; if (age > 5.5) hit(...between()); }
      const p = field.pull;
      field.pull = still ? aim : { x: ease(p.x, aim.x, 5, dt), y: ease(p.y, aim.y, 5, dt), k: ease(p.k, aim.k, 3, dt) };
      field.jolt = ease(field.jolt, 0, 6, dt);
      clouds.flash.power = ease(clouds.flash.power, 0, 2.4, dt);
      age += dt;
      if (age > 1.5) field.tiles.forEach((q) => (q.flip = 0));
      clouds.render(still ? 3 : t * 0.6);
      field.draw(ctx, w, h);
      if (bolt && age < 1.5) drawBolt(ctx, bolt, { width: Math.max(12, w * 0.016) * (age > 1.1 ? 1 - (age - 1.1) / 0.4 : 1), fill: C.wht, edgeWidth: 5, grow: still ? 1 : Math.min(1, age / 0.12) });
      return !still;
    },
  });
}
/** One line of letters across the full width, used to lead into the next project. */
export function strip(canvas: HTMLCanvasElement, text: string) {
  const stage = new Stage(canvas);
  const colours = P('y l w k m y n h k l r');
  const field = new Field([{ text, paint: colours }], { seed: text.length * 7, zig: 0.3 });
  let aim = 0.5;
  const host = canvas.parentElement!;
  host.addEventListener('pointermove', (e) => { aim = stage.at(e)[0]; stage.wake(); });
  stage.run({ draw(ctx, w, h, _t, dt) { field.pull = { x: ease(field.pull.x, aim, 7, dt), y: 0.5, k: 0.9 }; field.draw(ctx, w, h); return Math.abs(field.pull.x - aim) > 0.002; } });
}
export const BYE = {
  wide: [{ text: 'STRIKE', paint: P('k y m k l w'), h: 1.2 }, { text: 'UP A', paint: P('y n y m'), h: 0.8 }, { text: 'CHAT', paint: P('l k y r'), h: 1.2 }] as Row[],
  tall: [{ text: 'STRIKE', paint: P('k y m k l w') }, { text: 'UP A', paint: P('y n y m'), h: 0.8 }, { text: 'CHAT', paint: P('l k y r') }] as Row[],
};
