// Tesla: the bolt never leaves. Live arcs jump between the letters, climb the building and reach for your cursor.
import * as THREE from 'three';
import { fork, path, ribbons } from './bolts';
import { GLOW, IN, PASS, backdrop, beside, edges, free, mat, phone } from './common';
export default function tesla() {
  const scene = new THREE.Scene(), spots = { value: Array.from({ length: 6 }, () => new THREE.Vector4()) };
  scene.add(backdrop('vec2 p=(uv-.5)*vec2(asp,1.);c=mix(vec3(.004,.006,.02),vec3(.001,.001,.004),smoothstep(0.,.9,length(p)));vec2 m=(uv-.5)*vec2(asp,1.)*6.3-mouse.xy;c+=vec3(.05,.09,.34)*exp(-dot(m,m)*.35)*.22;'));
  const steel = mat(PASS, `${IN}uniform vec4 spots[6];uniform float time,age;void main(){vec3 v=normalize(cameraPosition-vW),n=normalize(vN);if(dot(n,v)<0.)n=-n;float f=pow(1.-max(dot(n,v),0.),3.);
 vec3 c=vec3(.004,.005,.010)+vec3(.03,.06,.22)*f;for(int i=0;i<6;i++){vec3 L=spots[i].xyz-vW;float r=length(L);L/=r;float a=spots[i].w/(.25+r*r);c+=a*(vec3(.10,.20,.75)*max(0.,dot(n,L))*.55+vec3(.6,.75,1.)*pow(max(0.,dot(n,normalize(L+v))),40.)*1.5);}
 c+=vec3(1.2,1.4,1.9)*exp(-max(0.,age)*2.4)*(.15+f);gl_FragColor=vec4(c,1.);}`, { spots }, { side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  // current running along every edge
  const live = mat('attribute float along;varying float vA;varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vA=along;gl_Position=projectionMatrix*viewMatrix*w;}', `varying float vA;varying vec3 vW;uniform float time,age;uniform vec3 mouse;void main(){float a=vn(vec2(vA*2.2-time*2.6,floor(time*9.)*.37));float run=pow(a,5.)*3.4;vec2 d=vW.xy-mouse.xy;float near=exp(-dot(d,d)*.8);gl_FragColor=vec4(mix(vec3(.10,.20,1.),vec3(.8,.9,1.),clamp(run,0.,1.))*(.13+run+near*.7+exp(-max(0.,age-.1)*2.)*2.),1.);}`, {}, GLOW);
  const arcs = ribbons(2600, '#3f5bff'); scene.add(arcs);
  const jumps = Array.from({ length: 5 }, () => ({ t: 9, life: 0 })); let last = 0, beat = 0, reach = [], n = 0;
  return {
    scene, bloom: 1.0, camera: { fov: 30 }, letterShape: { depth: 0.22, bevel: 0 },
    dress(geo) {
      const L = edges(geo, 30, 0.02), p = new Float32Array(L.length * 6), a = new Float32Array(L.length * 2);
      L.forEach((e, i) => { p.set(e, i * 6); a.set([e[0] * 1.3 + e[1] * 2.1 + e[2] * 1.7, e[3] * 1.3 + e[4] * 2.1 + e[5] * 1.7], i * 2); });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('along', new THREE.BufferAttribute(a, 1));
      return new THREE.Group().add(free(new THREE.Mesh(geo, steel)), free(new THREE.LineSegments(g, live)));
    },
    update({ clock, s, parts, point, still }) {
      const dt = Math.min(0.1, Math.max(0, clock - last)); last = clock;
      const tw = parts.tower, tip = (i, up = 0.5) => { const l = parts.letters[i]; return [l.position.x + (Math.random() - 0.5) * 0.5 * l.scale.x, l.position.y + up * l.scale.x, l.position.z + 0.12 * l.scale.x]; }, side = () => { const a = Math.random() * 6.28; return [tw.position.x + Math.cos(a) * tw.scale.x * 1.1, tw.position.y + (Math.random() - 0.5) * 3.2 * tw.scale.x, tw.position.z + Math.abs(Math.sin(a)) * tw.scale.x]; };
      const box = parts.model, corner = () => [box.position.x + (Math.random() - 0.5) * 2.4 * box.scale.x, box.position.y + (Math.random() - 0.5) * 1.5 * box.scale.x, box.position.z + 0.8];
      for (const j of jumps) {
        j.t += dt;
        if (j.t > j.life || still) { const i = n++ % 7; Object.assign(j, { t: 0, life: 0.35 + Math.random() * 0.9, a: s > 0.5 ? corner() : n % 3 ? tip(i) : side(), b: s > 0.5 ? corner() : n % 3 ? tip((i + 1 + (n % 2)) % 7, Math.random() - 0.3) : side() }); j.p = null; }
      }
      beat -= dt;
      if (beat <= 0 || still) {
        beat = 0.055;
        for (const j of jumps) { const lift = [(j.a[0] + j.b[0]) / 2, Math.max(j.a[1], j.b[1]) + 0.35 + j.t * 0.9, (j.a[2] + j.b[2]) / 2 + 0.2]; j.p = [...path(j.a, lift, 0.24, 5), ...path(lift, j.b, 0.24, 5).slice(1)]; }
        // the nearest three things reach for you
        const m = [point.x, point.y, 1.2], from = s > 0.5 ? [corner(), corner(), corner()] : [...Array(7)].map((_, i) => tip(i, m[1] > parts.letters[i].position.y ? 0.5 : -0.5)).concat([side(), side(), side()]);
        reach = from.map((p) => [Math.hypot(p[0] - m[0], p[1] - m[1]), p]).sort((a, b) => a[0] - b[0]).slice(0, 3).filter(([d]) => d < 4.5).flatMap(([d, p], i) => fork(p, m, { arms: 3, width: 1.05 - i * 0.25, rough: 0.26, steps: 6 }));
      }
      arcs.show([...reach, ...jumps.filter((j) => j.p).map((j) => ({ p: j.p, w: 0.62, glow: 0.9 * Math.min(1, (j.life - j.t) * 6) }))]);
      jumps.forEach((j, i) => { const c = j.p?.[j.p.length >> 1]; if (c) spots.value[i].set(c[0], c[1], c[2] + 0.4, 0.8); });
      spots.value[5].set(point.x, point.y, 1.4, reach.length ? 1.5 : 0);
    },
    poses(o) {
      if (!o.wide) return phone(o, 0.3);
      const { W, V, rows } = o, r = rows.one(W * 0.96, V * 0.5, 1.02);
      return { letters: r.map(([x, s], i) => ({ p: [x, -V * 0.07 + [0.1, -0.12, 0.14, -0.08, 0.1, -0.14, 0.08][i], -0.3], r: [0, (i - 3) * -0.07, 0], s })), tower: { p: [W * 0.135, V * 0.09, 1], r: [0.4, 0.785, 0], s: 0.92, spin: 0.35 }, model: beside(W, 0.3, 1.9) };
    },
  };
}
