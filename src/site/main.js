// Moves the visitor through the building as they scroll, and between pages without a reload.
import { mountCats } from './cats.js';
import { RESULTS, mountResults, mountGuard, mountBlend } from './results.js';
import { mountArchitecture, mountWithdrawals } from './arch.js';
import { mountContact } from './contact.js';
import { place, PREVIEW, ROOMS, ROUTE } from './rooms.js';
import { homeHtml, projectHtml, projectPath } from './templates';

const $ = (s, r = document) => r.querySelector(s),
  $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const { projects: P, profile: ME } = JSON.parse($('#site-data').textContent);
const canvas = $('#stage'),
  bar = $('#bar'),
  page = $('#page'),
  home = $('#home');
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)),
  mix = (a, b, t) => a + (b - a) * t,
  ease = (t) => ((t = clamp(t)), t * t * t * (t * (6 * t - 15) + 10));

/* ---------- homepage ---------- */
if (!home.firstElementChild) home.innerHTML = homeHtml(P, ME); // opened on a project page
const go = (id) => (id === 'first' ? $('.step') : $('#' + id)).scrollIntoView({ behavior: 'auto' });
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-go]');
  if (!b || ev.metaKey || ev.ctrlKey) return;
  ev.preventDefault();
  if (home.hidden) visit('/');
  go(b.dataset.go);
});

const pressed = (group, b) => group.forEach((x) => x.setAttribute('aria-pressed', x === b));
function lens(id) {
  const b = $(`[data-lens="${id}"]`);
  if (!b) return;
  pressed($$('[data-lens]'), b);
  $$('.lens > div').forEach((d) => (d.hidden = d.dataset.for !== id));
}
$$('[data-lens]').forEach((b) => (b.onclick = () => lens(b.dataset.lens)));
lens(new URLSearchParams(location.search).get('lens'));

$$('#groups button').forEach(
  (b) =>
    (b.onclick = () => {
      const on = b.getAttribute('aria-pressed') !== 'true',
        used = new Set(on ? b.dataset.used.split(' ') : []);
      pressed($$('#groups button'), on && b);
      $('#row').classList.toggle('chosen', on);
      $$('#row a').forEach((a) => a.classList.toggle('on', used.has(a.dataset.slug)));
      $('#proof').textContent = on
        ? `${b.textContent}: used in ${used.size === P.length ? 'all ' + P.length : used.size} project${used.size > 1 ? 's' : ''}.`
        : 'Choose a skill and the rooms that use it light up.';
    }),
);
if (PREVIEW)
  $('#end form').onsubmit = (ev) => {
    ev.preventDefault();
    $('#sent').textContent = 'This is a preview, so messages are not sent.';
  };
else mountContact($('#end form'));

/* ---------- where to stand ---------- */
let B = null, // the building, once it has loaded
  W = 0,
  H = 0,
  top0 = 0; // height of the header
const CELL = [16, 10],
  EYE = 16;
const centre = (slug) => {
  const { row, col } = place(slug);
  return { x: (col - 1) * CELL[0], y: (1 - row) * CELL[1] };
};
// The artwork's rectangle in its room; the same numbers as in scripts/building/build.py.
const artOf = (slug) => (slug === 'name' ? { x: -2.05, y: 0.15, w: 10.9, h: 7.085 } : { x: ROOMS[slug].art === 'left' ? -3.75 : 3.75, y: 0, w: 7.2, h: 9 });
const stacked = () => W < 820 || W / H < 1.12;

