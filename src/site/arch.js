// An architecture drawn directly on the page. Components are normal page
// elements; the connecting lines are an SVG behind them that follows wherever
// the components move. Scrolling pushes the data along the lines.
import { town } from './city.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const NS = 'http://www.w3.org/2000/svg';

export function mountArchitecture(root, p, { calm }) {
  const { nodes, edges, groups, flows, size } = p,
    by = Object.fromEntries(nodes.map((n) => [n.id, n]));
  // rows: components at the same height in the computed layout
  const rows = [];
  [...nodes]
    .sort((a, b) => a.y - b.y || a.x - b.x)
    .forEach((n) => {
      const r = rows.at(-1);
      r && Math.abs(r[0].y - n.y) < 12 ? r.push(n) : rows.push([n]);
    });
  const wide = (g) => rows.some((r) => r.length > 1 && r[0].group === g);
  const seen = new Set();
  root.innerHTML = `<div class="routes" role="group" aria-label="Follow a route">${flows.map((f, i) => `<button data-f="${i}" aria-pressed="false">${esc(f.label)}</button>`).join('')}<button data-f="" aria-pressed="true">Whole system</button></div>
  <p class="said" aria-live="polite"></p>
  <div class="map"><svg aria-hidden="true"></svg>${groups.map((g) => `<div class="grp${wide(g.id) ? ' over' : ''}" data-g="${g.id}"><p><b>${esc(g.label)}</b> ${esc(g.description ?? '')}</p></div>`).join('')}
  ${rows
    .map((r) => {
      const g = r.find((n) => n.group && !seen.has(n.group))?.group;
      if (g) seen.add(g);
      const last = r[0].group;
      return `<div class="line${r.length > 1 ? ' many' : ''}${g ? (wide(g) ? ' first over' : ' first') : ''}" data-in="${last ?? ''}">${r.map((n) => `<div class="node ${n.kind} ${n.status ?? ''}" data-id="${n.id}" style="--f:${(n.x / size.w).toFixed(3)}"><button aria-expanded="false"><b>${esc(n.label)}</b>${n.sublabel ? `<span>${esc(n.sublabel)}</span>` : ''}${n.status ? ' <span>(planned)</span>' : ''}</button><div class="more"><div><p>${esc(n.description)}</p>${n.details.length ? `<ul>${n.details.map((d) => `<li>${esc(d)}</li>`).join('')}</ul>` : ''}${n.metrics.length ? `<div class="nums">${n.metrics.map((m) => `<div><b>${esc(m.value)}</b>${esc(m.label)}</div>`).join('')}</div>` : ''}${n.tech.length ? `<p class="with">Built with ${esc(n.tech.join(', '))}</p>` : ''}</div></div></div>`).join('')}</div>`;
    })
    .join('')}</div>`;

  const map = root.querySelector('.map'),
    svg = map.querySelector('svg'),
    said = root.querySelector('.said');
  const el = Object.fromEntries([...map.querySelectorAll('.node')].map((n) => [n.dataset.id, n]));
  const order = rows.flat().map((n) => n.id);
  const add = (tag, cls, parent = svg) => {
    const e = document.createElementNS(NS, tag);
    e.setAttribute('class', cls);
    parent.append(e);
    return e;
  };
  const E = edges.map((e) => {
    const g = add('g', 'edge ' + e.style);
    return {
      ...e,
      g,
      base: add('path', 'base', g),
      live: add('path', 'live', g),
      text: e.label ? Object.assign(add('text', 'lab', g), { textContent: e.label }) : null,
      len: 0,
      prog: -1,
    };
  });
  // in the house the components are blocks that stand on the page
  const city = () => document.documentElement.dataset.world === 'house';
  const dots = E.map(() => add('circle', 'dot'));
  dots.forEach((d) => d.setAttribute('r', 7));
  const runner = add('circle', 'dot run');
  runner.setAttribute('r', 10);
  const blocks = town(svg, nodes),
    names = add('g', 'names');
  E.forEach((e) => e.text && names.append(e.text));
  const roofs = {},
    moved = {}; // how far the words are to the right of where they stand at full height
  let scale = 1; // blocks are lower on a phone

  /* ---- where the lines go ---- */
  let box = {},
    busy = 0;
  /** The box around the words of an element, not around its line. */
  function reach(node) {
    const range = document.createRange();
    range.selectNodeContents(node);
    return range.getBoundingClientRect();
  }
  function route() {
    const o = map.getBoundingClientRect(),
      W = o.width,
      phone = W < 720;
    scale = phone ? 0.68 : 1;
    svg.setAttribute('width', W);
    svg.setAttribute('height', o.height);
    for (const id in el) {
      const r = el[id].getBoundingClientRect(),
        bare = city() ? !el[id].matches('.open') : !el[id].matches('.open, .output, .decision'),
        words = bare ? [...el[id].querySelectorAll('button > *')].map(reach) : [], // lines end at the words where there is no block
        left = words.length ? Math.min(...words.map((q) => q.left)) - 14 : r.left,
        right = words.length ? Math.max(...words.map((q) => q.right)) + 14 : r.right;
      box[id] = { l: left - o.left, r: right - o.left, t: r.top - o.top, b: r.bottom - o.top, x: (r.left + r.right) / 2 - o.left, h: r.height };
      if (!city()) continue;
      // the words move with the roof they lie on: count from where they are when the block stands
      const c = box[id],
        dx = bare ? (moved[id] ?? 0) : 0;
      c.l -= dx;
      c.r -= dx;
      roofs[id] = bare ? [c.l - 8, c.t, c.r + 8, c.b] : [c.l, c.t, c.r, c.b];
      [c.l, , c.r] = roofs[id];
      c.b += blocks.tall(id, scale); // lines start at the foot of a block
    }
    const rowOf = (id) => (phone ? order.indexOf(id) : rows.findIndex((r) => r.some((n) => n.id === id))),
      lanes = new Map(),
      used = [0, 0];
    // which side a component is nearest: -1 left, 1 right, 0 neither
    const side = (id) => {
      const r = rows.find((q) => q.some((n) => n.id === id)),
        k = r.findIndex((n) => n.id === id);
      return phone || r.length < 2 ? 0 : k === 0 ? -1 : k === r.length - 1 ? 1 : 0;
    };
    const hits = (e, a, b, low) => {
      // would a direct line run behind another component?
      const m = (b.t - low) * 0.5;
      for (let i = 1; i < 24; i++) {
        const t = i / 24,
          u = 1 - t,
          x = a.x * (u * u * u + 3 * u * u * t) + b.x * (3 * u * t * t + t * t * t),
          y = low * u * u * u + 3 * u * u * t * (low + m) + 3 * u * t * t * (b.t - m) + b.t * t * t * t;
        for (const id in box) {
          const c = box[id];
          if (id !== e.from && id !== e.to && x > c.l - 6 && x < c.r + 6 && y > c.t - 4 && y < c.b + 4) return true;
        }
      }
      return false;
    };
    const below = (e, a) => (phone ? a.b : Math.max(...rows[rowOf(e.from)].map((n) => box[n.id].b)));
    for (const e of E) {
      const a = box[e.from],
        b = box[e.to],
        span = rowOf(e.to) - rowOf(e.from);
      let d, lx, ly;
      if (span > (phone ? 1 : 3) || span < 1 || (!phone && span > 1 && hits(e, a, b, below(e, a)))) {
        // long way round: down a lane beside the components
        if (!lanes.has(e.from)) {
          const s = side(e.from) || side(e.to) || (phone ? (used[0] <= used[1] ? -1 : 1) : a.x + b.x < W ? -1 : 1),
            q = s < 0 ? 0 : 1;
          lanes.set(e.from, [q, used[q]++]);
        }
        const [q0, k] = lanes.get(e.from),
          left = !q0,
          x = left ? 6 + k * 14 : W - 6 - k * 14,
          ax = left ? a.l : a.r,
          bx = left ? b.l : b.r,
          ay = a.t + 38,
          bz = b.t + 38,
          s = left ? 1 : -1,
          q = Math.min(14, Math.abs(ax - x)),
          v = Math.sign(bz - ay);
        d = `M${ax} ${ay}H${x + s * q}Q${x} ${ay} ${x} ${ay + v * q}V${bz - v * q}Q${x} ${bz} ${x + s * q} ${bz}H${bx}`;
        lx = null;
        if (phone) {
          lx = left ? b.l - 4 : b.r - 78;
          ly = b.t - 14;
        } else if (Math.abs(ax - x) > 130) {
          lx = left ? x + 4 : ax;
          ly = ay - 14;
        } else if (Math.abs(bx - x) > 130) {
          lx = left ? x + 4 : bx + 14;
          ly = bz - 15;
        }
        e.y1 = ay;
        e.y2 = bz;
      } else {
        const low = below(e, a),
          m = (b.t - low) * 0.5;
        d = `M${a.x} ${a.b}V${low}C${a.x} ${low + m} ${b.x} ${b.t - m} ${b.x} ${b.t}`; // clear the whole row before turning
        lx = (a.x + b.x) / 2;
        ly = (a.b + b.t) / 2;
        e.y1 = a.b;
        e.y2 = b.t;
      }
      if (d !== e.d) {
        e.d = d;
        e.base.setAttribute('d', d);
        e.live.setAttribute('d', d);
        e.len = e.live.getTotalLength();
        e.prog = -1;
      }
      if (e.text) {
        e.text.style.display = lx === null ? 'none' : '';
        if (lx !== null) {
          e.text.setAttribute('x', lx + 12);
          e.text.setAttribute('y', ly + 5);
        }
      }
    }
    for (const g of map.querySelectorAll('.grp')) {
      const m = nodes.filter((n) => n.group === g.dataset.g).map((n) => box[n.id]),
        pad = phone ? 8 : 20,
        over = phone || g.classList.contains('over'),
        top = Math.min(...m.map((r) => r.t)) - (over ? g.firstElementChild.offsetHeight + 28 : pad);
      const l = over ? (phone ? 20 : 14) : Math.min(...m.map((r) => r.l)) - pad,
        r = over ? W - (phone ? 20 : 14) : Math.max(...m.map((r) => r.r)) + pad;
      Object.assign(g.style, { left: l + 'px', width: r - l + 'px', top: top + 'px', height: Math.max(...m.map((r) => r.b)) + pad - top + 'px' });
    }
  }

  /* ---- state ---- */
  let front = -1,
    trace = null,
    play = null,
    opened = null,
    alive = true;
  const paint = (e, t) => {
    t = clamp(t);
    if (Math.abs(t - e.prog) < 0.0005) return;
    e.prog = t;
    const n = t * e.len;
    if (e.style === 'dashed') {
      const k = Math.floor(n / 13);
      e.live.setAttribute('stroke-dasharray', '7 6 '.repeat(k) + `${Math.min(7, n - k * 13)} ${e.len + 9}`);
    } else e.live.setAttribute('stroke-dasharray', `${n} ${e.len + 9}`);
    e.live.style.visibility = t > 0 ? '' : 'hidden';
  };
  const put = (c, e, t) => {
    const q = e.live.getPointAtLength(t * e.len);
    c.setAttribute('cx', q.x);
    c.setAttribute('cy', q.y);
  };
  const walk = (id, a, b, out = new Set([id])) => {
    for (const e of edges)
      if (e[a] === id && !out.has(e[b])) {
        out.add(e[b]);
        walk(e[b], a, b, out);
      }
    return out;
  };
  function dim() {
    let on = null,
      line = null;
    if (trace) {
      const up = walk(trace, 'to', 'from'),
        down = walk(trace, 'from', 'to');
      on = new Set([...up, ...down]);
      line = (e) => (up.has(e.from) && up.has(e.to)) || (down.has(e.from) && down.has(e.to));
    } else if (play) {
      on = new Set(play.path);
      line = (e) => play.legs.includes(e);
    }
    root.classList.toggle('focus', !!on);
    for (const id in el) el[id].classList.toggle('on', !!on?.has(id));
    for (const e of E) e.g.classList.toggle('on', !!line?.(e));
  }
  function frame(now) {
    if (!alive) return;
    requestAnimationFrame(frame);
    const o = map.getBoundingClientRect();
    if (o.bottom < -200 || o.top > innerHeight + 200) return;
    if (now < busy) route();
    const goal = innerHeight * 0.66 - o.top;
    front = front < 0 || calm ? goal : front + (goal - front) * 0.16;
    if (play && !play.done) step(now);
    E.forEach((e, i) => {
      let t = calm ? 1 : (front - e.y1) / Math.max(30, e.y2 - e.y1);
      if (e.y2 < e.y1) t = (front - e.y1) / 120;
      if (play) {
        const k = play.legs.indexOf(e);
        t = k < 0 ? Math.min(t, 1) : play.done || calm ? 1 : k < play.i ? 1 : k === play.i ? play.t : 0;
      }
      paint(e, t);
      const show = !calm && !play && t > 0.01 && t < 0.99;
      dots[i].style.display = show ? '' : 'none';
      if (show) put(dots[i], e, t);
    });
    const reached = (id) => calm || (play ? play.path.indexOf(id) >= 0 && (play.done || play.path.indexOf(id) <= play.i) : front > box[id].t + 10);
    for (const id in el) el[id].classList.toggle('lit', reached(id));
    if (city()) {
      // when you follow one part, the rest of the town sinks
      const aside = root.classList.contains('focus');
      blocks.draw(roofs, (id) => +(id === opened || (reached(id) && (!aside || el[id].classList.contains('on')))), scale, calm);
    }
    for (const id in el) {
      const [x, y] = city() ? blocks.drop(id, scale) : [0, 0];
      moved[id] = x;
      el[id].firstElementChild.style.transform = x + y > 0.05 ? `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)` : '';
    }
    runner.style.display = play && !play.done && !calm ? '' : 'none';
    if (play && !play.done) put(runner, play.legs[play.i], play.t);
  }

  /* ---- routes ---- */
  function step(now) {
    const leg = play.legs[play.i],
      dur = clamp(leg.len * 4.2, 650, 1500);
    play.t0 ??= now;
    const t = clamp((now - play.t0) / dur);
    play.t = t * t * (3 - 2 * t);
    if (play.follow) {
      const y = map.getBoundingClientRect().top + leg.live.getPointAtLength(play.t * leg.len).y,
        d = y - innerHeight * 0.5;
      if (Math.abs(d) > 40) scrollBy(0, (d - Math.sign(d) * 40) * 0.09);
    }
    if (t >= 1) {
      play.i++;
      play.t = 0;
      play.t0 = now + 260;
      if (play.i >= play.legs.length) {
        play.done = true;
      }
    }
    if (now < play.t0) play.t = 0;
  }
  root.querySelector('.routes').onclick = (ev) => {
    const b = ev.target.closest('button');
    if (!b) return;
    root.querySelectorAll('.routes button').forEach((x) => x.setAttribute('aria-pressed', x === b));
    trace = null;
    toggle(null);
    const f = flows[b.dataset.f];
    if (b.dataset.f === '') {
      play = null;
      said.textContent = '';
      dim();
      return;
    }
    route();
    play = {
      path: f.path,
      legs: f.path.slice(1).map((to, i) => E.find((e) => e.from === f.path[i] && e.to === to)),
      i: 0,
      t: 0,
      follow: !calm,
      done: calm,
    };
    said.textContent = f.description;
    dim();
    play.t0 = performance.now() + 500;
  };
  const stop = () => {
    if (play) play.follow = false;
  }; // your own scrolling always wins
  addEventListener('wheel', stop, { passive: true });
  addEventListener('touchmove', stop, { passive: true });

  /* ---- open and trace ---- */
  function toggle(id) {
    const was = opened;
    opened = id === was ? null : id;
    for (const k of [was, opened])
      if (k) {
        const on = k === opened;
        el[k].classList.toggle('open', on);
        el[k].firstElementChild.setAttribute('aria-expanded', on);
        el[k].parentElement.classList.toggle('has', on);
      }
    busy = performance.now() + 700;
    if (calm) requestAnimationFrame(route);
  }
  map.addEventListener('click', (ev) => {
    const b = ev.target.closest('.node > button');
    if (b) toggle(b.parentElement.dataset.id);
  });
  map.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && opened) {
      ev.stopPropagation();
      toggle(opened);
    }
  });
  for (const id in el) {
    const set = (v) => () => {
      if (play && !play.done) return;
      trace = v;
      dim();
    };
    el[id].addEventListener('pointerenter', (ev) => ev.pointerType === 'mouse' && set(id)());
    el[id].addEventListener('pointerleave', (ev) => ev.pointerType === 'mouse' && set(null)());
    el[id].firstElementChild.addEventListener('focus', (ev) => ev.target.matches(':focus-visible') && set(id)());
    el[id].firstElementChild.addEventListener('blur', set(null));
  }
  const ro = new ResizeObserver(route);
  ro.observe(map);
  document.fonts?.ready.then(() => alive && route());
  route();
  requestAnimationFrame(frame);
  return () => {
    alive = false;
    ro.disconnect();
    removeEventListener('wheel', stop);
    removeEventListener('touchmove', stop);
  };
}

