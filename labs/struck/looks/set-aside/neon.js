// Neon: the current runs through every edge. Tubes stutter on, one piece at a time, over a black floor.
import * as THREE from 'three';
import { GLOW, IN, PASS, beside, edges, free, mat, phone } from '../common';
const FLOOR_Y = -1.95;
export default function neon() {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#050207');
  const COLOURS = ['#ff1238', '#ff3a1c', '#ff1770', '#ffd9c2', '#ff1238', '#3d7bff', '#ff1770', '#ffd9c2'].map((c) => new THREE.Color(c)), NAME = ['#ff1238', '#ff1238', '#ff1238', '#ffe0cc', '#ffe0cc', '#ffe0cc', '#ffe0cc'].map((c) => new THREE.Color(c));
  NAME.push(NAME[0]);
  const cut = `if(FADE>.5&&vW.y>${FLOOR_Y.toFixed(2)})discard;`, dim = `(FADE>.5?.34*exp((vW.y-(${FLOOR_Y.toFixed(2)}))*.8):1.)`;
  const tube = (mirror, list) => mat(`attribute vec2 kind;uniform float age,time;uniform vec3 hit,mouse;varying float vK,vOn;varying vec3 vN,vW;
void main(){vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal);vK=kind.x;
 float t=age-.35-kind.y*1.5;float k=floor(t*22.);float on=t<0.?0.:t<.45?step(.45,h21(vec2(k,kind.x*7.+floor(kind.y*30.)))):1.;
 // one tube in a while still buzzes
 on*=1.-.65*step(.985,h21(vec2(floor(time*14.),floor(kind.y*12.)+kind.x)));
 vec2 d=w.xy-mouse.xy;on*=1.+.9*exp(-dot(d,d)*1.2);vOn=on;gl_Position=projectionMatrix*viewMatrix*w;}`, `varying float vK,vOn;varying vec3 vN,vW;uniform vec3 pal[8];void main(){${cut}vec3 v=normalize(cameraPosition-vW);float f=abs(dot(normalize(vN),v));vec3 a=pal[int(vK+.5)];vec3 c=mix(a*1.5,mix(a,vec3(1.),.34)*2.1,smoothstep(.55,1.,f));gl_FragColor=vec4(mix(vec3(.05,.045,.05),c,vOn)*${dim},1.);}`.replaceAll('FADE', mirror ? '1.' : '0.'), { pal: { value: list } });
  const body = (mirror) => mat(PASS, `${IN}uniform float age;void main(){${cut}vec3 v=normalize(cameraPosition-vW),n=normalize(vN);if(dot(n,v)<0.)n=-n;float f=pow(1.-max(dot(n,v),0.),3.);vec3 r=reflect(-v,n);float g=smoothstep(.6,2.2,age);
 vec3 c=vec3(.012,.006,.014)+f*vec3(.3,.03,.08)*g+vec3(.55,.03,.09)*smoothstep(.25,.9,r.y)*.18*g+vec3(.05,.1,.4)*smoothstep(.3,1.,r.x)*.22*g;gl_FragColor=vec4(c*${dim},1.);}`.replaceAll('FADE', mirror ? '1.' : '0.'), {}, { side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  const wall = free(new THREE.Mesh(new THREE.PlaneGeometry(60, 30), mat('varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}', `varying vec3 vW;uniform float age;uniform vec2 res;void main(){if(vW.y<${FLOOR_Y.toFixed(2)})discard;float W=res.x/res.y*6.3;vec2 q=vW.xy*vec2(1.6,5.);q.x+=step(1.,mod(q.y,2.))*.5;vec2 b=fract(q);float m=smoothstep(.0,.05,b.x)*smoothstep(.0,.12,b.y);float s=.55+.45*h21(floor(q));
 float a=exp(-pow(length((vW.xy-vec2(-W*.22,1.15))/vec2(W*.36,1.7)),2.)),k=exp(-pow(length((vW.xy-vec2(W*.16,1.15))/vec2(W*.34,1.7)),2.)),t=exp(-pow(length((vW.xy-vec2(W*.085,-.5))/vec2(2.4,2.)),2.));
 vec3 c=(vec3(1.,.05,.12)*a+vec3(1.,.5,.36)*k*.55+vec3(1.,.08,.25)*t*.5)*.24*m*s;gl_FragColor=vec4(c*smoothstep(.5,2.3,age)+vec3(.004,.002,.005),1.);}`)));
  wall.position.z = -2.4; scene.add(wall);
  const cyl = new THREE.CylinderGeometry(1, 1, 1, 8, 1, true), up = new THREE.Vector3(0, 1, 0);
  const mats = [0, 1].map((m) => ({ body: body(m), tower: tube(m, COLOURS), letter: tube(m, NAME) }));
  return {
    scene, mirror: FLOOR_Y, stay: true, bloom: 1.05, camera: { fov: 32, y: 0.55 }, letterShape: { depth: 0.14, bevel: 0 },
    dress(geo, kind, mirrored, index = 0) {
      const letter = kind === 'letter', L = edges(geo, 30, letter ? 0 : 0.26).filter((e) => !letter || (e[2] > 0 && e[5] > 0)), g = new THREE.Group(), M = mats[+!!mirrored];
      const c = cyl.clone(), tubes = new THREE.InstancedMesh(c, letter ? M.letter : M.tower, L.length), kinds = new Float32Array(L.length * 2), a = new THREE.Vector3(), b = new THREE.Vector3(), q = new THREE.Quaternion(), m = new THREE.Matrix4(), r = letter ? 0.017 : 0.0068;
      const tops = []; if (!letter) { const p = geo.attributes.position, f = geo.attributes.floor; for (let i = 0; i < p.count; i++) tops[f.getX(i)] = Math.max(tops[f.getX(i)] ?? -9, p.getY(i)); }
      L.forEach((e, i) => { a.fromArray(e, 0); b.fromArray(e, 3); const len = a.distanceTo(b), mid = a.clone().add(b).multiplyScalar(0.5); if (letter) mid.z += 0.03; q.setFromUnitVectors(up, b.clone().sub(a).normalize()); m.compose(mid, q, new THREE.Vector3(r, len + r, r)); tubes.setMatrixAt(i, m);
        const f = letter ? index : tops.reduce((best, t, k) => (mid.y <= t + 0.01 && (best < 0 || t < tops[best]) ? k : best), -1);
        kinds.set([Math.max(0, f), letter ? index / 7 : ((Math.max(0, f) * 0.37) % 1) * 0.8 + ((Math.floor(i / 9) * 0.618) % 1) * 0.3], i * 2); });
      c.setAttribute('kind', new THREE.InstancedBufferAttribute(kinds, 2));
      g.add(free(new THREE.Mesh(geo, M.body)), free(tubes));
      return g;
    },
    poses(o) {
      const { W, V, tall, rows, wide } = o;
      if (!wide) { const p = phone(o), s = 0.5; p.letters = rows.two(W * 0.24).map(([x, y, k]) => ({ p: [x, y - V * 0.02, -1], r: [0, 0, 0], s: k * 1.08 })); p.tower = { p: [0, FLOOR_Y + (tall * s) / 2, 0.8], r: [0, 0.6, 0], s: 0.42, spin: 0.4 }; p.model = { p: [0, FLOOR_Y + 1.9, 0], r: [0.2, 0.6, 0], s: 0.95, spin: 0.35 }; return p; }
      const s = 0.66, r = rows.one(W * 0.9, V * 0.5, 1.03);
      return { letters: r.map(([x, k]) => ({ p: [x, 1.02, -1.4], r: [0, 0, 0], s: k })), tower: { p: [W * 0.085, FLOOR_Y + (tall * s) / 2, 1.2], r: [0, 0.6, 0], s, spin: 0.35 }, model: { p: [W * 0.19, FLOOR_Y + 1.02, 0.4], r: [0, 0.6, 0], s: 1.75, spin: 0.35 } };
    },
  };
}
