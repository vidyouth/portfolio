import * as THREE from 'three';
import { loadModels } from './models.js';
import { RESULTS, mountResults, mountGuard, mountBlend } from './results.js';
import { mountArchitecture, mountWithdrawals } from './arch.js';
import { mountContact } from './contact.js';
import { mountMotion } from './motion.js';
import { mountField } from './field.js';
import { mountLines } from './lines.js';
import { mountTerrain } from './terrain.js';
import { homeHtml, pageColours, projectHtml, projectPath, short } from './templates';

const $ = (s, r = document) => r.querySelector(s),
  $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const { projects: P, profile: ME } = JSON.parse($('#site-data').textContent);
const N = P.length;
const canvas = $('#stage'),
  page = $('#page'),
  home = $('#home'),
  bodies = [];
const clamp = THREE.MathUtils.clamp,
  ease = (t) => ((t = clamp(t, 0, 1)), t * t * (3 - 2 * t));
let open = null,
  spin = 0,
  tilt = 0,
  gl = null,
  skill = null;

/* ---------- homepage ---------- */
if (!home.firstElementChild) home.innerHTML = homeHtml(P, ME); // opened on a project page
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-go]');
  if (!b || ev.metaKey || ev.ctrlKey || ev.shiftKey) return;
  ev.preventDefault();
  if (home.hidden) visit('/');
  go(b.dataset.go);
});
const go = (id) => (id === 'first' ? $('.step') : $('#' + id)).scrollIntoView({ behavior: 'auto' });
$('#count button').onclick = () => {
  go('all');
  $('#grid a').focus({ preventScroll: true });
};
$$('#groups button').forEach(
  (b) =>
    (b.onclick = () => {
      const on = b.getAttribute('aria-pressed') !== 'true';
      $$('#groups button').forEach((y) => y.setAttribute('aria-pressed', on && y === b));
      skill = on ? new Set(b.dataset.used.split(' ')) : null;
      $$('#row a').forEach((a) => a.classList.toggle('off', !!skill && !skill.has(a.dataset.slug)));
      $('#proof').textContent = on
        ? `${b.firstChild.textContent}: used in ${skill.size === N ? 'all ' + N : skill.size} project${skill.size > 1 ? 's' : ''}.`
        : 'Choose a skill to light up the projects that use it. The small number says how many there are.';
      if (on && $('#row').getBoundingClientRect().bottom > innerHeight)
        $('#row').scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' });
    }),
);
mountContact($('#end form'));

/* ---------- 3D ---------- */
/** False when the browser would draw WebGL on the processor, which is too slow to scroll through. */
function hasGpu() {
  const probe = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true });
  if (!probe) return false;
  // Some browsers don't count their software renderer as a caveat, so check its name too.
  const info = probe.getExtension('WEBGL_debug_renderer_info');
  const name = String(probe.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : probe.RENDERER));
  probe.getExtension('WEBGL_lose_context')?.loseContext();
  return !/swiftshader|llvmpipe|softpipe|software|basic render/i.test(name);
}

const still = (name) => `<img src="/models/${name}.webp" alt="" decoding="async">`;

const FLOOR = 0.44; // how tall a model stands when it is one floor of the building
const VIEW = 6.3; // world units from the top to the bottom of the screen

async function build() {
  if (!hasGpu()) throw new Error('No hardware-accelerated WebGL');
  const model = await loadModels();
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setClearColor(0, 0);
  // No tone mapping: a lit paper model should match the paper of the page.
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(),
    camera = new THREE.PerspectiveCamera(18, 1, 6, 36); // a long lens, close to an architect's projection
  camera.position.z = VIEW / 2 / Math.tan((camera.fov * Math.PI) / 360);
  scene.add(new THREE.HemisphereLight('#ffffff', '#d6cabb', 1.3));
  const sun = new THREE.DirectionalLight('#fffcf7', 2.35);
  sun.position.set(-4.6, 6.4, 11);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.012;
  scene.add(sun, sun.target);
  // The page itself catches the shadows.
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(60, 30), new THREE.ShadowMaterial({ color: '#20201e', opacity: 0.24 }));
  wall.position.z = -1.9;
  wall.receiveShadow = true;
  scene.add(wall);

  let z = 0;
  P.toReversed().forEach((p) => {
    const { mesh, mats, height } = model(p.slug),
      g = new THREE.Group();
    g.add(mesh);
    bodies.unshift({ g, mesh, height, foot: z, mats: mats.map((m) => [m, m.color.clone()]), lift: 0.02, k: 0, dim: 0 });
    z += height * FLOOR + 0.02;
    scene.add(g);
  });
  bodies.forEach((o, i) => (o.i = i));
  gl = { renderer, scene, camera, sun, wall, tall: z, W: 0, H: 0 };
}

