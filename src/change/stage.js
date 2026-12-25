// Plays a change of outfit: a canvas over the page that shows the old page turning into the new one (ways.js).
// Under it the real page changes at once and goes home, so that what you see at the end is already there.
import * as THREE from 'three';
import { hush, sharpness } from '../site/pace.js';
import { picture } from './picture';
import { shout, streets } from './sets';
import { HEAD, OPEN, WAYS, clamp } from './ways';

/** The light each look brings. */
const HOT = { '': '#ffe2b0', dark: '#ffe2b0', red: '#ffb59a', tesla: '#4a66ff', stardust: '#7ea6ff', city: '#ff4a8c', posters: '#fff0d8', comic: '#ffe100', orbit: '#8cc0ff', pinball: '#ffb04a' };
/** How each look arrives. The ones that are not here open in a ring of light. */
const WAY = { tesla: 'toe', city: 'skyline', posters: 'press', comic: 'krakoom', orbit: 'liftoff', pinball: 'ricochet' };
const LEAD = 0.3; // how long the bolt feels its way down
const lerp = THREE.MathUtils.lerp;
const nextFrame = () => new Promise((r) => requestAnimationFrame(r));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

let kit = null; // made for the first change, and kept
function make() {
  const canvas = document.createElement('canvas');
  canvas.id = 'change';
  canvas.setAttribute('aria-hidden', 'true');
  const gl = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  const target = () => new THREE.WebGLRenderTarget(4, 4, { samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const page = () => Object.assign(new THREE.CanvasTexture(document.createElement('canvas')), { colorSpace: THREE.SRGBColorSpace, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const M = target(),
    A = page(),
    B = page(),
    outline = new THREE.CanvasTexture(document.createElement('canvas')),
    word = new THREE.CanvasTexture(document.createElement('canvas')),
    sky = new THREE.CanvasTexture(document.createElement('canvas')),
    seam = new THREE.DataTexture(new Float32Array(512), 512, 1, THREE.RedFormat, THREE.FloatType);
  outline.generateMipmaps = word.generateMipmaps = false;
  outline.minFilter = word.minFilter = THREE.LinearFilter;
  word.premultiplyAlpha = true;
  sky.generateMipmaps = true;
  sky.minFilter = THREE.LinearMipmapLinearFilter;
  seam.minFilter = seam.magFilter = THREE.NearestFilter;
  const P = Object.fromEntries(
    Object.entries({
      a: A,
      b: B,
      bolt: sky,
      mask: M.texture,
      seam,
      bang: word,
      asp: 1,
      T: 0,
      t: 0,
      seed: 0,
      dark: 0,
      flash: 0,
      clock: 0,
      at: new THREE.Vector2(),
      shake: new THREE.Vector2(),
      hot: new THREE.Color(),
      haze: new THREE.Vector3(0.62, 0.03, 0.16),
      k: new THREE.Vector4(),
      box: new THREE.Vector4(),
      path: Array.from({ length: 12 }, () => new THREE.Vector3()),
    }).map(([k, value]) => [k, { value }]),
  );
  const full = (frag) =>
    new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: P,
      vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `${HEAD}
float tri(float x){return abs(fract(x/6.283185)-.5)*4.-1.;}
${frag}
void main(){vec2 u=vUv+shake;vec3 c=scene(u);vec2 q=(vUv-at)*vec2(asp,1.);c+=(hot*.35+.65)*flash*.3*exp(-length(q)*3.);c+=(h21(gl_FragCoord.xy+fract(clock)*170.)-.5)*.004;gl_FragColor=vec4(max(c,0.),1.);
#include <colorspace_fragment>
}`,
    });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)),
    looks = {};
  screen.frustumCulled = false;
  const it = { canvas, gl, M, A, B, outline, word, sky, pen: sky.image.getContext('2d'), seam, P, screen, scene: new THREE.Scene().add(screen), flat: new THREE.Camera(), legs: 0 };
  it.look = (way) => (looks[way] ??= full((WAYS[way] ?? OPEN).frag));
  it.town = () => (it.streets ??= streets(P));
  return it;
}

