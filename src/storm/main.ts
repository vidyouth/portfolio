import { Stage, calm } from './stage';
import { BYE, strip, wall } from './hero';
import { mountContact } from './contact.js';
import { mountResults, RESULTS } from './results.js';
import { mountCircuit } from './circuit';
import type { Setup } from './scenes/types';
import type { Scene } from './stage';
import tree from './scenes/tree';
import tilt from './scenes/tilt';
import noise from './scenes/static';
import short from './scenes/short';
import gap from './scenes/gap';
import maze from './scenes/maze';
import rods from './scenes/rods';
import globe from './scenes/globe';

const SCENES: Record<string, (s: Setup) => Scene> = { referrai: tree, rectifyclip: tilt, logpulse: noise, 'vuln-triage': short, intentbridge: gap, 'floorplan-rlvr': maze, quill: rods, hackforge: globe };
const $ = <T extends HTMLElement>(q: string, from: Document | HTMLElement = document) => from.querySelector<T>(q);

/** Starts everything found inside `page`. The preview build calls it once per page. */
export function mount(page: Document | HTMLElement = document) {
  const still = calm();
  const top = $<HTMLCanvasElement>('#wall', page);
  if (top) wall(top);
  const bye = $<HTMLCanvasElement>('#bye', page);
  if (bye) wall(bye, BYE);
  page.querySelectorAll<HTMLElement>('[data-scene]').forEach((root) => {
    const canvas = $<HTMLCanvasElement>('canvas', root)!;
    // Built only when it is about to be seen.
    new IntersectionObserver((entries, io) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      io.disconnect();
      const stage = new Stage(canvas);
      const card = $('.card', root)!;
      const note = $('[data-say]', root)!;
      const rest = note.textContent ?? '';
      const area = () => {
        const c = canvas.getBoundingClientRect();
        const b = card.getBoundingClientRect();
        if (b.top >= c.bottom - 4) return { x: 0, y: 0, w: c.width, h: c.height };
        return b.left - c.left < c.width / 2 ? { x: b.right - c.left, y: 0, w: c.right - b.right, h: c.height } : { x: 0, y: 0, w: b.left - c.left, h: c.height };
      };
      stage.run(SCENES[root.dataset.scene!]!({ stage, root, calm: still, area, say: (s) => (note.textContent = s || rest) }));
    }, { rootMargin: '60% 0px' }).observe(root);
  });

  page.querySelectorAll<HTMLCanvasElement>('[data-strip]').forEach((c) => strip(c, c.dataset.strip!));

  const proof = $('#proof', page);
  page.querySelectorAll<HTMLButtonElement>('[data-used]').forEach((b) => b.addEventListener('click', () => {
    const on = b.getAttribute('aria-pressed') !== 'true';
    page.querySelectorAll('[data-used]').forEach((x) => x.setAttribute('aria-pressed', 'false'));
    b.setAttribute('aria-pressed', String(on));
    const used = on ? b.dataset.used!.split(' ') : [];
    page.querySelectorAll<HTMLElement>('.used a').forEach((a) => a.classList.toggle('off', on && !used.includes(a.dataset.slug!)));
    proof!.textContent = on ? `${b.textContent}: used in ${used.length} project${used.length === 1 ? '' : 's'}.` : 'Bigger tiles are used in more projects. Press one to see where.';
  }));
  const form = $<HTMLFormElement>('.contact form', page);
  if (form) mountContact(form);
  const data = $('#project-data', page);
  if (data) {
    const p = JSON.parse(data.textContent!);
    mountCircuit($('#live', page)!, p, still);
    mountResults($('#results', page)!, (RESULTS as Record<string, unknown>)[p.slug], still);
  }
}
if (!(window as { stormPreview?: boolean }).stormPreview) mount();
