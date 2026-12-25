// One building, one name, seven outfits, and seven ways for a bolt of lightning to change them.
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
import { CLEAR, HEAD, STRIKES } from './strikes';
import { copyWords } from './words';

// City, Posters, Comic and Pinball are places of their own: they draw their whole screen themselves
const PLACES = { city, posters, comic, pinball }, MAKE = { calm, tesla, dust, orbit }, ALL = { ...STRIKES, clear: CLEAR }, KEYS = Object.keys(STRIKES), ORDER = KEYS.map((k) => STRIKES[k].look);
const HOT = { calm: '#ffe2b0', comic: '#ffe100', pinball: '#ffb04a', city: '#ff4a8c', posters: '#fff0d8', dust: '#7ea6ff', tesla: '#4a66ff', orbit: '#8cc0ff' };
const V = 6.3, LEAD = 0.3; // screen height in units; how long the bolt feels its way down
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
  root.querySelectorAll('.flip').forEach((b) => { delete b.dataset.go; b.dataset.do = 'next'; b.textContent = name === ORDER.at(-1) ? 'Clear the sky' : 'Strike again'; });
  const it = (places[name] = { w, root, el, picture });
  w.resize(view()); live(it, 0); root.hidden = true;
  return it;
}
const live = ({ w }, age) => w.frame({ p: 0, t: state.clock, dt: state.dt, age, mouse: { x: clamp(U.mouse.value.x / size.W + 0.5) * 2 - 1, y: 1 - clamp(U.mouse.value.y / V + 0.5) * 2 } });
/** The place's own picture, copied so that a strike can work on it. */
function drawPlace(name, into, age) {
  const it = placeOf(name); live(it, age);
  if (it.picture.w !== it.el.width || it.picture.h !== it.el.height) { it.picture.dispose(); Object.assign(it.picture, { w: it.el.width, h: it.el.height }); }
  it.picture.needsUpdate = true; if (shotMat.map !== it.picture) { shotMat.map = it.picture; shotMat.needsUpdate = true; }
  gl.setRenderTarget(into); gl.render(shot, flat); gl.setRenderTarget(null);
}
/** Where the bolt lands when there's no building: a little above the middle. */
const MIDDLE = () => ({ p: [size.wide ? size.W * 0.04 : 0, V * 0.04, 0], r: [0.4, 0.785, 0], s: 0.8 });

