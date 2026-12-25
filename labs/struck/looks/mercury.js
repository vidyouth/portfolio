// Mercury: everything melts into liquid metal, with an oil-slick shine.
import * as THREE from 'three';
import { GLOW, IN, NOISE3, backdrop, beside, free, mat, phone } from './common';
export default function mercury() {
  const scene = new THREE.Scene();
  scene.add(backdrop('vec2 p=(uv-.5)*vec2(asp,1.);c=mix(vec3(.93,.93,.96),vec3(.50,.50,.60),smoothstep(.1,1.25,length(p-vec2(.05,.2))));'));
  const metal = mat(`${NOISE3}varying vec3 vN,vW,vP;varying float vF,vT;attribute float floor,tint;attribute vec3 soft;uniform float age;uniform vec3 hit,mouse;uniform float time;
void main(){vec3 w=(modelMatrix*vec4(position,1.)).xyz;vec3 s=normalize(mat3(modelMatrix)*soft);float t=age-distance(w,hit)*.15;float a=step(0.,t)*exp(-t*1.5);
 w+=s*(sin(w.y*5.+t*9.)*.1+vn3(w*2.+t*2.)*.18)*a;w.y-=a*.35*max(0.,sin(t*3.));w+=s*(vn3(w*1.6+time*.35)-.5)*.055;
 vW=w;vP=position;vN=normalize(mix(normalize(mat3(modelMatrix)*normal),s,.1));vF=floor;vT=tint;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`, `${NOISE3}${IN}uniform float time,age;uniform vec3 mouse,hit;
vec3 room(vec3 d){float y=d.y;vec3 c=mix(vec3(.02,.02,.035),vec3(.55,.57,.63),smoothstep(-.35,.15,y));c=mix(c,vec3(.05,.05,.08),smoothstep(.12,.5,y));
 c+=vec3(1.25)*smoothstep(.55,.72,y)*smoothstep(-.5,.1,d.z+.4);c+=vec3(1.1)*smoothstep(.1,.02,abs(d.x-.55))*smoothstep(-.6,.2,y);c+=vec3(.8)*smoothstep(.06,.0,abs(d.x+.7))*smoothstep(-.7,.1,y);return c;}
void main(){vec3 v=normalize(cameraPosition-vW),n=normalize(vN);if(dot(n,v)<0.)n=-n;
 vec3 q=vW*1.5+vec3(0.,-time*.16,time*.1);float e=.05;float a=vn3(q),b=vn3(q*2.2+9.);
 vec3 g=vec3(vn3(q+vec3(e,0,0))-a,vn3(q+vec3(0,e,0))-a,vn3(q+vec3(0,0,e))-a)/e;g+=.4*vec3(vn3(q*2.2+9.+vec3(e,0,0))-b,vn3(q*2.2+9.+vec3(0,e,0))-b,0.)/e;
 vec2 m=vW.xy-mouse.xy;float r=length(m);float w=sin(r*13.-time*8.)*exp(-r*1.7);g.xy+=normalize(m+.001)*w*1.1;
 n=normalize(n+g*.34);
 vec3 c=room(reflect(-v,n));float f=1.-max(dot(n,v),0.);
 vec3 film=.5+.5*cos(6.283*(vec3(0.,.33,.67)+f*1.4+a*.55+vW.x*.05));
 c*=mix(vec3(1.),film*1.55,.2+.5*f);c+=film*pow(f,3.)*.45;gl_FragColor=vec4(c,1.);}`, {}, { side: THREE.DoubleSide });
  // drops that came loose, still floating
  const ball = new THREE.IcosahedronGeometry(1, 12); ball.setAttribute('soft', ball.attributes.normal);
  for (const k of ['floor', 'tint']) ball.setAttribute(k, new THREE.BufferAttribute(new Float32Array(ball.attributes.position.count), 1));
  const drops = Array.from({ length: 13 }, (_, i) => { const m = free(new THREE.Mesh(ball, metal)); m.userData = { a: i * 2.4, r: 1.6 + (i * 0.618 % 1) * 4, y: ((i * 0.377) % 1 - 0.5) * 5, s: 0.05 + ((i * 0.71) % 1) ** 3 * 0.3 }; scene.add(m); return m; });
  return {
    scene, camera: { fov: 28 }, letterShape: { depth: 0.12, bevel: 0.066, segments: 9 },
    dress: (geo) => free(new THREE.Mesh(geo, metal)),
    update({ s, age, clock, W }) { for (const d of drops) { const u = d.userData, k = 1 - Math.exp(-Math.max(0, age) * 1.6); d.position.set(Math.cos(u.a + clock * 0.12) * u.r * (W / 11) * k, u.y * k + Math.sin(clock * 0.5 + u.a) * 0.15 + s * 7, Math.sin(u.a) * 1.2); d.scale.setScalar(u.s * k + 0.001); } },
    poses(o) {
      if (!o.wide) return phone(o);
      const { W, V, rows } = o, r = rows.one(W * 0.98, V * 0.5, 0.84);
      return { letters: r.map(([x, s], i) => ({ p: [x, [0.25, -0.2, 0.15, -0.25, 0.2, -0.1, 0.25][i] + 0.1, (i % 2) * 0.4 - 0.4], r: [0, [0.2, -0.2, 0.15, 0, -0.2, 0.2, -0.25][i], [0.03, -0.05, 0.02, 0.04, -0.03, 0.03, -0.03][i]], s: s * 1.05, sway: 0.1 })), tower: { p: [W * 0.075, 0.25, 1.5], r: [0.4, 0.785, 0.05], s: 0.88, spin: 0.3 }, model: beside(W) };
    },
  };
}
