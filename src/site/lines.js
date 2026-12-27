// The cover's lines, continued through the projects. Every spread has its own drawing of them: it splits where a payout splits, straightens where a photo is straightened,
// and jumps where a log does. The lines part around the words, so text stays clear.
// Each drawing is part of its page and scrolls with it, exactly as smoothly as the words do.

import { hex6 } from '../storm/stage';

const LINES = 58,
  COLS = 420,
  REST = 160, // milliseconds without scrolling before a drawing moves again
  MOST = 2.6e6, // dots in one drawing
  PHONE = matchMedia('(pointer: coarse)').matches,
  WORDS = 4; // most blocks of text the lines can avoid on a spread

const VERT = `#version 300 es
in vec3 at;                 // x across, side of the line, which line
uniform vec2 size;          // CSS pixels
uniform vec2 part;          // the piece of that height the spread shows: its top and its height
uniform float time, dpr;
uniform float prog;         // how far you have scrolled through the spread
uniform int which;
uniform vec4 words[${WORDS}];     // centre and half size of the text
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
float around(float y, float x, int id, float s, float q){
  for (int i = 0; i < ${WORDS}; i++) {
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
  float y = around(path(which, s, u, prog) * size.y, x, which, s, prog);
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
  gl_Position = vec4(u * 2. - 1., 1. - (y - part.x + at.y * half_) / part.y * 2., 0., 1.);
}`;
const FRAG = `#version 300 es
precision highp float;
in float hero;
uniform vec3 on, mark;
out vec4 o;
void main(){
  float a = hero > .5 ? 1. : .42;
  o = vec4((hero > .5 ? mark : on) * a, a);
}`;

/** Text blocks that sit close together count as one, so no lines get squeezed between them. */
function blocks(els, x, y) {
  const out = [];
  for (const el of els) {
    const r = el.getBoundingClientRect();
    if (!r.width) continue;
    let b = [r.left - 14 - x, r.top - 26 - y, r.right + 14 - x, r.bottom + 16 - y];
    for (let i = out.length - 1; i >= 0; i--) {
      const o = out[i];
      if (b[0] < o[2] + 40 && o[0] < b[2] + 40 && b[1] < o[3] + 90 && o[1] < b[3] + 90) {
        b = [Math.min(b[0], o[0]), Math.min(b[1], o[1]), Math.max(b[2], o[2]), Math.max(b[3], o[3])];
        out.splice(i, 1);
      }
    }
    out.push(b);
  }
  return out.map((b) => b.map(Math.round));
}
/** The words of a spread, with its name the way it stands once the page is in place. */
function around({ el, words }, x, y) {
  const was = el.style.getPropertyValue('--t');
  if (was) el.style.setProperty('--t', 1);
  const text = blocks(words, x, y);
  if (was) el.style.setProperty('--t', was);
  return text;
}
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex6(hex).slice(i, i + 2), 16) / 255);

/**
 * Draws the lines behind the given spreads: { el, id, words }, where id picks the drawing
 * and words are the elements to avoid. Returns { draw, stop }, or null when the browser can't.
 * Every drawing is made ahead of time and then scrolls with its page: to draw it again with every step of the scrolling
 * takes the time that the 3D needs to move evenly. With `touchable` the pointer presses the lines apart while the page rests.
 */
