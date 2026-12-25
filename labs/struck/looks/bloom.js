// Bloom: a storm feeds the ground. The building bursts into flower, floor by floor from where the strike landed.
import * as THREE from 'three';
import { MeshSurfaceSampler } from 'three/examples/jsm/math/MeshSurfaceSampler.js';
import { backdrop, mat } from './common';
const PETALS = 6;
/** One flower: six petals of 2 x 3 squares and a centre. x is the side, y the distance out, z which petal (-1 for the centre). */
function flower() {
  const p = [], quad = (a, b, c, d) => p.push(...a, ...b, ...c, ...b, ...d, ...c);
  for (let i = 0; i < PETALS; i++) for (let v = 0; v < 3; v++) for (let u = -1; u < 1; u++) quad([u, v / 3, i], [u + 1, v / 3, i], [u, (v + 1) / 3, i], [u + 1, (v + 1) / 3, i]);
  for (let k = 0; k < 7; k++) p.push(k / 7, 0, -1, (k + 1) / 7, 0, -1, 0, 1, -2);
  return new Float32Array(p);
}
const SHAPE = flower();
export default function bloom() {
  const scene = new THREE.Scene();
  scene.add(backdrop(`float d=distance((uv-vec2(.52,.5))*vec2(asp,1.),vec2(0.));c=mix(vec3(.008,.13,.075),vec3(.002,.035,.026),smoothstep(.0,1.,d));`));
  const COLOURS = ['#fff4e2', '#ffd84a', '#ff5a4e', '#ff9ecb', '#7c5cff', '#ffffff', '#ff2e63', '#8fc7ff'].map((c) => new THREE.Color(c));
  const PINKS = ['#ff5a4e', '#ff2e63', '#ff9ecb', '#fff4e2', '#ff7a59', '#ff2e63', '#ffb3c7', '#ffd84a'].map((c) => new THREE.Color(c));
  const petals = mat(`
attribute vec3 iPos,iDir;attribute vec4 iRnd;
uniform float age,time,big;uniform vec3 hit,mouse;
varying float vV,vU,vK,vC;varying vec3 vW;varying float vLeaf;
void main(){
 vec3 w0=(modelMatrix*vec4(iPos,1.)).xyz;
 float t=age-distance(w0,hit)*.26-iRnd.w*.7;
 float g=spring(t*.62);
 vLeaf=step(.8,fract(iRnd.y*7.31));
 float open=clamp(t*1.1-.15,0.,1.);
 vec2 d=w0.xy-mouse.xy;float near=exp(-dot(d,d)*1.1);
 float o=mix(1.45,mix(.28,.6,iRnd.x),open)-near*.35;
 vec3 q;float a=position.z*${(6.28318 / PETALS).toFixed(5)}+iRnd.z*6.28;
 float v=position.y,u=position.x;
 if(position.z>-.5){
  float wide=mix(.62,.34,step(.5,iRnd.z))*mix(1.,.5,vLeaf);
  float side=u*wide*sin(3.14159*pow(clamp(v,.0,1.),.75)*.86+.12);
  if(vLeaf>.5)side*=(1.-v*.6);
  float up=sin(o)*v-(1.-sin(o))*v*v*.35+u*u*.16*v;
  vec2 f=vec2(cos(o)*v+v*.12,side);
  q=vec3(f.x*cos(a)-f.y*sin(a),up,f.x*sin(a)+f.y*cos(a));
 }else{float b=position.z<-1.5?0.:position.x*6.28318;float r=position.z<-1.5?0.:.2;q=vec3(cos(b)*r,.1+(position.z<-1.5?.14:0.),sin(b)*r)*(1.-vLeaf);v=0.;}
 vec3 n=normalize(iDir),x=normalize(cross(n,abs(n.y)<.9?vec3(0.,1.,0.):vec3(1.,0.,0.))),z=cross(n,x);
 float size=mix(.5,1.3,iRnd.x*iRnd.x)*big*(1.+near*.45);
 vec3 l=iPos+(x*q.x+n*(q.y+.12)+z*q.z)*size*g;
 vec3 w=(modelMatrix*vec4(l,1.)).xyz;
 w.x+=sin(time*1.3+w0.y*2.+iRnd.z*6.)*.018;w.y+=cos(time*1.1+w0.x*2.)*.012;
 vV=v;vU=u;vK=iRnd.y;vC=position.z;vW=w;
 gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
}`, `
varying float vV,vU,vK,vC,vLeaf;varying vec3 vW;uniform vec3 pal[8];
void main(){
 vec3 n=normalize(cross(dFdx(vW),dFdy(vW)));if(n.z<0.)n=-n;
 float lit=.52+.55*max(0.,dot(n,normalize(vec3(-.45,.75,.6))));
 int k=int(floor(fract(vK*13.7)*8.));vec3 a=pal[k];
 vec3 deep=a*a*vec3(.75,.42,.55);
 vec3 c=mix(deep,a,smoothstep(.05,.62,vV));
 c*=1.-.22*smoothstep(.12,.0,abs(vU))*(1.-vV);
 if(vC<-.5)c=k==1?vec3(.32,.1,.02):vec3(1.,.62,.05);
 if(vLeaf>.5)c=mix(vec3(.02,.2,.08),vec3(.36,.72,.2),vV*.9+fract(vK*31.)*.2-.1);
 gl_FragColor=vec4(c*lit*1.18,1.);
}`, { big: { value: 0.2 }, pal: { value: COLOURS } }, { side: THREE.DoubleSide });
  const stone = (dark) => mat(`varying vec3 vW,vN;uniform float age;uniform vec3 hit;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`,
    `varying vec3 vW,vN;void main(){float l=.5+.55*max(0.,dot(normalize(vN),normalize(vec3(-.45,.75,.6))));gl_FragColor=vec4(${dark ? 'vec3(.72,.012,.06)' : 'vec3(.96,.93,.86)'}*l,1.);}`, {}, { side: THREE.DoubleSide });
  return {
    scene, camera: { fov: 32 },
    dress(geo, kind, _m, k) {
      const g = new THREE.Group(), base = new THREE.Mesh(geo, stone(kind === 'letter'));
      base.frustumCulled = false;
      const count = kind === 'letter' ? 520 : kind === 'model' ? 620 : 1700, sampler = new MeshSurfaceSampler(new THREE.Mesh(geo)).build();
      const pos = new Float32Array(count * 3), dir = new Float32Array(count * 3), rnd = new Float32Array(count * 4), p = new THREE.Vector3(), n = new THREE.Vector3();
      for (let i = 0, tries = 0; i < count && tries < count * 20; tries++) {
        sampler.sample(p, n);
        // letters flower towards you; the building flowers on its ledges and thins out on the walls
        if (kind === 'letter' ? n.z < -0.2 : n.y < -0.3 || (n.y < 0.4 && Math.random() < 0.45)) continue;
        if (kind !== 'letter' && Math.sin(p.x * 3.1 + p.y * 2.3) + Math.sin(p.z * 2.7 - p.y * 3.1) < -0.75) continue;
        p.toArray(pos, i * 3);
        n.add(new THREE.Vector3((Math.random() - 0.5) * 0.9, (Math.random() - 0.2) * 0.7, (Math.random() - 0.5) * 0.9)).normalize().toArray(dir, i * 3);
        rnd.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4);
        i++;
      }
      const f = new THREE.InstancedBufferGeometry();
      f.setAttribute('position', new THREE.BufferAttribute(SHAPE, 3));
      f.setAttribute('iPos', new THREE.InstancedBufferAttribute(pos, 3)); f.setAttribute('iDir', new THREE.InstancedBufferAttribute(dir, 3)); f.setAttribute('iRnd', new THREE.InstancedBufferAttribute(rnd, 4));
      f.instanceCount = count;
      const m = petals.clone(); for (const u of ['age', 'hit', 'mouse', 'time']) m.uniforms[u] = petals.uniforms[u];
      if (kind === 'letter') m.uniforms.pal = { value: PINKS };
      m.uniforms.big = { value: kind === 'letter' ? 0.082 : kind === 'model' ? 0.17 : 0.2 };
      const mesh = new THREE.Mesh(f, m); mesh.frustumCulled = false;
      g.add(base, mesh);
      return g;
    },
    poses({ W, V, wide, rows }) {
      const r = rows.one(wide ? W * 1.04 : W, V * 0.4, 0.95), two = !wide && rows.two(W * 0.245);
      return {
        letters: r.map(([x, s], i) => (wide ? { p: [x, -V * 0.29, i % 2 ? 0.5 : 0.2], r: [-0.05, 0, [0.04, -0.05, 0.03, 0.05, -0.03, 0.04, -0.04][i]], s: s * 1.02 } : { p: [two[i][0], two[i][1] - V * 0.33, 0.4], r: [0, 0, 0], s: two[i][2] })),
        tower: { p: wide ? [W * 0.14, V * 0.115, -0.5] : [0, V * 0.0, -0.5], r: [0.42, 0.785, 0], s: wide ? 1.05 : 0.5, spin: 0.22 },
        model: { p: wide ? [W * 0.2, 0, 0] : [0, V * 0.2, 0], r: [0.62, 0.6, 0], s: wide ? 1.95 : 1, spin: 0.22 },
      };
    },
  };
}
