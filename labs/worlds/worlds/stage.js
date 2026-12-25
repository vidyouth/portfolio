// Broadway: a great theatre. The whole set stands on a turntable, and every project is on the other side of it.
import * as THREE from 'three';
import LETTERS from '../data/letters.json';
import { capital, cards, clamp, hash, lens, mix, modelOf, still, towerOf } from '../kit';
import { PROJECTS } from '../projects';
// [the set, its second colour, the light from the sides]
const LOOKS = [['#d3101f', '#ffc15a', '#ff4a2a'], ['#0b8f5a', '#ffd76a', '#1fffa0'], ['#123fe0', '#ffe9c9', '#3f8cff'], ['#e8175d', '#ffd1dc', '#ff3f9a'], ['#f08a00', '#3a0d00', '#ffb02e'], ['#0797a6', '#ffe7a8', '#28e6ff'], ['#6a1fd0', '#ffc7f2', '#a45bff'], ['#e23314', '#fff0d8', '#ff6a2a'], ['#c98a12', '#fff3cf', '#ffd24a']];
const ART = [
  (c, a, b) => { c.fillStyle = b; for (let y = 0; y < 9; y++) for (let x = 0; x < 13; x++) { c.save(); c.translate(x * 84 + (y % 2) * 42, y * 84 + 30); c.beginPath(); for (let k = 0; k < 8; k++) { const r = k % 2 ? 11 : 38, q = (k / 8) * 6.2832; c.lineTo(Math.cos(q) * r, Math.sin(q) * r); } c.fill(); c.restore(); } },
  (c, a, b) => { for (let r = 12; r > 0; r--) { c.fillStyle = r % 2 ? a : b; c.beginPath(); c.arc(512, 700, r * 62, 0, 7); c.fill(); } },
  (c, a, b) => { c.fillStyle = b; for (let i = 0; i < 14; i++) { const h = 180 + 420 * Math.abs(Math.sin(i * 1.7 + 1)); c.fillRect(i * 74, 720 - h, 70, h); c.fillStyle = a; for (let y = 740 - h; y < 700; y += 34) for (let x = 0; x < 3; x++) c.fillRect(i * 74 + 11 + x * 18, y, 10, 18); c.fillStyle = b; } },
  (c, a, b) => { c.fillStyle = b; for (let i = 0; i < 40; i++) { const h = 40 + 620 * Math.exp(-(((i - 26) / 5) ** 2)) + 90 * Math.abs(Math.sin(i * 2.1)); c.fillRect(i * 26, 400 - h / 2, 14, h); } },
  (c, a, b) => { c.fillStyle = b; for (let y = 0; y < 18; y++) for (let x = 0; x < 26; x++) if ((x + y) % 2) c.fillRect(x * 40, y * 40, 40, 40); },
  (c, a, b) => { c.strokeStyle = b; c.lineWidth = 20; for (let i = 0; i < 12; i++) { c.beginPath(); for (let x = 0; x <= 1024; x += 8) c.lineTo(x, 40 + i * 62 + Math.sin(x * 0.0123 + i * 0.5) * 38); c.stroke(); } },
  (c, a, b) => { c.fillStyle = b; for (const [x, y, w, h] of [[60, 60, 320, 260], [410, 60, 190, 420], [630, 60, 330, 150], [630, 240, 150, 240], [810, 240, 150, 400], [60, 350, 150, 310], [240, 350, 140, 130], [240, 510, 540, 150]]) c.fillRect(x, y, w, h); },
  (c, a, b) => { for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) for (let r = 4; r > 0; r--) { c.fillStyle = r % 2 ? a : b; c.beginPath(); c.arc(x * 128 + (y % 2) * 64, y * 86 + 90, r * 17, Math.PI, 0); c.fill(); } },
  (c, a, b) => { for (let i = 0; i < 32; i++) { c.fillStyle = i % 2 ? a : b; c.beginPath(); c.moveTo(512, 560); c.arc(512, 560, 1100, Math.PI + (i / 32) * Math.PI, Math.PI + ((i + 1) / 32) * Math.PI); c.fill(); } },
];
const inside = (x, y, rings) => { let on = false; for (const r of rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i].y > y !== r[j].y > y && x < ((r[j].x - r[i].x) * (y - r[i].y)) / (r[j].y - r[i].y) + r[i].x) on = !on; return on; };
const edgeOf = (x, y, rings) => { let d = 9; for (const r of rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const ax = r[j].x, ay = r[j].y, bx = r[i].x - ax, by = r[i].y - ay, k = clamp(((x - ax) * bx + (y - ay) * by) / (bx * bx + by * by || 1)); d = Math.min(d, Math.hypot(x - ax - bx * k, y - ay - by * k)); } return d; };

