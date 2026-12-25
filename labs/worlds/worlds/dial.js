// Dial: the screen is one great disc cut into rings. Turning them out of step scrambles a picture and locks the next one in.
import * as THREE from 'three';
import { cards, clamp, print, set, still } from '../kit';
import { PROJECTS } from '../projects';
const RED = '#ff2b16', INK = '#0b0a0a', PAPER = '#fff', TAU = Math.PI * 2, abril = (px) => `${px}px Abril`;

/** Black and white patterns that seem to move, each drawn to fill a square of side S around its middle. */
const PATTERNS = [
  (c, R) => { for (let i = 0; i < 26; i += 2) { c.beginPath(); const arm = (o, back) => { for (let k = 0; k <= 40; k++) { const u = (back ? 40 - k : k) / 40, a = (o / 26) * TAU + u * 2.6; c.lineTo(Math.cos(a) * R * u, Math.sin(a) * R * u); } }; arm(i); arm(i + 1, true); c.fill(); } },
  (c, R) => { for (let r = R, n = 0; r > 6; r *= 0.9, n++) { c.fillStyle = n % 2 ? PAPER : INK; c.beginPath(); c.arc(n % 2 ? r * 0.012 : 0, 0, r, 0, TAU); c.fill(); } },
  (c, R) => { const n = 36; for (let j = 0, r = R; r > 8; j++, r *= 0.86) for (let i = 0; i < n; i++) if ((i + j) % 2) { const a = (i / n) * TAU, b = ((i + 1) / n) * TAU; c.beginPath(); c.arc(0, 0, r, a, b); c.arc(0, 0, r * 0.86, b, a, true); c.fill(); } },
  (c, R) => { c.lineWidth = R * 0.021; for (let y = -R; y < R; y += R * 0.042) { c.beginPath(); for (let x = -R; x <= R; x += R / 60) { const q = Math.exp(-((x / R) ** 2) * 9); c.lineTo(x, y + q * Math.sin(y / R * 5 + 1) * R * 0.16); } c.stroke(); } },
  (c, R) => { c.lineWidth = R * 0.03; for (let o = -R * 2; o < R * 2; o += R * 0.06) { c.beginPath(); for (let i = 0; i <= 120; i++) { const y = -R + (i / 60) * R, q = y / R; c.lineTo(o + Math.sin(q * 9) * R * 0.1 * (1 - q * q) + y * 0.5, y); } c.stroke(); } },
  (c, R) => { const n = 22, w = (u) => Math.sign(u) * Math.abs(u) ** 1.7 * R; for (let i = -n; i < n; i++) for (let j = -n; j < n; j++) if ((i + j) & 1) c.fillRect(w(i / n), w(j / n), w((i + 1) / n) - w(i / n) + 0.5, w((j + 1) / n) - w(j / n) + 0.5); },
  (c, R) => { c.lineWidth = R * 0.02; for (let r = R * 1.5; r > 0; r -= R * 0.04) { c.beginPath(); for (let i = 0; i <= 180; i++) { const a = (i / 180) * TAU, k = r * (1 + 0.13 * Math.sin(a * 8)); c.lineTo(Math.cos(a) * k, Math.sin(a) * k); } c.stroke(); } },
  (c, R) => { for (let i = 0, r = R * 1.45; r > 6; i++, r *= 0.885) { c.save(); c.rotate(i * 0.11); c.fillStyle = i % 2 ? PAPER : INK; c.fillRect(-r, -r, r * 2, r * 2); c.restore(); } },
  (c, R) => { const n = 9; for (let q = 0; q < n * n * 4; q++) { const s = (R * 2) / (n * 2), x = -R + (q % (n * 2)) * s, y = -R + Math.floor(q / (n * 2)) * s, k = Math.hypot(x + s / 2, y + s / 2) / R, on = (q + Math.floor(q / (n * 2))) & 1; c.fillStyle = on ? INK : PAPER; c.fillRect(x, y, s + 0.6, s + 0.6); c.fillStyle = on ? PAPER : INK; c.beginPath(); c.arc(x + s / 2, y + s / 2, s * (0.12 + 0.34 * Math.min(1, k)), 0, TAU); c.fill(); } },
];
const RINGS = [0.115, 0.2, 0.285, 0.375, 0.47, 0.58, 0.71, 0.86, 1.05, 1.3, 1.6];

