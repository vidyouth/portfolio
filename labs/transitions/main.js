// One building, one name, eight looks, and the transitions between them.
import * as THREE from 'three';
import modelsData from '../struck/data/models.bin';
import lightUrl from '../struck/data/light.webp';
import { readLetters, readModels, row } from '../struck/shapes';
import { NOISE, U } from '../struck/looks/common';
import calm from '../struck/looks/calm';
import dust from '../struck/looks/dust';
import tesla from '../struck/looks/tesla';
import orbit from '../struck/looks/orbit';
import city from '../worlds/worlds/city';
import comic from '../worlds/worlds/comic';
import pinball from '../worlds/worlds/pinball';
import posters from '../worlds/worlds/posters';
import { BURN, lying, shout, sparkler, streets } from './sets';
import { BACK, HEAD, smooth, TRANSITIONS } from './transitions';
import { OUTFITS, picker } from './picker';
import { copyWords } from './words';

// City, Posters, Comic and Pinball are places of their own: they draw their whole screen themselves
const PLACES = { city, posters, comic, pinball }, MAKE = { calm, tesla, dust, orbit }, ALL = { ...TRANSITIONS, ...BACK }, KEYS = Object.keys(TRANSITIONS), ORDER = KEYS.map((k) => TRANSITIONS[k].look);
const HOT = { calm: '#ffe2b0', comic: '#ffe100', pinball: '#ffb04a', city: '#ff4a8c', posters: '#fff0d8', dust: '#7ea6ff', tesla: '#4a66ff', orbit: '#8cc0ff' };
const V = 6.3; // screen height in units
const $ = (s) => document.querySelector(s), canvas = $('#stage'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (x) => Math.min(1, Math.max(0, x)), mix = (a, b, k) => a + (b - a) * k;

const gl = new THREE.WebGLRenderer({ canvas, powerPreference: 'high-performance', antialias: false });
gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.VSMShadowMap; gl.autoClear = true;
const target = () => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
const A = target(), B = target(), M = new THREE.WebGLRenderTarget(4, 4, { samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });

/* ---- the looks ---- */
const [buffer, light] = await Promise.all([modelsData.slice().buffer, new THREE.TextureLoader().loadAsync(lightUrl)]);
const { tower, tall, model } = readModels(buffer), thick = readLetters(), thin = readLetters({ depth: 0.02, bevel: 0 });
const size = { W: 1, wide: true, slow: 1 }, worlds = {};
const rowsOf = (set) => ({
  one: (w, h = Infinity, tight = 0.93) => row(set, w, h, tight),
  two(h) {
    const a = set.slice(0, 3), b = set.slice(3), gap = 0.95, s = Math.min(h, (size.W * 0.95) / (b.reduce((n, g) => n + g.w, 0) * gap));
    return [...row(a, 99, s, gap).map(([x]) => [x, s * 0.53, s]), ...row(b, 99, s, gap).map(([x]) => [x, -s * 0.53, s])];
  },
});
const calmPoses = ({ W, wide }) => ({
  letters: row(thin, W * 0.92, Infinity, 1).map(([x, s]) => ({ p: [x, -V / 2 + V * 0.018 + s / 2, 0], r: [0, 0, 0], s })),
  tower: { p: wide ? [W * 0.146, V * 0.035, 0] : [0, -V * 0.13, 0], r: [0.5, 0.785, 0], s: wide ? 0.82 : 0.6, spin: 0 },
  model: { p: [0, 0, 0], r: [0, 0, 0], s: 1 },
});
function world(name) {
  if (worlds[name]) return worlds[name];
  const w = MAKE[name]({ light }), letters = name === 'calm' ? thin : w.letterShape ? readLetters(w.letterShape) : thick;
  const dress = (twin) => ({ tower: w.dress(tower, 'tower', twin), model: w.dress(model, 'model', twin), letters: letters.map((g, i) => w.dress(g, 'letter', twin, i)) });
  Object.assign(w, { name, shapes: letters, parts: dress(false), camera: new THREE.PerspectiveCamera(w.camera?.fov ?? 18, 1, 0.5, 80), eye: w.camera?.y ?? 0 });
  w.scene.add(new THREE.Group().add(w.parts.tower, w.parts.model, ...w.parts.letters));
  if (w.mirror !== undefined) { const m = (w.twin = dress(true)), under = new THREE.Group().add(m.tower, m.model, ...m.letters); under.scale.y = -1; under.position.y = 2 * w.mirror; w.scene.add(under); }
  for (const x of [w.parts, w.twin]) if (x) x.model.visible = false;
  w.plan = w.poses ?? calmPoses; w.rows = rowsOf(name === 'calm' ? thick : letters);
  if (name === 'calm') stack(w);
  frame(w);
  return (worlds[name] = w);
}
function frame(w) {
  const far = (w.far = V / 2 / Math.tan((w.camera.fov * Math.PI) / 360));
  Object.assign(w.camera, { aspect: size.W / V, far: far + 30 }); w.camera.updateProjectionMatrix();
  w.at = w.plan({ W: size.W, V, wide: size.wide, tall, rows: w.rows });
}

/* ---- the places ---- */
const pages = Object.fromEntries(Object.keys(MAKE).map((n) => [n, $(`.page[data-look="${n}"]`)]));
const places = {}, main = $('main'), shot = new THREE.Scene(), shotMat = new THREE.MeshBasicMaterial({ toneMapped: false, depthTest: false }), sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), shotMat); sheet.frustumCulled = false; shot.add(sheet);
const view = () => ({ W: innerWidth, H: innerHeight, dpr: devicePixelRatio * size.slow, phone: !size.wide, top: 44 });
function placeOf(name) {
  if (places[name]) return places[name];
  const root = Object.assign(document.createElement('div'), { className: 'world' }); root.dataset.world = name; main.append(root); pages[name] = root;
  const w = PLACES[name](root), el = root.querySelector('canvas'), picture = new THREE.CanvasTexture(el);
  Object.assign(picture, { colorSpace: THREE.SRGBColorSpace, generateMipmaps: false, minFilter: THREE.LinearFilter });
  root.querySelectorAll('.flip').forEach((b) => b.remove());
  const it = (places[name] = { w, root, el, picture });
  w.resize(view()); live(it, 0); root.hidden = true;
  return it;
}
const live = ({ w }, age) => w.frame({ p: 0, t: state.clock, dt: state.dt, age, mouse: { x: clamp(U.mouse.value.x / size.W + 0.5) * 2 - 1, y: 1 - clamp(U.mouse.value.y / V + 0.5) * 2 } });
/** The place's own picture, copied so that a transition can work on it. */
function drawPlace(name, into, age) {
  const it = placeOf(name); live(it, age);
  if (it.picture.w !== it.el.width || it.picture.h !== it.el.height) { it.picture.dispose(); Object.assign(it.picture, { w: it.el.width, h: it.el.height }); }
  it.picture.needsUpdate = true; if (shotMat.map !== it.picture) { shotMat.map = it.picture; shotMat.needsUpdate = true; }
  gl.setRenderTarget(into); gl.render(shot, flat); gl.setRenderTarget(null);
}
/** Where it starts when there's no building: a little above the middle. */
const MIDDLE = () => ({ p: [size.wide ? size.W * 0.04 : 0, V * 0.04, 0], r: [0.4, 0.785, 0], s: 0.8 });

