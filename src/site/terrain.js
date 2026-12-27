// The landscape behind the contact form: the same fine lines as the cover, now
// a surface. The land rises under the pointer and settles again when it leaves.

import { hex6, rgb } from '../storm/stage';

const VERT = `#version 300 es
in vec2 at;           // x across, and which side of the line
in float row;
in vec2 still;        // the height of the land when nothing moves it, and how near the peak it is
in vec2 behind;       // of the lowest line behind this one: where it would be on flat land, and how high its land is
uniform vec2 size;
uniform vec3 hand;    // pointer, and how strongly it lifts
uniform float rows, time, up, dpr;
out float part, lit;
out float fill;
void main(){
  float r = row / rows, x = at.x;
  float base = mix(.42, 1.02, r);              // farther rows sit closer together
  vec2 d = vec2((x - hand.x) * size.x / size.y, r - hand.y);
  float land = still.x + hand.z * exp(-dot(d, d) / .022) * .34 + .012 * sin(x * 60. - time * 1.6 + r * 9.) * still.y;
  float tall = up * clamp(size.x / size.y, .5, 1.);
  land *= tall;
  float y = base - land * .62;
  lit = land;
  part = at.y;
  fill = at.y == .5 || at.y > 1.5 ? 1. : 0.;
  float yy = y;
  if (at.y > 1.5) yy = max(y, min(base, behind.x - behind.y * tall * .62) + .02 * up); // the ground hides the lines behind it, and goes no deeper than they do
  else yy += (at.y - .5) * (1.15 + r * .75) / size.y * (dpr > 1.4 ? 1. : 1.2);
  gl_Position = vec4(x * 2. - 1., 1. - yy * 2., 0., 1.);
}`;
const FRAG = `#version 300 es
precision mediump float;
in float part, lit;
in float fill;
uniform vec3 line, ground;
out vec4 o;
void main(){ o = vec4(mix(mix(ground, line, .34 + .66 * smoothstep(.02, .5, lit)), ground, fill), 1.); }`;

const ROWS = 84,
  COLS = 220;
// The land itself is worked out once, here: to do it for every point of every frame kept a laptop from scrolling evenly.
const fract = (x) => x - Math.floor(x),
  hash = (x, y) => fract(Math.sin(x * 41.3 + y * 289.1) * 43758.5),
  soft = (t) => t * t * (3 - 2 * t),
  mix = (a, b, k) => a + (b - a) * k,
  step = (a, b, x) => soft(Math.min(1, Math.max(0, (x - a) / (b - a))));
