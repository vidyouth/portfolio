// Elastic: nothing but type. Every name is always on screen; the one you reach stretches and squeezes the rest.
import LETTERS from '../data/letters.json';
import { cards, clamp, mix, still } from '../kit';
import { PROJECTS } from '../projects';
const ROWS = ['VIDYUTH', ...PROJECTS.map((p) => p.name.toUpperCase())];
const FIELD = ['#ff4b1f', '#ffd21f', '#ff4b1f', '#c9f24a', '#ff8fc7', '#ffd21f', '#5b7bff', '#ff4b1f', '#c9f24a'].map((c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)));
const N = 64;

export default function elastic(root) {
  const canvas = document.createElement('canvas'), pen = canvas.getContext('2d'); root.append(canvas);
  const words = cards(root);
  let W = 1, H = 1, d = 1, top = 0, phone = false, bounce = 0, speed = 0, seen = 0;
  // each letter with its place along the row, from 0 to 1
  const rows = ROWS.map((text) => {
    const gap = 0.05, sum = [...text].reduce((n, c) => n + (c === ' ' ? 0.22 : LETTERS[c].w + gap), -gap);
    let x = 0;
    return [...text].flatMap((c) => { if (c === ' ') { x += 0.22; return []; } const l = { r: LETTERS[c].r, x: x / sum, w: LETTERS[c].w / sum }; x += LETTERS[c].w + gap; return [l]; });
  });
  return {
    resize(v) { ({ W, H, top, phone } = v); d = Math.min(v.dpr, 2); canvas.width = W * d; canvas.height = H * d; },
    frame({ p, dt, t, age, mouse }) {
      // a spring that is pushed by moving and rings a little after you stop
      const pull = clamp((p - seen) / Math.max(dt, 0.008), -4, 4); seen = p;
      speed += (pull * 0.16 - bounce) * 95 * dt - speed * 7 * dt; bounce += speed * dt;
      const hit = age < 2.2 ? Math.exp(-age * 2.4) * Math.sin(age * 15) : 0, live = still ? 0 : 1;
      const a = Math.min(ROWS.length - 1, Math.floor(p)), b = Math.min(ROWS.length - 1, a + 1), k = clamp((p - a - 0.35) / 0.3);
      const c = FIELD[a].map((v, i) => Math.round(mix(v, FIELD[b][i], k)));
      root.style.setProperty('--field', `rgb(${c})`);
      pen.setTransform(d, 0, 0, d, 0, 0); pen.fillStyle = `rgb(${c})`; pen.fillRect(0, 0, W, H); pen.fillStyle = '#0d0c0b';
      const pad = phone ? 10 : W * 0.011, gap = phone ? 6 : H * 0.0095, strip = phone ? H * 0.36 : Math.max(150, H * 0.2), room = H - top - pad * 2;
      const open = rows.map((_, i) => Math.max(0, 1 - Math.abs(p - i) * 1.0) ** 1.6), sum = open.reduce((x, y) => x + y, 0);
      const small = phone ? 15 : H * 0.034, left = room - rows.length * small - strip - gap * rows.length;
      const tall = open.map((o) => small + (o / sum) * left), under = open.map((o) => (o / sum) * strip);
      // the lines between rows are curves, so the letters bend together
      const mx = (mouse.x + 1) / 2, my = (mouse.y + 1) / 2, wave = (x, y) => {
        const q = y / H, edge = Math.sin(clamp((y - top) / room) * Math.PI);
        return edge * H * (bounce * 0.3 * Math.sin(x * 5.2 + q * 3) + hit * 0.16 * Math.sin(x * 9 - age * 9) + live * 0.007 * Math.sin(x * 4 + t * 1.1 + q * 5) - live * 0.034 * Math.exp(-(((x - mx) / 0.16) ** 2)) * clamp((my - q) * 7, -1, 1) * Math.exp(-(((q - my) / 0.3) ** 2)));
      };
      let y = top + pad;
      rows.forEach((row, i) => {
        // letters near the pointer take more of the row
        const o = open[i], w = new Float32Array(N + 1); let s = 0;
        const by = y + tall[i] / 2, near = Math.exp(-((by / H - my) ** 2) * 5) * live;
        for (let n = 0; n < N; n++) { const u = (n + 0.5) / N; s += 1 + (0.6 + o * 1.5) * near * Math.exp(-(((u - mx) / 0.13) ** 2)) + (1 - o) * 0.55 * Math.sin(u * 7 + i * 2.1 + t * 0.35 * live + p * 2.6); w[n + 1] = s; }
        const X = (u) => { const q = clamp(u) * N, n = Math.min(N - 1, Math.floor(q)); return pad + ((w[n] + (w[n + 1] - w[n]) * (q - n)) / s) * (W - pad * 2); };
        const y0 = y, y1 = y + tall[i];
        pen.beginPath();
        for (const l of row) for (const r of l.r) {
          for (let n = 0; n < r.length; n += 2) {
            const x = X(l.x + r[n] * l.w), v = y0 + (y1 - y0) * r[n + 1], q = x / W;
            const at = v + mix(wave(q, y0), wave(q, y1), r[n + 1]);
            n ? pen.lineTo(x, at) : pen.moveTo(x, at);
          }
          pen.closePath();
        }
        pen.fill();
        y = y1 + under[i] + gap;
        if (o > 0.5) { const card = words.list[i]; card.style.top = `${y1 + gap}px`; card.style.height = `${under[i]}px`; }
      });
      words.show(p);
    },
    destroy() {},
  };
}
