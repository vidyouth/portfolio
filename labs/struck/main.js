// "After the strike": the calm site, and twelve things one bolt of lightning could turn it into.
import * as THREE from 'three';
import modelsData from './data/models.bin';
import lightUrl from './data/light.webp';
import { readLetters, readModels, row } from './shapes';
import { NOISE, U } from './looks/common';
import calm from './looks/calm';
import glass from './looks/glass';
import show from './looks/show';
import mercury from './looks/mercury';
import quick from './looks/quick';
import dust from './looks/dust';
import storm from './looks/storm';
import tesla from './looks/tesla';
import hole from './looks/hole';
import orbit from './looks/orbit';
import aurora from './looks/aurora';
import prism from './looks/prism';
import diamond from './looks/diamond';
import eclipse from './looks/eclipse';

const MAKE = { calm, eclipse, tesla, show, glass, mercury, quick, dust, storm, hole, orbit, aurora, prism, diamond }, LOOKS = Object.keys(MAKE).slice(1);
const V = 6.3, HIT = 0.42, OPEN = 0.95, MOVE = 1.9; // screen height in units; when it lands; how long it spreads; how long things move
const $ = (s) => document.querySelector(s), canvas = $('#stage'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (x) => Math.min(1, Math.max(0, x)), ease = (x) => 1 - (1 - clamp(x)) ** 4, mix = (a, b, k) => a + (b - a) * k;

const gl = new THREE.WebGLRenderer({ canvas, powerPreference: 'high-performance', antialias: false });
gl.shadowMap.enabled = true;
gl.shadowMap.type = THREE.VSMShadowMap;
const target = () => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
const A = target(), B = target();

/* ---- the jagged edge, the same one in the shader and in the page text's clip ---- */
const tri = (a) => Math.abs((((a / 6.283185) % 1) + 1) % 1 - 0.5) * 4 - 1;
const TEETH = [[5, 1.3, 0.12], [11, 0.4, 0.075], [23, 2.1, 0.035]];
const jag = (a, seed) => 1 + TEETH.reduce((s, [n, p, g]) => s + g * tri(a * n + p + seed), 0);
const post = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
  depthTest: false, depthWrite: false,
  uniforms: { a: { value: A.texture }, b: { value: B.texture }, r: { value: 0 }, at: { value: new THREE.Vector2() }, asp: { value: 1 }, dim: { value: 0 }, seed: { value: 0 }, heat: { value: 0 }, hot: { value: new THREE.Color() }, flash: { value: 0 }, shake: { value: new THREE.Vector2() }, glowA: { value: 0 }, glowB: { value: 0 }, grain: { value: 0 }, clock: { value: 0 } },
  vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader: `${NOISE}
varying vec2 vUv;uniform sampler2D a,b;uniform float r,asp,dim,seed,heat,flash;uniform vec2 at,shake;uniform vec3 hot;uniform float glowA,glowB,grain,clock;
// light spilling over the edges of bright things, read from smaller and smaller copies of the picture
vec3 spill(sampler2D t,vec2 uv){vec3 s=vec3(0.);for(int l=0;l<5;l++){float L=float(l)+2.,p=exp2(L)*.0007;vec3 k=vec3(0.);for(int i=0;i<4;i++){float a=float(i)*1.5708+L*.6;k+=min(textureLod(t,uv+vec2(cos(a)/asp,sin(a))*p,L).rgb,vec3(6.));}k=max(vec3(0.),k-.4);s+=k*.25*(1.-float(l)*.1);}return s*.25;}
vec3 seeA(vec2 u){vec3 c=texture2D(a,u).rgb;return glowA>0.?c+spill(a,u)*glowA:c;}
vec3 seeB(vec2 u){vec3 c=texture2D(b,u).rgb;return glowB>0.?c+spill(b,u)*glowB:c;}
float tri(float x){return abs(fract(x/6.283185)-.5)*4.-1.;}
void main(){
 vec2 d=(vUv-at)*vec2(asp,1.);float an=atan(d.y,d.x),len=length(d);
 float edge=r*(1.${TEETH.map(([n, p, g]) => `+${g}*tri(an*${n}.+${p}+seed)`).join('')});
 float k=len-edge,near=exp(-abs(k)*16.)*heat;
 vec2 uv=vUv+shake-normalize(d+1e-4)*near*.035;
 vec3 c=k>0.?seeA(uv)*(1.-dim*.8):seeB(uv);
 c+=(hot*exp(-abs(k)*22.)*1.2+vec3(1.4)*exp(-abs(k)*150.))*heat;
 c+=vec3(1.,.98,.94)*flash*exp(-len*1.7);
 c+=(h21(vUv*913.+fract(clock)*17.)-.5)*(grain*sqrt(max(c.g,.02))+.004);
 gl_FragColor=vec4(max(c,0.),1.);
 #include <colorspace_fragment>
}` }));
post.frustumCulled = false;
const P = post.material.uniforms, postScene = new THREE.Scene().add(post), postCam = new THREE.Camera();

