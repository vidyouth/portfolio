// The posters on the wall. One is drawn for each project; a new project gets the plain one until it has its own.
import { set } from './type';
const RED = '#ff3a1c',
  CREAM = '#f5eddb',
  INK = '#121110',
  BLUE = '#2140ff',
  PINK = '#ffb1c6',
  GOLD = '#ffc21a',
  TAU = Math.PI * 2,
  PW = 900,
  PH = 1200;
const anton = (px) => `${px}px Anton`,
  abril = (px) => `${px}px "Abril Fatface"`,
  any = (px) => `900 ${px}px "Anybody Variable"`,
  wide = (px) => `900 expanded ${px}px "Anybody Variable"`,
  thin = (px) => `900 condensed ${px}px "Anybody Variable"`,
  sans = (px) => `700 ${px}px Heros`;
const fill = (c, colour, x = 0, y = 0, w = PW, h = PH) => {
  c.fillStyle = colour;
  c.fillRect(x, y, w, h);
};
const disc = (c, colour, x, y, r) => {
  c.fillStyle = colour;
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fill();
};
const block = (c, font, s, x, y, w, h) => set(c, font, s, x, y, w, h, { stretch: true });
const small = (c, colour, p, x = 44, y = PH - 44) => {
  c.fillStyle = colour;
  c.font = sans(25);
  c.textAlign = 'left';
  c.fillText(p.kind, x, y);
  c.textAlign = 'right';
  c.fillText(p.when, PW - 44, y);
  c.textAlign = 'left';
};
/** `c` is the pen, `p` the project, `print(slug, size, options)` a printed picture of its model. */
const SHEETS = {
  name: (c, p, print) => {
    fill(c, RED);
    c.fillStyle = INK;
    block(c, any, 'VID', 34, 34, PW - 68, 360);
    block(c, any, 'YU', 34, 420, PW - 68, 360);
    block(c, any, 'TH', 34, 806, PW - 68, 360);
    disc(c, CREAM, 450, 600, 262);
    c.drawImage(print('hackforge', 900, { inks: [CREAM, '#fff', INK, RED], lines: 9 }), 180, 290, 540, 540);
  },
  referrai: (c, p, print) => {
    fill(c, CREAM);
    disc(c, RED, 560, 420, 400);
    c.drawImage(print('referrai', 1000, { inks: ['#fff', '#fff', INK, INK], lines: 14, turn: 0.75 }), 30, 60, 860, 860);
    c.fillStyle = INK;
    set(c, abril, 'Referr', 40, 868, 820, 200);
    set(c, abril, 'AI', 620, 1000, 236, 150);
    c.font = sans(25);
    c.fillText(p.kind, 44, 1106);
    c.fillText(p.when, 44, 1142);
  },
  rectifyclip: (c) => {
    fill(c, BLUE);
    c.fillStyle = CREAM;
    for (let i = 0; i < 9; i++) {
      const k = (1 - i / 8) ** 1.3;
      c.save();
      c.translate(450, 128 + i * 113);
      c.transform(1 - k * 0.25, k * 0.24, -k * 0.75, 1, 0, 0);
      if (i === 8) c.fillStyle = GOLD;
      block(c, any, 'RECTIFYCLIP', -412, -14, 824, 98);
      c.restore();
    }
    c.fillStyle = CREAM;
  },
  logpulse: (c, p) => {
    fill(c, INK);
    for (let i = 0; i < 41; i++) {
      const e = Math.exp(-(((i - 27) / 2.6) ** 2)),
        h = 60 + 150 * Math.abs(Math.sin(i * 1.9) * Math.sin(i * 0.37 + 1)) + 90 * Math.abs(Math.sin(i * 5.1)) + e * 560,
        hot = i === 27;
      fill(c, hot ? RED : CREAM, 40 + i * 20.2, 490 - h / 2, 11, h);
      if (hot) disc(c, RED, 45 + i * 20.2, 490, 74);
    }
    fill(c, INK, 0, 952, PW, 300);
    c.fillStyle = CREAM;
    block(c, wide, 'LOGPULSE', 40, 986, 820, 130);
    small(c, CREAM, p, 44, 1164);
  },
  'vuln-triage': (c, p) => {
    fill(c, CREAM);
    let n = 0;
    for (let y = 40; y < 760; y += 40) {
      let x = 44 + [0, 1, 2, 2, 3, 2, 1, 1, 0][n % 9] * 56;
      const row = n++;
      for (let k = 0; k < 3; k++) {
        const w = 60 + ((row * 97 + k * 61) % 190);
        if (x + w > 860) break;
        fill(c, row === 11 ? RED : INK, x, y, w, 26);
        x += w + 18;
      }
      if (row === 11) fill(c, RED, 0, y - 8, PW, 42);
    }
    c.fillStyle = INK;
    set(c, abril, 'p = 1.0', 40, 800, 820, 230);
    c.font = sans(64);
    c.letterSpacing = '-2px';
    c.fillText('Vuln Triage', 40, 1122);
    c.letterSpacing = '0px';
    small(c, INK, p, 44, 1166);
  },
  intentbridge: (c, p, print) => {
    fill(c, PINK);
    fill(c, RED, 0, 600, PW, 600);
    c.fillStyle = RED;
    block(c, thin, 'INTENT', 40, 40, 820, 400);
    c.fillStyle = PINK;
    block(c, thin, 'BRIDGE', 40, 760, 820, 400);
    disc(c, CREAM, 450, 600, 210);
    c.drawImage(print('intentbridge', 1000, { inks: ['#fff', CREAM, INK, INK], lines: 0, turn: 0.5, tilt: 0.35 }), -20, 130, 940, 940);
  },
  'floorplan-rlvr': (c, p) => {
    fill(c, GOLD);
    const s = (col, x, y, w, h) => fill(c, col, x, y, w, h);
    s(INK, 44, 44, 812, 720);
    s(GOLD, 68, 68, 300, 330);
    s(CREAM, 392, 68, 440, 200);
    s(RED, 392, 292, 210, 448);
    s(GOLD, 626, 292, 206, 210);
    s(BLUE, 626, 526, 206, 214);
    s(CREAM, 68, 422, 300, 318);
    s(INK, 340, 180, 60, 0);
    s(GOLD, 366, 190, 28, 84);
    s(RED, 480, 262, 90, 32);
    s(CREAM, 366, 560, 28, 96);
    s(BLUE, 600, 600, 28, 90);
    s(GOLD, 690, 500, 90, 28);
    c.strokeStyle = INK;
    c.lineWidth = 4;
    for (const [x, y, r, a, b] of [
      [366, 190, 84, 0.5, 1],
      [480, 292, 90, 0, 0.5],
      [366, 656, 96, 1, 1.5],
    ]) {
      c.beginPath();
      c.arc(x, y, r, a * Math.PI, b * Math.PI);
      c.stroke();
    }
    c.fillStyle = INK;
    c.letterSpacing = '-6px';
    block(c, sans, 'Floor', 40, 806, 420, 170);
    block(c, sans, 'Plans', 40, 1000, 420, 150);
    c.letterSpacing = '0px';
    c.font = sans(25);
    c.fillText(p.kind, 520, 840);
    c.fillText(p.when, 520, 876);
    set(c, abril, '13,485', 516, 1060, 340, 90);
  },
  quill: (c, p) => {
    fill(c, CREAM);
    c.fillStyle = BLUE;
    set(c, abril, '“', 40, 60, 640, 470);
    c.save();
    c.translate(PW, 1140);
    c.rotate(0);
    c.fillStyle = RED;
    set(c, abril, '”', -680, -470, 640, 470);
    c.restore();
    c.globalCompositeOperation = 'multiply';
    c.fillStyle = INK;
    c.globalCompositeOperation = 'source-over';
    set(c, abril, 'Quill', 40, 420, 820, 400);
    small(c, INK, p);
  },
  hackforge: (c, p) => {
    fill(c, INK);
    for (let i = 0; i < 9; i++) {
      c.strokeStyle = GOLD;
      c.lineWidth = 3;
      c.fillStyle = INK;
      const o = 8 - i,
        x = 40 + o * 13,
        w = PW - 80 - o * 13;
      for (const [s, y, h] of [
        ['HACK', 40, 420],
        ['FORGE', 600, 420],
      ]) {
        c.save();
        c.translate(0, o * 14);
        if (i === 8) {
          c.fillStyle = GOLD;
        }
        block(c, anton, s, x, y, w, h);
        if (i < 8) {
          c.globalAlpha = 0.25 + i * 0.08;
        }
        c.restore();
        if (i < 8) {
          c.save();
          c.translate(0, o * 14);
          const f = (() => {
            c.font = anton(100);
            const m = c.measureText(s),
              a = m.actualBoundingBoxLeft + m.actualBoundingBoxRight,
              b = m.actualBoundingBoxAscent;
            return [w / a, h / b, m.actualBoundingBoxLeft, b];
          })();
          c.translate(x + f[2] * f[0], y + f[3] * f[1]);
          c.scale(f[0], f[1]);
          c.lineWidth = 0.6;
          c.strokeText(s, 0, 0);
          c.restore();
        }
      }
    }
    small(c, GOLD, p, 44, 1166);
  },
  words: (c) => {
    fill(c, BLUE);
    c.fillStyle = CREAM;
    ['I build', 'intelligent', 'things.'].forEach((s, i) => set(c, abril, s, 40, 44 + i * 172, 820, [140, 172, 172][i]));
    c.fillStyle = PINK;
    c.font = sans(118);
    c.letterSpacing = '-6px';
    ['I care about', 'how they’re', 'designed.'].forEach((s, i) => c.fillText(s, 34, 800 + i * 118));
    c.letterSpacing = '0px';
    c.fillStyle = CREAM;
    c.font = sans(25);
    c.fillText('Vidyuth Baraneetharan', 44, PH - 44);
  },
};
const plain = (c, p) => {
  fill(c, GOLD);
  c.fillStyle = INK;
  p.name
    .toUpperCase()
    .split(' ')
    .forEach((w, i, all) => block(c, anton, w, 40, 40 + (i * 700) / all.length, 820, 680 / all.length));
  c.fillStyle = RED;
  set(c, abril, p.figure, 40, 800, 820, 240);
  small(c, INK, p, 44, 1166);
};
export const SIZE = [PW, PH];
/** The name first, then the projects, then what I do. */
export const sheets = (projects) => [SHEETS.name, ...projects.map((p) => SHEETS[p.slug] ?? plain), SHEETS.words];
export const FONTS = [anton(50), abril(50), any(50), wide(50), thin(50), sans(50)];
