// How sharp the 3D is drawn. A slow device gets fewer dots, but never so few that you can count them,
// and the full number again when it can keep up. One slow moment, such as a new outfit being made, changes nothing.
const LEVELS = [1, 0.5, 0, 0]; // the last is for phones only, with fewer dots still (THIN)
const THIN = 0.8;
const WINDOW = 40; // frames that are looked at together
const SLOW = 1.17, // how much longer a frame takes than the screen gives it: about one in six comes too late
  QUICK = 1.055,
  FLUKES = 3; // that many of the slowest don't count
const MOST = 3.6e6; // dots in one picture. A very large screen has enough of its own

// a phone starts at the bottom and stays there: its dots are too small to count, and an even movement is worth more
const PHONE = matchMedia('(pointer: coarse)').matches;

let tick = 1000 / 60; // milliseconds between two pictures of this screen: 8 on many phones
let level = PHONE ? 2 : 0,
  gaps = [],
  quick = 0,
  climbs = 0,
  next = PHONE ? 2 : 0, // the level it wants
  at = 0,
  settled = 0, // the page has stood still since then
  deaf = 0; // no judgement before this moment

/** Something heavy is about to happen: don't judge the frames of the next while. */
export const hush = (ms = 1500) => {
  deaf = Math.max(deaf, performance.now() + ms);
  gaps = [];
};
/** Call it once a frame with the milliseconds since the last, and where the page is scrolled to. */
export function beat(gap, y) {
  const now = performance.now();
  if (y !== at) settled = now;
  at = y;
  // to make the canvas another size takes a moment, which must not fall into a movement
  if (next !== level && now - settled > 250) {
    level = next;
    hush(500);
  }
  if (performance.now() < deaf || gap > 400) return; // a long gap is a covered window, not a slow device
  gaps.push(gap);
  if (gaps.length < WINDOW) return;
  const some = gaps.sort((a, b) => a - b).slice(0, -FLUKES),
    usual = some.reduce((sum, g) => sum + g, 0) / some.length;
  // the quick frames tell how fast the screen is
  const best = some[some.length >> 2];
  if (PHONE && best > 5 && best < tick * 0.8) tick = Math.max(1000 / 144, best);
  gaps = [];
  if (next !== level) return;
  quick = usual < QUICK * tick ? quick + 1 : 0;
  if (usual > SLOW * tick && level < (PHONE ? 3 : 2)) next++;
  else if (quick > 5 && level > (PHONE ? 2 : 0) && climbs < (PHONE ? 1 : 2)) {
    next--;
    climbs++; // if it turns out too much again, it stays down
    quick = 0;
  }
}
/** Less than 1 on a phone that can't keep up. */
export const thin = () => (level > 2 ? THIN : 1);
let modest = false;
/** Tells it which graphics card draws: one that shares the processor's memory gets fewer dots in the outfits that fill the screen. */
export const meet = (gl) => {
  const more = gl.getExtension('WEBGL_debug_renderer_info'),
    name = more ? gl.getParameter(more.UNMASKED_RENDERER_WEBGL) : '';
  modest = /intel|radeon\(tm\) (vega|graphics)/i.test(name) && !/\barc\b/i.test(name);
};
export const isModest = () => modest;
/** Canvas pixels for each pixel of the page, between `low` and `high`. */
export const sharpness = (low, high) => {
  const most = Math.min(high, Math.sqrt(MOST / (innerWidth * innerHeight)));
  return (low + (Math.max(most, low) - low) * LEVELS[level]) * thin();
};
/** The least that still looks sharp on this screen. */
export const least = () => Math.min(1.5, Math.max(1, devicePixelRatio * 0.8));
