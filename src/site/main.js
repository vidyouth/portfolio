import * as THREE from 'three';
import { loadModels } from './models.js';
import { RESULTS, mountResults, mountGuard, mountBlend } from './results.js';
import { mountArchitecture, mountWithdrawals } from './arch.js';
import { mountContact } from './contact.js';
import { mountMotion } from './motion.js';
import { mountField } from './field.js';
import { glide } from './glide.js';
import { mountLines } from './lines.js';
import { mountThread } from './thread.js';
import { mountTerrain } from './terrain.js';
import { mountLetter } from './letter.js';
import { mountMotifs } from './motifs.js';
import { mountPlay } from '../storm/play';
import { FIRST, ORIGINAL, OUTFITS } from '../outfits/list';
import { globe, mountPlanet } from '../outfits/planet';
import { wardrobe } from '../outfits/wardrobe';
import { worlds } from '../outfits/worlds';
import { tag } from './tag.js';
import { picker } from './picker.js';
import { change } from '../change/stage';
import { plan } from '../change/plan';
import { COLOURS } from './models.js';
import { beat, hush, least, meet, sharpness, thin } from './pace.js';
import { art } from './art';
import { LENS_META } from '../lib/lens';
import { BRIEF, PROOF, TRY, homeHtml, pageColours, projectHtml, projectPath, short } from './templates';

/** Tells the loading page how much of the site has arrived, from 0 to 1. */
const arrived = (part) => dispatchEvent(new CustomEvent('ready-to', { detail: part }));
arrived(0.35);
const $ = (s, r = document) => r.querySelector(s),
  $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const touch = matchMedia('(pointer: coarse)').matches;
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
  gl = null;

/* ---------- homepage ---------- */
if (!home.firstElementChild) home.innerHTML = homeHtml(P, ME); // opened on a project page
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-go]');
  if (!b || ev.metaKey || ev.ctrlKey || ev.shiftKey) return;
  ev.preventDefault();
  if (home.hidden) visit('/');
  go(b.dataset.go);
});
const go = (id) => {
  if (root.dataset.wall) {
    if (id === 'tour') return hang(root.dataset.wall === 'wall' ? 1 : null);
    hang('me', { at: once });
  }
  once();
  function once() {
    $('#' + id).scrollIntoView({ behavior: 'instant' });
  }
};
/** House and Zoom go straight from the cover into the projects, through all of them and out into the page about me. */
const PASSAGES = ['house', 'zoom'];
const passing = () => PASSAGES.includes(root.dataset.world);
/* What somebody is hiring for. In House its rooms are lit, and the walk goes only through them. An address that ends in
   ?lens=ml-research opens the page that way. */
let wanted = null; // the projects that show it
/** The rooms you walk through, by number. */
const walk = () => (wanted && passing() ? wanted : P.map((_, i) => i));
function hiring(lens) {
  const some = P.flatMap((p, i) => (p.lenses.includes(lens) ? [i] : []));
  wanted = some.length ? some : null;
  if (wanted) root.dataset.lens = lens;
  else delete root.dataset.lens;
  $$('.ask button').forEach((b) => b.setAttribute('aria-pressed', !!wanted && b.dataset.lens === lens));
  $('.cover .fits').textContent = wanted ? LENS_META[lens].headline : '';
  for (const list of ['#plan li', '#grid li', '.step', '#map a:not(:first-child)']) $$(list).forEach((el, i) => el.classList.toggle('away', !!wanted && !wanted.includes(i)));
  counted = -1;
  measure();
}
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('.ask button');
  if (b) hiring(b.getAttribute('aria-pressed') === 'true' ? null : b.dataset.lens);
});
$$('#groups button').forEach(
  (b) =>
    (b.onclick = () => {
      const on = b.getAttribute('aria-pressed') !== 'true';
      $$('#groups button').forEach((y) => y.setAttribute('aria-pressed', on && y === b));
      const skill = on ? new Set(b.dataset.used.split(' ')) : null;
      $('#groups').classList.toggle('on', on);
      using = skill ?? new Set();
      $$('#row li').forEach((li) => {
        const a = $('a', li);
        li.classList.toggle('on', !!skill?.has(a.dataset.slug));
        li.classList.toggle('off', !!skill && !skill.has(a.dataset.slug));
      });
      $('#proof').textContent = on
        ? `${b.firstChild.textContent}: used in ${skill.size === N ? 'all ' + N : skill.size} project${skill.size > 1 ? 's' : ''}.`
        : PROOF;
      if (on && $('#row').getBoundingClientRect().bottom < 60) $('#row').scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' });
    }),
);
const PREVIEW = import.meta.env.PUBLIC_PREVIEW === '1'; // one page without a server, so the address stays put
if (PREVIEW) {
  history.replaceState(null, ''); // a reload starts at the cover again
  $('#end form').addEventListener('submit', (ev) => {
    ev.preventDefault();
    $('#sent').textContent = 'The form is switched off in this preview.';
  });
} else mountContact($('#end form'));

/** Pointing at a room of the house marks the skills that went into it. */
$$('#row li').forEach((li) => {
  const { slug } = $('a', li).dataset,
    mark = (on) => $$('#groups button').forEach((b) => b.classList.toggle('his', on && b.dataset.used.split(' ').includes(slug)));
  for (const type of ['pointerenter', 'focusin']) li.addEventListener(type, () => mark(true));
  for (const type of ['pointerleave', 'focusout']) li.addEventListener(type, () => mark(false));
});

/** In House your name is painted across the rooms while you type it. */
$('#end [name=name]').addEventListener('input', (ev) => places?.on?.greet?.(ev.target.value));

/** The email address is put together here, because robots that collect addresses only read the page as it is sent. */
const mail = ME.person.mail.join('@');
for (const a of $$('[data-mail]')) Object.assign(a, { href: `mailto:${mail}`, textContent: mail });
for (const b of $$('[data-copy-mail]')) {
  b.hidden = !navigator.clipboard;
  b.onclick = async () => {
    const done = await navigator.clipboard.writeText(mail).then(() => true, () => false);
    b.textContent = done ? 'Copied' : 'Select it to copy';
    setTimeout(() => (b.textContent = 'Copy'), 2000);
  };
}

/** Runs a change of the page as one movement, where the browser can. */
const move = (change) => (calm || document.hidden || !document.startViewTransition ? (change(), null) : document.startViewTransition(change));

