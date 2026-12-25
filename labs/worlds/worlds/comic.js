// Comic: the site as an action comic. Each project is a page, and its panels slam into place as you arrive.
import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { cards, clamp, fit, hash, mix, modelOf, still, towerOf } from '../kit';
import { PROJECTS } from '../projects';
const raw = (c) => new THREE.Color().setStyle(c, THREE.LinearSRGBColorSpace), any = (px) => `italic 900 ${px}px Any`, INK = '#0a0a0d', PAPER = '#fff9ec';
// [the page's main colour, its opposite, the light]
const INKS = [['#ff2f2a', '#ffe100', '#fff'], ['#00a9f0', '#ffe100', '#fff'], ['#ffd400', '#ff2f5a', '#fff'], ['#ff2f6e', '#00c2f0', '#fff'], ['#16c172', '#ffe100', '#fff'], ['#ff6a13', '#1fb8ff', '#fff'], ['#7a3cff', '#ffe100', '#fff'], ['#00b8b0', '#ff3f6e', '#fff'], ['#f5232d', '#22c4ff', '#fff']];
// panels as four corners, clockwise from the top left, then what is in them and where the camera stands: [turn, height, distance]
const WIDE = [
  { p: [[[0, 0], [0.655, 0], [0.555, 1], [0, 1]], [[0.675, 0], [1, 0], [1, 0.4], [0.632, 0.47]], [[0.627, 0.5], [1, 0.43], [1, 1], [0.575, 1]]], hero: [0.7, -0.12, 1.5], title: [0.02, 0.05, 0.6, 0.27, -4], fig: [0.665, 0.5, 0.32, 0.22], cap: [0.62, 0.8, 0.36], at: [-0.02, -0.15], is: [0, 1, 2] },
  { p: [[[0, 0], [1, 0], [1, 0.5], [0, 0.68]], [[0, 0.71], [0.4, 0.638], [0.36, 1], [0, 1]], [[0.42, 0.634], [1, 0.53], [1, 1], [0.38, 1]]], hero: [-0.6, 0.35, 1.5], title: [0.02, 0.06, 0.56, 0.3, -6], fig: [0.025, 0.745, 0.32, 0.17], cap: [0.62, 0.8, 0.36], at: [0.27, 0.0], is: [0, 2, 1] },
  { p: [[[0, 0], [0.34, 0], [0.4, 0.5], [0, 0.42]], [[0, 0.45], [0.404, 0.532], [0.46, 1], [0, 1]], [[0.36, 0], [1, 0], [1, 1], [0.48, 1]]], hero: [0.6, -0.1, 1.5], title: [0.4, 0.05, 0.57, 0.27, -4], fig: [0.03, 0.55, 0.34, 0.24], cap: [0.62, 0.8, 0.36], at: [0.01, -0.13], is: [1, 2, 0] },
];
const TALL = [{ p: [[[0, 0], [1, 0], [1, 0.47], [0, 0.53]], [[0, 0.545], [0.56, 0.511], [0.49, 0.76], [0, 0.76]], [[0.58, 0.51], [1, 0.485], [1, 0.76], [0.51, 0.76]]], hero: [0.7, -0.05, 1.7], title: [0.03, 0.03, 0.94, 0.16, -4], fig: [0.03, 0.57, 0.44, 0.1], cap: [0.03, 0.79, 0.94], at: [0, -0.1], is: [0, 2, 1] }];
const COVER = { p: [[[0, 0], [1, 0], [1, 1], [0, 1]]], hero: [0.75, -0.3, 1.15], title: [0.03, 0.045, 0.94, 0.4, -3], at: [0.03, -0.14], is: [0] }, COVER_TALL = { ...COVER, title: [0.04, 0.04, 0.92, 0.22, -3], at: [0, 0.02] };
const FROM = [[-1.1, 0.12], [1.05, -0.5], [0.9, 1.1]];