/* ReferrAI's concurrency test, as something you can run. The numbers are the
   project's own: 5 parallel withdrawals of 30 against a balance of 100. */
export function mountWithdrawals(root, { calm }) {
  root.innerHTML = `<div><h2>Five withdrawals at once, zero overdrafts</h2><p>A partner has 100 in their wallet. Five withdrawals of 30 arrive at the same moment, but only three can be paid. In testing, exactly three succeeded in all 10 runs.</p>
  <div class="row"><button class="btn" id="w-go">Send 5 withdrawals</button><label class="sw"><input type="checkbox" id="w-safe" checked><i></i>Wallet protection on</label></div><p class="dim" id="w-note" aria-live="polite"></p></div>
  <div class="bank"><p><span>Balance</span><b id="w-bal">100</b></p><div class="bar"><i></i></div><ol>${[1, 2, 3, 4, 5].map((n) => `<li><span>Withdrawal ${n}</span><span>30</span><b>Waiting</b></li>`).join('')}</ol></div>`;
  const $ = (s) => root.querySelector(s),
    li = [...root.querySelectorAll('li')],
    wait = (ms) => new Promise((r) => setTimeout(r, calm ? 0 : ms));
  let run = 0;
  const bal = (v) => {
    $('#w-bal').textContent = v < 0 ? '−' + -v : v;
    $('.bar i').style.width = Math.abs(v) + '%';
    $('.bank').classList.toggle('bad', v < 0);
  };
  const reset = () => {
    run++;
    bal(100);
    $('#w-note').textContent = '';
    li.forEach((l) => {
      l.className = '';
      l.lastElementChild.textContent = 'Waiting';
    });
  };
  $('#w-safe').onchange = reset;
  $('#w-go').onclick = async () => {
    reset();
    const me = run,
      safe = $('#w-safe').checked,
      turn = li
        .map((l) => [Math.random(), l])
        .sort((a, b) => a[0] - b[0])
        .map((x) => x[1]);
    let v = 100;
    li.forEach((l) => {
      l.className = 'go';
      l.lastElementChild.textContent = safe ? 'Queued for the lock' : 'Read balance: 100';
    });
    await wait(700);
    for (const l of turn) {
      if (me !== run) return;
      const ok = !safe || v >= 30;
      if (ok) v -= 30;
      l.className = ok ? 'paid' : 'no';
      l.lastElementChild.textContent = ok ? 'Paid' : 'Refused';
      bal(v);
      await wait(safe ? 480 : 160);
    }
    if (me === run)
      $('#w-note').textContent = safe
        ? 'Three paid, two refused, 10 left. The row lock makes each withdrawal wait its turn and check the real balance.'
        : 'All five saw 100 and were paid, so the wallet is 50 short. This is an illustration of the bug the protection prevents, not a test result.';
  };
}