/* ---- the bolt ---- */
function split(a, b, rough, into) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (len < 7) return into.push(b);
  const m = [(a[0] + b[0]) / 2 + (Math.random() - 0.5) * len * rough, (a[1] + b[1]) / 2 + (Math.random() - 0.5) * len * rough * 0.4];
  split(a, m, rough, into);
  split(m, b, rough, into);
}
/** The channel down to `x`, `y` (in pixels) and its branches: { w: width, l: points, at: when it starts to grow }. */
function forge(x, y, W, H) {
  const main = [[x + (Math.random() - 0.5) * W * 0.3, -20]],
    bolt = [{ w: 1, l: main, at: 0 }];
  split(main[0], [x, y], 0.4, main);
  const grow = (from, w, len, side, at, deep) => {
    const l = [from];
    split(from, [from[0] + side * len * (0.5 + Math.random() * 0.6), from[1] + len * (0.45 + Math.random() * 0.6)], 0.36, l);
    bolt.push({ w, l, at });
    if (deep)
      for (let i = 0; i < 2; i++) grow(l[Math.floor((0.25 + Math.random() * 0.6) * l.length)], w * 0.5, len * 0.45, Math.random() < 0.7 ? side : -side, at + 0.15, deep - 1);
  };
  for (let i = 0; i < 7; i++) {
    const n = 0.06 + ((i + Math.random()) / 7) * 0.84;
    grow(main[Math.floor(n * main.length)], 0.22 + Math.random() * 0.2, (90 + Math.random() * 230) * Math.min(1, W / 900 + 0.25), i % 2 ? 1 : -1, n * 0.75, 2);
  }
  return bolt;
}
/** First faint feelers find the way down. When they touch, the whole channel lights at once and the side branches die first. */
function drawBolt(it, bolt, T, W, H) {
  const { pen, sky } = it,
    on = bolt && T > -LEAD && T < 0.75;
  if (!on && !it.lit) return;
  it.lit = on;
  sky.needsUpdate = true;
  pen.clearRect(0, 0, W, H);
  if (!on) return;
  const u = Math.max(1, H / 700),
    reach = clamp((T + LEAD) / LEAD) ** 1.5;
  const line = (l, w, a) => {
    if (l.length < 2 || a < 0.01) return;
    pen.globalAlpha = Math.min(1, a);
    pen.lineWidth = Math.max(0.5, w);
    pen.beginPath();
    for (const p of l) pen.lineTo(p[0], p[1]);
    pen.stroke();
  };
  pen.strokeStyle = '#fff';
  pen.lineJoin = pen.lineCap = 'round';
  // one bright stroke and one weaker echo down the same path
  const main = T < 0 ? 0 : Math.max(Math.exp(-T * 7), T > 0.17 ? 0.5 * Math.exp(-(T - 0.17) * 8) : 0);
  for (const { w, l, at } of bolt) {
    if (T < 0) {
      const g = clamp((reach - at) / (at ? 0.3 : 1)),
        n = Math.floor(l.length * g);
      line(l.slice(0, n), u * 0.9, 0.4 * (at ? 0.7 : 1));
      if (g > 0 && g < 1) line(l.slice(Math.max(0, n - 7), n), u * 2, 0.8);
    } else {
      const life = at ? Math.exp(-T * 13) : main;
      line(l, u * (w === 1 ? 6.5 * (0.35 + 0.65 * life) : 5 * w * life), (life - 0.06) * 1.6);
    }
  }
}

