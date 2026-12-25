// The calm site: paper, ink and terracotta, lit like a model near a window.
import * as THREE from 'three';
export default function calm({ light }) {
  const scene = new THREE.Scene(), bg = new THREE.Color(), day = new THREE.Color('#f1eee7'), warm = new THREE.Color('#b94b32'), dark = new THREE.Color('#4a4a4c');
  scene.background = bg;
  const sky = new THREE.HemisphereLight('#fffdfa', '#dcc3aa', 1.3), sun = new THREE.DirectionalLight('#fff3e4', 2.35);
  sun.position.set(-4.6, 6.4, 11);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 5; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.012;
  Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 6, bottom: -6, near: 1, far: 40 });
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(60, 30), new THREE.ShadowMaterial({ opacity: 0.27 }));
  wall.position.z = -1.9; wall.receiveShadow = true;
  scene.add(sky, sun, wall);
  const COLOURS = ['#b94b32', '#f1eee7', '#2b2b28', '#a7a69b', '#d8d0c1'].map((c) => new THREE.Color(c));
  const ink = new THREE.MeshBasicMaterial({ color: '#20201e' }), base = new THREE.Color('#20201e');
  return {
    scene, letterDepth: 0.02,
    dress(geo, kind) {
      if (kind === 'letter') return new THREE.Mesh(geo, ink);
      const n = geo.attributes.tint.count, c = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) COLOURS[geo.attributes.tint.getX(i)].toArray(c, i * 3);
      const g = geo.clone(); g.setAttribute('color', new THREE.BufferAttribute(c, 3));
      const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ roughness: 0.9, map: light, vertexColors: true }));
      m.castShadow = m.receiveShadow = true;
      return m;
    },
    /** `dim` runs 0 to 1 as the sky darkens before a strike, `s` is how far down the page you are. */
    update({ dim, s }) {
      bg.copy(day).lerp(warm, s).lerp(dark, dim * 0.72);
      sky.intensity = 1.3 * (1 - dim * 0.75); sun.intensity = 2.35 * (1 - dim * 0.85);
      ink.color.copy(base);
    },
  };
}
