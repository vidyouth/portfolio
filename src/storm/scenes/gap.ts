/** IntentBridge: two halves of a word with a spark gap. Every answer closes it a little. */
import { jag } from '../bolt';
import { ribbon } from '../bolt';
import { Field } from '../field';
import { C, ease, type Scene } from '../stage';
import type { Setup } from './types';

const ASK: { slot: string; q: string; a: [string, string][] }[] = [
  { slot: 'Task', q: 'What are you writing?', a: [['An email', 'an email'], ['A status report', 'a status report']] },
  { slot: 'Goal', q: 'What should it do?', a: [['Ask for time off', 'to ask for a week off in March'], ['Explain a delay', 'to explain why the launch is two weeks late']] },
  { slot: 'Tone', q: 'How should it sound?', a: [['Direct', 'Keep the tone direct'], ['Warm', 'Keep the tone warm']] },
  { slot: 'Length', q: 'How long?', a: [['Three sentences', 'and stay under three sentences'], ['Half a page', 'and keep it to half a page']] },
];

export default function gap({ stage, root, calm, say }: Setup): Scene {
  const left = new Field([{ text: 'INTENT', paint: [[C.ink, C.yel], [C.yel, C.ink], [C.ink, C.yel], [C.wht, C.ink], [C.ink, C.wht], [C.yel, C.ink]] }], { seed: 4, zig: 0 });
  const right = new Field([{ text: 'BRIDGE', paint: [[C.lil, C.ink], [C.ink, C.lil], [C.mag, C.ink], [C.ink, C.wht], [C.lil, C.ink], [C.ink, C.lil]] }], { seed: 8, zig: 0 });
  const chips = root.querySelector<HTMLElement>('[data-chips]')!;
  const q = root.querySelector<HTMLElement>('[data-q]')!;
  const out = root.querySelector<HTMLElement>('[data-out]')!;
  const got: string[] = [];
  let open = calm ? 1 : 1;
  let arcs: { pts: [number, number][]; w: number }[] = [];
  let age = 1;
  let burst = 0;
  const ask = () => {
    const step = ASK[got.length];
    const [task, goal, tone, length] = got;
    out.textContent = got.length ? `Write ${task} to my manager${goal ? ` ${goal}` : ''}.${tone ? ` ${tone}${length ? ` ${length}` : ''}.` : ''}` : 'help me write something for my boss';
    q.textContent = step ? step.q : 'Nothing left to ask. That is the finished prompt.';
    chips.replaceChildren(...(step ? step.a.map(([label, v]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.onclick = () => { got.push(v); burst = 1; ask(); (chips.querySelector('button') as HTMLElement | null)?.focus({ preventScroll: true }); }; return b; }) : [Object.assign(document.createElement('button'), { type: 'button', textContent: 'Start again', onclick: () => { got.length = 0; ask(); } })]));
    say(`${got.length} of ${ASK.length} gaps closed`);
    stage.wake();
  };
  ask();
  stage.canvas.addEventListener('pointermove', (e) => { const [x, y] = stage.at(e); left.pull = { x: Math.min(1, x * 2), y: 0.5, k: 0.8 }; right.pull = { x: Math.max(0, x * 2 - 1), y, k: 0.8 }; });
  return {
    draw(ctx, w, h, _t, dt) {
      ctx.fillStyle = C.ink;
      ctx.fillRect(0, 0, w, h);
      const goal = 1 - got.length / ASK.length;
      open = calm ? goal : ease(open, goal, 6, dt);
      burst = Math.max(0, burst - dt * 1.4);
      const g = open * w * 0.3;
      const W = (w - g) / 2;
      // Facing edges are cut on a slant, so the halves lock together.
      const cut = Math.min(46, w * 0.03);
      const side = (f: Field, x: number, flip: number) => {
        ctx.save();
        ctx.translate(x, 0);
        f.o.warp = (px, py) => { const u = flip > 0 ? px / W : 1 - px / W; const k = (0.5 - py / h) * cut * 2 * u; const zig = py / h < 0.5 ? 1 : -1; return [px + k + zig * cut * 0.55 * u, py]; };
        f.draw(ctx, W, h);
        ctx.restore();
      };
      side(left, 0, 1);
      side(right, w - W, -1);
      if (open > 0.02) {
        age += dt;
        if (age > (calm ? 1e9 : 0.075) || !arcs.length) {
          age = 0;
          arcs = Array.from({ length: 2 + Math.round(burst * 5) + got.length }, () => { const y = h * (0.12 + Math.random() * 0.76); const k = (0.5 - y / h) * cut * 2 + (y < h / 2 ? cut * 0.55 : -cut * 0.55); return { pts: jag([W + k - 8, y], [w - W + k + 8, h * (0.1 + Math.random() * 0.8)], 0.24, Math.random, 8), w: 4 + Math.random() * 7 + burst * 9 }; });
        }
        arcs.forEach((a, i) => { ctx.beginPath(); ribbon(ctx, a.pts, a.w, a.w * 0.6); ctx.fillStyle = i % 3 === 0 ? C.yel : i % 3 === 1 ? C.wht : C.lil; ctx.fill(); });
      }
      return !calm;
    },
  };
}