/* ---- the ball ---- */
/** Sends the ball off from `x`, `y`, bouncing off the edges, and works out when each tile of the page turns over. */
function rack(it, x, y, asp) {
  const { P, seam } = it,
    wide = asp > 1,
    cols = wide ? Math.round(asp * 6) : 4,
    rows = wide ? 6 : 9,
    r = wide ? 0.058 : 0.04,
    speed = wide ? 3.1 : 2.3,
    stop = 1.32,
    path = P.path.value,
    side = Math.random() < 0.5 ? -1 : 1,
    p = [x * asp, y],
    v = wide ? [0.82 * side, -0.57] : [0.5 * side, -0.87],
    most = [asp, 1];
  let t = 0.12,
    n = 0;
  path[n++].set(...p, t);
  while (n < path.length && t < stop - 1e-4) {
    const far = v.map((d, i) => ((d > 0 ? most[i] - r : r) - p[i]) / d),
      i = far[0] < far[1] ? 0 : 1,
      go = Math.min(far[i], (stop - t) * speed);
    p[0] += v[0] * go;
    p[1] += v[1] * go;
    t += go / speed;
    path[n++].set(...p, t);
    v[i] *= -1;
  }
  it.legs = n;
  for (let i = n; i < path.length; i++) path[i].copy(path[n - 1]);
  P.box.value.set(cols, rows, r, 0);
  const d = seam.image.data;
  d.fill(9);
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const cx = ((i + 0.5) / cols) * asp,
        cy = (j + 0.5) / rows;
      let best = 9;
      for (let m = 1; m < n; m++) {
        const a = path[m - 1],
          b = path[m],
          ux = b.x - a.x,
          uy = b.y - a.y,
          k = clamp(((cx - a.x) * ux + (cy - a.y) * uy) / (ux * ux + uy * uy || 1));
        best = Math.min(best, lerp(a.z, b.z, k) + Math.hypot(cx - a.x - ux * k, cy - a.y - uy * k) / 1.6);
      }
      d[j * cols + i] = Math.min(best, 1.12);
    }
  seam.needsUpdate = true;
}
function ballAt({ P, legs }, T) {
  const path = P.path.value,
    last = path[legs - 1],
    i = Math.max(
      1,
      path.findIndex((q, n) => n && q.z >= T),
    ),
    a = path[i - 1],
    b = T >= last.z ? last : path[i],
    k = b.z > a.z ? clamp((T - a.z) / (b.z - a.z)) : 1;
  return [lerp(a.x, b.x, k), lerp(a.y, b.y, k)];
}

/**
 * Changes the page to `theme`. `site` is what main.js lends: redraw() draws its moving canvases now; swap() changes the page
 * underneath; pose() says where the building stands on the new cover; set(age, motion) sets the clock of the new outfit
 * and moves its building and letters; outline() draws them flat in the 3D canvas and returns that canvas.
 * Returns { before(dt), after(), skip(), done }: call the first two before and after the site draws each frame.
 */