/* Every model has a list of stops down the page. Each stop holds for a stretch
   of scroll; between stops the model travels, or leaves the screen and returns. */
let M = null; // measurements in pixels
function measure() {
  if (home.hidden) return;
  const H = canvas.clientHeight,
    W = canvas.clientWidth,
    y = scrollY,
    stops = P.map(() => []);
  const at = (el) => {
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + y + r.height / 2, w: r.width, h: r.height };
  };
  const tower = at($('#tower'));
  P.forEach((p, i) => stops[i].push({ kind: 'open', a: 0, b: 0, out: 0.9, ...tower, i }));
  $$('.step').forEach((s, i) => {
    const r = s.getBoundingClientRect(),
      top = r.top + y,
      inner = $('.front', s).getBoundingClientRect(),
      b = at($('.slot', s));
    b.v = b.y - (inner.top + y);
    stops[i].push({ kind: 'tour', a: top, b: top + r.height - H, in: 0.8, out: 0.8, ...b, top });
  });
  const add = (kind, el, i) => {
    const b = at(el),
      mid = b.y - H / 2;
    stops[i].push({ kind, a: mid - H * (kind === 'row' ? 0.6 : 0.3), b: mid + H * (kind === 'row' ? 0.75 : 0.5), in: 0.5, out: 0.3, ...b, i, el });
  };
  $$('.slot[data-kind=row]').forEach((el, i) => add('row', el, i));
  P.forEach((p, i) => add('pile', $('#pile'), i));
  const max = document.documentElement.scrollHeight - innerHeight;
  for (const s of stops) for (const t of s) t.a = Math.max(0, Math.min(t.a, max - 2));
  M = { H, W, stops, tour: $('#tour').getBoundingClientRect().top + y, tourEnd: $('#tour').getBoundingClientRect().bottom + y };
}
new ResizeObserver(() => {
  measure();
}).observe(home);

const E = new THREE.Euler(),
  FLAT = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)); // lying down, walls up
const mk = () => ({ p: new THREE.Vector3(), q: new THREE.Quaternion(), s: 1, out: 0.02 });
const A = mk(),
  B = mk(),
  T = mk(),
  Q2 = new THREE.Quaternion();