/* ---------- colours, and what a look dresses the page in ---------- */
const root = document.documentElement;
const outfit = (id = root.dataset.theme) => OUTFITS.find((o) => o.id === id);
/** A value that outlives the visit. Private windows may refuse to keep it. */
const keep = (key, value) => {
  try {
    return value === undefined ? localStorage.getItem(key) : localStorage.setItem(key, value);
  } catch {
    return null;
  }
};
function pressed() {
  // in House you walk from the cover straight into the first room, and read about me after the last
  const walks = PASSAGES.includes(outfit()?.id);
  $(walks ? '#tour' : '#open').after($('#about'));
  // and as you have just seen every project, the internship comes before the list of them
  if (walks) $('#about').after($('#work'));
  else $('#all').after($('#work'));
  // the posters beside the skills are the ones of the list, once more
  if (outfit()?.id === 'zoom') mountMotifs($('.job')?.dataset.slug, [$('#work')]);
  if (outfit()?.id === 'zoom' && !$('#row .poster'))
    for (const a of $$('#row a')) {
      const name = document.createElement('span');
      name.textContent = a.textContent;
      a.replaceChildren(name);
      a.insertAdjacentHTML('beforeend', $(`#grid [data-slug="${a.dataset.slug}"] .poster`).outerHTML.replaceAll('lens-wall', 'lens-row'));
    }
  const on = root.dataset.theme ?? '';
  $$('[data-theme-is]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.look === 'original' ? !outfit() : b.dataset.themeIs === on));
  looks.show(outfit()?.id);
  $$('[data-look-name]').forEach((el) => (el.textContent = outfit()?.name ?? ORIGINAL));
}
/** Dresses the page. `struck` when it comes with an entrance of its own. */
function wear(theme, struck) {
  const on = outfit(theme);
  if (theme) root.dataset.theme = theme;
  else delete root.dataset.theme;
  if (on && !on.paper) root.dataset.struck = on.live ? 'live' : 'calm';
  else delete root.dataset.struck;
  lamps();
  pressed();
  if (gl) tone(struck);
  behind(struck);
  effects?.();
  effects = enter(page.hidden ? home : page, false);
  keep('theme', theme);
  found();
}
/** Evening in House: the sun goes down, the lamps go on, and the page turns dark with it. */
function lamps(on = !!keep('lamps')) {
  const lit = on && root.dataset.theme === 'house';
  if (lit) root.dataset.lamps = 'on';
  else delete root.dataset.lamps;
  $('#lamps').setAttribute('aria-pressed', lit);
}
for (const b of [$('#lamps'), ...$$('[data-lamps]', home)])
  b.addEventListener('click', () => {
    const on = !root.dataset.lamps;
    keep('lamps', on ? '1' : '');
    lamps(on);
  });
lamps();
/** To the top of the homepage, at once. */
function goHome() {
  if (root.dataset.wall) hang(null, { now: true });
  if (home.hidden) {
    kept = 0;
    history.pushState(PREVIEW ? { path: '/' } : null, '', PREVIEW ? '' : '/');
    show();
  }
  scrollTo({ top: 0, behavior: 'instant' });
  ys = 0;
}
/** Takes away the tag that says there are more looks. */
function found() {
  hint?.();
  hint = null;
}
let laid = null; // the old page, while it becomes a floor of the building
let changing = null; // the change of outfit that is playing
/** Puts on a look from anywhere on the site. A new outfit makes its entrance on the cover; new colours stay where you are. */
function changeTo(theme, from) {
  if (changing || (theme === (root.dataset.theme ?? '') && !outfit())) return;
  const enters = !!outfit(theme) || !!outfit();
  if (theme === (root.dataset.theme ?? '')) return goHome();
  if (!enters || !gl || calm) {
    root.classList.add('repaint');
    const run = move(() => {
      wear(theme, false);
      if (enters) goHome();
    });
    (run?.finished ?? Promise.resolve()).finally(() => root.classList.remove('repaint'));
    return;
  }
  root.classList.add('changing');
  found();
  const floor = OUTFITS.indexOf(outfit()) + 1; // of the look that is on, in the picker
  changing = change(theme, {
    redraw,
    plan(picture) {
      laid?.remove();
      laid = picture && plan(gl, bodies, picture, Math.min(floor, N - 1));
      root.classList.toggle('landing', !!laid);
      root.style.setProperty('--words', 0);
    },
    outline: () => closet.outline(),
    globe: () => globe(innerWidth / innerHeight > 0.95),
    pose: tower,
    set(age, motion, T) {
      if (laid && T !== undefined) root.style.setProperty('--words', laid.at(T).toFixed(3));
      whirl = motion?.spin ?? 0;
      closet.motion = motion;
      if (age === null) return;
      closet.age = places.age = age;
      if (planet) planet.age = age;
    },
    async swap() {
      goHome();
      wear(theme, true);
      measure();
      const css = getComputedStyle(root);
      const faces = ['--big', '--number'].map((k) => css.getPropertyValue(k).trim()).filter(Boolean);
      const heavy = css.getPropertyValue('--heavy').trim() || '400';
      await Promise.race([Promise.all([places.ready, ...faces.map((f) => document.fonts.load(`${heavy} 1em ${f}`))]), new Promise((done) => setTimeout(done, 900))]);
    },
  }, from);
  changing.done.then(() => {
    changing = null;
    root.classList.remove('changing');
  });
}
/** In House: the object in the room moves, and the words under it say what the project measured. */
function tryIt(b) {
  const box = b.closest('.what, #intro'),
    told = $('.told', box);
  places?.on?.run?.(steps.findIndex((el) => el.dataset.slug === b.dataset.try) + 1);
  told.textContent = TRY[b.dataset.try][1];
  box.classList.add('telling');
}
const looks = picker($('#picker'), changeTo);
// a look is kept from the first change on, the original too, so the tag never comes back
let hint = keep('theme') === null ? tag(changeTo, calm) : null;
document.addEventListener('click', (ev) => {
  if (ev.target.closest('[data-open-looks]')) return looks.offer(true);
  const does = ev.target.closest('[data-try]');
  if (does) return tryIt(does);
  if (ev.target.closest('.story .sheet, .reasons .window')) places?.on?.run?.(steps.findIndex((el) => el.dataset.slug === page.dataset.slug) + 1);
  const b = ev.target.closest('.colours [data-theme-is]');
  if (b) changeTo(b.dataset.themeIs);
});
const busy = () => changing && !changing.free;
// while it plays the page stands still, and a click or Escape goes straight to the end
for (const type of ['wheel', 'touchmove']) addEventListener(type, (ev) => busy() && ev.preventDefault(), { passive: false });
addEventListener(
  'keydown',
  (ev) => {
    if (!busy() || ev.metaKey || ev.ctrlKey || ev.altKey) return;
    if (ev.key === 'Escape') changing.skip();
    if (ev.key !== 'Tab') ev.preventDefault();
    ev.stopPropagation();
  },
  true,
);
addEventListener('pointerdown', (ev) => busy() && ev.target.id === 'change' && changing.skip(), true);
pressed();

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

// The shadows end where the projects end: the highest and lowest point of the wall that can catch one.
const ends = { value: new THREE.Vector2(-99, 99) };
function shade(u, H) {
  if (ahead) {
    const r = ahead.parentElement.getBoundingClientRect(),
      deep = 1 - gl.wall.position.z / gl.camera.position.z;
    ends.value.set((H / 2 - r.bottom) * u * deep, (H / 2 - r.top) * u * deep);
    return;
  }
  const { top, bottom } = $('#tour').getBoundingClientRect(),
    on = !open && !dock.at && top < H && bottom > 0,
    back = 1 - gl.wall.position.z / gl.camera.position.z; // the wall is further away than the page
  ends.value.set(on ? (H / 2 - bottom) * u * back : -99, on ? (H / 2 - top) * u * back : 99);
}

async function build() {
  if (!hasGpu()) throw new Error('No hardware-accelerated WebGL');
  const model = await loadModels();
  arrived(0.6);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  meet(renderer.getContext());
  renderer.setClearColor(0, 0);
  // No tone mapping: a lit paper model should match the paper of the page.
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(),
    camera = new THREE.PerspectiveCamera(18, 1, 6, 36); // a long lens, close to an architect's projection
  camera.position.z = VIEW / 2 / Math.tan((camera.fov * Math.PI) / 360);
  const sky = new THREE.HemisphereLight('#fffdfa', '#dcc3aa', 1);
  scene.add(sky);
  const sun = new THREE.DirectionalLight('#fff3e4', 1);
  sun.position.set(-4.6, 6.4, 11);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(touch && innerWidth < 900 ? 1024 : 1536);
  sun.shadow.radius = 5; // soft edges, like a paper model near a window
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.012;
  scene.add(sun, sun.target);
  // The page itself catches the shadows.
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(60, 30), new THREE.ShadowMaterial({}));
  wall.position.z = -1.9;
  wall.receiveShadow = true;
  wall.material.onBeforeCompile = (shader) => {
    shader.uniforms.ends = ends;
    shader.vertexShader = shader.vertexShader.replace('void main() {', 'varying float high;\nvoid main() {\nhigh = (modelMatrix * vec4(position, 1.)).y;');
    shader.fragmentShader = shader.fragmentShader.replace('void main() {', 'uniform vec2 ends;\nvarying float high;\nvoid main() {\nif (high < ends.x || high > ends.y) discard;');
  };
  scene.add(wall);

  let z = 0;
  P.toReversed().forEach((p) => {
    const { mesh, height } = model(p.slug),
      g = new THREE.Group();
    g.add(mesh);
    bodies.unshift({ g, mesh, height, foot: z, lift: 0.02, k: 0, turn: 0 });
    z += height * FLOOR + 0.02;
    scene.add(g);
  });
  bodies.forEach((o, i) => (o.i = i));
  gl = { renderer, scene, camera, sun, sky, wall, warm: model.warm, tints: model.tints, tall: z, W: 0, H: 0 };
  const word = $('.mast').textContent.toUpperCase();
  closet = wardrobe(gl, bodies, VIEW, word);
  const projects = P.map((p) => ({ slug: p.slug, name: BRIEF[p.slug] ?? short(p), figure: art(p.slug).figure[0], kind: p.category, when: p.when }));
  places = worlds({ projects, meshes: bodies.map((o) => o.mesh), word, calm, area: $('#open'), bar: $('#bar'), choose, enter: (n) => visit(projectPath(P[n - 1])) }, berth);
}
/* In Posters the homepage is one wall that you move over in every direction. It doesn't scroll: a poster comes off
   the wall with its words beside it, and the one with the name opens into the pages about me. `data-wall` on the
   root says which: 'wall', the number of a project, or 'me'. */
