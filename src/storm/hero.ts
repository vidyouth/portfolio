/** A name set as a wall of letters. They make room for the pointer, and flip when lightning passes through them. */
import { drawBolt, strike, type Bolt } from './bolt';
import { Field, type Row } from './field';
import { C, Stage, ease } from './stage';

export interface Wall { hit: (x: number, y: number) => void; stop: () => void }

/** `paint` gives each letter its tile and its colour, as names from the palette. */
export function wall(canvas: HTMLCanvasElement, text: string, paint: [keyof typeof C, keyof typeof C][], still: boolean): Wall {
  const stage = new Stage(canvas);
  const rows: Row[] = [{ text, paint: paint.map(([a, b]) => [C[a], C[b]]) }];
  const field = new Field(rows, { seed: 7, zig: 0, gain: 1.7, lean: 0.34 });
  let bolt: Bolt | null = null;
  let age = 9;
  let idle = 0;
  let aim = { x: 0.62, y: 0.5, k: 0.6 };
  field.pull = { ...aim };
  const hit = (x: number, y: number) => {
    const { w, h } = stage;
    bolt = strike([x + (Math.random() - 0.5) * w * 0.06, -12], [x + (Math.random() - 0.5) * w * 0.05, Math.max(y, h * 0.7)], { rough: 0.16, forks: 6 });
    field.tiles.forEach((t) => (t.flip = 0));
    field.hit(bolt.main, w, h).forEach((t) => (t.flip = 1));
    age = 0;
    stage.wake();
  };
  const move = (e: PointerEvent) => { const [x] = stage.at(e); aim = { x, y: 0.5, k: 1 }; idle = 4; stage.wake(); };
  const host = canvas.parentElement!;
  host.addEventListener('pointermove', move);
  stage.run({
    draw(ctx, w, h, t, dt) {
      idle -= dt;
      if (!still && idle < 0) aim = { x: 0.5 + Math.sin(t * 0.45) * 0.36, y: 0.5, k: 0.6 };
      const p = field.pull;
      field.pull = still ? aim : { x: ease(p.x, aim.x, 5, dt), y: 0.5, k: ease(p.k, aim.k, 3, dt) };
      age += dt;
      if (age > 1.1) field.tiles.forEach((q) => (q.flip = 0));
      field.draw(ctx, w, h);
      if (bolt && age < 0.9) drawBolt(ctx, bolt, { width: Math.max(9, w * 0.011) * Math.min(1, (0.9 - age) / 0.3), fill: C.yel, edgeWidth: 4, grow: still ? 1 : Math.min(1, age / 0.1) });
      return !still;
    },
  });
  return { hit, stop: () => { host.removeEventListener('pointermove', move); stage.stop(); } };
}