/* ---- where things stand, and how a transition moves them ---- */
const state = { from: 'calm', to: 'calm', how: 'plan', t: 99, woke: 0, clock: 0, dt: 0, seed: 1, hit: [0, 0, 0] };
function rest(w, kind, i) {
  const o = kind === 'letters' ? w.at.letters[i] : w.at.tower, t = still ? 0 : state.clock, p = [...o.p], r = [...o.r];
  r[1] += (o.spin ?? 0) * t; r[0] += (o.roll ?? 0) * t;
  if (o.sway) { r[1] += Math.sin(t * 0.6 + (i ?? 0) * 1.7) * o.sway; p[1] += Math.sin(t * 0.5 + (i ?? 0) * 2.3) * 0.05; }
  return { p, r, s: o.s };
}
const turn = (a, b) => { const T = Math.PI * 2; return ((((b - a) % T) + T * 1.5) % T) - Math.PI; };
function place(w, before, m, leaving) {
  const set = (kind, i) => {
    let { p, r, s } = rest(w, kind, i), key = i === undefined;
    if (m) {
      const spin = key ? m.spin : 0;
      if (leaving) r[1] += spin;
      else {
        const k = key ? m.tower : m.letters(i);
        if (k < 1) { const a = rest(before, kind, i); p = a.p.map((x, n) => mix(x, p[n], k)); s = mix(a.s, s, k); r = a.r.map((x, n) => x + turn(x, r[n]) * k); }
        r[1] += spin; if (!key && m.rise) p[1] -= m.rise(i) * (s * 1.3 + 0.6);
        if (m.born !== undefined) { const b = key ? m.born : m.stagger(i); p = state.hit.map((x, n) => mix(x, p[n], b)); s *= 0.02 + 0.98 * b; if (!key) r = r.map((x, n) => x + (1 - b) * [2.4, 3.1, 1.2][n] * (i % 2 ? 1 : -1)); }
      }
    }
    for (const x of [w.parts, w.twin]) if (x) { const o = key ? x.tower : x.letters[i]; o.position.set(...p); o.rotation.set(...r); o.scale.setScalar(s); }
  };
  set('tower'); w.parts.letters.forEach((_, i) => set('letters', i));
}
/* The Original look's model comes apart into its eight floors, and one of them can be flat like a plan. */
const parts = { open: { value: 0 }, slot: { value: 0 }, grow: { value: 1 }, base: { value: 0 } };
function stack(w) {
  const t = w.parts.tower, falls = (m) => { m.onBeforeCompile = (s) => { Object.assign(s.uniforms, parts); s.vertexShader = `attribute float floor;uniform float open,slot,grow,base;\n${s.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex>
 {float n=slot-floor;transformed.y=abs(n)<.5?mix(base,transformed.y,grow):transformed.y+n*open*4.6;if(abs(n)<.5&&grow<.002)transformed*=0.;}`); }; return m; };
  falls(t.material); t.customDepthMaterial = falls(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking })); t.frustumCulled = false;
  page.fit(t.geometry); w.scene.add(page.mesh); w.page = page;
}
function draw(name, into, { before, move, leaving, age = 99 } = {}) {
  if (PLACES[name]) return drawPlace(name, into, age);
  const w = world(name);
  place(w, before && world(PLACES[before] ? 'calm' : before), move, leaving);
  const mx = clamp(U.mouse.value.x / size.W + 0.5) * 2 - 1;
  w.camera.position.set(name === 'calm' || still ? 0 : mx * 0.22, w.eye, w.far); w.camera.lookAt(0, w.eye * 0.35, 0); w.camera.updateMatrixWorld();
  U.age.value = age;
  w.update?.({ dim: 0, s: 0, age, clock: state.clock, W: size.W, parts: w.parts, still: still || paused, point: U.mouse.value, mouse: { x: clamp(U.mouse.value.x / 8 + 0.5) * 8 - 4, y: clamp(U.mouse.value.y / 8 + 0.5) * 8 - 4 } });
  if (w.page) {
    const on = move?.page !== undefined; page.mesh.visible = on && move.grow < 1; parts.open.value = on ? move.open : 0; parts.grow.value = on ? Math.max(0.001, move.grow) : 1;
    if (on) { parts.slot.value = Math.max(0, OUTFITS.findIndex((o) => o[0] === state.from)); parts.base.value = page.base(parts.slot.value); page.lay(w.parts.tower, parts.slot.value, move.page, move.grow, size.W, V, w.far); }
  }
  w.before?.(gl, w.camera);
  gl.setRenderTarget(into); gl.render(w.scene, w.camera); gl.setRenderTarget(null);
}
// the outline of the building (red) and the letters (green), as the new look wears them
const cutout = new THREE.Scene(), paint = (c) => new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide, toneMapped: false });
const red = paint(new THREE.Color(1, 0, 0)), green = paint(new THREE.Color(0, 1, 0)), body = new THREE.Mesh(tower, red), names = Array.from({ length: 7 }, () => new THREE.Mesh(tower, green));
cutout.background = new THREE.Color(0, 0, 0); cutout.add(body, ...names);
for (const o of [body, ...names]) { o.matrixAutoUpdate = false; o.frustumCulled = false; }
function drawMask(name) {
  const w = world(name);
  w.scene.updateMatrixWorld();
  body.matrix.copy(w.parts.tower.matrixWorld);
  names.forEach((o, i) => { o.geometry = w.shapes[i]; o.matrix.copy(w.parts.letters[i].matrixWorld); });
  gl.setRenderTarget(M); gl.render(cutout, w.camera); gl.setRenderTarget(null);
}

