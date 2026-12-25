// Prism: the lightning becomes one white beam. The building is the crystal in its way, and the name catches every colour that comes out.
import * as THREE from 'three';
import { GLOW, IN, PASS, backdrop, edges, free, mat, phone } from './common';
const FAN = `uniform vec4 heart;uniform vec2 tilt;
vec3 rainbow(float x){vec3 c=vec3(smoothstep(.62,.12,x)+smoothstep(.80,1.,x)*.45,smoothstep(.12,.42,x)*smoothstep(.80,.50,x),smoothstep(.46,.72,x));return c*c*vec3(1.15,.95,1.3)*smoothstep(-.02,.07,x)*smoothstep(1.02,.93,x);}
// how much of each colour reaches a point in the air
vec3 fan(vec2 w,float age){vec2 d=w-heart.xy;float r=length(d),a=0.;vec2 t=vec2(cos(tilt.y),sin(tilt.y));a=atan(t.x*d.y-t.y*d.x,dot(t,d));float open=smoothstep(.45,1.7,age);float wide=heart.z*open+.004;float x=.5-a/wide;return rainbow(x)*step(0.,dot(t,d))*smoothstep(age*14.-5.,age*14.-7.,r);}`;
export default function prism() {
  const scene = new THREE.Scene(), heart = { value: new THREE.Vector4(-2, 0, 0.95, 0), type: 'vec4' }, tilt = { value: new THREE.Vector2(0.2, 0), type: 'vec2' };
  const back = backdrop(`vec2 w=(uv-.5)*vec2(asp,1.)*6.3,d=w-heart.xy;vec3 f=fan(w,age);float r=length(d);float dust=.72+.5*fbm(w*1.1+vec2(-time*.10,time*.03));
 c=vec3(.0025,.003,.005)+f*(.10+.55*exp(-r*.42))*dust*.62;
 // the beam
 vec2 t=vec2(cos(tilt.x),sin(tilt.x));float along=dot(d,t),off=abs(d.x*t.y-d.y*t.x);float lit=step(along,0.)*smoothstep(-(age*30.-2.),-(age*30.-4.),along);c+=lit*(vec3(1.)*exp(-off*off*2600.)*3.2+vec3(.75,.85,1.)*exp(-off*13.)*.22*dust+vec3(.6,.7,1.)*exp(-off*2.5)*.03);`, { heart, tilt });
  back.material.fragmentShader = back.material.fragmentShader.replace('uniform vec4 heart;', '').replace('uniform vec2 tilt;', '').replace('void main()', `${FAN}\nvoid main()`);
  scene.add(back);
  const paper = mat(PASS, `${IN}${FAN}uniform float age,time;uniform vec3 mouse;void main(){vec3 v=normalize(cameraPosition-vW),n=normalize(vN);if(dot(n,v)<0.)n=-n;vec3 L=normalize(vec3(heart.xy,2.6)-vW);float r=length(vW.xy-heart.xy),f=1.-max(dot(n,v),0.);vec3 light=fan(vW.xy,age);
 vec3 c=vec3(.014,.016,.022)+light+.05*dot(light,vec3(.4))*(.35+1.25*max(0.,dot(n,L)))*(1.25/(1.+r*.10))+light*pow(max(0.,dot(reflect(-v,n),L)),24.)*1.6+(light+.02)*pow(f,3.)*.8;gl_FragColor=vec4(c,1.);}`, { heart, tilt }, { side: THREE.DoubleSide });
  const crystal = mat(PASS, `${IN}uniform float age,time;uniform vec3 mouse;vec3 hue(float x){return .5+.5*cos(6.283*(x+vec3(0.,.33,.67)));}
void main(){vec3 v=normalize(cameraPosition-vW),n=normalize(vN);if(dot(n,v)<0.)n=-n;float f=1.-max(dot(n,v),0.);vec3 r=refract(-v,n,.66);float on=smoothstep(.1,.6,age);
 float g=dot(r,vec3(3.1,4.3,1.7))+dot(vW,vec3(.9,1.3,.5));vec3 split=vec3(pow(.5+.5*sin(g*3.),9.),pow(.5+.5*sin(g*3.+.42),9.),pow(.5+.5*sin(g*3.+.84),9.));
 vec3 c=vec3(.010,.013,.02)+pow(f,2.6)*vec3(.55,.65,.8)*.55+split*.62*on+hue(g*.35)*(.05+pow(f,1.5)*.4)*on;c+=smoothstep(.93,.99,dot(reflect(-v,n),normalize(vec3(-.6,.5,.65))))*1.6*on;gl_FragColor=vec4(c,1.);}`, {}, { ...GLOW, depthTest: true, side: THREE.DoubleSide });
  const line = new THREE.LineBasicMaterial({ color: new THREE.Color(0.5, 0.58, 0.7), transparent: true, opacity: 0.38, blending: THREE.AdditiveBlending, depthWrite: false });
  return {
    scene, bloom: 0.5, camera: { fov: 26 }, letterShape: { depth: 0.34, bevel: 0.012 },
    dress(geo, kind) {
      if (kind === 'letter') return free(new THREE.Mesh(geo, paper));
      const l = new THREE.BufferGeometry(); l.setAttribute('position', new THREE.BufferAttribute(new Float32Array(edges(geo, 30, 0.05).flatMap((e) => [...e])), 3));
      const near = free(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2 })), -1);
      return new THREE.Group().add(near, free(new THREE.Mesh(geo, crystal)), free(new THREE.LineSegments(l, line)));
    },
    update({ s, W, mouse, parts }) {
      const wide = W > 6, o = s > 0.5 ? parts.model : parts.tower; heart.value.set(o.position.x, o.position.y, wide ? 1.3 : 1.15, 0);
      if (!wide) { tilt.value.set(-1.95 + mouse.x * 0.05, -1.25); heart.value.z = 1.7; } else tilt.value.set(0.2 + mouse.y * 0.05, (s > 0.5 ? 2.75 : -0.05) + mouse.y * 0.035);
      if (wide && s > 0.5) { tilt.value.set(0.2 + mouse.y * 0.05, 0); heart.value.z = 1.1; }
    },
    poses(o) {
      const { W, V, rows, wide } = o;
      if (!wide) { const p = phone(o, 0.3); p.tower.s = 0.44; p.tower.p = [-W * 0.08, 0.15, 0.4]; return p; }
      const right = rows.two(V * 0.295), shift = W * 0.465 - (right[6][0] + right[6][2] * 0.5);
      return { letters: right.map(([x, y, s], i) => ({ p: [x + shift, y + V * 0.02, -0.3], r: [0, -0.16, 0], s })), tower: { p: [-W * 0.27, V * 0.05, 0.6], r: [0.38, 0.785, 0], s: 0.84, spin: 0.3 }, model: { p: [W * 0.12, -V * 0.06, 0], r: [0.62, 0.6, 0], s: 1.5, spin: 0.3 } };
    },
  };
}
