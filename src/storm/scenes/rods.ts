/** Quill: twelve pages found, four kept. By day the kept ones step forward; in the storm they are struck like rods. */
import { FACE, PLAIN } from '../stage';
import { drawBolt, strike, type Bolt } from '../bolt';
import { Field } from '../field';
import { Clouds } from '../clouds';
import { ease, rgb, type Scene } from '../stage';
import type { Setup } from './types';

export const FOUND = 12;
export const KEPT = 4;

export default function rods({ stage, root, area, calm, say, C, bare }: Setup): Scene {
  const title = new Field([{ text: 'QUILL', paint: [[C.ink, C.lil], [C.lil, C.ink]] }], { seed: 52, zig: 0.3 });
  const clouds = new Clouds(8, rgb(C.ink));
  let score = Array.from({ length: FOUND }, (_, i) => 0.25 + ((i * 37) % 60) / 100);
  let shown = score.slice();
  let kept: number[] = [];
  let bolts: Bolt[] = [];
  let at = 0;
  let clock = calm ? 9 : 0;
  let band = 0;
  let boxes: { x: number; w: number }[] = [];
  let floor = 0;
  let sky = 0;
  const lift = Array.from({ length: FOUND }, () => 0); // by day a kept page is pulled up
  const top = (i: number) => floor - (floor - sky) * (0.3 + shown[i]! * 0.55) - lift[i]! * (floor - sky) * 0.07;
  const pick = () => { kept = score.map((s, i) => [s, i] as const).sort((a, b) => b[0] - a[0]).slice(0, KEPT).map(([, i]) => i).sort((a, b) => a - b); };
  const ask = () => { score = score.map(() => 0.08 + Math.random() * 0.9); pick(); bolts = []; at = 0; clock = calm ? 9 : 0; say(`${FOUND} passages found, ${KEPT} kept, each one cited in the answer.`); stage.wake(); };
  root.querySelector('[data-ask]')!.addEventListener('click', ask);
  pick();
  stage.canvas.addEventListener('pointermove', (e) => { title.pull.x = stage.at(e)[0]; });
  return {
    resize(w, h) {
      band = bare ? 0 : Math.min(h * 0.36, w * 0.46);
      const a = area();
      const pw = (a.w - 32) / FOUND;
      boxes = Array.from({ length: FOUND }, (_, i) => ({ x: a.x + 16 + i * pw, w: pw * 0.8 }));
      floor = h - band;
      sky = 10;
      clouds.size(w * stage.dpr, h * stage.dpr);
      clouds.cell = 8 * stage.dpr;
      bolts = [];
      at = 0;
    },
    draw(ctx, w, h, t, dt) {
      ctx.fillStyle = C.lil;
      ctx.fillRect(0, 0, w, h);
      const img = bare ? null : clouds.render(calm ? 9 : t * 0.7);
      if (img) { ctx.save(); ctx.beginPath(); ctx.rect(0, 0, w, floor * 0.62); ctx.clip(); ctx.drawImage(img, 0, 0, w, h); ctx.restore(); }
      shown = shown.map((s, i) => (calm ? score[i]! : ease(s, score[i]!, 6, dt)));
      if (stage.visible) clock += dt;
      while (at < KEPT && clock > 0.7 + at * 0.28) { const b = boxes[kept[at]!]!; if (!bare) bolts.push(strike([b.x + b.w / 2 + (Math.random() - 0.5) * w * 0.12, -10], [b.x + b.w / 2, top(kept[at]!)], { rough: 0.2, forks: 5 })); at++; }
      for (let i = 0; i < FOUND; i++) { const up = kept.slice(0, at).includes(i) ? 1 : 0; lift[i] = calm ? up : ease(lift[i]!, up, 9, dt); }
      boxes.forEach((b, i) => {
        const y = top(i);
        const lit = kept.slice(0, at).includes(i);
        const H = floor - y + 60;
        ctx.fillStyle = lit ? C.yel : C.wht;
        ctx.strokeStyle = C.ink;
        ctx.lineWidth = Math.min(5, b.w * 0.09);
        ctx.fillRect(b.x, y, b.w, H);
        ctx.strokeRect(b.x, y, b.w, H);
        ctx.fillStyle = C.ink;
        const m = b.w * 0.16;
        const lh = Math.max(6, b.w * 0.13);
        for (let k = 0, yy = y + b.w * (lit ? 1.15 : 0.3); yy < floor; k++, yy += lh * 1.55) ctx.fillRect(b.x + m, yy, (b.w - 2 * m) * (k % 5 === 4 ? 0.5 : 0.82 + ((k * 7 + i * 3) % 4) * 0.06), lh * 0.62);
        if (lit) { ctx.font = `${bare ? 700 : 900} ${b.w * 0.72}px ${bare ? PLAIN : FACE}`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillText(String(kept.indexOf(i) + 1), b.x + b.w / 2, y + b.w * 0.86); ctx.textAlign = 'left'; }
      });
      bolts.forEach((b) => drawBolt(ctx, b, { width: Math.min(15, w * 0.018), fill: C.wht, edgeWidth: 4 }));
      ctx.save();
      ctx.translate(0, h - band);
      title.pull.k = 0.9;
      title.draw(ctx, w, band);
      ctx.restore();
      return !calm;
    },
  };
}
