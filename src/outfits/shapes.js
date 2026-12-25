// The project models and the letters of the name, as plain shapes that an outfit can dress.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import font from './letters.json';

const TINTS = ['terracotta', 'paper', 'ink', 'stone', 'sand'];
/** A model of the site at its full size: x and y along its base, z up. `tint` is the colour of each corner, as its place in TINTS. */
export function modelShape(mesh) {
  const from = mesh.geometry.toNonIndexed(),
    g = new THREE.BufferGeometry();
  for (const name of ['position', 'normal']) {
    const a = from.attributes[name],
      out = new Float32Array(a.count * 3),
      k = name === 'position' ? 4 : 1; // positions are stored as a quarter of their size
    for (let i = 0; i < a.count; i++) out.set([a.getX(i) * k, a.getY(i) * k, a.getZ(i) * k], i * 3);
    g.setAttribute(name, new THREE.BufferAttribute(out, 3));
  }
  const tint = new Float32Array(from.attributes.position.count);
  mesh.geometry.groups.forEach(({ start, count }, i) => tint.fill(TINTS.indexOf(mesh.userData.colours[i]), start, start + count));
  g.setAttribute('tint', new THREE.BufferAttribute(tint, 1));
  return g;
}

/** The same with y up. */
export function standing(mesh) {
  const g = modelShape(mesh);
  g.rotateX(-Math.PI / 2);
  g.computeBoundingBox();
  g.height = g.boundingBox.max.y;
  return g;
}

/** The outline of every letter of the name, one unit tall: the ring round it, and the holes in it. */
export function outlines(word) {
  return [...word].map((ch) => {
    const path = new THREE.ShapePath(),
      { p, w } = font[ch];
    for (const [op, ...a] of p) {
      if (op === 'moveTo') path.moveTo(...a);
      else if (op === 'lineTo') path.lineTo(...a);
      else if (op === 'curveTo') path.bezierCurveTo(...a);
    }
    // the ring inside the D is a hole
    const [outer, ...holes] = path.subPaths.map((s) => s.getPoints(14)).sort((a, b) => Math.abs(THREE.ShapeUtils.area(b)) - Math.abs(THREE.ShapeUtils.area(a)));
    return { outer, holes, w };
  });
}

/** The letters of the name, one unit tall. `font` holds the outlines of a bold Helvetica. */
export function letterShapes(word, { depth = 0.26, bevel = 0.035, segments = 3 } = {}) {
  return outlines(word).map(({ outer, holes, w }) => {
    const shape = new THREE.Shape(outer);
    shape.holes = holes.map((s) => new THREE.Path(s));
    let g = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: bevel > 0,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelOffset: -bevel,
      bevelSegments: segments,
    });
    g.translate(-w / 2, -0.5, -depth / 2);
    if (g.index) g = g.toNonIndexed();
    g.clearGroups();
    g.deleteAttribute('uv');
    return Object.assign(g, { w });
  });
}
/** Letters side by side, as wide as `width` and no taller than `height`: [x, scale] for each. */
export function row(shapes, width, height = Infinity, tight = 0.93) {
  const sum = shapes.reduce((a, g) => a + g.w * tight, 0),
    s = Math.min(width / sum, height);
  let x = (-sum * s) / 2;
  return shapes.map((g) => {
    const w = g.w * tight * s;
    x += w;
    return [x - w / 2, s];
  });
}
/** VID over YUTH, for a phone: [x, y, scale] for each. */
export function twoRows(shapes, W, height, gap = 0.95) {
  const a = shapes.slice(0, 3),
    b = shapes.slice(3),
    s = Math.min(height, (W * 0.95) / (b.reduce((n, g) => n + g.w, 0) * gap));
  return [...row(a, 99, s, gap).map(([x]) => [x, s * 0.53, s]), ...row(b, 99, s, gap).map(([x]) => [x, -s * 0.53, s])];
}

/** All the models as the floors of one building, y up, standing on y = 0. `flat` is how tall a floor is beside a whole model. */
export function tower(meshes, flat = 0.44) {
  let y = 0;
  const floors = meshes.toReversed().map((mesh) => {
    const g = standing(mesh),
      n = g.attributes.normal,
      v = new THREE.Vector3();
    g.scale(1, flat, 1);
    for (let i = 0; i < n.count; i++) {
      v.fromBufferAttribute(n, i).normalize();
      n.setXYZ(i, v.x, v.y, v.z);
    }
    g.translate(0, y, 0);
    y += g.height * flat + 0.02;
    return g;
  });
  return Object.assign(mergeGeometries(floors), { height: y });
}
/** The outline of a capital, one unit tall and standing on y = 0. `letter` is one of outlines.json. */
export function capital({ r, w }) {
  const { area } = THREE.ShapeUtils,
    rings = r
      .map((a) => Array.from({ length: a.length / 2 }, (_, i) => new THREE.Vector2(a[i * 2] * w, 1 - a[i * 2 + 1])))
      .sort((a, b) => Math.abs(area(b)) - Math.abs(area(a)));
  // a ring drawn the same way round as the biggest is another solid part, like the leg of the R; the others are holes
  const solid = (ring) => area(ring) > 0 === area(rings[0]) > 0,
    shape = rings.filter(solid).map((ring) => new THREE.Shape(ring));
  shape[0].holes = rings.filter((ring) => !solid(ring)).map((ring) => new THREE.Path(ring));
  return { shape, rings, w };
}
