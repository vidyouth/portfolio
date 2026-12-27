// Ways to show that the site can change its look. One of them will stay; until it is chosen only a preview shows them.
// They stand on every page and in every look, and leave while a look is changing.
import { ORIGINAL, OUTFITS } from '../outfits/list';

const ALL = [{ id: '', name: ORIGINAL }, ...OUTFITS],
  calm = matchMedia('(prefers-reduced-motion: reduce)').matches,
  root = document.documentElement;
const look = (o) => o.id || 'original';
const wearing = () =>
  Math.max(
    0,
    ALL.findIndex((o) => o.id === root.dataset.theme),
  );
const coming = () => ALL[(wearing() + 1) % ALL.length];
const make = (tag, className, more = {}) => Object.assign(document.createElement(tag), { className, ...more });
const mix = (a, b, t) => a + (b - a) * t;
/** The page is there to be looked at, and nothing is changing. */
const quiet = () => !document.hidden && !root.matches('.loading, .changing');

/** Calls `turn(n)` again and again while the page is quiet. Returns a function that ends it. */
function each(every, turn, first = every) {
  let n = 0,
    next = 0;
  const go = () => {
    if (quiet()) turn(n++);
    next = setTimeout(go, every);
  };
  next = setTimeout(go, first);
  return () => clearTimeout(next);
}
/** Runs `step(seconds)` once a frame until it returns false. Call the function it returns to wake it. */
function motor(step) {
  let last = 0,
    id = 0;
  const frame = (t) => {
    const dt = Math.min(0.034, last ? (t - last) / 1000 : 0.016);
    last = t;
    id = step(dt) === false ? 0 : requestAnimationFrame(frame);
  };
  const wake = () => {
    if (!id) {
      last = 0;
      id = requestAnimationFrame(frame);
    }
  };
  wake.stop = () => cancelAnimationFrame(id);
  return wake;
}
/** Listens until the idea is taken away. */
function ears() {
  const all = new AbortController();
  return { on: (target, type, fn, more) => target.addEventListener(type, fn, { signal: all.signal, ...more }), off: () => all.abort() };
}