const choose = (n) => hang(n === 0 ? 'me' : n);
let turning = 0; // the wait while the poster with the name fills the screen
/** Hangs everything back on the wall (null), or takes down a project (from 1) or the poster with the name ('me'). `at` runs once its page can be seen. */
function hang(what, { now = calm, at, push = true } = {}) {
  const to = String(what ?? 'wall'),
    was = root.dataset.wall;
  clearTimeout(turning);
  turning = 0;
  if (!was || was === to) return at?.();
  if (push) history.pushState({ ...history.state, wall: to }, '');
  const turn = () => {
    turning = 0;
    if (!root.dataset.wall) return;
    root.dataset.wall = to;
    steps.forEach((el, i) => el.classList.toggle('on', String(i + 1) === to));
    scrollTo({ top: 0, behavior: 'instant' });
    ys = 0;
    measure();
    here();
    compose();
    at?.();
  };
  if (now || (to !== 'me' && was !== 'me')) return turn();
  if (was === 'me') return void move(turn);
  turning = setTimeout(() => move(turn), 620);
}
/** Puts the homepage on the wall, or back into one long page. */
function wall(on) {
  if (!on) delete root.dataset.wall;
  else root.dataset.wall ??= 'wall';
  if (!on || root.dataset.wall === 'wall') steps.forEach((el) => el.classList.remove('on'));
}
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-hang]');
  if (!b) return;
  const k = b.dataset.hang,
    n = +root.dataset.wall || 0;
  if (k === 'back') {
    hang(null);
    $('#open [data-go]').focus({ preventScroll: true });
  } else hang(k === 'next' ? (n % N) + 1 : k === 'prev' ? ((n + N - 2) % N) + 1 : k);
});
addEventListener('keydown', (ev) => {
  if (!root.dataset.wall || home.hidden || changing || ev.altKey || ev.metaKey || ev.ctrlKey || ev.target.closest('input, textarea, #picker')) return;
  if (ev.key === 'Escape' && root.dataset.wall !== 'wall') return hang(null);
  const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[ev.key],
    n = +root.dataset.wall;
  if (!step || root.dataset.wall === 'me') return;
  ev.preventDefault();
  if (n) hang(((n - 1 + (step[0] || -step[1]) + N) % N) + 1);
  else places.on?.nudge?.(...step);
});
let places = null; // the outfits that take the place of the cover and the project pages
let leg = null; // the two rooms you are between, and how far you are
/** How far down the projects you are: 0 on the cover, 1 while the first one stands still, 1.5 halfway to the second. */
function along() {
  const H = M.H,
    y = scrollY,
    rooms = walk(),
    at = rooms.map((i) => M.stops[i][1].top),
    last = rooms.length - 1;
  leg = null;
  if (passing() && y < at[0]) {
    leg = [0, rooms[0] + 1, y / at[0]];
    return leg[1] * leg[2];
  }
  if (y >= at[last]) {
    // and out of the last room into the one in the hall, where you read who this is
    const from = at[last] + (calm ? 0 : pause() * H),
      t = passing() ? ease((y - from) / (y + $('#about').getBoundingClientRect().top - from)) : 0;
    if (t) leg = [rooms[last] + 1, N + 1, t];
    return t ? THREE.MathUtils.lerp(...leg) : rooms[last] + 1;
  }
  if (y >= at[0]) {
    const i = at.findLastIndex((a) => y >= a),
      from = at[i] + (calm ? 0 : pause() * H);
    leg = [rooms[i] + 1, rooms[i + 1] + 1, ease((y - from) / (at[i + 1] - from))];
    return THREE.MathUtils.lerp(...leg);
  }
  // a little way down the street with the cover, the rest while the first project comes in
  return 0.3 * ease(y / H) + 0.7 * ease((y - at[0] + H) / H);
}
/** Draws the world that is on, wherever it can be seen: behind the cover and behind the projects. */
function visitWorld(dt, now) {
  if (!places.on) return;
  leg = null;
  let p = null,
    held = 0; // how far you are through the stretch where a project stands still
  if (!home.hidden && !open && M) {
    const seen = ({ top, bottom }) => top < M.H && bottom > 0,
      { wall } = root.dataset;
    if (wall) p = wall === 'me' ? null : turning ? -1 : +wall || 0;
    else if (seen($('#open').getBoundingClientRect()) || seen($('#tour').getBoundingClientRect()) || (passing() && seen($('#about').getBoundingClientRect()))) {
      p = along();
      const s = M.stops[Math.min(N, leg?.[2] ? leg[0] : Math.round(p)) - 1]?.[1];
      if (s && !calm) held = clamp((scrollY - s.top) / (pause() * M.H), 0, 1);
    }
  }
  // in House a project page starts in its room, and ends with a look into the next one
  let step = 0,
    evening = {}; // what else House draws
  if (indoors()) {
    const slot = $('#next .big').getBoundingClientRect(),
      tale = $('.story .sheet', page)?.getBoundingClientRect(),
      reasons = $('.reasons .window', page)?.getBoundingClientRect(),
      i = steps.findIndex((el) => el.dataset.slug === page.dataset.slug);
    $('#hero').classList.toggle('past', scrollY >= screen());
    if (scrollY < screen()) [p, step] = [i + 1, scrollY / screen()];
    else if (root.dataset.world === 'zoom') {
      // out of this poster and into the next, while the next title page comes
      if (slot.top < screen() && slot.bottom > 0) leg = [i + 1, ((i + 1) % N) + 1, ease(1 - clamp(slot.top / (screen() * 0.75), 0, 1))];
      if (leg) p = THREE.MathUtils.lerp(...leg);
    }
    else if (tale && tale.top < screen() && tale.bottom > $('#bar').offsetHeight) {
      p = i + 1;
      const whole = $('.story', page).getBoundingClientRect();
      evening = { near: { x: tale.left, y: tale.top, w: tale.width, h: tale.height, k: clamp((screen() - whole.top) / (whole.height + screen() * 0.6), 0, 1) } };
    } else if (reasons && reasons.top < screen() && reasons.bottom > $('#bar').offsetHeight) {
      p = i + 1;
      const all = [...$$('.why li', page)],
        wide = reasons.width > screen(),
        read = screen() * (wide ? 0.62 : 0.86), // the choice that is on this line is the one you read
        // after the last one you walk to the front, where the figure comes together
        front = clamp((0.92 * screen() - $('.number', page).getBoundingClientRect().top) / (0.95 * screen()), 0, 1),
        spot = Math.max(0, all.findLastIndex((li) => li.getBoundingClientRect().top < read));
      all.forEach((li, n) => li.classList.toggle('on', n === spot));
      evening = { near: { x: reasons.left, y: reasons.top, w: reasons.width, h: reasons.height, k: 0.5, spot, aside: wide ? 0.46 : 0, above: wide ? 0 : 0.42, front: calm ? Math.round(front) : front } };
      $('.reasons', page).style.setProperty('--front', front.toFixed(3));
    } else if (slot.top < screen() && slot.bottom > 0) [p, step] = [((i + 1) % N) + 1, clamp(slot.top / screen(), 0, 1)];
  }
  // and the homepage ends in front of the whole house, while the evening comes
  if (root.dataset.world === 'house' && !home.hidden && !open && p === null) {
    const H = screen(),
      { top } = $('#skills').getBoundingClientRect();
    if (top < H) {
      p = 0;
      const last = clamp((0.35 * H - $('#end').getBoundingClientRect().top) / (0.8 * H), 0, 1),
        box = $('#used').getBoundingClientRect(),
        // where the list is beside it, the house has made room before the list comes
        beside = getComputedStyle($('.shelf')).position === 'sticky',
        come = clamp((0.2 * H - top) / ((beside ? 0.6 : 0.7) * H), 0, 1);
      $('.shelf').style.opacity = clamp(come * 5 - 4, 0, 1) * clamp(1 - last * 8, 0, 1);
      evening = {
        dusk: clamp((0.4 * H - top) / (0.5 * H), 0, 1),
        greeting: last > 0,
        chosen: using.size && !last ? using : null,
        // it comes in from above when you have read past it
        seat: { x: box.left, y: Math.max(top < -0.5 * H ? -box.height - 20 : 0, box.top), w: box.width, k: last || come < 1 ? Math.min(come, 1 - last) : 1 },
      };
    }
  }
  // the internship is told in the room of its project
  const job = root.dataset.world === 'house' && !home.hidden && !open ? $('.job .sheet').getBoundingClientRect() : null;
  if (job && job.top < screen() && job.bottom > $('#bar').offsetHeight) {
    const room = steps.findIndex((el) => el.dataset.slug === $('.job').dataset.slug) + 1,
      also = p !== null && (evening.seat || !$('#about').offsetHeight ? 'below' : 'above');
    p ??= room;
    evening.near = { x: job.left, y: job.top, w: job.width, h: job.height, k: clamp((screen() - job.top) / (screen() + job.height), 0, 1), room, also, aside: job.width > job.height ? 0.5 : 0 };
  }
  // in Zoom the last poster goes up with the words on it
  if (root.dataset.world === 'zoom' && p !== null && !indoors()) evening.lift = Math.max(0, screen() - $('#about').getBoundingClientRect().bottom);
  const rooms = wanted && !home.hidden && root.dataset.world === 'house' ? new Set(wanted.map((i) => P[i].slug)) : null;
  if (rooms && p !== null && !evening.seat) evening.chosen = rooms;
  places.draw({ p, leg, night: !!root.dataset.lamps, held, dt, now, mouse: calm ? { x: 0, y: 0 } : hand, pick, step: calm ? 0 : step, ...evening });
  if (p === null || indoors()) return;
  if (passing()) $('#open').style.setProperty('--cover', clamp(1 - Math.max(p, places.on.inside) * 5, 0, 1).toFixed(2));
  // the words of a project show while you stand in front of it
  const at = places.on.at ?? p;
  if (passing()) {
    const { top, bottom } = $('#about').getBoundingClientRect(),
      h = screen();
    $('.say').style.setProperty('--show', Math.min(places.on.landed, clamp(1 - top / (h * 0.18), 0, 1), root.dataset.world === 'zoom' ? 1 : clamp((bottom - h * 0.9) / (h * 0.1), 0, 1)).toFixed(2));
  }
  steps.forEach((el, i) => {
    let show = calm ? 1 : clamp(1.28 - Math.abs(at - i - 1) * 6, 0, 1);
    // in House the words stand under the room, and are gone before they would pass over it
    if (show && root.dataset.world === 'house') show = Math.min(clamp(1.3 - Math.abs(at - i - 1) * 13, 0, 1), clamp(1 - (screen() - $('.what', el).getBoundingClientRect().bottom) / (screen() * 0.07), 0, 1));
    // in Zoom they stand still on the poster, and are gone before the page takes them along
    // upright they are gone sooner on the way in to the next one, because the name grows down into them
    if (show && root.dataset.world === 'zoom') show = Math.min(clamp(1.3 - Math.abs(at - i - 1) * (at > i + 1 && innerWidth < innerHeight ? 60 : 13), 0, 1), clamp(1.3 - Math.abs($('.inside', el).getBoundingClientRect().top) / (screen() * (innerWidth < innerHeight ? 0.015 : 0.05)), 0, 1));
    show *= places.on.landed ?? 1;
    show = `${+show.toFixed(2)}`;
    if (el.dataset.show !== show) el.style.setProperty('--show', (el.dataset.show = show));
  });
}
const screen = () => canvas.clientHeight || innerHeight;
/** A project page in House, where the room is the first thing you see. */
const indoors = () => passing() && !page.hidden;
const hand = { x: 0, y: 0 }; // follows the pointer
let planet = null;
/** Puts the planet behind the page, or takes it away. */
function behind(struck) {
  const wanted = outfit()?.sky === 'planet';
  if (!wanted) planet = planet?.stop() ?? null;
  else if (gl) planet ??= mountPlanet({ calm, struck });
  planet?.draw(performance.now() / 1000, depth(), offCover());
}
/** 0 on the cover, 1 a screen further down and on the pages of the projects. */
/** The height of the screen. On a phone it stays the same when the address bar comes or goes, or everything would jump then. */
const tall = () => (touch && gl?.H) || innerHeight;
const offCover = () => (home.hidden ? 1 : clamp(scrollY / tall(), 0, 1));
/** 0 on the cover, near 0 behind a project's model, and 1 where there is text to read. */
function depth() {
  const H = innerHeight;
  if (!page.hidden) return ahead ? 0.12 : 0.12 + 0.88 * clamp(scrollY / H, 0, 1);
  const { top, bottom } = $('#tour').getBoundingClientRect(),
    pictures = clamp((Math.min(bottom, H) - Math.max(top, 0)) / H, 0, 1);
  return clamp(scrollY / H, 0, 1) * (1 - 0.88 * pictures);
}

