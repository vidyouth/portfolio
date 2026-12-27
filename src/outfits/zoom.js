// Zoom: flat posters, and each of them has the next one inside. Scrolling goes in, through a dot, a window, a lens or a
// door. Every poster is drawn again for the size of the screen, so it is sharp however close you come.
import { clamp, mix } from './kit';

const P = '#f1eee7',
  I = '#20201e',
  T = '#b94b32',
  S = '#a7a69b',
  D = '#d8d0c1';
const TAU = Math.PI * 2;
const FACE = 'Heros, Arial, sans-serif';

/* ---- drawing ---- */
const disc = (c, x, y, r, fill) => {
  c.fillStyle = fill;
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fill();
};
const box = (c, x, y, w, h, fill) => {
  c.fillStyle = fill;
  c.fillRect(x, y, w, h);
};
const line = (c, points, width, stroke) => {
  c.strokeStyle = stroke;
  c.lineWidth = width;
  c.beginPath();
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.stroke();
};
const type = (c, text, x, y, size, fill, weight = 700) => {
  c.font = `${weight} ${size}px ${FACE}`;
  if ('letterSpacing' in c) c.letterSpacing = `${(-0.055 * size).toFixed(2)}px`;
  c.fillStyle = fill;
  c.fillText(text, x, y);
};
const wide = (c, text) => {
  c.font = `700 100px ${FACE}`;
  if ('letterSpacing' in c) c.letterSpacing = '-5.5px';
  return c.measureText(text).width / 100;
};
/** The title of a poster: a few short lines at the foot of it, as large as fits. */
function title(c, v, lines, inks, share = v.phone ? 0.9 : 0.58) {
  const size = Math.min((v.W * share) / Math.max(...lines.map((l) => wide(c, l))), v.H * (v.phone ? 0.115 : 0.235)),
    foot = v.phone ? v.H * 0.645 : v.H * 0.925;
  lines.forEach((text, i) => type(c, text, v.pad - size * 0.05, foot - (lines.length - 1 - i) * size * 0.86, size, inks[i % inks.length]));
}

/* ---- the eye of a poster: where the next one is ---- */
/** `path` draws its outline, `at` is its middle and `s` how large the next poster is in it, so that it fits inside. */
const round = (v, x, y, r) => ({ at: [x, y], s: (2 * r) / Math.hypot(v.W, v.H), path: (c) => c.arc(x, y, r, 0, TAU) });
const oval = (v, x, y, a, b) => ({ at: [x, y], s: 2 / Math.hypot(v.W / a, v.H / b), path: (c) => c.ellipse(x, y, a, b, 0, 0, TAU) });
const square = (v, x, y, w, h) => ({ at: [x + w / 2, y + h / 2], s: Math.min(w / v.W, h / v.H), path: (c) => c.rect(x, y, w, h) });

/* ---- the posters ----
   Each has a paper, `eye(v)` and `draw(c, v, eye)`. `v` is the screen: W, H, phone, pad, top (the running head), t (seconds)
   and mx, my (the pointer, from -0.5 to 0.5). A screen that stands up has the picture above and the words below. */