/** The page is a sheet of paper, and the next look lies under it. Pull the corner and it comes off. */
function peel({ turn }) {
  const el = make('div', 'invite peel', {
    innerHTML: '<div class="under"><i><b>7 looks</b></i></div><div class="cast"></div><div class="flap"></div><button type="button"></button>',
  });
  const [under, cast, flap, button] = el.children,
    small = under.firstChild, // what a corner that is only turned up shows: the look in little
    { on, off } = ears();
  document.body.append(el);
  let next = coming(),
    W = 0,
    top = 0,
    H = 0,
    P = [0, 0], // how far the corner has come, from where it was
    V = [0, 0],
    near = 0,
    nudge = 0,
    held = null,
    going = 0; // from 0 to 1 while the whole sheet comes off
  const name = () => {
    if (going) return;
    under.dataset.large = small.dataset.look = look(next);
    button.setAttribute('aria-label', `Turn the page to the look ${next.name}`);
  };
  const lay = () => {
    W = root.clientWidth;
    H = innerHeight;
    top = document.querySelector('#bar').getBoundingClientRect().bottom - 1;
    wake();
  };
  const size = () => {
    const full = Math.min(150, Math.max(80, W * 0.095));
    return mix(full, full * 0.62, Math.min(1, scrollY / (H * 0.6))) * (1 + near * 0.45 + nudge * 0.3);
  };
  /** Folds the sheet so that its corner lies at `P`. */
  function fold() {
    const [x, y] = P,
      d = Math.hypot(x, y);
    el.style.visibility = d > 2 ? '' : 'hidden';
    if (d <= 2) return;
    const nx = x / d,
      ny = y / d,
      mx = W + x / 2,
      my = top + y / 2;
    const side = ([a, b]) => (a - mx) * nx + (b - my) * ny; // below 0 the paper has left
    const sheet = [
      [0, top],
      [W, top],
      [W, H],
      [0, H],
    ];
    const gone = [];
    sheet.forEach((a, i) => {
      const b = sheet[(i + 1) % 4],
        s = side(a),
        t = side(b);
      if (s <= 0) gone.push(a);
      if (s * t < 0) gone.push([mix(a[0], b[0], s / (s - t)), mix(a[1], b[1], s / (s - t))]);
    });
    const over = gone.map((a) => {
      const s = side(a);
      return [a[0] - 2 * s * nx, a[1] - 2 * s * ny];
    });
    const shape = (list, dx = 0, dy = 0) => `polygon(${list.map(([a, b]) => `${(a + dx).toFixed(1)}px ${(b + dy).toFixed(1)}px`).join(',')})`;
    small.style.opacity = Math.max(0, Math.min(1, 1.6 - d / 260)).toFixed(3);
    small.firstChild.style.visibility = d > 118 ? '' : 'hidden';
    under.style.clipPath = shape(gone);
    flap.style.clipPath = shape(over);
    cast.style.clipPath = shape(over, nx * d * 0.03, ny * d * 0.03 + 3);
    // where the fold is along a gradient that runs the way the corner went
    const turnBy = Math.atan2(nx, -ny),
      long = Math.abs(W * Math.sin(turnBy)) + Math.abs(H * Math.cos(turnBy)),
      f = (mx - W / 2) * nx + (my - H / 2) * ny + long / 2,
      r = Math.min(d / 2, 260);
    const px = (k) => `${(f + r * k).toFixed(1)}px`;
    flap.style.backgroundImage = `linear-gradient(${turnBy}rad, #8d8678 ${px(0)}, #d9d1c2 ${px(0.16)}, #fffdf8 ${px(0.36)}, #f3eee3 ${px(0.55)}, #ddd5c6 ${px(1)})`;
    under.style.setProperty('--shade', `linear-gradient(${turnBy}rad, #0000 ${px(-0.6)}, #0002 ${px(-0.25)}, #0009 ${px(0)})`);
    const hit = Math.max(48, going ? 0 : Math.hypot(P[0], P[1]) * 0.8);
    Object.assign(button.style, { width: `${hit}px`, height: `${hit}px`, top: `${top}px` });
  }
  const wake = motor((dt) => {
    let to, stiff;
    if (going) {
      going = Math.min(1, going + dt / 0.85);
      const e = going * going * (3 - 2 * going);
      P = [mix(held[0], -W * 2.05, e), mix(held[1], H * 1.5, e)];
      fold();
      return going < 1;
    }
    if (held) {
      to = held;
      stiff = 900;
    } else {
      const s = size();
      to = [-s, s * 0.92];
      stiff = 130;
    }
    let left = 0;
    for (const i of [0, 1]) {
      // in small steps, so that a slow frame can't throw it
      for (let k = 0; k < 6; k++) {
        V[i] += (((to[i] - P[i]) * stiff - V[i] * Math.sqrt(stiff) * (held ? 2 : 1.15)) * dt) / 6;
        P[i] += (V[i] * dt) / 6;
      }
      left += Math.abs(V[i]) + Math.abs(to[i] - P[i]);
    }
    fold();
    return left > 0.4 || !!held;
  });
  function comeOff() {
    held = [...P];
    going = 0.001;
    wake();
    setTimeout(async () => {
      await turn(next.id);
      const fade = under.animate({ opacity: [1, 0] }, { duration: 450, fill: 'forwards' });
      await fade.finished;
      going = 0;
      held = null;
      P = [0, 0];
      V = [0, 0];
      renew();
      fold();
      fade.cancel();
      wake();
    }, 900);
  }
  const at = (ev) => [Math.min(-4, ev.clientX - W), Math.max(4, ev.clientY - top)];
  let from = null;
  on(button, 'pointerdown', (ev) => {
    if (going || ev.button) return;
    button.setPointerCapture(ev.pointerId);
    from = { x: ev.clientX, y: ev.clientY, p: [...P], moved: 0 };
  });
  on(button, 'pointermove', (ev) => {
    if (!from) return;
    from.moved = Math.max(from.moved, Math.hypot(ev.clientX - from.x, ev.clientY - from.y));
    if (from.moved > 5) {
      const [x, y] = at(ev);
      held = [Math.min(x, 0), y];
      wake();
    }
  });
  let dragged = 0;
  const drop = (ev) => {
    if (!from) return;
    const far = held && Math.hypot(held[0], held[1]) > Math.min(W, H) * 0.42;
    dragged = from.moved > 5 ? performance.now() : 0;
    from = null;
    if (far && ev.type === 'pointerup') return comeOff();
    held = null;
    wake();
  };
  on(button, 'pointerup', drop);
  on(button, 'pointercancel', drop);
  on(button, 'click', () => !going && performance.now() - dragged > 300 && comeOff());
  on(window, 'pointermove', (ev) => {
    if (ev.pointerType !== 'mouse') return;
    const was = near;
    near = Math.max(0, 1 - Math.hypot(ev.clientX - W, ev.clientY - top) / 420);
    if (near !== was) wake();
  });
  on(window, 'scroll', () => wake(), { passive: true });
  on(window, 'resize', lay);
  const renew = () => {
    if (going) return;
    next = coming();
    name();
  };
  const seen = new MutationObserver(renew);
  seen.observe(root, { attributeFilter: ['data-theme'] });
  name();
  lay();
  const stop = calm
    ? null
    : each(
        5200,
        () => {
          if (held || going || near > 0.3) return;
          // every time it lifts, another look lies under it
          nudge = 1;
          next = ALL[(ALL.indexOf(next) + 1) % ALL.length];
          if (ALL.indexOf(next) === wearing()) next = coming();
          name();
          wake();
          setTimeout(() => ((nudge = 0), wake()), 420);
        },
        2600,
      );
  return () => {
    stop?.();
    off();
    wake.stop();
    seen.disconnect();
  };
}

