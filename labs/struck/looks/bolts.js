// Real forked lightning, as ribbons that always face you.
import * as THREE from 'three';
import { GLOW, free, mat } from './common';
/** A jagged path between two points, split in half again and again. Returns [x, y, z, x, y, z, ...] */
export function path(a, b, rough = 0.32, steps = 6, random = Math.random) {
  let p = [a, b];
  for (let k = 0, size = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) * rough; k < steps; k++, size *= 0.53) p = p.flatMap((q, i) => (i ? [p[i - 1].map((v, n) => (v + q[n]) / 2 + (random() - 0.5) * size), q] : [q]));
  return p;
}
export function fork(a, b, { rough = 0.32, arms = 6, width = 1, steps = 7 } = {}) {
  const main = path(a, b, rough, steps), out = [{ p: main, w: width }], len = Math.hypot(...a.map((v, i) => v - b[i]));
  for (let i = 0; i < arms; i++) {
    const s = main[Math.floor((0.1 + Math.random() * 0.75) * main.length)], l = len * (0.12 + Math.random() * 0.3), side = Math.random() < 0.5 ? -1 : 1, down = b.map((v, n) => (v - a[n]) / len);
    const e = [s[0] + (down[0] + side * (0.5 + Math.random() * 0.6)) * l, s[1] + down[1] * l + (Math.random() - 0.5) * l * 0.5, s[2] + (Math.random() - 0.5) * l];
    const arm = path(s, e, rough, steps - 2); out.push({ p: arm, w: width * 0.42 });
    if (Math.random() < 0.6) { const q = arm[arm.length >> 1]; out.push({ p: path(q, [q[0] + side * l * 0.35, q[1] + down[1] * l * 0.5, q[2]], rough, steps - 3), w: width * 0.2 }); }
  }
  return out;
}
/** One object that draws many ribbons. `show([{p, w, glow}])` replaces them all. */
export function ribbons(max, colour) {
  const g = new THREE.BufferGeometry(), at = new Float32Array(max * 12), to = new Float32Array(max * 12), k = new Float32Array(max * 12), ix = new Uint32Array(max * 6);
  for (let i = 0; i < max; i++) ix.set([0, 1, 2, 2, 1, 3].map((n) => n + i * 4), i * 6);
  g.setAttribute('position', new THREE.BufferAttribute(at, 3)); g.setAttribute('to', new THREE.BufferAttribute(to, 3)); g.setAttribute('k', new THREE.BufferAttribute(k, 3)); g.setIndex(new THREE.BufferAttribute(ix, 1));
  const m = free(new THREE.Mesh(g, mat(`attribute vec3 to,k;uniform vec2 res;varying vec2 vK;void main(){vec4 a=projectionMatrix*viewMatrix*vec4(position,1.),b=projectionMatrix*viewMatrix*vec4(to,1.);vec2 d=(b.xy/b.w-a.xy/a.w)*res;d=normalize(d+1e-5);float w=max(1.6,abs(k.y)*res.y*.011);a.xy+=(vec2(-d.y,d.x)*sign(k.y)+d*k.x)*w/res*a.w;vK=vec2(sign(k.y),k.z);gl_Position=a;}`, 'varying vec2 vK;uniform vec3 tone;void main(){float d=abs(vK.x);gl_FragColor=vec4((tone*pow(1.-d,2.)*1.1+vec3(1.)*smoothstep(.42,.12,d)*2.6)*vK.y,1.);}', { tone: { value: new THREE.Color(colour) } }, { ...GLOW, side: THREE.DoubleSide })), 12);
  m.show = (list) => {
    let n = 0;
    for (const { p, w, glow = 1 } of list) for (let i = 1; i < p.length && n < max; i++, n++) {
      const a = p[i - 1], b = p[i], taper = w * (1 - (i / p.length) * 0.45);
      for (let c = 0; c < 4; c++) { const end = c > 1, o = (n * 4 + c) * 3; at.set(end ? b : a, o); to.set(end ? b.map((v, q) => v * 2 - a[q]) : b, o); k.set([end ? 0.25 : -0.25, (c % 2 ? 1 : -1) * taper, glow], o); }
    }
    g.setDrawRange(0, n * 6); for (const x of ['position', 'to', 'k']) g.attributes[x].needsUpdate = true;
  };
  m.show([]);
  return m;
}
