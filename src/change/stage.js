// Plays a change of outfit: a canvas over the page that shows the old page turning into the new one (ways.js).
// Under it the real page changes at once and goes home, so that what you see at the end is already there.
import * as THREE from 'three';
import { hush, isModest, sharpness } from '../site/pace.js';
import { picture } from './picture';
import { shout, streets } from './sets';
import { HEAD, PLAN, WAYS, clamp, smooth } from './ways';

const FADE = 0.2; // seconds in which the picture gives way to the page
/** The light each look brings. */
const HOT = {
  '': '#ffe2b0',
  dark: '#ffe2b0',
  red: '#ffb59a',
  house: '#fff3e0',
  zoom: '#ffd9c8',
  tesla: '#4a66ff',
  city: '#ff4a8c',
  posters: '#fff0d8',
  comic: '#ffe100',
  orbit: '#8cc0ff',
  pinball: '#ffb04a',
};
/** How each look arrives. Original comes back as a floor plan. */
const WAY = { house: 'storeys', zoom: 'press', tesla: 'toe', city: 'skyline', posters: 'press', comic: 'krakoom', orbit: 'planet', pinball: 'ricochet' };
const lerp = THREE.MathUtils.lerp;
const nextFrame = () => new Promise((r) => requestAnimationFrame(r));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

