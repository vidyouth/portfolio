import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ICONS } from './icons.js';
import { RESULTS, mountResults, mountGuard, mountBlend } from './results.js';
import { mountArchitecture, mountWithdrawals } from './arch.js';
import { mountContact } from './contact.js';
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
home.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-go]');
  if (b) go(b.dataset.go);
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
        ? `${b.textContent}: used in ${skill.size === N ? 'all ' + N : skill.size} project${skill.size > 1 ? 's' : ''}.`
        : 'Choose a skill to light up the projects that use it.';
      if (on && $('#row').getBoundingClientRect().bottom > innerHeight)
        $('#row').scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' });
    }),
);
mountContact($('#end form'));

/* ---------- 3D ---------- */
function spine(p, ink) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = ICONS[p.slug].back;
  g.fillRect(0, 0, 1024, 128);
  g.fillStyle = ink;
  g.font = '700 62px "Schibsted Grotesk",sans-serif';
  g.textBaseline = 'middle';
  g.fillText(short(p), 40, 68, 940);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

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

/** A project's icon as a flat drawing, for when there is no 3D. */
function flatIcon({ icon, shapes }) {
  const outline = (points) => `M${points.map((q) => `${q.x.toFixed(3)} ${(-q.y).toFixed(3)}`).join('L')}Z`;
  const paths = shapes().map((s) => `<path d="${[s, ...s.holes].map((c) => outline(c.getPoints(24))).join('')}"/>`);
  return `<svg viewBox="-1 -.9 2 1.8" fill="${icon}" fill-rule="evenodd" aria-hidden="true">${paths.join('')}</svg>`;
}

function build() {
  if (!hasGpu()) throw new Error('No hardware-accelerated WebGL');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.82;
  const scene = new THREE.Scene(),
    camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60);
  camera.position.z = 11;
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.42;
  scene.background = new THREE.Color('#0c0c0e');
  scene.fog = new THREE.Fog('#0c0c0e', 11.5, 23);
  const key = new THREE.DirectionalLight('#fff', 1.9);
  key.position.set(-4, 6, 8);
  scene.add(key);

  const W = 2,
    H = 1.8,
    D = 0.34;
  const glass = new THREE.MeshPhysicalMaterial({
    color: '#fff',
    transparent: true,
    opacity: 0.09,
    roughness: 0.04,
    metalness: 0,
    clearcoat: 1,
    specularIntensity: 1,
    envMapIntensity: 2.2,
    depthWrite: false,
  });
  const rim = new THREE.LineBasicMaterial({ color: '#fff', transparent: true, opacity: 0.26 });
  const shell = new RoundedBoxGeometry(W, H, D, 3, 0.04),
    lidGeo = new RoundedBoxGeometry(W, H, 0.05, 2, 0.02);
  const shellEdge = new THREE.EdgesGeometry(new THREE.BoxGeometry(W, H, D)),
    lidEdge = new THREE.EdgesGeometry(new THREE.BoxGeometry(W, H, 0.05));
  const backGeo = new RoundedBoxGeometry(W - 0.1, H - 0.08, 0.05, 2, 0.02),
    spineGeo = new THREE.PlaneGeometry(H - 0.08, D - 0.08);

  P.forEach((p, i) => {
    const k = ICONS[p.slug],
      ink = p.slug === 'floorplan-rlvr' || p.slug === 'vuln-triage' ? '#1b1a17' : '#fff';
    const geo = new THREE.ExtrudeGeometry(k.shapes(), {
      depth: 0.1,
      bevelEnabled: true,
      bevelSize: 0.014,
      bevelThickness: 0.02,
      bevelSegments: 3,
      curveSegments: 28,
    });
    geo.translate(0, 0, -0.05);
    const back = new THREE.MeshStandardMaterial({ color: k.back, roughness: 0.55 });
    const iconMat = new THREE.MeshPhysicalMaterial({ color: k.icon, roughness: 0.28, clearcoat: 0.7, metalness: 0.05 });
    const spineMat = new THREE.MeshStandardMaterial({ map: spine(p, ink), roughness: 0.5 });
    {
      const g = new THREE.Group(),
        b = new THREE.Mesh(backGeo, back);
      b.position.z = -D / 2 + 0.05;
      g.add(b);
      const ic = new THREE.Mesh(geo, iconMat);
      g.add(ic);
      const sh = new THREE.Mesh(shell, glass);
      g.add(sh, new THREE.LineSegments(shellEdge, rim));
      const sp = new THREE.Mesh(spineGeo, spineMat);
      sp.rotation.set(0, -Math.PI / 2, 0);
      sp.rotateZ(-Math.PI / 2);
      sp.position.x = -W / 2 - 0.004;
      g.add(sp);
      const lid = new THREE.Group();
      lid.position.set(-W / 2, 0, D / 2 + 0.026);
      const lm = new THREE.Mesh(lidGeo, glass),
        le = new THREE.LineSegments(lidEdge, rim);
      lm.position.x = le.position.x = W / 2;
      lid.add(lm, le);
      g.add(lid);
      bodies.push({ i, g, ic, lid, mats: [back, iconMat, spineMat].map((m) => [m, m.color.clone()]), lift: 0, k: 0, dim: 0 });
      scene.add(g);
    }
  });
  gl = { renderer, scene, camera, bg: new THREE.Color('#0c0c0e'), W: 0, H: 0 };
}

