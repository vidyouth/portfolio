// "Five new directions": the calm site, and five entirely different sites one bolt of lightning could turn it into.
import { clamp, make, mix, smooth, still } from './kit';
import elastic from './worlds/elastic';
import rooms from './worlds/rooms';
import mirage from './worlds/mirage';
import stage from './worlds/stage';
import comic from './worlds/comic';
import pinball from './worlds/pinball';
import city from './worlds/city';
import ball from './worlds/ball';
import posters from './worlds/posters';
import dial from './worlds/dial';
const MAKE = { ball, stage, comic, pinball, mirage, city, rooms, elastic, posters, dial }, NAMES = [...document.querySelectorAll('.names [data-go]')].map((b) => b.dataset.go), HOT = { ball: '#ffc21a', calm: '#ffe2b0', mirage: '#ff8a3a', stage: '#ffb04a', comic: '#ffe600', pinball: '#ff3a5a', city: '#ff3d9a', rooms: '#ffb52e', elastic: '#ff5a2a', posters: '#ffffff', dial: '#ff2b16' };
const HIT = 0.42, SPREAD = 0.95, STEP = 1.5; // when it lands; how long it spreads; screens of scrolling per project
const $ = (s) => document.querySelector(s), hall = $('main'), bar = $('.lab'), run = $('#run');
const view = { W: 1, H: 1, dpr: 1, phone: false, top: 44 };
const state = { name: 'calm', t: 99, clock: 0, p: 0, mouse: { x: 0, y: 0 }, aim: { x: 0, y: 0, seen: -9e9 } };
let now = null, before = null, paused = location.hash === '#still';

/** Each world is only alive while you are in it. */
function open(name) {
  if (name === 'calm') { const root = $('.calm'); return { name, root, steps: 0 }; }
  const root = make(`<div class="world" data-world="${name}"></div>`); hall.append(root);
  const w = MAKE[name](root); w.resize(view);
  return { name, root, steps: name === 'posters' || name === 'ball' ? 0 : 8, ...w };
}
/** Scrolling, with a pause at every project: it only moves on once you have pushed past it. */
const progress = () => { const s = clamp(scrollY / (innerHeight * STEP), 0, now.steps || 0), k = Math.floor(s), f = s - k; return Math.min(now.steps || 0, k + smooth((f - 0.18) / 0.64)); };

