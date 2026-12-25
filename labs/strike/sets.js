// The pieces that need more than a flat picture: the sparks, the streets and the comic's big word.
import * as THREE from 'three';
import { NOISE, edges } from '../struck/looks/common';
import { outlines } from '../struck/shapes';
import { HEAD } from './strikes';

/** How far the fire has got, in screen heights. The same sum is in `BURN`, for the shaders. */
const burnt = (r) => 0.04 + (r / 1.9) ** 0.8;
export const BURN = 'float burn(vec2 u){vec2 q=(u-at)*vec2(asp,1.);return 1.9*pow(max(0.,T-.04),1.25)-length(q)-(fbm(u*vec2(asp,1.)*4.+seed)-.5)*.42-(vn(u*vec2(asp,1.)*30.)-.5)*.035;}';
const LIT = { transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending };
const OUT = '\n#include <colorspace_fragment>\n';

/** Sparks that write the name and the building in the dark, once the page has burnt away. */
export function sparkler(P, tower) {
  const PATHS = 16, U = { ...P, place: { value: Array.from({ length: 8 }, () => new THREE.Matrix4()) }, time: { value: Array.from({ length: PATHS }, () => new THREE.Vector2(9, 1)) }, high: { value: 1 } };
  // paths: every letter in one go, front and back at once; the building in nine bands
  const paths = outlines().map(({ outer, holes, w }, who) => {
    const line = []; for (const ring of [outer, ...holes]) { const at = ring.map((p) => [p.x - w / 2, p.y - 0.5, 0]); at.push(at[0]); at.forEach((p, i) => line.push([p, i > 0])); }
    return { who, line, deep: 0.13 };
  });
  const segs = edges(tower, 30, 0.05), low = Math.min(...segs.map((s) => s[1])), tall = Math.max(...segs.map((s) => s[1])) - low, bands = Array.from({ length: PATHS - 7 }, () => []);
  for (const s of segs) bands[Math.min(PATHS - 8, Math.floor((((s[1] + s[4]) / 2 - low) / tall) * (PATHS - 7)))].push(s);
  for (const band of bands) {
    const line = []; let at = band[0]?.slice(0, 3) ?? [0, 0, 0];
    while (band.length) {
      let best = 0, near = 1e9, turned = false;
      band.forEach((s, i) => { const a = Math.hypot(s[0] - at[0], s[1] - at[1], s[2] - at[2]), b = Math.hypot(s[3] - at[0], s[4] - at[1], s[5] - at[2]); if (Math.min(a, b) < near) { near = Math.min(a, b); best = i; turned = b < a; } });
      const [s] = band.splice(best, 1), a = [...s.slice(0, 3)], b = [...s.slice(3)]; line.push([turned ? b : a, false], [turned ? a : b, true]); at = turned ? a : b;
    }
    paths.push({ who: 7, line, deep: 0 });
  }
  for (const p of paths) { p.run = [0]; p.line.forEach(([q, on], i) => { if (i) { const o = p.line[i - 1][0]; p.run.push(p.run[i - 1] + (on ? Math.hypot(q[0] - o[0], q[1] - o[1], q[2] - o[2]) : 0)); } }); p.length = p.run.at(-1) || 1; }
  const spot = (p, s) => { const at = s * p.length; let a = 0, b = p.run.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (p.run[m] <= at) a = m; else b = m; } const k = p.run[b] > p.run[a] ? Math.min(1, (at - p.run[a]) / (p.run[b] - p.run[a])) : 0, o = p.line[a][0], q = p.line[b][0]; return [0, 1, 2].map((n) => o[n] + (q[n] - o[n]) * k); };
  const cloud = (list, material, lines) => {
    const g = new THREE.BufferGeometry(); for (const [k, n] of [['position', 3], ['info', 3], ['dice', 4]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(list.flatMap((x) => x[k])), n));
    const o = new (lines ? THREE.LineSegments : THREE.Points)(g, material); o.frustumCulled = false; return o;
  };
  const dice = () => [Math.random(), Math.random(), Math.random(), Math.random()], sum = paths.reduce((n, p, i) => n + (i < 7 ? p.length : 0), 0);
  // info: which object, which path, how far along it
  const strokes = paths.flatMap((p, n) => Array.from({ length: n < 7 ? Math.round((17000 * p.length) / sum) : 1900 }, (_, i) => { const s = Math.random(), q = spot(p, s); q[2] += i % 2 ? p.deep : -p.deep; return { position: q, info: [p.who, n, s], dice: dice() }; }));
  const sparks = paths.flatMap((p, n) => Array.from({ length: n < 7 ? 1000 : 420 }, () => { const s = Math.random(), q = spot(p, s), d = dice(); q[2] += p.deep; return [0, 1].map((end) => ({ position: q, info: [p.who, n + end * 0.5, s], dice: d })); }).flat());
  const HEAD_V = `${NOISE}uniform mat4 place[8];uniform vec2 time[16];uniform float T,clock,high,asp,seed;uniform vec2 at;attribute vec3 info;attribute vec4 dice;varying vec4 vC;`, FRAG = `varying vec4 vC;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vC.rgb*vC.a*smoothstep(.5,.12,d),1.);${OUT}}`;
  const ink = new THREE.ShaderMaterial({ ...LIT, uniforms: U, fragmentShader: FRAG, vertexShader: `${HEAD_V}void main(){vec2 w=time[int(info.y)];float age=T-(w.x+info.z*w.y);vec4 p=place[int(info.x)]*vec4(position,1.);p.xyz+=(dice.xyz-.5)*(.012+.05*exp(-max(age,0.)*9.));
 gl_Position=projectionMatrix*viewMatrix*p;float tw=.6+.4*sin(clock*(5.+dice.x*9.)+dice.y*50.),hot_=exp(-max(age,0.)*4.5);vec3 c=mix(mix(vec3(.45,.62,1.),vec3(1.,.95,.88),dice.z),vec3(1.,.72,.34)*2.1,hot_);
 vC=vec4(c*(.50*tw+hot_),step(0.,age)*(1.-smoothstep(1.95,2.7,T)));gl_PointSize=max(1.,high*(.0024+.0022*pow(dice.w,5.)+(info.x>6.5?.0006:.0022)*hot_));}` });
  const spray = new THREE.ShaderMaterial({ ...LIT, uniforms: U, fragmentShader: `varying vec4 vC;void main(){gl_FragColor=vec4(vC.rgb*vC.a,1.);${OUT}}`, vertexShader: `${HEAD_V}void main(){float n=floor(info.y),end=fract(info.y)*2.;vec2 w=time[int(n)];float life=.22+dice.w*dice.w*.62,age=T-(w.x+info.z*w.y),a=age-end*.055;vec4 p=place[int(info.x)]*vec4(position,1.);
 float an=dice.x*6.2832,up=1.4+4.6*dice.y*dice.y;vec3 v=vec3(cos(an),sin(an)*.9+.35,dice.z-.5)*up;a=max(0.,a);p.xyz+=v*(1.-exp(-a*3.2))/3.2;p.y-=2.7*a*a;gl_Position=projectionMatrix*viewMatrix*p;
 float k=age/life;vC=vec4(mix(vec3(2.6,2.1,1.4),vec3(1.9,.62,.14),clamp(k*1.3,0.,1.))*(1.-end*.75),step(0.,age)*step(k,1.)*(1.-k*k));}` });
  const tips = new THREE.ShaderMaterial({ ...LIT, uniforms: U, vertexShader: `${HEAD_V}void main(){vec2 w=time[int(info.y)];float on=step(w.x,T)*step(T,w.x+w.y);gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);gl_PointSize=high*(info.x>6.5?.15:.21)*(.75+.4*h21(vec2(floor(clock*30.),info.y)));vC=vec4(info.x>6.5?.42:.85,h21(vec2(info.y,3.)),0.,on);}`,
    fragmentShader: `varying vec4 vC;void main(){if(vC.a<.5)discard;vec2 q=gl_PointCoord-.5;float r=length(q),a=atan(q.y,q.x)+vC.y*6.;float ray=pow(abs(cos(a*3.5)),18.)+pow(abs(cos(a*5.+1.)),26.)*.6;vec3 c=vec3(2.6)*exp(-r*46.)+vec3(1.,.72,.38)*(exp(-r*13.)*.55+ray*exp(-r*11.)*.9);gl_FragColor=vec4(c*vC.x*smoothstep(.5,.25,r),1.);${OUT}}` });
  const embers = new THREE.ShaderMaterial({ ...LIT, uniforms: U, fragmentShader: FRAG, vertexShader: `${HEAD_V}${BURN}void main(){vec2 u=position.xy;float gone=burn(u);
 // roughly when the edge came past here
 float age=gone/(2.2*pow(max(.02,T),.25))-dice.z*.05,life=.45+dice.w*1.1,k=age/life;float a=max(0.,age);vec2 p=(u-.5)*vec2(asp,1.);p+=vec2((vn(vec2(u.x*9.+a*1.4,u.y*7.))-.5)*.5*a+(dice.x-.5)*.10*a,(.10+.34*dice.y)*a+.10*a*a);
 gl_Position=vec4(p*2./vec2(asp,1.),0.,1.);vC=vec4(mix(mix(vec3(2.,1.1,.42),vec3(1.5,.34,.06),clamp(k*2.,0.,1.)),vec3(.35,.5,1.),smoothstep(.55,1.,k)),step(0.,age)*step(k,1.)*(1.-k)*(.5+.5*sin(clock*22.+dice.x*60.)));gl_PointSize=high*(.0022+.0052*pow(dice.y*dice.w,2.));}` });
  const drift = Array.from({ length: 2600 }, () => ({ position: [Math.random(), Math.random(), 0], info: [0, 0, 0], dice: dice() })), points = cloud(paths.map((p, n) => ({ position: [0, 0, 0], info: [p.who, n, 0], dice: [0, 0, 0, 0] })), tips);
  const scene = new THREE.Scene().add(cloud(drift, embers), cloud(strokes, ink), cloud(sparks, spray, true), points), v = new THREE.Vector3();
  return {
    scene,
    /** A path starts as soon as the fire has cleared the place where it stands. `at` is where the bolt landed. */
    lay(w, [x, y], W, H, V) {
      U.high.value = H;
      paths.forEach((p, n) => { const o = p.who === 7 ? w.at.tower : w.at.letters[p.who], r = Math.hypot((o.p[0] + W / 2) / V - (x * W) / V, (o.p[1] + V / 2) / V - y); U.time.value[n].set(burnt(r) + 0.10 + (p.who === 7 ? (n - 7) * 0.035 : 0), p.who === 7 ? 0.85 : 0.72); });
    },
    move(w, T) {
      w.scene.updateMatrixWorld(); [...w.parts.letters, w.parts.tower].forEach((o, i) => U.place.value[i].copy(o.matrixWorld));
      const at = points.geometry.attributes.position; paths.forEach((p, n) => { const { x, y } = U.time.value[n], q = spot(p, Math.min(1, Math.max(0, (T - x) / y))); v.set(q[0], q[1], q[2] + p.deep).applyMatrix4(U.place.value[p.who]); at.setXYZ(n, v.x, v.y, v.z); }); at.needsUpdate = true;
    },
  };
}