/* ---- where things stand, and how a strike moves them ---- */
const state = { from: 'calm', to: 'calm', how: 'clear', t: 99, woke: 0, clock: 0, dt: 0, seed: 1, hit: [0, 0, 0] };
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
        r[1] += spin;
        if (m.born !== undefined) { const b = key ? m.born : m.stagger(i); p = state.hit.map((x, n) => mix(x, p[n], b)); s *= 0.02 + 0.98 * b; if (!key) r = r.map((x, n) => x + (1 - b) * [2.4, 3.1, 1.2][n] * (i % 2 ? 1 : -1)); }
      }
    }
    for (const x of [w.parts, w.twin]) if (x) { const o = key ? x.tower : x.letters[i]; o.position.set(...p); o.rotation.set(...r); o.scale.setScalar(s); }
  };
  set('tower'); w.parts.letters.forEach((_, i) => set('letters', i));
}
function draw(name, into, { before, move, leaving, age = 99 } = {}) {
  if (PLACES[name]) return drawPlace(name, into, age);
  const w = world(name);
  place(w, before && world(PLACES[before] ? 'calm' : before), move, leaving);
  const mx = clamp(U.mouse.value.x / size.W + 0.5) * 2 - 1;
  w.camera.position.set(name === 'calm' || still ? 0 : mx * 0.22, w.eye, w.far); w.camera.lookAt(0, w.eye * 0.35, 0); w.camera.updateMatrixWorld();
  U.age.value = age;
  w.update?.({ dim: 0, s: 0, age, clock: state.clock, W: size.W, parts: w.parts, still: still || paused, point: U.mouse.value, mouse: { x: clamp(U.mouse.value.x / 8 + 0.5) * 8 - 4, y: clamp(U.mouse.value.y / 8 + 0.5) * 8 - 4 } });
  w.before?.(gl, w.camera);
  gl.setRenderTarget(into); gl.render(w.scene, w.camera); gl.setRenderTarget(null);
}
// the outline of the building (red) and the letters (green), as the new look wears them
const empty = Object.assign(new THREE.Scene(), { background: new THREE.Color() }), cutout = new THREE.Scene(), paint = (c) => new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide, toneMapped: false });
const red = paint(new THREE.Color(1, 0, 0)), green = paint(new THREE.Color(0, 1, 0)), body = new THREE.Mesh(tower, red), names = Array.from({ length: 7 }, () => new THREE.Mesh(tower, green));
cutout.background = new THREE.Color(0, 0, 0); cutout.add(body, ...names);
for (const o of [body, ...names]) { o.matrixAutoUpdate = false; o.frustumCulled = false; }
function drawMask(name) {
  // a place has no building to dress, so the ring uncovers the whole width instead
  if (PLACES[name]) { empty.background.setRGB(state.how === 'toe' ? 1 : 0, 0, 0); gl.setRenderTarget(M); gl.render(empty, flat); gl.setRenderTarget(null); return; }
  const w = world(name);
  w.scene.updateMatrixWorld();
  body.matrix.copy(w.parts.tower.matrixWorld);
  names.forEach((o, i) => { o.geometry = w.shapes[i]; o.matrix.copy(w.parts.letters[i].matrixWorld); });
  gl.setRenderTarget(M); gl.render(cutout, w.camera); gl.setRenderTarget(null);
}

/* ---- the final picture ---- */
const paper = () => { const c = document.createElement('canvas'), x = new THREE.CanvasTexture(c); x.premultiplyAlpha = true; x.generateMipmaps = false; x.minFilter = THREE.LinearFilter; return { c, x }; };
const wordsA = paper(), wordsB = paper(), blank = new THREE.DataTexture(new Uint8Array(4), 1, 1); blank.needsUpdate = true;
const sky = document.createElement('canvas'), pen = sky.getContext('2d'), skyMap = new THREE.CanvasTexture(sky); skyMap.minFilter = THREE.LinearMipmapLinearFilter;
const seam = new THREE.DataTexture(new Float32Array(512), 512, 1, THREE.RedFormat, THREE.FloatType); seam.minFilter = seam.magFilter = THREE.NearestFilter;
const P = { a: { value: A.texture }, b: { value: B.texture }, wa: { value: blank }, wb: { value: blank }, bolt: { value: skyMap }, mask: { value: M.texture }, seam: { value: seam }, asp: { value: 1 }, T: { value: 0 }, t: { value: 0 }, seed: { value: 0 }, glowA: { value: 0 }, glowB: { value: 0 }, dark: { value: 0 }, flash: { value: 0 }, clock: { value: 0 }, grain: { value: 0 }, at: { value: new THREE.Vector2() }, shake: { value: new THREE.Vector2() }, hot: { value: new THREE.Color() }, k: { value: new THREE.Vector4() }, path: { value: Array.from({ length: 12 }, () => new THREE.Vector3()) }, box: { value: new THREE.Vector4() } };
const FINISH = 'uniform float grain;float tri(float x){return abs(fract(x/6.283185)-.5)*4.-1.;}vec3 finish(vec3 c){return c+(h21(gl_FragCoord.xy+fract(clock)*170.)-.5)*(grain*sqrt(max(c.g,.02))+.004);}';
const full = (frag) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: P, vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `${NOISE}${HEAD}${FINISH}${frag}
void main(){vec2 u=vUv+shake;vec3 c=scene(u);vec2 q=(vUv-at)*vec2(asp,1.);c+=(hot*.35+.65)*flash*.3*exp(-length(q)*3.);gl_FragColor=vec4(max(finish(c),0.),1.);
#include <colorspace_fragment>
}` });
const LOOKS = { idle: full('vec3 scene(vec2 u){vec3 c=textureLod(b,u,0.).rgb;return glowB>0.?c+spill(b,u)*glowB:c;}'), ...Object.fromEntries(Object.entries(ALL).map(([k, s]) => [k, full(s.frag)])) };
const screen = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), LOOKS.idle), post = new THREE.Scene().add(screen), flat = new THREE.Camera(); screen.frustumCulled = false;

