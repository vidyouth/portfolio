// Static: the charge makes everything grow fur, and it stands on end. One red, head to toe.
import * as THREE from 'three';
import { NOISE, U, backdrop, col, mat } from './common';
const SHELLS = 40;
export default function fur() {
  const scene = new THREE.Scene();
  const TIPS = ['#ff3b14', '#ff6a3d', '#ff2350', '#ff8a5c', '#e8102e', '#ff4f6d', '#ff5a1f', '#ff97a8'];
  scene.add(backdrop(`float d=distance((uv-vec2(.5,.55))*vec2(asp,1.),vec2(0.));c=mix(vec3(.93,.045,.035),vec3(.56,.0,.03),smoothstep(.1,1.05,d));`));
  const make = (len, dens, scale) => mat(`
attribute vec3 soft;attribute float floor;
uniform float age,time,len,big,push;uniform vec3 hit,mouse;
varying vec3 vP,vN,vW;varying float vH,vF,vG;
void main(){
 float h=float(gl_InstanceID)/${(SHELLS - 1).toFixed(1)};
 vec3 w=(modelMatrix*vec4(position,1.)).xyz;
 vec3 n=normalize(mat3(modelMatrix)*soft);
 float t=age-distance(w,hit)*.16;
 float g=spring(t*.75);
 // bolt upright at first, then it relaxes a little
 float stand=exp(-max(t-.5,0.)*.9);
 vec3 bend=vec3(sin(w.y*1.7+time*1.1)*.16,-.62*(1.-stand),cos(w.x*1.3+time*.9)*.1);
 vec2 d=w.xy-mouse.xy;float near=exp(-dot(d,d)*1.5);
 bend.xy+=normalize(d+.001)*near*1.7;bend.z-=near*.5;
 vec3 dir=normalize(n+bend*h*1.1);
 w+=dir*len*length(modelMatrix[0].xyz)*h*g*(1.+.35*stand);
 w+=n*sin(time*70.+w.x*30.)*.006*stand*h*step(0.,t);
 vP=position*big;vN=normal;vW=n;vH=h;vF=floor;vG=g;
 gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
}`, `
uniform vec3 tips[8];uniform float dens;
varying vec3 vP,vN,vW;varying float vH,vF,vG;
void main(){
 vec3 a=abs(vN);vec2 q=a.x>a.y&&a.x>a.z?vP.zy+3.1:a.y>a.z?vP.xz+7.7:vP.xy;
 vec2 c=q*dens,i=floor(c+.5),f=c-i;vec2 r=h22(i);
 f-=(r-.5)*.5;
 float reach=.5+.5*r.x;
 float lock=vn(q*2.6);
 reach*=.72+.5*lock;
 if(vH>.015){if(vH>reach)discard;if(length(f)>.52*(1.-pow(vH/reach,1.6))+.05)discard;}
 int k=int(mod(vF+.5,8.));
 vec3 tip=tips[k];tip=mix(tip,tips[int(mod(vF+3.5,8.))],step(.72,r.y)*.6);
 float lit=.5+.5*dot(normalize(vW),normalize(vec3(-.4,.75,.65)));
 vec3 root=vec3(.16,.0,.02);
 vec3 c3=mix(root,tip,smoothstep(.0,.85,vH/ reach*.75+.12));
 c3*=.42+.85*lit;
 c3+=vec3(1.,.62,.5)*pow(vH,3.)*lit*.34;
 gl_FragColor=vec4(c3,1.);
}`, { len: { value: len }, big: { value: scale }, dens: { value: dens }, tips: { value: TIPS.map((x) => new THREE.Color(x)) } }, { side: THREE.DoubleSide });
  return {
    scene, dpr: 1.35, camera: { fov: 34 },
    dress(geo, kind) {
      const g = new THREE.InstancedBufferGeometry();
      for (const k of ['position', 'normal', 'soft', 'floor']) g.setAttribute(k, geo.attributes[k]);
      g.instanceCount = SHELLS;
      const m = new THREE.Mesh(g, make(kind === 'letter' ? 0.2 : kind === 'model' ? 0.23 : 0.46, kind === 'letter' ? 21 : 23, kind === 'letter' ? 2.6 : 1.4));
      m.frustumCulled = false;
      return m;
    },
    poses({ W, V, wide, geos, rows }) {
      const top = rows.two(wide ? V * 0.32 : W * 0.25);
      return {
        letters: top.map(([x, y, s], i) => ({ p: [x, y + V * (wide ? 0.035 : -0.33), -0.7 + (i % 2) * 0.25], r: [0, (i - 3) * -0.05, [0.05, -0.04, 0.03, -0.05, 0.03, -0.02, 0.05][i]], s })),
        tower: { p: wide ? [W * 0.33, V * 0.09, 0.4] : [0, V * 0.01, 0.2], r: [0.42, 0.785, 0.06], s: wide ? 0.74 : 0.42, spin: 0.28 },
        model: { p: wide ? [W * 0.2, 0.1, 0.4] : [0, V * 0.2, 0], r: [0.62, 0.6, 0], s: wide ? 1.85 : 1.0, spin: 0.25 },
      };
    },
  };
}