/** The view that lines a room's artwork up: what to frame, and where the eye is. */
function stand(slug) {
  const c = centre(slug),
    a = artOf(slug),
    r = W / H,
    free = clamp(1 - (texts[slug] ?? 0) / H, 0.4, 1); // the part of the screen above the text
  let h, x, y;
  if (stacked()) {
    h = Math.max((a.w * 1.09) / r, (a.h * 1.045) / free);
    x = c.x + a.x;
    // Centred above the text, except on the top floor, where there is only sky to show.
    y = c.y + a.y + (place(slug).row ? -(h * (1 - free)) / 2 : a.h / 2 + h * 0.022 - h / 2);
  } else {
    h = Math.max(10 / free, (a.w + 1.2) / r);
    const w = h * r;
    x = c.x + (w < CELL[0] ? Math.sign(a.x) * ((CELL[0] - w) / 2) : 0);
    y = c.y - (h * (1 - free)) / 2;
  }
  return { x, y, h, ex: c.x, ey: c.y, ez: EYE };
}
/** On a narrow screen only the artwork fits, so the picture then slides over to who lives there. Sliding keeps the artwork lined up. */
function across(slug, t) {
  const v = stand(slug),
    w = (v.h * W) / H;
  if (stacked() && !calm && w < CELL[0]) v.x = mix(v.x, v.ex - Math.sign(artOf(slug).x) * (CELL[0] / 2 + 0.25 - w / 2), ease((t - 0.35) / 0.5));
  return v;
}
/** The whole building at once. */
function whole() {
  const r = W / H,
    h = Math.max(45, (48.5 * 1.09) / r);
  // On a phone it sits right under the header, with the list of projects below it.
  return { x: 0, y: stacked() ? 28 - h / 2 : 4.6, h, ex: 0, ey: 0, ez: 46 };
}
/** The first room again, with room for the form. */
function goodbye(t) {
  const v = stand('name'),
    a = artOf('name'),
    c = centre('name'),
    r = W / H;
  if (!stacked()) {
    v.y = c.y;
    v.h = Math.max(10, (a.w * 1.12) / (r * 0.58));
    v.x = c.x + a.x - a.w * 0.56 + (v.h * r) / 2;
    if (v.h * r <= CELL[0]) v.x = Math.max(v.x, c.x - 8 + (v.h * r) / 2);
  }
  v.ex += 11 * (1 - ease(t));
  v.ey += 1.5 * (1 - ease(t));
  return v;
}
const between = (a, b, t) => {
  const e = ease(t),
    out = Object.fromEntries(Object.keys(a).map((k) => [k, mix(a[k], b[k], e)]));
  const back = 4 * e * (1 - e);
  if (b.ez === a.ez) {
    out.h *= 1 + 0.2 * back; // step back a little while passing from room to room
    out.ez *= 1 + 0.25 * back;
  }
  return out;
};

const texts = {}; // height of the text in each room
let stops = [],
  wholeAt = null,
  endAt = null;
function measure() {
  top0 = bar.offsetHeight;
  W = document.documentElement.clientWidth;
  H = innerHeight - top0;
  $$(page.hidden ? '.stop' : '#hero').forEach((el) => (texts[el.dataset.room] = $('.card', el).offsetHeight + parseFloat(getComputedStyle(el).paddingBottom)));
  if (!home.hidden) {
    const y = (el) => el.getBoundingClientRect().top + scrollY;
    stops = $$('.stop').map((el) => {
      const a = y(el) - top0;
      return { slug: el.dataset.room, a, b: Math.max(a, a + el.offsetHeight - H) };
    });
    const all = $('#all'),
      end = $('#end');
    wholeAt = { a: y(all) - top0, b: Math.max(y(all) - top0, y(all) - top0 + all.offsetHeight - H), end: y(all) + all.offsetHeight };
    endAt = { from: y(end) - innerHeight, a: y(end) - top0, to: y(end) + end.offsetHeight };
    const v = whole(),
      k = H / v.h;
    all.style.setProperty('--k', k + 'px');
    all.style.setProperty('--y', (stacked() ? 5 : v.y) * k + 'px');
  }
  B?.size(W, H, Math.min(devicePixelRatio || 1, stacked() ? 2 : 1.75));
}

/** What to show at a scroll position, as a view of the building. */
function viewAt(y) {
  if (!page.hidden) {
    const slug = $('#hero').dataset.room,
      v = stand(slug),
      t = clamp(y / H);
    v.ex += (ROOMS[slug].art === 'left' ? 9 : -9) * t * t;
    v.y -= 2 * t;
    return { v, room: slug, near: [slug], seen: y < H };
  }
  if (y > wholeAt.end) return { v: goodbye((y - endAt.from) / Math.max(1, endAt.a - endAt.from)), room: 'name', near: ['name'], seen: y > endAt.from, hello: true };
  const all = [...stops, { ...wholeAt, slug: null }];
  let i = all.findLastIndex((s) => y >= s.a);
  if (i < 0) i = 0;
  const s = all[i],
    n = all[i + 1],
    at = (q) => (q.slug ? stand(q.slug) : whole());
  if (!n || y <= s.b) return { v: s.slug ? across(s.slug, (y - s.a) / Math.max(1, s.b - s.a)) : at(s), room: s.slug, near: s.slug ? [s.slug, n?.slug] : ROUTE, seen: y < wholeAt.end, whole: !s.slug };
  const t = (y - s.b) / (n.a - s.b);
  if (calm) return { v: at(t < 0.5 ? s : n), room: t < 0.5 ? s.slug : n.slug, near: [s.slug, n.slug], seen: true };
  return { v: between(s.slug ? across(s.slug, 1) : at(s), at(n), t), room: t < 0.5 ? s.slug : n.slug, near: n.slug ? [s.slug, n.slug] : ROUTE, seen: true };
}

