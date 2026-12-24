/** LogPulse: static with one lit pixel for every error line, filtered down to the incidents. */
import { Field } from '../field';
import { C, ease, type Scene } from '../stage';
import type { Setup } from './types';

const STEPS = [883778, 52007, 991];
const SAY = ['One lit pixel for each error line. Nobody reads this.', 'Repeats and noise removed: 52,007 clues.', '991 incidents left to look at. Now a person can start.'];
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);

export default function noise({ stage, root, calm, say }: Setup): Scene {
  const title = new Field([{ text: 'LOGPULSE', paint: [[C.ink, C.wht], [C.yel, C.ink], [C.ink, C.yel], [C.wht, C.ink], [C.ink, C.lil], [C.mag, C.ink], [C.ink, C.wht], [C.yel, C.ink]] }], { seed: 21, zig: 0.4 });
  const buttons = [...root.querySelectorAll<HTMLButtonElement>('[data-step]')];
  let step = calm ? 2 : 0;
  let shown = STEPS[step]!;
  let auto = !calm;
  let clock = 0;
  let tick = 0;
  let buf: HTMLCanvasElement | null = null;
  let img: ImageData;
  let px: Uint32Array;
  let stride = 1;
  let band = 0;
  let phase = 0;
  const pick = (i: number) => { step = i; buttons.forEach((b, k) => b.setAttribute('aria-pressed', String(k === i))); say(SAY[i]!); stage.wake(); };
  buttons.forEach((b) => b.addEventListener('click', () => { auto = false; pick(+b.dataset.step!); }));
  stage.canvas.addEventListener('pointermove', (e) => { title.pull.x = stage.at(e)[0]; stage.wake(); });
  pick(step);
  const paint = () => {
    const n = px.length;
    px.fill(0xff100a0b);
    const lit = Math.round(shown);
    // Walking the grid by a step that shares no factor with its size visits every pixel once.
    const big = shown < 3000;
    let at = phase % n;
    const W = img.width;
    for (let i = 0; i < lit; i++) {
      at += stride;
      if (at >= n) at -= n;
      const c = i < 991 ? 0xff00e6ff : i % 9 === 0 ? 0xffffa2b9 : 0xffffffff;
      px[at] = c;
      if (big && i < 991) for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const q = at + x + y * W; if (q < n) px[q] = i % 11 ? 0xff00e6ff : 0xff932eff; }
    }
    buf!.getContext('2d')!.putImageData(img, 0, 0);
  };
  return {
    resize(w, h) {
      band = Math.min(h * 0.34, w * 0.4);
      const H = h - band * 0.9;
      const s = Math.sqrt(1.28e6 / (w * H));
      buf = Object.assign(document.createElement('canvas'), { width: Math.round(w * s), height: Math.round(H * s) });
      img = buf.getContext('2d')!.createImageData(buf.width, buf.height);
      px = new Uint32Array(img.data.buffer);
      stride = Math.floor(px.length * 0.6180339) | 1;
      while (gcd(stride, px.length) > 1) stride += 2;
      paint();
    },
    draw(ctx, w, h, _t, dt) {
      if (auto && stage.visible) { clock += dt; if (clock > 2.4 && step < 2) { clock = 0; pick(step + 1); if (step === 2) auto = false; } }
      const goal = STEPS[step]!;
      const prev = shown;
      shown = calm ? goal : Math.exp(ease(Math.log(shown), Math.log(goal), 5, dt));
      if (Math.abs(shown - goal) < goal * 0.004) shown = goal;
      tick += dt;
      if (tick > 0.07 && (shown !== prev || shown > 5000)) { tick = 0; if (shown > 5000 && !calm) phase += 7919; paint(); }
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = C.ink;
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(buf!, 0, 0, w, h - band * 0.9);
      ctx.save();
      ctx.translate(0, h - band);
      title.pull.k = 0.8;
      title.draw(ctx, w, band);
      ctx.restore();
      return auto || shown !== goal || (shown > 5000 && !calm);
    },
  };
}
