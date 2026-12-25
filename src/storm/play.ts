/** Starts the playable pictures and the lightning on the cover. */
import { drawBolt, strike, type Bolt } from './bolt';
import { Clouds } from './clouds';
import { C, Stage, palette } from './stage';
import type { Scene } from './stage';
import type { Setup } from './scenes/types';
import tree from './scenes/tree';
import tilt from './scenes/tilt';
import noise from './scenes/static';
import short from './scenes/short';
import gap from './scenes/gap';
import maze from './scenes/maze';
import rods from './scenes/rods';
import globe from './scenes/globe';
import wheel from './scenes/wheel';

const SCENES: Record<string, (s: Setup) => Scene> = { referrai: tree, rectifyclip: tilt, logpulse: noise, 'vuln-triage': short, intentbridge: gap, 'floorplan-rlvr': maze, quill: rods, hackforge: (s) => (s.bare ? wheel : globe)(s) };
const fresh = new WeakMap<HTMLElement, string>();

/** Some browsers block drawing. The words and the still pictures are enough then. */
export const canDraw = () => !!document.createElement('canvas').getContext('2d');

/** Mounts every scene inside `page`; returns a function that stops them, so that they can start again in other colours. */
export function mountPlay(page: HTMLElement, calm: boolean): () => void {
  Object.assign(C, palette(document.documentElement));
  const stages: Stage[] = [];
  const watch: IntersectionObserver[] = [];
  if (!canDraw()) return () => {};
  page.querySelectorAll<HTMLElement>('[data-scene]').forEach((root) => {
    // Its own markup again, without what an earlier start added to it.
    if (fresh.has(root)) root.innerHTML = fresh.get(root)!;
    else fresh.set(root, root.innerHTML);
    const canvas = root.querySelector('canvas')!;
    // Built only when it is about to be seen.
    const io = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      io.disconnect();
      const stage = new Stage(canvas);
      stages.push(stage);
      const card = root.querySelector('.card')!;
      const note = root.querySelector<HTMLElement>('[data-say]')!;
      const struck = document.documentElement.dataset.theme === 'storm';
      if (struck) note.textContent = note.dataset.struck ?? '';
      const rest = note.textContent ?? '';
      const area = () => {
        const c = canvas.getBoundingClientRect();
        const b = card.getBoundingClientRect();
        if (b.top >= c.bottom - 4) return { x: 0, y: 0, w: c.width, h: c.height };
        return b.left - c.left < c.width / 2 ? { x: b.right - c.left, y: 0, w: c.right - b.right, h: c.height } : { x: 0, y: 0, w: b.left - c.left, h: c.height };
      };
      const bare = getComputedStyle(root).getPropertyValue('--s-bare').trim() === '1';
      stage.run(SCENES[root.dataset.scene!]!({ stage, root, calm, area, bare, C: palette(root), say: (s) => (note.textContent = s || rest) }));
    }, { rootMargin: '60% 0px' });
    io.observe(root);
    watch.push(io);
  });
  return () => {
    watch.forEach((io) => io.disconnect());
    stages.forEach((s) => s.stop());
    Clouds.clear();
  };
}

/**
 * Lightning over the cover. `target` says where the next strike lands, `landed` is called when it does.
 * Left alone, it strikes every few seconds.
 */
export function mountSky(canvas: HTMLCanvasElement, { calm, every, target, landed }: { calm: boolean; every: number; target: () => [number, number]; landed: (x: number, y: number) => void }) {
  const stage = new Stage(canvas);
  let bolt: Bolt | null = null;
  let age = 9;
  let hit = true;
  let wait = 1.6;
  let to: [number, number] = [0, 0];
  const fire = (x?: number, y?: number) => {
    to = x === undefined || y === undefined ? target() : [x, y];
    bolt = strike([to[0] + (Math.random() - 0.35) * stage.w * 0.16, -14], to, { rough: 0.15, forks: 7 });
    age = 0;
    hit = false;
    wait = every;
    stage.wake();
  };
  stage.run({
    draw(ctx, w, h, _t, dt) {
      ctx.clearRect(0, 0, w, h);
      age += dt;
      wait -= dt;
      if (!calm && every && wait < 0 && stage.visible) fire();
      if (bolt && !hit && (calm || age > 0.1)) { hit = true; landed(...to); }
      if (bolt && age < 0.7) drawBolt(ctx, bolt, { width: Math.max(7, Math.min(15, w * 0.0095)) * Math.min(1, (0.7 - age) / 0.3), fill: C.yel, edge: getComputedStyle(canvas).getPropertyValue('--bg').trim() || C.ink, edgeWidth: 3, grow: calm ? 1 : Math.min(1, age / 0.1) });
      return age < 0.8 || (!calm && every > 0);
    },
  });
  return { fire, stop: () => stage.stop() };
}
