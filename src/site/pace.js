// How sharp the 3D is drawn. A slow device gets fewer dots, but never so few that you can count them,
// and the full number again when it can keep up. One slow moment, such as a new outfit being made, changes nothing.
const LEVELS = [1, 0.5, 0];
const WINDOW = 40; // frames that are looked at together
const SLOW = 23, // milliseconds between two frames: under 43 a second
  QUICK = 18.5;
const MOST = 5.2e6; // dots in one picture. A very large screen has enough of its own

// a phone starts a step lower and stays there: its dots are too small to count, and an even movement is worth more
const PHONE = matchMedia('(pointer: coarse)').matches;

let level = PHONE ? 1 : 0,
  gaps = [],
  quick = 0,
  climbs = 0,
  deaf = 0; // no judgement before this moment

/** Something heavy is about to happen: don't judge the frames of the next while. */
export const hush = (ms = 1500) => {
  deaf = Math.max(deaf, performance.now() + ms);
  gaps = [];
};
/** Call it once a frame with the milliseconds since the last. */
export function beat(gap) {
  if (performance.now() < deaf || gap > 400) return; // a long gap is a covered window, not a slow device
  gaps.push(gap);
  if (gaps.length < WINDOW) return;
  const usual = gaps.sort((a, b) => a - b)[WINDOW >> 1];
  gaps = [];
  quick = usual < QUICK ? quick + 1 : 0;
  if (usual > SLOW && level < LEVELS.length - 1) {
    level++;
    hush(500);
  } else if (quick > 5 && level > (PHONE ? 1 : 0) && climbs < 2) {
    level--;
    climbs++; // if it turns out too much again, it stays down
    quick = 0;
    hush(500);
  }
}
/** Canvas pixels for each pixel of the page, between `low` and `high`. */
export const sharpness = (low, high) => {
  const most = Math.min(high, Math.sqrt(MOST / (innerWidth * innerHeight)));
  return low + (Math.max(most, low) - low) * LEVELS[level];
};
/** The least that still looks sharp on this screen. */
export const least = () => Math.min(1.5, Math.max(1, devicePixelRatio * 0.8));
