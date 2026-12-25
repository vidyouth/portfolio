// The cover's lines, continued through the projects. One set of lines crosses every
// spread: it splits where a payout splits, straightens where a photo is straightened,
// and jumps where a log does. The lines part around the words, so text stays clear.

import { hex6 } from '../storm/stage';

const LINES = 58,
  COLS = 420,
  WORDS = 4; // most blocks of text the lines can avoid on a spread

const VERT = `#version 300 es
in vec3 at;                 // x across, side of the line, which line
uniform vec2 size;          // CSS pixels
uniform float mixed, time, dpr;
uniform vec2 prog;          // how far you have scrolled through each spread
uniform ivec2 which;
uniform vec4 words[${WORDS * 2}];     // centre and half size of the text on both spreads
uniform float live;         // 1 when the marked line carries a current
uniform vec4 hand;          // pointer, how hard it presses, and the ringing it leaves
out float hero;

float hash(float n){ return fract(sin(n * 127.1) * 43758.5453); }
float noise(float x, float r){ float i = floor(x), f = x - i; f = f*f*(3.-2.*f); return mix(hash(i + r*57.), hash(i + 1. + r*57.), f) * 2. - 1.; }
float bump(float x, float c, float w){ x = (x - c) / w; return exp(-x*x); }
float nearest(float s, float n){ return (floor(s * n * .9999) + .5) / n; }

// Where line s (0 to 1, from the top) is at u (0 to 1, from the left), in screen heights.
float plain(float s){ return -.04 + s * 1.08; }
float path(int id, float s, float u, float q){
  float y = plain(s);
  if (id == 0) {            // ReferrAI: one stream becomes three, and three become nine
    float a = smoothstep(.16, .42, u - .06 * (1. - q)), b = smoothstep(.5, .78, u - .06 * (1. - q));
    float c = .5 + (nearest(s, 3.) - .5) * .92 * a;
    c = mix(c, .04 + nearest(s, 9.) * .94, b);
    float inside = mix(mix(s - .5, (s - nearest(s, 3.)) * 1., a), s - nearest(s, 9.), b);
    return c + inside * mix(mix(.16, .3, a), .62, b);
  }
  if (id == 1) {            // RectifyCLIP: lines running to a vanishing point, then level
    float fan = .43 + (s - .5) * mix(2.1, .3, u) + (1. - u) * .04;
    return mix(fan, y, q * .8);
  }
  if (id == 2) {            // LogPulse: quiet, and one incident
    float g = bump(s, .62, .3);
    float w = sin((u - .787) * 95.) * bump(u, .787, .055) * .24 + bump(u, .787, .012) * .34;
    return y - w * g * (.15 + .85 * q) + noise(u * 90., s * 60.) * .0045;
  }
  if (id == 3) {            // Vulnerability triage: level courses, and one that is out of place
    float in_ = smoothstep(.30, .306, u) - smoothstep(.455, .461, u);
    return y - in_ * bump(s, .56, .055) * .055 * (.2 + .8 * q);
  }
  if (id == 4) {            // IntentBridge: loose on one side, in order on the other
    float loose = 1. - smoothstep(.02, .72, u + (q - 1.) * .3);
    return y + (noise(u * 7., s * 31.) * .08 + noise(u * 19., s * 73.) * .018) * loose;
  }
  if (id == 5) {            // Floor plans: right angles only, like stairs in section
    float k = u * 9. + .4, f = smoothstep(.47, .53, fract(k));
    return -.06 + s * 1.75 - (floor(k) + f) * .078 * (.35 + .65 * q);
  }
  if (id == 6) {            // Quill: pages turned around one point
    float a = (u - .5) * 3.4 + (q - .5) * .9;
    return .5 + (s - .5) * 1.12 * cos(a) + sin(a) * .02;
  }
  float k = u * 8., g = floor(k) + smoothstep(.86, 1., fract(k)); // HackForge: gate after gate
  return .47 + (s - .5) * 1.2 * pow(.8, g * (.45 + .55 * q));
}
float around(float y, float x, int from, int id, float s, float q){
  for (int i = from; i < from + ${WORDS}; i++) {
    vec4 b = words[i];
    if (b.z <= 0.) continue;
    // each line keeps to one side of the text for its whole length
    float side = path(id, s, b.x / size.x, q) * size.y < b.y ? -1. : 1.;
    float w = smoothstep(b.z + 130., b.z, abs(x - b.x)), d = max(0., (y - b.y) * side), reach = b.w * 1.7 + 70.;
    if (d < reach) y = mix(y, b.y + side * (b.w + d * (reach - b.w) / reach), w);
  }
  return y;
}
float height(float u, float s){
  float x = u * size.x;
  float a = around(path(which.x, s, u, prog.x) * size.y, x, 0, which.x, s, prog.x);
  float b = around(path(which.y, s, u, prog.y) * size.y, x, ${WORDS}, which.y, s, prog.y);
  float y = mix(a, b, smoothstep(0., 1., clamp(mixed * 1.5 - u * .5, 0., 1.)));
  // the pointer presses the lines apart; when it leaves they ring out along their length
  float dx = (x - hand.x) / 120., dy = y - hand.y;
  y += (dy < 0. ? -1. : 1.) * hand.z * 26. * exp(-dx*dx - dy*dy / 9000.) * (1. - exp(-dy*dy / 160.));
  return y + hand.w * 7. * sin(abs(dx) * 7. - time * 15.) * exp(-abs(dx) * .55 - dy*dy / 16000.);
}
float tooth(float x, float r){ float i = floor(x); return mix(hash(i + r), hash(i + 1. + r), fract(x)) * 2. - 1.; }
float spark(float u, float beat){ return tooth(u * size.x / 46., beat * 3.) * 13. + tooth(u * size.x / 15., beat * 7.) * 5.; }
void main(){
  float u = at.x, s = at.z, y = height(u, s);
  float slope = (height(u + .0012, s) - height(u - .0012, s)) / (size.x * .0024);
  hero = step(abs(s - 33. / 57.), .004);
  if (live > 0. && hero > .5) { // it jumps from place to place like a spark
    float beat = floor(time * 11.);
    y += spark(u, beat);
    slope += (spark(u + .0024, beat) - spark(u - .0024, beat)) / (size.x * .0048);
  }
  // a steep line has to be drawn taller to look as thick
  float half_ = (mix(.55, 1.6 + live * 1.1, hero) + (dpr < 1.4 ? .1 : 0.)) * min(sqrt(1. + slope * slope), 7.);
  gl_Position = vec4(u * 2. - 1., 1. - (y + at.y * half_) / size.y * 2., 0., 1.);
}`;
const FRAG = `#version 300 es
precision highp float;
in float hero;
uniform vec2 size;
uniform float dpr;
uniform vec4 edges;       // top and bottom of both spreads on the screen
uniform vec3 upper, lower, upperHero, lowerHero;
out vec4 o;
void main(){
  float y = size.y - gl_FragCoord.y / dpr;
  bool first = y >= edges.x && y < edges.y;
  if (!first && (y < edges.z || y > edges.w)) discard;
  vec3 c = hero > .5 ? (first ? upperHero : lowerHero) : (first ? upper : lower);
  float a = hero > .5 ? 1. : .42;
  o = vec4(c * a, a);
}`;