/* ---- a page dressed five ways ---- */
const [buffer, light] = await Promise.all([modelsData.slice().buffer, new THREE.TextureLoader().loadAsync(lightUrl)]);
const { tower, tall, model } = readModels(buffer), thick = readLetters(), thin = readLetters({ depth: 0.02, bevel: 0 });
const size = { W: 1, V, wide: true, dpr: 1, slow: 1 }, worlds = {};
/** Ways to set the name, measured with a look's own letters. */
const rowsOf = (thick) => ({
  one: (w, h = Infinity, tight = 0.93) => row(thick, w, h, tight),
  /** VID over YUTH: [x, y, scale] for each letter. */
  two(h) {
    const a = thick.slice(0, 3), b = thick.slice(3), gap = 0.95, s = Math.min(h, (size.W * 0.95) / (b.reduce((n, g) => n + g.w, 0) * gap));
    const width = (l) => l.reduce((n, g) => n + g.w, 0) * gap * s, left = size.wide ? size.W * 0.465 : 0;
    return [...row(a, 99, s, gap).map(([x]) => [x - (left && left - width(a) / 2), s * 0.53, s]), ...row(b, 99, s, gap).map(([x]) => [x - (left && left - width(b) / 2), -s * 0.53, s])];
  },
});
const calmPoses = ({ W, wide }) => ({
  letters: row(thin, W * 0.92, Infinity, 1).map(([x, s]) => ({ p: [x, -V / 2 + V * 0.018 + s / 2, 0], r: [0, 0, 0], s })),
  tower: { p: wide ? [W * 0.146, V * 0.035, 0] : [0, -V * 0.13, 0], r: [0.5, 0.785, 0], s: wide ? 0.82 : 0.6, spin: 0 },
  model: { p: wide ? [W * 0.16, -V * 0.08, 0] : [0, V * 0.2, 0], r: [0.62, 0.6, 0], s: wide ? 1.75 : 0.95, spin: 0 },
});
/** A look is only built when it is first needed. */
function world(name) {
  if (worlds[name]) return worlds[name];
  const w = MAKE[name]({ light }), letters = name === 'calm' ? thin : w.letterShape ? readLetters(w.letterShape) : thick;
  const parts = () => ({ tower: w.dress(tower, 'tower'), model: w.dress(model, 'model'), letters: letters.map((g, i) => w.dress(g, 'letter', false, i)) });
  Object.assign(w, { name, parts: parts(), camera: new THREE.PerspectiveCamera(w.camera?.fov ?? 18, 1, 0.5, 80), eye: w.camera?.y ?? 0, now: null });
  const root = new THREE.Group().add(w.parts.tower, w.parts.model, ...w.parts.letters);
  w.scene.add(root);
  if (w.mirror !== undefined) {
    // the same things again, upside down under the floor
    const m = (w.twin = { tower: w.dress(tower, 'tower', true), model: w.dress(model, 'model', true), letters: letters.map((g, i) => w.dress(g, 'letter', true, i)) });
    const under = new THREE.Group().add(m.tower, m.model, ...m.letters);
    under.scale.y = -1; under.position.y = 2 * w.mirror;
    w.scene.add(under);
  }
  w.plan = w.poses ?? calmPoses;
  w.rows = rowsOf(name === 'calm' ? thick : letters);
  frame(w);
  return (worlds[name] = w);
}
function frame(w) {
  const { W, wide } = size, far = V / 2 / Math.tan((w.camera.fov * Math.PI) / 360);
  w.camera.aspect = W / V;
  w.camera.far = far + 30; w.camera.updateProjectionMatrix();
  w.far = far;
  w.poses_ = w.plan({ W, V, wide, tall, rows: w.rows });
}

