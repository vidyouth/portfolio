// Orbit: the ground drops away. The building comes apart into eight floating rooms above the night side of a planet, just as the sun comes up.
import * as THREE from 'three';
import { backdrop, free, mat, phone } from './common';
export default function orbit() {
  const scene = new THREE.Scene(), globe = { value: new THREE.Vector4(0, -1.55, 1.55, 0), type: 'vec4' };
  const sky = backdrop(`
 vec2 p=(uv-.5)*vec2(asp,1.)-globe.xy;float R=globe.z,r=length(p),h=r-R;float sunA=mix(2.45,1.76,smoothstep(.1,2.6,age));vec2 S=vec2(cos(sunA),sin(sunA))*R;float near=length(p-S);
 vec2 g=uv*res/2.2;float s=h21(floor(g));c=vec3(.6,.72,1.)*step(.9975,s)*(.25+fract(s*577.)*.8)*smoothstep(0.,.05,h);
 float day=exp(-near*1.25)*1.6+.10;
 // the thin line of air
 c+=vec3(.10,.36,1.)*exp(-max(0.,h)*26.)*step(0.,h)*day*1.05+vec3(.55,.80,1.)*exp(-abs(h)*190.)*day*1.1;
 if(h<0.){float z=sqrt(max(0.,R*R-r*r));vec3 n=vec3(p,z)/R;vec2 q=vec2(atan(n.x,n.z),n.y)*vec2(5.5,8.)+vec2(time*.012,0.);
  float land=smoothstep(.47,.56,fbm(q*.62+3.));float cl=fbm(q*1.6+vec2(time*.01,fbm(q*2.3)*1.3));cl=smoothstep(.45,.78,cl);
  vec2 i=floor(q*24.),f=fract(q*24.)-.5;float town=pow(fbm(q*2.1+11.),3.)*5.;float lights=step(.62,h21(i))*smoothstep(.38,.02,length(f-(h22(i)-.5)*.5))*town*land;
  float edge=pow(1.-n.z,3.);
  c=vec3(.0015,.004,.012)+vec3(.006,.016,.042)*cl+vec3(1.,.62,.26)*lights*(1.-cl*.85)*.95*smoothstep(.0,.35,n.z);
  c+=vec3(.05,.20,.62)*edge*day*.55+vec3(.75,.42,.26)*cl*exp(-near*4.2)*.55;
  // storms down below, seen from above
  for(int k=0;k<4;k++){float t=time*.33+float(k)*.27,b=floor(t);vec2 w=(h22(vec2(b,float(k)))-.5)*vec2(asp*.95,.34)+vec2(-globe.x,R-.2);float e=exp(-fract(t)*7.)*(1.+.5*sin(fract(t)*60.)*exp(-fract(t)*18.));c+=vec3(.55,.68,1.)*exp(-length((p-w)*vec2(1.,1.7))*17.)*e*(.12+cl)*1.5;}
 }
 // sunrise
 c+=vec3(1.,.95,.88)*(exp(-near*30.)*4.5+exp(-near*8.)*.55)*smoothstep(-.075,.012,h+.02)+vec3(1.,.55,.25)*exp(-near*4.)*.13;c+=vec3(1.,.8,.6)*exp(-abs(p.y-S.y)*210.)*exp(-near*2.6)*.4;`, { globe });
  scene.add(sky);
  const sun = { value: new THREE.Vector3() };
  const hull = mat(`varying vec3 vN,vW,vP;varying float vT,vF;attribute float floor,tint;uniform float age,time;uniform vec3 mouse;
void main(){vec3 p=position;vec3 n=normal;
 #ifdef ROOMS
 float open=smoothstep(.35,2.4,age-floor*.05);float k=3.5-floor;float a=open*(sin(time*.17+floor*1.9)*.5+k*.16);mat2 m=mat2(cos(a),-sin(a),sin(a),cos(a));p.xz=m*p.xz;n.xz=m*n.xz;
 p.y+=k*.30*open+sin(time*.5+floor*2.)*.045*open;p.x+=sin(floor*2.4)*.30*open;p.z+=cos(floor*1.7)*.22*open;
 #endif
 vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;vP=p;vN=normalize(mat3(modelMatrix)*n);vT=tint;vF=floor;gl_Position=projectionMatrix*viewMatrix*w;}`, `varying vec3 vN,vW,vP;varying float vT,vF;uniform vec3 sun,mouse;uniform float age,time;
void main(){vec3 v=normalize(cameraPosition-vW),n=normalize(vN);if(dot(n,v)<0.)n=-n;vec3 L=normalize(sun-vW);float f=1.-max(dot(n,v),0.),up=smoothstep(.2,2.4,age);
 vec3 base=vT>1.5&&vT<2.5?vec3(.05,.052,.06):vT<.5&&vT>-.5&&LETTER<.5?vec3(.62,.20,.07):vec3(.78,.78,.76);
 float seam=smoothstep(.0,.012,abs(fract(vP.x*3.+.02)-.5))*smoothstep(.0,.012,abs(fract(vP.y*3.+.13)-.5));
 vec3 c=base*(vec3(.006,.009,.018)+vec3(.05,.13,.36)*pow(max(0.,-n.y*.85+.18),1.4)*.8+vec3(1.,.88,.74)*max(0.,dot(n,L))*1.55*up)*mix(.72,1.,seam);
 c+=vec3(1.,.80,.60)*pow(f,3.)*max(0.,dot(-v,L)*.5+.5)*1.25*up+vec3(.10,.32,1.)*pow(f,2.5)*max(0.,-n.y+.25)*.75;c+=vec3(1.,.95,.9)*pow(max(0.,dot(reflect(-v,n),L)),60.)*1.7*up;
 vec2 m=vW.xy-mouse.xy;c+=base*vec3(.5,.65,1.)*exp(-dot(m,m)*1.1)*.18;gl_FragColor=vec4(c,1.);}`.replace('LETTER', 'letter'), { sun, letter: { value: 0 } }, { side: THREE.DoubleSide });
  hull.fragmentShader = hull.fragmentShader.replace('uniform vec3 sun', 'uniform float letter;uniform vec3 sun');
  const make = (letter, rooms) => { const m = hull.clone(); for (const k in hull.uniforms) if (k !== 'letter') m.uniforms[k] = hull.uniforms[k]; m.uniforms.letter = { value: letter }; if (rooms) m.defines = { ROOMS: 1 }; return m; };
  const mats = { letter: make(1), tower: make(0, true), model: make(0) };
  return {
    scene, bloom: 0.5, camera: { fov: 30 }, letterShape: { depth: 0.3, bevel: 0.02 },
    dress: (geo, kind) => free(new THREE.Mesh(geo, mats[kind])),
    update({ s, W, clock, parts, age }) {
      const wide = W > 6, R = wide ? 1.75 : 1.05; globe.value.set(wide ? 0.12 : 0.05, -R - 0.17 + s * 0.05, R, 0);
      const a = 2.45 + (1.76 - 2.45) * Math.min(1, Math.max(0, (age - 0.1) / 2.5)); sun.value.set((globe.value.x + Math.cos(a) * R) * 6.3, (globe.value.y + Math.sin(a) * R) * 6.3 + 0.4, -3.2);
      parts.letters.forEach((l, i) => { l.rotation.x += Math.sin(clock * 0.31 + i * 1.7) * 0.1; l.rotation.z += Math.sin(clock * 0.23 + i * 2.9) * 0.05; });
    },
    poses(o) {
      if (!o.wide) { const p = phone(o, 0.16); p.tower = { p: [0, -0.25, 0], r: [0.3, 0.785, 0.12], s: 0.34, spin: 0.16 }; return p; }
      const { W, V, rows } = o, gap = W * 0.2, r = rows.one(W * 0.93 - gap, V, 1.08).map(([x, s], i) => [x + (i < 3 ? -gap / 2 : gap / 2), s]);
      return { letters: r.map(([x, s], i) => ({ p: [x, V * [0.03, 0.07, 0.01, 0.06, 0.0, 0.08, 0.03][i], [-0.4, 0.2, -0.1, 0.3, -0.5, 0, 0.2][i]], r: [[0.1, -0.12, 0.06, -0.08, 0.14, -0.1, 0.05][i], [0.22, -0.3, 0.16, 0.26, -0.2, 0.18, -0.3][i], [-0.06, 0.08, 0.03, -0.07, 0.05, -0.06, 0.08][i]], s, sway: 0.09 })), tower: { p: [r[2][0] + r[2][1] * 0.38 + gap / 2, V * 0.06, 0.6], r: [0.3, 0.785, 0.16], s: Math.min(0.56, W * 0.053), spin: 0.16 }, model: { p: [W * 0.2, V * 0.06, 0], r: [0.55, 0.6, 0.1], s: 1.5, spin: 0.22 } };
    },
  };
}
