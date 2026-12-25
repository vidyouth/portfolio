// Stardust: its arrival blows the building into light, and the light remembers its shape.
import * as THREE from 'three';
import { MeshSurfaceSampler } from 'three/examples/jsm/math/MeshSurfaceSampler.js';
import { GLOW, edges, free, mat } from './kit';
import { row, twoRows } from './shapes';

const GRAINS = 44000; // in one model at its full size. As a floor of the building it shows fewer

export default function stardust() {
  const scene = new THREE.Scene();
  const spark = mat(
    `attribute vec3 nor;attribute vec4 rnd;uniform float age,time;uniform vec3 hit,mouse;uniform vec2 res;varying vec3 vC;
vec3 curl(vec3 p){return vec3(vn3(p)-.5,vn3(p+31.)-.5,vn3(p+67.)-.5)*2.;}
void main(){vec3 w=(modelMatrix*vec4(position,1.)).xyz;float line=step(1.5,length(nor));vec3 n=line>.5?normalize(nor):facing(nor);
 float t=max(0.,age-distance(w,hit)*.05);
 // out in a burst, then home, each in its own time
 float home=smoothstep(.25+rnd.x*.5,1.5+rnd.y*1.6,t);float out_=(1.-exp(-t*7.))*(1.-home);
 vec3 dir=normalize(w-hit+(rnd.xyz-.5)*2.2);w+=dir*out_*(1.2+rnd.w*rnd.w*5.5);w+=curl(w*.9+time*.2)*out_*1.6;
 // a few never settle: they drift off and are replaced
 float loose=step(.86,rnd.w);float life=fract(time*.07+rnd.x);w+=loose*home*(curl(vec3(w*.7+time*.05))*1.3+vec3(.6,.75,.3))*life*life*2.2;
 // and they make way for the pointer
 vec2 d=w.xy-mouse.xy;float r=length(d);float push=exp(-r*r*1.8)*mouse.z;w.xy+=normalize(d+.001)*push*.75*(.4+rnd.z);w.z+=push*rnd.y;
 w+=(rnd.xyz-.5)*.009;vec4 e=viewMatrix*vec4(w,1.);gl_Position=projectionMatrix*e;
 vec3 v=normalize(cameraPosition-w);float face=dot(n,v),lit=.12+.88*max(0.,dot(n,normalize(vec3(-.5,.6,.6))));
 float tw=.7+.3*sin(time*(1.+rnd.x*3.)+rnd.y*40.);
 vec3 c=mix(vec3(.28,.45,1.),vec3(1.,.97,.92),lit);c=mix(c,vec3(1.,.62,.25),step(.93,rnd.z));
 float a=mix(lit*(.1+.5*step(.02,face)),1.,line)*tw*(1.-loose*life*home)+out_*.5;float big=length(modelMatrix[0].xyz);a*=clamp(pow(big/1.25,1.6),.3,1.)*smoothstep(.04,.35,big);
 vC=c*a;gl_PointSize=max(1.,res.y*(.0023+.0028*pow(rnd.y,9.))*(14./-e.z));}`,
    'varying vec3 vC;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vC*smoothstep(.5,.1,d),1.);}',
    {},
    { ...GLOW, depthTest: false },
  );
  return {
    scene,
    bloom: 0.55,
    fov: 26,
    spin: 0.22,
    roam: [0.3, 0.12, 0.3], // where the light wanders by itself: over the building, not over the name
    dress(geo, kind) {
      const N = kind === 'letter' ? 9000 : GRAINS,
        L = edges(geo, 30),
        sizes = L.map((l) => Math.hypot(l[0] - l[3], l[1] - l[4], l[2] - l[5])),
        ends = [];
      sizes.reduce((a, b, i) => (ends[i] = a + b), 0);
      const total = ends.at(-1) ?? 0,
        pos = new Float32Array(N * 3),
        nor = new Float32Array(N * 3),
        rnd = new Float32Array(N * 4).map(Math.random),
        p = new THREE.Vector3(),
        n = new THREE.Vector3(),
        surface = new MeshSurfaceSampler(new THREE.Mesh(geo)).build();
      for (let k = 0; k < N; k++) {
        if (total && Math.random() < 0.62) {
          // on an edge, the longer ones more often
          const at = Math.random() * total;
          let a = 0,
            b = ends.length - 1;
          while (a < b) {
            const m = (a + b) >> 1;
            if (ends[m] < at) a = m + 1;
            else b = m;
          }
          const l = L[a],
            f = Math.random();
          pos.set([l[0] + (l[3] - l[0]) * f, l[1] + (l[4] - l[1]) * f, l[2] + (l[5] - l[2]) * f], k * 3);
          // longer than a direction, which marks it as an edge. The name is white; in the models only some of it is, the rest is blue
          n.set(0, 1, 1);
          if (kind !== 'letter') n.randomDirection();
          n.setLength(2).toArray(nor, k * 3);
        } else {
          surface.sample(p, n);
          p.toArray(pos, k * 3);
          n.toArray(nor, k * 3);
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.setAttribute('nor', new THREE.BufferAttribute(nor, 3));
      g.setAttribute('rnd', new THREE.BufferAttribute(rnd, 4));
      return free(new THREE.Points(g, spark));
    },
    name: ({ W, V, wide, shapes }) =>
      wide
        ? row(shapes, W * 0.62, V * 0.5, 0.98).map(([x, s]) => ({ p: [x - W * 0.16, -V * 0.02, 0], r: [0, 0.18, 0], s }))
        : twoRows(shapes, W, W * 0.25).map(([x, y, s]) => ({ p: [x, y - V * 0.33, 0.2], r: [0, 0, 0], s })),
    update({ stands, mode }) {
      for (const o of stands) o.dress.geometry.setDrawRange(0, GRAINS * (mode === 'building' ? 0.2 : 1) * Math.min(1, o.g.scale.x));
    },
  };
}
