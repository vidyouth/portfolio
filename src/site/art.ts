/**
 * The art direction of each project: its field colour, one figure
 * to remember, how its name is set, and a poster drawn from what the project does.
 * Figures are copied from the write-ups in src/content/projects, so update them here too.
 */
const P = '#f1eee7';
const I = '#20201e';
const T = '#b94b32';
const S = '#a7a69b';
const D = '#d8d0c1';
const SHEET = { paper: P, ink: I, terracotta: T, stone: S, sand: D };

export interface Art {
  /** The colour of its floor on the homepage, its page header and its poster. */
  field: keyof typeof SHEET;
  /** How the lesson shown on the homepage begins. The lessons are in the project's write-up. */
  lesson: string;
  figure: [value: string, caption: string];
  /** What the studio picture of its model shows. */
  shot: string;
  poster: () => string;
}

// A repeatable random sequence, so a poster is the same in the build and in the browser.
const seeded = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const times = (n: number, f: (i: number) => string) => Array.from({ length: n }, (_, i) => f(i)).join('');
const rect = (x: number, y: number, w: number, h: number, fill: string, more = '') =>
  `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" fill="${fill}" ${more}/>`;
const circle = (x: number, y: number, r: number, fill: string, more = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${more}/>`;
const line = (x1: number, y1: number, x2: number, y2: number, stroke: string, w: number, more = '') =>
  `<path d="M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}" stroke="${stroke}" stroke-width="${w}" fill="none" ${more}/>`;
const type = (text: string, x: number, y: number, size: number, fill: string, more = '') =>
  `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" class="pt" ${more}>${text}</text>`;

export const ART: Record<string, Art> = {
  // one partner, the people they bring in, and the people those bring in
  referrai: {
    field: 'terracotta',
    lesson: 'Graceful degradation is',
    figure: ['0', 'overdrafts when withdrawals arrive at the same moment'],
    shot: 'A paper model: one tall block feeds three smaller ones, and those feed nine, through terracotta channels',
    poster: () => {
      const out = [130, 215, 300];
      return `${out
        .map(
          (y, k) =>
            line(96, 215, 248, y, P, 14) +
            times(3, (j) => line(248, y, 372, y - 30 + j * 30, I, 3) + circle(372, y - 30 + j * 30, 9, I)) +
            circle(248, y, 32, k === 1 ? P : I),
        )
        .join('')}${circle(96, 215, 74, I)}${circle(96, 215, 26, T)}${type('Referr', 22, 418, 88, P)}${type('AI', 22, 484, 88, I)}`;
    },
  },
  // a facade photographed from the street, and the upright rectangle it should be
  rectifyclip: {
    field: 'sand',
    lesson: 'Treat criticism as',
    figure: ['46,934', 'rows in the grid of controlled measurements'],
    shot: 'A model of a facade that narrows as it rises, seen through an upright black frame',
    poster: () => {
      const at = (u: number, v: number) => {
        const w = 1 - 0.52 * v; // narrower as it rises
        return [150 + 70 * v + u * 230 * w, 500 - 420 * v * (1.18 - 0.18 * v)] as const;
      };
      const quad = (u0: number, v0: number, u1: number, v1: number, fill: string) =>
        `<path d="M${[at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)].map((q) => q.map((n) => n.toFixed(1)).join(' ')).join('L')}Z" fill="${fill}"/>`;
      return `${rect(0, 0, 400, 500, D)}${quad(0, 0, 1, 1, I)}${times(9, (r) =>
        times(5, (c) => quad(0.07 + c * 0.18, 0.04 + r * 0.106, 0.2 + c * 0.18, 0.105 + r * 0.106, (r * 3 + c * 2) % 7 === 0 ? T : P)),
      )}<rect x="150" y="80" width="230" height="420" fill="none" stroke="${I}" stroke-width="1.5" stroke-dasharray="6 6"/><g transform="rotate(-90)">${type('Rectify', -480, 104, 84, I)}${type('CLIP', -196, 104, 84, T)}</g>`;
    },
  },
  // millions of quiet lines and the one that matters
  logpulse: {
    field: 'ink',
    lesson: 'Check the labels before',
    figure: ['0.92', 'AUC when rating severity on a log of 4.7 million lines'],
    shot: 'Thin paper fins of different heights, with two tall terracotta ones standing out',
    poster: () => {
      const r = seeded(11);
      return `${times(74, (i) => {
        const x = 20 + i * 4.93;
        const spike = Math.exp(-((i - 50) ** 2) / 9);
        const h = 10 + r() * 34 + 14 * Math.sin(i / 5) ** 2 + spike * 250;
        return rect(x, 262 - h / 2 - spike * 40, 2.4, h, spike > 0.2 ? T : P);
      })}${type('Log', 20, 112, 92, P)}${type('Pulse', 20, 478, 92, P)}`;
    },
  },
  // code, one flagged line, and a closer look
  'vuln-triage': {
    field: 'stone',
    lesson: 'Trust evidence',
    figure: ['p = 1.0', 'an honest null result, reported as one'],
    shot: 'A white brick wall with one terracotta brick drawn out of it',
    poster: () => {
      const r = seeded(5);
      const rows = Array.from({ length: 27 }, (_, i) => [[0, 1, 2, 2, 3, 2, 1, 1, 0][i % 9]! * 22, 60 + r() * 190] as const);
      const code = (k: number, flagged: string) =>
        rows.map(([x, w], i) => (i % 9 === 8 ? '' : rect(24 + x, 26 + i * 13.4, w, 6 * k, i === 13 ? flagged : I))).join('');
      return `${code(1, T)}<clipPath id="lens"><circle cx="276" cy="206" r="92"/></clipPath>${circle(276, 206, 92, P)}<g clip-path="url(#lens)"><g transform="translate(276 206) scale(2.5) translate(-150 -203)">${code(1, T)}</g></g><circle cx="276" cy="206" r="92" fill="none" stroke="${I}" stroke-width="12"/>${line(341, 271, 396, 326, I, 26)}${type('Vulnerability', 22, 428, 58, I)}${type('triage', 22, 476, 58, P)}`;
    },
  },
  // a span between what was asked and what was meant
  intentbridge: {
    field: 'terracotta',
    lesson: 'Re-design around',
    figure: ['89.5%', 'accuracy at spotting intent, in cross-validation'],
    shot: 'A model bridge with a terracotta deck, from tumbled blocks on one side to ordered blocks on the other',
    poster: () => {
      const cable = (x: number) => 266 - (((x - 200) / 104) ** 2) * 168;
      return `${circle(290, 116, 62, P)}${times(27, (i) => line(96 + i * 8, Math.min(cable(96 + i * 8), 300), 96 + i * 8, 300, I, 1.6))}${times(13, (i) => line(90, 96 + 2, 90 - 100 * ((i + 1) / 13), 300, I, 1.6) + line(310, 98, 310 + 100 * ((i + 1) / 13), 300, I, 1.6))}<path d="M96 ${cable(96)}Q200 ${2 * cable(200) - cable(96)} 304 ${cable(304)}" fill="none" stroke="${I}" stroke-width="7"/>${rect(80, 78, 20, 270, I)}${rect(300, 78, 20, 270, I)}${rect(0, 298, 400, 16, I)}${times(9, (i) => rect(0, 348 + i * i * 1.9, 400, 1.6 + i * 0.75, I, `opacity="${(1 - i * 0.06).toFixed(2)}"`))}${rect(0, 372, 400, 128, T)}${type('Intent', 22, 430, 66, P)}${type('Bridge', 22, 484, 66, I)}`;
    },
  },
  // a plan drawn as polygons, checked against the rules
  'floorplan-rlvr': {
    field: 'paper',
    lesson: 'Check a published split',
    figure: ['13,485', 'floor plans converted, all passing the check'],
    shot: 'A paper model of a house without its roof, one room with a terracotta floor',
    poster: () =>
      `${times(16, (i) => line(20 + i * 24, 20, 20 + i * 24, 356, S, 0.6) + (i < 15 ? line(20, 20 + i * 24, 380, 20 + i * 24, S, 0.6) : ''))}${rect(188, 212, 144, 96, T)}${rect(68, 68, 120, 96, D)}<path d="M60 60H340V316H252M212 316H60V60M196 60V132M196 172V212M60 172H112M152 172H196M196 212H268M308 212H340M196 212V316" fill="none" stroke="${I}" stroke-width="14"/><path d="M252 316A40 40 0 0 0 212 276V316M112 172A40 40 0 0 1 152 132V172M268 212A40 40 0 0 1 308 172V212" fill="none" stroke="${I}" stroke-width="1.4"/>${line(60, 34, 340, 34, I, 1.2)}${line(60, 27, 60, 41, I, 1.2)}${line(340, 27, 340, 41, I, 1.2)}${line(366, 60, 366, 316, I, 1.2)}${line(359, 60, 373, 60, I, 1.2)}${line(359, 316, 373, 316, I, 1.2)}${type('Floor', 22, 418, 74, I)}${type('plans', 22, 474, 74, T)}`,
  },
  // passages, and the marks that say where an answer came from
  quill: {
    field: 'sand',
    lesson: 'Persistence has to live',
    figure: ['70 / 30', 'the blend of meaning and exact words in every search'],
    shot: 'A twisted stack of paper sheets with one terracotta page',
    poster: () => {
      const r = seeded(29);
      const cited = [4, 11, 17];
      return `${rect(150, 0, 250, 500, P)}${times(24, (i) => {
        const y = 40 + i * 14.2;
        if (i % 8 === 7) return '';
        const w = i % 8 === 6 ? 90 + r() * 60 : 186 + r() * 12;
        return cited.includes(i) ? rect(176, y - 3.5, 200, 11, T) : rect(176, y, w, 4, I);
      })}${cited.map((i, k) => line(176, 42 + i * 14.2, 92, 92 + k * 92, I, 1.6) + rect(48, 70 + k * 92, 44, 44, k === 0 ? T : I) + type(String(k + 1), 62, 101 + k * 92, 26, P)).join('')}${type('Quill', 20, 480, 128, I)}`;
    },
  },
  // a run of gates; the work has to pass every one
  hackforge: {
    field: 'ink',
    lesson: 'Autonomy needs',
    figure: ['48', 'behaviour tests on the safety hooks'],
    shot: 'A row of gates, each smaller than the last, leading to one black block',
    poster: () =>
      `${times(8, (i) => {
        const k = 0.82 ** i;
        const w = 340 * k;
        const h = 330 * k;
        const x = 200 + i * 5 - w / 2;
        const y = 360 - h - i * 9 * k * 1.4;
        return `<path d="M${x.toFixed(1)} ${(y + h).toFixed(1)}V${y.toFixed(1)}H${(x + w).toFixed(1)}V${(y + h).toFixed(1)}" fill="${i === 7 ? T : 'none'}" stroke="${i === 7 ? T : i % 2 ? S : P}" stroke-width="${(17 * k).toFixed(1)}"/>`;
      })}${type('Hack', 22, 424, 66, P)}${type('Forge', 22, 478, 66, T)}`,
  },
};

export const art = (slug: string): Art => {
  const a = ART[slug];
  if (!a) throw new Error(`Project "${slug}" has no art direction in src/site/art.ts`);
  return a;
};

/** `where` keeps the ids inside the drawing different when a poster is on the page twice. */
export const poster = (slug: string, where: string): string =>
  `<svg class="poster" viewBox="0 0 400 500" aria-hidden="true" focusable="false">${rect(0, 0, 400, 500, SHEET[art(slug).field])}${art(slug).poster().replaceAll('lens', `lens-${where}`)}</svg>`;

/** Which letters of a name move, and how. The styles are under "names" in site.css. */
const PULSE = [0, 0.06, 0.03, 0.16, 0.3, 0.62, 0.24, 0.08]; // the height each letter of LogPulse grows by

/** A project's name, set letter by letter so that it can do what the project does. */
export const name = (slug: string, title: string): string => {
  const letters = (text: string, from = 0) =>
    [...text]
      .map((c, k) => {
        const i = from + k;
        const own = slug === 'logpulse' ? `;--a:${PULSE[i] ?? 0}` : slug === 'hackforge' ? `;--s:${(0.925 ** i).toFixed(3)}` : '';
        return `<i style="--i:${i}${own}">${c === ' ' ? '&nbsp;' : c}</i>`;
      })
      .join('');
  const words = slug === 'intentbridge' ? title.split(/(?=B)/) : title.split(/ (?!for\b)/);
  let at = 0;
  return `<span class="name n-${slug}" style="--n:${title.length}" aria-hidden="true">${words
    .map((w) => {
      const html = `<span>${letters(w, at)}</span>`;
      at += w.length;
      return html;
    })
    .join(slug === 'intentbridge' ? '' : ' ')}</span>`;
};
