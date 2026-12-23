// Each project's icon is a set of flat shapes that get extruded into 3D.
// Coordinates run from about -0.7 to 0.7. Colours: case backing, icon.
import { Shape, Path } from 'three';

const poly = (pts, ...holes) => {
  const s = new Shape();
  pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  s.closePath();
  s.holes = holes.map((h) => {
    const p = new Path();
    h.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
    p.closePath();
    return p;
  });
  return s;
};
const box = (x, y, w, h) =>
  poly([
    [x, y],
    [x + w, y],
    [x + w, y + h],
    [x, y + h],
  ]);
const dot = (x, y, r, hole = 0) => {
  const s = new Shape();
  s.absarc(x, y, r, 0, Math.PI * 2);
  if (hole) {
    const p = new Path();
    p.absarc(x, y, hole, 0, Math.PI * 2, true);
    s.holes.push(p);
  }
  return s;
};
const bar = (x1, y1, x2, y2, w) => {
  const d = Math.hypot(x2 - x1, y2 - y1),
    nx = ((-(y2 - y1) / d) * w) / 2,
    ny = (((x2 - x1) / d) * w) / 2;
  return poly([
    [x1 + nx, y1 + ny],
    [x1 - nx, y1 - ny],
    [x2 - nx, y2 - ny],
    [x2 + nx, y2 + ny],
  ]);
};
const line = (pts, w) =>
  pts
    .slice(1)
    .flatMap((p, i) => [bar(...pts[i], ...p, w), dot(...p, w / 2)])
    .concat(dot(...pts[0], w / 2));
const curve = (fn) => {
  const s = new Shape();
  fn(s);
  return s;
};

// Page colours where the case colours are too light or too grey to carry a page.
export const PAGE = { 'floorplan-rlvr': ['#2f5fb3', '#e9e4d8'], 'vuln-triage': ['#d99f0c', '#ffe9a8'], hackforge: ['#d9702a', '#ffd9b8'] };

