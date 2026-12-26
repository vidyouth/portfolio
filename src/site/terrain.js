// The landscape behind the contact form: the same fine lines as the cover, now
// a surface. The land rises under the pointer and settles again when it leaves.

import { hex6, rgb } from '../storm/stage';

const VERT = `#version 300 es
in vec2 at;           // x across, and which side of the line
in float row;
uniform vec2 size;
uniform vec3 hand;    // pointer, and how strongly it lifts
uniform float rows, time, up, dpr;
out float part, lit;
flat out float fill;
float hash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+1.), f.x), f.y);
}
float land(float x, float r){
  vec2 q = vec2(x * 3.1 + 7.3, r * 3.2 + 2.);
  float ridge = 1. - abs(noise(q) * 2. - 1.);
  float fine = 1. - abs(noise(q * 3.1) * 2. - 1.);
  float peak = exp(-pow((x - .5) / .3, 2.) - pow((r - .46) / .3, 2.));
  float edge = smoothstep(0., .16, x) * smoothstep(1., .84, x);
  float h = (pow(ridge, 2.2) * .52 + fine * ridge * .2) * edge * smoothstep(1.05, .5, r) + peak * .52;
  vec2 d = vec2((x - hand.x) * size.x / size.y, r - hand.y);
  h += hand.z * exp(-dot(d, d) / .022) * .34;
  h += .012 * sin(x * 60. - time * 1.6 + r * 9.) * peak;
  return h * up * clamp(size.x / size.y, .5, 1.);
}
void main(){
  float r = row / rows, x = at.x;
  float base = mix(.42, 1.02, r);              // farther rows sit closer together
  float y = base - land(x, r) * .62;
  lit = land(x, r);
  part = at.y;
  fill = at.y == .5 || at.y > 1.5 ? 1. : 0.;
  float yy = y;
  if (at.y > 1.5) yy = base + .004;            // the ground that hides what is behind it: no line behind it is lower than this
  else yy += (at.y - .5) * (1.15 + r * .75) / size.y * (dpr > 1.4 ? 1. : 1.2);
  gl_Position = vec4(x * 2. - 1., 1. - yy * 2., 0., 1.);
}`;
const FRAG = `#version 300 es
precision mediump float;
in float part, lit;
flat in float fill;
uniform vec3 line, ground;
out vec4 o;
void main(){ o = vec4(mix(mix(ground, line, .34 + .66 * smoothstep(.02, .5, lit)), ground, fill), 1.); }`;

const ROWS = 84,
  COLS = 260;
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
  const list = [];
  for (let r = 0; r < ROWS; r++)
    for (const [a, b] of [
      [0.5, 2],
      [0, 1],
    ]) {
      list.push(0, a, r + 0.5);
      for (let c = 0; c <= COLS; c++) list.push(c / COLS, a, r + 0.5, c / COLS, b, r + 0.5);
      list.push(1, b, r + 0.5);
    }
  const v = new Float32Array(list);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW);
  for (const [n, k, o] of [
    ['at', 2, 0],
    ['row', 1, 8],
  ]) {
    const l = gl.getAttribLocation(program, n);
    gl.enableVertexAttribArray(l);
    gl.vertexAttribPointer(l, k, gl.FLOAT, false, 12, o);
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
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, v.length / 3);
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
