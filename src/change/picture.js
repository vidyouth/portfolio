// Draws what the page shows onto a canvas, so that a change of outfit can fold it, print over it or fly through it.
// It knows the things this site is made of: colours, borders, words, pictures and canvases. The real page fades in and
// out around the change, so a small difference is never seen.

/** Canvases that are drawn anew every frame. The rest of the page stands still during a change. */
const LIVE = '.sky, .world, #stage';
const WIDTHS = [
  [62, 'extra-condensed'],
  [81, 'condensed'],
  [93, 'semi-condensed'],
  [106, 'normal'],
  [118, 'semi-expanded'],
  [999, 'expanded'],
];
/** The page without its scrollbar: a picture that is wider would be squeezed under the change, and jump at its end. */
const across = () => document.documentElement.clientWidth;
const seen = (r) => r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < across();
const clear = (colour) => /^rgba\(.*, 0\)$|^transparent$/.test(colour);
const load = (src) =>
  new Promise((done) => {
    const im = new Image();
    im.onload = () => done(im);
    im.onerror = () => done(null);
    im.src = src;
  });
const svgUrl = (text) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(text)}`;
/** A background that only CSS can draw. */
const gradient = (css, w, h) =>
  load(
    svgUrl(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><foreignObject width="100%" height="100%"><div xmlns="http://www.w3.org/1999/xhtml" style="width:${w}px;height:${h}px;background:${css.replaceAll('"', "'")}"></div></foreignObject></svg>`,
    ),
  );
/** A drawing in the page, with the colours the stylesheet gives it. */
function drawing(svg, r) {
  const copy = svg.cloneNode(true),
    from = [svg, ...svg.querySelectorAll('*')],
    to = [copy, ...copy.querySelectorAll('*')];
  from.forEach((el, i) => {
    const s = getComputedStyle(el);
    for (const k of [
      'fill',
      'stroke',
      'stroke-width',
      'stroke-dasharray',
      'stroke-dashoffset',
      'opacity',
      'font-family',
      'font-size',
      'font-weight',
      'letter-spacing',
    ])
      to[i].style.setProperty(k, s.getPropertyValue(k));
  });
  copy.setAttribute('width', r.width);
  copy.setAttribute('height', r.height);
  return load(svgUrl(new XMLSerializer().serializeToString(copy)));
}

