// Tesla: the bolt never leaves. Live arcs jump between the letters, climb the building and reach for your cursor.
import * as THREE from 'three';
import { fork, path, ribbons } from './bolts';
import { GLOW, edges, free, mat } from './kit';
import { row, twoRows } from './shapes';

export default function tesla() {
  const scene = new THREE.Scene(),
    spots = { value: Array.from({ length: 6 }, () => new THREE.Vector4()) }; // the light of the arcs
  const steel = mat(
    'varying vec3 vN,vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=facing(normal);gl_Position=projectionMatrix*viewMatrix*w;}',
    `varying vec3 vN,vW;uniform vec4 spots[6];uniform float age;void main(){vec3 v=normalize(cameraPosition-vW),n=normalize(vN);if(dot(n,v)<0.)n=-n;float f=pow(1.-max(dot(n,v),0.),3.);
 vec3 c=vec3(.004,.005,.010)+vec3(.03,.06,.22)*f;for(int i=0;i<6;i++){vec3 L=spots[i].xyz-vW;float r=length(L);L/=r;float a=spots[i].w/(.25+r*r);c+=a*(vec3(.10,.20,.75)*max(0.,dot(n,L))*.55+vec3(.6,.75,1.)*pow(max(0.,dot(n,normalize(L+v))),40.)*1.5);}
 c+=vec3(1.2,1.4,1.9)*exp(-max(0.,age)*2.4)*(.15+f);gl_FragColor=vec4(c,1.);}`,
    { spots },
    { side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 },
  );
  // current running along every edge, dimmer in a small thing, where the edges lie close together
  const live = mat(
    'attribute float along;varying float vA,vS;varying vec3 vW;void main(){vS=clamp(length(modelMatrix[0].xyz)/1.1,.2,1.);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vA=along;gl_Position=projectionMatrix*viewMatrix*w;}',
    `varying float vA,vS;varying vec3 vW;uniform float time,age;uniform vec3 mouse;void main(){float a=vn(vec2(vA*2.2-time*2.6,floor(time*9.)*.37));float run=pow(a,5.)*3.4;vec2 d=vW.xy-mouse.xy;float near=exp(-dot(d,d)*.8);
 gl_FragColor=vec4(mix(vec3(.10,.20,1.),vec3(.8,.9,1.),clamp(run,0.,1.))*(.13+run+near*.7+exp(-max(0.,age-.1)*2.)*2.)*vS,1.);}`,
    {},
    GLOW,
  );
  const arcs = ribbons(2600, '#3f5bff');
  scene.add(arcs);
  const jumps = Array.from({ length: 5 }, () => ({ t: 9, life: 0 }));
  let beat = 0,
    reach = [],
    n = 0,
    drawn = false;
  return {
    scene,
    bloom: 1,
    fov: 30,
    letter: { depth: 0.22, bevel: 0 },
    back: 1.45, // the building stands behind the name, so that every letter can be read
    spin: 0.3,
    dress(geo) {
      const L = edges(geo, 30, 0.02),
        p = new Float32Array(L.length * 6),
        a = new Float32Array(L.length * 2);
      L.forEach((e, i) => {
        p.set(e, i * 6);
        a.set([e[0] * 1.3 + e[1] * 2.1 + e[2] * 1.7, e[3] * 1.3 + e[4] * 2.1 + e[5] * 1.7], i * 2);
      });
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(p, 3));
      g.setAttribute('along', new THREE.BufferAttribute(a, 1));
      return new THREE.Group().add(free(new THREE.Mesh(geo, steel)), free(new THREE.LineSegments(g, live)));
    },
    name: ({ W, V, wide, shapes }) =>
      wide
        ? row(shapes, W * 0.95, V * 0.44, 1.02).map(([x, s], i) => ({ p: [x, -V * 0.02 + [0.1, -0.12, 0.14, -0.08, 0.1, -0.14, 0.08][i], 0], r: [0, (i - 3) * -0.07, 0], s }))
        : twoRows(shapes, W, W * 0.25).map(([x, y, s]) => ({ p: [x, y - V * 0.33, 0.2], r: [0, 0, 0], s })),
    update({ dt, W, letters, stands, point, still, mode }) {
      const lamp = Math.min(1, Math.max(0.5, W / 7)) * (mode === 'building' && !letters.length ? 0.45 : 1); // a small thing is lit from nearer by
      if (still && drawn === mode) return;
      drawn = mode;
      const tip = (l, up = 0.5) => [l.position.x + (Math.random() - 0.5) * 0.5 * l.scale.x, l.position.y + up * l.scale.x, l.position.z + 0.12 * l.scale.x];
      // a place on the rim of one model
      const rim = (o = stands[Math.floor(Math.random() * stands.length)]) => {
        const a = Math.random() < 0.5,
          s = () => (Math.random() < 0.5 ? -1.15 : 1.15),
          f = (Math.random() - 0.5) * 2.3;
        return new THREE.Vector3(a ? s() : f, a ? f : s(), Math.random() * o.height).applyMatrix4(o.g.matrixWorld).toArray();
      };
      if (!letters.length && !stands.length) return arcs.show([]);
      for (const j of jumps) {
        j.t += dt;
        if (j.t <= j.life && j.mode === mode && !still) continue;
        const i = n++ % 7,
          names = letters.length && (n % 3 || !stands.length),
          one = mode === 'building' ? undefined : stands[0];
        Object.assign(j, { t: 0, life: 0.35 + Math.random() * 0.9, mode, a: names ? tip(letters[i]) : rim(one), b: names ? tip(letters[(i + 1 + (n % 2)) % 7], Math.random() - 0.3) : rim(one) });
        j.p = null;
        if (still) beat = 0;
      }
      beat -= dt;
      if (beat <= 0) {
        beat = 0.055;
        for (const j of jumps) {
          const lift = [(j.a[0] + j.b[0]) / 2, Math.max(j.a[1], j.b[1]) + 0.35 + j.t * 0.9, (j.a[2] + j.b[2]) / 2 + 0.2];
          j.p = [...path(j.a, lift, 0.24, 5), ...path(lift, j.b, 0.24, 5).slice(1)];
        }
        // the nearest three things reach for you
        const m = [point.x, point.y, 1.2],
          from = [...letters.map((l) => tip(l, m[1] > l.position.y ? 0.5 : -0.5)), ...(letters.length ? [] : stands.length ? [rim(), rim(), rim()] : [])];
        reach = from
          .map((p) => [Math.hypot(p[0] - m[0], p[1] - m[1]), p])
          .sort((a, b) => a[0] - b[0])
          .slice(0, 3)
          .filter(([d]) => d < 40) // wherever your hand is on the screen
          .flatMap(([d, p], i) =>
            fork(p, m, {
              arms: 3,
              width: 1.05 - i * 0.25,
              rough: 0.12 + 0.14 * Math.min(1, 2.2 / d),
              steps: d > 3 ? 7 : 6,
            }),
          );
      }
      arcs.show([...reach, ...jumps.filter((j) => j.p).map((j) => ({ p: j.p, w: 0.62, glow: 0.9 * Math.min(1, (j.life - j.t) * 6) }))]);
      jumps.forEach((j, i) => {
        const c = j.p?.[j.p.length >> 1];
        if (c) spots.value[i].set(c[0], c[1], c[2] + 0.4, 0.8 * lamp);
      });
      spots.value[5].set(point.x, point.y, 1.4, reach.length ? 1.5 * lamp : 0);
    },
  };
}
