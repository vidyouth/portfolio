// Diamond: pressure and heat. The name is set with thousands of cut stones, and the building is black onyx edged in them.
import * as THREE from 'three';
import dm from '../data/dmserif.json';
import { outlines } from '../shapes';
import { GLOW, IN, PASS, backdrop, edges, free, mat, phone } from './common';
/** A round cut stone: a flat top, eight sloping sides and a skirt. */
function stone() {
  const p = [], ring = (r, y, turn = 0) => [...Array(8)].map((_, i) => { const a = ((i + turn) / 8) * Math.PI * 2; return [Math.cos(a) * r, Math.sin(a) * r, y]; }), a = ring(0.56, 0.42), b = ring(0.86, 0.24, 0.5), c = ring(1, 0);
  for (let i = 0; i < 8; i++) { const j = (i + 1) % 8; p.push([0, 0, 0.42], a[i], a[j], a[i], b[i], a[j], a[i], c[i], b[i], b[i], c[i], c[j], b[i], c[j], a[j]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p.flat()), 3)); g.computeVertexNormals(); return g;
}
const inside = (x, y, ring) => { let ok = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const a = ring[i], b = ring[j]; if (a.y > y !== b.y > y && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) ok = !ok; } return ok; };
const gap = (x, y, rings) => Math.min(...rings.map((r) => r.reduce((m, a, i) => { const b = r[(i + 1) % r.length], dx = b.x - a.x, dy = b.y - a.y, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1))); return Math.min(m, Math.hypot(x - a.x - dx * t, y - a.y - dy * t)); }, 9)));
export default function diamond() {
  const scene = new THREE.Scene(), cut = stone(), shapes = outlines(dm);
  scene.add(backdrop('vec2 p=(uv-vec2(.5,.56))*vec2(asp,1.);c=mix(vec3(.007,.0075,.011),vec3(.0008,.0008,.0015),smoothstep(.0,.95,length(p*vec2(.75,1.2))));c+=vec3(.006,.007,.011)*pow(fbm(p*2.+time*.02),2.);'));
  const LAMP = `uniform float age,time;uniform vec3 mouse;
float dots(vec3 d,float t){float s=0.;for(int i=0;i<7;i++){float k=float(i);vec3 l=normalize(vec3(sin(k*2.4+t)*.9,cos(k*1.7+t*.7)*.8,.55+.4*sin(k*5.)));s+=pow(max(0.,dot(d,l)),150.);}return s;}`;
  const gem = mat(`varying vec3 vN,vW,vL;varying float vId;attribute vec2 id;uniform float age,time;uniform vec3 hit;void main(){vec4 o=modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.);float t=age-.35-distance(o.xyz,hit)*.2-id.y*.35;float g=smoothstep(0.,.35,t)*(1.+.7*exp(-max(0.,t-.2)*6.)*step(.2,t));vec4 w=modelMatrix*instanceMatrix*vec4(position*g,1.);vW=w.xyz;vL=position;vN=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal);vId=id.x;gl_Position=projectionMatrix*viewMatrix*w;}`, `varying vec3 vN,vW,vL;varying float vId;${LAMP}
void main(){vec3 v=normalize(cameraPosition-vW),n=normalize(vN);
 // light goes in, bounces off the back of the stone and comes out split
 vec3 q=refract(-v,n,.42);float a=atan(vL.y,vL.x)+vId*6.283;float seg=floor(a*2.546)/2.546;vec3 back=normalize(vec3(cos(seg)*.72,sin(seg)*.72,.68+.2*sin(vId*40.)));vec3 r=reflect(q,back);r=normalize(r+(vec3(h11(seg*7.+vId*91.),h11(seg*3.+vId*57.),.5)-.5)*.9);
 float t=time*.22+mouse.x*.35;vec3 e=vec3(dots(normalize(r+vec3(.055,0.,0.)),t),dots(r,t),dots(normalize(r-vec3(.055,0.,0.)),t));
 float tone=.5+.5*sin(dot(r,vec3(7.,9.,5.))+vId*20.+t*2.);vec3 c=vec3(.55,.60,.70)*(.03+.85*tone*tone*tone*tone);c+=e*6.5+dots(reflect(-v,n),t*1.2)*2.6;
 vec2 m=vW.xy-mouse.xy;c*=1.+exp(-dot(m,m)*1.1)*.9;gl_FragColor=vec4(c,1.);}`);
  const onyx = mat(PASS, `${IN}${LAMP}void main(){vec3 v=normalize(cameraPosition-vW),n=normalize(vN);if(dot(n,v)<0.)n=-n;vec3 r=reflect(-v,n);float f=pow(1.-max(dot(n,v),0.),3.);vec3 c=vec3(.004,.004,.006)+vec3(.30,.32,.38)*f*.4;c+=vec3(.42,.44,.5)*smoothstep(.45,.9,r.y+vW.y*.06)*.025+vec3(.5,.52,.6)*smoothstep(.10,.03,abs(r.x-.45+vW.x*.05))*.22;c+=dots(r,time*.22)*.5;gl_FragColor=vec4(c,1.);}`, {}, { side: THREE.DoubleSide });
  const star = mat('attribute vec2 id;uniform float age,time;uniform vec2 res;uniform vec3 mouse;varying float vB;void main(){vec4 w=modelMatrix*vec4(position,1.);vec2 m=w.xy-mouse.xy;float T=time*(.25+id.x*.3)+id.y*20.;float k=fract(T);vB=smoothstep(0.,.12,k)*smoothstep(.34,.12,k)*(step(.45,fract(id.x*53.+floor(T)*.37))+exp(-dot(m,m))*.8)*smoothstep(1.2,2.,age);gl_Position=projectionMatrix*viewMatrix*w;gl_PointSize=res.y*.075*(.35+id.y*.8)*step(.01,vB);}', 'varying float vB;void main(){vec2 p=gl_PointCoord*2.-1.;float s=max(0.,1.-abs(p.x)*22.)*pow(max(0.,1.-abs(p.y)),2.)+max(0.,1.-abs(p.y)*22.)*pow(max(0.,1.-abs(p.x)),2.);float r=length(p);vec3 c=vec3(s)+vec3(1.,.9,.8)*pow(max(0.,1.-r*3.),2.)*1.6;c+=vec3(.9,.3,.2)*max(0.,1.-abs(r-.34)*24.)*.10+vec3(.2,.4,1.)*max(0.,1.-abs(r-.40)*24.)*.12;gl_FragColor=vec4(c*vB,1.);}', {}, { ...GLOW, depthTest: false });
  return {
    scene, bloom: 0.5, camera: { fov: 26 }, letterShape: { depth: 0.2, bevel: 0.012, font: dm },
    dress(geo, kind, _m, index = 0) {
      const at = [], Z = new THREE.Vector3(0, 0, 1);
      if (kind === 'letter') {
        const { outer, holes, w } = shapes[index], step = 0.048, box = new THREE.Box2().setFromPoints(outer);
        for (let y = box.min.y, r = 0; y < box.max.y; y += step * 0.88, r++) for (let x = box.min.x + (r % 2) * step * 0.5; x < box.max.x; x += step) {
          if (!inside(x, y, outer) || holes.some((h) => inside(x, y, h))) continue;
          const d = gap(x, y, [outer, ...holes]); if (d > 0.012) at.push([x - w / 2, y - 0.5, 0.108, 0, 0, 1, Math.min(step * 0.53, d + 0.006)]);
        }
      } else for (const e of edges(geo, 30, 0.1)) {
        const len = Math.hypot(e[0] - e[3], e[1] - e[4], e[2] - e[5]), n = Math.max(2, Math.round(len / 0.075)), mid = [(e[0] + e[3]) / 2, 0.35, (e[2] + e[5]) / 2 + 0.6], l = Math.hypot(...mid);
        for (let i = 0; i < n; i++) { const f = (i + 0.5) / n; at.push([e[0] + (e[3] - e[0]) * f, e[1] + (e[4] - e[1]) * f, e[2] + (e[5] - e[2]) * f, mid[0] / l, mid[1] / l, mid[2] / l, 0.036]); }
      }
      const g = cut.clone(), m = new THREE.InstancedMesh(g, gem, at.length), id = new Float32Array(at.length * 2).map(Math.random), M = new THREE.Matrix4(), q = new THREE.Quaternion(), n = new THREE.Vector3();
      at.forEach((a, i) => { q.setFromUnitVectors(Z, n.set(a[3], a[4], a[5]).normalize()); m.setMatrixAt(i, M.compose(new THREE.Vector3(a[0], a[1], a[2]), q, new THREE.Vector3(a[6], a[6], a[6]))); });
      g.setAttribute('id', new THREE.InstancedBufferAttribute(id, 2));
      const some = at.filter(() => Math.random() < (kind === 'letter' ? 0.03 : 0.012)), s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.BufferAttribute(new Float32Array(some.flatMap((a) => [a[0] + a[3] * 0.03, a[1] + a[4] * 0.03, a[2] + a[5] * 0.03])), 3)); s.setAttribute('id', new THREE.BufferAttribute(new Float32Array(some.length * 2).map(Math.random), 2));
      return new THREE.Group().add(free(new THREE.Mesh(geo, onyx)), free(m), free(new THREE.Points(s, star), 10));
    },
    poses(o) {
      if (!o.wide) return phone(o, 0.25);
      const { W, V, rows } = o;
      return { letters: rows.one(W * 0.7, V, 0.98).map(([x, s], i) => ({ p: [x - W * 0.125, 0, -0.2], r: [0, (i - 3) * -0.06, 0], s, sway: 0.07 })), tower: { p: [W * 0.33, V * 0.07, 0.4], r: [0.38, 0.785, 0], s: 0.95, spin: 0.25 }, model: { p: [W * 0.2, 0, 0], r: [0.62, 0.6, 0], s: 1.9, spin: 0.25 } };
    },
  };
}