/* Every case has a list of stops down the page. Each stop holds for a stretch
   of scroll; between stops the case travels, or leaves the screen and returns. */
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
  P.forEach((p, i) => stops[i].push({ kind: 'open', a: 0, b: 0, out: 0.8, i }));
  $$('.step').forEach((s, i) => {
    const r = s.getBoundingClientRect(),
      top = r.top + y,
      inner = s.firstElementChild.getBoundingClientRect(),
      b = at($('.slot', s));
    b.v = b.y - (inner.top + y);
    stops[i].push({ kind: 'tour', a: top, b: top + r.height - H, in: 0.8, out: 0.8, ...b, top });
  });
  const add = (kind, el, i) => {
    const b = at(el),
      mid = b.y - H / 2;
    stops[i].push({ kind, a: mid - H * (kind === 'row' ? 0.4 : kind === 'grid' ? 0.3 : 0.22), b: mid + H * 0.5, in: 0.5, out: 0.3, ...b, i });
  };
  $$('.slot[data-kind=grid]').forEach((el, i) => add('grid', el, i));
  $$('.slot[data-kind=work]').forEach((el) =>
    add(
      'work',
      el,
      P.findIndex((p) => p.slug === el.dataset.slug),
    ),
  );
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
  mat = new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, -1, 0)),
  LIE = new THREE.Quaternion();
{
  // lying flat with the spine towards you and its title reading left to right
  mat.makeBasis(new THREE.Vector3(0, 0, -1), new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 1, 0));
  LIE.setFromRotationMatrix(mat);
}
const mk = () => ({ p: new THREE.Vector3(), q: new THREE.Quaternion(), s: 1, out: 0.02, lid: 0 });
const A = mk(),
  B = mk(),
  T = mk(),
  tint = new THREE.Color(),
  Q2 = new THREE.Quaternion();