export default function dial(root) {
  const gl = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }); root.append(gl.domElement);
  const words = cards(root);
  let W = 1, H = 1, S = 1, phone = false, top = 0, kept = {};
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    depthTest: false,
    uniforms: { a: { value: null }, b: { value: null }, k: { value: 0 }, res: { value: new THREE.Vector2() }, side: { value: 1 }, spin: { value: 0 }, lean: { value: new THREE.Vector2() }, rings: { value: RINGS }, age: { value: 9 } },
    vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `uniform sampler2D a,b;uniform float k,side,spin,rings[${RINGS.length}],age;uniform vec2 res,lean;
const float TAU=6.2831853;
float quint(float x){x=clamp(x,0.,1.);return x*x*x*(x*(x*6.-15.)+10.);}
void main(){
 vec2 at=(gl_FragCoord.xy-.5*res)/res.y;vec2 q=at;float px=1./res.y,shade=1.;int n=${RINGS.length - 1};float edge=0.,inner=0.;
 // rings step back towards the middle: each one sits deeper, so it slides a little against the pointer
 for(int i=0;i<${RINGS.length};i++){vec2 c=lean*(1.-float(i)/6.)*.03;float r=length(at-c);if(r<rings[i]){n=i;q=at-c;edge=rings[i]-r;inner=r;break;}}
 float i=float(n),dir=mod(i,2.)<.5?1.:-1.,late=mod(i*3.,7.)/7.*.34,u=quint((k-late)/.66);
 float turn=dir*TAU*(.5+.25*mod(i*5.,4.))*u+dir*TAU*.0*spin;
 float blur=clamp(u*(1.-u)*4.,0.,1.)*.10;
 float seam=atan(q.y,q.x*dir);seam=fract(seam/TAU+.25);
 vec3 c=vec3(0.);
 for(int s=0;s<6;s++){float w=turn+(float(s)/5.-.5)*blur;bool next=seam<u*1.0001&&k>0.;float ang=next?w-dir*TAU*(.5+.25*mod(i*5.,4.)):w;float cs=cos(ang),sn=sin(ang);vec2 r=vec2(cs*q.x+sn*q.y,-sn*q.x+cs*q.y)/side+.5;c+=next?texture2D(b,r).rgb:texture2D(a,r).rgb;}
 c/=6.;
 // the ring above casts a shadow on this one
 float moving=clamp(u*(1.-u)*6.+abs(lean.x)*.25+abs(lean.y)*.25,0.,1.);
 vec2 sun=normalize(vec2(-.6,.8));float facing=dot(normalize(q+1e-5),sun)*.5+.5;
 c*=1.-(.18+.42*moving)*facing*exp(-edge*42.)*(n<${RINGS.length - 2}?1.:0.);
 c=mix(c,vec3(.02),(1.-smoothstep(.0,px*1.6,edge))*.85);
 float boom=exp(-age*5.);c=mix(c,vec3(1.),boom*.6);
 gl_FragColor=vec4(c,1.);
}` }));
  quad.frustumCulled = false;
  const scene = new THREE.Scene().add(quad), cam = new THREE.Camera(), u = quad.material.uniforms;
  gl.outputColorSpace = THREE.LinearSRGBColorSpace;
  /** Draws the picture for stop i, sized for this screen so that nothing important is cut off. */
  function picture(i) {
    if (kept[i]) return kept[i];
    const px = Math.min(2048, Math.round(Math.hypot(W, H) * Math.min(devicePixelRatio, 1.5))), k = px / S, el = document.createElement('canvas'); el.width = el.height = px;
    const c = el.getContext('2d'), w = W * k, h = H * k, mid = px / 2, t = top * k;
    c.fillStyle = PAPER; c.fillRect(0, 0, px, px); c.save(); c.translate(mid, mid); c.fillStyle = c.strokeStyle = INK; PATTERNS[i](c, px * 0.71); c.restore();
    const R = (phone ? w * 0.47 : h * 0.375);
    c.fillStyle = RED; c.beginPath(); c.arc(mid, mid, R, 0, TAU); c.fill();
    const name = i ? PROJECTS[i - 1].name : 'Vidyuth', slug = i ? PROJECTS[i - 1].slug : 'hackforge';
    const m = R * (phone ? 1.5 : 1.42), pic = print(slug, 1024, { inks: ['#ffffff', '#ffffff', INK, RED], lines: 11, turn: 0.7 });
    const two = phone && name.length > 7, parts = two ? (name.includes(' ') ? name.split(' ') : name.split(/(?<=[a-z])(?=[A-Z])/)) : [name];
    const long = w * (phone ? 0.9 : 0.92), high = (phone ? h * 0.13 : h * 0.3);
    // measure first, so that the model can stand on the name
    const sizes = parts.map((s) => { c.font = abril(100); const f = c.measureText(s), a = f.actualBoundingBoxLeft + f.actualBoundingBoxRight, b = f.actualBoundingBoxAscent + f.actualBoundingBoxDescent, z = Math.min(long / a, high / b); return [a * z, b * z]; });
    const sum = sizes.reduce((n, s) => n + s[1], 0) + (sizes.length - 1) * h * 0.02;
    let y = mid + (phone ? h * 0.08 : -h * 0.03);
    c.drawImage(pic, mid - m / 2, y + sum * 0.22 - m * 0.93, m, m);
    c.lineWidth = Math.max(6, h * 0.022); c.strokeStyle = PAPER; c.fillStyle = INK;
    const each = (f) => { let q = y; parts.forEach((s, n) => { f(s, mid - sizes[n][0] / 2, q, ...sizes[n]); q += sizes[n][1] + h * 0.02; }); };
    each((s, x, q, a, b) => set(c, abril, s, x, q, a + 1, b + 1, { stroke: true }));
    each((s, x, q, a, b) => set(c, abril, s, x, q, a + 1, b + 1));
    const tex = new THREE.CanvasTexture(el); tex.generateMipmaps = true; tex.anisotropy = 4;
    const ids = Object.keys(kept); if (ids.length > 3) { const far = ids.sort((x, z) => Math.abs(z - i) - Math.abs(x - i))[0]; kept[far].dispose(); delete kept[far]; }
    return (kept[i] = tex);
  }
  return {
    resize(v) {
      ({ W, H, phone, top } = v); const d = Math.min(v.dpr, 1.75);
      S = Math.hypot(W, H); gl.setPixelRatio(d); gl.setSize(W, H, false);
      Object.values(kept).forEach((x) => x.dispose()); kept = {};
      u.res.value.set(gl.domElement.width, gl.domElement.height); u.side.value = S / H;
    },
    frame({ p, mouse, age }) {
      const i = Math.min(PROJECTS.length, Math.floor(p + 1e-4)), k = clamp(p - i);
      u.a.value = picture(i); u.b.value = picture(Math.min(PROJECTS.length, i + 1)); u.k.value = k < 0.001 ? 0 : k; u.age.value = age;
      if (!still) u.lean.value.set(mouse.x, -mouse.y);
      gl.render(scene, cam); words.show(p, 0.1);
    },
    destroy() { Object.values(kept).forEach((x) => x.dispose()); gl.dispose(); gl.forceContextLoss(); },
  };
}