/* ---- the final picture ---- */
const paper = () => { const c = document.createElement('canvas'), x = new THREE.CanvasTexture(c); x.premultiplyAlpha = true; x.minFilter = THREE.LinearMipmapLinearFilter; return { c, x }; };
const wordsA = paper(), wordsB = paper(), word = paper(), blank = new THREE.DataTexture(new Uint8Array(4), 1, 1); blank.needsUpdate = true;
const seam = new THREE.DataTexture(new Float32Array(512), 512, 1, THREE.RedFormat, THREE.FloatType); seam.minFilter = seam.magFilter = THREE.NearestFilter;
const P = { bang: { value: word.x }, a: { value: A.texture }, b: { value: B.texture }, wa: { value: blank }, wb: { value: blank }, mask: { value: M.texture }, seam: { value: seam }, asp: { value: 1 }, T: { value: 0 }, t: { value: 0 }, seed: { value: 0 }, glowA: { value: 0 }, glowB: { value: 0 }, dark: { value: 0 }, clock: { value: 0 }, grain: { value: 0 }, at: { value: new THREE.Vector2() }, shake: { value: new THREE.Vector2() }, hot: { value: new THREE.Color() }, k: { value: new THREE.Vector4() }, path: { value: Array.from({ length: 12 }, () => new THREE.Vector3()) }, box: { value: new THREE.Vector4() } };
const FINISH = 'uniform float grain;float tri(float x){return abs(fract(x/6.283185)-.5)*4.-1.;}vec3 finish(vec3 c){return c+(h21(gl_FragCoord.xy+fract(clock)*170.)-.5)*(grain*sqrt(max(c.g,.02))+.004);}';
const full = (frag) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: P, vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `${NOISE}${HEAD}${FINISH}${frag.replace('BURN', BURN)}
void main(){vec2 u=vUv+shake;vec3 c=scene(u);gl_FragColor=vec4(max(finish(c),0.),1.);
#include <colorspace_fragment>
}` });
const LOOKS = { idle: full('vec3 scene(vec2 u){vec3 c=textureLod(b,u,0.).rgb;return glowB>0.?c+spill(b,u)*glowB:c;}'), ...Object.fromEntries(Object.entries(ALL).map(([k, s]) => [k, full(s.frag)])) };
const screen = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), LOOKS.idle), post = new THREE.Scene().add(screen), flat = new THREE.Camera(); screen.frustumCulled = false;