export function mountLines(list, { live = false, touchable = false }) {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    premultipliedAlpha: true,
    antialias: true,
  });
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
  const uni = Object.fromEntries(['size', 'part', 'time', 'dpr', 'prog', 'which', 'words', 'hand', 'on', 'mark', 'live'].map((n) => [n, at(n)]));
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

  const spreads = list.map(({ el, id, words }) => {
    const css = getComputedStyle(el),
      sheet = document.createElement('canvas');
    sheet.className = 'lines';
    sheet.setAttribute('aria-hidden', 'true');
    const field = el.querySelector('.field');
    field ? field.after(sheet) : el.prepend(sheet);
    return {
      el,
      id,
      words,
      sheet,
      pen: sheet.getContext('2d'),
      key: '',
      on: rgb(css.getPropertyValue('--on').trim()),
      mark: rgb(css.getPropertyValue('--mark').trim()),
    };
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
  if (touchable) addEventListener('pointermove', move, { passive: true });
  let H = innerHeight,
    was = scrollY,
    screen = '',
    moved = 0; // the last moment the page moved
  /** Draws what can be seen, and only when it has changed. */
  function draw(dt, now) {
    H = innerHeight;
    if (scrollY !== was) moved = performance.now();
    was = scrollY;
    const resting = performance.now() - moved > REST;
    let made = false; // one new drawing in a frame is enough
    const dpr = Math.min(devicePixelRatio, innerWidth > 760 ? 2 : 1.5, Math.max(1, Math.sqrt(MOST / (innerWidth * H))));
    // on a phone the height changes in the middle of a movement, when the address bar goes away. The drawings keep theirs, so they stay
    if (screen !== (screen = `${innerWidth}|${PHONE || H}`)) for (const s of spreads) s.key = '';
    if (performance.now() - hand.moved > 140) hand.want = 0;
    hand.press += (hand.want - hand.press) * (1 - Math.exp(-dt * (hand.want ? 9 : 4)));
    hand.ring *= Math.exp(-dt * 1.9);
    if (hand.press < 0.004) hand.press = 0;
    if (hand.ring < 0.004) hand.ring = 0;
    for (const s of spreads) {
      const r = s.el.getBoundingClientRect();
      const seen = r.bottom > 0 && r.top < H;
      if (s.key && (!resting || !seen)) continue; // it is there already
      if (!s.key && !seen && made) continue;
      const box = s.sheet.getBoundingClientRect(),
        w = Math.round(box.width * dpr),
        h = Math.round(box.height * dpr);
      if (!w || !h) continue;
      const tall = Math.max(H, box.height), // the drawing is as high as the screen; a lower spread shows its middle
        top = (tall - box.height) / 2,
        text = s.key ? s.text : around(s, box.left, box.top - top),
        x = hand.x - box.left,
        y = hand.y - box.top + top,
        touched = hand.press + hand.ring > 0 && y > -160 && y < tall + 160,
        key = `${w}|${h}|${touched && [x, y, hand.press, hand.ring, now]}|${live && s.key && Math.floor(now * 11)}`;
      if (key === s.key) continue; // nothing moved
      made = true;
      s.key = key;
      s.text = text;
      if (canvas.width !== w || canvas.height !== h) Object.assign(canvas, { width: w, height: h });
      if (s.sheet.width !== w || s.sheet.height !== h) Object.assign(s.sheet, { width: w, height: h });
      gl.viewport(0, 0, w, h);
      const words = new Float32Array(WORDS * 4);
      text.slice(0, WORDS).forEach(([x0, y0, x1, y1], k) => words.set([(x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2, (y1 - y0) / 2], k * 4));
      gl.uniform2f(uni.size, box.width, tall);
      gl.uniform2f(uni.part, top, box.height);
      gl.uniform1f(uni.dpr, dpr);
      gl.uniform4fv(uni.words, words);
      gl.uniform1i(uni.which, s.id);
      gl.uniform1f(uni.prog, 1);
      gl.uniform1f(uni.time, now);
      gl.uniform1f(uni.live, live ? 1 : 0);
      gl.uniform4f(uni.hand, x, y, touched ? hand.press : 0, touched ? hand.ring : 0);
      gl.uniform3fv(uni.on, s.on);
      gl.uniform3fv(uni.mark, s.mark);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, v.length / 3);
      s.pen.clearRect(0, 0, w, h);
      s.pen.drawImage(canvas, 0, 0);
    }
  }
  const stop = () => {
    removeEventListener('pointermove', move);
    for (const s of spreads) s.sheet.remove();
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  };
  return { draw, stop };
}