let lean = 0; // the building turns a little towards the pointer
/** One floor of the building made of all the models, inside the box `s`. `apart` pulls the floors apart. */
function floor(o, s, y, t, u, r, apart, turn) {
  const pitch = 0.5,
    z = Math.min((s.w * u) / 2.8, (s.h * u) / (gl.tall * Math.cos(pitch) + 2.8 * Math.sin(pitch))),
    up = (o.foot - gl.tall / 2 + ((N - 1) / 2 - o.i) * apart) * z;
  r.p.set((s.x - M.W / 2) * u, (M.H / 2 - (s.y - y)) * u + up * Math.cos(pitch), up * Math.sin(pitch));
  r.q.setFromEuler(E.set(pitch, 0.785 + turn + lean + apart * 0.6 * Math.sin(o.i * 2.1), 0)).multiply(FLAT);
  r.s = z;
  r.out = FLOOR;
}
/** Moves a model down by half its height, so its middle and not its base sits in the slot. */
const middle = (o, r) => r.p.sub(V.set(0, 0, r.s * r.out * o.height * 0.45).applyQuaternion(r.q));
const V = new THREE.Vector3();
function pose(o, s, y, t, u, r) {
  // u: pixels to world units; y: scroll
  const { H, W } = M,
    flat = (x, py) => r.p.set((x - W / 2) * u, (H / 2 - py) * u, 0);
  if (s.kind === 'open') floor(o, s, y, t, u, r, 0.05 * (1 + Math.sin(t * 0.6)) * (calm ? 0 : 1) + clamp(y / H, 0, 1) * 0.7, 0.16 * Math.sin(t * 0.22));
  else if (s.kind === 'pile') floor(o, s, y, t, u, r, 0, 0.12 * Math.sin(t * 0.2));
  else if (s.kind === 'tour') {
    // it starts as a plan seen from above and stands up while you scroll past it
    const h = calm ? 0.7 : clamp((y - s.a) / Math.max(1, s.b - s.a), 0, 1);
    flat(s.x, calm ? s.y - y : s.v);
    r.q.setFromEuler(E.set(-0.12 - ease(h * 1.3) * 0.86 + 0.015 * Math.sin(t * 0.7), 0, Math.PI / 6 - h * 0.92 + 0.02 * Math.sin(t * 0.5)));
    r.s = (s.w * u) / 2.35;
    r.out = 0.08 + ease(h * 1.35) * 0.92;
    middle(o, r);
  } else {
    // close to the page, so the shadows stay short; scaled to look the same size from there
    const z = gl.wall.position.z + 0.3,
      back = 1 - z / gl.camera.position.z;
    // read live, because the shelf sticks while the skills scroll past
    const b = s.el.getBoundingClientRect();
    flat(b.left + b.width / 2, b.top + b.height / 2).multiplyScalar(back).setZ(z);
    r.s = ((s.w * u) / 2.3) * back;
    r.out = o.hot ? 1 : 0.8;
    r.q.setFromEuler(E.set(-0.95, 0, o.hot ? -0.4 : 0.35));
    if (skill) {
      if (skill.has(P[o.i].slug)) {
        r.s *= 1.08;
        r.out = 1;
      } else r.s *= 0.88;
    }
    middle(o, r);
  }
  return r;
}
const mix = (a, b, t, r) => {
  r.p.lerpVectors(a.p, b.p, t);
  r.q.slerpQuaternions(a.q, b.q, t);
  r.s = a.s + (b.s - a.s) * t;
  r.out = a.out + (b.out - a.out) * t;
  return r;
};
function away(r, s, t, dir, H, u, small, i) {
  // t: 0 in place, 1 gone
  if (s.kind === 'tour') {
    if (dir > 0) {
      r.p.x += t * (small ? 0 : 7);
      r.p.y -= t * (small ? 9 : 2.6);
      r.p.z += t * 2;
      Q2.setFromEuler(E.set(-0.5 * t, 1.5 * t, -0.6 * t));
    } else {
      r.p.x -= t * (small ? 1.5 : 2.4);
      r.p.y += t * 7.5;
      r.p.z -= t * 3;
      Q2.setFromEuler(E.set(-1.1 * t, 0.5 * t, 0.5 * t));
    }
    r.q.premultiply(Q2);
    if (t > 0.98) r.s = 0;
  } else if (dir > 0) {
    r.p.x += Math.sin(i * 2.4) * 4 * t;
    r.p.y -= t * 3;
    r.p.z += t * 2;
    r.q.premultiply(Q2.setFromEuler(E.set(t * 1.2, Math.sin(i) * 2 * t, t * 0.8)));
    r.s *= 1 - t;
  } else {
    if (s.kind === 'open') r.p.y += t * (2 + i * 0.35);
    r.s *= t > 0.98 ? 0 : 1;
  }
  return r;
}
function where(o, y, ys, t, u, r) {
  // ys: smoothed scroll, for travel; y: real scroll, for staying glued to the page
  const S = M.stops[o.i],
    H = M.H,
    small = M.W <= 760;
  if (calm) {
    let best = S[0],
      bd = 1e9;
    for (const s of S) {
      const d = Math.max(s.a - y, y - s.b, 0);
      if (d < bd) {
        bd = d;
        best = s;
      }
    }
    return pose(o, best, y, 0, u, r);
  }
  let k = 0;
  while (k < S.length - 1 && ys > S[k].b && ys >= S[k + 1].a) k++;
  const s = S[k],
    n = S[k + 1];
  if (ys <= s.b || !n) return pose(o, s, s.kind === 'tour' ? ys : y, t, u, r);
  const gap = Math.max(1, n.a - s.b),
    cut = s.kind === 'row'; // never fly across the text between the shelf and the last page
  if (!cut && gap < (s.out + n.in) * H)
    return mix(pose(o, s, s.kind === 'tour' ? ys : y, t, u, A), pose(o, n, n.kind === 'tour' ? ys : y, t, u, B), ease((ys - s.b) / gap), r);
  const half = cut ? gap / 2 : 1e9,
    left = (ys - s.b) / Math.min(s.out * H, half),
    come = (n.a - ys) / Math.min(n.in * H, half);
  if (left < 1) return away(pose(o, s, s.kind === 'tour' ? ys : y, t, u, r), s, left * left, -1, H, u, small, o.i);
  pose(o, n, n.kind === 'tour' ? ys : y, t, u, r);
  if (come >= 1) {
    r.s = 0;
    return r;
  }
  return away(r, n, Math.pow(come, 1.6), 1, H, u, small, o.i);
}

