/** HackForge: a plasma globe with one arc for each of the eight agents. Your hand attracts them. */
import { FACE } from '../stage';
import { jag, ribbon, type Pt } from '../bolt';
import { Clouds } from '../clouds';
import { Field } from '../field';
import { ease, rgb, type Scene } from '../stage';
import type { Setup } from './types';

export const AGENTS = ['Architect', 'Backend', 'Frontend', 'AI engineer', 'Researcher', 'Reviewer', 'QA tester', 'Demo producer'];

export default function globe({ stage, area, calm, say, C, bare }: Setup): Scene {
  const title = new Field([{ text: 'HACKFORGE', paint: [[C.ink, C.mag], [C.mag, C.ink]] }], { seed: 63, zig: 0.4 });
  const clouds = new Clouds(7, rgb(C.mag));
  const aim = AGENTS.map((_, i) => (i / AGENTS.length) * Math.PI * 2 - Math.PI / 2 + Math.PI / 8);
  const angle = aim.slice();
  let hand: Pt | null = null;
  let [cx, cy, R] = [0, 0, 0];
  let band = 0;
  let arcs: Pt[][][] = [];
  let age = 1;
  let near = -1;
  stage.canvas.addEventListener('pointermove', (e) => { const [x, y] = stage.at(e); title.pull.x = x; const p: Pt = [x * stage.w, y * stage.h]; hand = Math.hypot(p[0] - cx, p[1] - cy) < R * 1.25 ? p : null; });
  stage.canvas.addEventListener('pointerleave', () => { hand = null; });
  let dip = 0;
  // The globe presses down into its own name.
  title.o.warp = (x, y) => [x, y + (1 - y / band) * dip * Math.exp(-(((x - cx) / (R * 0.75)) ** 2))];
  return {
    resize(w, h) {
      band = bare ? 0 : Math.min(h * 0.32, w * 0.36);
      const a = area();
      R = Math.min((h - band) * 0.47, a.w * 0.34);
      cx = a.x + a.w / 2;
      cy = Math.max(R + 24, (h - band) / 2);
      dip = Math.max(0, cy + R + 14 - (h - band));
      clouds.size(R * 2 * stage.dpr, R * 2 * stage.dpr);
      clouds.cell = 7 * stage.dpr;
      arcs = [];
    },
    draw(ctx, w, h, t, dt) {
      ctx.fillStyle = C.ink;
      ctx.fillRect(0, 0, w, h);
      ctx.save();
      ctx.translate(0, h - band);
      title.pull.k = 0.8;
      title.draw(ctx, w, band);
      ctx.restore();
      const ha = hand ? Math.atan2(hand[1] - cy, hand[0] - cx) : 0;
      let best = -1;
      let gapTo = 9;
      aim.forEach((a, i) => {
        let goal = a;
        if (hand) { let d = ((ha - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI; if (Math.abs(d) < gapTo) { gapTo = Math.abs(d); best = i; } d *= Math.exp(-((d / 1.1) ** 2)); goal = a + d; }
        angle[i] = calm ? a : ease(angle[i]!, goal, 7, dt);
      });
      if (best !== near) { near = best; say(near >= 0 ? `${AGENTS[near]} takes the task.` : ''); }
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, 7);
      ctx.clip();
      ctx.fillStyle = C.deep;
      ctx.fillRect(cx - R, cy - R, 2 * R, 2 * R);
      const img = clouds.render(calm ? 5 : t);
      if (img) ctx.drawImage(img, cx - R, cy - R, 2 * R, 2 * R);
      ctx.restore();
      age += dt;
      if (age > (calm ? 1e9 : 0.085) || !arcs.length) {
        age = 0;
        arcs = angle.map((a) => {
          const reach = hand ? Math.min(R * 0.97, Math.hypot(hand[0] - cx, hand[1] - cy) + R * 0.2) : R * 0.97;
          const end: Pt = [cx + Math.cos(a) * reach, cy + Math.sin(a) * reach];
          const main = jag([cx, cy], end, 0.15, Math.random, 9);
          const side = [0.35, 0.55, 0.72].map((q) => { const p = main[Math.floor(q * (main.length - 1))]!; const b = a + (Math.random() - 0.5) * 1.5; return jag(p, [p[0] + Math.cos(b) * R * 0.24, p[1] + Math.sin(b) * R * 0.24], 0.2, Math.random, 8); });
          return [main, ...side];
        });
      }
      arcs.forEach((set, i) => {
        const w0 = Math.max(7, R * 0.045) * (i === near ? 1.7 : 1);
        for (const [grow, c] of [[8, C.ink], [0, i === near ? C.yel : i % 2 ? C.wht : C.lil]] as const) set.forEach((pts, k) => { ctx.beginPath(); ribbon(ctx, pts, (k ? w0 * 0.4 : w0) + grow, (k ? 1 : w0 * 0.35) + grow); ctx.fillStyle = c; ctx.fill(); });
      });
      ctx.lineWidth = 6;
      ctx.strokeStyle = C.yel;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, 7);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, R * 0.15, 0, 7);
      ctx.fillStyle = C.yel;
      ctx.fill();
      ctx.lineWidth = 7;
      ctx.strokeStyle = C.ink;
      ctx.stroke();
      const fs = Math.max(13, Math.min(24, R * 0.085));
      ctx.font = `800 ${fs}px ${FACE}`;
      ctx.textBaseline = 'middle';
      AGENTS.forEach((name, i) => {
        const a = aim[i]!;
        const c = Math.cos(a);
        const tw = ctx.measureText(name).width;
        let x = cx + c * (R + 18) + (c > 0.3 ? 0 : c < -0.3 ? -tw - 16 : -tw / 2 - 8);
        x = Math.max(4, Math.min(w - tw - 20, x));
        const y = Math.min(h - band - fs, cy + Math.sin(a) * (R + fs * 1.15));
        ctx.fillStyle = i === near ? C.yel : C.ink;
        ctx.fillRect(x, y - fs * 0.85, tw + 16, fs * 1.7);
        ctx.fillStyle = i === near ? C.ink : C.wht;
        ctx.fillText(name, x + 8, y + 1);
      });
      return !calm;
    },
  };
}