/* ---- broken glass ---- */
const glassMat = new THREE.ShaderMaterial({ uniforms: P, side: THREE.DoubleSide, transparent: true, vertexShader: STRIKES.shatter.shardVert, fragmentShader: `${NOISE}${HEAD}${FINISH}${STRIKES.shatter.shardFrag}` });
const shards = new THREE.Mesh(new THREE.BufferGeometry(), glassMat), glassScene = new THREE.Scene().add(shards), glassCam = new THREE.PerspectiveCamera(36, 1, 0.05, 30); shards.frustumCulled = false;
glassCam.position.z = 1 / Math.tan((18 * Math.PI) / 180);
/** Cracks run out from where the bolt lands: long thin pieces near it, big ones further away. */
function breakGlass(x, y, asp) {
  const pos = [], mid = [], dice = [], rim = [], spokes = 17, rings = [0, 0.06, 0.16, 0.34, 0.62, 1.0, 1.55, 2.3, 4.6], R = Math.random, cx = (x * 2 - 1) * asp, cy = y * 2 - 1;
  const angle = Array.from({ length: spokes }, (_, i) => ((i + (R() - 0.5) * 0.75) / spokes) * Math.PI * 2);
  const grid = rings.map((r, j) => angle.map((a) => { const w = a + (j ? (R() - 0.5) * 0.16 : 0), d = r * (1 + (R() - 0.5) * 0.4); return [cx + Math.cos(w) * d, cy + Math.sin(w) * d]; }));
  const clip = (poly) => { for (const [n, s, lim] of [[0, 1, asp], [0, -1, asp], [1, 1, 1], [1, -1, 1]]) { const o = []; poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length], a = lim - s * p[n], b = lim - s * q[n]; if (a >= 0) o.push(p); if (a * b < 0) { const t = a / (a - b); o.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } }); poly = o; if (poly.length < 3) return null; } return poly; };
  const add = (poly) => {
    const c = clip(poly); if (!c) return;
    const m = [0, 1].map((n) => c.reduce((s, p) => s + p[n], 0) / c.length), d = [R(), R(), R(), R()];
    // an even border all the way round, so that every edge catches the same light
    c.forEach((p, i) => { const q = c[(i + 1) % c.length], h = Math.abs((q[0] - p[0]) * (m[1] - p[1]) - (q[1] - p[1]) * (m[0] - p[0])) / (Math.hypot(q[0] - p[0], q[1] - p[1]) || 1); for (const [v, e] of [[m, h], [p, 0], [q, 0]]) { pos.push(...v, 0); mid.push(...m, 0); dice.push(...d); rim.push(e); } });
  };
  for (let j = 1; j < rings.length; j++) for (let i = 0; i < spokes; i++) {
    const n = (i + 1) % spokes, q = j === 1 ? [grid[0][i], grid[1][i], grid[1][n]] : [grid[j - 1][i], grid[j][i], grid[j][n], grid[j - 1][n]];
    if (j > 2 && R() < 0.65) { R() < 0.5 ? (add([q[0], q[1], q[2]]), add([q[0], q[2], q[3]])) : (add([q[0], q[1], q[3]]), add([q[1], q[2], q[3]])); } else add(q);
  }
  shards.geometry.dispose(); const g = (shards.geometry = new THREE.BufferGeometry());
  for (const [k, v, n] of [['position', pos, 3], ['mid', mid, 3], ['dice', dice, 4], ['rim', rim, 1]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, n));
}

