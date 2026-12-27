/**
 * What you see while the site gets ready: the building of the cover goes up, one floor for every project, as the
 * real parts arrive. main.js says how far it is; src/styles/loading.css draws it. Once ready, the picture is cut
 * into eight storeys that slide away. In House it is the house itself, where the rooms will be: they are painted one
 * after the other, and then the real ones take their place. It shows once a visit, and never with reduced motion.
 */
import type { SiteProject } from '../lib/site';
import { esc, short } from './templates';

type Box = [x: number, z: number, y: number, w: number, d: number, h: number, colour: 'a' | 'p' | 'k'];
/** What stands on each floor, in units of the plate: 100 wide and deep, with the middle at 0. */
const ON: Record<string, Box[]> = {
  hackforge: [
    [-34, -30, 0, 12, 60, 26, 'p'],
    [-8, -30, 0, 12, 60, 34, 'p'],
    [18, -30, 0, 12, 60, 26, 'p'],
  ],
  quill: [
    [-30, -28, 0, 52, 40, 10, 'p'],
    [-24, -24, 10, 52, 40, 9, 'a'],
    [-28, -26, 19, 50, 38, 9, 'p'],
  ],
  'floorplan-rlvr': [
    [-42, -42, 0, 84, 6, 20, 'p'],
    [-42, -36, 0, 6, 78, 20, 'p'],
    [0, -36, 0, 6, 44, 20, 'p'],
    [6, 2, 0, 36, 6, 20, 'a'],
  ],
  intentbridge: [
    [-44, -20, 0, 20, 40, 30, 'p'],
    [24, -20, 0, 20, 40, 30, 'p'],
    [-28, -8, 22, 56, 16, 5, 'a'],
  ],
  'vuln-triage': [
    [-36, -34, 0, 70, 9, 34, 'p'],
    [-36, -10, 0, 70, 9, 24, 'a'],
    [-36, 14, 0, 70, 9, 14, 'p'],
  ],
  logpulse: [
    [-42, -8, 0, 8, 26, 9, 'p'],
    [-28, -8, 0, 8, 26, 16, 'p'],
    [-14, -8, 0, 8, 26, 26, 'p'],
    [0, -8, 0, 8, 26, 40, 'a'],
    [14, -8, 0, 8, 26, 22, 'p'],
    [28, -8, 0, 8, 26, 12, 'p'],
  ],
  rectifyclip: [
    [-24, -24, 0, 48, 48, 12, 'p'],
    [-18, -18, 12, 36, 36, 12, 'p'],
    [-12, -12, 24, 24, 24, 12, 'a'],
  ],
  referrai: [
    [-14, -40, 0, 26, 24, 44, 'p'],
    [-38, -4, 0, 18, 18, 24, 'a'],
    [8, -4, 0, 18, 18, 24, 'a'],
    [-40, 28, 0, 12, 12, 12, 'p'],
    [-18, 28, 0, 12, 12, 12, 'p'],
    [6, 28, 0, 12, 12, 12, 'p'],
    [28, 28, 0, 12, 12, 12, 'p'],
  ],
};
const at = (x: number, z: number, y: number) => `${(200 + (x - z) * 1.42).toFixed(1)} ${((x + z) * 0.71 - y * 1.3).toFixed(1)}`;
/** A block with its three sides that can be seen. */
const block = ([x, z, y, w, d, h, colour]: Box) => {
  const [X, Z, Y] = [x + w, z + d, y + h];
  return `<g class="${colour}"><path d="M${at(x, z, Y)}L${at(X, z, Y)}L${at(X, Z, Y)}L${at(x, Z, Y)}Z"/><path class="l" d="M${at(x, Z, Y)}L${at(X, Z, Y)}L${at(X, Z, y)}L${at(x, Z, y)}Z"/><path class="r" d="M${at(X, z, Y)}L${at(X, Z, Y)}L${at(X, Z, y)}L${at(X, z, y)}Z"/></g>`;
};