/* ---------- drawing ---------- */
let ys = scrollY,
  busy = false,
  last = 0;
const nudge = { x: 0, y: 0, tx: 0, ty: 0 }, // how far the visitor has stepped off the viewpoint
  hover = { slug: null, k: 0, x: 0, y: 0 };
let idle = 0;
let drawn = null; // the picture on screen
let demo = 0; // the first look: line up, step aside, line up again

const wake = () => {
  if (!busy && B) {
    busy = true;
    last = performance.now();
    requestAnimationFrame(tick);
  }
};
function tick(now) {
  const dt = Math.min(0.05, (now - last) / 1000),
    f = (r) => (calm ? 1 : 1 - Math.exp(-r * dt));
  last = now;
  ys += (scrollY - ys) * f(9);
  if (Math.abs(scrollY - ys) < 0.4) ys = scrollY;
  const s = viewAt(ys),
    v = s.v;
  canvas.classList.toggle('gone', !s.seen);
  let still = ys === scrollY;
  if (s.seen) {
    s.near.forEach((slug) => slug && B.load(ROUTE.indexOf(slug)));
    B.paint(0, s.hello ? 'hello' : 'name');
    nudge.tx *= 1 - f(1.5);
    nudge.ty *= 1 - f(1.5);
    let px = nudge.tx,
      py = nudge.ty;
    if (demo) {
      const t = (now - demo) / 1000 - 0.7;
      const q = ease(t / 1.1) * (1 - ease((t - 1.35) / 1.5));
      px += 7 * q;
      py += 1.1 * q;
      if (t > 3) demo = 0;
    }
    nudge.x += (px - nudge.x) * f(7);
    nudge.y += (py - nudge.y) * f(7);
    if (Math.abs(nudge.x) + Math.abs(nudge.y) + Math.abs(px) + Math.abs(py) < 0.004) nudge.x = nudge.y = nudge.tx = nudge.ty = 0;
    // Over the whole building: stand where the chosen room lines up.
    const want = s.whole && hover.slug ? 1 : 0;
    if (want) {
      const c = centre(hover.slug);
      hover.x += (c.x - hover.x) * (hover.k < 0.02 ? 1 : f(6));
      hover.y += (c.y - hover.y) * (hover.k < 0.02 ? 1 : f(6));
      if (Math.hypot(c.x - hover.x, c.y - hover.y) > 0.002) still = false;
      else Object.assign(hover, c);
    }
    hover.k += (want - hover.k) * f(6);
    if (Math.abs(want - hover.k) < 0.0005) hover.k = want;
    else still = false;
    if (demo || nudge.x || nudge.y) still = false;
    const e = { x: mix(v.ex, hover.x, hover.k) + nudge.x, y: mix(v.ey, hover.y, hover.k) + nudge.y, z: mix(v.ez, EYE, hover.k) };
    drawn = { eye: e, rect: { x: v.x, y: v.y, w: (v.h * W) / H, h: v.h }, w: W, h: H, top: top0, room: s.whole ? null : ROUTE.indexOf(s.room) };
    if (!calm) B.drift(now / 1000);
    B.draw(e, drawn.rect);
  } else drawn = null;
  if (still) {
    busy = false;
    // Nothing moves but the clouds: a dozen pictures a second are enough, and none on a phone, to save its battery.
    clearTimeout(idle);
    if (s.seen && !calm && !stacked()) idle = setTimeout(wake, 60);
  } else requestAnimationFrame(tick);
}
addEventListener(
  'pointermove',
  (ev) => {
    if (calm || ev.pointerType !== 'mouse' || !B) return;
    nudge.tx = clamp(nudge.tx + ev.movementX * 0.011, -4.5, 4.5);
    nudge.ty = clamp(nudge.ty - ev.movementY * 0.008, -2, 2);
    wake();
  },
  { passive: true },
);
$$('.cells a').forEach((a) => {
  a.addEventListener('pointerenter', (ev) => {
    if (ev.pointerType !== 'mouse') return;
    hover.slug = a.dataset.slug;
    wake();
  });
  a.addEventListener('pointerleave', () => {
    hover.slug = null;
    wake();
  });
});

