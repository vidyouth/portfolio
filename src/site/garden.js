// What is outside: a roof, a garden and the sky you also see through the windows.
// Flat shapes in one colour each, like the cut paper the furniture and people are made of.
import * as THREE from 'three';

const INK = '#3D1235',
  LIGHT = '#FFF4EC',
  SOFT = '#F6B3C4',
  HOT = '#F2452D',
  COOL = '#A9D3F0',
  LEAF = '#1F7F5C';

/** `width` and `height` are the size of the building, which is centred on 0, 0 and cut open at z = 0. */
export function garden(width, height) {
  const out = new THREE.Group(),
    [w, h] = [width / 2, height / 2];
  const add = (shapes, colour, z) => {
    const mesh = new THREE.Mesh(
      new THREE.ShapeGeometry(shapes, 40),
      new THREE.MeshBasicMaterial({ color: new THREE.Color().setStyle(colour, THREE.LinearSRGBColorSpace), side: THREE.DoubleSide }),
    );
    mesh.position.z = z;
    out.add(mesh);
    return mesh;
  };
  const poly = (pts) => new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  const box = (x, y, bw, bh) => poly([[x, y], [x + bw, y], [x + bw, y + bh], [x, y + bh]]);
  const disc = (x, y, r) => new THREE.Shape().absellipse(x, y, r, r, 0, Math.PI * 2);

  // Sky
  add(disc(37, 25, 7), SOFT, -40);
  const clouds = [];
  for (const [x, y, s, z] of [[-46, 19, 1.5, -26], [-15, 31, 1.1, -30], [47, 6, 1.6, -28], [-12, 10, 1, -20], [9, 9, 0.9, -18], [26, 11, 1, -22], [-22, 0, 0.8, -18], [5, 1.5, 0.7, -17], [14, -9, 0.9, -19], [-40, -1, 1.1, -24], [-9, -8, 0.8, -18], [33, -4, 1, -24]])
    clouds.push(add([disc(x - 3 * s, y, 1.5 * s), disc(x, y + 0.9 * s, 2.4 * s), disc(x + 3.2 * s, y + 0.1 * s, 1.7 * s), box(x - 3 * s, y - 1.5 * s, 6.2 * s, 2 * s)], LIGHT, z));

  // Ground
  add(new THREE.Shape().absellipse(-44, -h - 9, 46, 17, 0, Math.PI * 2), COOL, -34);
  add(new THREE.Shape().absellipse(58, -h - 9, 50, 15, 0, Math.PI * 2), COOL, -33);
  add(box(-200, -h - 60, 400, 60), LEAF, -0.02);
  add(box(-3.4, -h - 60, 6.8, 60), SOFT, -0.01);

  // Trees and bushes; further back they move more when you walk past.
  const tree = (x, r, tall, colour, z) => {
    add(box(x - 0.22, -h - 4, 0.44, tall + 4), INK, z);
    add(disc(x, -h + tall + r * 0.6, r), colour, z + 0.02);
    add(poly([[x - 0.12, -h + tall - 0.2], [x + 0.12, -h + tall - 0.2], [x, -h + tall + r * 0.8]]), INK, z + 0.04);
  };
  tree(-w - 7.5, 3.4, 7.5, LEAF, -5);
  tree(-w - 13.5, 2.5, 4.6, SOFT, -2);
  tree(-w - 22, 4.2, 9, LEAF, -9);
  tree(w + 6.5, 2.7, 5.4, SOFT, -2);
  tree(w + 13, 3.9, 9.5, LEAF, -7);
  tree(w + 22, 3, 5.6, HOT, -4);
  for (const [x, r, c] of [[-w - 3.2, 1.9, LEAF], [-w - 1, 1.2, LEAF], [w + 1.6, 1.5, LEAF], [w + 3.8, 2.1, LEAF]]) {
    add(new THREE.Shape().absarc(x, -h - 0.05, r, 0, Math.PI), c, -0.6);
    for (let i = 0; i < 3; i++) add(disc(x + (i - 1) * r * 0.5, -h + r * (i === 1 ? 0.68 : 0.36), 0.17), i % 2 ? HOT : SOFT, -0.58);
  }

  // Roof: rows of round tiles, an attic window with someone in it, a chimney.
  const eaves = h - 0.05,
    rise = 10.4;
  add(box(12.4, eaves + 3, 3.1, 8.6), LIGHT, -0.4);
  add(box(12, eaves + 11.2, 3.9, 1), INK, -0.39);
  const side = (y) => (y < rise * 0.62 ? w + 1.6 - (y / (rise * 0.62)) * 5.6 : (w - 4) * (1 - (y - rise * 0.62) / (rise * 0.38)));
  const roof = poly([[-w - 1.6, eaves], [w + 1.6, eaves], [w - 4, eaves + rise * 0.62], [0, eaves + rise], [-w + 4, eaves + rise * 0.62]]);
  add(roof, HOT, 0.004);
  const tiles = [],
    step = 1.55;
  for (let k = 1; k * step < rise; k++) {
    const y = k * step;
    for (let i = -20; i <= 20; i++) {
      const x = (i + (k % 2) / 2) * 2.2;
      if (Math.abs(x) + 1.1 > side(y) || Math.hypot(x, y - 4.2) < 4.1) continue;
      const t = new THREE.Shape().absarc(x, eaves + y, 0.98, Math.PI, Math.PI * 2);
      t.holes.push(new THREE.Path().absarc(x, eaves + y, 0.82, Math.PI, Math.PI * 2));
      tiles.push(t);
    }
  }
  add(tiles, '#C9301C', 0.006);
  add(disc(0, eaves + 4.2, 3), LIGHT, 0.008);
  add(disc(0, eaves + 4.2, 2.5), INK, 0.01);
  add(box(-3.3, eaves + 1, 6.6, 0.5), LIGHT, 0.014);
  // The cat gets everywhere.
  const c = [[-0.5, 0], [0.5, 0], [0.58, 0.3], [0.44, 0.85], [0.28, 1.15], [0.4, 1.35], [0.42, 1.95], [0.18, 1.74], [-0.02, 1.74], [-0.24, 1.95], [-0.22, 1.35], [-0.1, 1.15], [-0.38, 0.75], [-0.58, 0.3]];
  add(poly(c.map(([x, y]) => [x + 0.7, y + eaves + 1.5])), SOFT, 0.012);
  out.userData.cat = [0.7, eaves + 2.5, 0];
  /** Moves the clouds to where they are after `t` seconds. They swing slowly, so that no window is ever left without one. */
  out.userData.drift = (t) => clouds.forEach((c, i) => (c.position.x = Math.sin(t / (17 + (i % 4) * 3) + i * 1.7) * 2.6));
  return out;
}