/** False on stretches of the homepage that have no model, so nothing is drawn there. */
const near = (y) => M.stops.some((S) => S.some((s) => y > s.a - M.H * 1.1 && y < s.b + M.H * 1.1));

let lines = null;
let ys = 0,
  age = 9,
  last = 0,
  running = false,
  sharp = Math.min(devicePixelRatio, 2), // canvas pixels per page pixel
  slow = 0;
function frame(now) {
  if (!running) return;
  requestAnimationFrame(frame);
  if (!document.hidden) lines?.draw(Math.min((now - last) / 1000, 0.05), now / 1000);
  if (document.hidden || (!page.hidden && scrollY > innerHeight) || (!open && M && bodies.every((o) => o.k < 0.01) && !near(scrollY))) {
    last = now;
    return;
  }
  // Devices without a capable GPU: trade sharpness for speed after a run of slow frames.
  // Longer gaps are the browser pausing a covered window, not a slow device.
  slow = now - last > 45 && now - last < 500 ? slow + 1 : 0;
  if (slow > 5 && sharp > 0.5) {
    sharp = Math.max(0.5, sharp * 0.6);
    slow = 0;
    gl.W = 0; // resize on the next draw
  }
  draw(Math.min((now - last) / 1000, 0.05), now / 1000);
  last = now;
}
function draw(dt, now) {
  const { renderer, scene, camera, sun, wall } = gl,
    w = canvas.clientWidth,
    h = canvas.clientHeight;
  age += dt;
  if (w !== gl.W || h !== gl.H) {
    gl.W = w;
    gl.H = h;
    renderer.setPixelRatio(sharp);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    wall.position.z = w <= h ? -0.8 : -1.45; // small models, shorter shadows
    const half = (VIEW / 2) * camera.aspect + 2,
      tall = Math.max(half * 0.8, 6.5);
    Object.assign(sun.shadow.camera, { left: -half, right: half, top: tall, bottom: -tall, near: 1, far: 26 });
    sun.shadow.camera.updateProjectionMatrix();
    measure();
  }
  if (!M && !open) return;
  const vh = VIEW,
    vw = (vh * w) / h,
    u = vh / h,
    small = w <= 760,
    y = scrollY,
    t = calm ? 0 : now;
  const f = (r) => (calm ? 1 : 1 - Math.exp(-dt * r));
  // a long jump (skip button, back) lands at once instead of replaying every project
  ys = calm || Math.abs(y - ys) > h * 1.6 ? y : ys + (y - ys) * f(9);
  const settle = age > 1.1 ? 1 : f(5 + 30 * (age / 1.1) ** 3);
  lean += (aim * 0.35 - lean) * f(3);
  for (const o of bodies) {
    let r = settle,
      isOpen = open === o,
      lit = 0;
    if (isOpen) {
      const s = small ? vw / 3 : Math.min(vw * 0.17, vh * 0.3);
      T.p.set(small ? 0 : vw * 0.25, small ? vh * 0.055 : -vh * 0.06, 0.6);
      T.q.setFromEuler(E.set(-1.02 + tilt, 0, 0.45 + spin + (calm ? 0 : Math.sin(now * 0.4) * 0.12)));
      T.s = s;
      T.out = 1;
      middle(o, T);
      r = f(4.5);
    } else if (open) {
      T.p.copy(o.g.position);
      T.p.y += 1.5;
      T.q.copy(o.g.quaternion);
      T.s = 0;
      T.out = 0.02;
      r = f(6);
    } else {
      where(o, y, ys, t, u, T);
      const row = M.stops[o.i].find((s) => s.kind === 'row');
      if (skill && !skill.has(P[o.i].slug) && Math.abs(y - row.y + h / 2) < h * 1.2) lit = 0.6;
    }
    if (o.k < 0.01) {
      o.g.position.copy(T.p);
      o.g.quaternion.copy(T.q);
    } else {
      o.g.position.lerp(T.p, r);
      o.g.quaternion.slerp(T.q, r);
    }
    o.k += (T.s - o.k) * (open || age < 1.1 ? f(6) : r);
    o.g.scale.setScalar(Math.max(o.k, 0.001));
    o.g.visible = o.k > 0.01;
    o.lift += (T.out - o.lift) * f(isOpen ? 1.8 : 5);
    o.mesh.scale.z = 4 * Math.max(0.01, o.lift);
    if (Math.abs(lit - o.dim) > 0.002) {
      o.dim += (lit - o.dim) * f(7);
      for (const [m, c] of o.mats) m.color.copy(c).multiplyScalar(1 - o.dim);
    }
  }
  renderer.render(scene, camera);
}
function counter() {
  const c = $('#count');
  if (!M || home.hidden) return c.classList.add('off');
  const k = $$('.step').findIndex((s) => {
    const r = s.getBoundingClientRect();
    return r.top < innerHeight * 0.5 && r.bottom > innerHeight * 0.5;
  });
  c.classList.toggle('off', k < 0);
  if (k >= 0) $('span', c).textContent = `${k + 1} of ${N}`;
}
addEventListener('scroll', counter, { passive: true });

