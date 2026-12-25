// Infinity: the walls turn to mirrors. The building and the lamps around it repeat until you can't see the end.
import * as THREE from 'three';
import { GLOW, IN, beside, free, mat, phone } from '../common';
const STEP = [6.4, 6.2, 5.6];
export default function infinity() {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#030106');
  const glass = mat(`varying vec3 vN,vW,vP;varying float vF,vT,vD;attribute vec3 cell;attribute float floor,tint;uniform float age;uniform vec3 step_;
void main(){vec3 k=vec3(mod(abs(cell.x),2.)>.5?-1.:1.,mod(abs(cell.y),2.)>.5?-1.:1.,mod(abs(cell.z),2.)>.5?-1.:1.);
 vec4 w=modelMatrix*vec4(position,1.);vec3 o=(modelMatrix*vec4(0.,0.,0.,1.)).xyz;
 // each reflection opens a moment after the one before it
 float far_=length(cell),g=far_<.5?1.:smoothstep(0.,1.,(age-.25-far_*.13)*2.2);
 w.xyz=o+(w.xyz-o)*k+cell*step_;w.xyz=mix(o+(w.xyz-o)*.6,w.xyz,g);
 vD=far_;vW=w.xyz;vP=position;vN=normalize(mat3(modelMatrix)*normal)*k;vF=floor;vT=tint;gl_Position=projectionMatrix*viewMatrix*w;if(g<=0.)gl_Position=vec4(9.);}`, `${IN}varying float vD;uniform float age,time;uniform vec3 mouse;
vec3 lamps(vec3 d){vec2 q=vec2(atan(d.x,d.z)*3.2,d.y*4.6);q.y+=time*.06;vec2 i=floor(q),f=fract(q)-.5;float r=length(f+(h22(i)-.5)*.5);float k=h21(i+3.);vec3 c=k<.62?vec3(1.,.5,.13):k<.86?vec3(1.,.12,.08):vec3(.75,.55,1.);return c*(smoothstep(.17,.05,r)*2.4+exp(-r*5.)*.5);}
void main(){vec3 v=normalize(cameraPosition-vW),n=normalize(vN);if(dot(n,v)<0.)n=-n;float f=pow(1.-max(dot(n,v),0.),3.);
 vec3 r=reflect(-v,n);r=normalize(r+vW*vec3(.10,.13,.05));
 vec3 c=vec3(.012,.006,.018)+lamps(r)*(.38+.9*f)+vec3(.55,.2,.1)*pow(max(0.,n.y),2.)*.07+vec3(.9,.35,.15)*f*.22;
 vec2 d=vW.xy-mouse.xy;c*=1.+exp(-dot(d,d)*.8)*.8;
 float z=max(0.,2.-vW.z);c=mix(vec3(.012,.003,.012),c*(vD<.5?1.:.55),exp(-z*.085));gl_FragColor=vec4(c*smoothstep(.0,.5,age),1.);}`, { step_: { value: new THREE.Vector3(...STEP) } }, { side: THREE.DoubleSide });
  // the lamps hang on a grid that never ends
  const N = 1500, at = new Float32Array(N * 3), id = new Float32Array(N);
  for (let i = 0; i < N; i++) { const z = -1.5 - Math.random() ** 0.8 * 44; at.set([(Math.random() - 0.5) * (16 + -z * 0.9), (Math.random() - 0.5) * (9 + -z * 0.55), z], i * 3); id[i] = Math.random(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(at, 3)); g.setAttribute('id', new THREE.BufferAttribute(id, 1));
  const bulbs = free(new THREE.Points(g, mat(`attribute float id;uniform float age,time;uniform vec2 res;uniform vec3 mouse;varying vec3 vC;void main(){vec3 p=position;p.y+=sin(time*.4+id*30.)*.08;vec4 e=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*e;gl_PointSize=res.y*.5/-e.z*(.5+id*.6);float t=age-.3-(3.-p.z)*.045;vec3 c=fract(id*7.)<.62?vec3(1.,.5,.13):fract(id*7.)<.86?vec3(1.,.12,.08):vec3(.75,.55,1.);vC=c*smoothstep(0.,.25,t)*exp((p.z-3.)*.045)*(.75+.25*sin(time*1.2+id*50.));}`, 'varying vec3 vC;void main(){float r=length(gl_PointCoord-.5)*2.;vec3 c=vC*(smoothstep(.3,.2,r)*2.6+pow(max(0.,1.-r),3.)*.5);gl_FragColor=vec4(c,1.);}', {}, GLOW)), 5);
  scene.add(bulbs);
  return {
    scene, bloom: 0.55, camera: { fov: 44 },
    update({ s }) { bulbs.position.y = s * 2.5; },
    dress(geo, kind) {
      const cells = [], letter = kind === 'letter';
      if (letter) for (let z = 0; z < 7; z++) cells.push([0, 0, -z]);
      else for (let z = 0; z < 6; z++) for (let x = -Math.min(3, z + 1); x <= Math.min(3, z + 1); x++) for (let y = -1; y <= 1; y++) cells.push([x, y, -z]);
      cells.sort((a, b) => b[2] - a[2] || Math.hypot(...a) - Math.hypot(...b));
      const i = new THREE.InstancedBufferGeometry(); for (const k of ['position', 'normal', 'tint', 'floor']) i.setAttribute(k, geo.attributes[k]);
      i.setAttribute('cell', new THREE.InstancedBufferAttribute(new Float32Array(cells.flat()), 3)); i.instanceCount = cells.length;
      return free(new THREE.Mesh(i, glass));
    },
    poses(o) {
      if (!o.wide) return phone(o, 0.3);
      const { W, V, rows } = o, r = rows.one(W * 0.9, V * 0.5, 0.98);
      return { letters: r.map(([x, s]) => ({ p: [x, -V * 0.29, 0.4], r: [-0.12, 0, 0], s: s * 0.97 })), tower: { p: [W * 0.05, V * 0.1, 0], r: [0.34, 0.785, 0], s: 0.86, spin: 0.3 }, model: beside(W, 0.3, 1.7) };
    },
  };
}