export default function comic(root) {
  const gl = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }); root.append(gl.domElement); gl.outputColorSpace = THREE.LinearSRGBColorSpace; gl.autoClear = false;
  const words = cards(root), full = new THREE.WebGLRenderTarget(4, 4, { samples: 4 });
  // four straight edges cut each panel; `rim` is how thick its black line is
  const U = { cut: { value: Array.from({ length: 4 }, () => new THREE.Vector3()) }, rim: { value: 5 }, a: { value: new THREE.Color() }, b: { value: new THREE.Color() }, res: { value: new THREE.Vector2() }, mid: { value: new THREE.Vector2() }, beat: { value: 0 }, dot: { value: 8 }, over: { value: 0 }, kind: { value: 0 }, seed: { value: 0 }, starry: { value: 1 } };
  const CUT = 'uniform vec3 cut[4];uniform vec3 a,b;uniform vec2 res,mid;uniform float rim,beat,dot_,over,kind,seed,starry;float edge(){vec2 p=gl_FragCoord.xy;float d=1e5;for(int i=0;i<4;i++)d=min(d,dot(cut[i].xy,p)+cut[i].z);return d;}float hh(float n){return fract(sin(n*127.1+3.7)*43758.5453);}float tone(float k){vec2 p=mat2(.7071,.7071,-.7071,.7071)*gl_FragCoord.xy/dot_;return step(length(fract(p)-.5),sqrt(clamp(k,0.,1.))*.72);}'.replaceAll('dot_', 'dotsize');
  const uni = () => ({ ...U, dotsize: U.dot });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: uni(), vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `${CUT}void main(){float e=edge();if(e<0.)discard;vec2 q=(gl_FragCoord.xy-mid)/res.y;float r=length(q),an=atan(q.y,q.x);vec3 c;
 if(kind<1.){float n=floor(an/6.28318*92.+beat*7.),w=hh(n+seed);float ray=step(.5,fract(an/6.28318*92.+beat*7.)+w*.6-.25)*step(.16+.34*w,r);c=mix(b,vec3(1.),step(r,.30+.02*sin(an*9.)));c=mix(c,a,tone(smoothstep(.16,.85,r)*1.05));c=mix(c,vec3(.035,.035,.05),ray*step(.42+.3*w,r)*step(.42,w));}
 else if(kind<2.){float y=(gl_FragCoord.y+gl_FragCoord.x*.25)/res.y;c=mix(b,a,tone(smoothstep(.0,.8,y+.1*sin(seed))));float s=hh(floor(y*150.)+beat*3.+seed);c=mix(c,vec3(1.),step(.93,s));c=mix(c,vec3(.035,.035,.05),step(.965,hh(floor(y*110.)+9.+beat*5.)));}
 else {float k=floor(an/6.28318*22.+beat*.5);float sp=.30+.09*mod(k,2.);float tri=abs(fract(an/6.28318*15.+hh(seed)*.3+beat*.04)-.5)*2.;float star=.27+.17*tri;c=mix(b,a,tone(.12+r*.9));vec2 z=vec2(q.x*.62,q.y);float rz=length(z);float seed_=starry;an=atan(z.y,z.x);tri=abs(fract(an/6.28318*15.+beat*.04)-.5)*2.;star=(.125+.085*tri)*seed_;c=mix(c,vec3(.035,.035,.05),step(rz,star+.014));c=mix(c,vec3(1.),step(rz,star));}
 if(e<rim)c=vec3(.035,.035,.05);gl_FragColor=vec4(c,1.);}` })); back.frustumCulled = false; back.renderOrder = -9;
  // a thing in the picture: three flat tones, dots in the half-shade
  const cel = (spot) => new THREE.ShaderMaterial({ side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 2, uniforms: { ...uni(), spot: { value: spot } }, vertexShader: 'attribute float tint;varying float vT;varying vec3 vN,vV;void main(){vT=tint;vN=normalMatrix*normal;vec4 v=modelViewMatrix*vec4(position,1.);vV=-v.xyz;gl_Position=projectionMatrix*v;}',
    fragmentShader: `${CUT}uniform float spot;varying float vT;varying vec3 vN,vV;void main(){float e=edge();if(e<rim-over)discard;vec3 n=normalize(vN);if(dot(n,vV)<0.)n=-n;float l=dot(n,normalize(vec3(-.45,.8,.45)));vec3 base=vT<.5?a:vT<1.5?vec3(1.):vT<2.5?mix(vec3(.13,.13,.18),a,.42):vT<3.5?b:mix(b,vec3(1.),.6);vec3 dark=mix(base*.42,a*.35,.35);if(vT>.5&&vT<1.5)dark=l>.05?b:mix(b,a,.5)*.62;float k=smoothstep(.62,-.1,l);vec3 c=l>.55?base:mix(base,dark,tone(k*1.15));if(l<-.12)c=mix(vec3(.05,.045,.07),dark,.35);if(l>.93)c=mix(base,vec3(1.),.35);gl_FragColor=vec4(c,1.);}` });
  const lines = []; const inked = (geo, w = 4) => { const g = new LineSegmentsGeometry().fromEdgesGeometry(new THREE.EdgesGeometry(geo, 28)), m = new LineMaterial({ color: 0x0a0a0d, linewidth: w }); m.onBeforeCompile = (s) => { Object.assign(s.uniforms, uni()); s.fragmentShader = s.fragmentShader.replace('void main() {', `${CUT.replaceAll('uniform vec3 a,b;', '').replaceAll('float tone', 'float tone_').replace(/float tone_.*$/, '')}void main(){if(edge()<rim-over)discard;`); }; m.thick = w; lines.push(m); return new LineSegments2(g, m); };
  const props = {}; const prop = (key) => { if (props[key]) return props[key]; const g = key === 'tower' ? towerOf() : modelOf(key), inner = new THREE.Group().add(new THREE.Mesh(g, cel(0)), inked(g, 4.2)); inner.position.y = -g.height / 2; const o = new THREE.Group().add(inner); o.tall = g.height; return (props[key] = o); };
  // chips of the scenery, blown towards you
  const chip = new THREE.BoxGeometry(1, 1, 1); chip.setAttribute('tint', new THREE.BufferAttribute(new Float32Array(24).fill(1), 1)); const chips = Array.from({ length: 13 }, (_, i) => { const g = new THREE.Group().add(new THREE.Mesh(chip, cel(0)), inked(chip, 3)); g.scale.set(0.05 + hash(i) * 0.12, 0.05 + hash(i + 5) * 0.1, 0.05 + hash(i + 9) * 0.12); return g; });
  const scene = new THREE.Scene().add(back, ...chips), cam = new THREE.PerspectiveCamera(58, 1, 0.05, 60);
  // lettering, drawn once for each page
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthTest: false, uniforms: { map: { value: null }, move: { value: new THREE.Vector4(0, 0, 1, 1) } }, vertexShader: 'varying vec2 vUv;uniform vec4 move;void main(){vUv=uv;gl_Position=vec4((position.xy-vec2(0.,.4))*move.z+vec2(0.,.4)+move.xy,0.,1.);}', fragmentShader: 'varying vec2 vUv;uniform sampler2D map;void main(){vec4 c=texture2D(map,vUv);gl_FragColor=vec4(c.rgb/max(c.a,.001),c.a);}' })); sheet.frustumCulled = false; const top_ = new THREE.Scene().add(sheet), flat = new THREE.Camera();
  // the press: inks a hair out of line, on rough paper
  const press = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, uniforms: { map: { value: full.texture }, off: { value: new THREE.Vector2() }, flash: { value: 0 } }, vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 vUv;uniform sampler2D map;uniform vec2 off;uniform float flash;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}void main(){vec3 c=vec3(texture2D(map,vUv+off).r,texture2D(map,vUv).g,texture2D(map,vUv-off).b);float n=h(floor(gl_FragCoord.xy));c=mix(c,vec3(1.,.976,.925),.035);c*=.965+.05*n;c=c*vec3(1.,.985,.95);c=mix(c,vec3(1.),flash);gl_FragColor=vec4(c,1.);}' })); press.frustumCulled = false; const last = new THREE.Scene().add(press);
  let W = 1, H = 1, top = 44, phone = false, d = 1, sheets = {};
  const layout = (i) => (i ? (phone ? TALL[0] : WIDE[(i - 1) % 3]) : phone ? COVER_TALL : COVER), PH = () => H - top;
  /** Loud lettering: leaning, stacked deep, with a thick black line. */
  function shout(c, text, x, y, w, h, tilt, ink, block) {
    c.save(); c.translate(x + w / 2, y + h / 2); c.rotate((tilt * Math.PI) / 180); c.transform(1, 0, -0.14, 1, 0, 0);
    const deep = Math.min(w, h) * 0.13, W_ = w - deep, H_ = h - deep, f = fit(c, any, text, W_, 1e9), sy = Math.min(H_ / f.h, 2.3), hh = f.h * sy; c.lineJoin = 'round';
    const put = (dx, dy, how) => { c.save(); c.translate(-W_ / 2 + f.left - deep / 2 + dx, -hh / 2 + f.up * sy + dy); c.scale(1, sy); c[how](text, 0, 0); c.restore(); };
    c.fillStyle = c.strokeStyle = INK; c.lineWidth = Math.max(9, h * 0.075); for (let k = deep; k >= 0; k -= 2) put(k, k * 0.8, 'strokeText'); c.fillStyle = block; for (let k = deep; k > 0; k -= 1.5) put(k, k * 0.8, 'fillText'); c.lineWidth = Math.max(5, h * 0.03); put(0, 0, 'strokeText');
    const g = c.createLinearGradient(0, -f.h * 0.9, 0, f.h * 0.1); g.addColorStop(0, '#fff'); g.addColorStop(0.42, '#fff'); g.addColorStop(0.43, ink); g.addColorStop(1, ink); c.fillStyle = g; put(0, 0, 'fillText'); c.restore();
  }
  function lettering(i) {
    if (sheets[i]) return sheets[i]; const el = document.createElement('canvas'), k = Math.min(d, 2000 / Math.max(W, H)); el.width = W * k; el.height = H * k; const c = el.getContext('2d'), L = layout(i), h = PH(); c.scale(k, k); c.translate(0, top);
    const [x, y, w, t, tilt] = L.title, name = i ? PROJECTS[i - 1].name.toUpperCase() : 'VIDYUTH', ink = INKS[i][1], block = INKS[i][0];
    const parts = i && phone && name.length > 7 ? (name.includes(' ') ? name.split(' ') : PROJECTS[i - 1].name.split(/(?<=[a-z])(?=[A-Z])/).map((s) => s.toUpperCase())) : [name], hi = parts.length > 1 ? t * 0.72 : t;
    parts.forEach((s, n) => shout(c, s, x * W + (parts.length > 1 && n ? w * W * 0.12 : 0), (y + n * hi * 0.95) * h, w * W * (parts.length > 1 ? 0.88 : 1), hi * h, tilt, ink, block));
    if (L.fig && i) shout(c, PROJECTS[i - 1].figure, L.fig[0] * W, L.fig[1] * h, L.fig[2] * W, L.fig[3] * h, 4, block, INK);
    const tex = new THREE.CanvasTexture(el); tex.premultiplyAlpha = true; for (const o of Object.keys(sheets)) if (Math.abs(o - i) > 1) { sheets[o].dispose(); delete sheets[o]; } return (sheets[i] = tex);
  }
  function panel(i, n, corners, dx, dy, t, L) {
    const pts = corners.map(([x, y]) => [((x + dx) * W) * d, (H - top - (y + dy) * PH()) * d]); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    pts.forEach(([x, y], k) => { const [u, v] = pts[(k + 1) % 4], len = Math.hypot(u - x, v - y), nx = (v - y) / len, ny = -(u - x) / len; U.cut.value[k].set(nx, ny, -(nx * x + ny * y)); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); });
    // whichever way round the corners run, inside is positive
    const cx = pts.reduce((s, p) => s + p[0], 0) / 4, cy = pts.reduce((s, p) => s + p[1], 0) / 4; for (const c of U.cut.value) if (c.x * cx + c.y * cy + c.z < 0) c.negate();
    if (x1 < 0 || x0 > W * d || y1 < 0 || y0 > H * d) return;
    const w = x1 - x0, h = y1 - y0, hero = n === 0, slug = i ? PROJECTS[i - 1].slug : 'tower', o = prop(slug), at = hero ? L.at : [0, 0];
    U.mid.value.set(cx + at[0] * W * d, cy + at[1] * PH() * d); U.kind.value = [0, 1, 2][n]; U.seed.value = i * 3 + n; U.a.value.copy(raw(INKS[i][hero ? 0 : 1])); U.b.value.copy(raw(INKS[i][hero ? 1 : 0])); U.over.value = 0;
    const burst = U.kind.value === 2; if (burst) { U.a.value.copy(raw(INKS[i][0])); U.b.value.copy(raw(INKS[i][1])); const f = L.fig; U.mid.value.set(((f[0] + f[2] / 2 + dx) * W) * d, (H - top - (f[1] + f[3] / 2 + dy) * PH()) * d); }
    gl.setViewport(0, 0, W * d, H * d); // the whole page is one viewport; the camera is shifted so that each panel has its own middle
    o.visible = !burst; for (const key in props) if (props[key] !== o) props[key].visible = false; if (o.parent !== scene) scene.add(o);
    const [yaw, high, far] = hero ? L.hero : [2.2 + i, 0.5, 0.95], boil = still ? 0 : Math.floor(t * 8), s = (i ? 1 / Math.max(0.9, o.tall * 0.92) : 0.36) * 1; o.scale.setScalar(s); o.rotation.set(0, yaw + (still ? 0 : Math.sin(t * 0.6) * 0.16) + (hash(boil) - 0.5) * 0.008, hero ? -0.06 : 0.12);
    const v = Math.min(w, h * 1.15) / (H * d), dist = far * (hero ? (phone ? 0.92 : 1.02) : 0.92) / Math.max(v, 0.2) * (hero ? 1.55 : 1.0); cam.aspect = W / H; cam.position.set(0, high * dist, dist); cam.lookAt(0, 0, 0);
    const ox = U.mid.value.x / (W * d) - 0.5, oy = U.mid.value.y / (H * d) - 0.5; cam.setViewOffset(W, H, -ox * W, oy * H, W, H); cam.updateProjectionMatrix();
    chips.forEach((c, k) => { c.visible = hero; const a = hash(k + 2) * 6.28, r = 0.75 + hash(k + 7) * 0.75, z = 0.1 + hash(k + 11) * 0.9 * dist * 0.5; c.position.set(Math.cos(a) * r * dist * 0.42, Math.sin(a) * r * 0.62 * dist * 0.42, z); const q = still ? 0 : Math.floor(t * 12) / 12; c.rotation.set(q * 0.5 + k, q * 0.4 + k * 2, k); });
    gl.clearDepth(); gl.render(scene, cam);
  }
  return {
    resize(v) {
      ({ W, H, phone, top } = v); d = Math.min(v.dpr, 1.75); gl.setPixelRatio(1); gl.setSize(Math.round(W * d), Math.round(H * d), false); full.setSize(Math.round(W * d), Math.round(H * d)); U.starry.value = phone ? 0.52 : 1; U.res.value.set(W * d, H * d); U.dot.value = Math.max(5, H * 0.0088) * d; U.rim.value = Math.max(4, H * 0.0062) * d; for (const m of lines) { m.linewidth = m.thick * d * (phone ? 0.62 : H / 1000 + 0.05); m.resolution.set(W * d, H * d); }
      Object.values(sheets).forEach((s) => s.dispose()); sheets = {};
      words.list.forEach((c, i) => { if (!i) return; const L = layout(i), h = PH(), [x, y, w] = L.cap; const more = c.querySelector('.more'), sum = c.querySelector('.sum'); more.style.cssText = phone ? '' : `left:${x * W}px;width:${w * W}px;bottom:${H * 0.03}px`; const u = L.fig; sum.style.cssText = `left:${u[0] * W}px;top:${top + (u[1] + u[3]) * h + (phone ? 4 : 2)}px;max-width:${u[2] * W}px`; });
    },
    frame({ p, mouse, t, age }) {
      const i = Math.min(8, Math.floor(p)), k = clamp(p - i), j = k > 0.5 ? Math.min(8, i + 1) : i, away = k > 0.5 ? (1 - k) * 2 : k * 2, sign = k > 0.5 ? 1 : -1, L = layout(j);
      const entering = age < 1.5 && !still ? 1 : 0; for (const m of lines) m.resolution.set(W * d, H * d); U.beat.value = still ? 0 : Math.floor(t * 8);
      gl.setRenderTarget(full); gl.setClearColor(raw(PAPER), 1); gl.clear();
      let jolt = 0; L.p.forEach((corners, n) => {
        const late = n * 0.16; let q = clamp((away - (sign > 0 ? late * 0.5 : late)) / (1 - late)); q = q * q * (sign > 0 ? 1 : 1.4); if (entering) q = clamp(1 - (age - 0.1 - n * 0.16) / 0.22) ** 2;
        const f = FROM[n % 3]; if (q > 0 && q < 0.04) jolt = 1; panel(j, L.is[n], corners, f[0] * q * 1.2 * (sign > 0 ? 1 : -1), f[1] * q * 1.2 * (sign > 0 ? 1 : -1), t, L);
      });
      const s = sheet.material.uniforms; s.map.value = lettering(j); let g = away * 1.6; if (entering) g = clamp(1 - (age - 0.55) / 0.25) * 1.2; const pop = age < 1.6 ? Math.exp(-Math.max(0, age - 0.8) * 7) * Math.sin(Math.max(0, age - 0.8) * 30) * 0.06 : 0; s.move.value.set(mouse.x * -0.006, 0, 1 + g * 1.7 + pop, 1); sheet.visible = g < 0.98; gl.clearDepth(); gl.setViewport(0, 0, W * d, H * d); gl.render(top_, flat);
      gl.setRenderTarget(null); press.material.uniforms.off.value.set((1.1 + Math.abs(mouse.x) * 0.8 + jolt * 3 + away * 6) / W, 0.6 / H); press.material.uniforms.flash.value = entering ? Math.max(0, 0.5 - Math.abs(age - 0.8) * 6) : 0; gl.render(last, flat); words.show(p, 0.1);
    },
    destroy() { Object.values(sheets).forEach((s) => s.dispose()); full.dispose(); gl.dispose(); gl.forceContextLoss(); },
  };
}
