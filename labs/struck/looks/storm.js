// Thunderhead: the building stands in the clouds at night, and lightning keeps finding it. Each strike lights the storm from inside.
import * as THREE from 'three';
import { fork, ribbons } from './bolts';
import { IN, PASS, backdrop, beside, free, mat, phone } from './common';
export default function storm() {
  const scene = new THREE.Scene(), lit = { value: [0, 1, 2].map(() => new THREE.Vector4(0, 1, 0, 0)), type: 'vec4', n: 3 };
  const CLOUD = `float cloud(vec2 p,float t){vec2 q=vec2(fbm(p+vec2(t*.05,0.)),fbm(p*1.1+vec2(3.,-t*.03)));return fbm(p*1.3+q*1.7+vec2(t*.03,0.));}`;
  const sky = backdrop(`
 vec2 w=(uv-.5)*vec2(asp,1.)*6.3,p=w*.33;float d=cloud(p,time),e=cloud(p+vec2(-.05,.09),time);float rim=clamp((d-e)*5.,-1.,1.);
 c=mix(vec3(.002,.004,.008),vec3(.014,.022,.036),smoothstep(.35,.8,d))*(1.+rim*.8);
 for(int i=0;i<3;i++){vec4 l=lit[i];float r=length(w-l.xy);float inside=exp(-r*(.6+d*.3));
  c+=l.z*inside*(vec3(.50,.66,.86)*(min(pow(d,3.6)*6.,.42)+.004)+vec3(.9,.95,1.)*max(0.,rim)*.7);}
 // rain, far off
 vec2 q=vec2(uv.x*asp*46.+uv.y*7.,uv.y*3.+time*3.4);float s=h21(vec2(floor(q.x),floor(q.y+h11(floor(q.x))*9.)));c+=vec3(.35,.45,.6)*step(.93,s)*smoothstep(.5,.0,abs(fract(q.x)-.5))*(.004+.05*(lit[0].z+lit[1].z));`, { lit });
  sky.material.fragmentShader = sky.material.fragmentShader.replace('void main()', `${CLOUD}\nvoid main()`);
  scene.add(sky);
  const wet = mat(PASS, `${IN}uniform vec4 lit[3];uniform float time;uniform vec3 mouse;void main(){vec3 v=normalize(cameraPosition-vW),n=normalize(vN);if(dot(n,v)<0.)n=-n;n=normalize(n+(vec3(vn(vW.xy*16.),vn(vW.yx*16.+4.),vn(vW.xy*13.+9.))-.5)*.16);
 float f=pow(1.-max(dot(n,v),0.),3.);vec3 c=vec3(.007,.010,.016)+vec3(.05,.075,.11)*(max(0.,n.y)*.5+f*1.3);
 for(int i=0;i<3;i++){vec3 L=vec3(lit[i].xy,i==1?2.2:3.4)-vW;float r=length(L);L/=r;float a=lit[i].z/(1.+r*r*.075);c+=a*(vec3(.42,.55,.72)*max(0.,dot(n,L))*.95+vec3(.9,.96,1.)*pow(max(0.,dot(n,normalize(L+v))),46.)*2.+vec3(.6,.75,.95)*f*.45);}
 vec2 m=vW.xy-mouse.xy;c+=vec3(.5,.65,.9)*exp(-dot(m,m)*1.4)*(.02+f*.3);gl_FragColor=vec4(c,1.);}`, { lit }, { side: THREE.DoubleSide });
  // cloud drifting in front, thick at the bottom
  const mist = free(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat('varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}', `varying vec2 vUv;uniform vec2 res;uniform float time,age;uniform vec4 lit[3];${CLOUD}void main(){float asp=res.x/res.y;vec2 w=(vUv-.5)*vec2(asp,1.)*6.3;float d=cloud(w*.42+vec2(time*.03,5.),time*1.6);float a=smoothstep(.34,.72,d+(.22-vUv.y)*.8)*smoothstep(.42,.04,vUv.y)*.85;vec3 c=vec3(.004,.007,.012)+vec3(.010,.016,.026)*d;for(int i=0;i<3;i++)c+=lit[i].z*exp(-length(w-lit[i].xy)*.62)*vec3(.5,.66,.86)*d*d*1.5;gl_FragColor=vec4(c,a);}`, { lit }, { transparent: true, depthWrite: false, depthTest: false })), 11);
  scene.add(mist);
  const bolts = ribbons(1400, '#7fb0ff'); scene.add(bolts);
  const live = []; let next = 0.15, last = 0, turn = 0;
  return {
    scene, bloom: 0.5, grain: 0.03, camera: { fov: 28 }, letterShape: { depth: 0.32, bevel: 0.02 },
    dress: (geo) => free(new THREE.Mesh(geo, wet)),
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
      lit.value.forEach((v) => (v.z = 0));
      const shown = [];
      live.forEach((b, i) => {
        b.t += dt;
        const e = (still ? 0.75 : 1) * Math.exp(-b.t * 3.1) * (1 + 0.35 * Math.exp(-(((b.t - 0.17) * 16) ** 2)));
        lit.value[i].set((b.from[0] + b.end[0]) / 2, i === 1 ? 1.9 : (b.from[1] + b.end[1]) / 2, e * (W > 6 ? 1.5 : 0.55), 0);
        if (e > 0.02) for (const r of b.p) shown.push({ ...r, glow: e * 1.3 });
      });
      bolts.show(shown);
    },
    poses(o) {
      if (!o.wide) { const p = phone(o, 0.2); p.tower.p[1] = -0.05; return p; }
      const { W, V, rows } = o, r = rows.one(W * 0.95, V * 0.5, 0.98);
      return { letters: r.map(([x, s]) => ({ p: [x, -V * 0.2, -0.3], r: [0, 0, 0], s })), tower: { p: [W * 0.17, -V * 0.01, 0.9], r: [0.3, 0.785, 0], s: 0.74, spin: 0.18 }, model: { ...beside(W, 0.2, 1.6), p: [W * 0.2, -0.6, 0] } };
    },
  };
}
