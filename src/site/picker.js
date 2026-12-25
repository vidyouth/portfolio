// The outfit picker: a button in the running head, and a building with a look on every floor.
// Arrows, Home and End move between the floors, Enter wears one, Escape closes and goes back to the button.
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

/** `wear(theme, { x, y })` is called with the middle of the chosen floor. Returns { offer(open, focus), show(look) }. */
export function picker(root, wear) {
  const button = root.querySelector('#wearing'),
    panel = root.querySelector('#looks'),
    items = [...panel.querySelectorAll('.floor')],
    N = items.length;
  let now = 0,
    at = 0,
    open = false,
    shut = 0;
  /** The button stops calling once you have found it. */
  function explored() {
    document.documentElement.classList.add('explored');
    try {
      localStorage.setItem('explored', '1');
    } catch {}
  }
  try {
    if (localStorage.getItem('explored')) explored();
  } catch {}
  addEventListener('keydown', () => (document.documentElement.dataset.keys = ''), true);
  addEventListener('pointerdown', () => delete document.documentElement.dataset.keys, true);
  /** Points at a look without wearing it yet. */
  function aim(i, focus) {
    at = (i + N) % N;
    items.forEach((b, n) => b.classList.toggle('on', n === at));
    panel.style.setProperty('--at', at);
    if (focus) items[at].focus({ preventScroll: true });
  }
  /** Opens or closes the building. */
  function offer(to = !open, focus = true) {
    if (to === open) return;
    open = to;
    button.setAttribute('aria-expanded', open);
    if (open) {
      clearTimeout(shut);
      panel.hidden = false;
      aim(now);
      panel.getBoundingClientRect(); // so that it starts from where it was
      panel.classList.add('open');
      if (focus) aim(now, true);
      explored();
    } else {
      panel.classList.remove('open');
      shut = setTimeout(() => (panel.hidden = true), still ? 0 : 320);
      if (focus) button.focus({ preventScroll: true });
    }
  }
  items.forEach((b, i) => {
    b.addEventListener('pointerenter', (ev) => ev.pointerType === 'mouse' && aim(i));
    b.addEventListener('focus', () => aim(i));
    b.addEventListener('click', () => {
      const r = b.querySelector('.front').getBoundingClientRect();
      offer(false);
      wear(b.dataset.themeIs, { x: r.left + r.width / 2, y: r.top + r.height / 2 });
    });
  });
  button.addEventListener('click', () => offer());
  root.addEventListener('keydown', (ev) => {
    if (!open || !ev.target.matches('.floor, #wearing')) return;
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[ev.key];
    if (step) aim(at + step, true);
    else if (ev.key === 'Home' || ev.key === 'End') aim(ev.key === 'Home' ? 0 : N - 1, true);
    else return;
    ev.preventDefault();
  });
  addEventListener(
    'keydown',
    (ev) => {
      if (ev.key !== 'Escape' || !open) return;
      offer(false);
      ev.stopImmediatePropagation(); // Escape also leaves a project
    },
    true,
  );
  // a click or a Tab outside puts it away
  document.addEventListener('pointerdown', (ev) => open && !root.contains(ev.target) && offer(false, false));
  root.addEventListener('focusout', (ev) => open && ev.relatedTarget && !root.contains(ev.relatedTarget) && offer(false, false));
  return {
    offer,
    /** Says which look is on. */
    show(look) {
      now = Math.max(
        0,
        items.findIndex((b) => b.dataset.look === look),
      );
      button.dataset.look = items[now].dataset.look;
      button.style.setProperty('--n', now);
      aim(open ? at : now);
    },
  };
}
