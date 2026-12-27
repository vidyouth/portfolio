// In the house, an architecture stands on the page as a model of a small town: every component is a block, drawn the way
// architects draw a plan with its heights (a plan oblique: the ground is true to size, and heights go up and to the left).
// The words stay ordinary page elements, lying on the roofs. A block rises when the data reaches it.
const NS = 'http://www.w3.org/2000/svg';
const HEIGHT = { model: 44, store: 34, decision: 30, output: 30, input: 18 }; // everything else is 26 high
const LEAN = 0.42; // how far a height goes to the left for every pixel it goes up
const LOW = 0.16; // a block that is waiting is a slab this high
const SUN = [1.05, 0.3]; // where the shadow of one pixel of height falls

const poly = (...p) => `M${p.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}Z`;

export function town(svg, nodes) {
  const add = (tag, cls, parent) => {
    const e = document.createElementNS(NS, tag);
    e.setAttribute('class', cls);
    parent.append(e);
    return e;
  };
  const ground = add('g', 'city ground', svg),
    shade = add('path', 'shade', ground),
    front = add('g', 'city blocks', svg);
  const blocks = new Map();
  for (const n of nodes) {
    const g = add('g', `block ${n.kind} ${n.status ?? ''}`, front);
    blocks.set(n.id, {
      g,
      tall: n.status ? 0 : HEIGHT[n.kind] ?? 26,
      up: LOW,
      now: null, // the roof as it is drawn: left, top, right, bottom, before the block rises
      side: add('path', 'side', g),
      wall: add('path', 'wall', g),
      roof: add('path', 'roof', g),
      floors: n.kind === 'store' ? add('path', 'floors', g) : null,
    });
  }
  // people, for the scale. They stand to the right of a few of the blocks.
  const people = nodes
    .filter((n, i) => !n.status && i % 3 === 1)
    .map((n, i) => ({ by: n.id, x: 20 + (i % 2) * 7, y: -4 - (i % 3) * 5, path: add('path', 'person', front) }));
  let drawn = '';

  return {
    /** How high a component can be, in pixels at the full size of the page. */
    tall: (id, k) => blocks.get(id).tall * k,
    /** How far the words of a component are from where they stand when it is as high as it gets. */
    drop(id, k) {
      const b = blocks.get(id),
        d = b.tall * k * (1 - b.up);
      return [d * LEAN, d];
    },
    /** `rects` are the roofs at full height, `goal(id)` is 0 for a block that waits and 1 for one that stands. */
    draw(rects, goal, k, calm) {
      let shadow = '',
        moved = false;
      for (const [id, b] of blocks) {
        const to = rects[id],
          up = LOW + (1 - LOW) * goal(id);
        if (!to) continue;
        const was = b.up;
        b.up = calm ? up : b.up + (up - b.up) * 0.13;
        if (Math.abs(up - b.up) < 0.002) b.up = up;
        moved ||= was !== b.up;
        b.now ??= [...to];
        b.now.forEach((v, i) => {
          const next = calm || Math.abs(to[i] - v) < 0.3 ? to[i] : v + (to[i] - v) * 0.22;
          if (next !== v) moved = true;
          b.now[i] = next;
        });
      }
      if (!moved && drawn === `${k}`) return;
      drawn = `${k}`;
      for (const b of blocks.values()) {
        if (!b.now) continue;
        const h = b.tall * k,
          z = h * b.up,
          [x, y] = [h * LEAN, h], // from the roof to the ground
          [l, t, r, d] = [b.now[0] + x, b.now[1] + y, b.now[2] + x, b.now[3] + y],
          [L, T, R, D] = [l - z * LEAN, t - z, r - z * LEAN, d - z],
          [sx, sy] = [z * SUN[0], z * SUN[1]];
        b.roof.setAttribute('d', poly([L, T], [R, T], [R, D], [L, D]));
        b.wall.setAttribute('d', poly([L, D], [R, D], [r, d], [l, d]));
        b.side.setAttribute('d', poly([R, T], [r, t], [r, d], [R, D]));
        b.floors?.setAttribute(
          'd',
          [1, 2].map((i) => ((q) => `M${L + (l - L) * q} ${D + z * q}H${R + (r - R) * q}L${R + (r - R) * q} ${T + z * q}`)(i / 3)).join(''),
        );
        if (h) shadow += poly([l, d], [l, t], [r, t], [r + sx, t + sy], [r + sx, d + sy], [l + sx, d + sy]);
      }
      for (const p of people) {
        const b = blocks.get(p.by).now;
        if (!b) continue;
        const h = blocks.get(p.by).tall * k,
          x = b[2] + h * LEAN + p.x * k,
          y = b[3] + h + p.y,
          s = 0.8 + 0.4 * k;
        // seen from the front, as people are drawn on a plan like this
        p.path.setAttribute('d', `M${x - 2.6 * s} ${y}l${0.7 * s} ${-13 * s}h${3.8 * s}l${0.7 * s} ${13 * s}zM${x - 2 * s} ${y - 15.6 * s}a${2 * s} ${2 * s} 0 1 0 ${4 * s} 0a${2 * s} ${2 * s} 0 1 0 ${-4 * s} 0z`);
        shadow += poly([x - 2 * s, y], [x + 2 * s, y], [x + 21 * s, y + 5.5 * s], [x + 18 * s, y + 7 * s]);
      }
      shade.setAttribute('d', shadow);
    },
  };
}