/** Each project's name finds its form while you scroll through its spread. */
const names = $$('.step');
function compose() {
  if (calm || home.hidden) return;
  for (const el of names) {
    const r = el.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) continue;
    const t = ease((innerHeight * 0.55 - r.top) / (innerHeight * 0.85));
    el.style.setProperty('--t', t.toFixed(4));
  }
}
addEventListener('scroll', compose, { passive: true });

/** Each project's words clear the page while its model travels, so they never cross. */
const words = $$('.step .front');
function fade() {
  if (!gl || calm || home.hidden) return;
  const H = innerHeight;
  for (const el of words) {
    const r = el.closest('.step').getBoundingClientRect();
    if (r.bottom < -H || r.top > H * 2) continue;
    el.style.opacity = Math.min(ease((H * 0.42 - r.top) / (H * 0.3)), ease((r.bottom - H * 0.62) / (H * 0.3))).toFixed(3);
  }
}
addEventListener('scroll', fade, { passive: true });

/** Marks the section you are reading in the running head. */
const heads = $$('#bar [data-go]');
function here() {
  const line = innerHeight * 0.4;
  let on = page.hidden ? null : 'all';
  if (page.hidden)
    for (const [id, name] of [
      ['about', 'about'],
      ['tour', 'all'],
      ['all', 'all'],
      ['work', 'work'],
      ['skills', null],
      ['end', 'end'],
    ])
      if (document.getElementById(id).getBoundingClientRect().top < line) on = name;
  for (const a of heads) a.dataset.go === on ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current');
}
addEventListener('scroll', here, { passive: true });

/* ---------- pointer ---------- */
$$('#row a').forEach((a) => {
  const o = () => bodies[P.findIndex((p) => projectPath(p) === a.getAttribute('href'))];
  for (const [n, v] of [
    ['pointerenter', 1],
    ['pointerleave', 0],
    ['focus', 1],
    ['blur', 0],
  ])
    a.addEventListener(n, () => {
      const b = o();
      if (b) b.hot = v;
    });
});
let press = null,
  aim = 0;
addEventListener('pointermove', (ev) => ev.pointerType === 'mouse' && (aim = ev.clientX / innerWidth - 0.5), { passive: true });
canvas.addEventListener('pointerdown', (ev) => {
  if (open) {
    press = { x: ev.clientX, y: ev.clientY, spin, tilt };
    canvas.setPointerCapture(ev.pointerId);
    canvas.classList.add('drag');
  }
});
canvas.addEventListener('pointermove', (ev) => {
  if (press) {
    spin = press.spin + (ev.clientX - press.x) * 0.01;
    tilt = clamp(press.tilt + (ev.clientY - press.y) * 0.006, -0.8, 0.8);
  }
});
for (const n of ['pointerup', 'pointercancel'])
  canvas.addEventListener(n, () => {
    press = null;
    canvas.classList.remove('drag');
  });
addEventListener('keydown', (ev) => {
  if (ev.key === 'Escape' && !page.hidden) visit('/');
});

/* ---------- moving between the homepage and project pages ---------- */
// Every address is also a real page; going between them in place keeps the 3D models moving.
history.scrollRestoration = 'manual';
let kept = 0,
  from = null,
  at = null;
