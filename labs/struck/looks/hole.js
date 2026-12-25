// Black hole: gravity wins. Light bends around it, and the building and the name lean in.
import * as THREE from 'three';
import { TessellateModifier } from 'three/examples/jsm/modifiers/TessellateModifier.js';
import michroma from '../data/michroma.json';
import { NOISE3, backdrop, free, mat, phone, sky } from './common';
export default function hole() {
  const scene = new THREE.Scene(), place = { value: new THREE.Vector4(0, 0, 1, 0), type: 'vec4' };
  // light rays followed step by step as they fall past the hole
  const space = sky(`
 vec2 q=((uv-.5)*vec2(asp,1.)-place.xy)/place.z;float cr=cos(.33),sr=sin(.33);q=mat2(cr,-sr,sr,cr)*q;
 vec3 ro=vec3(0.,1.95+mouse.y*.10,-15.),f=normalize(-ro),r=normalize(cross(vec3(0,1,0),f)),u=cross(f,r);vec3 p=ro,v=normalize(f+(q.x*r+q.y*u)*.86);
 vec3 h=cross(p,v);float h2=dot(h,h);vec3 sum=vec3(0.);float left=1.;bool lost=false;
 float grow=smoothstep(.0,1.3,age);
 for(int i=0;i<110;i++){float R=length(p);if(R<1.02){lost=true;break;}if(R>22.&&dot(p,v)>0.)break;
  float dt=clamp(R*.11,.05,1.1);vec3 a=-1.5*h2*p/pow(R,5.)*grow;v+=a*dt;vec3 n=p+v*dt;
  if(p.y*n.y<0.){vec3 e=mix(p,n,p.y/(p.y-n.y));float d=length(e.xz);if(d>2.45&&d<11.){float t=atan(e.z,e.x);float w=time*2.6/pow(d,1.5);
    float s=fbm(vec2(d*2.7,(t+w)*1.9))*.6+fbm(vec2(d*7.,cos(t+w)*3.+4.))*.55;s*=smoothstep(2.45,3.1,d)*smoothstep(11.,4.2,d);
    float beam=pow(1.+.52*(e.x/d),3.);float hotness=pow(3.1/d,1.7);
    vec3 col=mix(vec3(.72,.27,.10),vec3(1.,.90,.76),clamp(hotness*1.15,0.,1.));sum+=left*col*s*s*beam*hotness*3.9;left*=1.-clamp(s*1.05,0.,.92);}}
  p=n;}
 if(!lost){vec3 d=normalize(v);vec2 g=vec2(atan(d.x,d.z),asin(clamp(d.y,-1.,1.)))*95.;vec2 i=floor(g);float s=h21(i);float o=length(fract(g)-.5-(h22(i)-.5)*.6);sum+=left*step(.978,s)*smoothstep(.13,.0,o)*vec3(.9,.95,1.)*(.4+2.*fract(s*91.));sum+=left*vec3(.020,.017,.030)*pow(fbm(g*.035),2.)*1.4;}
 c=sum*grow;`, { uniforms: { place } });
  scene.add(space.back());
  const at = { value: new THREE.Vector3() };
  const metal = mat(`${NOISE3}varying vec3 vN,vW;uniform float age,time;uniform vec3 at;
void main(){vec3 w=(modelMatrix*vec4(position,1.)).xyz;vec3 d=at-w;float r=length(d.xy);
 // pulled long at first, then held at the edge
 float fall=exp(-max(0.,age-.15)*1.15)*smoothstep(0.,.35,age);float pull=(.16+1.5*fall)/(.7+r*r*.22);
 w.xy+=d.xy*min(.85,pull*(.5+.5*smoothstep(4.5,1.,r)));float a=(.05+1.7*fall)/(1.+r*r*.35);vec2 e=w.xy-at.xy;w.xy=at.xy+mat2(cos(a),-sin(a),sin(a),cos(a))*e;
 vW=w;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`, `varying vec3 vN,vW;uniform vec3 at,mouse;uniform sampler2D sky;uniform float age;
void main(){vec3 v=normalize(cameraPosition-vW),n=normalize(vN);if(dot(n,v)<0.)n=-n;vec3 L=at-vW;float r=length(L);L/=r;float f=1.-max(dot(n,v),0.);
 vec3 R=reflect(-v,n);vec3 c=vec3(.004,.0035,.004)+texture2D(sky,clamp(vec2(.5)+R.xy*vec2(.40,.44)+vW.xy*.012,0.,1.)).rgb*(.42+.7*f*f);
 float k=1./(.5+r*r*.10);c+=vec3(1.,.84,.66)*(pow(max(0.,dot(n,L)),1.2)*.8+pow(max(0.,dot(R,L)),14.)*1.9+pow(f,3.)*.30)*k;
 vec2 m=vW.xy-mouse.xy;c+=vec3(1.,.86,.7)*exp(-dot(m,m)*1.2)*(.015+.25*f*f);gl_FragColor=vec4(c,1.);}`, { at, sky: space.tex }, { side: THREE.DoubleSide });
  return {
    scene, bloom: 0.42, camera: { fov: 28 }, letterShape: { depth: 0.2, bevel: 0.012, font: michroma },
    // small pieces, so that gravity can bend them smoothly
    dress: (geo, kind) => free(new THREE.Mesh(kind === 'letter' ? new TessellateModifier(0.1, 6).modify(geo) : geo, metal)),
    before: (gl) => space.render(gl),
    update({ s, W }) { const wide = W > 6, x = wide ? 0.17 * (W / 6.3) : 0, y = wide ? 0.13 : 0.02 + s * 0.13; place.value.set(x, y, wide ? 1 : 0.62, 0); at.value.set(x * 6.3, y * 6.3, -1.4); },
    poses(o) {
      if (!o.wide) { const p = phone(o, 0.2); p.letters = o.rows.one(o.W * 0.92, 9, 1.02).map(([x, s]) => ({ p: [x, -o.V * 0.34, 0.2], r: [0, 0, 0], s })); p.tower = { p: [-o.W * 0.2, -o.V * 0.12, 0.8], r: [0.35, 0.785, 0.25], s: 0.36, spin: 0.2 }; p.model.s = 0.62; return p; }
      const { W, V, rows } = o;
      return { letters: rows.one(W * 0.92, V, 1.03).map(([x, s]) => ({ p: [x, -V * 0.2, 0.2], r: [-0.15, 0, 0], s })), tower: { p: [-W * 0.19, V * 0.13, 0.9], r: [0.35, 0.785, -0.3], s: 0.62, spin: 0.2 }, model: { p: [W * 0.17, V * 0.1, 0.8], r: [0.62, 0.6, -0.2], s: 0.8, spin: 0.25 } };
    },
  };
}