const fire = sparkler(P, tower), town = streets(P), page = lying(P);

/* ---- the ball ---- */
/** Sends the ball off from `x`, `y`, bouncing off the edges, and works out when each tile of the page turns over. */
function rack(x, y, asp) {
  const wide = asp > 1, cols = wide ? Math.round(asp * 6) : 4, rows = wide ? 6 : 9, r = wide ? 0.058 : 0.04, speed = wide ? 3.1 : 2.3, stop = 1.32, path = P.path.value, side = x > 0.6 ? -1 : x < 0.4 || Math.random() < 0.5 ? 1 : -1;
  const p = [x * asp, y], v = wide ? [0.82 * side, -0.57] : [0.5 * side, -0.87], lim = [asp, 1]; let t = 0.12, n = 0; path[n++].set(...p, t);
  while (n < path.length) {
    const far = v.map((d, i) => ((d > 0 ? lim[i] - r : r) - p[i]) / d), i = far[0] < far[1] ? 0 : 1, go = Math.min(far[i], (stop - t) * speed);
    p[0] += v[0] * go; p[1] += v[1] * go; t += go / speed; path[n++].set(...p, t); v[i] *= -1;
    if (t >= stop - 1e-4) break;
  }
  state.legs = n; for (let i = n; i < path.length; i++) path[i].copy(path[n - 1]);
  P.box.value.set(cols, rows, r, 0);
  const d = seam.image.data; d.fill(9);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const cx = ((i + 0.5) / cols) * asp, cy = (j + 0.5) / rows; let best = 9;
    for (let m = 1; m < n; m++) { const a = path[m - 1], b = path[m], ux = b.x - a.x, uy = b.y - a.y, k = clamp(((cx - a.x) * ux + (cy - a.y) * uy) / (ux * ux + uy * uy || 1)); best = Math.min(best, mix(a.z, b.z, k) + Math.hypot(cx - a.x - ux * k, cy - a.y - uy * k) / 1.6); }
    d[j * cols + i] = Math.min(best, 1.12);
  }
  seam.needsUpdate = true;
}
function ballAt(T) {
  const path = P.path.value, i = Math.max(1, path.findIndex((q, n) => n && q.z >= T)), a = path[i - 1], b = path[T >= path[state.legs - 1].z ? state.legs - 1 : i], k = b.z > a.z ? clamp((T - a.z) / (b.z - a.z)) : 1;
  return [mix(a.x, b.x, k), mix(a.y, b.y, k)];
}