/** Everything on the screen as a list of { z, draw(pen) }, from the back to the front. */
function read(made) {
  const list = [],
    wanted = []; // pictures that have to be made first
  const need = (key, make) => {
    if (!made.has(key)) wanted.push(make().then((im) => made.set(key, im)));
    return made.get(key);
  };
  let turn = null; // the turned element we are inside
  const add = (z, draw) => {
    const t = turn;
    list.push({
      z,
      draw(pen) {
        pen.save();
        for (const [x, y, m] of t ?? []) {
          pen.translate(x, y);
          pen.transform(...m);
          pen.translate(-x, -y);
        }
        draw(pen);
        pen.restore();
      },
    });
  };
  function box(el, s, r, z, alpha, key) {
    const round = parseFloat(s.borderTopLeftRadius) || 0,
      path = (pen, by = 0) => {
        pen.beginPath();
        pen.roundRect(r.left + by, r.top + by, r.width - by * 2, r.height - by * 2, Math.min(Math.max(0, round - by), r.width / 2, r.height / 2));
      };
    const shadow =
        s.boxShadow === 'none' ? null : /^(rgba?\([^)]*\)|color\([^)]*\)) (-?[\d.]+)px (-?[\d.]+)px (-?[\d.]+)px (-?[\d.]+)px( inset)?/.exec(s.boxShadow),
      fill = clear(s.backgroundColor) ? null : s.backgroundColor;
    if (shadow && !shadow[6] && fill)
      add(z, (pen) => {
        pen.globalAlpha = alpha;
        pen.shadowColor = shadow[1];
        [pen.shadowOffsetX, pen.shadowOffsetY, pen.shadowBlur] = [2, 3, 4].map((i) => shadow[i] * pen.dots);
        pen.fillStyle = fill;
        path(pen);
        pen.fill();
      });
    if (fill)
      add(z, (pen) => {
        pen.globalAlpha = alpha;
        pen.fillStyle = fill;
        path(pen);
        pen.fill();
      });
    if (s.backgroundImage.includes('gradient(')) {
      const w = Math.ceil(r.width),
        h = Math.ceil(r.height),
        im = need(`${key ?? ''}${s.backgroundImage}|${w}|${h}`, () => gradient(s.backgroundImage, w, h));
      if (im)
        add(z, (pen) => {
          pen.globalAlpha = alpha;
          path(pen);
          pen.clip();
          pen.drawImage(im, r.left, r.top, r.width, r.height);
        });
    }
    const edge = ['Top', 'Right', 'Bottom', 'Left'].map((k) =>
      s[`border${k}Style`] === 'none' || clear(s[`border${k}Color`]) ? 0 : parseFloat(s[`border${k}Width`]),
    );
    if (edge.every((w) => w && w === edge[0]))
      add(z, (pen) => {
        pen.globalAlpha = alpha;
        pen.strokeStyle = s.borderTopColor;
        pen.lineWidth = edge[0];
        path(pen, edge[0] / 2);
        pen.stroke();
      });
    else if (edge.some(Boolean))
      add(z, (pen) => {
        pen.globalAlpha = alpha;
        const [a, b, c, d] = edge;
        for (const [k, x, y, w, h] of [
          ['Top', r.left, r.top, r.width, a],
          ['Right', r.right - b, r.top, b, r.height],
          ['Bottom', r.left, r.bottom - c, r.width, c],
          ['Left', r.left, r.top, d, r.height],
        ]) {
          pen.fillStyle = s[`border${k}Color`];
          pen.fillRect(x, y, w, h);
        }
      });
    if (shadow?.[6] && !+shadow[4])
      add(z, (pen) => {
        pen.globalAlpha = alpha;
        pen.strokeStyle = shadow[1];
        pen.lineWidth = +shadow[5] || 1;
        path(pen, pen.lineWidth / 2);
        pen.stroke();
      });
  }
  const range = document.createRange();
  function words(node, s, z, alpha) {
    if (clear(s.color) && !parseFloat(s.webkitTextStrokeWidth)) return;
    const wide = parseFloat(s.fontStretch) || 100,
      font = `${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`,
      stretch = WIDTHS.find(([most]) => wide <= most)[1],
      space = s.letterSpacing === 'normal' ? '0px' : s.letterSpacing,
      line = parseFloat(s.webkitTextStrokeWidth) || 0,
      under = [node.parentElement, node.parentElement.parentElement].some((el) => el && getComputedStyle(el).textDecorationLine.includes('underline')),
      size = parseFloat(s.fontSize);
    for (const m of node.data.matchAll(/\S+/g)) {
      range.setStart(node, m.index);
      range.setEnd(node, m.index + m[0].length);
      const r = range.getClientRects()[0];
      if (!r || !seen(r)) continue;
      const text = s.textTransform === 'uppercase' ? m[0].toUpperCase() : m[0];
      add(z, (pen) => {
        pen.globalAlpha = alpha;
        pen.font = font;
        pen.fontStretch = stretch;
        pen.letterSpacing = space;
        pen.lineJoin = 'round';
        const y = r.top + pen.measureText('H').fontBoundingBoxAscent;
        if (line) {
          pen.strokeStyle = s.webkitTextStrokeColor;
          pen.lineWidth = line;
          pen.strokeText(text, r.left, y);
        }
        pen.fillStyle = s.color;
        pen.fillText(text, r.left, y);
        if (under) pen.fillRect(r.left, y + size * 0.16 + 2, r.width, Math.max(1, size * 0.05));
      });
    }
  }
  function walk(el, z, alpha) {
    if (el.matches('#change, #looks, .unseen, .skip, script, noscript')) return;
    const s = getComputedStyle(el);
    if (s.display === 'none' || s.visibility === 'hidden' || s.contentVisibility === 'hidden') return;
    const opaque = alpha * parseFloat(s.opacity);
    if (opaque < 0.01) return;
    if (s.position !== 'static' && s.zIndex !== 'auto') z = z || +s.zIndex;
    // turned things are measured straight, and the pen is turned instead
    const was = turn,
      m = /^matrix\(([^)]+)\)$/.exec(s.transform)?.[1].split(',').map(Number),
      lean = parseFloat(s.rotate) || 0;
    let undo = null;
    if ((m && (Math.abs(m[0] - 1) > 0.002 || Math.abs(m[1]) + Math.abs(m[2]) > 0.002 || Math.abs(m[3] - 1) > 0.002)) || lean) {
      if (!seen(el.getBoundingClientRect())) return;
      const origin = s.transformOrigin.split(' ').map(parseFloat),
        kept = [el.style.transition, el.style.transform, el.style.rotate],
        a = (lean * Math.PI) / 180;
      Object.assign(el.style, {
        transition: 'none',
        transform: 'none',
        rotate: 'none',
      });
      const r = el.getBoundingClientRect();
      const by = m ?? [1, 0, 0, 1, 0, 0];
      turn = [
        ...(was ?? []),
        [r.left + origin[0], r.top + origin[1], [Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0]],
        [r.left + origin[0], r.top + origin[1], by],
      ];
      undo = () => {
        el.style.transform = kept[1];
        el.style.rotate = kept[2];
        el.getBoundingClientRect(); // so that it jumps back instead of moving
        el.style.transition = kept[0];
      };
    }
    const r = el.getBoundingClientRect(),
      here = seen(r);
    if (here || !r.width || !r.height) {
      if (el instanceof HTMLCanvasElement) {
        if (here && !el.matches(LIVE)) add(z, (pen) => ((pen.globalAlpha = opaque), el.width && pen.drawImage(el, r.left, r.top, r.width, r.height)));
      } else if (el instanceof HTMLImageElement) {
        if (here && el.complete && el.naturalWidth) {
          const k = s.objectFit === 'cover' ? Math.max(r.width / el.naturalWidth, r.height / el.naturalHeight) : 0,
            w = k ? r.width / k : el.naturalWidth,
            h = k ? r.height / k : el.naturalHeight;
          add(
            z,
            (pen) => (
              (pen.globalAlpha = opaque),
              pen.drawImage(el, (el.naturalWidth - w) / 2, (el.naturalHeight - h) / 2, w, h, r.left, r.top, r.width, r.height)
            ),
          );
        }
      } else if (el instanceof SVGElement) {
        const im = here && need(el, () => drawing(el, r));
        if (im) add(z, (pen) => ((pen.globalAlpha = opaque), pen.drawImage(im, r.left, r.top, r.width, r.height)));
      } else {
        if (here) box(el, s, r, z, opaque);
        const b = getComputedStyle(el, '::before');
        if (here && b.content !== 'none' && b.position === 'absolute' && s.position !== 'static') {
          const [top, left, w, h] = [b.top, b.left, b.width, b.height].map(parseFloat);
          if (w && h) box(el, b, new DOMRect(r.left + el.clientLeft + left, r.top + el.clientTop + top, w, h), z, opaque * parseFloat(b.opacity));
        }
        for (const n of el.childNodes) {
          if (n.nodeType === 3 ? n.data.trim() : 0) words(n, s, z, opaque);
          else if (n.nodeType === 1) walk(n, z, opaque);
        }
        // the floor that is pulled out of the little building in the button
        if (here && el.matches('#wearing i')) {
          const a = getComputedStyle(el, '::after');
          box(el, a, new DOMRect(...[a.left, a.top, a.width, a.height].map((v, i) => parseFloat(v) + [r.left, r.top, 0, 0][i])), z, opaque);
        }
      }
    }
    turn = was;
    undo?.();
  }
  // behind everything: the colour of the page and its sky
  const all = new DOMRect(0, 0, across(), innerHeight),
    air = getComputedStyle(document.body, '::before');
  for (const el of [document.documentElement, document.body]) {
    const colour = getComputedStyle(el).backgroundColor;
    if (!clear(colour)) add(-3, (pen) => ((pen.fillStyle = colour), pen.fillRect(0, 0, across(), innerHeight)));
  }
  if (air.content !== 'none' && air.position === 'fixed') box(null, air, all, -2, 1, 'air');
  for (const el of document.body.children) walk(el, 0, 1);
  return {
    list: list.map((x, i) => ({ ...x, i })).sort((a, b) => a.z - b.z || a.i - b.i),
    wanted,
  };
}
const sheet = (d) => {
  const c = document.createElement('canvas');
  c.width = Math.round(across() * d);
  c.height = Math.round(innerHeight * d);
  const pen = c.getContext('2d');
  pen.scale(d, d);
  pen.dots = d;
  pen.textBaseline = 'alphabetic';
  return { c, pen };
};