/** A tag on a cord, under the button. It swings when you scroll; pull it and the next look comes on. */
function cord({ wear }) {
  const el = make('div', 'invite cord', {
    innerHTML: '<svg aria-hidden="true"><path/></svg><button type="button"><i></i><b>Pull me</b></button>',
  });
  const path = el.querySelector('path'),
    tag = el.querySelector('button'),
    pic = el.querySelector('i'),
    { on, off } = ears();
  document.body.append(el);
  const TOP = 6;
  let a = 0.5, // the angle it hangs at
    va = 0,
    pull = 0, // how much longer the cord is than it should be
    vp = 0,
    long = 60,
    held = null,
    was = scrollY,
    mouse = null;
  const name = () => {
    pic.dataset.look = look(coming());
    tag.setAttribute('aria-label', `Pull for the look ${coming().name}`);
  };
  const draw = () => {
    const l = long + pull,
      x = Math.sin(a) * l,
      y = Math.cos(a) * l,
      s = mix(1, 0.74, Math.min(1, scrollY / (innerHeight * 0.6)));
    const bend = held ? 0 : -va * 5;
    path.setAttribute('d', `M100 ${TOP}Q${100 + x * 0.5 + bend} ${TOP + y * 0.55} ${100 + x} ${TOP + y}`);
    tag.style.transform = `translate(${x}px, ${TOP + y}px) rotate(${(-a * 0.9 + (held ? 0 : va * 0.05)).toFixed(4)}rad) scale(${s.toFixed(3)})`;
  };
  const rest = () => mix(innerHeight * 0.085, 14, Math.min(1, scrollY / (innerHeight * 0.6)));
  const wake = motor((dt) => {
    long += (rest() - long) * Math.min(1, dt * 7);
    if (held) {
      const l = Math.hypot(held.x, held.y);
      a += (Math.atan2(held.x, held.y) - a) * Math.min(1, dt * 24);
      pull += (Math.min(170, l - long) - pull) * Math.min(1, dt * 24);
      va = 0;
    } else {
      va += (-Math.sin(a) * 46 - va * 1.5) * dt;
      a += va * dt;
      vp += (-pull * 420 - vp * 13) * dt;
      pull += vp * dt;
    }
    draw();
    return !!held || Math.abs(a) + Math.abs(va) + Math.abs(pull) + Math.abs(vp) * 0.1 + Math.abs(rest() - long) > 0.02;
  });
  const go = () => {
    const r = tag.getBoundingClientRect();
    wear(coming().id, { x: r.left + r.width / 2, y: r.top + r.height / 2 });
  };
  let from = null,
    dragged = 0;
  on(tag, 'pointerdown', (ev) => {
    if (ev.button) return;
    tag.setPointerCapture(ev.pointerId);
    from = { x: ev.clientX, y: ev.clientY, x0: Math.sin(a) * (long + pull), y0: Math.cos(a) * (long + pull), moved: 0 };
  });
  on(tag, 'pointermove', (ev) => {
    if (!from) return;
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
    const far = held && pull > 46;
    from = held = null;
    wake();
    if (far && ev.type === 'pointerup') setTimeout(go, 160);
  };
  on(tag, 'pointerup', drop);
  on(tag, 'pointercancel', drop);
  // a press pulls it for you
  on(tag, 'click', () => {
    if (performance.now() - dragged < 300) return;
    if (calm) return go();
    vp = 900;
    wake();
    setTimeout(go, 260);
  });
  if (!calm) {
    on(
      window,
      'scroll',
      () => {
        const by = scrollY - was;
        was = scrollY;
        va = Math.max(-5, Math.min(5, va + by * 0.012));
        wake();
      },
      { passive: true },
    );
    // the cursor brushes past it
    on(window, 'pointermove', (ev) => {
      if (ev.pointerType !== 'mouse' || held) return;
      const r = tag.getBoundingClientRect(),
        inside = ev.clientX > r.left - 12 && ev.clientX < r.right + 12 && ev.clientY > r.top - 30 && ev.clientY < r.bottom + 12;
      if (inside && mouse !== null && !tag.matches(':hover')) {
        va = Math.max(-4, Math.min(4, va + (ev.clientX - mouse) * 0.05));
        wake();
      }
      mouse = ev.clientX;
    });
  } else {
    a = 0;
    on(window, 'scroll', () => wake(), { passive: true });
  }
  const seen = new MutationObserver(name);
  seen.observe(root, { attributeFilter: ['data-theme'] });
  name();
  wake();
  const stop = calm ? null : each(5600, (n) => ((va += n % 2 ? 2.6 : -2.6), (vp += 120), wake()), 3200);
  return () => {
    stop?.();
    off();
    wake.stop();
    seen.disconnect();
  };
}

/** Seven tabs down the edge, as in an address book, one for each look. */
function tabs({ wear }) {
  const el = make('div', 'invite tabs', {
    innerHTML: ALL.map((o) => `<button type="button" data-look="${look(o)}" data-id="${o.id}"><i></i><b>${o.name}</b></button>`).join(''),
  });
  el.setAttribute('role', 'group');
  el.setAttribute('aria-label', 'Looks');
  const all = [...el.children],
    { on, off } = ears();
  const show = () => all.forEach((b, i) => b.setAttribute('aria-pressed', i === wearing()));
  document.body.append(el);
  on(el, 'click', (ev) => {
    const b = ev.target.closest('button');
    if (b) wear(b.dataset.id, { x: innerWidth - 60, y: ev.clientY || innerHeight / 2 });
  });
  const seen = new MutationObserver(show);
  seen.observe(root, { attributeFilter: ['data-theme'] });
  show();
  // a wave runs down them
  const stop = calm
    ? null
    : each(
        5200,
        () => {
          if (el.matches(':hover')) return;
          all.forEach((b, i) => b.firstChild.animate({ translate: ['0', '-26px', '0'] }, { duration: 620, delay: i * 85, easing: 'cubic-bezier(.3,0,.3,1)' }));
        },
        2200,
      );
  return () => {
    stop?.();
    off();
    seen.disconnect();
  };
}

/** The owner's own: a small box on the edge that is always there. */
function box({ offer }) {
  const el = make('button', 'invite box', { type: 'button', innerHTML: '<i aria-hidden="true"></i>look' });
  el.setAttribute('aria-label', 'Change the look');
  el.onclick = (ev) => {
    ev.stopPropagation();
    offer(true);
  };
  document.body.append(el);
}

const WAYS = [peel, cord, tabs, box];
/** Puts up number `n` (from 1). `site` is { offer(open), wear(theme, from), turn(theme) }. Returns a function that takes it away. */
export function invite(n, site) {
  const stop = WAYS[n - 1]?.(site);
  return () => {
    stop?.();
    document.querySelectorAll('.invite').forEach((el) => el.remove());
  };
}