/* ---- the ball ---- */
/** Sends the ball off from `x`, `y`, bouncing off the edges, and works out when each tile of the page turns over. */
function rack(x, y, asp) {
  const wide = asp > 1, cols = wide ? Math.round(asp * 6) : 4, rows = wide ? 6 : 9, r = wide ? 0.058 : 0.04, speed = wide ? 3.1 : 2.3, stop = 1.32, path = P.path.value, side = Math.random() < 0.5 ? -1 : 1;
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

/* ---- the bolt ---- */
let bolt = [];
function split(a, b, rough, into) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]); if (len < 7) return into.push(b);
  const m = [(a[0] + b[0]) / 2 + (Math.random() - 0.5) * len * rough, (a[1] + b[1]) / 2 + (Math.random() - 0.5) * len * rough * 0.4];
  split(a, m, rough, into); split(m, b, rough, into);
}
/** `x`, `y` in pixels. A tear needs a bolt that crosses the whole page. */
function forge(x, y, through) {
  const W = innerWidth, H = innerHeight, start = [x + (Math.random() - 0.5) * W * (through ? 0.12 : 0.3), -20], main = [start], tilt = through ? 0.26 : 0.4;
  split(start, [x, y], tilt, main); const land = main.length;
  if (through) split([x, y], [x + (Math.random() - 0.5) * W * 0.14, H + 20], tilt, main);
  bolt = [{ w: 1, l: main, at: 0 }];
  const grow = (from, w, len, side, at, deep) => {
    const end = [from[0] + side * len * (0.5 + Math.random() * 0.6), from[1] + len * (0.45 + Math.random() * 0.6)], l = [from]; split(from, end, 0.36, l); bolt.push({ w, l, at });
    if (deep) for (let i = 0; i < 2; i++) { const n = Math.floor((0.25 + Math.random() * 0.6) * l.length); grow(l[n], w * 0.5, len * 0.45, Math.random() < 0.7 ? side : -side, at + 0.15, deep - 1); }
  };
  for (let i = 0; i < 7; i++) { const n = 0.06 + ((i + Math.random()) / 7) * 0.84; grow(main[Math.floor(n * main.length)], 0.22 + Math.random() * 0.2, (90 + Math.random() * 230) * Math.min(1, W / 900 + 0.25), i % 2 ? 1 : -1, n * 0.75, 2); }
  if (through) { const d = seam.image.data; let j = 0; for (let i = 0; i < 512; i++) { const py = (1 - (i + 0.5) / 512) * H; j = main.findIndex((p) => p[1] >= py); const p = main[Math.max(0, j)], o = main[Math.max(0, j - 1)], k = p[1] === o[1] ? 0 : clamp((py - o[1]) / (p[1] - o[1])); d[i] = mix(o[0], p[0], k) / W; } seam.needsUpdate = true; }
  return land;
}
/** First faint feelers find the way down. When they touch, the whole channel lights at once and the side branches die first. */
function drawBolt(T) {
  const on = T > -LEAD && T < 0.75 && state.how !== 'clear';
  if (!on) { if (sky.lit) { pen.clearRect(0, 0, innerWidth, innerHeight); skyMap.needsUpdate = true; sky.lit = false; } return; }
  pen.clearRect(0, 0, innerWidth, innerHeight); sky.lit = true; skyMap.needsUpdate = true;
  const u = Math.max(1, innerHeight / 700), reach = clamp((T + LEAD) / LEAD) ** 1.5, line = (l, n, w, a) => { if (n < 2 || a < 0.01) return; pen.globalAlpha = Math.min(1, a); pen.lineWidth = Math.max(0.5, w); pen.beginPath(); for (let i = 0; i < n; i++) pen.lineTo(l[i][0], l[i][1]); pen.stroke(); };
  pen.strokeStyle = '#fff'; pen.lineJoin = 'round'; pen.lineCap = 'round';
  // one bright stroke and one weaker echo down the same path
  const main = T < 0 ? 0 : Math.max(Math.exp(-T * 7), T > 0.17 ? 0.5 * Math.exp(-(T - 0.17) * 8) : 0);
  for (const { w, l, at } of bolt) {
    if (T < 0) { const g = clamp((reach - at) / (at ? 0.3 : 1)), n = Math.floor(l.length * g); line(l, n, u * 0.9, 0.4 * (at ? 0.7 : 1)); if (g > 0 && g < 1) { const tip = l.slice(Math.max(0, n - 7), n); line(tip, tip.length, u * 2, 0.8); }; }
    else { const life = at ? Math.exp(-T * 13) : main; line(l, l.length, u * (w === 1 ? 6.5 * (0.35 + 0.65 * life) : 5 * w * life), (life - 0.06) * 1.6); }
  }
  pen.globalAlpha = 1;
}
let audio = null;
function thunder(low = 1) {
  if (!audio) return;
  const n = audio.sampleRate * 2.6, b = audio.createBuffer(1, n, audio.sampleRate), d = b.getChannelData(0);
  let l = 0; for (let i = 0; i < n; i++) { const t = i / audio.sampleRate; l = l * 0.985 + (Math.random() * 2 - 1) * 0.06; d[i] = (Math.random() * 2 - 1) * Math.exp(-t * 26) * 0.5 * low + l * 2.2 * Math.exp(-t * 1.8); }
  const s = audio.createBufferSource(), g = audio.createGain(); s.buffer = b; g.gain.value = 0.45; s.connect(g).connect(audio.destination); s.start();
}

