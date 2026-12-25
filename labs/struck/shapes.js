// The site's own building, one of its models and the letters of the name, as plain y-up geometry every look can dress.
import * as THREE from 'three';
import letters from './data/letters.json';

export const ORDER = ['referrai', 'rectifyclip', 'logpulse', 'vuln-triage', 'intentbridge', 'floorplan-rlvr', 'quill', 'hackforge'];
const TINT = { terracotta: 0, paper: 1, ink: 2, stone: 3, sand: 4 };
export const FLOOR = 0.44; // how tall a model stands as a floor of the building

/** Adds `soft`, the average direction at each corner, so that fur and petals cover the edges too. */
function soften(geo) {
  const p = geo.attributes.position, n = geo.attributes.normal, sums = new Map();
  const key = (i) => `${Math.round(p.getX(i) * 400)},${Math.round(p.getY(i) * 400)},${Math.round(p.getZ(i) * 400)}`;
  const seen = new Set();
  for (let i = 0; i < p.count; i++) {
    const k = key(i), dir = `${k}|${n.getX(i).toFixed(1)},${n.getY(i).toFixed(1)},${n.getZ(i).toFixed(1)}`;
    if (!sums.has(k)) sums.set(k, new THREE.Vector3());
    if (!seen.has(dir)) { seen.add(dir); sums.get(k).add(new THREE.Vector3().fromBufferAttribute(n, i)); }
  }
  const out = new Float32Array(p.count * 3), v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.copy(sums.get(key(i))); if (v.lengthSq() < 0.01) v.fromBufferAttribute(n, i); v.normalize().toArray(out, i * 3); }
  geo.setAttribute('soft', new THREE.BufferAttribute(out, 3));
  return geo;
}

export function readModels(buffer) {
  const start = 4 + new DataView(buffer).getUint32(0, true);
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, start - 4)));
  /** Corners of one model: x right, y up, z towards you. `flat` squeezes it into a floor. */
  const corners = (slug, flat, lift, floor) => {
    const m = head[slug], at = start + m.at, out = [];
    const s16 = new Int16Array(buffer, at, m.verts * 8), s8 = new Int8Array(buffer, at, m.verts * 16), u16 = new Uint16Array(buffer, at, m.verts * 8), idx = new Uint16Array(buffer, at + m.verts * 16, m.indices);
    for (const [colour, first, count] of m.groups) for (let k = first; k < first + count; k++) {
      const i = idx[k], q = 4 / 32767, tint = colour === 'terracotta' && slug === 'intentbridge' ? TINT.paper : TINT[colour];
      const n = new THREE.Vector3(s8[i * 16 + 8], s8[i * 16 + 10] / flat, -s8[i * 16 + 9]).normalize();
      out.push([s16[i * 8] * q, s16[i * 8 + 2] * q * flat + lift, -s16[i * 8 + 1] * q, n.x, n.y, n.z, u16[i * 8 + 6] / 65535, u16[i * 8 + 7] / 65535, tint, floor]);
    }
    return { out, height: m.height * flat };
  };
  const make = (rows, shift) => {
    const g = new THREE.BufferGeometry(), pick = (a, n) => new THREE.BufferAttribute(new Float32Array(rows.flatMap((r) => r.slice(a, a + n))), n);
    g.setAttribute('position', pick(0, 3)); g.setAttribute('normal', pick(3, 3)); g.setAttribute('uv', pick(6, 2)); g.setAttribute('tint', pick(8, 1)); g.setAttribute('floor', pick(9, 1));
    g.translate(0, shift, 0);
    return soften(g);
  };
  let y = 0, all = [];
  [...ORDER].reverse().forEach((slug, i) => { const { out, height } = corners(slug, FLOOR, y, ORDER.length - 1 - i); all = all.concat(out); y += height + 0.02; });
  const one = corners('referrai', 1, 0, 0);
  return { tower: make(all, -y / 2), tall: y, model: make(one.out, -one.height / 2) };
}

const LETTERS = [...'VIDYUTH'];
/** The flat outline of each letter. */
export const outlines = (font = letters) => LETTERS.map((ch) => {
  const path = new THREE.ShapePath();
  for (const [op, ...a] of font[ch].p) {
    if (op === 'moveTo') path.moveTo(...a);
    else if (op === 'lineTo') path.lineTo(...a);
    else if (op === 'curveTo') path.bezierCurveTo(...a);
    else if (op === 'qCurveTo') {
      // a run of bends: halfway between two of them the curve touches the outline
      for (let i = 0; i < a.length - 2; i += 2) { const end = i === a.length - 4; path.quadraticCurveTo(a[i], a[i + 1], end ? a[i + 2] : (a[i] + a[i + 2]) / 2, end ? a[i + 3] : (a[i + 1] + a[i + 3]) / 2); }
    }
  }
  // the ring inside the D is a hole
  const [outer, ...holes] = path.subPaths.map((s) => s.getPoints(14)).sort((a, b) => Math.abs(THREE.ShapeUtils.area(b)) - Math.abs(THREE.ShapeUtils.area(a)));
  return { outer, holes, w: font[ch].w };
});
export function readLetters({ depth = 0.26, bevel = 0.035, segments = 3, font } = {}) {
  return outlines(font).map(({ outer, holes, w }, i) => {
    const shape = new THREE.Shape(outer);
    shape.holes = holes.map((s) => new THREE.Path(s));
    let g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: segments, curveSegments: 10 });
    g.translate(-w / 2, -0.5, -depth / 2);
    if (g.index) g = g.toNonIndexed();
    const fill = (v) => new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(v), 1);
    g.setAttribute('tint', fill(0)); g.setAttribute('floor', fill(i));
    g.clearGroups();
    return Object.assign(soften(g), { w });
  });
}
/** Places letters side by side. Returns [x, scale] for each. */
export function row(geos, width, height = Infinity, tight = 0.93) {
  const sum = geos.reduce((a, g) => a + g.w * tight, 0), s = Math.min(width / sum, height);
  let x = (-sum * s) / 2;
  return geos.map((g) => { const w = g.w * tight * s; x += w; return [x - w / 2, s]; });
}