/**
 * The page as it is now, `d` dots to a pixel. Returns { canvas, live() }: `live` puts the newest pictures of the moving
 * canvases between the parts that stand still. `redraw` makes those canvases draw, because they forget what they showed.
 */
export async function picture(d, redraw) {
  const made = new Map(),
    first = read(made);
  if (first.wanted.length) await Promise.race([Promise.all(first.wanted), new Promise((r) => setTimeout(r, 350))]);
  const { list } = first.wanted.length ? read(made) : first,
    { c, pen } = sheet(d);
  // two gaps: the sky or the world lies behind the page, the models lie between the titles and the words
  const layers = [(z) => z < -1, (z) => z >= -1 && z < 2, (z) => z >= 2].map((of) => {
    const items = list.filter((x) => of(x.z));
    if (!items.length) return null;
    const s = sheet(d);
    for (const x of items) x.draw(s.pen);
    return s.c;
  });
  const moving = (query) => {
    for (const el of document.querySelectorAll(query)) {
      const r = el.getBoundingClientRect();
      if (!el.hidden && el.width && seen(r)) pen.drawImage(el, r.left, r.top, r.width, r.height);
    }
  };
  const still = (layer) => layer && pen.drawImage(layer, 0, 0, across(), innerHeight);
  const live = () => {
    still(layers[0]);
    moving('.sky, .world');
    still(layers[1]);
    moving('#stage');
    still(layers[2]);
  };
  redraw();
  live();
  return { canvas: c, live };
}
