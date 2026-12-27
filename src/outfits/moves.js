// House: what the object in each room does when you press its button. Every solid is a part of its own, and moves by itself.
// A move starts and ends at rest, so a room can always be left halfway.
import { clamp } from './kit';

const ease = (t) => ((t = clamp(t)), t * t * (3 - 2 * t));
/** Arrives a little too far, and settles. */
const pop = (t) => ((t = clamp(t)), 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2);
/** Up and down again. */
const bump = (t) => (t <= 0 || t >= 1 ? 0 : Math.sin(Math.PI * t) ** 2);
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

/**
 * `set(part, {...})` moves a part from where it rests: x y z, `h` how tall it stands (1 is as it was), `turn` around its upright
 * and `roll` towards you, `alt` how far it is on the way to its other shape, `heat` how terracotta it is.
 * `box` has the size of every part: x0 y0 z0 x1 y1 z1.
 */
export const MOVES = {
  // a sale at the bottom: the commission runs up to the partner who brought it in
  referrai: {
    time: 5,
    at(t, set) {
      const sales = [4, 6, 8, 12, 14, 16, 20, 22, 24];
      sales.forEach((n, j) => {
        const s = t - 0.1 - j * 0.16;
        set(n, { h: 1 + 0.75 * bump(s / 0.7), heat: bump(s / 0.9) });
        set(n + 1, { heat: 0.9 * bump((s - 0.3) / 0.9), y: 0.1 * bump((s - 0.3) / 0.6) });
      });
      [2, 10, 18].forEach((n, j) => {
        const s = t - 1.05 - j * 0.48;
        set(n, { h: 1 + 0.3 * bump(s / 0.8), heat: 0.9 * bump(s / 1) });
        set(n + 1, { heat: 0.9 * bump((s - 0.4) / 0.9), y: 0.3 * bump(s / 0.8) });
        for (const q of [3, 5, 7]) set(n + q, { heat: 0.9 * bump((t - 0.4 - (j * 3 + (q - 3) / 2) * 0.16) / 0.9), y: 0.3 * bump(s / 0.8) });
      });
      set(1, { h: 1 + 0.28 * bump((t - 2.7) / 1.5), heat: bump((t - 2.7) / 1.9) });
    },
  },
  // the photo of the building is pulled straight, and lets go again
  rectifyclip: {
    time: 7.4,
    at(t, set) {
      const k = t < 5.4 ? pop((t - 0.1) / 1.5) : 1 - ease((t - 5.6) / 1.5);
      for (const n of range(1, 17)) set(n, { alt: k });
      for (const n of range(14, 17)) set(n, { heat: ease((t - 1.2) / 0.3) * (1 - ease((t - 4.8) / 0.6)) });
    },
  },
  // quiet logs, a wave that shouldn't be there, and the alarm
  logpulse: {
    time: 5.2,
    at(t, set) {
      const low = 1 - ease(t / 0.45) + pop((t - 2.35) / 0.75) * (t > 2.35);
      for (const n of range(1, 46)) {
        const alarm = Math.max(0, 1 - Math.abs(n - 30.5) / 4),
          wave = bump((t - 0.4 - n * 0.062) / 0.65) * (n < 34 ? 1 : 0),
          after = bump((t - 2.45 - Math.abs(n - 30.5) * 0.045) / 0.7);
        set(n, { h: alarm > 0.2 ? 0.24 + 0.76 * low + wave * 0.25 : 1 + wave * 1.9 + after * 1.4, heat: alarm > 0.2 ? 0.9 * bump((t - 2.3) / 2.4) : 0.55 * after });
      }
    },
  },
  // every line is looked at, and one of them comes out
  'vuln-triage': {
    time: 5.6,
    at(t, set, box) {
      const wall = box[0];
      for (let n = 1; n < box.length; n++) {
        if (n === 53) continue;
        const across = (box[n][0] - wall[0]) / (wall[3] - wall[0]);
        const s = bump((t - 0.35 - across * 1.7) / 0.5);
        set(n, { z: 0.42 * s, heat: 0.5 * s });
      }
      const out = pop((t - 2.55) / 0.8);
      set(53, { z: t < 2.55 ? -1.02 * ease(t / 0.35) : -1.02 + 1.02 * out + 0.9 * bump((t - 2.7) / 2.6), y: 0, heat: 0 });
    },
  },
  // loose requests go over the bridge, and come down as tidy ones
  intentbridge: {
    time: 6.6,
    at(t, set, box) {
      const mid = (b) => [0, 1, 2].map((a) => (b[a] + b[a + 3]) / 2);
      [2, 4, 6, 8, 10, 12].forEach((n, j) => {
        const from = mid(box[n]),
          to = mid(box[n + 1]),
          s = clamp((t - 0.55 - j * 0.42) / 1.5),
          k = ease(s),
          landed = t - 0.55 - j * 0.42 - 1.5;
        if (landed < 0) set(n, { x: (to[0] - from[0]) * k, y: (to[1] - from[1]) * k + 4.4 * 4 * k * (1 - k) * 0.9, z: (to[2] - from[2]) * k, turn: k * Math.PI, roll: k * Math.PI * 2 });
        else set(n, { h: Math.max(0.001, pop((t - 5.5 - j * 0.08) / 0.5)) });
        set(n + 1, { h: Math.max(0.001, landed < 0 ? 1 - ease(t / 0.4) : pop(landed / 0.45)), heat: landed < 0 ? 0 : 1 - ease(landed / 1.4) });
      });
    },
  },
  // the walls go up into the ceiling, and a plan comes down wall by wall
  'floorplan-rlvr': {
    time: 5,
    at(t, set) {
      for (const n of range(2, 26)) {
        const up = ease((t - (n % 5) * 0.03) / 0.5),
          down = clamp((t - 0.75 - (n - 2) * 0.115) / 0.55),
          fall = 1 - (1 - (1 - down) ** 3);
        set(n, { y: 10 * (t < 0.7 ? up * up : fall), heat: down < 1 ? 0 : 0.8 * (1 - ease((t - 1.3 - (n - 2) * 0.115) / 0.5)) });
      }
    },
  },
  // the book turns itself through
  quill: {
    time: 4.6,
    at(t, set, box) {
      for (const n of range(1, 26)) {
        const at = Math.min(n, 25);
        set(n, { turn: Math.PI * ease((t - 0.1 - at * 0.05) / 2.6), y: 0.9 * (at / 25) * bump((t - 0.1) / 3.6), about: box[Math.min(n, 1)] });
      }
    },
  },
  // each gate opens only once the work in front of it has passed
  hackforge: {
    time: 7.2,
    at(t, set, box) {
      const gates = [21, 18, 15, 12, 9, 6, 3], // the beams on top, from the front
        shut = ease(t / 0.5),
        far = box[3][2] - box[22][2] - 0.5, // through the last one
        s = clamp((t - 0.7) / 4.4),
        z = far * s;
      gates.forEach((n, j) => {
        const when = 0.7 + ((box[n][5] - box[22][2] + 0.75) / far) * 4.4,
          open = pop((t - when + 0.28) / 0.4);
        set(n, { y: -(box[n][1] - 0.62) * (t < when - 0.28 ? shut : 1 - open), heat: t < when - 0.28 ? 0.9 * shut : 0.9 * (1 - ease((t - when) / 0.9)) });
      });
      const gone = ease((t - 5.2) / 0.35),
        back = pop((t - 5.7) / 0.5);
      set(22, t < 5.6 ? { z, h: Math.max(0.001, 1 - gone) } : { h: Math.max(0.001, back) });
    },
  },
};

/** Who walks up and down in a room: which person, how far, and how fast. */
export const WALKS = { intro: [0, 1.1], referrai: [1, 0.9], rectifyclip: [1, 1.2], logpulse: [0, 0.8], 'vuln-triage': [1, 1.2], intentbridge: [1, 2.3], 'floorplan-rlvr': [1, 0.9], quill: [1, 0.9], hackforge: [0, 0.8] };
/** Where a walker is at `t`: x, the way it faces (1 as it was cut), and how it rocks. */
export function walk(t, reach, seed) {
  const pace = 0.42, // units a second
    lap = (reach * 4) / pace + 6,
    s = (t + seed * 7.3) % lap,
    leg = (lap - 6) / 2;
  const way = s < leg ? 1 : s < leg + 3 ? 0 : s < 2 * leg + 3 ? -1 : 0,
    x = s < leg ? -reach + pace * s : s < leg + 3 ? reach : s < 2 * leg + 3 ? reach - pace * (s - leg - 3) : -reach;
  return { x, way, rock: way ? Math.sin(s * 7) * 0.045 : 0, up: way ? Math.abs(Math.cos(s * 7)) * 0.03 : 0 };
}