const clean = (path) => path.replace(/\/*$/, '/');
addEventListener(
  'scroll',
  () => {
    if (!home.hidden && document.body.classList.contains('home')) kept = scrollY;
  },
  { passive: true },
);
function visit(path) {
  if (clean(path) !== at) {
    history.pushState(null, '', path);
    show();
  }
}
document.addEventListener('click', (ev) => {
  const a = ev.target.closest('a[href]');
  if (!a || a.target || ev.defaultPrevented || ev.button || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
  if (a.origin === location.origin && !a.hash && (a.pathname === '/' || P.some((p) => projectPath(p) === clean(a.pathname)))) {
    ev.preventDefault();
    visit(a.pathname);
  }
});
function show() {
  const first = at === null,
    path = clean(location.pathname);
  if (path === at) return;
  at = path;
  leave?.();
  leave = null;
  const i = P.findIndex((p) => projectPath(p) === path),
    p = P[i],
    was = !page.hidden;
  age = 0;
  document.body.classList.toggle('project', !!p);
  document.body.classList.toggle('home', !p);
  spin = tilt = 0;
  bodies.forEach((o) => (o.hot = 0));
  if (!first) {
    document.title = p ? `${p.title} · ${ME.person.name}` : ME.person.name;
    $('link[rel=canonical]')?.setAttribute('href', new URL(path, $('link[rel=canonical]').href).href);
  }
  if (p) {
    if (!was) from = kept;
    home.hidden = true;
    page.hidden = false;
    open = bodies[i] ?? null;
    render(p, first);
    if (!first) scrollTo(0, 0);
  } else {
    page.hidden = true;
    home.hidden = false;
    open = null;
    leave = enter(home, first);
    if (was) {
      scrollTo(0, from ?? 0);
      measure();
      ys = scrollY;
    }
  }
  counter();
  here();
}
/** Starts the scroll effects and line drawings of the page that is now showing. */
function enter(root, first) {
  const stop = [mountMotion(root, { calm })];
  const mast = $('.mast', root),
    room = $('.room', root);
  if (mast) {
    const field = gl && mountField(mast.parentElement, mast, { calm, gap: LINE, full: 0.86, open: 0.42, fine: 0.12 });
    if (field && first && !calm) field.pulse(1);
    stop.push(field, gl && mountTerrain(room, { calm }));
  }
  if (gl) {
    const spreads = $$('.step, #hero, .number', root).map((el) => ({
      el,
      id: P.findIndex((p) => p.slug === el.dataset.slug),
      words: $$('.what, .figure, .meta, .m .name, #intro, nav, .number p', el),
    }));
    lines = mountLines(canvas, spreads, { calm });
    stop.push(() => {
      lines?.stop();
      lines = null;
    });
  }
  return () => stop.forEach((f) => f?.());
}
const LINE = (box) => clamp(box.width / 180, 4, 11); // pixels between two lines of the cover
let leave = null; // stops the effects and the open diagram when you leave their page
function render(p, ready) {
  if (!ready) {
    page.style.cssText = pageColours(p);
    page.innerHTML = projectHtml(P, p);
  }
  $('#toarch').onclick = (ev) => {
    ev.preventDefault();
    $('#how').scrollIntoView({ behavior: calm ? 'auto' : 'smooth' });
  };
  const stop = [enter(page, false), mountArchitecture($('#live'), p, { calm })];
  leave = () => stop.forEach((f) => f());
  const r = RESULTS[p.slug],
    el = $('#results');
  if (!r) return; // a new project without results yet
  if (r.demo === 'bank') mountWithdrawals($('#bank'), { calm });
  else if (r.demo === 'guard') mountGuard(el);
  else if (r.demo === 'blend') mountBlend(el);
  else mountResults(el, r, { calm });
}
addEventListener('popstate', show);

await Promise.race([Promise.all(['700 1em Heros', '400 1em Heros'].map((f) => document.fonts.load(f))), new Promise((r) => setTimeout(r, 2500))]).catch(() => {});
try {
  await build();
} catch (err) {
  console.warn('3D unavailable, showing still pictures', err);
  document.body.classList.add('flat');
  canvas.hidden = true;
  $$('.slot[data-slug]').forEach((el) => (el.innerHTML = still(el.dataset.slug)));
  for (const el of [$('#tower'), $('#pile')]) el.innerHTML = still('tower');
}
show();
if (location.hash && !home.hidden) document.getElementById(location.hash.slice(1))?.scrollIntoView();
age = 9;
if (gl) {
  measure();
  fade();
  compose();
  running = true;
  last = performance.now();
  requestAnimationFrame(frame);
}