function pose(o, s, y, t, u, r) {
  // u: pixels to world units; y: scroll
  const { H, W } = M,
    small = W <= 760,
    flat = (x, py) => r.p.set((x - W / 2) * u, (H / 2 - py) * u, 0);
  r.out = 0.02;
  r.lid = 0;
  if (s.kind === 'open') {
    const d = s.i - 3,
      k = Math.min(1, Math.max(0.36, W / H / 1.6)),
      a = Math.abs(d);
    r.p.set(
      d * 1.2 * k + (small ? 0 : 1.5),
      -d * (small ? 1.35 : 0.98) + 0.2 * Math.sin(d * 0.9 + t * 0.5) + (small ? 1.2 : 0.3) + y * u,
      0.9 + d * 0.3 - a * 0.1,
    );
    r.q.setFromEuler(E.set(-0.62 + 0.16 * Math.sin(d * 0.8 + t * 0.4), 0.42 + 0.1 * Math.sin(d), -0.42 + 0.22 * Math.sin(d * 0.6 + t * 0.3)));
    r.s = small ? 0.84 : 1;
  } else if (s.kind === 'tour') {
    const h = calm ? 0.5 : clamp((y - s.a) / Math.max(1, s.b - s.a), 0, 1);
    flat(s.x, calm ? s.y - y : s.v);
    r.q.setFromEuler(E.set(0.08 + 0.03 * Math.sin(t * 0.7), -0.5 + h * 0.75 + 0.04 * Math.sin(t * 0.5), 0));
    r.s = (s.w * u) / 2;
    r.out = 0.1 + 0.14 * Math.sin(h * Math.PI);
  } else if (s.kind === 'pile') {
    const n = N - 1 - s.i,
      z = Math.min((s.w * u) / 2.1, (s.h * u) / (N * 0.36 + 0.5), 1.5);
    flat(s.x, s.y - y);
    r.s = z;
    r.p.y += (n - (N - 1) / 2) * 0.37 * z;
    r.p.x += Math.sin(n * 2.3) * 0.07 * z;
    r.q.setFromEuler(E.set(0.16, Math.sin(n * 1.7) * 0.13 - 0.22, 0)).multiply(LIE);
    r.p.z = -(n - 3.5) * -0.06 * z;
  } else {
    flat(s.x, s.y - y);
    r.s = (s.w * u) / 2.05;
    const hot = o.hot ? 1 : 0;
    r.out = 0.04 + hot * 0.14;
    r.q.setFromEuler(E.set(0.05 + hot * 0.1, s.kind === 'work' ? -0.42 + 0.05 * Math.sin(t * 0.6) : hot * -0.3, 0));
    if (s.kind === 'row' && skill) {
      if (skill.has(P[o.i].slug)) {
        r.s *= 1.1;
        r.out = 0.2;
      } else r.s *= 0.9;
    }
  }
  return r;
}
const mix = (a, b, t, r) => {
  r.p.lerpVectors(a.p, b.p, t);
  r.q.slerpQuaternions(a.q, b.q, t);
  r.s = a.s + (b.s - a.s) * t;
  r.out = a.out + (b.out - a.out) * t;
  r.lid = 0;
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
    if (s.kind === 'open') r.p.y += t * 2;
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
    cut = s.kind === 'work'; // never fly across the skills text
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

let ys = 0,
  age = 9,
  last = 0,
  running = false,
  sharp = Math.min(devicePixelRatio, 2), // canvas pixels per page pixel
  slow = 0;
function frame(now) {
  if (!running) return;
  requestAnimationFrame(frame);
  if (document.hidden || (!page.hidden && scrollY > innerHeight)) {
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
  const { renderer, scene, camera } = gl,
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
    measure();
  }
  if (!M && !open) return;
  const vh = 2 * Math.tan((camera.fov * Math.PI) / 360) * camera.position.z,
    vw = (vh * w) / h,
    u = vh / h,
    small = w <= 760,
    y = scrollY,
    t = calm ? 0 : now;
  const f = (r) => (calm ? 1 : 1 - Math.exp(-dt * r));
  // a long jump (skip button, back) lands at once instead of replaying every project
  ys = calm || Math.abs(y - ys) > h * 1.6 ? y : ys + (y - ys) * f(9);
  const settle = age > 1.1 ? 1 : f(5 + 30 * (age / 1.1) ** 3);
  let cur = open?.i ?? -1;
  if (!open) {
    const k = M.stops.findIndex((s) => ys > s[1].a - h * 0.5 && ys < s[1].b + h * 0.5);
    cur = k;
  }
  for (const o of bodies) {
    let r = settle,
      isOpen = open === o,
      lit = 0;
    if (isOpen) {
      T.p.set(small ? 0.12 * vw : vw * 0.275, small ? vh * 0.22 : 0, 1);
      T.q.setFromEuler(E.set(0.12 + tilt, -0.5 + spin + (calm ? 0 : Math.sin(now * 0.5) * 0.08), 0));
      T.s = small ? Math.min(0.62, vw * 0.2) : Math.min(1.3, vw * 0.125);
      T.out = 0.42;
      T.lid = -1.95;
      r = f(4.5);
    } else if (open) {
      T.p.copy(o.g.position);
      T.p.y += 1.5;
      T.q.copy(o.g.quaternion);
      T.s = 0;
      T.out = 0.02;
      T.lid = 0;
      r = f(6);
    } else {
      where(o, y, ys, t, u, T);
      const row = M.stops[o.i].find((s) => s.kind === 'row');
      if (skill && !skill.has(P[o.i].slug) && Math.abs(y - row.y + h / 2) < h * 0.75) lit = 0.82;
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
    o.lid.rotation.y += (T.lid - o.lid.rotation.y) * f(isOpen ? 2.6 : 7);
    o.lift += (T.out - o.lift) * f(5);
    o.ic.position.z = o.lift;
    o.ic.rotation.y += ((isOpen && !calm ? Math.sin(now * 0.9) * 0.35 : 0) - o.ic.rotation.y) * f(4);
    if (Math.abs(lit - o.dim) > 0.002) {
      o.dim += (lit - o.dim) * f(7);
      for (const [m, c] of o.mats) m.color.copy(c).multiplyScalar(1 - o.dim);
    }
  }
  // the room picks up a little of the current project's colour
  if (cur >= 0) tint.set(ICONS[P[cur].slug].back).multiplyScalar(0.06).lerp(gl.bg, 0.4);
  else tint.copy(gl.bg);
  scene.background.lerp(tint, f(3));
  scene.fog.color.copy(scene.background);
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

/* ---------- pointer ---------- */
$$('#grid a, #row a').forEach((a) => {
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
let press = null;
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
// Every address is also a real page; going between them in place keeps the 3D cases moving.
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
    if (was) {
      scrollTo(0, from ?? 0);
      measure();
      ys = scrollY;
    }
  }
  counter();
}
let leave = null; // stops the open diagram when you leave its page
function render(p, ready) {
  if (!ready) {
    page.style.cssText = pageColours(p);
    page.innerHTML = projectHtml(P, p);
  }
  $('#toarch').onclick = (ev) => {
    ev.preventDefault();
    $('#how').scrollIntoView({ behavior: calm ? 'auto' : 'smooth' });
  };
  leave = mountArchitecture($('#live'), p, { calm });
  const r = RESULTS[p.slug],
    el = $('#results');
  if (!r) return; // a new project without results yet
  if (r.demo === 'bank') mountWithdrawals($('#bank'), { calm });
  else if (r.demo === 'guard') mountGuard(el);
  else if (r.demo === 'blend') mountBlend(el);
  else mountResults(el, r, { calm });
}
addEventListener('popstate', show);

await Promise.race([document.fonts.load('700 62px "Schibsted Grotesk"'), new Promise((r) => setTimeout(r, 2500))]).catch(() => {});
try {
  build();
} catch (err) {
  console.warn('3D unavailable, showing flat icons', err);
  document.body.classList.add('flat');
  canvas.hidden = true;
  $$('.slot[data-c]').forEach((el) => (el.innerHTML = flatIcon(ICONS[el.dataset.slug])));
}
show();
age = 9;
if (gl) {
  measure();
  running = true;
  last = performance.now();
  requestAnimationFrame(frame);
}