let closet = null; // the outfits for the 3D scene
/** Gives the 3D scene the colours of the page, or its outfit. */
function tone(struck) {
  const o = M?.stops[0][0]; // the building on the cover
  const on = outfit();
  places.wear(on?.world && on.id, struck && !calm);
  wall(on?.id === 'posters');
  if (on?.world) visitWorld(0.016, performance.now() / 1000);
  closet.wear(on?.world ? null : on?.id, struck && !calm && new THREE.Vector3(o ? ((o.x - M.W / 2) * VIEW) / M.H : 0, 0, 0.6));
  if (closet.on) return;
  const css = getComputedStyle(document.documentElement),
    colour = (name) => css.getPropertyValue(name).trim(),
    night = css.colorScheme === 'dark' && !on?.world; // one hard lamp in a dark room
  gl.warm.set(colour('--m-warm') || colour('--terracotta'));
  for (const [k, v] of Object.entries(COLOURS)) gl.tints[k].set(colour(`--m-${k}`) || v);
  gl.sky.intensity = night ? 0.5 : 1.3;
  gl.sun.intensity = night ? 2.7 : 2.35;
  gl.wall.material.color.set(colour('--shade'));
  gl.wall.material.opacity = night ? 0.42 : 0.27;
}

const pause = () => (passing() ? 0.45 : HOLD); // in House and Zoom you are quicker through. The height of a step in house.css goes with it
const HOLD = 0.9; // how long a project's page stands still, in screens. The stylesheet makes a page 1.9 screens long

/* Every model has a list of stops down the page. Each stop holds for a stretch
   of scroll; between stops the model travels, or leaves the screen and returns. */
/** On a project page: the slot of the next project's model, once it is on screen. */
function upNext() {
  const el = page.hidden ? null : $('#next .slot'),
    r = el?.parentElement.getBoundingClientRect();
  return r && r.top < innerHeight && r.bottom > 0 ? el : null;
}
let ahead = null;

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
  steps.forEach((el, i) => {
    const r = el.getBoundingClientRect(),
      top = r.top + y;
    stops[i].push({ kind: 'tour', el: $('.slot', el), name: $('h2', el), side: el.matches('.turn, .low:not(.right)') ? -1 : 1, top, a: top - H, b: top + r.height, in: 0.01, out: 0.01 });
  });
  const skills = $('#skills').getBoundingClientRect();
  P.forEach((p, i) => stops[i].push({ kind: 'used', a: skills.top + y - H, b: skills.bottom + y - H * 0.8, in: 0.01, out: 0.6 }));
  const max = document.documentElement.scrollHeight - innerHeight;
  for (const s of stops) for (const t of s) t.a = Math.max(0, Math.min(t.a, max - 2));
  if (passing()) for (const s of stops) Object.assign(s.at(-1), { a: 1e9, b: 1e9 }); // the house itself stands beside the skills, or the posters do
  M = { H, W, stops };
}
new ResizeObserver(() => {
  measure();
}).observe(home);

const E = new THREE.Euler(),
  FLAT = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)); // lying down, walls up
const mk = () => ({ p: new THREE.Vector3(), q: new THREE.Quaternion(), s: 1, out: 0.02 });
const T = mk(),
  Q2 = new THREE.Quaternion();
/* The names beside the building. Each one follows its floor, and pointing at it pulls the floor out. */
let using = new Set(); // the projects that use the chosen skill
let settled = false; // the building stands beside the skills
const labels = $$('#plan li');
let pick = -1;
labels.forEach((el, i) => {
  for (const type of ['pointerenter', 'focusin']) el.addEventListener(type, () => (pick = i));
  for (const type of ['pointerleave', 'focusout']) el.addEventListener(type, () => (pick = -1));
});
/** Puts the names in `list` beside the floors of the building that stands in `slot`. */
function label(list, slot, u, h) {
  const items = $$('li', list),
    box = list.getBoundingClientRect();
  if (!items[0].offsetParent || box.top > h || slot.getBoundingClientRect().bottom < 0) return;
  const { left } = items[0].getBoundingClientRect(),
    ends = bodies.map((o) => {
      const a = 0.785 + o.turn; // the lines end at the corner of the floor, whichever way it faces
      V.copy(o.g.position).project(gl.camera);
      return { x: dock.x + ((V.x + 1) / 2) * gl.W + (o.k * 0.85 * (Math.abs(Math.cos(a)) + Math.abs(Math.sin(a)))) / u, y: dock.y + ((1 - V.y) / 2) * h - box.top };
    }),
    mast = $('.mast').getBoundingClientRect(),
    low = (list.id === 'plan' ? mast.top + mast.height * 0.04 : slot.getBoundingClientRect().bottom) - box.top - 20, // clear of the big name
    top = ends[0].y - 24,
    step = (Math.min(ends[N - 1].y + 24, low) - top) / (N - 1); // the names keep even steps, the lines reach for the floors
  ends.forEach((e, i) => {
    const y = top + i * step,
      dx = left - e.x,
      dy = e.y - y;
    for (const [k, v] of Object.entries({ y: `${y.toFixed(1)}px`, w: `${Math.hypot(dx, dy).toFixed(1)}px`, a: `${Math.atan2(-dy, dx).toFixed(4)}rad` })) items[i].style.setProperty('--' + k, v);
  });
}
/* The canvas normally stays fixed and the models are moved to follow the page, which can leave them a frame
   behind a fast scroll. The building stands still on its page, so there the canvas is laid on the page itself
   and scrolls with it, as smoothly as the words do. It never moves to another place in the document: that made
   the page stop for a moment on some computers. */