/** The header's small building shows which room you are in. */
function mark() {
  const c = $('#count'),
    s = stops.length || !page.hidden ? viewAt(scrollY) : {},
    i = s.seen && !s.hello ? ROUTE.indexOf(s.room) : -1;
  $$('rect', c).forEach((r) => r.classList.toggle('on', +r.dataset.i === i));
  c.classList.toggle('off', i < 1 && !s.whole);
  $('span', c).textContent = i > 0 ? `${i} of ${P.length}` : '';
  c.classList.toggle('touring', i > 0 && page.hidden);
}
addEventListener(
  'scroll',
  () => {
    mark();
    wake();
  },
  { passive: true },
);
let sized = 0;
new ResizeObserver(() => {
  cancelAnimationFrame(sized);
  sized = requestAnimationFrame(() => {
    measure();
    ys = scrollY;
    mark();
    wake();
  });
}).observe(document.body);
addEventListener('resize', () => {
  measure();
  wake();
});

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

/* ---------- moving between the homepage and project pages ---------- */
// Every address is also a real page; going between them in place keeps the building loaded.
history.scrollRestoration = 'manual';
let kept = 0,
  from = null,
  at = null,
  leave = null; // stops the open diagram when you leave its page
const clean = (path) => path.replace(/\/*$/, '/');
// The preview has a single address, so there a project is a #name.
const here = () => {
  if (!PREVIEW) return clean(location.pathname);
  const p = P.find((q) => '#' + q.slug === location.hash);
  return p ? projectPath(p) : '/';
};
addEventListener(
  'scroll',
  () => {
    if (!home.hidden && document.body.classList.contains('home')) kept = scrollY;
  },
  { passive: true },
);
function visit(path) {
  if (clean(path) !== at) {
    history.pushState(null, '', PREVIEW ? '#' + (P.find((p) => projectPath(p) === clean(path))?.slug ?? 'home') : path);
    show();
  }
}
document.addEventListener('click', (ev) => {
  const a = ev.target.closest('a[href]');
  if (!a || a.target || ev.defaultPrevented || ev.button || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
  if (a.origin === location.origin && !a.hash && (a.pathname === '/' || P.some((p) => projectPath(p) === clean(a.pathname)))) {
    ev.preventDefault();
    if (clean(a.pathname) === at) scrollTo(0, 0);
    else visit(a.pathname);
  }
});
addEventListener('keydown', (ev) => {
  if (ev.key === 'Escape' && !page.hidden) visit('/');
});
function show() {
  const first = at === null,
    path = here();
  if (path === at) return;
  at = path;
  leave?.();
  leave = null;
  const p = P.find((q) => projectPath(q) === path),
    was = !page.hidden;
  document.body.classList.toggle('project', !!p);
  document.body.classList.toggle('home', !p);
  if (!first) {
    document.title = p ? `${p.title} · ${ME.person.name}` : ME.person.name;
    $('link[rel=canonical]')?.setAttribute('href', new URL(path, $('link[rel=canonical]').href).href);
  }
  if (p) {
    if (!was) from = kept;
    home.hidden = true;
    page.hidden = false;
    if (!first || !page.firstElementChild) page.innerHTML = projectHtml(P, p);
    fill(p);
    if (!first) scrollTo(0, 0);
    nudge.x = first || calm ? 0 : 5; // arrive from the side, then line up
  } else {
    page.hidden = true;
    home.hidden = false;
    if (was) scrollTo(0, from ?? 0);
  }
  measure();
  ys = scrollY;
  mark();
  wake();
}
function fill(p) {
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

show();
try {
  if (!hasGpu()) throw new Error('No hardware-accelerated WebGL');
  const { createBuilding } = await import('./building.js');
  B = await createBuilding(canvas, { background: '#CFE6F5', changed: wake });
  measure();
  const s = viewAt(scrollY);
  await B.load(Math.max(0, ROUTE.indexOf(s.room)));
  document.body.classList.add('built');
  if (!calm && scrollY < 40 && !home.hidden) demo = performance.now();
  wake();
  mountCats(
    [...B.plan.rooms.map((r) => [r.at[0] + r.cat[0], r.at[1] + r.cat[1], r.cat[2]]), B.attic],
    { look: () => drawn, room: () => drawn.room },
  );
  // The rest of the building, one room at a time.
  for (let i = 0; i < ROUTE.length; i++) await B.load(i);
} catch (err) {
  console.warn('3D unavailable, showing the flat artwork', err);
  document.body.classList.add('flat');
  canvas.hidden = true;
  B = null;
  measure();
}