function noise(x, y) {
  const i = Math.floor(x),
    j = Math.floor(y),
    f = soft(x - i),
    g = soft(y - j);
  return mix(mix(hash(i, j), hash(i + 1, j), f), mix(hash(i, j + 1), hash(i + 1, j + 1), f), g);
}
function land(x, r) {
  const u = x * 3.1 + 7.3,
    v = r * 3.2 + 2,
    ridge = 1 - Math.abs(noise(u, v) * 2 - 1),
    fine = 1 - Math.abs(noise(u * 3.1, v * 3.1) * 2 - 1),
    peak = Math.exp(-(((x - 0.5) / 0.3) ** 2) - ((r - 0.46) / 0.3) ** 2),
    edge = step(0, 0.16, x) * step(1, 0.84, x);
  return [(ridge ** 2.2 * 0.52 + fine * ridge * 0.2) * edge * step(1.05, 0.5, r) + peak * 0.52, peak];
}
/** Draws the landscape into `host`. Returns a function that removes it, or null without WebGL. */
export function mountTerrain(host, { calm = false } = {}) {
  const canvas = document.createElement('canvas');
  canvas.className = 'terrain';
  canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl2', { preserveDrawingBuffer: true, antialias: true, alpha: false });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [kind, code] of [
    [gl.VERTEX_SHADER, VERT],
    [gl.FRAGMENT_SHADER, FRAG],
  ]) {
    const s = gl.createShader(kind);
    gl.shaderSource(s, code);
    gl.compileShader(s);
    gl.attachShader(program, s);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  const uni = Object.fromEntries(['size', 'hand', 'rows', 'time', 'up', 'dpr', 'line', 'ground'].map((n) => [n, gl.getUniformLocation(program, n)]));
  // One strip for everything, with empty triangles joining the pieces. Each row is the ground below the line, then the line itself. Far rows first.
  const list = [],
    tall = Math.min(1, Math.max(0.5, host.clientWidth / host.clientHeight || 1)),
    lowest = Array.from({ length: COLS + 1 }, () => [0, 0]);
  for (let r = 0; r < ROWS; r++) {
    const row = r + 0.5,
      heights = Array.from({ length: COLS + 1 }, (_, c) => land(c / COLS, row / ROWS)),
      put = (c, side) => list.push(c / COLS, side, row, ...heights[c], ...lowest[c]);
    for (const [a, b] of [
      [0.5, 2],
      [0, 1],
    ]) {
      put(0, a);
      for (let c = 0; c <= COLS; c++) {
        put(c, a);
        put(c, b);
      }
      put(COLS, b);
    }
    const base = mix(0.42, 1.02, row / ROWS),
      down = ([y, h]) => y - h * tall * 0.62;
    heights.forEach(([h], c) => down([base, h]) > down(lowest[c]) && (lowest[c] = [base, h]));
  }
  const v = new Float32Array(list);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW);
  for (const [n, k, o] of [
    ['at', 2, 0],
    ['row', 1, 8],
    ['still', 2, 12],
    ['behind', 2, 20],
  ]) {
    const l = gl.getAttribLocation(program, n);
    gl.enableVertexAttribArray(l);
    gl.vertexAttribPointer(l, k, gl.FLOAT, false, 28, o);
  }
  gl.uniform1f(uni.rows, ROWS);
  const css = getComputedStyle(host);
  gl.uniform3f(uni.line, ...rgb(hex6(css.getPropertyValue('--paper').trim())));
  const ground = rgb(hex6(css.getPropertyValue('--ink').trim()));
  gl.uniform3f(uni.ground, ...ground);
  gl.clearColor(...ground, 1);
  host.prepend(canvas);

  let W = 0,
    H = 0,
    up = calm ? 1 : 0, // the land rises when it first comes into view
    lift = 0,
    want = 0,
    seen = false,
    running = false,
    alive = true,
    last = 0;
  const hand = { x: 0.5, y: 0.5 },
    goal = { x: 0.5, y: 0.5 };
  function draw(now) {
    if (!W) return;
    gl.uniform3f(uni.hand, hand.x, hand.y, lift);
    gl.uniform1f(uni.time, calm ? 0 : now / 1000);
    gl.uniform1f(uni.up, up);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, v.length / 7);
  }
  function frame(now) {
    if (!alive || !seen) {
      running = false;
      return;
    }
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016,
      k = (rate) => 1 - Math.exp(-dt * rate);
    last = now;
    up += (1 - up) * k(1.6);
    lift += (want - lift) * k(want ? 5 : 1.8);
    hand.x += (goal.x - hand.x) * k(7);
    hand.y += (goal.y - hand.y) * k(7);
    draw(now);
    requestAnimationFrame(frame);
  }
  const wake = () => {
    if (!running && seen && alive && !calm) {
      running = true;
      last = 0;
      requestAnimationFrame(frame);
    }
  };
  const size = new ResizeObserver(() => {
    const dpr = Math.min(devicePixelRatio, 2);
    W = host.clientWidth;
    H = host.clientHeight;
    if (!W) return;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(uni.size, W, H);
    gl.uniform1f(uni.dpr, dpr);
    draw(performance.now());
  });
  size.observe(host);
  const view = new IntersectionObserver(([e]) => {
    seen = e.isIntersecting;
    wake();
  });
  view.observe(host);
  const move = (ev) => {
    const b = canvas.getBoundingClientRect(),
      x = (ev.clientX - b.left) / b.width,
      y = (ev.clientY - b.top) / b.height;
    want = x > -0.05 && x < 1.05 && y > 0 && y < 1 ? 1 : 0;
    if (want) {
      goal.x = x;
      goal.y = Math.max(0.05, (y - 0.3) / 0.62);
    }
  };
  if (!calm) addEventListener('pointermove', move, { passive: true });
  return () => {
    alive = false;
    size.disconnect();
    view.disconnect();
    removeEventListener('pointermove', move);
    canvas.remove();
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  };
}