/* ---- where everything stands ---- */
const state = { from: 'calm', to: 'calm', t: 99, s: 0, x: 0.5, y: 0.5, clock: 0, spun: 0 };
const pointer = { x: 9, y: 9, seen: -99 };
/** One thing's place in a look: resting pose, idle movement and how far the page has scrolled. */
function rest(w, kind, i) {
  const o = kind === 'letters' ? w.poses_.letters[i] : w.poses_[kind], t = state.clock, s = state.s, side = w.mirror !== undefined;
  const p = [...o.p], r = [...o.r];
  if (o.spin && !still) r[1] += o.spin * t;
  if (o.roll && !still) r[0] += o.roll * t;
  if (o.sway && !still) { r[1] += Math.sin(t * 0.6 + i * 1.7) * o.sway; p[1] += Math.sin(t * 0.5 + i * 2.3) * 0.05; }
  const away = kind === 'model' ? s - 1 : s;
  if (side) p[0] += (kind === 'model' ? away : -away * (1 + (i ?? 0) * 0.05)) * -size.W * (kind === 'model' ? 1.1 : -1.25) * (kind === 'model' ? 1 : -1);
  else p[1] += away * V * (kind === 'tower' ? 1.35 : 1.12);
  return { p, r, s: o.s };
}
const turn = (from, to) => { const T = Math.PI * 2; return from + ((((to - from) % T) + T * 1.5) % T) - Math.PI; };
function place(w, before, age) {
  const set = (kind, i) => {
    const to = rest(w, kind, i), obj = i === undefined ? w.parts[kind] : w.parts[kind][i], twin = w.twin && (i === undefined ? w.twin[kind] : w.twin[kind][i]);
    let { p, r, s } = to;
    if (before && age < MOVE + 0.6) {
      const a = rest(before, kind, i), k = ease((age - 0.12 - (i ?? 0) * 0.045) / MOVE);
      p = a.p.map((x, n) => mix(x, p[n], k)); s = mix(a.s, s, k);
      // the building turns right round once, like someone at the end of a runway
      r = a.r.map((x, n) => (n === 1 && i === undefined ? mix(x, x + Math.PI * 2 + (turn(x, r[1]) - x), k) : mix(x, r[n], k)));
    }
    for (const o of [obj, twin]) if (o) {
      o.position.set(...p); o.rotation.set(...r); o.scale.setScalar(s);
      o.visible = kind === 'model' ? state.s > 0.01 : state.s < 0.99;
    }
  };
  set('tower'); set('model'); w.parts.letters.forEach((_, i) => set('letters', i));
}
function draw(name, into, before, age, dim) {
  const w = world(name);
  place(w, before && world(before), age);
  const lean = still ? 0 : clamp(1) * 0.22, mx = Math.max(-1, Math.min(1, U.mouse.value.x / (size.W / 2)));
  w.camera.position.set(name === 'calm' ? 0 : mx * lean, w.eye, w.far); w.camera.lookAt(0, w.eye * 0.35, 0);
  U.age.value = age;
  w.update?.({ dim, s: state.s, age, clock: state.clock, W: size.W, parts: w.parts, still: still || paused, point: U.mouse.value, mouse: { x: clamp(U.mouse.value.x / 8 + 0.5) * 8 - 4, y: clamp(U.mouse.value.y / 8 + 0.5) * 8 - 4 } });
  w.before?.(gl, w.camera);
  gl.setRenderTarget(into); gl.render(w.scene, w.camera); gl.setRenderTarget(null);
}