/* ---- each frame ---- */
function showPages() { const busy = state.from !== state.to; document.body.classList.toggle('striking', busy); for (const [n, el] of Object.entries(pages)) { el.hidden = n !== state.to && !(busy && n === state.from); el.inert = n !== state.to; } }
let landed = true, frozen = false;
function render() {
  const { from, to, t } = state, how = ALL[state.how], T = t - how.H, busy = from !== to;
  P.asp.value = size.W / V; P.clock.value = U.time.value = state.clock;
  const trait = (n, k) => (PLACES[n] ? 0 : world(n)[k] ?? 0);
  P.glowA.value = trait(from, 'bloom'); P.glowB.value = trait(to, 'bloom'); P.grain.value = trait(to, 'grain');
  if (!busy) { P.flash.value = 0; P.shake.value.set(0, 0); if (PLACES[to]) return live(placeOf(to), state.t - state.woke); screen.material = LOOKS.idle; draw(to, B, { age: state.t - state.woke }); gl.render(post, flat); return; }
  const after = Math.max(0, T), move = how.motion(T), knock = how.ball ? P.path.value.slice(1, state.legs - 1).reduce((s, q) => s + (T > q.z ? Math.exp(-(T - q.z) * 16) * 0.0035 : 0), 0) : 0, jolt = (T > 0 && T < 0.5 && how.H ? Math.exp(-T * 9) * 0.011 : 0) + knock;
  P.T.value = T; P.t.value = t; P.dark.value = how.H ? how.dark(after) * clamp(t / Math.max(0.01, how.H - 0.1)) ** 1.3 : 0;
  P.k.value.set(...(T < 0 && how.H && state.how !== 'lights' ? [0, 0, 0, 0] : how.k(T, t, how.ball && ballAt(T)))); if (state.how === 'melt' && T < 0) P.k.value.w = 1;
  P.shake.value.set(Math.sin(t * 91) * jolt, Math.cos(t * 77) * jolt); P.hot.value.set(HOT[to]); P.seed.value = state.seed;
  P.flash.value = how.H && T >= 0 ? Math.exp(-T * 11) * (how.unlit ? 0 : 0.9) : 0;
  if (how.live || !frozen) { draw(from, A, { move: how.live ? move : null, leaving: true }); frozen = true; }
  if (T >= 0) { draw(to, B, { before: from, move, age: Math.max(0, T - how.wake) }); if (how.mask) drawMask(to); }
  drawBolt(how.H ? T : 99);
  screen.material = LOOKS[state.how];
  if (how.shards) {
    // whole page until it cracks, then the new look with the pieces in front
    gl.autoClear = false; gl.clear(); gl.render(post, flat); gl.clearDepth();
    glassCam.aspect = P.asp.value; glassCam.updateProjectionMatrix(); gl.render(glassScene, glassCam); gl.autoClear = true;
  } else gl.render(post, flat);
  if (T >= 0 && !landed) { landed = true; document.documentElement.dataset.look = to; if (how.H) thunder(); }
}
function resize() {
  const w = innerWidth, h = innerHeight, busy = state.from !== state.to;
  Object.assign(size, { W: (V * w) / h, wide: w / h > 0.95 });
  const d = Math.min(devicePixelRatio, 1.6) * size.slow, x = Math.round(w * d), y = Math.round(h * d);
  gl.setPixelRatio(1); gl.setSize(x, y, false); for (const r of [A, B, M]) r.setSize(x, y);
  U.res.value.set(x, y); Object.values(worlds).forEach(frame); Object.values(places).forEach((q) => q.w.resize(view())); frozen = false;
  const s = Math.min(1.25, devicePixelRatio); sky.width = Math.round(w * s); sky.height = Math.round(h * s); pen.setTransform(s, 0, 0, s, 0, 0); skyMap.dispose();
  if (busy) copy();
}
function copy() {
  const d = Math.min(devicePixelRatio, 2);
  for (const [p, n, u] of [[wordsA, state.from, P.wa], [wordsB, state.to, P.wb]]) { copyWords(pages[n], p.c, d); p.x.dispose(); p.x.needsUpdate = true; u.value = p.x; }
}
/** Everything a strike needs, worked out before its clock starts. */
function prepare(how, to) {
  Object.assign(state, { how, from: state.to, to, t: 0, seed: Math.random() * 6 });
  for (const n of [state.from, to]) PLACES[n] ? placeOf(n) : world(n);
  showPages(); resize(); for (const n of [state.from, to]) if (PLACES[n]) live(placeOf(n), n === to ? 0 : 99);
  const s = ALL[how], where = how === 'lights' && !PLACES[to] ? to : state.from, w = PLACES[where] ? { far: 20, eye: 0, at: { tower: MIDDLE() } } : world(where), o = w.at.tower, deep = 1 / (1 - o.p[2] / w.far), half = (tall * o.s * Math.cos(o.r[0]) * 0.5 + 1.15 * o.s * Math.sin(o.r[0])) * deep;
  const x = 0.5 + (o.p[0] * deep) / size.W, y = 0.5 + ((o.p[1] - w.eye * 0.6) * deep) / V, up = half / V;
  state.hit = [...o.p]; U.hit.value.set(o.p[0], o.p[1], o.p[2] + 0.6);
  P.box.value.set(x, y + up, y - up, (1.32 * o.s * deep) / V);
  const land = how === 'toe' ? y + up * 0.86 : how === 'melt' ? y + up * 0.7 : y;
  P.at.value.set(x, land);
  forge(x * innerWidth, (1 - land) * innerHeight, s.seam);
  if (s.ball) rack(x, land, size.W / V);
  if (s.shards) breakGlass(x, land, size.W / V);
  landed = false; frozen = false;
}
let queue = [], step = 0;
const strikeBar = document.querySelectorAll('[data-strike]');
function strike(how, to) {
  if (still) { Object.assign(state, { from: to, to, t: 99, woke: 0 }); showPages(); document.documentElement.dataset.look = to; resize(); }
  else prepare(how, to);
  strikeBar.forEach((b) => { const on = b.dataset.strike === how; b.setAttribute('aria-pressed', on); if (on && b.closest('.lab').scrollWidth > innerWidth) b.closest('.lab').scrollTo({ left: b.offsetLeft - innerWidth / 2 + b.offsetWidth / 2, behavior: 'smooth' }); });
  $('#say').textContent = how === 'clear' ? 'The sky is clear.' : `${STRIKES[how].name}: struck into ${to}.`;
  last = performance.now(); kick();
}
function done() {
  state.from = state.to; state.woke = ALL[state.how].H + ALL[state.how].wake; showPages(); P.wa.value = P.wb.value = blank;
  if (queue.length) setTimeout(next, 1100);
}
function next() { if (!idle()) return; const q = queue.shift(); if (q) strike(...q); }
const idle = () => state.from === state.to;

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
  slowly = gap > 26 && gap < 400 ? slowly + 1 : Math.max(0, slowly - 0.5); if (idle() && slowly > 25 && size.slow > 0.5) { size.slow *= 0.8; slowly = 0; resize(); }
  requestAnimationFrame(tick);
}
function kick() { if (!running && !paused) { running = true; last = performance.now(); requestAnimationFrame(tick); } }