/* ---- each frame ---- */
function showPages() { const busy = state.from !== state.to; document.body.classList.toggle('striking', busy); for (const [n, el] of Object.entries(pages)) { el.hidden = n !== state.to && !(busy && n === state.from); el.inert = n !== state.to; } }
let landed = true, frozen = false;
function render() {
  const { from, to, t } = state, how = ALL[state.how], T = t - how.H, busy = from !== to;
  P.asp.value = size.W / V; P.clock.value = U.time.value = state.clock;
  const trait = (n, k) => (PLACES[n] ? 0 : world(n)[k] ?? 0);
  P.glowA.value = trait(from, 'bloom'); P.glowB.value = trait(to, 'bloom'); P.grain.value = trait(to, 'grain');
  if (!busy) { P.shake.value.set(0, 0); if (PLACES[to]) return live(placeOf(to), state.t - state.woke); screen.material = LOOKS.idle; draw(to, B, { age: state.t - state.woke }); gl.render(post, flat); return; }
  const after = Math.max(0, T), move = how.motion(T), knock = (how.ball ? P.path.value.slice(1, state.legs - 1).map((q) => q.z) : how.knocks ?? []).reduce((s, at) => s + (T > at ? Math.exp(-(T - at) * 16) * 0.0035 : 0), 0), jolt = knock;
  P.T.value = T; P.t.value = t; P.dark.value = how.H ? how.dark(after) * smooth(clamp(t / how.H)) : 0;
  P.k.value.set(...(T < 0 && how.H ? [0, 0, 0, 0] : how.k(T, t, how.ball && ballAt(T))));
  P.shake.value.set(Math.sin(t * 91) * jolt, Math.cos(t * 77) * jolt); P.hot.value.set(HOT[to]); P.seed.value = state.seed;
  if (how.live || !frozen) { draw(from, A, { move: how.live ? move : null, leaving: true }); frozen = true; }
  if (T >= 0) { draw(to, B, { before: from, move, age: Math.max(0, T - how.wake) }); if (how.mask) drawMask(to); }
  screen.material = LOOKS[state.how];
  if (how.streets && T >= 0 && P.k.value.y < 1) { town.move(T, size.W / V); gl.setRenderTarget(M); gl.render(town.scene, town.camera); gl.setRenderTarget(null); }
  gl.render(post, flat);
  if (how.sparks && T > 0 && T < 2.8) { const w = world(to); fire.move(w, T); gl.autoClear = false; gl.render(fire.scene, w.camera); gl.autoClear = true; }
  if (T >= 0 && !landed) { landed = true; document.documentElement.dataset.look = to; choice.show(to); }
}
function resize() {
  const w = innerWidth, h = innerHeight, busy = state.from !== state.to;
  Object.assign(size, { W: (V * w) / h, wide: w / h > 0.95 });
  const d = Math.min(devicePixelRatio, 1.6) * size.slow, x = Math.round(w * d), y = Math.round(h * d);
  gl.setPixelRatio(1); gl.setSize(x, y, false); for (const r of [A, B, M]) r.setSize(x, y);
  U.res.value.set(x, y); Object.values(worlds).forEach(frame); Object.values(places).forEach((q) => q.w.resize(view())); frozen = false;
  if (busy) copy();
}
function copy() {
  const d = Math.min(devicePixelRatio, 2);
  for (const [p, n, u] of [[wordsA, state.from, P.wa], [wordsB, state.to, P.wb]]) { copyWords(pages[n], p.c, d); p.x.dispose(); p.x.needsUpdate = true; u.value = p.x; }
}
/** Everything a transition needs, worked out before its clock starts. */
function prepare(how, to, from) {
  Object.assign(state, { how, from: state.to, to, t: 0, seed: Math.random() * 6 });
  for (const n of [state.from, to]) PLACES[n] ? placeOf(n) : world(n);
  showPages(); resize(); for (const n of [state.from, to]) if (PLACES[n]) live(placeOf(n), n === to ? 0 : 99);
  const s = ALL[how], where = BACK[how] || (how === 'toe' && PLACES[state.from]) ? 'calm' : state.from, w = PLACES[where] ? { far: 20, eye: 0, at: { tower: MIDDLE() } } : world(where), o = w.at.tower, deep = 1 / (1 - o.p[2] / w.far), half = (tall * o.s * Math.cos(o.r[0]) * 0.5 + 1.15 * o.s * Math.sin(o.r[0])) * deep;
  const x = 0.5 + (o.p[0] * deep) / size.W, y = 0.5 + ((o.p[1] - w.eye * 0.6) * deep) / V, up = half / V;
  state.hit = [...o.p]; U.hit.value.set(o.p[0], o.p[1], o.p[2] + 0.6);
  P.box.value.set(x, y + up, y - up, (1.32 * o.s * deep) / V);
  const [sx, sy] = how === 'toe' ? [x, y + up * 0.86] : from ? [from.x / innerWidth, 1 - from.y / innerHeight] : [x, y];
  P.at.value.set(sx, sy);
  if (s.ball) rack(sx, sy, size.W / V);
  if (s.sparks) fire.lay(world(to), [sx, sy], size.W, gl.domElement.height, V);
  if (s.streets) town.lay(size.W / V);
  if (s.bang) { shout(word.c, size.W / V); word.x.dispose(); word.x.needsUpdate = true; }
  if (s.globe) { const r = size.W > 6 ? 1.75 : 1.05; P.box.value.set(size.W > 6 ? 0.12 : 0.05, -r - 0.17, r, 0); state.hit = [0, 0, 0]; }
  landed = false; frozen = false;
}
let queue = [], choice = null, way = 'plan';
const bar = document.querySelectorAll('[data-play]'), idle = () => state.from === state.to;
/** From the picker: any look, from any other, starting at `from` on the screen. If one is still arriving, this one waits its turn. */
function wear(look, from) { if (!idle()) return queue.splice(0, 9, [look, from]); if (look !== state.to) change(look === 'calm' ? way : KEYS[ORDER.indexOf(look)], look, from); }
function change(how, to, from) {
  if (still) { Object.assign(state, { from: to, to, t: 99, woke: 0 }); showPages(); document.documentElement.dataset.look = to; choice.show(to); resize(); }
  else prepare(how, to, from);
  bar.forEach((b) => { const on = b.dataset.play === how; b.setAttribute('aria-pressed', on); if (on && b.closest('.lab').scrollWidth > innerWidth) b.closest('.lab').scrollTo({ left: b.offsetLeft - innerWidth / 2 + b.offsetWidth / 2, behavior: 'smooth' }); });
  $('#say').textContent = `Now wearing ${OUTFITS.find((o) => o[0] === to)[1]}.`;
  kick();
}
function done() {
  state.from = state.to; state.woke = ALL[state.how].H + ALL[state.how].wake; showPages(); P.wa.value = P.wb.value = blank;
  const [q] = queue; queue = []; if (q) wear(...q);
}