/* ---- the bolt ---- */
const sky = $('#bolt'), pen = sky.getContext('2d');
let bolt = [];
function forge(x, y) {
  const W = innerWidth, split = (a, b, rough, out) => { const len = Math.hypot(b[0] - a[0], b[1] - a[1]); if (len < 9) return out.push(b); const m = [(a[0] + b[0]) / 2 + (Math.random() - 0.5) * len * rough, (a[1] + b[1]) / 2 + (Math.random() - 0.5) * len * rough * 0.5]; split(a, m, rough, out); split(m, b, rough, out); };
  const main = [[x + (Math.random() - 0.5) * W * 0.35, -20]]; split(main[0], [x, y], 0.42, main);
  bolt = [{ w: 9, l: main }];
  for (let i = 0; i < 7; i++) { const a = main[Math.floor((0.12 + Math.random() * 0.75) * main.length)], side = Math.random() < 0.5 ? -1 : 1, len = 90 + Math.random() * 260, l = [a]; split(a, [a[0] + side * len, a[1] + len * (0.5 + Math.random() * 0.7)], 0.5, l); bolt.push({ w: 3.2, l }); }
}
function strike(t, colour) {
  const life = t < HIT - 0.09 ? 0 : t < HIT ? (t - HIT + 0.09) / 0.09 : Math.exp(-(t - HIT) * 5.5);
  sky.style.display = life > 0.02 ? 'block' : 'none';
  if (life <= 0.02) return;
  const d = Math.min(devicePixelRatio, 2);
  if (sky.width !== innerWidth * d) { sky.width = innerWidth * d; sky.height = innerHeight * d; }
  pen.setTransform(d, 0, 0, d, 0, 0); pen.clearRect(0, 0, innerWidth, innerHeight); pen.lineJoin = 'miter'; pen.miterLimit = 3;
  const grown = clamp((t - HIT + 0.09) / 0.09), fat = t < HIT ? 0.6 : life;
  for (const [style, k, blur] of [[colour, 3.2, 40], ['#fff', 1, 12]]) for (const { w, l } of bolt) {
    const n = Math.max(2, Math.floor(l.length * grown));
    pen.beginPath(); l.slice(0, n).forEach(([x, y], i) => pen[i ? 'lineTo' : 'moveTo'](x, y));
    pen.strokeStyle = style; pen.shadowColor = colour; pen.shadowBlur = blur; pen.globalAlpha = k > 1 ? 0.45 * life : Math.min(1, life * 1.6); pen.lineWidth = Math.max(0.6, w * k * fat); pen.stroke();
  }
  pen.shadowBlur = 0; pen.globalAlpha = 1;
}
let audio = null;
function thunder() {
  if (!audio) return;
  const n = audio.sampleRate * 3.2, b = audio.createBuffer(1, n, audio.sampleRate), d = b.getChannelData(0);
  let low = 0; for (let i = 0; i < n; i++) { const t = i / audio.sampleRate; low = low * 0.985 + (Math.random() * 2 - 1) * 0.06; d[i] = (Math.random() * 2 - 1) * Math.exp(-t * 26) * 0.5 + low * 2.2 * Math.exp(-t * 1.5) * (0.7 + 0.3 * Math.sin(t * 17 + Math.sin(t * 5))); }
  const s = audio.createBufferSource(), g = audio.createGain(); s.buffer = b; g.gain.value = 0.5; s.connect(g).connect(audio.destination); s.start();
}

/* ---- the page's words, cut by the same edge ---- */
const pages = Object.fromEntries(Object.keys(MAKE).map((n) => [n, $(`.page[data-look="${n}"]`)]));
function words(r) {
  const on = state.t < 9, h = innerHeight, y0 = scrollY;
  for (const [n, el] of Object.entries(pages)) {
    const inn = n === state.to, out = on && n === state.from && state.from !== state.to;
    el.hidden = !inn && !out;
    el.inert = !inn;
    if (!on || r > 3) { el.style.clipPath = ''; if (out) el.hidden = true; continue; }
    let d = '';
    for (let i = 0; i < 140; i++) { const a = (i / 140) * Math.PI * 2, R = r * jag(a, P.seed.value) * h; d += `${i ? 'L' : 'M'}${(state.x * innerWidth + Math.cos(a) * R).toFixed(0)} ${(state.y * h - Math.sin(a) * R + y0).toFixed(0)}`; }
    if (inn) el.style.clipPath = `path("${d}Z")`;
    else if (out) el.style.clipPath = `path(evenodd,"M0 0H${innerWidth}V${h * 4}H0Z${d}Z")`;
  }
}

