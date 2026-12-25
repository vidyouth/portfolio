/** Vulnerability triage: finds the faulty line of a C function. By day a reading frame comes down to it; in the storm, a strike. */
import { strike, drawBolt, type Bolt } from '../bolt';
import { Field } from '../field';
import { type Scene } from '../stage';
import type { Setup } from './types';

export default function short({ stage, root, calm, say, C, bare }: Setup): Scene {
  const title = new Field([{ text: 'VULN TRIAGE', paint: [[C.mag, C.ink]] }], { seed: 31, zig: 0.36 });
  const code = root.querySelector<HTMLElement>('.code')!;
  const run = root.querySelector<HTMLButtonElement>('[data-run]')!;
  const patch = root.querySelector<HTMLButtonElement>('[data-patch]')!;
  let bolt: Bolt | null = null;
  let frame: { from: number; to: number; x: number; w: number; h: number } | null = null;
  let grow = 1;
  let band = 0;
  let fired = false;
  const verdict = () => {
    const safe = code.classList.contains('fixed');
    code.classList.toggle('bad', !safe);
    code.classList.toggle('good', safe);
    say(safe ? 'Safe. Long names are refused before the copy.' : 'Vulnerable. CWE-787: line 5 copies more than 16 bytes into a 16-byte buffer.');
  };
  const fire = () => {
    fired = true;
    const line = code.querySelector<HTMLElement>(code.classList.contains('fixed') ? '[data-fix]' : '[data-bug]')!;
    const c = stage.canvas.getBoundingClientRect();
    const b = line.getBoundingClientRect();
    const x = b.left - c.left + Math.min(b.width * 0.8, stage.w * (stage.w < 700 ? 0.8 : 0.5));
    code.classList.remove('bad', 'good');
    const first = code.querySelector('span')!.getBoundingClientRect();
    frame = { from: first.top - c.top, to: b.top - c.top, x: b.left - c.left, w: b.width, h: b.height };
    if (!bare) bolt = strike([Math.min(stage.w * 0.94, x + stage.w * 0.12), band * 0.8], [x, b.top - c.top + b.height * 0.4], { rough: 0.2, forks: 7 });
    grow = calm ? 1 : 0;
    if (calm) verdict();
    stage.wake();
  };
  run.addEventListener('click', fire);
  patch.addEventListener('click', () => {
    const on = code.classList.toggle('fixed');
    patch.setAttribute('aria-pressed', String(on));
    patch.textContent = on ? 'Undo the patch' : 'Patch it';
    fire();
  });
  stage.canvas.addEventListener('pointermove', (e) => { title.pull.x = stage.at(e)[0]; stage.wake(); });
  return {
    resize(w, h) { band = bare ? 0 : Math.min(h * 0.27, w * 0.34); root.style.setProperty('--band', `${band}px`); },
    draw(ctx, w, h, _t, dt) {
      ctx.clearRect(0, 0, w, h);
      title.pull.k = 0.8;
      title.draw(ctx, w, band);
      if (!fired && stage.visible && root.getBoundingClientRect().top < innerHeight * 0.4) setTimeout(fire, 200), (fired = true);
      if (frame) {
        const was = grow;
        grow = Math.min(1, grow + dt / (bare ? 1 : 0.22));
        if (was < 1 && grow === 1) verdict();
        if (bare && grow < 1) {
          // it stops for a moment on every line it reads
          const lines = Math.max(1, Math.round((frame.to - frame.from) / frame.h));
          const at = grow * lines;
          const k = Math.min(1, (at % 1) * 2);
          const y = frame.from + ((Math.floor(at) + k * k * (3 - 2 * k)) / lines) * (frame.to - frame.from);
          ctx.strokeStyle = C.ink;
          ctx.lineWidth = 5;
          ctx.strokeRect(frame.x + 10, y + 2, frame.w - 20, frame.h - 4);
        }
        if (bolt) drawBolt(ctx, bolt, { width: Math.min(24, stage.w * 0.032), fill: code.classList.contains('fixed') ? C.wht : C.yel, grow });
      }
      return !fired || grow < 1;
    },
  };
}
