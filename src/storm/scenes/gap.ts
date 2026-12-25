/** IntentBridge: two halves of a word with a gap. Every answer closes it a little: by day it lays a plank across, in the storm sparks jump it. */
import { jag } from '../bolt';
import { ribbon } from '../bolt';
import { Field } from '../field';
import { ease, type Scene } from '../stage';
import type { Setup } from './types';

const ASK: { slot: string; q: string; a: [string, string][] }[] = [
  { slot: 'Task', q: 'What are you writing?', a: [['An email', 'an email'], ['A status report', 'a status report']] },
  { slot: 'Goal', q: 'What should it do?', a: [['Ask for time off', 'to ask for a week off in March'], ['Explain a delay', 'to explain why the launch is two weeks late']] },
  { slot: 'Tone', q: 'How should it sound?', a: [['Direct', 'Keep the tone direct'], ['Warm', 'Keep the tone warm']] },
  { slot: 'Length', q: 'How long?', a: [['Three sentences', 'and stay under three sentences'], ['Half a page', 'and keep it to half a page']] },
];

export default function gap({ stage, root, calm, say, C, bare }: Setup): Scene {
  // Two halves in two colours, so the gap is between two different charges.
  const half = (a: string, b: string, colour: string, seed: number) => new Field([{ text: a, paint: [[colour, C.ink]] }, { text: b, paint: [[C.ink, colour]] }], { seed, zig: bare ? 0 : 0.2 });
  const left = half('INT', 'ENT', C.yel, 4);
  const right = half('BRI', 'DGE', C.lil, 8);
  const chips = root.querySelector<HTMLElement>('[data-chips]')!;
  const q = root.querySelector<HTMLElement>('[data-q]')!;
  const out = root.querySelector<HTMLElement>('[data-out]')!;
  const got: string[] = [];
  let open = calm ? 1 : 1;
  let arcs: { pts: [number, number][]; w: number }[] = [];
  let age = 1;
  let burst = 0;
  const laid = ASK.map(() => 0); // how far each plank reaches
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
  stage.canvas.addEventListener('pointermove', (e) => { const [x, y] = stage.at(e); left.pull = { x: Math.min(1, x * 2), y, k: 0.8 }; right.pull = { x: Math.max(0, x * 2 - 1), y, k: 0.8 }; });
  return {
    draw(ctx, w, h, _t, dt) {
      ctx.fillStyle = C.ink;
      ctx.fillRect(0, 0, w, h);
      const goal = 1 - got.length / ASK.length;
      open = calm ? goal : ease(open, goal, 6, dt);
      burst = Math.max(0, burst - dt * 1.4);
      const g = bare ? w * (0.1 + open * 0.12) : open * w * 0.2;
      const W = (w - g) / 2;
      // Facing edges are cut on a slant, so the halves lock together.
      const cut = Math.min(110, w * 0.07);
      const side = (f: Field, x: number, flip: number) => {
        ctx.save();
        ctx.translate(x, 0);
        f.o.warp = (px, py) => { const u = flip > 0 ? px / W : 1 - px / W; const k = (0.5 - py / h) * cut * 2 * u; return [px + k, py]; };
        f.draw(ctx, W, h);
        ctx.restore();
      };
      side(left, 0, 1);
      side(right, w - W, -1);
      if (bare) {
        // four planks, one for each answer
        const step = h / ASK.length;
        const t = step * 0.42;
        laid.forEach((was, i) => {
          const full = i < got.length ? 1 : 0;
          const k = (laid[i] = calm ? full : ease(was, full, 7, dt));
          const y = step * (i + 0.5);
          const edge = (yy: number) => (0.5 - yy / h) * cut * 2;
          const [a, b] = [y - t / 2, y + t / 2];
          const [l0, l1] = [W + edge(a), W + edge(b)];
          if (k < 0.98) {
            ctx.strokeStyle = C.lil;
            ctx.lineWidth = 2;
            ctx.setLineDash([7, 7]);
            ctx.beginPath();
            ctx.moveTo(l0, a); ctx.lineTo(l0 + g, a);
            ctx.moveTo(l1, b); ctx.lineTo(l1 + g, b);
            ctx.stroke();
            ctx.setLineDash([]);
          }
          if (k < 0.004) return;
          ctx.fillStyle = C.wht;
          ctx.beginPath();
          ctx.moveTo(l0 - 1, a); ctx.lineTo(l0 + (g + 2) * k, a); ctx.lineTo(l1 + (g + 2) * k, b); ctx.lineTo(l1 - 1, b);
          ctx.fill();
        });
        return !calm;
      }
      if (open > 0.02) {
        age += dt;
        if (age > (calm ? 1e9 : 0.075) || !arcs.length) {
          age = 0;
          arcs = Array.from({ length: 4 + Math.round(burst * 5) + got.length }, () => { const y = h * (0.12 + Math.random() * 0.76); const k = (0.5 - y / h) * cut * 2; return { pts: jag([W + k - 8, y], [w - W + k + 8, Math.min(h, Math.max(0, y + (Math.random() - 0.5) * h * 0.25))], 0.24, Math.random, 8), w: 9 + Math.random() * 12 + burst * 12 }; });
        }
        arcs.forEach((a, i) => { ctx.beginPath(); ribbon(ctx, a.pts, a.w, a.w * 0.6); ctx.fillStyle = i % 3 === 0 ? C.yel : i % 3 === 1 ? C.wht : C.lil; ctx.fill(); });
      }
      return !calm;
    },
  };
}
