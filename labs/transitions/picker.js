// The outfit picker: a small button that is always there, and a building with an outfit on each floor.
// The keys:
// arrows move, Enter chooses, Escape closes and goes back to the button.
export const OUTFITS = [['calm', 'Original', '#b94b32'], ['tesla', 'Tesla', '#5a78ff'], ['dust', 'Stardust', '#9db8ff'], ['city', 'City', '#ff3d8b'], ['posters', 'Posters', '#ff3a1c'], ['comic', 'Comic', '#ffe100'], ['orbit', 'Orbit', '#4aa3ff'], ['pinball', 'Pinball', '#ffb81c']];
const COUNT = OUTFITS.length, still = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches, wrap = (i) => ((i % COUNT) + COUNT) % COUNT;
const make = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const picture = (id) => `<i class="pic" style="background-image:var(--pic-${id})"></i>`;

/** `wear(id, {x, y})` changes the outfit; x and y are the middle of the floor that was chosen. Returns { show(id) }. */
export function picker(root, wear) {
  let now = 0, at = 0, open = false;
  const button = make('<button class="dress" aria-expanded="false" aria-controls="outfits"><span class="mark" aria-hidden="true"></span><span class="sr">Change outfit. Now wearing </span><b></b></button>');
  root.append(button);

  const floors = OUTFITS.map(([id, name, colour], i) => `<button class="item floor" style="--c:${colour};--n:${i}"><span class="slab"></span><span class="front">${picture(id)}<b>${name}</b></span><span class="side">${picture(id)}</span></button>`).join('');
  // the lift follows you
  const panel = make(`<div id="outfits" class="outfits building" role="group" aria-label="Outfits" hidden><div class="block">${floors}<span class="shaft" aria-hidden="true"><i class="car"></i></span></div></div>`), items = [...panel.querySelectorAll('.item')]; root.append(panel);
  items.forEach((b, i) => { b.addEventListener('click', () => choose(i)); b.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && aim(i)); b.addEventListener('focus', () => aim(i)); });
  /** Points at an outfit without wearing it yet. */
  function aim(i, focus) {
    at = wrap(i); items.forEach((b, n) => b.classList.toggle('on', n === at)); panel.style.setProperty('--at', at); if (focus) items[at].focus({ preventScroll: true });
  }
  function mark() { items.forEach((b, i) => (i === now ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'))); button.querySelector('b').textContent = OUTFITS[now][1]; button.style.setProperty('--c', OUTFITS[now][2]); button.style.setProperty('--n', now); aim(open ? at : now); }
  function toggle(to = !open, back = true) {
    if (to === open) return; open = to; button.setAttribute('aria-expanded', open);
    if (open) { clearTimeout(panel.shut); panel.hidden = false; aim(now); panel.getBoundingClientRect(); panel.classList.add('open'); aim(now, true); }
    else { panel.classList.remove('open'); panel.shut = setTimeout(() => (panel.hidden = true), still ? 0 : 320); if (back) button.focus({ preventScroll: true }); }
  }
  function choose(i) { const r = items[i].querySelector('.front').getBoundingClientRect(); toggle(false); if (i !== now) wear(OUTFITS[i][0], { x: r.left + r.width / 2, y: r.top + r.height / 2 }); }

  button.addEventListener('click', () => toggle());
  root.addEventListener('keydown', (e) => {
    if (!open) return; if (e.key === 'Tab') setTimeout(() => open && !root.contains(document.activeElement) && toggle(false, false), 120);
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
    if (step) { e.preventDefault(); aim(at + step, true); }
    else if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); aim(e.key === 'Home' ? 0 : COUNT - 1, true); }
    else if (e.key === 'Escape') { e.preventDefault(); toggle(false); }
  });
  // a click or a Tab outside puts it away
  document.addEventListener('pointerdown', (e) => { if (open && !root.contains(e.target)) toggle(false, false); });
  root.addEventListener('focusout', (e) => { if (open && e.relatedTarget && !root.contains(e.relatedTarget)) toggle(false, false); });
  mark();
  return { show(id) { now = OUTFITS.findIndex((o) => o[0] === id); mark(); } };
}