/** The rooms of House, in the order you walk through them: column, row and colour. See src/outfits/house.js. */
const ROOMS: [number, number, string][] = [
  [0, 0, '#f1eee7'],
  [1, 0, '#b94b32'],
  [2, 0, '#d8d0c1'],
  [2, 1, '#262623'],
  [1, 1, '#a7a69b'],
  [0, 1, '#b94b32'],
  [0, 2, '#f1eee7'],
  [1, 2, '#d8d0c1'],
  [2, 2, '#262623'],
];
/** The empty house in per cent of the page. `slab`: how much of a storey is floor. `back`: how small the far wall looks. */
function rooms(kind: string, slab: number, side: number, back: number): string {
  const all = ROOMS.map(([col, row, colour]) => {
    const [l, t] = [(col * 100) / 3 + side, (row * 100) / 3],
      [r, b] = [((col + 1) * 100) / 3 - side, t + (100 / 3) * (1 - slab)],
      // everything gets smaller towards the point you look at
      x = (v: number) => (50 + (v - 50) * back).toFixed(2),
      y = (v: number) => (33.3 + (v - 33.3) * back).toFixed(2),
      [L, R, T, B] = [x(l), x(r), y(t), y(b)];
    const wall = (d: string, shade: number) => `<path d="M${d}Z" style="fill:${colour}"/>${shade ? `<path d="M${d}Z" style="fill:#000;opacity:${shade}"/>` : ''}`;
    return `<svg class="storey" x="${l}" y="${t}" width="${r - l}" height="${b - t}" viewBox="${l} ${t} ${r - l} ${b - t}" preserveAspectRatio="none">${wall(`${l} ${t}H${r}V${b}H${l}`, 0.04)}${wall(`${l} ${t}H${r}L${R} ${T}H${L}`, 0.26)}${wall(`${l} ${t}L${L} ${T}V${B}L${l} ${b}`, 0.16)}${wall(`${r} ${t}L${R} ${T}V${B}L${r} ${b}`, 0.08)}${wall(`${L} ${T}H${R}V${B}H${L}`, 0.05)}</svg>`;
  });
  return `<svg class="rooms ${kind}" viewBox="0 0 100 100" preserveAspectRatio="none">${all.join('')}</svg>`;
}

export function loadingHtml(projects: SiteProject[], name: string): string {
  const up = projects.toReversed();
  return `<div id="loading" aria-hidden="true">${'<i></i>'.repeat(8)}<div class="site"><p class="whose">${esc(name)}</p>
<svg viewBox="0 0 400 700">${up
    .map(
      (p, i) =>
        `<g transform="translate(0 ${590 - i * 66})"><g class="storey" data-name="${esc(short(p))}">${block([-50, -50, -5, 100, 100, 5, i % 3 === 2 ? 'a' : 'k'])}${(ON[p.slug] ?? []).map(block).join('')}</g></g>`,
    )
    .join('')}</svg>${rooms('wide', 0.15, 0.32, 0.89)}${rooms('tall', 0.29, 1.4, 0.93)}
<p class="far"><span></span><b>0</b></p><hr></div></div>`;
}

/** Runs in the page before anything else has arrived, so it is small and stands on its own. */
export const loadingScript = `(() => {
  const root = document.documentElement, el = document.getElementById('loading');
  if (!root.classList.contains('loading')) return el.remove();
  const number = el.querySelector('b'), label = el.querySelector('span'), line = el.querySelector('hr'), stacks = [...el.querySelectorAll('.site > svg')].map((s) => [...s.querySelectorAll('.storey')]);
  let real = 0.1, shown = 0, last = performance.now(), gone = false;
  const start = last;
  const leave = () => {
    if (gone) return;
    gone = true;
    try { sessionStorage.setItem('seen', '1'); } catch {}
    root.classList.replace('loading', 'arriving');
    dispatchEvent(new Event('arrive'));
    setTimeout(() => { root.classList.remove('arriving'); el.remove(); }, 1150);
  };
  addEventListener('ready-to', (ev) => (real = Math.max(real, ev.detail)));
  el.addEventListener('click', leave);
  for (const type of ['keydown', 'wheel', 'touchmove']) addEventListener(type, leave, { once: true, passive: true });
  requestAnimationFrame(function step(now) {
    if (gone) return;
    const dt = Math.min(0.2, Math.max(0, now - last) / 1000);
    last = now;
    // it never says more than has arrived, except for a slow creep that shows that it is alive
    const goal = real >= 1 ? 1 : Math.min(0.97, real + 0.12 * (1 - Math.exp(Math.min(0, start - now) / 3000)));
    shown += Math.min(Math.max(0, goal - shown), dt * 0.55);
    number.textContent = Math.round(shown * 100);
    line.style.transform = 'scaleX(' + shown + ')';
    el.style.setProperty('--far', shown.toFixed(3));
    for (const floors of stacks) floors.forEach((f, i) => {
      if (shown < (i + 0.35) / floors.length || f.classList.contains('up')) return;
      f.classList.add('up');
      if (f.dataset.name) label.textContent = f.dataset.name;
    });
    if (shown > 0.999) setTimeout(leave, 500);
    else if (now - start > 7000) leave();
    else requestAnimationFrame(step);
  });
})();`;
