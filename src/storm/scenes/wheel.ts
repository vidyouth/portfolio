/** HackForge by day: eight agents around one job. It is handed from one to the next, or to the one you point at. */
import { PLAIN, ease, type Scene } from '../stage';
import { AGENTS } from './globe';
import type { Setup } from './types';

const TURN = Math.PI * 2;
const PART = TURN / AGENTS.length;
const HELD = 1.5; // seconds an agent keeps the job

export default function wheel({ stage, area, calm, say, C }: Setup): Scene {
  let [cx, cy, R] = [0, 0, 0];
  let near = -1; // the agent you point at
  let turn = 0; // whose turn it is
  let held = 0;
  let needle = -Math.PI / 2 + PART / 2;
  const out = AGENTS.map(() => 0);
  const mid = (i: number) => -Math.PI / 2 + PART * (i + 0.5);
  stage.canvas.addEventListener('pointermove', (e) => {
    const [x, y] = stage.at(e);
    const [dx, dy] = [x * stage.w - cx, y * stage.h - cy];
    const i = Math.hypot(dx, dy) < R * 1.25 ? Math.floor((((Math.atan2(dy, dx) + Math.PI / 2) % TURN) + TURN) % TURN / PART) : -1;
    if (i === near) return;
    near = i;
    if (i >= 0) { turn = i; held = 0; }
    say(i >= 0 ? `${AGENTS[i]} takes the task.` : '');
    stage.wake();
  });
  stage.canvas.addEventListener('pointerleave', () => { near = -1; say(''); });
  return {
    resize(_w, h) {
      const a = area();
      R = Math.min(h * 0.4, a.w * 0.31);
      cx = a.x + a.w / 2;
      cy = h / 2;
    },
    draw(ctx, w, h, _t, dt) {
      ctx.fillStyle = C.ink;
      ctx.fillRect(0, 0, w, h);
      held += dt;
      if (!calm && near < 0 && held > HELD) { held = 0; turn = (turn + 1) % AGENTS.length; }
      const goal = mid(turn);
      const d = ((((goal - needle + Math.PI) % TURN) + TURN) % TURN) - Math.PI;
      needle = calm ? goal : needle + d * (1 - Math.exp(-dt * 9));
      AGENTS.forEach((_, i) => {
        const k = (out[i] = calm ? Number(i === turn) : ease(out[i]!, Number(i === turn), 9, dt));
        const a = mid(i);
        const [x, y] = [cx + Math.cos(a) * k * R * 0.07, cy + Math.sin(a) * k * R * 0.07];
        ctx.beginPath();
        ctx.arc(x, y, R, a - PART / 2, a + PART / 2);
        ctx.arc(x, y, R * 0.34, a + PART / 2, a - PART / 2, true);
        ctx.closePath();
        ctx.fillStyle = i === turn ? C.mag : i % 2 ? C.lil : C.wht;
        ctx.fill();
        ctx.lineWidth = 5;
        ctx.strokeStyle = C.ink;
        ctx.stroke();
      });
      // the job, and whose hands it is in
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(needle);
      ctx.fillStyle = C.wht;
      ctx.beginPath();
      ctx.arc(0, 0, R * 0.2, 0.5, TURN - 0.5);
      ctx.lineTo(R * 0.31, 0);
      ctx.fill();
      ctx.restore();
      const fs = Math.max(13, Math.min(22, R * 0.085));
      ctx.font = `700 ${fs}px ${PLAIN}`;
      ctx.textBaseline = 'middle';
      AGENTS.forEach((name, i) => {
        const a = mid(i);
        const c = Math.cos(a);
        const tw = ctx.measureText(name).width;
        const r = R * 1.07 + 16;
        const x = Math.max(6, Math.min(w - tw - 6, cx + c * r - (c > 0.3 ? 0 : c < -0.3 ? tw : tw / 2)));
        ctx.fillStyle = i === turn ? C.wht : C.lil;
        ctx.globalAlpha = i === turn ? 1 : 0.72;
        ctx.fillText(name, x, cy + Math.sin(a) * (R * 1.07 + fs * 1.1));
        ctx.globalAlpha = 1;
      });
      return !calm;
    },
  };
}