/* ---- each frame ---- */
const HOT = { calm: '#ffe2b0', glass: '#ffb14a', show: '#9db8ff', mercury: '#d8c4ff', quick: '#d8c4ff', dust: '#7ea6ff', storm: '#a9c8ff', tesla: '#4a66ff', eclipse: '#ff8a3a', hole: '#ffe6c4', orbit: '#6fb4ff', aurora: '#4dffb0', prism: '#ffffff', diamond: '#e6ecff' };
let landed = true;
function render() {
  const { t, from, to } = state, busy = t < HIT + MOVE + 0.6 && from !== to, age = busy ? t - HIT : t - HIT + 0.001;
  const open = busy ? Math.max(0, t - HIT) / OPEN : 1, r = open >= 1 ? 9 : open <= 0 ? 0 : 0.03 + 2.6 * open ** 1.7;
  const dim = busy && to !== 'calm' ? clamp(t / HIT) ** 1.5 : 0, shake = t > HIT && t < HIT + 0.5 && busy && to !== 'calm' ? Math.exp(-(t - HIT) * 8) * 0.012 : 0;
  Object.assign(P.shake.value, { x: Math.sin(t * 91) * shake, y: Math.cos(t * 77) * shake });
  P.at.value.set(state.x, 1 - state.y); P.asp.value = size.W / V; P.r.value = r; P.dim.value = from === 'calm' ? dim * 0.35 : dim;
  P.heat.value = r > 3 ? 0 : clamp(open * 14) * (1 - open * 0.55); P.hot.value.set(HOT[to]);
  P.flash.value = busy && to !== 'calm' && t > HIT ? Math.exp(-(t - HIT) * 9) * 0.85 : 0;
  U.time.value = P.clock.value = state.clock;
  P.glowA.value = world(from).bloom ?? 0; P.glowB.value = world(to).bloom ?? 0; P.grain.value = r > 3 ? world(to).grain ?? 0 : 0;
  if (busy && r < 3) draw(from, A, null, 99, dim);
  if (r > 0) draw(to, B, busy ? from : null, Math.max(0, age), 0);
  gl.render(postScene, postCam);
  strike(busy && to !== 'calm' ? t : 0, HOT[to]);
  words(r);
  if (busy && t >= HIT && !landed) { landed = true; document.documentElement.dataset.look = to; if (to !== 'calm') thunder(); }
}
function resize() {
  const w = innerWidth, h = innerHeight;
  Object.assign(size, { W: (V * w) / h, wide: w / h > 0.95 });
  gl.setPixelRatio(1); 
  const d = Math.min(devicePixelRatio, world(state.to).dpr ?? 1.6) * size.slow;
  gl.setSize(Math.round(w * d), Math.round(h * d), false);
  for (const x of [A, B]) x.setSize(Math.round(w * d), Math.round(h * d));
  U.res.value.set(w * d, h * d);
  Object.values(worlds).forEach(frame);
}
/** Lightning lands on the building and everything becomes `to`. */
function become(to) {
  if (state.t < 1.2) return;
  if (to === state.to && to !== 'calm') state.to = 'calm'; // the same look again: see it from the calm page
  if (to === state.to) return;
  Object.assign(state, { from: state.to, to, t: still ? 90 : to === 'calm' ? HIT : 0 });
  if (still) state.from = to;
  const at = (state.s < 0.5 ? world(state.from).poses_.tower : world(state.from).poses_.model).p;
  state.x = 0.5 + at[0] / size.W; state.y = 0.5 - at[1] / V;
  P.seed.value = Math.random() * 6;
  U.hit.value.set(at[0], at[1], at[2] + 0.6);
  forge(state.x * innerWidth, state.y * innerHeight);
  world(to); landed = still; document.documentElement.dataset.look = still ? to : document.documentElement.dataset.look;
  document.querySelectorAll('.lab [aria-pressed][data-go]').forEach((b) => { b.setAttribute('aria-pressed', b.dataset.go === to); if (b.dataset.go === to) b.parentElement.scrollTo({ left: b.offsetLeft - b.parentElement.clientWidth / 2 + b.offsetWidth / 2, behavior: still ? 'instant' : 'smooth' }); });
  $('#say').textContent = to === 'calm' ? 'The sky is clear.' : `Struck: ${$(`.lab [data-go="${to}"]`).textContent}.`;
  resize();
  kick();
}