/** Text blocks that sit close together count as one, so no lines get squeezed between them. */
function blocks(els) {
  const out = [];
  for (const el of els) {
    const r = el.getBoundingClientRect();
    if (!r.width) continue;
    let b = [r.left - 14, r.top - 26, r.right + 14, r.bottom + 16];
    for (let i = out.length - 1; i >= 0; i--) {
      const o = out[i];
      if (b[0] < o[2] + 40 && o[0] < b[2] + 40 && b[1] < o[3] + 90 && o[1] < b[3] + 90) {
        b = [Math.min(b[0], o[0]), Math.min(b[1], o[1]), Math.max(b[2], o[2]), Math.max(b[3], o[3])];
        out.splice(i, 1);
      }
    }
    out.push(b);
  }
  return out;
}
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex6(hex).slice(i, i + 2), 16) / 255);

/**
 * Draws the lines behind the given spreads: { el, id, words }, where id picks the drawing
 * and words are the elements to avoid. Returns { draw, stop }, or null when the browser can't.
 */
export function mountLines(before, list, { calm, live = false }) {
  const canvas = document.createElement('canvas');
  canvas.className = 'lines';
  canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: true });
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
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.warn('Lines unavailable', gl.getAttachedShaders(program).map((s) => gl.getShaderInfoLog(s)).join(''), gl.getProgramInfoLog(program));
    return null;
  }
  gl.useProgram(program);
  const at = (n) => gl.getUniformLocation(program, n);
  const uni = Object.fromEntries(
    ['size', 'mixed', 'time', 'dpr', 'prog', 'which', 'words', 'hand', 'edges', 'upper', 'lower', 'upperHero', 'lowerHero', 'live'].map((n) => [n, at(n)]),
  );
  // One strip for all the lines, with empty triangles joining them.
  const v = [];
  for (let k = 0; k < LINES; k++) {
    const s = k / (LINES - 1);
    for (let c = 0; c <= COLS; c++)
      for (const side of [-1, 1]) {
        if (k && !c && side < 0) v.push(0, -1, s);
        v.push(c / COLS, side, s);
        if (c === COLS && side > 0) v.push(1, 1, s);
      }
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
  const l = gl.getAttribLocation(program, 'at');
  gl.enableVertexAttribArray(l);
  gl.vertexAttribPointer(l, 3, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  before.before(canvas);

  const spreads = list.map(({ el, id, words, settle }) => {
    const css = getComputedStyle(el),
      on = css.getPropertyValue('--on').trim(),
      mark = css.getPropertyValue('--mark').trim();
    return { el, id, words, settle, on: rgb(on), hero: rgb(mark) };
  });
  const hand = { x: 0, y: 0, press: 0, ring: 0, want: 0, moved: 0 };
  const move = (ev) => {
    const speed = Math.hypot(ev.clientX - hand.x, ev.clientY - hand.y);
    hand.x = ev.clientX;
    hand.y = ev.clientY;
    hand.want = 1;
    hand.moved = performance.now();
    hand.ring = Math.min(1, hand.ring + speed * 0.004);
  };
  if (!calm) addEventListener('pointermove', move, { passive: true });
  let W = 0,
    H = innerHeight, // never 0: the first drawing divides by it
    was = '',
    shown = false;
  /** The drawing follows the scroll a moment later, so a fast scroll doesn't rush it. */
  const follow = (s, r, dt) => {
    const want = progress(r, s.settle);
    s.q = calm || s.q === undefined || Math.abs(want - s.q) < 0.002 ? want : s.q + (want - s.q) * (1 - Math.exp(-dt * 6));
    return s.q;
  };
  // a spread that settles is finished when it reaches the top of the screen, and then stands still
  const progress = (r, settle) => {
    if (calm) return 1;
    const t = Math.min(1, Math.max(0, settle ? 1 - r.top / H : (H * 0.55 - r.top) / (H * 0.95)));
    return t * t * (3 - 2 * t);
  };
  function draw(dt, now) {
    const w = canvas.clientWidth,
      h = canvas.clientHeight,
      dpr = Math.min(devicePixelRatio, w > 760 ? 2 : 1.5);
    const boxes = spreads.map((s) => s.el.getBoundingClientRect());
    let i = boxes.findIndex((r) => r.bottom > 0 && r.top < h);
    if (i < 0) {
      if (shown) gl.clear(gl.COLOR_BUFFER_BIT);
      shown = false;
      was = '';
      return;
    }
    if (performance.now() - hand.moved > 140) hand.want = 0;
    hand.press += (hand.want - hand.press) * (1 - Math.exp(-dt * (hand.want ? 9 : 4)));
    hand.ring *= Math.exp(-dt * 1.9);
    if (hand.press < 0.004) hand.press = 0;
    if (hand.ring < 0.004) hand.ring = 0;
    const j = Math.min(i + 1, spreads.length - 1),
      a = spreads[i],
      b = spreads[j],
      qa = follow(a, boxes[i], dt),
      qb = i === j ? qa : follow(b, boxes[j], dt);
    const key = `${i}|${qa}|${qb}|${boxes[i].top}|${boxes[i].bottom}|${w}|${h}|${hand.press && hand.x + hand.y * 9 + hand.press}|${(hand.ring || live) && Math.floor(now * (hand.ring ? 1000 : 11))}`;
    if (key === was) return; // nothing moved
    was = key;
    shown = true;
    if (w !== W || h !== H || canvas.width !== Math.round(w * dpr)) {
      W = w;
      H = h;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uni.size, W, H);
      gl.uniform1f(uni.dpr, dpr);
    }
    const edge = boxes[i].bottom,
      next = i === j ? { top: 0, bottom: 0 } : boxes[j],
      touching = i !== j && Math.abs(next.top - edge) < 2; // only neighbours turn into each other
    const words = new Float32Array(WORDS * 8);
    [a, touching ? b : a].forEach((s, n) =>
      blocks(s.words).forEach(([x0, y0, x1, y1], k) => words.set([(x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2, (y1 - y0) / 2], (n * WORDS + k) * 4)),
    );
    gl.uniform4fv(uni.words, words);
    gl.uniform2i(uni.which, a.id, touching ? b.id : a.id);
    gl.uniform2f(uni.prog, qa, qb);
    gl.uniform1f(uni.mixed, !touching ? 0 : Math.min(1, Math.max(0, 1 - edge / h)));
    gl.uniform1f(uni.time, now);
    gl.uniform1f(uni.live, live ? 1 : 0);
    gl.uniform4f(uni.hand, hand.x, hand.y, hand.press, hand.ring);
    gl.uniform4f(uni.edges, boxes[i].top, edge, next.top, next.bottom);
    gl.uniform3fv(uni.upper, a.on);
    gl.uniform3fv(uni.lower, b.on);
    gl.uniform3fv(uni.upperHero, a.hero);
    gl.uniform3fv(uni.lowerHero, b.hero);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, v.length / 3);
  }
  const stop = () => {
    removeEventListener('pointermove', move);
    canvas.remove();
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  };
  return { draw, stop };
}