/** The old page as the plan of a city: it is cut into blocks, the blocks grow, and the camera comes down between them. */
export function streets(P) {
  // the result goes into an 8 bit picture, so it's squeezed on the way in (and opened again by `grown`)
  const PACK = 'gl_FragColor=vec4(sqrt(clamp(c,0.,4.)*.25),1.);', LIFE = 'float n=clamp((T-.06-length((mid-(at-.5)*vec2(asp,-1.)))*.30)/.62,0.,1.);float q=1.-n,up=1.-q*q*q*(1.-1.6*n);float open=smoothstep(0.,.35,n);';
  const AIR = 'vec3 air(vec3 c,vec3 w){float d=length(w-cameraPosition);return mix(c,vec3(.62,.03,.16)*(.07+.42*exp(-max(w.y,0.)*5.)),(1.-exp(-d*.42))*smoothstep(.35,1.2,T));}';
  const block = new THREE.ShaderMaterial({
    uniforms: P, side: THREE.DoubleSide,
    vertexShader: `uniform float T,asp;uniform vec2 at;attribute vec2 mid,size;attribute vec3 dice;varying vec3 vW,vN,vD;varying vec2 vUv,vL,vS;varying float vH,vOn;
 void main(){${LIFE}vec2 foot=size*mix(1.,.80,open),m=mid;m.x+=sign(mid.x)*.055*open;vH=(.13+dice.x*dice.x*.62)*max(0.,up);vec3 w=vec3(m.x+position.x*foot.x,(position.y+.5)*vH,m.y+position.z*foot.y);
 vL=position.xz;vS=foot;vD=dice;vN=normal;vW=w;vOn=open;vUv=vec2((mid.x+position.x*size.x)/asp+.5,.5-(mid.y+position.z*size.y));gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
    fragmentShader: `${NOISE}${HEAD}${AIR}varying vec3 vW,vN,vD;varying vec2 vL,vS;varying float vH,vOn;
 void main(){vec3 c;if(vN.y>.5){vec2 e=(.5-abs(vL))*vS;float rim=exp(-min(e.x,e.y)*420.);c=in01(vUv)>.5?night(pageA(vUv),boltLight(vUv)*step(T,.7)):vec3(.012,.008,.016);c+=(hot*.9+.2)*rim*vOn*(.35+1.3*exp(-T*1.6));}
 else if(vN.y<-.5)discard;else{float x=(abs(vN.x)>.5?vL.y*vS.y:vL.x*vS.x);vec2 g=vec2(x/.0125,vW.y/.0165),i=floor(g),f=fract(g);float r=h21(i+floor(vD.yz*91.)+vN.xz*7.);
  float win=step(.16,f.x)*step(f.x,.84)*step(.24,f.y)*step(f.y,.80),on=step(.66,r)*step(vW.y,vH-.012);c=vec3(.016,.010,.020)+win*(vec3(.02,.016,.028)+on*mix(vec3(1.,.70,.42),mix(hot,vec3(1.,.9,.95),step(.9,r)),step(.8,r))*(.35+fract(r*31.)));
  // a few walls are signs
  float sign_=step(.72,fract(vD.y*17.+vN.x*.31)),lo=vH*.35,hi=vH*.88;vec2 b=vec2(abs(x)/(max(vS.x,vS.y)*.5),(vW.y-lo)/(hi-lo));float in_=step(b.x,.62)*step(0.,b.y)*step(b.y,1.);float art=step(.5,fract((b.x*mix(1.,-1.,step(.5,vD.z))+b.y*3.)*1.5));
  c=mix(c,mix(hot,vec3(1.,.93,.95),art)*1.15,sign_*in_);c+=hot*exp(-abs(vW.y-vH)*240.)*1.2+hot*.35*exp(-vW.y*26.);}
 c=air(c,vW);${PACK}}`,
  });
  const road = new THREE.ShaderMaterial({
    uniforms: P, vertexShader: 'varying vec2 vUv;varying vec3 vW;uniform float asp;void main(){vW=position;vUv=vec2(vW.x/asp+.5,.5-vW.z);gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}',
    fragmentShader: `${NOISE}${HEAD}${AIR}varying vec3 vW;void main(){vec2 mid=vW.xz;${LIFE}vec3 A=in01(vUv)>.5?night(pageA(vUv),0.):vec3(0.);
 float x=vW.x,lane=abs(abs(x)-.026),run=vW.z*3.2+(x>0.?1.:-1.)*T*3.4,car=pow(max(0.,1.-fract(run)),9.)*step(.3,h21(vec2(floor(run),sign(x))));
 float wet=vn(vec2(x*190.,vW.z*11.)),pool=fbm(vW.xz*vec2(40.,16.));vec3 s=vec3(.006,.003,.008)+mix(hot,vec3(1.,.75,.5),step(.55,vn(vec2(x*60.,vW.z*5.+9.))))*pow(wet,3.)*pool*.55+(x>0.?vec3(1.,.10,.06):vec3(1.,.92,.8))*exp(-lane*420.)*car*3.*step(abs(x),.06);s+=(hot+.2)*.8*exp(-T*2.2)*open;
 vec3 c=air(mix(A,s,open),vW);${PACK}}`,
  });
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(55, 1, 0.004, 30), floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 14).rotateX(-Math.PI / 2), road), look = new THREE.Vector3();
  scene.background = new THREE.Color(0.11, 0.03, 0.055); floor.frustumCulled = false; scene.add(floor); let blocks = null;
  const ease = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
  return {
    scene, camera,
    lay(asp) {
      if (blocks?.asp === asp) return; if (blocks) { scene.remove(blocks); blocks.geometry.dispose(); }
      const rows = asp > 1 ? 6 : 10, cols = 2 * Math.max(2, Math.round((asp * rows) / 2)), w = asp / cols, h = 1 / rows, box = new THREE.BoxGeometry(1, 1, 1), g = new THREE.InstancedBufferGeometry(), mid = [], size = [], dice = [];
      for (let j = -rows * 3; j < rows + 2; j++) for (let i = -5; i < cols + 5; i++) { mid.push((i + 0.5) * w - asp / 2, (j + 0.5) * h - 0.5); size.push(w, h); dice.push(Math.random(), Math.random(), Math.random()); }
      g.index = box.index; for (const k of ['position', 'normal']) g.setAttribute(k, box.attributes[k]);
      for (const [k, v, n] of [['mid', mid, 2], ['size', size, 2], ['dice', dice, 3]]) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(v), n));
      g.instanceCount = dice.length / 3; blocks = new THREE.Mesh(g, block); blocks.frustumCulled = false; blocks.asp = asp; scene.add(blocks);
    },
    move(T, asp) {
      const high = 0.5 / Math.tan((27.5 * Math.PI) / 180), down = ease((T - 0.3) / 1.0), dive = ease((T - 0.42) / 0.98), tip = (1 - ease((T - 0.4) / 0.95)) * (Math.PI / 2) - 0.10 * dive;
      camera.aspect = asp; camera.updateProjectionMatrix(); camera.up.set(0, Math.cos(tip), -Math.sin(tip));
      camera.position.set(0, high * (1 - dive) + 0.075 * dive, 0.62 * down - 1.5 * Math.max(0, T - 0.95) ** 2);
      camera.lookAt(look.set(0, camera.position.y - Math.sin(tip), camera.position.z - Math.cos(tip))); camera.updateMatrixWorld();
    },
  };
}

/** The big word, one fat letter at a time along a bow. */
export function shout(canvas, asp) {
  const lines = asp > 1 ? ['KRAKOOM!'] : ['KRAK', 'OOM!'], W = asp > 1 ? 1800 : 1100, H = asp > 1 ? 760 : 1000, c = canvas.getContext('2d'); canvas.width = W; canvas.height = H; c.lineJoin = 'round';
  const px = asp > 1 ? 440 : 430, all = [];
  lines.forEach((word, l) => {
    c.font = `italic 900 ${px}px Any`; const wide = [...word].map((s) => c.measureText(s).width * 0.93), total = wide.reduce((a, b) => a + b, 0), fit = Math.min(1, (W * 0.88) / total); let x = -total / 2;
    [...word].forEach((s, i) => { const m = x + wide[i] / 2; x += wide[i]; const u = m / (total / 2); all.push({ s, x: W / 2 + m * fit, y: H * (asp > 1 ? 0.5 : 0.29 + l * 0.42) + u * u * 46 - u * 40, r: u * 0.13 - 0.06 + (i % 2 ? 0.05 : -0.05), k: fit * (1 + (i % 2 ? 0.1 : -0.03) + Math.abs(u) * 0.12) }); });
  });
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `italic 900 ${px}px Any`;
  const each = (draw) => { for (const o of all) { c.save(); c.translate(o.x, o.y); c.rotate(o.r); c.scale(o.k, o.k); draw(o.s); c.restore(); } };
  const deep = (style, line) => { for (let d = 46; d >= 0; d -= 3) each((s) => { c.translate(d * 0.75, d); if (line) { c.strokeStyle = style; c.lineWidth = line; c.strokeText(s, 0, 0); } else { c.fillStyle = style; c.fillText(s, 0, 0); } }); };
  deep('#0a0a0d', 46); deep('#ff2f2a', 0); each((s) => { c.strokeStyle = '#0a0a0d'; c.lineWidth = 18; c.strokeText(s, 0, 0); });
  const g = c.createLinearGradient(0, -px * 0.36, 0, px * 0.34); g.addColorStop(0, '#fff'); g.addColorStop(0.42, '#fff'); g.addColorStop(0.43, '#ffe100'); g.addColorStop(1, '#ffb400'); each((s) => { c.fillStyle = g; c.fillText(s, 0, 0); });
}

/** The old page as a sheet of paper that gets screwed up into a ball and thrown out of the picture. */
export function crumple(P) {
  const U = { ...P, crease: { value: 0 }, wrap: { value: 0 }, ball: { value: 0.17 }, turn: { value: new THREE.Matrix3() }, move: { value: new THREE.Vector3() }, lift: { value: 0 } };
  const m = new THREE.ShaderMaterial({
    uniforms: U, side: THREE.DoubleSide,
    // straight folds in many directions, big ones first: between them the paper stays flat
    vertexShader: `${NOISE}varying vec2 vUv;varying vec3 vP;varying float vFold;uniform float asp,crease,wrap,ball,seed,lift;uniform mat3 turn;uniform vec3 move;
 float folds(vec2 p){float s=0.,a=1.;for(int i=0;i<8;i++){float n=float(i),an=h11(n*3.1+floor(seed*7.))*3.1416,f=1.5+n*.95;float x=dot(p,vec2(cos(an),sin(an)))*f+h11(n+seed)*9.;s+=a*(abs(fract(x)-.5)*2.-.5);a*=.81;}return s;}
 void main(){vUv=uv;vec2 p=(uv-.5)*vec2(asp,1.);float h=folds(p+vec2(vn(p*3.),vn(p*3.+5.))*.03);vFold=h;
 // a crumpled sheet covers less ground
 float r=length(p),far=length(vec2(asp,1.))*.5,edge=r/far;vec2 dir=p/max(r,1e-4);
 vec3 flat_=vec3(p*(1.-.34*crease)-dir*edge*edge*.10*crease,h*.085*crease*(.5+edge)-edge*edge*.32*crease+lift*edge*edge);
 float th=edge*2.95;float R=ball*(1.+h*.17);vec3 round_=vec3(dir*sin(th),cos(th))*R;
 float w=smoothstep(0.,1.,clamp(wrap*1.5-(1.-edge)*.5,0.,1.));vec3 q=mix(flat_,round_,w);q=turn*q+move;vP=(modelViewMatrix*vec4(q,1.)).xyz;gl_Position=projectionMatrix*vec4(vP,1.);}`,
    fragmentShader: `${NOISE}${HEAD}varying vec3 vP;varying float vFold;uniform float crease,wrap;
 void main(){vec3 N=normalize(cross(dFdx(vP),dFdy(vP)));if(N.z<0.)N=-N;vec3 L=normalize(vec3(-.45,.62,.65));float d=max(0.,dot(N,L)),flat_=max(0.,L.z);
 vec3 page=gl_FrontFacing?pageA(vUv):vec3(.86,.83,.77);float some=smoothstep(0.,.25,crease);
 float shade=mix(1.,.30+.70*d/flat_*.92,some);shade*=mix(1.,.72+.28*smoothstep(-1.6,.6,vFold),some);
 vec3 c=page*shade+some*(vec3(.055)*pow(d,3.)+vec3(.12)*pow(max(0.,dot(reflect(vec3(0.,0.,-1.),N),L)),14.));
 gl_FragColor=vec4(sqrt(clamp(c,0.,1.)),1.);}`,
  });
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 240, 150), m), scene = new THREE.Scene().add(sheet), camera = new THREE.PerspectiveCamera(30, 1, 0.05, 20), spin = new THREE.Matrix4(), e = new THREE.Euler(); sheet.frustumCulled = false; camera.position.z = 0.5 / Math.tan(Math.PI / 12);
  const span = (x, a, b) => Math.min(1, Math.max(0, (x - a) / (b - a))), ease = (x) => x * x * (3 - 2 * x);
  return {
    scene, camera,
    move(T, asp) {
      camera.aspect = asp; camera.updateProjectionMatrix();
      // three squeezes, then a short swing back, then away
      const squeeze = [0.05, 0.28, 0.5].reduce((n, at) => n + ease(span(T, at, at + 0.17)), 0) / 3, back = ease(span(T, 0.86, 1.02)), go = span(T, 1.0, 1.5), size = asp > 1 ? 0.17 : 0.125;
      U.lift.value = 0.10 * ease(span(T, 0, 0.12)); U.crease.value = Math.min(1, squeeze * 1.35); U.wrap.value = ease(span(squeeze, 0.34, 1)); U.ball.value = size * (1.12 - 0.12 * ease(span(T, 0.7, 0.8)));
      U.move.value.set(-0.10 * back + go * (asp * 0.5 + 0.75), -0.05 * back + go * 1.15 - go * go * 0.45, 0.10 * squeeze + 0.12 * back + go * 0.55);
      spin.makeRotationFromEuler(e.set(0.35 * squeeze - 0.5 * back - go * 5.2, -0.25 * squeeze + go * 3.4, -0.5 * squeeze + 0.35 * back - go * 2.2)); U.turn.value.setFromMatrix4(spin);
      P.box.value.w = 0.25 * squeeze + 0.35 * back + go * 1.6;
      return T < 1.5;
    },
  };
}