const dock = { at: null, x: 0, y: 0 }; // 'cover' or 'skills' while the building stands there, and where the canvas is on the screen
const berth = document.createComment('the canvas'); // behind it stand the worlds
canvas.before(berth);
function moor() {
  if (!gl) return;
  const a = !M || open || home.hidden ? null : ys > M.stops[0].at(-1).a ? 'skills' : ys < M.H * 0.9 && !places.on ? 'cover' : null;
  if (a !== dock.at) {
    const was = canvas.getBoundingClientRect();
    dock.at = a;
    canvas.classList.toggle('shown', !!a);
    // beside a list of skills that is longer than the screen the building doesn't move, so there the canvas needn't either
    canvas.classList.toggle('docked', a === 'cover' || (!!a && getComputedStyle($('.shelf')).position !== 'sticky'));
    fit(a);
    const at = canvas.getBoundingClientRect(),
      u = VIEW / M.H;
    for (const o of bodies) o.g.position.add(V.set((was.left - at.left) * u, (at.top - was.top) * u, 0)); // so nothing jumps
  } else fit(a);
  const at = a ? canvas.getBoundingClientRect() : { left: 0, top: 0 };
  dock.x = at.left;
  dock.y = at.top;
}
/** Lays the canvas on the page: on the cover it is the first screen, beside the skills its middle is the middle of the building. */
function fit(a) {
  let top = '';
  if (a === 'skills' && canvas.classList.contains('docked')) {
    const s = $('#used').getBoundingClientRect();
    top = `${Math.round(s.top + scrollY + s.height / 2 - M.H / 2)}px`;
  }
  if (canvas.style.top !== top) canvas.style.top = top;
}
let whirl = 0; // how far the building has turned in a change of outfit
let look = 0, // the building on the cover turns with the pointer
  nod = 0, // and tips with it: from above when the pointer is high, from the side when it is low
  turned = 0, // how far you have turned it
  speed = 0; // it keeps turning for a moment when you let go
