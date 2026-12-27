// A swing tag under the button that changes the look, for people who have never changed it. It hangs on the cover only.
// It turns over now and then, with another look on every side; pull it, or press it, and that look comes on.
import { FIRST, OUTFITS } from '../outfits/list';

const MORE = OUTFITS.filter((o) => o.id !== FIRST);

const TOP = 4; // where the cord is tied, above the lower edge of the running head

/** `wear(theme, { x, y })` is called with the middle of the tag. Returns a function that takes the tag away. */
export function tag(wear, calm) {
  const el = document.createElement('div');
  el.className = 'pull';
  el.innerHTML = `<svg aria-hidden="true"><path/><path/></svg><button type="button"><span class="turn"><span><i></i><b>Pull me</b></span><span><i></i><b>Pull me</b></span></span></button>`;
  const cords = el.querySelectorAll('path'),
    button = el.querySelector('button'),
    turn = el.querySelector('.turn'),
    sides = [...turn.children],
    ears = new AbortController();
  const on = (target, type, fn) => target.addEventListener(type, fn, { signal: ears.signal, passive: true });
  document.querySelector('#bar').after(el);

  let n = 0, // the look on the side you see
    long = 0,
    a = calm ? 0 : 0.42, // the angle it hangs at
    va = 0,
    pull = calm ? 0 : -60, // how much longer the cord is than it should be
    vp = 0,
    held = null,
    from = null,
    dragged = 0,
    near = true,
    frame = 0,
    last = 0,
    gone = 0;
  const show = () => {
    sides[n % 2].firstChild.dataset.look = MORE[n % MORE.length].id;
    turn.style.transform = `rotateY(${n * 180}deg)`;
    button.setAttribute('aria-label', `Pull me: change the look to ${MORE[n % MORE.length].name}`);
  };
  const measure = () => {
    long = parseFloat(getComputedStyle(el).getPropertyValue('--cord'));
    wake();
  };
  function draw() {
    const l = long + pull,
      x = Math.sin(a) * l,
      y = Math.cos(a) * l,
      bend = held ? 0 : -va * 5;
    cords.forEach((c, i) => c.setAttribute('d', `M${97 + i * 6} 0Q${100 + x * 0.5 + bend + (i ? 3 : -3)} ${y * 0.55} ${100 + x} ${TOP + y}`));
    button.style.transform = `translate(${x.toFixed(2)}px, ${(TOP + y).toFixed(2)}px) rotate(${(-a * 0.9 + (held ? 0 : va * 0.05)).toFixed(4)}rad)`;
  }
  function step(t) {
    const dt = Math.min(0.034, last ? (t - last) / 1000 : 0.016);
    last = t;
    if (held) {
      const ease = Math.min(1, dt * 24);
      a += (Math.atan2(held.x, held.y) - a) * ease;
      pull += (Math.min(170, Math.hypot(held.x, held.y) - long) - pull) * ease;
      va = 0;
    } else {
      va += (-Math.sin(a) * 40 - va * 1.4) * dt;
      a += va * dt;
      vp += (-pull * 420 - vp * 13) * dt;
      pull += vp * dt;
    }
    draw();
    const still = !held && Math.abs(a) + Math.abs(va) + Math.abs(pull) + Math.abs(vp) * 0.1 < 0.02;
    frame = still || !near ? 0 : requestAnimationFrame(step);
  }
  function wake() {
    if (frame) return;
    last = 0;
    frame = requestAnimationFrame(step);
  }
  const go = () => {
    const r = button.getBoundingClientRect();
    if (!gone) wear(MORE[n % MORE.length].id, { x: r.left + r.width / 2, y: r.top + r.height / 2 });
  };

  on(button, 'pointerdown', (ev) => {
    if (ev.button) return;
    button.setPointerCapture(ev.pointerId);
    from = { x: ev.clientX, y: ev.clientY, x0: Math.sin(a) * (long + pull), y0: Math.cos(a) * (long + pull), moved: 0 };
  });
  on(button, 'pointermove', (ev) => {
    if (!from) {
      // the cursor brushes past it
      if (ev.pointerType === 'mouse' && !calm) va = Math.max(-3, Math.min(3, va + ev.movementX * 0.012));
      return wake();
    }
    const dx = ev.clientX - from.x,
      dy = ev.clientY - from.y;
    from.moved = Math.max(from.moved, Math.hypot(dx, dy));
    if (from.moved < 5) return;
    held = { x: from.x0 + dx, y: Math.max(8, from.y0 + dy) };
    wake();
  });
  const drop = (ev) => {
    if (!from) return;
    dragged = from.moved > 5 ? performance.now() : 0;
    const far = held && pull > 40;
    from = held = null;
    wake();
    if (far && ev.type === 'pointerup') setTimeout(go, calm ? 0 : 160);
  };
  on(button, 'pointerup', drop);
  on(button, 'pointercancel', drop);
  // a press pulls it for you
  on(button, 'click', () => {
    if (performance.now() - dragged < 300) return;
    if (calm) return go();
    vp = 900;
    wake();
    setTimeout(go, 260);
  });
  on(window, 'resize', measure);

  const seen = new IntersectionObserver(([e]) => {
    near = e.isIntersecting;
    if (near) wake();
  });
  seen.observe(button);
  const every = calm
    ? 0
    : setInterval(() => {
        if (!near || held || document.hidden || button.matches(':hover, :focus-visible') || document.documentElement.matches('.loading, .changing')) return;
        n++;
        show();
        va += n % 2 ? 1.7 : -1.7;
        wake();
      }, 3600);
  show();
  measure();

  return () => {
    gone = 1;
    clearInterval(every);
    cancelAnimationFrame(frame);
    ears.abort();
    seen.disconnect();
    el.remove();
  };
}