let last = 0, running = false, slowly = 0, paused = false, pace = 1;
const pointer = { x: 9, y: 9, seen: -99 }, TMP = new THREE.Vector3();
function tick(now) {
  if (paused || document.hidden) return (running = false);
  const gap = now - last, dt = Math.min(0.05, gap / 1000) * (idle() ? 1 : pace); last = now;
  state.dt = dt; state.t += dt; state.clock += still ? 0 : dt;
  if (!still && now - pointer.seen > 4000) { const c = state.clock; U.mouse.value.lerp(TMP.set(Math.sin(c * 0.45) * size.W * 0.38, Math.cos(c * 0.62) * V * 0.28, 0), 0.03); }
  else U.mouse.value.lerp(TMP.set(pointer.x, pointer.y, 0), 0.14);
  if (!idle() && state.t >= ALL[state.how].end) done();
  render();
  // if a computer can't keep up, draw fewer dots rather than fewer frames
  slowly = gap > 26 && gap < 400 ? slowly + 1 : Math.max(0, slowly - 0.5); if (idle() && slowly > 25 && size.slow > 0.75) { size.slow = Math.max(0.75, size.slow * 0.9); slowly = 0; resize(); }
  requestAnimationFrame(tick);
}
function kick() { if (!running && !paused) { running = true; last = performance.now(); requestAnimationFrame(tick); } }