export function change(theme, site) {
  const way = WAY[theme] ?? 'open',
    how = WAYS[way] ?? OPEN;
  let it = null,
    now = null, // the new page
    bolt = null,
    t = -1, // not yet running
    T = -9,
    W = 1,
    H = 1,
    clock = 0,
    over = false,
    finish;
  const done = new Promise((r) => (finish = r));
  const size = () => {
    W = document.documentElement.clientWidth;
    H = innerHeight;
    const d = sharpness(1, Math.min(1.6, Math.max(1.25, devicePixelRatio)));
    it.gl.setPixelRatio(d);
    it.gl.setSize(W, H, false);
    it.M.setSize(Math.round(W * d), Math.round(H * d));
    it.P.asp.value = W / H;
    const s = Math.min(1.25, devicePixelRatio);
    it.sky.dispose();
    it.sky.image.width = Math.round(W * s);
    it.sky.image.height = Math.round(H * s);
    it.pen.setTransform(s, 0, 0, s, 0, 0);
    it.lit = true;
    return d;
  };
  const show = (texture, canvas) => {
    if (texture.image !== canvas || texture.w !== canvas.width || texture.h !== canvas.height) {
      texture.dispose();
      Object.assign(texture, { image: canvas, w: canvas.width, h: canvas.height });
    }
    texture.needsUpdate = true;
  };
  function draw() {
    const { P, gl } = it,
      after = Math.max(0, T),
      knocks = how.ball ? P.path.value.slice(1, it.legs - 1).map((q) => q.z) : (how.knocks ?? []),
      jolt = (T > 0 && T < 0.5 && how.H ? Math.exp(-T * 9) * 0.011 : 0) + knocks.reduce((s, at) => s + (T > at ? Math.exp(-(T - at) * 16) * 0.0035 : 0), 0);
    P.T.value = T;
    P.t.value = Math.max(0, t);
    P.clock.value = clock;
    P.dark.value = how.H ? how.dark(after) * clamp(t / Math.max(0.01, how.H - 0.1)) ** 1.3 : 0;
    P.k.value.set(...(T < 0 && how.H ? [0, 0, 0, 0] : how.k(T, t, how.ball && ballAt(it, T))));
    P.shake.value.set(Math.sin(t * 91) * jolt, Math.cos(t * 77) * jolt);
    P.flash.value = how.H && T >= 0 ? Math.exp(-T * 11) * 0.9 : 0;
    drawBolt(it, bolt, T, W, H);
    it.screen.material = it.look(way);
    if (how.streets && T >= 0 && P.k.value.y < 1) {
      const town = it.town();
      town.move(T, W / H);
      gl.setRenderTarget(it.M);
      gl.render(town.scene, town.camera);
      gl.setRenderTarget(null);
    }
    gl.render(it.scene, it.flat);
  }
  async function begin() {
    hush(9000);
    it = kit ??= make();
    const d = size(),
      old = await picture(d, site.redraw),
      { P } = it;
    show(it.A, old.canvas);
    show(it.B, old.canvas);
    P.hot.value.set(HOT[theme] ?? HOT['']);
    P.seed.value = Math.random() * 6;
    P.at.value.set(0.5, 0.5);
    P.mask.value = how.mask ? it.outline : it.M.texture;
    t = 0;
    T = -how.H - 0.001;
    draw();
    document.body.append(it.canvas);
    it.canvas.style.opacity = 0;
    it.canvas.getBoundingClientRect();
    it.canvas.style.opacity = 1;
    await wait(150);
    // the old page is a picture now, so the real one can change and go home behind it
    await site.swap();
    await nextFrame();
    site.set(Math.max(0, -how.wake), how.motion(0));
    await nextFrame();
    now = await picture(d, site.redraw);
    show(it.B, now.canvas);
    const { x, y, up, half } = site.pose(),
      land = way === 'toe' ? y + up * 0.86 : y;
    P.at.value.set(x, land);
    P.box.value.set(x, y + up, y - up, half);
    if (how.H) bolt = forge(x * W, (1 - land) * H, W, H);
    if (how.ball) rack(it, x, land, W / H);
    if (how.streets) it.town().lay(W / H);
    if (how.bang) {
      shout(it.word.image, W / H);
      it.word.dispose();
      it.word.needsUpdate = true;
    }
    if (how.globe) P.box.value.set(site.globe().x, site.globe().y, site.globe().r, 0);
    if (over) return;
    if (how.mask) show(it.outline, site.outline());
    it.gl.compile(it.scene, it.flat);
    draw();
    await nextFrame(); // the first drawing makes the shaders: don't count the time it took
    it.running = true;
  }
  function end() {
    if (over) return;
    over = true;
    site.set(null, null);
    hush(1200);
    if (!it) return finish();
    it.running = false;
    it.canvas.style.opacity = 0;
    setTimeout(() => {
      it.canvas.remove();
      // nothing big is kept between two changes
      for (const x of [it.A, it.B, it.outline, it.word, it.sky, it.M]) x.dispose();
      for (const x of [it.A, it.B]) x.image = document.createElement('canvas');
      finish();
    }, 260);
  }
  begin().catch(async (err) => {
    console.warn('The change was cut short', err);
    if (!now) await site.swap();
    end();
  });
  return {
    done,
    before(dt) {
      if (!it?.running || over) return;
      t += dt;
      clock += dt;
      T = t - how.H;
      if (t >= how.end) return end();
      site.set(Math.max(0, T - how.wake), how.motion(T));
    },
    after() {
      if (!it?.running || over) return;
      if (T >= 0) {
        now.live();
        show(it.B, now.canvas);
        if (how.mask) show(it.outline, site.outline());
      }
      draw();
    },
    skip: () => now && end(),
  };
}
