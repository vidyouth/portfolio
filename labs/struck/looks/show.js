// Showtime: the strike cuts the power. Then the spotlights come on, one at a time, and the building walks out in chrome.
import * as THREE from 'three';
import { mat } from './common';
export const FLOOR_Y = -1.8;
const LAMPS = `
uniform float age,time;uniform vec3 mouse;uniform vec2 res;
// each lamp clunks on after the blackout
float on(float at){float t=age-at;return t<0.?0.:(t<.07?1.2:t<.12?.35:1.);}
vec3 lampX(){float a=res.x/res.y*3.15;return vec3(-a*.62+sin(time*.35)*a*.12,mouse.x,a*.6+sin(time*.3+2.)*a*.12);}
vec3 lampI(){return vec3(on(1.35),on(.85),on(1.8))*(res.x<res.y?vec3(.35,1.,.35):vec3(1.));}
float pool(vec3 w){vec3 x=lampX(),i=lampI();vec3 d=abs(vec3(w.x)-x);vec3 r=vec3(1.5,1.75,1.5);vec3 p=smoothstep(r,r*.45,d)*i;return max(max(p.x,p.y),p.z);}
`;
export default function show() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#020203');
  const chrome = (mirror) => mat(`varying vec3 vN,vW;varying float vT;attribute float tint;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);vT=tint;gl_Position=projectionMatrix*viewMatrix*w;}`, `
varying vec3 vN,vW;varying float vT;uniform float fade;${LAMPS}
vec3 studio(vec3 d){
 float a=atan(d.x,d.z),y=d.y;vec3 c=y>0.?mix(vec3(.95,.97,1.),vec3(.035,.04,.055),smoothstep(0.,.42,y)):mix(vec3(.004),vec3(.34,.33,.33),smoothstep(-.03,-.7,y));
 float s=0.;for(int i=0;i<7;i++){float x=float(i)*.8976+.32+time*.12+mouse.x*.1;float k=abs(fract((a-x)/6.2832+.5)-.5)*6.2832;s+=smoothstep(.17,.1,k)*(i==1||i==4?.4:1.);}
 c+=vec3(1.,.98,.95)*s*smoothstep(-.12,.15,y)*smoothstep(1.,.7,y)*1.5;
 c+=vec3(1.)*smoothstep(.86,.97,y)*2.;
 // the floor, and one red light low on the left
 c+=vec3(.3,.29,.28)*smoothstep(-.12,-.3,y)*.35;
 float k=abs(fract((a+1.9)/6.2832+.5)-.5)*6.2832;c+=vec3(1.,.07,.02)*smoothstep(.34,.1,k)*smoothstep(-.5,-.05,y)*smoothstep(.5,.05,y)*1.6;
 return c;}
void main(){
 vec3 v=normalize(cameraPosition-vW),n=normalize(vN);if(dot(n,v)<0.)n=-n;
 n=normalize(n+.17*vec3(sin(vW.y*2.3+vW.x*1.7+time*.3),cos(vW.x*2.6-vW.y*1.3),sin(vW.x*2.+vW.y*3.)));
 vec3 r=reflect(-v,n);vec3 d=normalize(r*1.9+vec3(vW.x*.9,(vW.y+.9)*.75,vW.z*.3));
 float f=pow(1.-max(dot(n,v),0.),5.);
 vec3 c=studio(d)*mix(.86,1.,f);
 if(vT>1.5&&vT<2.5)c*=vec3(.5,.5,.55);
 if(vT<.5&&vT>-.5&&fade>1.5)c*=vec3(1.);
 float l=pool(vW);
 float rim=f*.35*smoothstep(.75,1.4,age);
 c*=l*1.35+.09*smoothstep(.8,1.5,age);c+=rim*vec3(.5,.55,.7);
 if(fade>.5){float dep=(${FLOOR_Y.toFixed(2)}-vW.y);if(dep<0.)discard;c*=.42*exp(-dep*.75);}
 gl_FragColor=vec4(c,1.);}`, { fade: { value: mirror ? 1 : 0 } }, { side: THREE.DoubleSide });
  const plane = (order, frag, z, blending = THREE.AdditiveBlending) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(40, 16), mat('varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}', `varying vec3 vW;${LAMPS}void main(){vec3 c=vec3(0.);${frag}gl_FragColor=vec4(c,1.);}`, {}, { transparent: true, depthWrite: false, blending }));
    m.position.z = z; m.renderOrder = order; m.frustumCulled = false; scene.add(m); return m;
  };
  // the beams, in front of the letters and behind the building
  const beam = (g) => `vec3 x=lampX(),i=lampI();for(int k=0;k<3;k++){float X=x[k],top=X*.55;float t=clamp((vW.y-(${FLOOR_Y.toFixed(2)}))/(4.6-(${FLOOR_Y.toFixed(2)})),0.,1.);float cx=mix(X,top,t),w=mix(1.55,.16,t);float d=abs(vW.x-cx)/w;c+=vec3(.86,.9,1.)*i[k]*smoothstep(1.,.35,d)*(.045+.2*t*t)*${g}*(.75+.5*fbm(vec2(vW.x*.9-time*.12,vW.y*.7+time*.05)))*step(${FLOOR_Y.toFixed(2)},vW.y);}`;
  plane(5, beam('.7'), -3.2);
  plane(6, beam('1.'), 0.2);
  // the runway: three pools of light and a wet shine
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 30), mat('varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}', `varying vec3 vW;${LAMPS}void main(){vec3 x=lampX(),i=lampI();float s=0.;for(int k=0;k<3;k++)s+=i[k]*smoothstep(1.,.1,length((vW.xz-vec2(x[k],k==1?1.:-1.2))/vec2(1.7,1.5)));vec3 c=vec3(.5,.52,.58)*s*(.5+.25*fbm(vW.xz*3.));float e=smoothstep(.06,.03,abs(abs(vW.x)-2.9))*step(-1.,vW.z);c+=vec3(1.,.09,.03)*e*1.2*smoothstep(2.1,2.3,age);gl_FragColor=vec4(c,1.);}`, {}, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = FLOOR_Y; floor.renderOrder = 4; floor.frustumCulled = false; scene.add(floor);
  // photographers: small flashes, scattered in the dark, never the whole screen
  const N = 90, at = new Float32Array(N * 3), id = new Float32Array(N);
  for (let i = 0; i < N; i++) { at.set([(Math.random() - 0.5) * 17, FLOOR_Y + 0.15 + Math.random() * 1.5 + (Math.random() < 0.3 ? 2.6 : 0), -4.5 - Math.random() * 2], i * 3); id[i] = Math.random(); }
  const pts = new THREE.BufferGeometry(); pts.setAttribute('position', new THREE.BufferAttribute(at, 3)); pts.setAttribute('id', new THREE.BufferAttribute(id, 1));
  const crowd = new THREE.Points(pts, mat('attribute float id;uniform float age,time;uniform vec2 res;varying float vB;void main(){float T=time*(.22+id*.2)+id*37.;float k=fract(T);float busy=smoothstep(2.3,2.6,age)*(1.-.55*smoothstep(4.,7.,age));vB=smoothstep(.0,.006,k)*exp(-k*34.)*step(fract(id*91.7+floor(T)*.37),busy);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=vB>.02?res.y*.075*(.6+id*.7):0.;}', 'varying float vB;void main(){vec2 p=gl_PointCoord*2.-1.;float s=max(0.,1.-abs(p.x)*11.)*max(0.,1.-abs(p.y))+max(0.,1.-abs(p.y)*11.)*max(0.,1.-abs(p.x));float g=max(0.,1.-length(p));gl_FragColor=vec4(vec3(1.,.98,.94)*(s*.7+g*g*g*1.4)*vB,1.);}', {}, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  crowd.renderOrder = 1; crowd.frustumCulled = false; scene.add(crowd);
  return {
    scene, mirror: FLOOR_Y, camera: { fov: 36, y: 0.75 },
    dress: (geo, kind, mirrored) => Object.assign(new THREE.Mesh(geo, chrome(mirrored)), { frustumCulled: false }),
    poses({ W, V, wide, tall, rows }) {
      const gap = 2.7, r = rows.one(W * 1.13 - gap, V * 0.42, 0.98).map(([x, k], i) => [x + (i < 3 ? -gap / 2 : gap / 2), k]), mid = r[2][0] + r[2][1] * 0.5 + gap / 2 - 0.15, s = wide ? 0.84 : 0.72, front = !wide && rows.one(W * 0.86, 9, 0.98);
      return {
        letters: r.map(([x, k], i) => (wide ? { p: [x, FLOOR_Y + k * 0.5 + 0.01, -2.1], r: [0, 0, 0], s: k } : { p: [front[i][0], FLOOR_Y + front[i][1] * 0.5, 1.3], r: [0, 0, 0], s: front[i][1] })),
        tower: { p: [wide ? mid : 0, FLOOR_Y + (tall * s) / 2, wide ? 0.5 : -0.8], r: [0, 0.6, 0], s, spin: 0.55, walk: 1 },
        model: { p: wide ? [W * 0.17, FLOOR_Y + 0.98, 0.4] : [0, FLOOR_Y + 1.6, 0], r: [0, 0.6, 0], s: wide ? 1.9 : 1, spin: 0.5 },
      };
    },
  };
}
