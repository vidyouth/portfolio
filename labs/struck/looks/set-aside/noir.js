// Noir: the colour is gone. One hard light swings in through the blinds and throws the name across the wall.
import * as THREE from 'three';
import { beside, free, phone } from '../common';
function blinds() {
  const c = document.createElement('canvas'); c.width = c.height = 1024;
  const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 1024, 1024); x.filter = 'blur(2px)'; x.fillStyle = '#fff';
  for (let i = 0; i < 17; i++) x.fillRect(110, 95 + i * 50, 804, 31);
  x.fillStyle = '#000'; for (const X of [370, 640]) x.fillRect(X, 0, 20, 1024);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export default function noir({ light }) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#060606');
  const plaster = new THREE.MeshStandardMaterial({ color: '#e9e4da', roughness: 0.75, map: light }), stone = new THREE.MeshStandardMaterial({ color: '#efeae0', roughness: 0.65 });
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(60, 30), new THREE.MeshStandardMaterial({ color: '#a8a39a', roughness: 1 })); wall.position.z = -1.5; wall.receiveShadow = true;
  const lamp = new THREE.SpotLight('#fff1da', 5.2, 0, 0.42, 0.25, 0); lamp.map = blinds(); lamp.castShadow = true; lamp.shadow.mapSize.set(2048, 2048); lamp.shadow.radius = 2.2; lamp.shadow.bias = -0.0008; lamp.shadow.normalBias = 0.01; lamp.shadow.camera.near = 3; lamp.shadow.camera.far = 40;
  const back = new THREE.DirectionalLight('#6f86b5', 0.5); back.position.set(9, 4, 3);
  scene.add(wall, lamp, lamp.target, back, new THREE.HemisphereLight('#8a93a8', '#1a1612', 0.13));
  const out = (x) => 1 - (1 - Math.min(1, Math.max(0, x))) ** 3;
  return {
    scene, bloom: 0.12, grain: 0.075, camera: { fov: 24 }, letterShape: { depth: 0.42, bevel: 0.008 },
    dress(geo, kind) { const m = free(new THREE.Mesh(geo, kind === 'letter' ? stone : plaster)); m.castShadow = m.receiveShadow = true; return m; },
    update({ age, clock, mouse, W }) {
      const k = out((age - 0.15) / 2), wide = W > 6, sway = Math.sin(clock * 0.25) * 0.5;
      lamp.position.set(-W * 0.75 - 2 + (1 - k) * -4 + sway + mouse.x * 0.35, 3.6 + mouse.y * 0.35, 9.5);
      lamp.target.position.set((wide ? 0.6 : 0.3) - (1 - k) * 16, -0.15, -1); lamp.angle = wide ? 0.4 : 0.36; lamp.intensity = 5.2 * out(age * 3);
    },
    poses(o) {
      if (!o.wide) return phone(o, 0.25);
      const { W, V, rows } = o, r = rows.one(W * 0.93, V * 0.5, 1);
      return { letters: r.map(([x, s], i) => ({ p: [x - 0.1, -V * 0.085 + (i % 2) * 0.0, 0.1], r: [0, 0.16, 0], s })), tower: { p: [W * 0.1, V * 0.16, 0.7], r: [0.3, 0.785, 0], s: 0.82, spin: 0.2 }, model: beside(W, 0.2, 1.75) };
    },
  };
}