export default function stage(root) {
  const gl = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }); root.append(gl.domElement); gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap;
  const words = cards(root), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 1, 90), film = lens(gl, { gain: 0.16, cut: 0.75, expose: 1.15 }); scene.background = new THREE.Color('#020102');
  const U = { tone: { value: new THREE.Color() }, warm: { value: new THREE.Color() }, time: { value: 0 }, power: { value: 1 }, open: { value: 1 }, size: { value: new THREE.Vector2(8, 9) }, tall: { value: 900 } };
  const mat = (vertexShader, fragmentShader, uniforms = {}, rest = {}) => new THREE.ShaderMaterial({ vertexShader, fragmentShader: 'uniform vec3 tone,warm;uniform float time,power,open;uniform vec2 size;' + fragmentShader, uniforms: { ...U, ...uniforms }, ...rest });

  /* ---- lights ---- */
  const key = new THREE.SpotLight('#fff0dc', 900, 60, 0.62, 0.7, 1.6), left = new THREE.PointLight('#fff', 160, 40, 1.6), right = left.clone(), sky = new THREE.HemisphereLight('#ffe8d8', '#40202a', 0.55);
  key.position.set(-5, 13, 15); key.target.position.set(0, 3, -4.5); key.castShadow = true; key.shadow.mapSize.set(1536, 1536); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.02; key.shadow.radius = 5; scene.add(key, key.target, left, right, sky);
  const star = new THREE.SpotLight('#fff', 420, 40, 0.16, 0.5, 1.5); star.position.set(3, 9.5, 14); star.target.position.set(0, 3.9, -8); scene.add(star, star.target);

  /* ---- frames of light, one inside the other ---- */
  const frames = new THREE.Group(); scene.add(frames);
  const bulbMat = (size) => mat(`attribute float at;uniform float time,power,tall;varying float vL;void main(){vec4 v=modelViewMatrix*vec4(position,1.);float chase=.55+.45*step(.5,fract(at*.25-time*1.1));float up=smoothstep(at*.0,at*.0+.01,power);vL=chase*up*power;gl_Position=projectionMatrix*v;gl_PointSize=tall*${size.toFixed(3)}/-v.z*3.73;}`, 'varying float vL;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;float core=smoothstep(.62,.5,d);vec3 c=mix(warm*.55,vec3(1.,.93,.78),core)*(.25+3.4*vL)*mix(pow(1.-d,2.)*.6,1.,core);gl_FragColor=vec4(c,core+.0);}', {}, { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
  const bulbs = (pts, size) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts.flat(), 3)); g.setAttribute('at', new THREE.Float32BufferAttribute(pts.map((_, i) => i), 1)); const m = new THREE.Points(g, bulbMat(size)); m.frustumCulled = false; m.renderOrder = 3; return m; };
  function hole(w, h, r) { const s = []; const add = (x, y) => s.push(new THREE.Vector2(x, y)); add(-w, 0); for (let i = 0; i <= 14; i++) { const a = Math.PI - (i / 14) * (Math.PI / 2); add(-w + r + Math.cos(a) * r, h - r + Math.sin(a) * r); } for (let i = 0; i <= 14; i++) { const a = Math.PI / 2 - (i / 14) * (Math.PI / 2); add(w - r + Math.cos(a) * r, h - r + Math.sin(a) * r); } add(w, 0); return s; }
  function buildFrames(w, h) {
    frames.traverse((o) => { o.geometry?.dispose(); }); frames.clear();
    for (let k = 0; k < 4; k++) {
      const iw = w - k * w * 0.045, ih = h - k * 0.42, r = 1.9, pts = hole(iw, ih, r), s = new THREE.Shape([[-40, -6], [40, -6], [40, 30], [-40, 30]].map(([x, y]) => new THREE.Vector2(x, y))); s.holes = [new THREE.Path([new THREE.Vector2(iw, -5), ...[...pts].reverse(), new THREE.Vector2(-iw, -5)])];
      const g = new THREE.ExtrudeGeometry(s, { depth: 0.5, bevelEnabled: false });
      const m = new THREE.Mesh(g, mat('varying vec3 vP,vN;void main(){vP=position;vN=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', `varying vec3 vP,vN;uniform vec4 box;void main(){vec2 p=vec2(abs(vP.x),vP.y);vec2 q=p-vec2(box.x-box.z,box.y-box.z);float d=length(max(q,0.))+min(max(q.x,q.y),0.)-box.z;
 float rib=.5+.5*sin((p.x*.0+atan(p.y-1.,p.x)*70.));vec3 c=tone*(exp(-max(d,0.)*1.05)*1.25+.035)*(.82+.18*rib);c+=warm*.5*exp(-abs(d-.12)*26.);c+=vec3(1.,.7,.35)*.10*exp(-abs(d-.95)*30.);if(vN.z<.5)c=tone*.9+warm*.25;c*=power*(1.-box.w*.10);gl_FragColor=vec4(c,1.);}`, { box: { value: new THREE.Vector4(iw, ih, r, k) } }));
      m.position.z = -k * 0.95; frames.add(m);
      const line = [], path = hole(iw + 0.42, ih + 0.42, r + 0.42); let left_ = 0; const gap = 0.36;
      for (let i = 1; i < path.length; i++) { const a = path[i - 1], b = path[i], l = a.distanceTo(b); let d = gap - left_; for (; d <= l; d += gap) line.push([mix(a.x, b.x, d / l), mix(a.y, b.y, d / l), 0.56]); left_ = l - (d - gap); }
      const row = bulbs(line, 0.23); row.position.z = m.position.z; frames.add(row);
    }
  }

  /* ---- the curtain ---- */
  const curtain = new THREE.Mesh(new THREE.PlaneGeometry(2, 1, 360, 50), mat(`uniform float open,time;uniform vec2 size;varying vec3 vN2;varying vec2 vQ;
vec3 cloth(vec2 q){float s=q.x<0.?-1.:1.,u=abs(q.x),y=q.y;float lag=open*mix(1.,.72,pow(1.-y,1.6)*sin(min(open,1.)*3.1416));float x=mix(u,1.-(1.-u)*.27,lag);float fold=sin(u*46.+.6*sin(y*3.+time*.6))*mix(.22,.42,lag)+.10*sin(u*103.+y*2.);return vec3(s*x*size.x*1.12,y*size.y*1.12-.02+.10*sin(u*46.)*(1.-y)*.0,fold+.25*sin(time*.7+u*7.)*(1.-y)*.4);}
void main(){vec2 q=vec2(position.x,position.y+.5);vec3 p=cloth(q),a=cloth(q+vec2(.002,0.))-p,b=cloth(q+vec2(0.,.01))-p;vN2=normalize(cross(a,b));vQ=q;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`, 'varying vec3 vN2;varying vec2 vQ;void main(){if(abs(vQ.x)<.0058)discard;vec3 n=normalize(vN2);if(n.z<0.)n=-n;float l=max(dot(n,normalize(vec3(-.5,.35,.8))),0.),r=pow(1.-n.z,2.);vec3 c=vec3(.62,.012,.03)*(.05+1.15*l*l)+vec3(1.,.12,.08)*r*.22;c*=.45+.75*smoothstep(1.1,.0,vQ.y);c+=vec3(1.,.62,.2)*(smoothstep(.055,.05,vQ.y)*(.35+.65*l))*.9;gl_FragColor=vec4(c*(.35+.65*power),1.);}', {}, { side: THREE.DoubleSide })); curtain.position.z = -3.3; curtain.frustumCulled = false; scene.add(curtain);

  // the great drape behind everything, lit from the floor and from above
  const drape = new THREE.Mesh(new THREE.PlaneGeometry(70, 26), mat('varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', 'varying vec3 vP;void main(){float s=.16*sin(vP.y*.5+vP.x*.4),f=sin(vP.x*5.2+s)+.35*sin(vP.x*11.7+1.);float l=pow(.5+.36*f,2.2);float y=vP.y+13.;vec3 c=tone*(.10+.9*l)*(1.15*exp(-y*.20)+.55*exp(-abs(y-13.)*.28));c+=warm*pow(max(l,0.),5.)*.12*exp(-y*.15);gl_FragColor=vec4(c*(.2+.8*power),1.);}')); drape.position.set(0, 13, -23); scene.add(drape);

  /* ---- the turntable: a wall across the middle with a scene on each face ---- */
  const table = new THREE.Group(), std = (color, more) => new THREE.MeshStandardMaterial({ color, roughness: 0.62, ...more }); table.position.z = -9.6; scene.add(table);
  const floor = new THREE.Mesh(new THREE.CylinderGeometry(6.6, 6.6, 0.34, 96), std('#141012', { roughness: 0.35 })); floor.position.y = 0.17; floor.receiveShadow = true; table.add(floor);
  const rim = bulbs(Array.from({ length: 116 }, (_, i) => [Math.cos((i / 116) * 6.2832) * 6.63, 0.18, Math.sin((i / 116) * 6.2832) * 6.63]), 0.15); table.add(rim);
  const faces = LOOKS.map(([a, b], i) => {
    const g = new THREE.Group(), el = document.createElement('canvas'); el.width = 1024; el.height = 720; const c = el.getContext('2d'); c.fillStyle = a; c.fillRect(0, 0, 1024, 720); ART[i](c, a, b);
    const map = new THREE.CanvasTexture(el); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(12.4, 8.7), std('#8a8a8a', { map, roughness: 0.8 })); wall.position.set(0, 4.65, 0.14); wall.receiveShadow = true; g.add(wall);
    // a staircase with a light in every step
    for (let k = 0; k < 6; k++) { const w = 9.6 - k * 0.95, d = 4.9 - k * 0.72, y = 0.34 + k * 0.3, s = new THREE.Mesh(new THREE.BoxGeometry(w, 0.3, d), std(k % 2 ? b : a, { roughness: 0.5 })); s.position.set(0, y + 0.15, 0.15 + d / 2); s.receiveShadow = s.castShadow = true; g.add(s); const strip = new THREE.Mesh(new THREE.BoxGeometry(w - 0.1, 0.05, 0.02), new THREE.MeshBasicMaterial({ color: new THREE.Color(b).multiplyScalar(2.6) })); strip.position.set(0, y + 0.25, 0.16 + d); g.add(strip); }
    const geo = i ? modelOf(PROJECTS[i - 1].slug) : towerOf(), n = geo.attributes.tint.count, col = new Float32Array(n * 3), set_ = [new THREE.Color(a), new THREE.Color('#fff6e8'), new THREE.Color('#17120f'), new THREE.Color(b), new THREE.Color('#f3dcb8')]; for (let k = 0; k < n; k++) set_[geo.attributes.tint.getX(k)].toArray(col, k * 3);
    const gg = geo.clone(); gg.setAttribute('color', new THREE.BufferAttribute(col, 3)); const m = new THREE.Mesh(gg, std('#fff', { vertexColors: true, roughness: 0.32, metalness: 0.05, side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; m.scale.setScalar(i ? Math.min(3.3, 3.05 / geo.height) : 0.86); m.position.set(0, 2.14, 2.05); m.rotation.y = -0.6; g.add(m);
    // cut-out columns of light at both ends
    for (const s of [-1, 1]) for (let k = 0; k < 2; k++) { const h = 7.4 - k * 1.9, t = new THREE.Mesh(new THREE.BoxGeometry(0.62, h, 0.62), std(k ? b : a, { roughness: 0.45 })); t.position.set(s * (5.55 - k * 0.92), h / 2 + 0.34, 0.8 + k * 1.05); t.castShadow = t.receiveShadow = true; g.add(t); g.add(bulbs(Array.from({ length: Math.floor(h / 0.36) }, (_, q) => [t.position.x, 0.6 + q * 0.36, t.position.z + 0.33]), 0.19)); }
    g.rotation.y = i * Math.PI; g.model = m; table.add(g); return g;
  });
  const back = new THREE.Mesh(new THREE.BoxGeometry(12.6, 8.9, 0.24), std('#120c0c')); back.position.y = 4.7; back.castShadow = true; table.add(back);

  /* ---- names in light bulbs, flown in from above ---- */
  const signs = ['VIDYUTH', ...PROJECTS.map((p) => p.name.toUpperCase())].map((text, i) => {
    const glowing = i === 4 ? '#fff1c4' : LOOKS[i][1], g = new THREE.Group(), pts = [], gap = 0.13, chars = [...text]; let x = 0; const face = new THREE.MeshStandardMaterial({ color: glowing, roughness: 0.4, emissive: glowing, emissiveIntensity: 0.62 }), edge = new THREE.MeshStandardMaterial({ color: LOOKS[i][0], roughness: 0.3, metalness: 0.4, emissive: LOOKS[i][0], emissiveIntensity: 0.12 });
    for (const ch of chars) {
      if (ch === ' ') { x += 0.4; continue; }
      const { shape, rings, w } = capital(LETTERS[ch]), geo = new THREE.ExtrudeGeometry(shape, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.028, bevelSegments: 2 }), m = new THREE.Mesh(geo, [face, edge]); m.position.x = x; m.castShadow = true; g.add(m);
      const st = 0.105; for (let r = 0, y = 0.072; y < 0.98; y += st, r++) for (let q = 0.07; q < w; q += st) if (inside(q, y, rings) && edgeOf(q, y, rings) > 0.045) pts.push([x + q, y, 0.2]);
      x += w + gap;
    }
    g.span = x - gap; const lights = bulbs(pts, 0.1); g.add(lights); g.lights = lights; g.children.forEach((m) => { m.position.x -= g.span / 2; }); scene.add(g); return g;
  });
  const ropes = [-1, 1].map(() => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.035, 14, 0.035), new THREE.MeshBasicMaterial({ color: '#2a1c16' })); scene.add(m); return m; });

  /* ---- the boards, polished enough to see it all twice ---- */
  const wet = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), mirror = new THREE.PerspectiveCamera();
  const boards = new THREE.Mesh(new THREE.PlaneGeometry(60, 20).rotateX(-Math.PI / 2).translate(0, 0, -8.2), mat('varying vec3 vP;void main(){vP=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}', 'varying vec3 vP;uniform sampler2D wet;uniform vec2 res;void main(){vec2 s=gl_FragCoord.xy/res;float b=fract(vP.x*1.6),id=floor(vP.x*1.6);float n=fract(sin(id*91.7)*4375.5);vec3 c=vec3(0.);for(int i=0;i<5;i++)c+=textureLod(wet,s+vec2((n-.5)*.004,(float(i)-2.)*.006),2.2).rgb*.2;c=min(c,vec3(.45))*(.42+.12*n);c+=tone*.035+vec3(.02,.012,.008)*(1.+n);c*=smoothstep(0.,.04,b)*.5+.5;gl_FragColor=vec4(c,1.);}', { wet: { value: wet.texture }, res: { value: new THREE.Vector2() } })); scene.add(boards);
  const apron = new THREE.Mesh(new THREE.BoxGeometry(60, 3, 0.3), std('#0c0606')); apron.position.set(0, -1.52, 1.75); scene.add(apron);
  const feet = new THREE.Group(); scene.add(feet);

  /* ---- beams through the haze ---- */
  const beams = Array.from({ length: 7 }, (_, i) => { const g = new THREE.PlaneGeometry(1, 1).translate(0, -0.5, 0), m = new THREE.Mesh(g, mat('varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', 'varying vec2 vUv;uniform float hue;void main(){float x=abs(vUv.x-.5)*2.,y=1.-vUv.y,w=mix(.07,1.,y);float a=smoothstep(1.,.2,x/w)*exp(-y*1.5)*smoothstep(1.,.75,y);gl_FragColor=vec4(mix(vec3(1.,.93,.8),tone*1.6,hue)*a*.30*power,1.);}', { hue: { value: i % 2 } }, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); m.scale.set(4.6, 15, 1); m.renderOrder = 6; scene.add(m); return m; });

  /* ---- the house is full ---- */
  const seat = [], bust = new THREE.LatheGeometry([[0, 1.02], [0.13, 0.99], [0.19, 0.87], [0.185, 0.74], [0.12, 0.62], [0.1, 0.54], [0.2, 0.47], [0.4, 0.36], [0.47, 0.16], [0.48, -0.6], [0, -0.6]].map(([x, y]) => new THREE.Vector2(x, y)), 18);
  for (let r = 0; r < 4; r++) for (let i = -17; i <= 17; i++) seat.push([i * 1.12 + (r % 2) * 0.56, r]);
  const crowd = new THREE.InstancedMesh(bust, mat('varying vec3 vN,vP;void main(){vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vP=w.xyz;vN=normalize(mat3(instanceMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}', 'varying vec3 vN,vP;void main(){vec3 v=normalize(cameraPosition-vP),n=normalize(vN);float rim=pow(1.-abs(dot(n,v)),2.6)*smoothstep(-.2,.8,n.y+.3);vec3 c=vec3(.004,.002,.004)+(tone*.8+warm*.25)*rim*1.3*power;gl_FragColor=vec4(c,1.);}'), seat.length); crowd.frustumCulled = false; scene.add(crowd);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), E = new THREE.Euler();
  let W = 1, H = 1, phone = false, ow = 8, oh = 9.6; const A = new THREE.Color(), B = new THREE.Color();
  return {
    resize(v) {
      ({ W, H, phone } = v); const d = Math.min(v.dpr, 1.6), w = Math.round(W * d), h = Math.round(H * d), asp = W / H; gl.setPixelRatio(d); gl.setSize(W, H, false); film.size(w, h); wet.setSize(w >> 1, h >> 1); boards.material.uniforms.res.value.set(w, h); U.tall.value = h / (2 * Math.tan((15 * Math.PI) / 180)) / 3.73;
      cam.aspect = asp; const vh = 13.6; cam.position.set(0, 4.6, vh / 2 / Math.tan((15 * Math.PI) / 180)); cam.far = cam.position.z + 40; cam.updateProjectionMatrix();
      ow = clamp((vh * asp) / 2 - (phone ? 0.75 : 1.7), 2.2, 9.6); oh = 9.55; U.size.value.set(ow, oh); buildFrames(ow, oh); curtain.position.z = -3.2;
      const s = Math.min(1.28, (ow * 0.98) / 6.6); table.scale.setScalar(phone ? Math.max(0.46, s) : s); if (!phone) table.scale.y = s * 0.8; faces.forEach((f) => { f.model.scale.y = f.model.scale.x * (phone ? 1 : 1.25); }); table.position.z = -4 - 6.6 * table.scale.x;
      feet.clear(); feet.add(bulbs(Array.from({ length: Math.floor((ow * 2) / 0.42) }, (_, i) => [-ow + 0.2 + i * 0.42, 0.12, 1.55]), 0.24));
      signs.forEach((g) => { const wide = ow * 2 * (phone ? 0.88 : 0.76), hi = phone ? 1.55 : 2.35, k = Math.min(hi * 1.25, wide / g.span); g.scale.set(wide / g.span > hi * 1.55 ? hi * 1.55 : wide / g.span, phone ? Math.max(k, hi) : hi, 1.6); g.high = g.scale.y; g.lights.material.uniforms = { ...g.lights.material.uniforms }; });
    },
    frame({ p, mouse, t, age }) {
      const i = Math.min(8, Math.floor(p)), j = Math.min(8, i + 1), k = clamp(p - i), live = still ? 0 : 1, now = Math.round(p), turn = k * k * (3 - 2 * k);
      for (const [u, n] of [[U.tone, 0], [U.warm, 1]]) u.value.copy(A.set(LOOKS[i][n])).lerp(B.set(LOOKS[j][n]), clamp(k * 3 - 1)); left.color.copy(A.set(LOOKS[i][2])).lerp(B.set(LOOKS[j][2]), clamp(k * 3 - 1)); right.color.copy(left.color); U.time.value = still ? 0 : t;
      // blackout, then the house comes to life and the curtain flies open
      const wake = still ? 1 : clamp((age - 0.25) / 0.5), flick = wake < 1 && wake > 0 ? (hash(Math.floor(age * 30)) > 0.4 ? 1 : 0.25) : 1, dip = 1 - 0.45 * Math.sin(Math.PI * k) ** 2; U.power.value = wake * flick * dip;
      const o = still ? 1 : clamp((age - 0.7) / 1.9); U.open.value = 1 - (1 - o) ** 3;
      key.intensity = 330 * dip * wake; star.intensity = 420 * wake; left.intensity = right.intensity = 120 * wake; left.position.set(-ow * 0.95, 5, -2.4); right.position.set(ow * 0.95, 5, -2.4); key.position.x = -5 + mouse.x * 4 * live;
      table.rotation.y = -(i + turn) * Math.PI; faces.forEach((f, n) => { f.visible = n === i || n === j; f.model.rotation.y = -0.6 + Math.sin(t * 0.5) * 0.28 * live; });
      signs.forEach((g, n) => { const d = p - n, away = Math.abs(d); g.visible = away < 0.62; if (!g.visible) return; const e = clamp(away / 0.5) ** 2, drop = n === 0 && age < 3 && !still ? (1 - clamp((age - 1.1) / 0.9)) ** 3 : 0, sway = Math.sin(t * 0.9 + n) * 0.012 * live; g.position.set(0, (phone ? 6.2 : 5.75) + (e + drop) * 6.5 + (drop > 0 ? 0 : Math.sin(clamp((age - 2) / 1.4) * 9) * 0.12 * Math.exp(-clamp(age - 2, 0, 9) * 3)), -2.35); g.rotation.set(0, mouse.x * 0.05 * live, sway); ropes.forEach((r, q) => { r.position.set((q ? 1 : -1) * g.span * g.scale.x * 0.36, g.position.y + g.high * 0.6 + 7, -2.5); }); });
      beams.forEach((b, n) => { const a = Math.sin(t * (0.35 + n * 0.05) * live + n * 1.9) * 0.3 + (n - 3) * -0.07; b.position.set((n - 3) * ow * 0.3, 12.2, -2.9 - (n % 3) * 0.7); b.rotation.z = a; });
      seat.forEach(([x, r], n) => { const h = hash(n * 3.1), y = -1.05 + r * -0.62 + h * 0.18 + Math.sin(t * (0.8 + h) + n) * 0.025 * live; P.set(x + (h - 0.5) * 0.3, y, 4 + r * 1.7); E.set(0, h * 6, (h - 0.5) * 0.14); Q.setFromEuler(E); S.set(0.92 + h * 0.16, 0.92 + hash(n) * 0.25, 0.92); crowd.setMatrixAt(n, M.compose(P, Q, S)); }); crowd.instanceMatrix.needsUpdate = true;
      cam.position.x = mouse.x * 1.5 * live; cam.position.y = 4.6 - mouse.y * 0.5 * live; cam.lookAt(0, 3.75, -3); cam.updateMatrixWorld();
      mirror.projectionMatrix.copy(cam.projectionMatrix); mirror.projectionMatrixInverse.copy(cam.projectionMatrixInverse); mirror.matrixAutoUpdate = mirror.matrixWorldAutoUpdate = false; mirror.matrixWorld.makeScale(1, -1, 1).multiply(cam.matrixWorld); mirror.matrixWorldInverse.copy(mirror.matrixWorld).invert();
      for (const m of [boards, crowd, apron, feet, frames]) m.visible = false; gl.setRenderTarget(wet); gl.render(scene, mirror); for (const m of [boards, crowd, apron, feet, frames]) m.visible = true;
      film.draw(scene, cam, t); words.show(p, 0.1); void now;
    },
    destroy() { scene.traverse((o) => { o.geometry?.dispose(); [o.material].flat().forEach((m) => { m?.map?.dispose(); m?.dispose(); }); }); wet.dispose(); film.dispose(); gl.dispose(); gl.forceContextLoss(); },
  };
}