/* ---- the strike ---- */
const sky = $('#bolt'), pen = sky.getContext('2d'); let bolt = [], seed = 0, at = [0.5, 0.4];
const tri = (a) => Math.abs((((a / 6.283185) % 1) + 1) % 1 - 0.5) * 4 - 1;
const jag = (a) => 1 + [[5, 1.3, 0.12], [11, 0.4, 0.075], [23, 2.1, 0.035]].reduce((s, [n, p, g]) => s + g * tri(a * n + p + seed), 0);
function forge(x, y) {
  const split = (a, b, rough, out) => { const len = Math.hypot(b[0] - a[0], b[1] - a[1]); if (len < 9) return out.push(b); const m = [(a[0] + b[0]) / 2 + (Math.random() - 0.5) * len * rough, (a[1] + b[1]) / 2 + (Math.random() - 0.5) * len * rough * 0.5]; split(a, m, rough, out); split(m, b, rough, out); };
  const main = [[x + (Math.random() - 0.5) * innerWidth * 0.35, -20]]; split(main[0], [x, y], 0.42, main); bolt = [{ w: 9, l: main }];
  for (let i = 0; i < 7; i++) { const a = main[Math.floor((0.12 + Math.random() * 0.75) * main.length)], side = Math.random() < 0.5 ? -1 : 1, len = 90 + Math.random() * 260, l = [a]; split(a, [a[0] + side * len, a[1] + len * (0.5 + Math.random() * 0.7)], 0.5, l); bolt.push({ w: 3.2, l }); }
}
/** The bolt itself and the burning edge of the hole it opens. */
function strike(t, edge) {
  const colour = HOT[now.name], life = t < HIT - 0.09 ? 0 : t < HIT ? (t - HIT + 0.09) / 0.09 : Math.exp(-(t - HIT) * 5.5), d = Math.min(devicePixelRatio, 2);
  sky.style.display = life > 0.02 || edge ? 'block' : 'none'; if (sky.style.display === 'none') return;
  if (sky.width !== Math.round(innerWidth * d) || sky.height !== Math.round(innerHeight * d)) { sky.width = innerWidth * d; sky.height = innerHeight * d; }
  pen.setTransform(d, 0, 0, d, 0, 0); pen.clearRect(0, 0, innerWidth, innerHeight); pen.lineJoin = 'miter'; pen.miterLimit = 3;
  if (t < HIT) { pen.fillStyle = `rgba(6,6,14,${0.72 * clamp(t / HIT) ** 1.5})`; pen.fillRect(0, 0, innerWidth, innerHeight); }
  else { pen.fillStyle = `rgba(255,252,244,${0.8 * Math.exp(-(t - HIT) * 9)})`; pen.fillRect(0, 0, innerWidth, innerHeight); }
  if (edge) { const path = new Path2D(edge); for (const [style, w, blur] of [[colour, 22, 46], ['#fff', 5, 14]]) { pen.strokeStyle = style; pen.shadowColor = colour; pen.shadowBlur = blur; pen.lineWidth = w; pen.stroke(path); } }
  const grown = clamp((t - HIT + 0.09) / 0.09), fat = t < HIT ? 0.6 : life;
  if (life > 0.02) for (const [style, k, blur] of [[colour, 3.2, 40], ['#fff', 1, 12]]) for (const { w, l } of bolt) {
    pen.beginPath(); l.slice(0, Math.max(2, Math.floor(l.length * grown))).forEach(([x, y], i) => pen[i ? 'lineTo' : 'moveTo'](x, y));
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

function render(dt = 0) {
  const { t } = state, open_ = clamp((t - HIT) / SPREAD); let edge = '';
  if (before && t >= HIT) {
    if (!state.landed) { state.landed = true; now.root.hidden = false; if (now.name !== 'calm') thunder(); }
    if (open_ >= 1) { finish(); } else {
      const r = 0.03 + 2.6 * open_ ** 1.7;
      for (let i = 0; i < 140; i++) { const a = (i / 140) * Math.PI * 2, R = r * jag(a) * innerHeight; edge += `${i ? 'L' : 'M'}${(at[0] * innerWidth + Math.cos(a) * R).toFixed(0)} ${(at[1] * innerHeight - Math.sin(a) * R).toFixed(0)}`; }
      edge += 'Z'; now.root.style.clipPath = `path("${edge}")`;
    }
  }
  if (now.frame && (!before || t > HIT - 0.05)) now.frame({ p: state.p, t: state.clock, dt, age: Math.max(0, t - HIT), mouse: state.mouse });
  strike(t < 9 && now.name !== 'calm' ? t : 99, edge);
}
function finish() {
  now.root.style.clipPath = ''; now.root.hidden = false;
  if (before && before !== now) { before.destroy?.(); if (before.name === 'calm') before.root.hidden = true; else before.root.remove(); }
  before = null;
}
function become(name) {
  if (before) return;
  if (name === now.name) name = 'calm';
  if (name === now.name) return;
  before = now; before.root.inert = true;
  now = open(name); now.root.hidden = true; now.root.inert = false; hall.append(now.root);
  Object.assign(state, { name, t: still ? 90 : name === 'calm' ? HIT : 0, landed: false, p: 0 });
  seed = Math.random() * 6; at = [view.phone ? 0.5 : 0.62, 0.42]; forge(at[0] * innerWidth, at[1] * innerHeight);
  run.style.height = `${(now.steps * STEP + 1) * 100}lvh`; scrollTo(0, 0);
  document.documentElement.dataset.world = name;
  bar.querySelectorAll('[aria-pressed][data-go]').forEach((b) => { const on = b.dataset.go === name; b.setAttribute('aria-pressed', on); if (on) b.parentElement.scrollTo({ left: b.offsetLeft - b.parentElement.clientWidth / 2 + b.offsetWidth / 2 }); });
  $('#say').textContent = name === 'calm' ? 'The sky is clear.' : `Struck: ${name}.`;
  if (still) { render(); finish(); }
}
function resize() {
  Object.assign(view, { W: innerWidth, H: innerHeight, dpr: Math.min(devicePixelRatio, 2) * slow, phone: innerWidth / innerHeight < 0.95, top: bar.offsetHeight });
  now.resize?.(view); if (paused) render();
}
let last = 0, slowly = 0, slow = 1;
function tick(ms) {
  if (paused) return;
  const dt = Math.min(0.05, (ms - last) / 1000); last = ms;
  state.t += dt; if (!still) state.clock += dt;
  const aim = state.aim, idle = ms - aim.seen > 5000 && !still, k = 1 - Math.exp(-dt * (idle ? 1.5 : 7)), c = state.clock;
  state.mouse.x = mix(state.mouse.x, idle ? Math.sin(c * 0.5) * 0.6 : aim.x, k); state.mouse.y = mix(state.mouse.y, idle ? Math.cos(c * 0.37) * 0.4 : aim.y, k);
  state.p = still ? Math.round(progress()) : mix(state.p, progress(), 1 - Math.exp(-dt * 9)); if (Math.abs(state.p - Math.round(state.p)) < 0.0006) state.p = Math.round(state.p);
  if (!document.hidden) render(dt);
  // if a computer can't keep up, draw fewer dots rather than fewer frames
  if (state.t > 4 && !document.hidden) { slowly = dt > 0.024 ? slowly + 1 : Math.max(0, slowly - 0.5); if (slowly > 30 && slow > 0.45) { slow *= 0.8; slowly = 0; resize(); } }
  requestAnimationFrame(tick);
}
/** Jumps to a stop, for the arrows and for links inside a world. */
export const goTo = (i) => scrollTo({ top: clamp(i, 0, now.steps) * innerHeight * STEP, behavior: still ? 'instant' : 'smooth' });
addEventListener('pointermove', (e) => Object.assign(state.aim, { x: (e.clientX / innerWidth) * 2 - 1, y: (e.clientY / innerHeight) * 2 - 1, seen: performance.now() }));
addEventListener('resize', resize);
document.addEventListener('click', (e) => { const b = e.target.closest('[data-go]'); if (b) become(b.dataset.go === 'next' ? NAMES[(NAMES.indexOf(now.name) + 1) % NAMES.length] : b.dataset.go); });
addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (NAMES[e.key - 1]) become(NAMES[e.key - 1]); else if (e.key === 'Escape' && !e.defaultPrevented) become('calm');
  else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { if (now.steps) { e.preventDefault(); goTo(Math.round(progress()) + (e.key === 'ArrowDown' ? 1 : -1)); } }
});
$('#sound').addEventListener('click', (e) => { audio = audio ? (audio.close(), null) : new AudioContext(); e.currentTarget.setAttribute('aria-pressed', !!audio); });

await Promise.all([...document.fonts].map((f) => f.load().catch(() => {})));
now = open('calm'); resize(); document.body.classList.add('ready');
/** For checking one moment without waiting for the clock. */
window.lab = ({ to, p = 0, t = 99, clock = 3, mouse = [0, 0], frames = 1, more }) => {
  paused = true; document.body.classList.add('checking'); if (now.name !== to) { become(to); if (t > 9) { state.t = t; render(); finish(); } }
  Object.assign(state, { t, clock, p, mouse: { x: mouse[0], y: mouse[1] } }); if (more) now.test?.(more);
  for (let i = 0; i < frames; i++) { state.clock = clock + i / 60; render(1 / 60); }
};
if (!paused) requestAnimationFrame(tick);