const SCENES = {
  // the name, and the dot on its i
  cover: {
    paper: P,
    set(c, v) {
      const lines = v.phone ? ['vı', 'dy', 'uth'] : ['vıdyuth'],
        size = v.phone ? Math.min((v.W * 0.94) / wide(c, 'uth'), (v.H * 0.975 - v.top - (v.W > 700 ? 250 : 195)) / 2.8) : Math.min((v.W - v.pad * 1.4) / wide(c, lines[0]), v.H * 0.8),
        foot = v.phone ? v.top + v.H * 0.025 + size * 1.14 : v.H * 0.94 - size * 0.215,
        stem = v.pad * 0.6 + size * (wide(c, 'v') + (wide(c, 'vı') - wide(c, 'v')) / 2 - 0.005),
        r = v.phone ? size * 0.29 : Math.min(size * 0.36, (foot - size * 0.56 - v.top) * 0.47);
      return { lines, size, foot, x: v.pad * 0.6, stem, r, y: foot - size * 0.56 - r };
    },
    eye(v, c) {
      const q = this.set(c, v);
      return round(v, q.stem, q.y, q.r);
    },
    draw(c, v) {
      const q = this.set(c, v);
      q.lines.forEach((text, i) => type(c, text, q.x, q.foot + i * q.size * 0.83, q.size, I));
      disc(c, q.stem, q.y, q.r + Math.max(5, q.r * 0.06), T);
    },
  },
  // one partner, the people they bring in, and the people those bring in
  referrai: {
    paper: T,
    set: (v) => (v.phone ? { x: v.W * 0.3, y: v.H * 0.27, r: v.W * 0.22, w: v.W * 0.62, h: v.H * 0.3 } : { x: v.W * 0.55, y: v.top + (v.H - v.top) * 0.35, r: v.H * 0.19, w: v.W * 0.4, h: v.H * 0.52 }),
    eye(v) {
      const q = this.set(v);
      return round(v, q.x + v.mx * 10, q.y + v.my * 10, q.r);
    },
    draw(c, v, eye) {
      const q = this.set(v),
        [x, y] = eye.at,
        u = q.h / 9;
      for (let k = 0; k < 3; k++) {
        const mx = q.x + q.w * 0.58,
          my = q.y + (k - 1) * q.h * 0.36;
        line(c, [[x, y], [mx, my]], u * 0.36, P);
        for (let j = 0; j < 3; j++) {
          const lx = q.x + q.w * 0.97,
            ly = my + (j - 1) * q.h * 0.115;
          line(c, [[mx, my], [lx, ly]], u * 0.09, I);
          disc(c, lx, ly, u * 0.24, I);
          // a sale comes in, and its commission goes back to the partner
          const s = (v.t * 0.24 + k * 0.37 + j * 0.61) % 1;
          if (s < 0.42) disc(c, mix(lx, mx, s / 0.42), mix(ly, my, s / 0.42), u * 0.16, P);
          else if (s < 0.9) disc(c, mix(mx, x, (s - 0.42) / 0.48), mix(my, y, (s - 0.42) / 0.48), u * 0.3, I);
        }
        disc(c, mx, my, u * 0.78, k === 1 ? P : I);
      }
      disc(c, x, y, q.r + q.r * 0.13, I);
      title(c, v, ['Referr', 'AI'], [P, I]);
    },
  },
  // a facade photographed from the street. The nearer you look, the straighter it gets
  rectifyclip: {
    paper: D,
    set(v) {
      const w = v.phone ? v.W * 0.8 : Math.min(v.W * 0.4, v.H * 0.72),
        h = v.phone ? v.H * 0.33 : v.H * 0.54,
        x = v.phone ? v.W * 0.1 : v.W * 0.965 - w,
        y = v.top + (v.phone ? v.H * 0.02 : v.H * 0.055),
        tilt = (0.16 + v.mx * 0.3 + 0.03 * Math.sin(v.t * 0.7)) * (1 - v.near),
        at = (a, b) => {
          const k = 1 - Math.abs(tilt) * 1.5 * (1 - b); // narrower as it rises
          return [x + w / 2 + (a - 0.5) * w * k + tilt * w * 0.3 * (1 - b), y + h * b];
        };
      return { x, y, w, h, at };
    },
    pane: (i, j) => [0.055 + i * 0.305, 0.05 + j * 0.232, 0.335 + i * 0.305, 0.235 + j * 0.232],
    eye(v) {
      const { at } = this.set(v),
        [a, b, c, d] = this.pane(1, 1),
        q = [at(a, b), at(c, b), at(c, d), at(a, d)],
        l = Math.max(q[0][0], q[3][0]),
        r = Math.min(q[1][0], q[2][0]),
        e = square(v, l, q[0][1], r - l, q[3][1] - q[0][1]);
      return { ...e, path: (c) => q.forEach(([x, y], n) => (n ? c.lineTo(x, y) : c.moveTo(x, y))) };
    },
    draw(c, v) {
      const q = this.set(v),
        quad = (a, b, d, e, fill) => {
          c.fillStyle = fill;
          c.beginPath();
          [q.at(a, b), q.at(d, b), q.at(d, e), q.at(a, e)].forEach(([x, y], n) => (n ? c.lineTo(x, y) : c.moveTo(x, y)));
          c.fill();
        };
      quad(0, 0, 1, 1, I); // the pane with the next poster stays dark, or a light line shows around it
      for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) if (i !== 1 || j !== 1) quad(...this.pane(i, j), (i + j * 2) % 5 === 4 ? T : P);
      // what it should be
      c.setLineDash([7, 7]);
      c.strokeStyle = I;
      c.lineWidth = 1.5;
      c.strokeRect(q.x, q.y, q.w, q.h);
      c.setLineDash([]);
      title(c, v, ['Rectify', 'CLIP'], [I, T], v.phone ? 0.9 : 0.48);
    },
  },
  // millions of quiet lines and the one that matters
  logpulse: {
    paper: I,
    set: (v) => (v.phone ? { y: v.H * 0.27, h: v.H * 0.36, x: v.W * 0.52, w: v.W * 0.27, n: 44 } : { y: v.top + (v.H - v.top) * 0.34, h: v.H * 0.52, x: v.W * 0.66, w: v.W * 0.13, n: 120 }),
    eye(v) {
      const q = this.set(v);
      return square(v, q.x, q.y - q.h / 2, q.w, q.h);
    },
    draw(c, v) {
      const q = this.set(v),
        gap = v.W / q.n;
      for (let i = 0; i < q.n; i++) {
        const x = (i + 0.5) * gap,
          off = Math.max(0, q.x - x, x - q.x - q.w) / v.W,
          rise = Math.exp(-((off * 26) ** 2)),
          wave = 0.5 + 0.5 * Math.sin(i * 0.9 + v.t * 2.2) * Math.sin(i * 0.23 - v.t * 0.8),
          near = Math.exp(-(((x / v.W - 0.5 - v.mx) * 14) ** 2)) * v.hand,
          h = q.h * (0.05 + 0.13 * wave + 0.2 * near + 0.72 * rise);
        if (off > 0) box(c, x - gap * 0.27, q.y - h / 2, gap * 0.54, h, rise > 0.12 ? T : P);
      }
      box(c, q.x - gap * 0.5, q.y - q.h / 2 - gap * 0.5, q.w + gap, q.h + gap, T);
      title(c, v, ['Log', 'Pulse'], [P, P]);
    },
  },
  // code, one flagged line, and a closer look
  'vuln-triage': {
    paper: S,
    set: (v) => (v.phone ? { x: v.W * 0.62, y: v.H * 0.27, r: v.W * 0.29, line: v.H * 0.0235 } : { x: v.W * 0.72, y: v.top + (v.H - v.top) * 0.35, r: v.H * 0.23, line: v.H * 0.0345 }),
    eye(v) {
      const q = this.set(v);
      return round(v, q.x + v.mx * v.W * 0.06 * (1 - v.near), q.y + v.my * v.H * 0.08 * (1 - v.near), q.r);
    },
    draw(c, v, eye) {
      const q = this.set(v),
        [x, y] = eye.at,
        steps = [0, 1, 2, 2, 3, 2, 1, 1, 0],
        flagged = 7;
      for (let i = 0; i < (v.phone ? 14 : 11); i++) {
        if (i % 9 === 8) continue;
        const w = (0.16 + (((i * 7919) % 97) / 97) * 0.36) * v.W * (v.phone ? 1.4 : 1);
        box(c, v.pad + steps[i % 9] * q.line * 1.5, v.top + q.line * (1.2 + i * 1.1), i === flagged ? v.W : w, q.line * 0.5, i === flagged ? T : I);
      }
      const k = Math.SQRT1_2,
        up = v.phone ? 1 : -1; // the handle goes where there are no words
      line(c, [[x + q.r * k, y + q.r * k * up], [x + q.r * 1.9, y + q.r * 1.9 * up]], q.r * 0.24, I);
      disc(c, x, y, q.r * 1.1, I);
      title(c, v, ['Vulnerability', 'triage'], [I, P], v.phone ? 0.9 : 0.55);
    },
  },
  // a span between what was asked and what was meant
  intentbridge: {
    paper: T,
    set: (v) => (v.phone ? { x: v.W * 0.66, y: v.H * 0.2, r: v.W * 0.2, deck: v.H * 0.43, a: 0.2, b: 0.8, up: v.H * 0.28 } : { x: v.W * 0.71, y: v.top + (v.H - v.top) * 0.27, r: v.H * 0.2, deck: v.H * 0.6, a: 0.52, b: 0.9, up: v.H * 0.42 }),
    eye(v) {
      const q = this.set(v);
      return round(v, q.x + v.mx * 24 * (1 - v.near), q.y + v.my * 14 * (1 - v.near), q.r);
    },
    draw(c, v, eye) {
      const q = this.set(v),
        [ax, bx] = [q.a * v.W, q.b * v.W],
        top = q.deck - q.up,
        mid = (ax + bx) / 2,
        half = (bx - ax) / 2,
        cable = (x) => q.deck - q.up * 0.1 - q.up * 0.84 * ((x - mid) / half) ** 2,
        n = v.phone ? 22 : 40;
      disc(c, ...eye.at, q.r, P);
      for (let i = 1; i < n; i++) line(c, [[ax + (i / n) * half * 2, cable(ax + (i / n) * half * 2)], [ax + (i / n) * half * 2, q.deck]], 1.6, I);
      for (let i = 1; i < 15; i++) {
        line(c, [[ax, top + 6], [ax - (i / 14) * half * 1.05, q.deck]], 1.6, I);
        line(c, [[bx, top + 6], [bx + (i / 14) * half * 1.05, q.deck]], 1.6, I);
      }
      line(c, Array.from({ length: 41 }, (_, i) => [ax + (i / 40) * half * 2, cable(ax + (i / 40) * half * 2)]), q.up * 0.026, I);
      const m = q.up * 0.07;
      box(c, ax - m / 2, top, m, q.up * 1.16, I);
      box(c, bx - m / 2, top, m, q.up * 1.16, I);
      box(c, -v.W, q.deck, v.W * 3, m * 0.72, I);
      // what crosses it
      for (let i = 0; i < 4; i++) {
        const s = ((v.t * 0.045 + i * 0.27) % 1) * 1.1 - 0.05;
        box(c, s * v.W, q.deck - m * 0.75, m * 0.75, m * 0.75, i === 1 ? P : I);
      }
      title(c, v, ['Intent', 'Bridge'], [P, I]);
    },
  },
  // a plan drawn as polygons, checked against the rules
  'floorplan-rlvr': {
    paper: P,
    set(v) {
      const w = v.phone ? v.W * 0.88 : v.W * 0.47,
        h = v.phone ? v.H * 0.325 : v.H * 0.52;
      return { x: v.phone ? v.W * 0.06 : v.W * 0.5, y: v.top + v.H * (v.phone ? 0.035 : 0.07), w, h, m: Math.min(w, h) * 0.035 };
    },
    eye(v) {
      const q = this.set(v);
      return square(v, q.x + q.w * 0.42, q.y + q.h * 0.4, q.w * 0.58 - q.m / 2, q.h * 0.6 - q.m / 2);
    },
    draw(c, v) {
      const q = this.set(v),
        at = (a, b) => [q.x + a * q.w, q.y + b * q.h],
        wall = (...points) => line(c, points.map((p) => at(...p)), q.m, I),
        grid = q.w / 18;
      for (let i = -4; i < 24; i++) line(c, [[q.x + i * grid, v.top - v.H], [q.x + i * grid, q.y + q.h + grid * 1.5]], 0.7, S);
      for (let i = -8; i * grid < q.h + grid * 1.5; i++) line(c, [[q.x - grid * 4, q.y + i * grid], [v.W * 2, q.y + i * grid]], 0.7, S);
      box(c, q.x, q.y, q.w, q.h, P);
      box(c, ...at(0, 0), q.w * 0.42, q.h * 0.4, D);
      box(c, ...at(0.42, 0.4), q.w * 0.58, q.h * 0.6, T);
      c.lineCap = 'square';
      wall([0, 0], [1, 0], [1, 1], [0.42, 1], [0.42, 0.62]);
      wall([0.26, 1], [0, 1], [0, 0]);
      wall([0, 0.4], [0.16, 0.4]);
      wall([0.3, 0.4], [0.62, 0.4]);
      wall([0.8, 0.4], [1, 0.4]);
      wall([0.42, 0], [0.42, 0.18]);
      wall([0.7, 0], [0.7, 0.4]);
      c.lineCap = 'butt';
      // the doors swing with the pointer
      const door = (a, b, r, from, by) => {
        const [x, y] = at(a, b),
          turn = from + by * (0.75 + 0.25 * Math.sin(v.t * 0.8) + v.mx * 0.4);
        line(c, [[x, y], [x + Math.cos(turn) * r, y + Math.sin(turn) * r]], q.m * 0.45, I);
        c.lineWidth = 1.3;
        c.beginPath();
        c.arc(x, y, r, Math.min(from, turn), Math.max(from, turn));
        c.stroke();
      };
      door(0.3, 0.4, q.w * 0.14, Math.PI, 1.4);
      door(0.62, 0.4, q.w * 0.18, 0, -1.4);
      door(0.42, 1, q.w * 0.16, Math.PI, 1.4);
      title(c, v, ['Floor', 'plans'], [I, T], v.phone ? 0.9 : 0.42);
    },
  },
  // the first letter is the lens you read through
  quill: {
    paper: D,
    set(v) {
      return v.phone ? { x: v.W * 0.48, y: v.H * 0.265, a: v.W * 0.34, b: v.H * 0.17 } : { x: v.W * 0.74, y: v.top + (v.H - v.top) * 0.36, a: v.H * 0.28, b: v.H * 0.28 };
    },
    eye(v) {
      const q = this.set(v);
      return oval(v, q.x, q.y, q.a * 0.7, q.b * 0.72);
    },
    draw(c, v) {
      const q = this.set(v),
        gap = v.H * 0.034;
      // the passages, and the three an answer came from
      for (let i = 0; i < 16; i++) {
        const y = v.top + gap * (1.2 + i),
          cited = i === 3 || i === 8 || i === 12,
          w = (i % 6 === 5 ? 0.18 : 0.33 + ((i * 37) % 11) / 130) * v.W;
        if (v.phone && (i + 1) * gap > v.H * 0.42) break;
        box(c, v.pad, y, v.phone ? w * 2.2 : w, gap * (cited ? 0.52 : 0.24), cited ? T : I);
      }
      const turn = 0.06 * Math.sin(v.t * 0.6) + v.mx * 0.25;
      c.save();
      c.translate(q.x, q.y);
      c.fillStyle = T;
      c.beginPath();
      c.ellipse(0, 0, q.a, q.b, 0, 0, TAU);
      c.fill();
      c.rotate(turn);
      line(c, [[q.a * 0.34, q.b * 0.42], [q.a * 1.02, q.b * 1.1]], Math.min(q.a, q.b) * 0.27, T);
      c.restore();
      title(c, v, ['Quill'], [I], v.phone ? 0.8 : 0.44);
    },
  },
  // a run of gates; the work has to pass every one
  hackforge: {
    paper: I,
    set: (v) => (v.phone ? { x: v.W * 0.5, y: v.H * 0.435, w: v.W * 0.88, h: v.H * 0.34 } : { x: v.W * 0.72, y: v.H * 0.65, w: v.W * 0.46, h: v.H * 0.53 }),
    gate(v, i) {
      const q = this.set(v),
        k = 0.81 ** i;
      return { x: q.x - (q.w * k) / 2 + v.mx * i * 7, y: q.y - (q.h - q.h * k) * 0.24 - q.h * k, w: q.w * k, h: q.h * k, m: q.h * 0.052 * k };
    },
    eye(v) {
      const g = this.gate(v, 6);
      return square(v, g.x, g.y, g.w, g.h);
    },
    draw(c, v) {
      for (let i = 0; i < 6; i++) {
        const g = this.gate(v, i),
          lit = Math.max(0, Math.cos(v.t * 1.1 - i * 0.75)) ** 12;
        line(c, [[g.x, g.y + g.h], [g.x, g.y], [g.x + g.w, g.y], [g.x + g.w, g.y + g.h]], g.m, lit > 0.35 ? T : i % 2 ? S : P);
      }
      const g = this.gate(v, 6);
      box(c, g.x - g.m, g.y - g.m, g.w + g.m * 2, g.h + g.m, T);
      title(c, v, ['Hack', 'Forge'], [P, T], v.phone ? 0.9 : 0.42);
    },
  },
  // the paper that the rest of the page is printed on, with the way back to the first poster in its dot
  end: {
    paper: P,
    set: (v) => (v.phone ? { x: v.W * 0.6, y: v.H * 0.8, r: Math.min(v.W * 0.32, v.H * 0.15) } : { x: v.W * 0.965 - v.H * 0.25, y: v.H * 0.7, r: v.H * 0.24 }),
    eye(v) {
      const q = this.set(v);
      return round(v, q.x, q.y, q.r);
    },
    draw(c, v) {
      const q = this.set(v);
      disc(c, q.x, q.y, q.r * 1.06, T);
    },
  },
};