export const ICONS = {
  // people passing a referral along
  referrai: {
    back: '#d9492b',
    icon: '#ffe6d3',
    shapes: () => [
      dot(-0.42, 0, 0.23),
      dot(0.42, 0.44, 0.17),
      dot(0.5, -0.02, 0.17),
      dot(0.3, -0.48, 0.17),
      bar(-0.42, 0, 0.42, 0.44, 0.08),
      bar(-0.42, 0, 0.5, -0.02, 0.08),
      bar(-0.42, 0, 0.3, -0.48, 0.08),
    ],
  },
  // a building facade seen at an angle, windows and all
  rectifyclip: {
    back: '#2450d8',
    icon: '#dfe8ff',
    shapes: () => [
      poly(
        [
          [-0.5, -0.62],
          [0.5, -0.42],
          [0.5, 0.34],
          [-0.5, 0.66],
        ],
        ...[
          [-0.36, -0.06],
          [0.1, 0.4],
        ].flatMap(([a, b]) =>
          [
            [0.1, 0.4],
            [-0.36, -0.1],
          ].map(([c, d]) => {
            const f = (x, t) => {
              const k = x + 0.5,
                lo = -0.62 + 0.2 * k,
                hi = 0.66 - 0.32 * k;
              return [x, lo + (hi - lo) * (t + 0.5)];
            };
            return [f(a, c), f(b, c), f(b, d), f(a, d)];
          }),
        ),
      ),
    ],
  },
  // a log signal with one spike
  logpulse: {
    back: '#0d7f74',
    icon: '#d4fff4',
    shapes: () =>
      line(
        [
          [-0.68, -0.08],
          [-0.34, -0.08],
          [-0.18, 0.2],
          [0.02, -0.52],
          [0.2, 0.6],
          [0.34, -0.08],
          [0.68, -0.08],
        ],
        0.13,
      ),
  },
  // a shield with a magnifier cut through it
  'vuln-triage': {
    back: '#eeb211',
    icon: '#2b2208',
    shapes: () => {
      const s = curve((s) => {
        s.moveTo(0, 0.68);
        s.quadraticCurveTo(0.28, 0.5, 0.56, 0.48);
        s.bezierCurveTo(0.58, -0.1, 0.38, -0.46, 0, -0.68);
        s.bezierCurveTo(-0.38, -0.46, -0.58, -0.1, -0.56, 0.48);
        s.quadraticCurveTo(-0.28, 0.5, 0, 0.68);
      });
      const p = new Path();
      p.absarc(-0.04, 0.1, 0.3, 0, Math.PI * 2, true);
      s.holes.push(p);
      return [s, dot(-0.04, 0.1, 0.2, 0.11), bar(0.06, 0, 0.3, -0.24, 0.1)];
    },
  },
  // a suspension bridge
  intentbridge: {
    back: '#8b2f6d',
    icon: '#ffd8ec',
    shapes: () => {
      const cable = [];
      for (let i = 0; i <= 10; i++) {
        const x = -0.34 + 0.068 * i;
        cable.push([x, -0.02 + 3.9 * x * x]);
      }
      return [
        box(-0.72, -0.3, 1.44, 0.12),
        box(-0.4, -0.55, 0.12, 1.05),
        box(0.28, -0.55, 0.12, 1.05),
        ...line(cable, 0.06),
        ...line(
          [
            [-0.34, 0.43],
            [-0.7, -0.2],
          ],
          0.06,
        ),
        ...line(
          [
            [0.34, 0.43],
            [0.7, -0.2],
          ],
          0.06,
        ),
        ...[-0.17, 0, 0.17].map((x) => bar(x, -0.2, x, 3.9 * x * x, 0.045)),
      ];
    },
  },
  // a floor plan: outer walls, rooms, door gaps
  'floorplan-rlvr': {
    back: '#e6e1d6',
    icon: '#1d3a6e',
    shapes: () => [
      box(-0.62, 0.5, 1.24, 0.1),
      box(-0.62, -0.6, 0.1, 1.2),
      box(0.52, -0.6, 0.1, 1.2),
      box(-0.62, -0.6, 0.56, 0.1),
      box(0.24, -0.6, 0.38, 0.1),
      box(-0.08, 0.06, 0.1, 0.5),
      box(-0.08, 0.06, 0.22, 0.1),
      box(0.38, 0.06, 0.2, 0.1),
      box(-0.58, -0.16, 0.24, 0.1),
      box(-0.12, -0.16, 0.1, 0.3),
    ],
  },
  // a feather pen
  quill: {
    back: '#235a3c',
    icon: '#f6ecd2',
    shapes: () => [
      curve((s) => {
        s.moveTo(0.6, 0.68);
        s.bezierCurveTo(0.02, 0.66, -0.4, 0.3, -0.36, -0.26);
        s.lineTo(-0.29, -0.19);
        s.lineTo(0.3, 0.4);
        s.lineTo(-0.22, -0.24);
        s.bezierCurveTo(0.02, -0.26, 0.2, -0.18, 0.3, -0.04);
        s.lineTo(0.16, -0.04);
        s.bezierCurveTo(0.4, 0.06, 0.5, 0.2, 0.54, 0.32);
        s.lineTo(0.42, 0.3);
        s.bezierCurveTo(0.56, 0.42, 0.6, 0.54, 0.6, 0.68);
      }),
      bar(-0.24, -0.2, -0.54, -0.6, 0.07),
      box(-0.6, -0.68, 0.9, 0.06),
    ],
  },
  // an anvil and hammer
  hackforge: {
    back: '#33363d',
    icon: '#ff9a52',
    shapes: () => [
      curve((s) => {
        s.moveTo(-0.68, 0.06);
        s.lineTo(0.6, 0.06);
        s.lineTo(0.6, -0.12);
        s.quadraticCurveTo(0.24, -0.16, 0.2, -0.38);
        s.lineTo(0.42, -0.46);
        s.lineTo(0.42, -0.62);
        s.lineTo(-0.42, -0.62);
        s.lineTo(-0.42, -0.46);
        s.lineTo(-0.2, -0.38);
        s.quadraticCurveTo(-0.22, -0.16, -0.4, -0.14);
        s.quadraticCurveTo(-0.62, -0.12, -0.68, 0.06);
      }),
      bar(-0.08, 0.38, 0.62, 0.52, 0.09),
      poly([
        [-0.3, 0.16],
        [-0.02, 0.2],
        [-0.1, 0.62],
        [-0.38, 0.58],
      ]),
    ],
  },
};