/** One floor of the building made of all the models, inside the box `s`. `apart` pulls the floors apart. */
function floor(o, s, y, t, u, r, apart, turn) {
  const pitch = 0.5 - nod * 0.8,
    air = Math.abs(nod) * 0.36; // more air between the floors, to see what is on them
  apart += air;
  const z = Math.min((s.w * u) / 2.8, (s.h * u) / ((gl.tall + air * 1.3 * (N - 1)) * Math.cos(pitch) + 2.8 * Math.sin(pitch))),
    up = (o.foot - gl.tall / 2 + ((N - 1) / 2 - o.i) * apart) * z;
  r.p.set((s.x - M.W / 2) * u, (M.H / 2 - (s.y - y)) * u + up * Math.cos(pitch), up * Math.sin(pitch));
  r.q.setFromEuler(E.set(pitch, 0.785 + turn + o.turn + whirl + apart * 0.6 * Math.sin(o.i * 2.1), 0)).multiply(FLAT);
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
  if (places.on && s.kind !== 'used') {
    flat(W / 2, H / 2);
    r.s = 0; // it stands in the street, or on a poster
  } else if (s.kind === 'open') {
    floor(o, s, y + dock.y, t, u, r, 0.05 * (1 + Math.sin(t * 0.6)) * (calm ? 0 : 1) + clamp(y / H, 0, 1) * 0.7 + (closet.on?.apart ?? 0), 0.16 * Math.sin(t * 0.22));
    if (pick === o.i) r.p.x += r.s * 0.7;
    const back = closet.on?.back;
    if (back) {
      // further away and larger by as much, so it looks the same but stands behind the name
      const eye = gl.camera.position.z;
      r.p.set(r.p.x * back, r.p.y * back, eye + (r.p.z - eye) * back);
      r.s *= back;
    }
  }
  else if (s.kind === 'used') {
    const b = $('#used').getBoundingClientRect();
    floor(o, { x: b.left - dock.x + b.width / 2, y: b.top - dock.y + b.height / 2, w: b.width, h: b.height }, 0, t, u, r, 0.04, 0.12 * Math.sin(t * 0.2));
    if (using.has(P[o.i].slug)) r.p.x += r.s * 0.85;
  }
  else {
    // it comes in over the title as a flat plan and stands up beside the words. Everything is in place when
    // the page reaches the top and stays so for the whole HOLD; it folds flat again while the page leaves
    const d = calm ? HOLD : (ys - s.top) / H, // screens scrolled since its page reached the top
      go = 1 - ease((d + 0.95) / 0.95),
      leave = ease((d - HOLD) / 0.9),
      up = ease((d + 0.55) / 0.55) * (1 - leave * 0.9),
      sway = clamp(go * 4 + leave * 4, 0, 1), // none at all while the page stands still
      b = s.el.getBoundingClientRect(),
      title = $('.name', s.name).getBoundingClientRect(),
      x = b.left + b.width / 2,
      py = b.top + b.height / 2;
    flat(x + (W * (s.side > 0 ? -0.2 : 1.2) - x) * go - s.side * W * 0.08 * leave, py + (title.top + title.height * 0.55 - py) * ease(go * 2.4) - H * 0.16 * leave);
    r.q.setFromEuler(E.set(-0.14 - up * 0.84 + 0.015 * sway * Math.sin(t * 0.7), 0, s.side * (go * 1.5 - 0.3 - leave * 0.7) + 0.02 * sway * Math.sin(t * 0.5)));
    r.s = ((b.height + (Math.min(H * 0.45, b.height) - b.height) * ease(go * 2.4)) * u) / 1.95;
    r.out = 0.05 + up * 0.95;
    middle(o, r);
  }
  return r;
}
function away(r, s, t, dir, i) {
  // t: 0 in place, 1 gone
  if (s.kind === 'tour') return Object.assign(r, { s: 0 });
  if (dir > 0) {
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
    H = M.H;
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
  if (ys <= s.b || !n) return pose(o, s, y, t, u, r);
  const left = (ys - s.b) / (s.out * H),
    come = (n.a - ys) / (n.in * H);
  if (left < 1) return away(pose(o, s, y, t, u, r), s, left * left, -1, o.i);
  pose(o, n, y, t, u, r);
  if (come >= 1) {
    r.s = 0;
    return r;
  }
  return away(r, n, Math.pow(come, 1.6), 1, o.i);
}

/** False on stretches of the homepage that have no model, so nothing is drawn there. */
const near = (y) => M.stops.some((S) => S.some((s) => (!places.on || (s.kind === 'used' && s.b > s.a)) && y > s.a - M.H * 1.1 && y < s.b + M.H * 1.1));

let lines = null;
let ys = 0,
  age = 9,
  last = 0,
  running = false,
  sharp = 0; // canvas pixels per page pixel
const step = calm || touch ? null : glide(); // the page's own movement
/** False while nothing of the 3D scene can be seen. */
const onStage = () => !indoors() && (page.hidden || scrollY <= innerHeight || !!ahead) && (open || !M || bodies.some((o) => o.k >= 0.01) || near(scrollY));
function frame(now) {
  if (!running) return;
  requestAnimationFrame(frame);
  const dt = Math.min((now - last) / 1000, 0.05),
    t = now / 1000;
  if (!document.hidden) {
    beat(now - last, scrollY);
    if (!busy()) step?.(dt);
    changing?.before(dt);
    hand.x += (clamp(aim.x * 2, -1, 1) - hand.x) * (1 - Math.exp(-dt * 5));
    hand.y += (clamp(aim.y * 2, -1, 1) - hand.y) * (1 - Math.exp(-dt * 5));
    visitWorld(dt, t);
    planet?.draw(t, depth(), offCover(), !!changing);
    lines?.draw(dt, t);
    ahead = open ? upNext() : null;
    document.body.classList.toggle('ahead', !!ahead);
    if (onStage()) draw(dt, t);
    changing?.after();
  }
  last = now;
}
/** Draws everything that moves once more, so that its picture can be copied. */
function redraw() {
  const t = performance.now() / 1000;
  visitWorld(0, t);
  planet?.draw(t, depth(), offCover(), true);
  lines?.draw(0, t);
  if (onStage()) draw(0, t);
}
/** Where the building stands on the cover: its middle, and how far it reaches up and to the side, all in screens. */
function tower() {
  const W = document.documentElement.clientWidth,
    H = innerHeight;
  if (places.on) return { x: 0.54, y: 0.54, up: 0.24, half: 0.17 };
  const r = $('#tower').getBoundingClientRect(),
    k = Math.min(r.width / 2.8, r.height / (gl.tall * Math.cos(0.5) + 2.8 * Math.sin(0.5)));
  return { x: (r.left + r.width / 2) / W, y: 1 - (r.top + r.height / 2) / H, up: (k * (gl.tall * Math.cos(0.5) * 0.5 + 1.15 * Math.sin(0.5))) / H, half: (1.32 * k) / H };
}
/** The box round the models and their shadows, or their light: [left, bottom, width, height] in pixels of the page. */
function part3d(w, h, u) {
  let l = 1e9,
    r = -1e9,
    b = 1e9,
    t = -1e9;
  const eye = gl.camera.position.z;
  for (const o of bodies) {
    if (!o.g.visible) continue;
    const { x, y, z } = o.g.position,
      size = o.k * (1.75 + o.height * o.lift),
      near = eye / Math.max(eye * 0.4, eye - z - size), // what is closer looks larger
      fall = closet.on ? 0 : Math.max(0, z + size - gl.wall.position.z) * 0.62; // the shadow lies to the right and below
    l = Math.min(l, (x - size) * near, x - size);
    r = Math.max(r, (x + size + fall) * near, x + size + fall);
    b = Math.min(b, (y - size - fall) * near, y - size - fall);
    t = Math.max(t, (y + size) * near, y + size);
  }
  if (l > r) return [0, 0, 1, 1];
  const room = VIEW * (closet.on ? 0.1 : 0.02),
    x0 = clamp(Math.floor((l - room) / u + w / 2), 0, w),
    x1 = clamp(Math.ceil((r + room) / u + w / 2), 0, w),
    y0 = clamp(Math.floor((b - room) / u + h / 2), 0, h),
    y1 = clamp(Math.ceil((t + room) / u + h / 2), 0, h);
  return [x0, y0, Math.max(1, x1 - x0), Math.max(1, y1 - y0)];
}
function draw(dt, now) {
  const { renderer, scene, camera, sun, wall } = gl,
    w = canvas.clientWidth,
    h = canvas.clientHeight;
  age += dt;
  // an outfit is drawn twice, so it gets fewer dots than paper on a phone, where they are too small to count. The bright edges of its letters need enough of them on a laptop
  const dots = closet.on ? (touch ? Math.min(least(), 1.3) * thin() : sharpness(least(), clamp(devicePixelRatio * 1.25, 1.4, 1.75))) : sharpness(least(), clamp(devicePixelRatio, 1.25, 2));
  if (w !== gl.W || h !== gl.H || dots !== sharp) {
    gl.W = w;
    gl.H = h;
    renderer.setPixelRatio((sharp = dots));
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
  ys = calm || Math.abs(y - ys) > h * 1.6 ? y : ys + (y - ys) * f(6);
  moor();
  // a touch screen scrolls ahead of the drawing, by more or less each time. Following it softly hides the unevenness
  const settle = age > 1.1 ? (touch && !dock.at && !calm ? f(20) : 1) : f(5 + 30 * (age / 1.1) ** 3);
  // beside the skills it only leans, so that it stays calm while you choose one
  const much = calm ? 0 : settled ? 0.12 : 1;
  look += (aim.x * 5 * much - look) * f(5);
  nod += (aim.y * much - nod) * f(5);
  if (!grip && !calm) {
    turned += (speed + (settled ? 0 : (closet.on?.spin ?? 0))) * dt;
    speed *= Math.exp(-dt * 2.2);
  }
  // the lower floors follow the upper ones a moment later, so the building twists and straightens
  for (const o of bodies) o.turn += (turned + look - o.turn) * f(18 - o.i * 1.6);
  for (const o of bodies) {
    let r = settle,
      isOpen = open === o;
    if (ahead && P[o.i].slug === ahead.dataset.slug) {
      // the next project's model already stands the way it will on its own page
      const b = ahead.getBoundingClientRect();
      T.p.set((b.left + b.width / 2 - w / 2) * u, (h / 2 - b.top - b.height / 2) * u, 0);
      T.q.setFromEuler(E.set(-1.02, 0, 0.45 + (calm ? 0 : Math.sin(now * 0.4) * 0.12)));
      T.s = o.k = (b.height * u) / 1.95;
      T.out = o.lift = 1;
      middle(o, T);
      o.g.position.copy(T.p);
    } else if (ahead) {
      T.s = o.k = 0;
    } else if (isOpen) {
      // a model that is too large for its screen in the tour is too large for its own page as well
      const huge = w > 1000 && steps[o.i]?.matches('.huge'),
        s = small ? vw / 3 : Math.min(vw * 0.17, vh * 0.3) * (huge ? 1.42 : 1);
      T.p.set(small ? 0 : vw * (huge ? 0.29 : 0.25), small ? vh * 0.055 : -vh * (huge ? 0.13 : 0.06), 0.6);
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
    o.lift += (T.out - o.lift) * f(isOpen ? 1.8 : 3.4);
    o.mesh.scale.z = 4 * Math.max(0.01, o.lift);
  }
  laid?.move(vw, vh);
  settled = !!M && !open && scrollY > M.stops[0].at(-1).a;
  shade(u, h);
  if (!open && !home.hidden) {
    if (scrollY < h) label($('#plan'), $('#tower'), u, h);
    else if (settled) label($('#row'), $('#used'), u, h);
  }
  // only the part of the screen that has something on it is drawn, which on a phone is about half
  const part = !laid && !changing && age > 2 && part3d(w, h, u);
  if (!closet.on) {
    renderer.setScissorTest(!!part);
    if (part) renderer.setScissor(...part);
    renderer.render(scene, camera);
    return renderer.setScissorTest(false);
  }
  const cover = !open && !home.hidden && y < h ? $('#open').getBoundingClientRect() : null;
  closet.render({ dt, now, still: calm, part, dock, w, h, cover: cover && (h / 2 - cover.top - cover.height / 2 + dock.y) * u, building: !open && (y < h || settled) });
}

/* Every project has a page of its own, which stands still for a moment while its model lands. */
const steps = $$('.step');
/** The project whose page fills most of the screen. */
const current = () =>
  steps.findIndex((el) => {
    const r = el.getBoundingClientRect();
    return r.top < innerHeight * 0.5 && r.bottom > innerHeight * 0.5;
  });
let counted = -1; // the project that the count shows
/** Each project's name finds its form while its page comes in, and has it when the page reaches the top. */
function compose() {
  const c = $('#count'),
    k = home.hidden ? -1 : current();
  c.classList.toggle('off', k < 0);
  mark(k);
  if (k >= 0 && k !== counted) $('span', c).firstChild.data = `${walk().indexOf((counted = k)) + 1} of ${walk().length}`;
  if (calm || home.hidden) return;
  const H = tall();
  for (const el of steps) {
    const { top, bottom } = el.getBoundingClientRect();
    if (bottom > 0 && top < H) el.style.setProperty('--t', ease((H - top) / H).toFixed(4));
  }
}
/* The plan of the house in the running head: where you are, and a way to every other room. */
const map = $('#map'),
  cells = $$('a', map);
function mark(k) {
  const hall = !home.hidden && k < 0 && Math.abs($('#about').getBoundingClientRect().top) < innerHeight * 0.5, // the room of the cover
    at = home.hidden ? P.findIndex((p) => p.slug === page.dataset.slug) : k;
  map.classList.toggle('off', (at < 0 && !hall) || (home.hidden && innerWidth < innerHeight * 0.95 && scrollY > innerHeight * 0.25));
  cells.forEach((a, i) => (i === at + 1 && (i || hall) ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
}
map.addEventListener('click', (ev) => {
  const i = cells.indexOf(ev.target);
  if (i < 0 || ev.metaKey || ev.ctrlKey || ev.shiftKey) return;
  if (home.hidden) {
    if (!i) from = 0; // to the front of the house, and not to where you were
    return; // the page of that project opens, like from any link
  }
  if (i && steps[i - 1].classList.contains('away')) return; // it is not on this walk, but it has a page
  ev.preventDefault();
  scrollTo({ top: i ? M.stops[i - 1][1].top : 0, behavior: 'instant' });
});
/* Sit back: the house shows you round, a few seconds in every room. Anything you do yourself ends it. */
const STAY = 6400; // in a room, with the way to it
let showing = null; // the timers of the tour that is playing
function play() {
  halt();
  const rooms = walk();
  showing = [];
  root.classList.add('showing');
  $('#count button').textContent = 'Stop the tour';
  rooms.forEach((room, i) => {
    showing.push(setTimeout(() => scrollTo({ top: M.stops[room][1].top + M.H * 0.1, behavior: 'instant' }), i * STAY));
    showing.push(setTimeout(() => places.on?.run?.(room + 1), i * STAY + 2300));
  });
  showing.push(setTimeout(() => $('#about').scrollIntoView({ behavior: 'instant' }), rooms.length * STAY));
  showing.push(setTimeout(halt, rooms.length * STAY + 1800));
}
function halt() {
  if (!showing) return;
  showing.forEach(clearTimeout);
  showing = null;
  root.classList.remove('showing');
  $('#count button').textContent = 'Skip to all projects';
}
document.addEventListener('click', (ev) => ev.target.closest('[data-play]') && play());
for (const type of ['wheel', 'touchstart', 'pointerdown', 'keydown', 'popstate', 'blur']) addEventListener(type, (ev) => ev.target.closest?.('#count button') || halt(), { passive: true });
$('#count button').onclick = () => {
  if (showing) return halt();
  $('#all').scrollIntoView();
  $('#grid a').focus({ preventScroll: true });
};
addEventListener('scroll', compose, { passive: true });
hiring(new URLSearchParams(location.search).get('lens'));

/** Marks the section you are reading in the running head. */
const heads = $$('#bar [data-go]');
function here() {
  const line = innerHeight * 0.4;
  const { wall } = root.dataset;
  let on = !page.hidden || +wall ? 'tour' : null,
    lowest = -Infinity; // in some looks the sections stand in another order
  if (page.hidden && (!wall || wall === 'me'))
    for (const [id, name] of [
      ['about', 'about'],
      ['tour', 'tour'],
      ['all', 'tour'],
      ['work', 'work'],
      ['skills', null],
      ['end', 'end'],
    ]) {
      const { top } = document.getElementById(id).getBoundingClientRect();
      if (!(wall && name === 'tour') && top < line && top > lowest) [on, lowest] = [name, top];
    }
  for (const a of heads) a.dataset.go === on ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current');
}
addEventListener('scroll', here, { passive: true });

/* ---------- pointer ---------- */
let press = null,
  aim = { x: 0, y: 0 }; // the pointer, from -0.5 to 0.5 across and down the screen
addEventListener('pointermove', (ev) => ev.pointerType === 'mouse' && (aim = { x: ev.clientX / innerWidth - 0.5, y: ev.clientY / innerHeight - 0.5 }), { passive: true });
/* On a phone you look into the rooms of House, or tilt the posters of Zoom, by tilting it, where the browser allows that without asking, or by moving a finger sideways. */
if (touch && !calm) {
  let level = null; // how the phone is held
  const lean = ({ gamma, beta }) => {
    if (gamma === null || !passing() || finger) return;
    level ??= { x: gamma, y: beta };
    level.x += (gamma - level.x) * 0.01; // you may hold it another way after a while
    level.y += (beta - level.y) * 0.01;
    aim = { x: clamp((gamma - level.x) / 50, -0.5, 0.5), y: clamp((beta - level.y) / 70, -0.5, 0.5) };
  };
  if ('DeviceOrientationEvent' in window && !DeviceOrientationEvent.requestPermission) addEventListener('deviceorientation', lean, { passive: true });
  let finger = null;
  addEventListener('touchstart', (ev) => (finger = { x: ev.touches[0].clientX, from: aim.x }), { passive: true });
  addEventListener(
    'touchmove',
    (ev) => {
      if (finger && passing()) aim = { x: clamp(finger.from + (finger.x - ev.touches[0].clientX) / innerWidth, -0.5, 0.5), y: aim.y };
    },
    { passive: true },
  );
  for (const type of ['touchend', 'touchcancel']) addEventListener(type, () => (finger = null), { passive: true });
}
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
/** The building turns when you drag it from side to side, on the cover and beside the skills. */
let grip = null;
for (const el of [$('#tower'), $('#used')]) {
  el.addEventListener('pointerdown', (ev) => {
    if (!gl || ev.button) return;
    grip = { x: ev.clientX, at: ev.timeStamp };
    speed = 0;
    el.setPointerCapture(ev.pointerId);
    el.classList.add('drag');
  });
  el.addEventListener('pointermove', (ev) => {
    if (!grip) return;
    const by = (ev.clientX - grip.x) * 0.009,
      time = Math.max(ev.timeStamp - grip.at, 8) / 1000;
    turned += by;
    speed = clamp(speed * 0.6 + (by / time) * 0.4, -9, 9);
    grip = { x: ev.clientX, at: ev.timeStamp };
  });
  for (const n of ['pointerup', 'pointercancel'])
    el.addEventListener(n, (ev) => {
      if (grip && ev.timeStamp - grip.at > 90) speed = 0; // held still before letting go
      grip = null;
      el.classList.remove('drag');
    });
}
/** In a world, the picture of a project is a link, and its model turns when you drag it. */
let hold = null;
$('#tour').addEventListener('pointerdown', (ev) => {
  hold = !ev.button && places?.on?.drag && ev.target.closest('h2 a') ? { x: ev.clientX, id: ev.pointerId, moved: 0 } : null;
});
addEventListener('pointermove', (ev) => {
  if (hold?.id !== ev.pointerId || !places.on?.drag) return;
  const by = ev.clientX - hold.x;
  hold.x = ev.clientX;
  hold.moved += Math.abs(by);
  if (hold.moved > 6) places.on.drag(by);
});
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => hold && (hold.id = null));
$('#tour').addEventListener('dragstart', (ev) => places?.on && ev.preventDefault());
$('#tour').addEventListener(
  'click',
  (ev) => {
    if (!ev.detail || !(hold?.moved > 6)) return;
    ev.preventDefault(); // you were turning the model
    ev.stopPropagation();
  },
  true,
);
/** In Zoom, the next poster in the eye of this one: a click on it goes in. */
const into = (ev) => root.dataset.world === 'zoom' && !home.hidden && !open && ev.target.closest('#open, #tour, #about') && !ev.target.closest('.what, .row, #bar') && !places?.on?.canvas.hidden && places?.on?.eye?.(ev.clientX, ev.clientY);
addEventListener('pointermove', (ev) => root.toggleAttribute('data-into', !!into(ev)), { passive: true });
addEventListener('scroll', () => root.removeAttribute('data-into'), { passive: true });
addEventListener(
  'click',
  (ev) => {
    if (!ev.detail || !M || !into(ev)) return;
    ev.preventDefault();
    ev.stopPropagation();
    const tops = [0, ...walk().map((i) => M.stops[i][1].top + M.H * 0.1), scrollY + $('#about').getBoundingClientRect().top],
      next = tops.findIndex((top) => top > scrollY + M.H * 0.2);
    scrollTo({ top: next < 0 ? 0 : tops[next], behavior: calm || next < 0 ? 'instant' : 'smooth' }); // the last poster has the first one in it
  },
  true,
);
addEventListener('keydown', (ev) => {
  if (ev.key === 'Escape' && !page.hidden) visit('/');
});

/* ---------- moving between the homepage and project pages ---------- */
// Every address is also a real page; going between them in place keeps the 3D models moving.
history.scrollRestoration = 'manual';
let kept = 0,
  from = null,
  address = null;
const clean = (path) => path.replace(/\/*$/, '/');
addEventListener(
  'scroll',
  () => {
    if (!home.hidden && document.body.classList.contains('home')) kept = scrollY;
  },
  { passive: true },
);
/** The part of the page that a project's title page grows out of. */
const source = (path) => {
  const i = P.findIndex((p) => projectPath(p) === clean(path)),
    seen = (el) => {
      const r = el?.getBoundingClientRect();
      return r?.width && r.bottom > 60 && r.top < innerHeight ? el : null;
    };
  if (i < 0) return null;
  if (home.hidden) return seen($('#next .big'))?.getAttribute('href') === projectPath(P[i]) ? $('#next .big') : null;
  return (current() === i && $('.field', steps[i])) || seen($$('#grid a')[i]);
};
/** In House: true when you can see the rooms now and on the page you go to, so that you walk there. */
const inSight = (path) => places?.on && !places.on.canvas.hidden && (clean(path) !== '/' || (from ?? 0) < (M ? M.stops.at(-1)[1].top + M.H : 0));
let left = null; // where you came from, to go back into it
function visit(path) {
  if (clean(path) === address) return;
  const el = source(path);
  if (PREVIEW) history.pushState({ path }, '');
  else history.pushState(null, '', path);
  // in House you are standing in the room already
  if (passing() && (el?.matches('.field') || el?.matches('#next .big') || inSight(path))) return show();
  travel(el, () => $('#hero'));
}
/** Changes the page while `from` grows into the element that `to` finds on the new page. */
function travel(from, to) {
  if (from) from.style.viewTransitionName = 'field';
  const run = move(() => {
    if (from) from.style.viewTransitionName = '';
    show();
    const el = from !== undefined && to();
    if (el) {
      el.style.viewTransitionName = 'field';
      left = el;
    }
  });
  (run?.finished ?? Promise.resolve()).finally(() => {
    if (left) left.style.viewTransitionName = '';
    left = null;
  });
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
  const first = address === null,
    path = clean(PREVIEW ? (history.state?.path ?? '/') : location.pathname);
  if (path === address) return;
  address = path;
  leave?.();
  leave = null;
  const i = P.findIndex((p) => projectPath(p) === path),
    p = P[i],
    was = !page.hidden,
    served = first && (p ? page.dataset.slug === p.slug : page.hidden); // not when a link was used before the pictures were ready
  age = 0;
  document.body.classList.toggle('project', !!p);
  document.body.classList.toggle('home', !p);
  spin = tilt = 0;
  if (!served) {
    document.title = p ? `${p.title} · ${ME.person.name}` : ME.person.name;
    $('link[rel=canonical]')?.setAttribute('href', new URL(path, $('link[rel=canonical]').href).href);
  }
  if (p) {
    if (!was) from = kept;
    open = bodies[i] ?? null;
    moor(); // while its place on the homepage can still be measured
    home.hidden = true;
    page.hidden = false;
    render(p, served);
    if (!served) scrollTo(0, 0);
  } else {
    page.hidden = true;
    home.hidden = false;
    open = null;
    effects = enter(home, first);
    leave = () => effects?.();
    if (was && !served) {
      scrollTo(0, from ?? 0);
      measure();
      ys = scrollY;
    }
  }
  here();
  compose();
}
/** Starts the scroll effects and line drawings of the page that is now showing. */
function enter(root, first) {
  const stop = [mountMotion(root, { calm })];
  if (root === page && outfit()?.id === 'zoom') mountMotifs(page.dataset.slug, $$('.live-arch, .why, .learned', page));
  const mast = $('.mast', root),
    room = $('.room', root);
  if (mast) {
    const struck = !!outfit();
    stop.push(mountPlay(root, calm));
    const field = !struck && gl && mountField(mast.parentElement, mast, { calm, gap: LINE, full: 0.86, open: 0.42, fine: 0.12 });
    if (field && first && !calm) field.pulse(1);
    stop.push(typeof field === 'function' ? field : field?.stop, outfit()?.id === 'zoom' ? mountLetter(room, { calm }) : gl && mountTerrain(room, { calm }), mountThread(root, { calm }));
  }
  if (gl) {
    const spreads = $$(PASSAGES.includes(outfit()?.id) && places.on ? '.none' : PASSAGES.includes(outfit()?.id) ? '.number' : places.on || outfit()?.world ? '#hero, .number, #next .big' : '.step, #hero, .number, #next .big', root).map((el) => ({
      el,
      id: P.findIndex((p) => p.slug === el.dataset.slug),
      words: $$('.name, .what, #intro, nav, small, .number p', el),
    }));
    lines = mountLines(spreads, { live: !calm && !touch && !!outfit()?.live, touchable: !calm && !touch });
    stop.push(() => {
      lines?.stop();
      lines = null;
    });
  }
  if (!mast) stop.push(mountPlay(root, calm));
  return () => stop.forEach((f) => f && f());
}
const LINE = (box) => clamp(box.width / 180, 4, 11); // pixels between two lines of the cover
let effects = null; // stops the effects of the page that is showing
let leave = null; // stops the effects and the open diagram when you leave their page
function render(p, ready) {
  if (!ready) {
    page.style.cssText = pageColours(p);
    page.innerHTML = projectHtml(P, p);
    page.dataset.slug = p.slug;
  }
  $('#toarch').onclick = (ev) => {
    ev.preventDefault();
    $('#how').scrollIntoView({ behavior: calm ? 'auto' : 'smooth' });
  };
  if (!gl) $$('.slot', page).forEach((el) => (el.innerHTML = still(el.dataset.slug)));
  effects = enter(page, false);
  const stop = mountArchitecture($('#live'), p, { calm });
  leave = () => {
    effects?.();
    stop();
  };
  const r = RESULTS[p.slug],
    el = $('#results');
  if (!r) return; // a new project without results yet
  if (r.demo === 'bank') mountWithdrawals($('#bank'), { calm });
  else if (r.demo === 'guard') mountGuard(el);
  else if (r.demo === 'blend') mountBlend(el);
  else mountResults(el, r, { calm });
}
addEventListener('popstate', () => {
  if (root.dataset.wall && !home.hidden && clean(PREVIEW ? (history.state?.path ?? '/') : location.pathname) === address) return hang(history.state?.wall === 'wall' ? null : history.state?.wall, { push: false });
  travel($('#hero'), () => (home.hidden || current() < 0 ? null : $('.field', steps[current()])));
  if (root.dataset.wall && !home.hidden) hang(history.state?.wall === 'wall' ? null : history.state?.wall, { now: true, push: false, at: () => scrollTo(0, from ?? 0) });
});

await Promise.race([Promise.all(['700 1em Heros', '400 1em Heros'].map((f) => document.fonts.load(f))), new Promise((r) => setTimeout(r, 2500))]).catch(() => {});
arrived(0.45);
try {
  await build();
  arrived(0.75);
} catch (err) {
  console.warn('3D unavailable, showing still pictures', err);
  document.body.classList.add('flat');
  canvas.hidden = true;
  if (outfit()?.id === FIRST) {
    // the rooms need the graphics card; Original has pictures of everything
    delete root.dataset.theme;
    pressed();
  }
  $$('.slot[data-slug]').forEach((el) => (el.innerHTML = still(el.dataset.slug)));
  for (const el of [$('#tower'), $('#used'), $('.room')]) el.innerHTML = still('tower');
}
show();
age = 9;
if (gl) {
  measure();
  tone();
  behind(false);
  if (root.dataset.wall) hang(history.state?.wall, { now: true, push: false });
  running = true;
  last = performance.now();
  requestAnimationFrame(frame);
}
// the look makes its entrance when the loading page opens
addEventListener('arrive', () => {
  if (!gl || calm) return;
  places.age = 0;
  if (planet) planet.age = 0;
});
if (root.classList.contains('loading')) {
  // the rooms of House take the place of the drawn ones, so they have to be there
  const { world } = root.dataset,
    here = Promise.all([places?.ready, places?.on?.arrived]).catch(() => {});
  await Promise.race([here, new Promise((done) => setTimeout(done, world === 'house' ? 5500 : 2500))]);
  arrived(0.9);
  // two pictures have to be drawn first: the first one makes the shaders
  requestAnimationFrame(() => requestAnimationFrame(() => arrived(1)));
} else arrived(1);
if (location.hash && !home.hidden && document.getElementById(location.hash.slice(1))) go(location.hash.slice(1));
/* An outfit is made ready while you look at its name, so that the change doesn't wait for it. */
let eyed = 0;
for (const type of ['pointerover', 'focusin'])
  document.addEventListener(type, (ev) => {
    const id = ev.target.closest?.('[data-theme-is]')?.dataset.themeIs,
      on = outfit(id);
    clearTimeout(eyed);
    if (!gl || !id || !on || changing || id === root.dataset.theme) return;
    eyed = setTimeout(function make() {
      if (changing) return;
      hush();
      if (on.world) places.prepare(id);
      else if (!closet.sew(id)) eyed = setTimeout(make, 16);
    }, 120);
  });