addEventListener('pointermove', (e) => Object.assign(pointer, { x: (e.clientX / innerWidth - 0.5) * size.W, y: (0.5 - e.clientY / innerHeight) * V, seen: performance.now() }));
addEventListener('resize', resize);
document.addEventListener('visibilitychange', kick);
const lookAfter = (l) => ORDER[(ORDER.indexOf(l) + 1) % ORDER.length];
let chosen = 'toe';
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-strike],[data-do]'); if (!b || !idle()) return;
  queue = [];
  if (b.dataset.strike) {
    // into its own outfit, or the next one if that's already on
    chosen = b.dataset.strike; const own = STRIKES[chosen].look;
    return strike(chosen, own === state.to ? lookAfter(own) : own);
  }
  if (b.dataset.do === 'next') { const n = ORDER.indexOf(state.to) + 1; return n < ORDER.length ? strike(KEYS[n], ORDER[n]) : strike('clear', 'calm'); }
  const run = ORDER.map((l, i) => [b.dataset.do === 'all' ? KEYS[i] : chosen, l]);
  if (state.to !== 'calm') run.unshift(['clear', 'calm']);
  queue = run; next();
});
$('#sound').addEventListener('click', (e) => { audio = audio ? (audio.close(), null) : new AudioContext(); e.currentTarget.setAttribute('aria-pressed', !!audio); });
$('#slow').addEventListener('click', (e) => { pace = pace === 1 ? 0.3 : 1; e.currentTarget.setAttribute('aria-pressed', pace !== 1); });
await Promise.all([...document.fonts].map((f) => f.load().catch(() => {})));
showPages(); resize(); U.mouse.value.set(9, 9, 0);
if (location.hash === '#still') paused = true;
/** For checking one moment at a time: lab({how, from, to, times: [..]}) draws up to the last of them. */
window.lab = { set(how, from, to) { paused = true; Object.assign(state, { from, to: from, clock: 3 }); prepare(how, to); }, at(t) { state.dt = 1 / 60; state.t = t; state.clock = 3 + t; if (t >= ALL[state.how].end) done(); render(); gl.getContext().finish(); }, STRIKES };
kick();
// get the next looks ready while nothing is happening, so that a strike never waits
const ready = () => { const n = ORDER.find((l) => !worlds[l] && !places[l]); if (!n || paused) return; if (idle() && PLACES[n]) placeOf(n); else if (idle()) { world(n); draw(n, B); gl.compile(worlds[n].scene, worlds[n].camera); } setTimeout(ready, 250); };
setTimeout(ready, 400);
