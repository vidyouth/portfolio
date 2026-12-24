/** RectifyCLIP: a tower of type seen by a camera that tilts up, then straightened again. */
import { Field } from '../field';
import type { Pt } from '../bolt';
import { C, ease, type Scene } from '../stage';
import type { Setup } from './types';

/** Accuracy as the study reports it: [tilted, straightened]. */
const MEASURED: Record<string, [string, string]> = { 0: ['0.614', '0.614'], 5: ['0.584', '0.606'], 35: ['0.489', '0.485'] };

export default function tilt({ stage, root, area, calm, say }: Setup): Scene {
  let deg = calm ? 35 : 0;
  let want = 35;
  let straight = false;
  const tower = new Field(
    [
      { text: 'RECTIFY', paint: [[C.ink, C.lil], [C.lil, C.ink]] },
      { text: 'CLIP', paint: [[C.lil, C.ink], [C.ink, C.lil]], h: 1.15 },
      { text: 'RECTIFY', paint: [[C.ink, C.lil], [C.lil, C.ink]] },
      { text: 'CLIP', paint: [[C.lil, C.ink], [C.ink, C.lil]], h: 1.15 },
    ],
    { seed: 9, zig: 0, lean: 0, gap: 5, pad: 0.06 },
  );
  const buttons = [...root.querySelectorAll<HTMLButtonElement>('[data-deg]')];
  const flat = root.querySelector<HTMLButtonElement>('[data-flat]')!;
  const show = () => {
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.deg! === want)));
    flat.setAttribute('aria-pressed', String(straight));
    const [tilted, fixed] = MEASURED[want]!;
    say(want === 0 ? `Straight on: accuracy ${tilted}.` : straight ? `Straightened from ${want}°: accuracy ${fixed}. ${want === 5 ? 'Most of the loss is back.' : 'That is no better. Training on tilted photos works instead.'}` : `Tilted ${want}°: accuracy falls from 0.614 to ${tilted}.`);
    stage.wake();
  };
  buttons.forEach((b) => b.addEventListener('click', () => { want = +b.dataset.deg!; show(); }));
  flat.addEventListener('click', () => { straight = !straight; show(); });
  stage.canvas.addEventListener('pointermove', (e) => { [tower.pull.x, tower.pull.y] = stage.at(e); stage.wake(); });
  show();
  return {
    draw(ctx, w, h, _t, dt) {
      const goal = straight ? 0 : want;
      deg = calm ? goal : ease(deg, goal, 4, dt);
      ctx.fillStyle = C.lil;
      ctx.fillRect(0, 0, w, h);
      const a = area();
      const W = Math.min(a.w * 0.86, h * 1.02);
      const H = h * 0.98;
      const f = H * 0.95;
      const th = (deg * Math.PI) / 180;
      const [s, c] = [Math.sin(th), Math.cos(th)];
      const cast = (u: number, v: number): Pt => { const z = c - v * s; return [u / z, (v * c + s) / z]; };
      const foot = cast(0, 0.5 * (H / f))[1];
      const cx = a.x + a.w / 2;
      // The foot of the tower stays put while the top falls away.
      const base = cast(1, 0.5 * (H / f))[0];
      tower.o.warp = (x, y) => { const [u, v] = cast((x - W / 2) / f, (y - H / 2) / f); return [cx + (u / base) * f, h + ((v - foot) / base) * f + 2]; };
      tower.pull.k = 0.55;
      ctx.lineJoin = 'round';
      // The frame the camera saw, left behind as a dashed line.
      if (deg > 0.3) { ctx.setLineDash([10, 9]); ctx.strokeStyle = C.ink; ctx.lineWidth = 2.5; ctx.strokeRect(cx - W / 2, h - H, W, H + 10); ctx.setLineDash([]); }
      tower.draw(ctx, W, H);
      return Math.abs(deg - goal) > 0.02;
    },
  };
}
