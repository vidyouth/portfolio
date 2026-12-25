// Thunderhead: the building stands in the clouds at night, and lightning keeps finding it. Each strike lights the storm from inside.
import * as THREE from 'three';
import { fork, ribbons } from './bolts';
import abril from '../data/abril.json';
import { GLOW, IN, PASS, beside, edges, free, mat, phone, sky } from './common';
export default function storm() {
  const scene = new THREE.Scene(), lit = { value: [0, 1, 2].map(() => new THREE.Vector4(0, 1, 0, 0)), type: 'vec4', n: 3 };
  const CLOUD = `float cloud(vec2 p,float t){vec2 q=vec2(fbm(p+vec2(t*.05,0.)),fbm(p*1.1+vec2(3.,-t*.03)));return fbm(p*1.3+q*1.7+vec2(t*.03,0.));}`;
  const clouds = sky(`
 vec2 w=(uv-.5)*vec2(asp,1.)*6.3,p=w*.33;float d=cloud(p,time),e=cloud(p+vec2(-.05,.09),time);float rim=clamp((d-e)*5.,-1.,1.);
 c=mix(vec3(.001,.002,.005),vec3(.008,.013,.023),smoothstep(.35,.8,d))*(1.+rim*.8);
 for(int i=0;i<3;i++){vec4 l=lit[i];float r=length(w-l.xy);float inside=exp(-r*(.6+d*.3));
  c+=l.z*inside*(vec3(.50,.66,.86)*(min(pow(d,3.6)*6.,.42)+.004)+vec3(.9,.95,1.)*max(0.,rim)*.7);}
`, { uniforms: { lit }, functions: CLOUD });
  scene.add(clouds.back(` // rain, far off
 vec2 q=vec2(uv.x*asp*46.+uv.y*7.,uv.y*3.+time*3.4);float s=h21(vec2(floor(q.x),floor(q.y+h11(floor(q.x))*9.)));c+=vec3(.35,.45,.6)*step(.93,s)*smoothstep(.5,.0,abs(fract(q.x)-.5))*(.004+.05*(lit[0].z+lit[1].z));`, { lit }));

  // black chrome: it has no colour of its own, so all you see is the storm in it
  const chrome = (letter) => mat(PASS, `${IN}uniform vec4 lit[3];uniform sampler2D sky;uniform float time;uniform vec3 mouse;void main(){vec3 v=normalize(cameraPosition-vW),n=normalize(vN);if(dot(n,v)<0.)n=-n;
 n=normalize(n+.13*vec3(sin(vW.y*2.6+vW.x*1.4),cos(vW.x*2.3-vW.y*1.2),sin(vW.x*1.9+vW.y*2.7)));float f=1.-max(dot(n,v),0.);vec3 r=reflect(-v,n);
 vec3 e=texture2D(sky,clamp(vec2(.5+r.x*.40+vW.x*.05,.56+r.y*.42+vW.y*.05),vec2(.01),vec2(.99))).rgb;
 // a bright line where the storm meets the ground
 float hz=r.y+(vW.y+2.)*.17;vec3 c=vec3(.003,.004,.007)+e*(1.1+2.*f*f)+vec3(.30,.42,.62)*smoothstep(.16,.0,abs(hz-.10))*.32+vec3(.30,.40,.58)*smoothstep(.02,.85,hz)*.75;c*=mix(.25,1.,smoothstep(-.25,.05,hz));if(FACE>.5)c+=vec3(.50,.64,.90)*pow(max(0.,normalize(vN).z),5.)*mix(.16,.95,smoothstep(-.45,.5,vP.y+.12*sin(vW.x*1.7+vW.y)))*(.55+.45*smoothstep(-.1,.1,n.x+n.y*.6));
 for(int i=0;i<3;i++){vec3 L=vec3(lit[i].xy,2.6)-vW;float d=length(L);L/=d;float a=lit[i].z/(1.+d*d*.06);c+=a*(vec3(.85,.93,1.)*pow(max(0.,dot(r,L)),26.)*1.7+vec3(.45,.62,.95)*pow(f,2.)*.7+vec3(.5,.66,1.)*smoothstep(.12,.0,abs(r.x-L.x))*.45);}
 vec2 m=vW.xy-mouse.xy;c+=vec3(.5,.68,1.)*exp(-dot(m,m)*1.4)*(.02+f*.4);gl_FragColor=vec4(c,1.);}`.replace('FACE', letter ? '1.' : '0.'), { lit, sky: clouds.tex }, { side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  const metals = [chrome(false), chrome(true)];
  // after each strike the charge runs down through the edges
  const charge = { value: [0, 1, 2].map(() => new THREE.Vector4(0, 0, 0, 99)) };
  const veins = mat('varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}', 'varying vec3 vW;uniform vec4 charge[3];uniform float time;void main(){float a=.05;for(int i=0;i<3;i++){float d=distance(vW,charge[i].xyz),t=charge[i].w;float front=t*5.5;a+=exp(-abs(d-front)*2.4)*exp(-t*1.1)*2.6+step(d,front)*exp(-t*1.7)*exp(-d*.35)*(.12+.5*vn(vec2(d*9.-t*30.,vW.y*4.)));}gl_FragColor=vec4(mix(vec3(.25,.45,1.),vec3(.9,.96,1.),clamp(a*.6,0.,1.))*a,1.);}', { charge }, GLOW);
  // cloud drifting in front, thick at the bottom
  const mist = free(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat('varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}', `varying vec2 vUv;uniform vec2 res;uniform float time,age;uniform vec4 lit[3];${CLOUD}void main(){float asp=res.x/res.y;vec2 w=(vUv-.5)*vec2(asp,1.)*6.3;float d=cloud(w*.42+vec2(time*.03,5.),time*1.6);float a=smoothstep(.34,.72,d+(.22-vUv.y)*.8)*smoothstep(.42,.04,vUv.y)*.85;vec3 c=vec3(.004,.007,.012)+vec3(.010,.016,.026)*d;for(int i=0;i<3;i++)c+=lit[i].z*exp(-length(w-lit[i].xy)*.62)*vec3(.5,.66,.86)*d*d*1.5;gl_FragColor=vec4(c,a);}`, { lit }, { transparent: true, depthWrite: false, depthTest: false })), 11);
  scene.add(mist);
  const bolts = ribbons(1400, '#7fb0ff'); scene.add(bolts);
  const live = []; let next = 0.15, last = 0, turn = 0;
  return {
    scene, bloom: 0.5, grain: 0.03, camera: { fov: 28 }, letterShape: { depth: 0.2, bevel: 0.007, segments: 2, font: abril },
    before: (gl) => clouds.render(gl),
    dress(geo, kind) {
      const l = new THREE.BufferGeometry(); l.setAttribute('position', new THREE.BufferAttribute(new Float32Array(edges(geo, 24, 0.012).flatMap((e) => [...e])), 3));
      return new THREE.Group().add(free(new THREE.Mesh(geo, metals[+(kind === 'letter')])), free(new THREE.LineSegments(l, veins)));
    },
    update({ age, clock, s, W, parts, still }) {
      const dt = Math.min(0.1, Math.max(0, clock - last)); last = clock;
      if (age < 0.05) { live.length = 0; next = 0.55; }
      next -= dt;
      const strike = () => {
        // mostly the building, which is the tallest thing here; sometimes a letter
        const l = parts.letters[(turn * 3) % 7], t = parts.tower, tower = turn++ % 3 !== 1;
        const end = s > 0.5 ? [parts.model.position.x, parts.model.position.y + 0.9, 0.4] : tower ? [t.position.x, t.position.y + 1.72 * t.scale.x, t.position.z] : [l.position.x, l.position.y + l.scale.x * 0.5, l.position.z + 0.1];
        const from = [end[0] + (Math.random() - 0.5) * W * 0.45, 3.9, -1.2 + Math.random()];
        live.push({ t: 0, end, from, p: fork(from, end, { arms: 8, width: 2.1, rough: 0.27 }) });
        if (live.length > 3) live.shift();
      };
      if (next <= 0 || (still && !live.length)) { strike(); next = 1.7 + Math.random() * 2.2; }
      lit.value.forEach((v) => (v.z = 0)); charge.value.forEach((v) => (v.w = 99));
      const shown = [];
      live.forEach((b, i) => {
        b.t += dt;
        const e = (still ? 0.75 : 1) * Math.exp(-b.t * 3.1) * (1 + 0.35 * Math.exp(-(((b.t - 0.17) * 16) ** 2)));
        charge.value[i].set(...b.end, still ? 0.28 : b.t); lit.value[i].set((b.from[0] + b.end[0]) / 2, i === 1 ? 1.9 : (b.from[1] + b.end[1]) / 2, e * (W > 6 ? 1.5 : 0.55), 0);
        if (e > 0.02) for (const r of b.p) shown.push({ ...r, glow: e * 1.3 });
      });
      bolts.show(shown);
    },
    poses(o) {
      if (!o.wide) { const p = phone(o, 0.2); p.tower.p[1] = -0.05; return p; }
      const { W, V, rows } = o, r = rows.one(W * 0.95, V * 0.5, 0.97);
      return { letters: r.map(([x, s]) => ({ p: [x, -V * 0.2, -0.3], r: [0, 0, 0], s })), tower: { p: [W * 0.17, -V * 0.01, 0.9], r: [0.3, 0.785, 0], s: 0.74, spin: 0.18 }, model: { ...beside(W, 0.2, 1.6), p: [W * 0.2, -0.6, 0] } };
    },
  };
}