let last = 0, running = false, slowly = 0, paused = false;
function tick(now) {
  if (paused || document.hidden) return (running = false);
  const gap = now - last, dt = Math.min(0.05, gap / 1000); last = now;
  state.t += dt; state.clock += still ? 0 : dt;
  if (!still && now - pointer.seen > 4000) { const show = state.to === 'show', c = state.clock; U.mouse.value.lerp(TMP.set((show ? worlds.show?.poses_.tower.p[0] ?? 0 : 0) + Math.sin(c * 0.45) * size.W * (show ? 0.08 : 0.38), Math.cos(c * 0.62) * V * 0.28, 0), 0.03); }
  else U.mouse.value.lerp(TMP.set(pointer.x, pointer.y, 0), 0.14);
  const s = clamp(scrollY / innerHeight); state.s = still ? s : mix(state.s, s, 1 - Math.exp(-dt * 11));
  render();
  // if a computer can't keep up, draw fewer dots rather than fewer frames
  if (state.t > 4) { slowly = gap > 24 ? slowly + 1 : Math.max(0, slowly - 0.5); if (slowly > 30 && size.slow > 0.5) { size.slow *= 0.8; slowly = 0; resize(); } }
  requestAnimationFrame(tick);
}
const TMP = new THREE.Vector3();
function kick() { if (!running && !paused) { running = true; last = performance.now(); requestAnimationFrame(tick); } }

addEventListener('pointermove', (e) => Object.assign(pointer, { x: (e.clientX / innerWidth - 0.5) * size.W, y: (0.5 - e.clientY / innerHeight) * V, seen: performance.now() }));
addEventListener('resize', resize);
document.addEventListener('visibilitychange', kick);
document.addEventListener('click', (e) => { const b = e.target.closest('[data-go]'); if (b) become(b.dataset.go === 'next' ? LOOKS[(LOOKS.indexOf(state.to) + 1) % LOOKS.length] : b.dataset.go); });
addEventListener('keydown', (e) => { if (!e.metaKey && !e.ctrlKey && !e.altKey) { const here = LOOKS.indexOf(state.to), n = e.key === 'ArrowRight' ? LOOKS[(here + 1) % LOOKS.length] : e.key === 'ArrowLeft' ? LOOKS[(Math.max(here, 0) + LOOKS.length - 1) % LOOKS.length] : LOOKS[e.key - 1] ?? (e.key === '0' || e.key === 'Escape' ? 'calm' : null); if (n) become(n); } });
$('#sound').addEventListener('click', (e) => { audio = audio ? (audio.close(), null) : new AudioContext(); e.currentTarget.setAttribute('aria-pressed', !!audio); });
resize(); U.mouse.value.set(9, 9, 0);
document.body.classList.add('ready');
if (location.hash === '#still') paused = true;
/** For checking one moment at a time without waiting for the clock. */
window.lab = (o) => { paused = true; const { mouse, ...rest } = o; Object.assign(state, { from: 'calm', to: 'calm', t: 99, clock: 3 }, rest); if (mouse) U.mouse.value.set(...mouse, 0); if (o.from !== o.to) { const at = world(state.from).poses_.tower.p; state.x = 0.5 + at[0] / size.W; state.y = 0.5 - at[1] / V; U.hit.value.set(at[0], at[1], at[2] + 0.6); P.seed.value = 1; if (!bolt.length) forge(state.x * innerWidth, state.y * innerHeight); } landed = true; document.documentElement.dataset.look = o.to; resize(); render(); return canvas.toDataURL ? 1 : 0; };
kick();
// get the other looks ready while nothing is happening, so that a strike never waits
const ready = () => { const n = LOOKS.find((l) => !worlds[l]); if (!n || paused) return; if (state.t > MOVE + 1) { const w = world(n); gl.compile(w.scene, w.camera); } setTimeout(ready, 700); };
setTimeout(ready, 900);