export default function zoom({ projects, calm }) {
  const canvas = document.createElement('canvas'),
    c = canvas.getContext('2d', { alpha: false }),
    order = [SCENES.cover, ...projects.map((p) => SCENES[p.slug] ?? SCENES.end), SCENES.end];
  let v = { W: 1, H: 1, dpr: 1 },
    seen = null, // the eye that can be clicked, on the screen
    hand = 0,
    was = 0,
    last = null;

  /** Draws scene `list[n]` under the camera `m` (scale, x, y), and in its eye the next. */
  function paint(list, n, m, near) {
    const s = order[list[n] % order.length],
      { W, H, dpr } = v;
    c.setTransform(dpr * m[0], 0, 0, dpr * m[0], dpr * m[1], dpr * m[2]);
    c.fillStyle = s.paper;
    c.fillRect(-m[1] / m[0] - 1, -m[2] / m[0] - 1, W / m[0] + 2, H / m[0] + 2);
    const view = { ...v, near: n ? 0 : near };
    const eye = s.eye(view, c);
    s.draw(c, view, eye);
    if (!eye || list[n + 1] === undefined) return;
    const k = eye.s * m[0],
      inner = [k, m[1] + (eye.at[0] - (W * eye.s) / 2) * m[0], m[2] + (eye.at[1] - (H * eye.s) / 2) * m[0]];
    if (!n) seen = { x: m[1] + eye.at[0] * m[0], y: m[2] + eye.at[1] * m[0], w: W * k, h: H * k };
    if (W * k < 14) return;
    c.save();
    c.setTransform(dpr * m[0], 0, 0, dpr * m[0], dpr * m[1], dpr * m[2]);
    c.beginPath();
    eye.path(c);
    c.closePath();
    c.clip();
    paint(list, n + 1, inner, 0);
    c.restore();
  }

  return {
    canvas,
    fonts: ['700 1em Heros', '400 1em Heros'],
    /** How far you are, for the words of the page. */
    at: null,
    inside: 0,
    landed: 1,
    /** Is this point of the screen in the eye? */
    eye: (x, y) => !!seen && Math.abs(x - seen.x) < seen.w / 2 && Math.abs(y - seen.y) < seen.h / 2,
    resize(size) {
      v = { ...v, ...size };
      v.pad = Math.max(20, v.W * 0.026);
      v.phone = v.W / v.H < 0.95;
      canvas.width = Math.round(v.W * v.dpr);
      canvas.height = Math.round(v.H * v.dpr);
      last = null;
    },
    refresh() {
      last = null;
    },
    /** `lift`: how far the page has carried the last poster up, in pixels. */
    frame({ p, leg, dt, t, mouse, lift = 0 }) {
      const [a, b, k] = leg ?? [Math.floor(p), Math.floor(p) + 1, p - Math.floor(p)],
        by = Math.hypot(mouse.x - was.x, mouse.y - was.y) || 0;
      was = { ...mouse };
      hand = clamp(hand + (by > 0.0005 ? dt * 5 : -dt * 0.7), 0, 1);
      Object.assign(v, { t, mx: mouse.x, my: mouse.y, hand });
      const key = `${a},${b},${k},${lift}`;
      if (calm && key === last) return;
      last = key;
      this.at = p;
      const near = clamp(k * 4, 0, 1), // it holds still before you go through
        list = [a, b, b + 1, b + 2],
        eye = order[a].eye({ ...v, near }, c);
      let m = [1, 0, 0];
      if (eye && k > 0) {
        // always at one speed for the eye: every moment goes nearer by the same factor, to the one point that stays where it is
        const s = eye.s,
          z = s ** -k,
          x = (eye.at[0] - (v.W * s) / 2) / (1 - s),
          y = (eye.at[1] - (v.H * s) / 2) / (1 - s);
        m = [z, x * (1 - z), y * (1 - z)];
      }
      m[2] -= lift;
      paint(list, 0, m, near);
      c.setTransform(1, 0, 0, 1, 0, 0);
    },
    destroy() {
      canvas.width = canvas.height = 1;
    },
  };
}