let kit = null; // made for the first change, and kept
function make() {
  const canvas = document.createElement('canvas');
  canvas.id = 'change';
  canvas.setAttribute('aria-hidden', 'true');
  const gl = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  const bad = { shader: false }; // a shader that this graphics card refuses
  gl.debug.onShaderError = () => (bad.shader = true);
  const target = () =>
    new THREE.WebGLRenderTarget(4, 4, { samples: 4, resolveDepthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const page = () =>
    Object.assign(new THREE.CanvasTexture(document.createElement('canvas')), {
      colorSpace: THREE.NoColorSpace, // the shaders turn it into light themselves (lin): for the browser that takes six times as long
      generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter,
    });
  const M = target(),
    A = page(),
    B = page(),
    outline = new THREE.CanvasTexture(document.createElement('canvas')),
    word = new THREE.CanvasTexture(document.createElement('canvas')),
    seam = new THREE.DataTexture(new Float32Array(512), 512, 1, THREE.RedFormat, THREE.FloatType);
  outline.generateMipmaps = word.generateMipmaps = false;
  outline.minFilter = word.minFilter = THREE.LinearFilter;
  word.premultiplyAlpha = true;
  seam.minFilter = seam.magFilter = THREE.NearestFilter;
  const P = Object.fromEntries(
    Object.entries({
      a: A,
      b: B,
      mask: M.texture,
      seam,
      bang: word,
      asp: 1,
      T: 0,
      t: 0,
      seed: 0,
      dark: 0,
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
void main(){vec2 u=vUv+shake;vec3 c=scene(u);c+=(h21(gl_FragCoord.xy+fract(clock)*170.)-.5)*.004;gl_FragColor=vec4(max(c,0.),1.);
#include <colorspace_fragment>
}`,
    });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)),
    looks = {};
  screen.frustumCulled = false;
  const it = { canvas, gl, M, A, B, outline, word, seam, P, screen, scene: new THREE.Scene().add(screen), flat: new THREE.Camera(), legs: 0, bad };
  it.look = (way) => (looks[way] ??= full((WAYS[way] ?? PLAN).frag));
  it.town = () => (it.streets ??= streets(P));
  return it;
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
    side = x > 0.6 ? -1 : x < 0.4 || Math.random() < 0.5 ? 1 : -1,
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
 * Changes the page to `theme`, starting from the place `from` where it was chosen. `site` is what main.js lends: redraw() draws its moving canvases now; swap() changes the page
 * underneath; pose() says where the building stands on the new cover; set(age, motion) sets the clock of the new outfit
 * and moves its building and letters; outline() draws them flat in the 3D canvas and returns that canvas.
 * plan() lets the old page lie down in the 3D scene.
 * Returns { before(dt), after(), skip(), done }: call the first two before and after the site draws each frame.
 */
export function change(theme, site, from) {
  const way = WAY[theme] ?? 'plan',
    how = WAYS[way] ?? PLAN;
  let it = null,
    now = null, // the new page
    t = -1, // not yet running
    T = -9,
    W = 1,
    H = 1,
    clock = 0,
    left = null, // the moment the picture has become the page, so that the page can show itself
    over = false,
    finish;
  const done = new Promise((r) => (finish = r));
  const size = () => {
    W = document.documentElement.clientWidth;
    H = innerHeight;
    const d = sharpness(1, isModest() ? 1.1 : Math.min(1.6, Math.max(1.25, devicePixelRatio)));
    it.gl.setPixelRatio(d);
    it.gl.setSize(W, H, false);
    it.M.setSize(Math.round(W * d), Math.round(H * d));
    it.P.asp.value = W / H;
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
      jolt = knocks.reduce((s, at) => s + (T > at ? Math.exp(-(T - at) * 16) * 0.0035 : 0), 0);
    P.T.value = T;
    P.t.value = Math.max(0, t);
    P.clock.value = clock;
    P.dark.value = how.H ? how.dark(after) * smooth(clamp(t / how.H)) : 0;
    P.k.value.set(...(T < 0 && how.H ? [0, 0, 0, 0] : how.k(T, t, how.ball && ballAt(it, T))));
    P.shake.value.set(Math.sin(t * 91) * jolt, Math.cos(t * 77) * jolt);
    it.screen.material = it.look(way);
    if (how.streets && T >= 0 && P.k.value.y < 1) {
      const town = it.town();
      town.move(T, W / H);
      gl.setRenderTarget(it.M);
      gl.render(town.scene, town.camera);
      gl.setRenderTarget(null);
    }
    gl.render(it.scene, it.flat);
    if (it.bad.shader) throw new Error('A shader failed');
  }
  async function begin() {
    hush(9000);
    it = kit ??= make();
    it.bad.shader = false;
    const d = size(),
      old = await picture(d, site.redraw),
      { P } = it;
    it.canvas.style.transition = it.canvas.style.pointerEvents = '';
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
    if (W !== document.documentElement.clientWidth) {
      size(); // the new page can be without a scrollbar
      draw();
    }
    site.set(Math.max(0, -how.wake), how.motion(0));
    await nextFrame();
    if (how === PLAN) {
      // from here on the page itself shows it
      site.plan(old.canvas);
      await nextFrame();
      await nextFrame();
      now = old;
      it.canvas.style.transition = 'none';
      it.canvas.style.opacity = 0;
      return (it.running = !over);
    }
    now = await picture(d, site.redraw);
    show(it.B, now.canvas);
    const { x, y, up, half } = site.pose(),
      { at } = P;
    if (way === 'toe') at.value.set(x, y + up * 0.86);
    else if (from) at.value.set(from.x / W, 1 - from.y / H);
    else at.value.set(x, y);
    if (how.bang) {
      // the lettering is as wide as the screen, so it stays near the middle
      const room = W > H ? 0.06 : 0.015;
      at.value.x = Math.min(0.5 + room, Math.max(0.5 - room, at.value.x));
      at.value.y = Math.min(0.58, Math.max(0.42, at.value.y));
    }
    P.box.value.set(x, y + up, y - up, half);
    if (how.ball) rack(it, at.value.x, at.value.y, W / H);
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
    if (how === PLAN) site.plan(null);
    hush(1200);
    if (!it) return finish();
    it.running = false;
    it.canvas.style.opacity = 0;
    setTimeout(() => {
      it.canvas.remove();
      // nothing big is kept between two changes
      for (const x of [it.A, it.B, it.outline, it.word, it.M]) x.dispose();
      // `outline` too: with the 3D canvas left in it, the next change would make it the size that canvas happens to have, which is not the size it gets
      for (const x of [it.A, it.B, it.outline]) x.image = document.createElement('canvas');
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
      site.set(Math.max(0, T - how.wake), how.motion(T), T);
      if (left === null && T >= how.clear) {
        left = T;
        it.canvas.style.opacity = 0;
        it.canvas.style.pointerEvents = 'none';
      }
    },
    after() {
      if (!it?.running || over || how === PLAN || (left !== null && T > left + FADE)) return;
      if (T >= 0) {
        now.live();
        show(it.B, now.canvas);
        // it is drawn in the 3D canvas itself, in plain red and green, so not once the page begins to show
        if (how.mask && left === null) show(it.outline, site.outline());
      }
      try {
        draw();
      } catch (err) {
        console.warn('The change was cut short', err);
        end();
      }
    },
    skip: () => now && end(),
    /** True once you can use the page again; what is still moving is the page itself. */
    get free() {
      return left !== null;
    },
  };
}
