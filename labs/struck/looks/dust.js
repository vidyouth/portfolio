// Stardust: the strike blows the building into light, and the light remembers its shape.
import * as THREE from 'three';
import { MeshSurfaceSampler } from 'three/examples/jsm/math/MeshSurfaceSampler.js';
import { GLOW, NOISE3, backdrop, beside, edges, free, mat, phone } from './common';
export default function dust() {
  const scene = new THREE.Scene();
  scene.add(backdrop('vec2 p=(uv-.5)*vec2(asp,1.);float f=fbm(p*2.2+vec2(time*.015,0.));c=vec3(.004,.006,.014)+vec3(.01,.018,.05)*f*f*1.6*smoothstep(1.2,.1,length(p));vec2 g=uv*res/3.;float s=h21(floor(g));c+=step(.9985,s)*.35*(.5+.5*sin(time*2.+s*9000.));'));
  const spark = mat(`${NOISE3}attribute vec3 nor;attribute vec4 rnd;uniform float age,time;uniform vec3 hit,mouse;uniform vec2 res;varying vec4 vC;
vec3 curl(vec3 p){return vec3(vn3(p)-.5,vn3(p+31.)-.5,vn3(p+67.)-.5)*2.;}
void main(){vec3 w=(modelMatrix*vec4(position,1.)).xyz,n=normalize(mat3(modelMatrix)*nor);
 float t=max(0.,age-distance(w,hit)*.05);
 // out in a burst, then home, each in its own time
 float home=smoothstep(.25+rnd.x*.5,1.5+rnd.y*1.6,t);float out_=(1.-exp(-t*7.))*(1.-home);
 vec3 dir=normalize(w-hit+(rnd.xyz-.5)*2.2);w+=dir*out_*(1.2+rnd.w*rnd.w*5.5);w+=curl(w*.9+time*.2)*out_*1.6;
 // a few never settle: they drift off and are replaced
 float loose=step(.86,rnd.w);float life=fract(time*.07+rnd.x);w+=loose*home*(curl(vec3(w*.7+time*.05))*1.3+vec3(.6,.75,.3))*life*life*2.2;
 vec2 d=w.xy-mouse.xy;float r=length(d);w.xy+=normalize(d+.001)*exp(-r*r*1.8)*.75*(.4+rnd.z);w.z+=exp(-r*r*1.8)*rnd.y;
 w+=(rnd.xyz-.5)*.009;vec4 e=viewMatrix*vec4(w,1.);gl_Position=projectionMatrix*e;
 vec3 v=normalize(cameraPosition-w);float face=max(0.,dot(n,v)),lit=.12+.88*max(0.,dot(n,normalize(vec3(-.5,.6,.6))));
 float tw=.7+.3*sin(time*(1.+rnd.x*3.)+rnd.y*40.);float line=step(1.5,length(nor));
 vec3 c=mix(vec3(.28,.45,1.),vec3(1.,.97,.92),lit);c=mix(c,vec3(1.,.62,.25),step(.93,rnd.z));
 float a=mix(lit*(.1+.5*step(.02,dot(n,v))),1.,line)*tw*(1.-loose*life*home)+out_*.5;a*=clamp(pow(length(modelMatrix[0].xyz)/1.25,1.6),.3,1.);
 vC=vec4(c*a,1.);gl_PointSize=max(1.,res.y*(kind_()+.0028*pow(rnd.y,9.))*(far_()/-e.z));}`.replace('far_()', '14.').replace('kind_()', '.0023'), 'varying vec4 vC;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vC.rgb*smoothstep(.5,.1,d),1.);}', {}, { ...GLOW, depthTest: false });
  return {
    scene, bloom: 0.55, camera: { fov: 26 },
    dress(geo, kind) {
      const N = kind === 'letter' ? 9000 : 62000, L = edges(geo, 30), sizes = L.map((l) => Math.hypot(l[0] - l[3], l[1] - l[4], l[2] - l[5])), total = sizes.reduce((a, b) => a + b, 0);
      const pos = new Float32Array(N * 3), nor = new Float32Array(N * 3), rnd = new Float32Array(N * 4).map(Math.random), p = new THREE.Vector3(), n = new THREE.Vector3(), s = new MeshSurfaceSampler(new THREE.Mesh(geo)).build();
      const onLines = Math.floor(N * 0.62);
      let k = 0, seg = 0, used = 0;
      for (; k < onLines; k++) { const at = (k / onLines) * total; while (seg < L.length - 1 && used + sizes[seg] < at) used += sizes[seg++]; const l = L[seg], f = Math.random(); pos.set([l[0] + (l[3] - l[0]) * f, l[1] + (l[4] - l[1]) * f, l[2] + (l[5] - l[2]) * f], k * 3); nor.set([0, 1.4, 1.4], k * 3); }
      for (; k < N; k++) { s.sample(p, n); p.toArray(pos, k * 3); n.toArray(nor, k * 3); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('nor', new THREE.BufferAttribute(nor, 3)); g.setAttribute('rnd', new THREE.BufferAttribute(rnd, 4));
      return free(new THREE.Points(g, spark));
    },
    poses(o) {
      if (!o.wide) return phone(o, 0.25);
      const { W, V, rows } = o, r = rows.one(W * 0.64, V * 0.5, 0.98);
      return { letters: r.map(([x, s]) => ({ p: [x - W * 0.15, -0.35, 0], r: [0, 0.18, 0], s })), tower: { p: [W * 0.29, 0.05, 0], r: [0.38, 0.785, 0], s: 1.3, spin: 0.25 }, model: beside(W, 0.25, 2.1) };
    },
  };
}