addEventListener('pointermove', (e) => Object.assign(pointer, { x: (e.clientX / innerWidth - 0.5) * size.W, y: (0.5 - e.clientY / innerHeight) * V, seen: performance.now() }));
addEventListener('resize', resize);
document.addEventListener('visibilitychange', kick);
bar.forEach((b) => b.addEventListener('click', () => {
  if (!idle()) return; const how = b.dataset.play, look = ALL[how].look; if (look === 'calm') way = how;
  // each belongs to one look, so step back to the one before if it's already on
  if (look === state.to) state.from = state.to = ORDER.indexOf(look) ? ORDER.at(ORDER.indexOf(look) - 1) : 'calm'; // the default follows the last one
  change(how, look);
}));
$('#slow').addEventListener('click', (e) => { pace = pace === 1 ? 0.3 : 1; e.currentTarget.setAttribute('aria-pressed', pace !== 1); });
await Promise.all([...document.fonts].map((f) => f.load().catch(() => {})));
showPages(); resize(); U.mouse.value.set(9, 9, 0);
choice = picker($('#picker'), wear);
if (location.hash === '#still') paused = true;
/** For checking one moment at a time: lab({how, from, to, times: [..]}) draws up to the last of them. */
window.lab = { set(how, from, to, at) { paused = true; Object.assign(state, { from, to: from, clock: 3 }); prepare(how, to, at); }, at(t) { state.dt = 1 / 60; state.t = t; state.clock = 3 + t; if (t >= ALL[state.how].end) done(); render(); gl.getContext().finish(); }, ALL };
kick();
// get the next looks ready while nothing is happening, so that a transition never waits
const ready = () => { const n = ORDER.find((l) => !worlds[l] && !places[l]); if (!n || paused) return; if (idle() && PLACES[n]) placeOf(n); else if (idle()) { world(n); draw(n, B); gl.compile(worlds[n].scene, worlds[n].camera); } setTimeout(ready, 250); };
setTimeout(ready, 400);
