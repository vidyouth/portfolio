// Four ideas for choosing an outfit. All four share one small button that is always there, and the same keys:
// arrows move, Enter chooses, Escape closes and goes back to the button.
export const OUTFITS = [['calm', 'Clear Sky', '#b94b32'], ['tesla', 'Tesla', '#5a78ff'], ['dust', 'Stardust', '#9db8ff'], ['city', 'City', '#ff3d8b'], ['posters', 'Posters', '#ff3a1c'], ['comic', 'Comic', '#ffe100'], ['orbit', 'Orbit', '#4aa3ff'], ['pinball', 'Pinball', '#ffb81c']];
export const IDEAS = { building: 'Building', wheel: 'Wheel', rail: 'Clothes rail', strip: 'Previews' };
const COUNT = OUTFITS.length, still = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches, wrap = (i) => ((i % COUNT) + COUNT) % COUNT;
const make = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const picture = (id) => `<i class="pic" style="background-image:var(--pic-${id})"></i>`;

/** `wear(id)` changes the outfit. Returns { show(id), idea(name) }. */
export function picker(root, wear) {
  let now = 0, at = 0, open = false, idea = 'building', turn = 0, panel = null, items = [], drag = null;
  const button = make('<button class="dress" aria-expanded="false" aria-controls="outfits"><span class="mark" aria-hidden="true"></span><span class="sr">Change outfit. Now wearing </span><b></b></button>');
  root.append(button);

  /* ---- the four panels ---- */
  const each = (f) => OUTFITS.map(([id, name, colour], i) => f(id, name, colour, i)).join('');
  const BUILD = {
    // the building itself, one outfit on each floor, with a lift that follows you
    building: () => `<div class="block">${each((id, name, c, i) => `<button class="item floor" style="--c:${c};--n:${i}"><span class="slab"></span><span class="front">${picture(id)}<b>${name}</b></span><span class="side">${picture(id)}</span></button>`)}<span class="shaft" aria-hidden="true"><i class="car"></i></span></div>`,
    wheel: () => `<div class="dial"><div class="disc">${each((id, name, c, i) => `<button class="item wedge" aria-label="${name}" tabindex="-1" style="--c:${c};--n:${i}">${picture(id)}</button>`)}</div><span class="hub" aria-hidden="true"></span></div><div class="chosen"><b class="big"></b><button class="wear">Wear it</button><span class="turns"><button data-turn="-1" aria-label="Previous outfit">↑</button><button data-turn="1" aria-label="Next outfit">↓</button></span></div>`,
    rail: () => `<span class="bar" aria-hidden="true"></span><div class="row">${each((id, name, c, i) => `<button class="item hung" style="--c:${c};--n:${i}"><svg class="hook" viewBox="0 0 100 46" aria-hidden="true"><path d="M50 24V15c0-3 7-3 7-9a7 7 0 0 0-14 0M50 24 8 43h84z"/></svg><span class="coat">${picture(id)}</span><b>${name}</b></button>`)}</div>`,
    strip: () => `<div class="row">${each((id, name, c, i) => `<button class="item shot" style="--c:${c};--n:${i}">${picture(id)}<b>${name}</b></button>`)}</div>`,
  };
  function build() {
    panel?.remove(); panel = make(`<div id="outfits" class="outfits ${idea}" role="group" aria-label="Outfits" hidden>${BUILD[idea]()}</div>`); root.append(panel);
    items = [...panel.querySelectorAll('.item')]; root.dataset.idea = idea;
    items.forEach((b, i) => {
      b.addEventListener('click', () => { if (drag?.moved) return; if (idea === 'wheel' && i !== at) return aim(i); choose(i); });
      if (idea !== 'wheel') { b.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && aim(i)); b.addEventListener('focus', () => aim(i)); }
    });
    if (idea === 'wheel') wheel();
    mark();
  }
  /** Points at an outfit without wearing it yet. */
  function aim(i, focus) {
    let d = wrap(i - wrap(turn)); if (d > COUNT / 2) d -= COUNT; turn += d; // the short way round
    at = wrap(i); items.forEach((b, n) => b.classList.toggle('on', n === at)); panel.style.setProperty('--at', at); panel.style.setProperty('--turn', turn);
    if (idea === 'wheel') { panel.querySelector('.big').textContent = OUTFITS[at][1]; const w = panel.querySelector('.wear'); w.textContent = at === now ? 'Wearing it' : 'Wear it'; w.setAttribute('aria-label', `${w.textContent}: ${OUTFITS[at][1]}`); }
    if (focus && idea !== 'wheel') { items[at].focus({ preventScroll: true }); const row = items[at].parentElement; row.scrollTo?.({ left: items[at].offsetLeft + items[at].offsetWidth / 2 - row.clientWidth / 2, behavior: still ? 'auto' : 'smooth' }); }
  }
  function mark() { items.forEach((b, i) => (i === now ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'))); button.querySelector('b').textContent = OUTFITS[now][1]; button.style.setProperty('--c', OUTFITS[now][2]); button.style.setProperty('--n', now); if (panel) aim(open ? at : now); }
  function toggle(to = !open, back = true) {
    if (to === open) return; open = to; button.setAttribute('aria-expanded', open);
    if (open) { clearTimeout(panel.shut); panel.hidden = false; aim(now); panel.getBoundingClientRect(); panel.classList.add('open'); if (idea === 'wheel') panel.querySelector('.wear').focus({ preventScroll: true }); else aim(now, true); }
    else { panel.classList.remove('open'); const p = panel; p.shut = setTimeout(() => (p.hidden = true), still ? 0 : 320); if (back) button.focus({ preventScroll: true }); }
  }
  function choose(i) { toggle(false); if (i !== now) wear(OUTFITS[i][0]); }

  /* ---- the wheel turns by hand, by scrolling and with the keys ---- */
  function wheel() {
    const dial = panel.querySelector('.dial'); let rest = 0;
    const angle = (e) => { const r = dial.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2); };
    dial.addEventListener('pointerdown', (e) => { drag = { a: angle(e), sum: 0, moved: false, id: e.pointerId }; });
    dial.addEventListener('pointermove', (e) => {
      if (!drag || drag.id !== e.pointerId || !e.buttons) return; let d = angle(e) - drag.a; if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; drag.a = angle(e); drag.sum -= (d / (Math.PI * 2)) * COUNT;
      if (Math.abs(drag.sum) > 0.12 && !drag.moved) { drag.moved = true; dial.setPointerCapture(e.pointerId); panel.classList.add('held'); }
      if (drag.moved) { const whole = Math.round(drag.sum); if (whole) { drag.sum -= whole; aim(at + whole); } panel.style.setProperty('--turn', turn + drag.sum); }
    });
    const drop = () => { if (!drag) return; panel.classList.remove('held'); panel.style.setProperty('--turn', turn); const d = drag; setTimeout(() => { if (drag === d) drag = null; }, 0); };
    dial.addEventListener('pointerup', drop); dial.addEventListener('pointercancel', drop);
    panel.addEventListener('wheel', (e) => { e.preventDefault(); rest += e.deltaY; if (Math.abs(rest) > 50) { aim(at + Math.sign(rest)); rest = 0; } }, { passive: false });
    panel.querySelector('.wear').addEventListener('click', () => choose(at));
    panel.querySelectorAll('[data-turn]').forEach((b) => b.addEventListener('click', () => aim(at + +b.dataset.turn)));
  }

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
  build();
  return {
    show(id) { now = OUTFITS.findIndex((o) => o[0] === id); mark(); },
    idea(name, opened = true) { if (open) toggle(false, false); idea = name; build(); if (opened) toggle(true); },
  };
}
